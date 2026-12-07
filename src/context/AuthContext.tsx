import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut,
  sendPasswordResetEmail,
  sendEmailVerification,
  confirmPasswordReset,
  updateProfile,
} from 'firebase/auth';
import { auth, googleAuthProvider, BOOTSTRAPPED_ADMIN_EMAIL } from '../lib/firebase';
import { createOrSyncUserProfile, getUserProfile } from '../lib/portalService';
import { seedInitialCurriculum } from '../lib/seedData';
import { UserProfile } from '../types/portal';

interface StudentRegistrationPayload {
  fullName: string;
  email: string;
  phoneNumber: string;
  collegeName: string;
  degree: string;
  graduationYear: number;
  password: string;
}

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isAdmin: boolean;
  emailVerified: boolean;
  loadingAction: boolean;
  registerStudent: (data: StudentRegistrationPayload) => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  loginWithGoogle: (expectedRole?: 'student' | 'admin') => Promise<void>;
  logout: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  completePasswordReset: (oobCode: string, newPassword: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshVerificationStatus: () => Promise<boolean>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loadingAction, setLoadingAction] = useState(false);

  const inFlightSyncRef = useRef<Map<string, Promise<UserProfile>>>(new Map());
  const pendingRegistrationRef = useRef<StudentRegistrationPayload | null>(null);
  const checkingAdminPopupRef = useRef(false);

  const loadOrBootstrapProfile = useCallback(async (user: User): Promise<UserProfile> => {
    const existingInFlight = inFlightSyncRef.current.get(user.uid);
    if (existingInFlight) {
      return existingInFlight;
    }

    const syncPromise = (async () => {
      const isBootstrappedAdmin =
        Boolean(user.email) &&
        user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() &&
        user.emailVerified;

      const pendingReg =
        pendingRegistrationRef.current &&
        user.email &&
        pendingRegistrationRef.current.email.trim().toLowerCase() === user.email.toLowerCase()
          ? pendingRegistrationRef.current
          : null;

      const synced = await createOrSyncUserProfile({
        uid: user.uid,
        fullName:
          pendingReg?.fullName ||
          user.displayName ||
          (user.email ? user.email.split('@')[0] : 'Intern Candidate'),
        email: pendingReg?.email || user.email || '',
        phoneNumber: pendingReg?.phoneNumber || 'Not provided',
        collegeName:
          pendingReg?.collegeName ||
          (isBootstrappedAdmin ? 'DataCraft Analytics Academy' : 'Partner University'),
        degree:
          pendingReg?.degree || (isBootstrappedAdmin ? 'Program Director' : 'B.Tech / B.Sc'),
        graduationYear: pendingReg?.graduationYear || 2026,
        isAdminAccount: isBootstrappedAdmin,
        emailVerified: user.emailVerified,
      });

      if (user.emailVerified || synced.role === 'admin' || isBootstrappedAdmin) {
        await seedInitialCurriculum(user.uid).catch((err) =>
          console.warn('Auto-seed skipped or failed:', err)
        );
      }

      setProfile(synced);

      return synced;
    })();

    inFlightSyncRef.current.set(user.uid, syncPromise);
    try {
      return await syncPromise;
    } finally {
      inFlightSyncRef.current.delete(user.uid);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        if (!checkingAdminPopupRef.current) {
          try {
            await loadOrBootstrapProfile(user);
          } catch (err) {
            console.error('Error loading user profile:', err);
          }
        }
      } else {
        setProfile(null);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, [loadOrBootstrapProfile]);

  const registerStudent = async (data: StudentRegistrationPayload) => {
    setLoadingAction(true);
    pendingRegistrationRef.current = data;
    try {
      const cred = await createUserWithEmailAndPassword(auth, data.email.trim(), data.password);
      await updateProfile(cred.user, { displayName: data.fullName.trim() }).catch(() => {});
      await loadOrBootstrapProfile(cred.user);
      await sendEmailVerification(cred.user).catch(() => {});
    } finally {
      pendingRegistrationRef.current = null;
      setLoadingAction(false);
    }
  };

  const loginWithEmail = async (email: string, password: string) => {
    setLoadingAction(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      await loadOrBootstrapProfile(cred.user);
    } finally {
      setLoadingAction(false);
    }
  };

  const loginWithGoogle = async (expectedRole?: 'student' | 'admin') => {
    setLoadingAction(true);
    if (expectedRole === 'admin') {
      checkingAdminPopupRef.current = true;
    }
    try {
      const cred = await signInWithPopup(auth, googleAuthProvider);
      if (
        expectedRole === 'admin' &&
        cred.user.email?.toLowerCase() !== BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
      ) {
        const prof = await getUserProfile(cred.user.uid);
        if (!prof || prof.role !== 'admin') {
          await signOut(auth);
          throw new Error(
            'This Google account does not have administrator privileges. Please use the Student Sign In tab.'
          );
        }
      }
      checkingAdminPopupRef.current = false;
      await loadOrBootstrapProfile(cred.user);
    } finally {
      checkingAdminPopupRef.current = false;
      setLoadingAction(false);
    }
  };

  const logout = async () => {
    setLoadingAction(true);
    try {
      await signOut(auth);
      setProfile(null);
    } finally {
      setLoadingAction(false);
    }
  };

  const requestPasswordReset = async (email: string) => {
    setLoadingAction(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } finally {
      setLoadingAction(false);
    }
  };

  const completePasswordReset = async (oobCode: string, newPassword: string) => {
    setLoadingAction(true);
    try {
      await confirmPasswordReset(auth, oobCode, newPassword);
    } finally {
      setLoadingAction(false);
    }
  };

  const resendVerificationEmail = async () => {
    if (!auth.currentUser) return;
    await sendEmailVerification(auth.currentUser);
  };

  const refreshVerificationStatus = async () => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    const updatedUser = auth.currentUser;
    setFirebaseUser(updatedUser);
    if (updatedUser.emailVerified) {
      await updatedUser.getIdToken(true);
      await loadOrBootstrapProfile(updatedUser);
    }
    return updatedUser.emailVerified;
  };

  const refreshProfile = async () => {
    if (!auth.currentUser) return;
    const latest = await getUserProfile(auth.currentUser.uid);
    if (latest) setProfile(latest);
  };

  const isAdmin = Boolean(
    profile?.role === 'admin' ||
      (firebaseUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() &&
        firebaseUser?.emailVerified)
  );

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        authReady,
        isAdmin,
        emailVerified: Boolean(firebaseUser?.emailVerified),
        loadingAction,
        registerStudent,
        loginWithEmail,
        loginWithGoogle,
        logout,
        requestPasswordReset,
        completePasswordReset,
        resendVerificationEmail,
        refreshVerificationStatus,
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
