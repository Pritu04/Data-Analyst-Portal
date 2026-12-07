import React, { useState } from 'react';
import {
  Award,
  BarChart3,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Lock,
  Mail,
  Shield,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import firebaseConfig from '../../firebase-applet-config.json';
import { ToolsYouLearnGrid } from './ProgramShowcaseBlocks';

type AuthMode = 'student_login' | 'student_register' | 'admin_login' | 'forgot_password';

interface AuthPortalProps {
  onOpenVerify: () => void;
  resetOobCode?: string;
}

export function AuthPortal({ onOpenVerify, resetOobCode }: AuthPortalProps) {
  const {
    registerStudent,
    loginWithEmail,
    loginWithGoogle,
    requestPasswordReset,
    completePasswordReset,
    loadingAction,
  } = useAuth();

  const [mode, setMode] = useState<AuthMode>(resetOobCode ? 'forgot_password' : 'student_login');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [providerHelpNeeded, setProviderHelpNeeded] = useState(false);
  const [domainHelpNeeded, setDomainHelpNeeded] = useState(false);

  // Login / Reset state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  // Registration state
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [collegeName, setCollegeName] = useState('');
  const [degree, setDegree] = useState('');
  const [graduationYear, setGraduationYear] = useState('2026');

  const formatAuthError = (err: unknown): string => {
    const raw = err instanceof Error ? err.message : String(err);
    if (raw.includes('auth/operation-not-allowed') || raw.includes('auth/configuration-not-found')) {
      setProviderHelpNeeded(true);
      return 'Email/Password sign-in is not yet enabled in your Firebase Console. Follow the quick setup guide below or continue instantly with Google Sign-In.';
    }
    if (raw.includes('auth/invalid-credential') || raw.includes('auth/wrong-password')) {
      return 'Invalid email or password. Check your credentials or reset your password.';
    }
    if (raw.includes('auth/email-already-in-use')) {
      return 'An account with this email already exists. Please sign in instead.';
    }
    if (raw.includes('auth/weak-password')) {
      return 'Password must be at least 6 characters long.';
    }
    if (raw.includes('auth/popup-closed-by-user')) {
      return 'Sign-in popup was closed before completing authentication.';
    }
    if (raw.includes('auth/popup-blocked')) {
      return 'Sign-in popup was blocked by your browser. Please allow popups for this site and try again.';
    }
    if (raw.includes('auth/unauthorized-domain')) {
      setDomainHelpNeeded(true);
      return `Domain "${window.location.hostname}" is not yet authorized in Firebase Authentication for project "${firebaseConfig.projectId}".`;
    }
    return raw;
  };

  const handleStudentLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setProviderHelpNeeded(false);
    try {
      await loginWithEmail(email, password);
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setProviderHelpNeeded(false);
    try {
      await loginWithEmail(email, password);
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setProviderHelpNeeded(false);

    if (fullName.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (phoneNumber.trim().length < 7) {
      setErrorMsg('Please enter a valid phone number.');
      return;
    }
    if (collegeName.trim().length < 2 || degree.trim().length < 2) {
      setErrorMsg('Please enter your college name and degree.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    try {
      await registerStudent({
        fullName,
        email,
        phoneNumber,
        collegeName,
        degree,
        graduationYear: Number(graduationYear) || 2026,
        password,
      });
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    try {
      if (resetOobCode) {
        if (newPassword.length < 6) {
          setErrorMsg('New password must be at least 6 characters.');
          return;
        }
        await completePasswordReset(resetOobCode, newPassword);
        setSuccessMsg('Your password has been reset. You can now sign in with your new password.');
        setMode('student_login');
      } else {
        if (!email.trim()) {
          setErrorMsg('Enter your registered email address.');
          return;
        }
        await requestPasswordReset(email);
        setSuccessMsg('Password reset instructions have been sent to your email address.');
      }
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    }
  };

  const handleGoogleSignIn = async (role: 'student' | 'admin') => {
    setErrorMsg('');
    setSuccessMsg('');
    setProviderHelpNeeded(false);
    setDomainHelpNeeded(false);
    try {
      await loginWithGoogle(role);
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Bar Contract: 3 zones */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-8">
        <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
          Data Analyst Internship Portal
        </span>
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <button
            type="button"
            onClick={() => {
              setMode('student_login');
              setErrorMsg('');
            }}
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            Student Access
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('student_register');
              setErrorMsg('');
            }}
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            Enroll Cohort
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('admin_login');
              setErrorMsg('');
            }}
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            Admin Console
          </button>
          <button
            type="button"
            onClick={onOpenVerify}
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            Verify Certificate
          </button>
        </nav>
        <button
          type="button"
          onClick={onOpenVerify}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Award className="w-3.5 h-3.5" />
          Verify ID
        </button>
      </header>

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left Visual & Program Overview Column */}
        <div className="lg:col-span-6 relative min-h-[340px] lg:min-h-full bg-slate-900 overflow-hidden flex flex-col justify-end">
          <img
            src="/src/assets/images/auth_hero_analytics_1796636729580.jpg"
            alt="Data Analyst Workspace"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/55 to-slate-950/25" />
          <div className="relative z-10 p-8 sm:p-12 text-white max-w-xl">
            <p className="text-xs font-medium text-blue-300 mb-3">
              6-Month Beginner-to-Advanced Program · Goal: Job-Ready Data Analyst
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight mb-4 text-balance">
              Master Excel, SQL, Python, Statistics, Power BI, and Tableau through real projects.
            </h1>
            <p className="text-sm text-slate-200 leading-relaxed mb-8">
              Progress through 10 structured modules, complete 5 practical labs and 7 real-world
              portfolio projects, pass technical assessments, and earn a QR-verified credential.
            </p>
            <div className="grid grid-cols-3 gap-6 pt-6 border-t border-white/15">
              <div>
                <div className="text-2xl font-bold font-mono tabular-nums">10</div>
                <div className="text-xs text-slate-300 mt-0.5">Core Modules</div>
              </div>
              <div>
                <div className="text-2xl font-bold font-mono tabular-nums">5 + 7</div>
                <div className="text-xs text-slate-300 mt-0.5">Labs & Projects</div>
              </div>
              <div>
                <div className="text-2xl font-bold font-mono tabular-nums">6 Mo</div>
                <div className="text-xs text-slate-300 mt-0.5">Learning Roadmap</div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Authentication Form Column */}
        <div className="lg:col-span-6 flex items-center justify-center p-6 sm:p-10 lg:p-14 bg-slate-50">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
            {/* Segmented Mode Switcher */}
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg mb-6">
              <button
                type="button"
                onClick={() => {
                  setMode('student_login');
                  setErrorMsg('');
                  setSuccessMsg('');
                }}
                className={`py-2 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  mode === 'student_login' || mode === 'forgot_password'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Student Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('student_register');
                  setErrorMsg('');
                  setSuccessMsg('');
                }}
                className={`py-2 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  mode === 'student_register'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Register
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('admin_login');
                  setErrorMsg('');
                  setSuccessMsg('');
                }}
                className={`py-2 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  mode === 'admin_login'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Admin Login
              </button>
            </div>

            {errorMsg && (
              <div className="mb-5 p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 leading-relaxed">
                {errorMsg}
              </div>
            )}

            {domainHelpNeeded && (
              <div className="mb-5 p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950 leading-relaxed space-y-1.5">
                <p className="font-semibold">How to fix Unauthorized Domain:</p>
                <ol className="list-decimal pl-4 space-y-1">
                  <li>
                    Open{' '}
                    <a
                      href={`https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/settings`}
                      target="_blank"
                      rel="noreferrer"
                      className="underline font-medium text-amber-900"
                    >
                      Firebase Console → Authentication → Settings
                    </a>{' '}
                    for project <span className="font-mono">{firebaseConfig.projectId}</span> (using the project owner account).
                  </li>
                  <li>
                    Under <strong>Authorized domains</strong>, click <strong>Add domain</strong> and paste:{' '}
                    <span className="font-mono break-all select-all bg-white/80 px-1 py-0.5 rounded border border-amber-200">
                      {window.location.hostname}
                    </span>
                  </li>
                  <li>
                    Or ask the AI assistant to <strong>create a new Firebase project</strong> under your current account.
                  </li>
                </ol>
              </div>
            )}

            {providerHelpNeeded && (
              <div className="mb-5 p-3.5 rounded-lg bg-indigo-50 border border-indigo-200 text-xs text-indigo-900 leading-relaxed">
                <p className="font-semibold mb-1">How to enable Email/Password in Firebase Console:</p>
                <ol className="list-decimal pl-4 space-y-1">
                  <li>Open Firebase Console for project <span className="font-mono">{firebaseConfig.projectId}</span>.</li>
                  <li>Navigate to Authentication → Sign-in method → Add new provider → Email/Password.</li>
                  <li>Enable Email/Password and save. Meanwhile, Google Sign-In works immediately below.</li>
                </ol>
              </div>
            )}

            {successMsg && (
              <div className="mb-5 p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{successMsg}</span>
              </div>
            )}

            {mode === 'student_login' && (
              <form onSubmit={handleStudentLogin} className="space-y-4">
                <div className="mb-2">
                  <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                    <GraduationCap className="w-5 h-5 text-blue-600" />
                    Student Portal Sign In
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Access your detailed syllabus, datasets, projects, and certificate tracker.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={loadingAction}
                  onClick={() => handleGoogleSignIn('student')}
                  className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors flex items-center justify-center gap-2"
                >
                  <BarChart3 className="w-4 h-4" />
                  Continue with Google (Recommended)
                </button>

                <div className="relative my-3">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-slate-200" />
                  </div>
                  <div className="relative flex justify-center text-xs">
                    <span className="bg-white px-3 text-slate-400">or sign in with email</span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="student@university.edu"
                      className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-medium text-slate-700">Password</label>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('forgot_password');
                        setErrorMsg('');
                      }}
                      className="text-xs font-medium text-blue-600 hover:text-blue-700"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full pl-9 pr-10 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loadingAction}
                  className="w-full py-2.5 px-4 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-60 rounded-lg transition-colors"
                >
                  {loadingAction ? 'Signing in...' : 'Sign In with Email'}
                </button>
              </form>
            )}

            {mode === 'student_register' && (
              <form onSubmit={handleRegister} className="space-y-3.5">
                <div className="mb-1">
                  <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                    <UserPlus className="w-5 h-5 text-blue-600" />
                    Student Registration
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Create your intern account to enroll in the 6-month Job-Ready Data Analyst cohort.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Aarav Sharma"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="aarav@college.edu"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      required
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    College / University Name
                  </label>
                  <input
                    type="text"
                    required
                    value={collegeName}
                    onChange={(e) => setCollegeName(e.target.value)}
                    placeholder="Pune Institute of Technology"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Degree</label>
                    <input
                      type="text"
                      required
                      value={degree}
                      onChange={(e) => setDegree(e.target.value)}
                      placeholder="B.Tech Computer Science"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Graduation Year
                    </label>
                    <input
                      type="number"
                      min={2015}
                      max={2035}
                      required
                      value={graduationYear}
                      onChange={(e) => setGraduationYear(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Password</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loadingAction}
                  className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors"
                >
                  {loadingAction ? 'Creating Account...' : 'Create Student Account'}
                </button>
              </form>
            )}

            {mode === 'admin_login' && (
              <form onSubmit={handleAdminLogin} className="space-y-4">
                <div className="mb-2">
                  <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                    <Shield className="w-5 h-5 text-indigo-600" />
                    Administrator Sign In
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Manage syllabus modules, assignments, student evaluations, analytics, and
                    certificates.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Admin Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@datacraft.academy"
                    className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Password
                  </label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter administrator password"
                    className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loadingAction}
                  className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-lg transition-colors"
                >
                  {loadingAction ? 'Authenticating...' : 'Sign In to Admin Console'}
                </button>

                <div className="relative my-4">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-slate-200" />
                  </div>
                  <div className="relative flex justify-center text-xs">
                    <span className="bg-white px-3 text-slate-400">or authorized SSO</span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={loadingAction}
                  onClick={() => handleGoogleSignIn('admin')}
                  className="w-full py-2.5 px-4 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors flex items-center justify-center gap-2"
                >
                  <Shield className="w-4 h-4 text-indigo-600" />
                  Sign In with Authorized Admin Google
                </button>
              </form>
            )}

            {mode === 'forgot_password' && (
              <form onSubmit={handleForgotPassword} className="space-y-4">
                <div className="mb-2">
                  <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                    <KeyRound className="w-5 h-5 text-blue-600" />
                    {resetOobCode ? 'Set New Password' : 'Reset Password'}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    {resetOobCode
                      ? 'Choose a strong new password for your portal account.'
                      : 'Enter your registered email to receive a password reset link.'}
                  </p>
                </div>

                {resetOobCode ? (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      New Password
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Registered Email
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@university.edu"
                      className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loadingAction}
                  className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors"
                >
                  {loadingAction
                    ? 'Processing...'
                    : resetOobCode
                    ? 'Confirm New Password'
                    : 'Send Reset Link'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMode('student_login');
                    setErrorMsg('');
                  }}
                  className="w-full py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                  Return to Sign In
                </button>
              </form>
            )}
          </div>
        </div>
      </main>

      <section className="bg-slate-50 border-t border-slate-200 px-6 sm:px-10 py-10">
        <div className="max-w-5xl mx-auto">
          <ToolsYouLearnGrid />
        </div>
      </section>
    </div>
  );
}
