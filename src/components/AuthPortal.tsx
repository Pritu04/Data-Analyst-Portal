import React, { useState } from 'react';
import {
  Award,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  Mail,
  Shield,
  ShieldPlus,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ToolsYouLearnGrid } from './ProgramShowcaseBlocks';

type AuthMode = 'student_login' | 'student_register' | 'admin_login';

interface AuthPortalProps {
  onOpenVerify: () => void;
}

export function AuthPortal({ onOpenVerify }: AuthPortalProps) {
  const {
    adminStatus,
    registerStudent,
    loginWithEmail,
    loginAsDemo,
    setupFirstAdmin,
    loadingAction,
  } = useAuth();

  const [mode, setMode] = useState<AuthMode>('student_login');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Login state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Registration & Admin setup state
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [collegeName, setCollegeName] = useState('');
  const [degree, setDegree] = useState('');
  const [graduationYear, setGraduationYear] = useState('2026');
  const [adminFullName, setAdminFullName] = useState('');

  const showFirstRunAdminSetup =
    !adminStatus.adminClaimed && !adminStatus.envAdminConfigured;

  const formatAuthError = (err: unknown): string => {
    return err instanceof Error ? err.message : String(err);
  };

  const handleStudentLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    try {
      await loginWithEmail(email, password, 'student');
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    }
  };

  const handleDemoLogin = async (role: 'student' | 'admin') => {
    setErrorMsg('');
    setSuccessMsg('');
    try {
      await loginAsDemo(role);
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    try {
      if (showFirstRunAdminSetup) {
        if (adminFullName.trim().length < 2) {
          setErrorMsg('Please enter administrator full name.');
          return;
        }
        if (password.length < 8) {
          setErrorMsg('Administrator password must be at least 8 characters long.');
          return;
        }
        await setupFirstAdmin({
          fullName: adminFullName,
          email,
          password,
        });
      } else {
        await loginWithEmail(email, password, 'admin');
      }
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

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

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-4">
        <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
          Data Analyst Internship Portal
        </span>
        <button
          type="button"
          onClick={onOpenVerify}
          className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Award className="w-4 h-4 text-blue-600" />
          Verify Certificate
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
                  mode === 'student_login'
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
                    Access your detailed syllabus, datasets, interactive labs, projects, and certificate tracker.
                  </p>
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
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Password
                  </label>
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
                  className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors"
                >
                  {loadingAction ? 'Signing in...' : 'Sign In to Student Portal'}
                </button>

                <p className="text-xs text-slate-500 text-center pt-1">
                  New to the internship cohort?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('student_register');
                      setErrorMsg('');
                    }}
                    className="font-semibold text-blue-600 hover:text-blue-700"
                  >
                    Create a student account
                  </button>
                </p>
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
                    {showFirstRunAdminSetup ? (
                      <ShieldPlus className="w-5 h-5 text-indigo-600" />
                    ) : (
                      <Shield className="w-5 h-5 text-indigo-600" />
                    )}
                    {showFirstRunAdminSetup ? 'First-Run Admin Setup' : 'Administrator Sign In'}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    {showFirstRunAdminSetup
                      ? 'Create the primary administrator account to unlock cohort management, grading, and certificate issuance.'
                      : 'Manage syllabus modules, assignments, student evaluations, analytics, and certificates.'}
                  </p>
                </div>

                {showFirstRunAdminSetup && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Administrator Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={adminFullName}
                      onChange={(e) => setAdminFullName(e.target.value)}
                      placeholder="Program Director"
                      className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
                    />
                  </div>
                )}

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
                    {showFirstRunAdminSetup ? 'Create Password (min 8 chars)' : 'Password'}
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={showFirstRunAdminSetup ? 8 : 6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={
                        showFirstRunAdminSetup
                          ? 'Choose a strong administrator password'
                          : 'Enter administrator password'
                      }
                      className="w-full px-3 pr-10 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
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

                {adminStatus.envAdminConfigured && (
                  <p className="text-[11px] text-slate-500">
                    Sign in using your configured administrator email and environment passcode.
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loadingAction}
                  className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-lg transition-colors"
                >
                  {loadingAction
                    ? showFirstRunAdminSetup
                      ? 'Configuring Admin...'
                      : 'Authenticating...'
                    : showFirstRunAdminSetup
                    ? 'Create Admin Account & Enter Console'
                    : 'Sign In to Admin Console'}
                </button>
              </form>
            )}

            {/* Instant One-Click Demo Sign-In */}
            <div className="mt-6 pt-5 border-t border-slate-200">
              <div className="text-xs font-medium text-slate-500 text-center mb-3">
                Quick Preview · Instant Demo Sign In
              </div>
              <div
                className={`grid gap-2.5 ${
                  adminStatus.demoAdminEnabled ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'
                }`}
              >
                <button
                  type="button"
                  disabled={loadingAction}
                  onClick={() => handleDemoLogin('student')}
                  className="inline-flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-semibold text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors disabled:opacity-60 whitespace-nowrap"
                >
                  <GraduationCap className="w-4 h-4 text-emerald-600 shrink-0" />
                  Demo Student Sign In
                </button>

                {adminStatus.demoAdminEnabled && (
                  <button
                    type="button"
                    disabled={loadingAction}
                    onClick={() => handleDemoLogin('admin')}
                    className="inline-flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-semibold text-indigo-900 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-colors disabled:opacity-60 whitespace-nowrap"
                  >
                    <Shield className="w-4 h-4 text-indigo-600 shrink-0" />
                    Demo Admin Sign In
                  </button>
                )}
              </div>
            </div>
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
