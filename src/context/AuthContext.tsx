import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  apiFetch,
  registerSessionRecoveryHandler,
  setAuthToken,
} from '../lib/authSession';
import { getUserProfile } from '../lib/portalService';
import type { UserProfile, UserRole } from '../types/portal';

export interface AuthUser {
  uid: string;
  email: string;
  role: UserRole;
}

export interface AdminSetupStatus {
  adminClaimed: boolean;
  envAdminConfigured: boolean;
  demoAdminEnabled: boolean;
}

interface StudentRegistrationPayload {
  fullName: string;
  email: string;
  phoneNumber: string;
  collegeName: string;
  degree: string;
  graduationYear: number;
  password: string;
}

interface AuthResponsePayload {
  token: string;
  user: AuthUser;
  profile: UserProfile;
}

interface AuthContextValue {
  currentUser: AuthUser | null;
  profile: UserProfile | null;
  authReady: boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isFaculty: boolean;
  loadingAction: boolean;
  adminStatus: AdminSetupStatus;
  refreshAdminStatus: () => Promise<void>;
  registerStudent: (data: StudentRegistrationPayload) => Promise<void>;
  loginWithEmail: (
    email: string,
    password: string,
    expectedRole?: UserRole | 'staff'
  ) => Promise<void>;
  loginAsDemo: (role: UserRole) => Promise<void>;
  setupFirstAdmin: (data: {
    fullName: string;
    email: string;
    password: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loadingAction, setLoadingAction] = useState(false);
  const [adminStatus, setAdminStatus] = useState<AdminSetupStatus>({
    adminClaimed: true,
    envAdminConfigured: false,
    demoAdminEnabled: true,
  });

  const refreshAdminStatus = useCallback(async () => {
    try {
      const status = await apiFetch<AdminSetupStatus>('/api/auth/status');
      setAdminStatus({
        adminClaimed: Boolean(status.adminClaimed),
        envAdminConfigured: Boolean(status.envAdminConfigured),
        demoAdminEnabled: status.demoAdminEnabled !== false,
      });
    } catch {
      // Non-blocking fallback
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      await refreshAdminStatus();
      if (active) {
        setAuthReady(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [refreshAdminStatus]);

  const applySession = useCallback((res: AuthResponsePayload) => {
    setAuthToken(res.token);
    setCurrentUser(res.user);
    setProfile(res.profile);
  }, []);

  useEffect(() => {
    registerSessionRecoveryHandler(async () => {
      if (
        currentUser?.uid === 'demo_student_01' ||
        currentUser?.uid === 'demo_admin_01' ||
        currentUser?.uid === 'demo_super_admin_01'
      ) {
        try {
          const role: UserRole =
            currentUser.uid === 'demo_super_admin_01'
              ? 'super_admin'
              : currentUser.uid === 'demo_admin_01'
                ? 'admin'
                : 'student';
          const res = await apiFetch<AuthResponsePayload>('/api/auth/demo-login', {
            method: 'POST',
            body: JSON.stringify({ role }),
          });
          applySession(res);
          return res.token;
        } catch {
          setAuthToken(null);
          setCurrentUser(null);
          setProfile(null);
          return null;
        }
      }

      if (currentUser) {
        setAuthToken(null);
        setCurrentUser(null);
        setProfile(null);
      }
      return null;
    });

    return () => {
      registerSessionRecoveryHandler(null);
    };
  }, [currentUser, applySession]);

  const registerStudent = async (data: StudentRegistrationPayload) => {
    setLoadingAction(true);
    try {
      const res = await apiFetch<AuthResponsePayload>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      applySession(res);
    } finally {
      setLoadingAction(false);
    }
  };

  const loginWithEmail = async (
    email: string,
    password: string,
    expectedRole?: UserRole | 'staff'
  ) => {
    setLoadingAction(true);
    try {
      const res = await apiFetch<AuthResponsePayload>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password, expectedRole }),
      });
      applySession(res);
    } finally {
      setLoadingAction(false);
    }
  };

  const loginAsDemo = async (role: UserRole) => {
    setLoadingAction(true);
    try {
      const res = await apiFetch<AuthResponsePayload>('/api/auth/demo-login', {
        method: 'POST',
        body: JSON.stringify({ role }),
      });
      applySession(res);
    } finally {
      setLoadingAction(false);
    }
  };

  const setupFirstAdmin = async (data: {
    fullName: string;
    email: string;
    password: string;
  }) => {
    setLoadingAction(true);
    try {
      const res = await apiFetch<AuthResponsePayload>('/api/auth/admin-setup', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      applySession(res);
      await refreshAdminStatus();
    } finally {
      setLoadingAction(false);
    }
  };

  const logout = async () => {
    setLoadingAction(true);
    try {
      setAuthToken(null);
      setCurrentUser(null);
      setProfile(null);
      await refreshAdminStatus();
    } finally {
      setLoadingAction(false);
    }
  };

  const refreshProfile = async () => {
    if (!currentUser) return;
    const latest = await getUserProfile();
    if (latest) setProfile(latest);
  };

  const isSuperAdmin = Boolean(
    currentUser?.role === 'super_admin' && profile?.role === 'super_admin'
  );
  const isFaculty = Boolean(
    currentUser?.role === 'admin' && profile?.role === 'admin'
  );
  const isAdmin = isSuperAdmin || isFaculty;

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        profile,
        authReady,
        isAdmin,
        isSuperAdmin,
        isFaculty,
        loadingAction,
        adminStatus,
        refreshAdminStatus,
        registerStudent,
        loginWithEmail,
        loginAsDemo,
        setupFirstAdmin,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
