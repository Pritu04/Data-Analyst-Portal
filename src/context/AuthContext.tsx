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
  superAdminCount: number;
}

export interface AccountRegistrationPayload {
  role: UserRole;
  fullName: string;
  username?: string;
  email: string;
  phoneNumber?: string;
  recoveryPin?: string;
  collegeName?: string;
  degree?: string;
  graduationYear?: number;
  password: string;
  superAdminAuthPasscode?: string;
}

export interface RegistrationOutcome {
  pendingApproval: boolean;
  message: string;
}

interface AuthResponsePayload {
  token: string;
  user: AuthUser;
  profile: UserProfile;
}

type RegisterApiResponse =
  | {
      pendingApproval: false;
      token: string;
      user: AuthUser;
      profile: UserProfile;
      message?: string;
    }
  | {
      pendingApproval: true;
      message: string;
    };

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
  registerAccount: (data: AccountRegistrationPayload) => Promise<RegistrationOutcome>;
  loginWithEmail: (
    email: string,
    password: string,
    expectedRole?: UserRole | 'staff'
  ) => Promise<void>;
  setupFirstAdmin: (data: {
    fullName: string;
    email: string;
    password: string;
    phoneNumber?: string;
    recoveryPin?: string;
  }) => Promise<void>;
  lookupPasswordResetAccount: (
    identifier: string
  ) => Promise<{ ok: boolean; identifierType: 'email' | 'phone'; message: string }>;
  requestPasswordReset: (params: {
    identifier?: string;
    email?: string;
    note?: string;
  }) => Promise<{ ok: boolean; message: string }>;
  resetPasswordInbuilt: (params: {
    email: string;
    phoneNumber: string;
    recoveryPin?: string;
    newPassword: string;
  }) => Promise<{ ok: boolean; message: string }>;
  resetPasswordWithCode: (params: {
    identifier?: string;
    email?: string;
    resetCode: string;
    newPassword: string;
  }) => Promise<{ ok: boolean; message: string }>;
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
    superAdminCount: 0,
  });

  const refreshAdminStatus = useCallback(async () => {
    try {
      const status = await apiFetch<AdminSetupStatus>('/api/auth/status');
      setAdminStatus({
        adminClaimed: Boolean(status.adminClaimed),
        envAdminConfigured: Boolean(status.envAdminConfigured),
        superAdminCount: Number(status.superAdminCount) || 0,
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
  }, [currentUser]);

  const registerAccount = async (
    data: AccountRegistrationPayload
  ): Promise<RegistrationOutcome> => {
    setLoadingAction(true);
    try {
      const res = await apiFetch<RegisterApiResponse>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      if (!res.pendingApproval && 'token' in res) {
        applySession({
          token: res.token,
          user: res.user,
          profile: res.profile,
        });
        await refreshAdminStatus();
        return {
          pendingApproval: false,
          message: res.message || 'Account created and activated.',
        };
      }
      await refreshAdminStatus();
      return {
        pendingApproval: true,
        message:
          res.message ||
          'Registration submitted! Your account is pending Super Admin approval before you can sign in.',
      };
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

  const setupFirstAdmin = async (data: {
    fullName: string;
    email: string;
    password: string;
    phoneNumber?: string;
    recoveryPin?: string;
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

  const lookupPasswordResetAccount = async (identifier: string) => {
    setLoadingAction(true);
    try {
      return await apiFetch<{ ok: boolean; identifierType: 'email' | 'phone'; message: string }>(
        '/api/auth/forgot-password/lookup',
        {
          method: 'POST',
          body: JSON.stringify({ identifier }),
        }
      );
    } finally {
      setLoadingAction(false);
    }
  };

  const requestPasswordReset = async (params: {
    identifier?: string;
    email?: string;
    note?: string;
  }) => {
    setLoadingAction(true);
    try {
      return await apiFetch<{ ok: boolean; message: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify(params),
      });
    } finally {
      setLoadingAction(false);
    }
  };

  const resetPasswordInbuilt = async (params: {
    email: string;
    phoneNumber: string;
    recoveryPin?: string;
    newPassword: string;
  }) => {
    setLoadingAction(true);
    try {
      return await apiFetch<{ ok: boolean; message: string }>('/api/auth/reset-password-inbuilt', {
        method: 'POST',
        body: JSON.stringify(params),
      });
    } finally {
      setLoadingAction(false);
    }
  };

  const resetPasswordWithCode = async (params: {
    identifier?: string;
    email?: string;
    resetCode: string;
    newPassword: string;
  }) => {
    setLoadingAction(true);
    try {
      return await apiFetch<{ ok: boolean; message: string }>('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify(params),
      });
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
        registerAccount,
        loginWithEmail,
        setupFirstAdmin,
        lookupPasswordResetAccount,
        requestPasswordReset,
        resetPasswordInbuilt,
        resetPasswordWithCode,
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
