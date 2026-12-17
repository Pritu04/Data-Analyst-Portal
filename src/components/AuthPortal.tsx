import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  BarChart3,
  Check,
  CheckCircle2,
  Database,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Link2,
  Lock,
  Mail,
  MonitorPlay,
  Phone,
  ShieldCheck,
  TrendingUp,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../types/portal';
import { ToolsYouLearnGrid } from './ProgramShowcaseBlocks';

type AuthMode = 'signin' | 'register' | 'forgot';
type ForgotStep = 'lookup' | 'verify';
type RecoveryMethod = 'inbuilt' | 'code';

const REMEMBERED_EMAIL_KEY = 'da_portal_remembered_email';

const STACK_TRACKS = [
  'Excel Analytics',
  'SQL Databases',
  'Python & Pandas',
  'Power BI & DAX',
  'Tableau Visuals',
  'Statistics & EDA',
];

const ROLE_OPTIONS: Array<{
  value: UserRole;
  label: string;
  shortLabel: string;
}> = [
  { value: 'student', label: 'Student', shortLabel: 'Student' },
  { value: 'admin', label: 'Faculty / Admin', shortLabel: 'Faculty / Admin' },
  { value: 'super_admin', label: 'Super Admin', shortLabel: 'Super Admin' },
];

interface AuthPortalProps {
  onOpenVerify: () => void;
}

export function AuthPortal({ onOpenVerify }: AuthPortalProps) {
  const {
    adminStatus,
    registerAccount,
    loginWithEmail,
    setupFirstAdmin,
    lookupPasswordResetAccount,
    requestPasswordReset,
    resetPasswordInbuilt,
    resetPasswordWithCode,
    loadingAction,
  } = useAuth();

  const [mode, setMode] = useState<AuthMode>('signin');
  const [selectedRole, setSelectedRole] = useState<UserRole>('student');
  const [forgotStep, setForgotStep] = useState<ForgotStep>('lookup');
  const [recoveryMethod, setRecoveryMethod] = useState<RecoveryMethod>('inbuilt');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Login & shared credentials
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberEmail, setRememberEmail] = useState(true);

  // Registration state
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [registerRecoveryPin, setRegisterRecoveryPin] = useState('');
  const [superAdminAuthPasscode, setSuperAdminAuthPasscode] = useState('');

  // Forgot password state
  const [lookupIdentifier, setLookupIdentifier] = useState('');
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recoveryPhone, setRecoveryPhone] = useState('');
  const [recoveryPin, setRecoveryPin] = useState('');
  const [codeIdentifier, setCodeIdentifier] = useState('');
  const [resetNote, setResetNote] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(REMEMBERED_EMAIL_KEY);
      if (saved) {
        setEmail(saved);
        setRememberEmail(true);
      }
    } catch {
      // Ignore storage access restrictions
    }
  }, []);

  const persistRememberedEmail = (targetEmail: string) => {
    try {
      if (rememberEmail && targetEmail.trim()) {
        window.localStorage.setItem(REMEMBERED_EMAIL_KEY, targetEmail.trim());
      } else {
        window.localStorage.removeItem(REMEMBERED_EMAIL_KEY);
      }
    } catch {
      // Ignore storage access restrictions
    }
  };

  const showFirstRunAdminSetup =
    selectedRole === 'super_admin' &&
    !adminStatus.adminClaimed &&
    !adminStatus.envAdminConfigured;

  const formatAuthError = (err: unknown): string => {
    return err instanceof Error ? err.message : String(err);
  };

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorMsg('');
    setSuccessMsg('');
    setShowPassword(false);
    if (nextMode === 'forgot') {
      setForgotStep('lookup');
      setRecoveryMethod('inbuilt');
      const seededEmail = email.trim();
      if (seededEmail) {
        setLookupIdentifier(seededEmail);
        setRecoveryEmail(seededEmail);
        setCodeIdentifier(seededEmail);
      }
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    persistRememberedEmail(email);
    try {
      if (showFirstRunAdminSetup) {
        if (fullName.trim().length < 2) {
          setErrorMsg('Please enter Super Admin full name.');
          return;
        }
        if (password.length < 8) {
          setErrorMsg('Super Admin password must be at least 8 characters long.');
          return;
        }
        if (registerRecoveryPin.trim() && !/^\d{4,8}$/.test(registerRecoveryPin.trim())) {
          setErrorMsg('Recovery PIN must be 4 to 8 digits.');
          return;
        }
        await setupFirstAdmin({
          fullName: fullName.trim(),
          email,
          password,
          phoneNumber: phoneNumber.trim() || undefined,
          recoveryPin: registerRecoveryPin.trim() || undefined,
        });
      } else {
        await loginWithEmail(email, password, selectedRole);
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
    const minPassLen = selectedRole === 'student' ? 6 : 8;
    if (password.length < minPassLen) {
      setErrorMsg(`Password must be at least ${minPassLen} characters long.`);
      return;
    }
    const cleanPin = registerRecoveryPin.trim();
    if (cleanPin && !/^\d{4,8}$/.test(cleanPin)) {
      setErrorMsg('Recovery PIN must be 4 to 8 digits.');
      return;
    }

    persistRememberedEmail(email);
    try {
      const outcome = await registerAccount({
        role: selectedRole,
        fullName: fullName.trim(),
        username: username.trim() || undefined,
        email: email.trim(),
        phoneNumber: phoneNumber.trim() || undefined,
        recoveryPin: cleanPin || undefined,
        password,
        superAdminAuthPasscode:
          selectedRole === 'super_admin' && superAdminAuthPasscode.trim()
            ? superAdminAuthPasscode
            : undefined,
      });

      if (outcome.pendingApproval) {
        setSuccessMsg(outcome.message);
        setPassword('');
        setRegisterRecoveryPin('');
        setSuperAdminAuthPasscode('');
      }
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    }
  };

  const handleLookupAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    const target = lookupIdentifier.trim();
    try {
      const res = await lookupPasswordResetAccount(target);
      if (res.identifierType === 'email') {
        setRecoveryEmail(target);
      } else {
        setRecoveryPhone(target);
      }
      setCodeIdentifier(target);
      setForgotStep('verify');
      setSuccessMsg(res.message);
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    }
  };

  const handleInbuiltReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await resetPasswordInbuilt({
        email: recoveryEmail.trim(),
        phoneNumber: recoveryPhone.trim(),
        recoveryPin: recoveryPin.trim() || undefined,
        newPassword,
      });
      setSuccessMsg(res.message);
      setEmail(recoveryEmail.trim());
      setRecoveryPin('');
      setNewPassword('');
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    }
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await requestPasswordReset({
        identifier: codeIdentifier.trim(),
        note: resetNote.trim() || undefined,
      });
      setSuccessMsg(res.message);
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    }
  };

  const handleCompleteReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await resetPasswordWithCode({
        identifier: codeIdentifier.trim(),
        resetCode: resetCode.trim(),
        newPassword,
      });
      setSuccessMsg(res.message);
      setResetCode('');
      setNewPassword('');
      if (codeIdentifier.includes('@')) {
        setEmail(codeIdentifier.trim());
      }
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    }
  };

  const scrollToStack = () => {
    const el = document.getElementById('curriculum-stack');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const activeRoleLabel =
    ROLE_OPTIONS.find((r) => r.value === selectedRole)?.label || 'Student';

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <main className="min-h-screen grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left Royal-Blue Brand & Program Showcase Panel */}
        <section
          aria-label="Program Overview"
          className="lg:col-span-6 relative overflow-hidden flex flex-col justify-between px-7 py-8 sm:px-10 sm:py-10 lg:px-12 lg:py-10 text-white"
          style={{
            background:
              'linear-gradient(145deg, #0c3aa2 0%, #1649c8 52%, #1d5de6 100%)',
          }}
        >
          {/* Subtle architectural grid overlay */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)',
              backgroundSize: '44px 44px',
            }}
          />

          {/* Soft ambient glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 top-1/2 -translate-y-1/2 w-[520px] h-[520px] rounded-full bg-sky-400/20 blur-3xl"
          />

          {/* Concentric orbit hub */}
          <div
            aria-hidden="true"
            className="pointer-events-none hidden sm:flex items-center justify-center absolute -right-12 md:-right-6 top-[56%] -translate-y-1/2 w-[460px] h-[460px]"
          >
            <div className="absolute w-[440px] h-[440px] rounded-full border border-dashed border-white/15 animate-orbit-cw-slow">
              <div className="absolute -top-5 left-1/2 -translate-x-1/2">
                <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/30 backdrop-blur-sm flex items-center justify-center shadow-lg animate-orbit-ccw-slow">
                  <GraduationCap className="w-4 h-4 text-blue-50" />
                </div>
              </div>
              <div className="absolute -bottom-5 left-1/2 -translate-x-1/2">
                <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/30 backdrop-blur-sm flex items-center justify-center shadow-lg animate-orbit-ccw-slow">
                  <MonitorPlay className="w-4 h-4 text-blue-50" />
                </div>
              </div>
            </div>

            <div className="absolute w-[310px] h-[310px] rounded-full border border-dashed border-white/20 animate-orbit-ccw-med">
              <div className="absolute top-1/2 -right-5 -translate-y-1/2">
                <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/30 backdrop-blur-sm flex items-center justify-center shadow-lg animate-orbit-cw-med">
                  <ShieldCheck className="w-4 h-4 text-blue-50" />
                </div>
              </div>
              <div className="absolute top-1/2 -left-5 -translate-y-1/2">
                <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/30 backdrop-blur-sm flex items-center justify-center shadow-lg animate-orbit-cw-med">
                  <Database className="w-4 h-4 text-blue-50" />
                </div>
              </div>
            </div>

            <div className="absolute w-[185px] h-[185px] rounded-full border border-white/25" />

            <div className="relative w-24 h-24 rounded-3xl bg-white/12 border border-white/25 backdrop-blur-md flex items-center justify-center shadow-[0_0_50px_rgba(96,165,250,0.45)]">
              <div className="w-[74px] h-[74px] rounded-2xl bg-gradient-to-br from-sky-400 via-blue-500 to-blue-700 border border-white/35 flex items-center justify-center shadow-inner">
                <span className="font-display font-extrabold text-3xl tracking-tight text-white">
                  D
                </span>
              </div>
            </div>
          </div>

          {/* Foreground content stack */}
          <div className="relative z-10 flex flex-col gap-7 max-w-lg">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-sky-400 via-blue-500 to-blue-700 border border-white/30 shadow-lg flex items-center justify-center shrink-0">
                <span className="font-display font-extrabold text-xl text-white leading-none">
                  D
                </span>
              </div>
              <div>
                <div className="font-display text-xl font-bold tracking-tight leading-none">
                  <span className="text-white">data</span>
                  <span className="text-sky-200 font-semibold">analyst</span>
                </div>
                <div className="mt-1.5 flex items-center gap-2 text-[10px] tracking-[0.2em] uppercase text-blue-100/85 font-semibold">
                  <span className="inline-block w-3 h-px bg-sky-300/70" aria-hidden="true" />
                  <span>Internship Portal</span>
                </div>
              </div>
            </div>

            <div>
              <div className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-white/10 border border-white/20 text-[11px] font-semibold tracking-wider text-blue-100 uppercase mb-4">
                Welcome to the Cohort Portal
              </div>

              <h1 className="font-display text-4xl sm:text-[46px] font-extrabold tracking-tight leading-[1.06] text-balance">
                <span className="block text-white">Master analytics.</span>
                <span className="block text-white">Build real projects.</span>
                <span className="block text-sky-200">Launch your career.</span>
              </h1>

              <p className="mt-4 text-sm sm:text-[15px] text-blue-100/90 leading-relaxed max-w-md">
                One connected platform to master Excel, SQL, Python, Power BI, and Tableau
                with interactive labs and industry projects.
              </p>
            </div>

            <div className="relative space-y-5 pt-1">
              <div
                aria-hidden="true"
                className="absolute left-5 top-5 bottom-5 w-px bg-white/25"
              />

              <div className="relative flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-white text-blue-700 shadow-md flex items-center justify-center shrink-0">
                  <BarChart3 className="w-5 h-5" />
                </div>
                <div className="pt-0.5">
                  <h2 className="text-sm font-semibold text-white">
                    Structured 10-module curriculum
                  </h2>
                  <p className="text-xs text-blue-100/85 mt-0.5 leading-relaxed">
                    Excel, SQL, Python, Statistics, Power BI, and Tableau in one place.
                  </p>
                </div>
              </div>

              <div className="relative flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-white text-blue-700 shadow-md flex items-center justify-center shrink-0">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <div className="pt-0.5">
                  <h2 className="text-sm font-semibold text-white">
                    Interactive labs &amp; progress tracking
                  </h2>
                  <p className="text-xs text-blue-100/85 mt-0.5 leading-relaxed">
                    Live formula sheets, SQL/Python sandboxes, quizzes, and cohort rankings.
                  </p>
                </div>
              </div>

              <div className="relative flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-white text-blue-700 shadow-md flex items-center justify-center shrink-0">
                  <Link2 className="w-5 h-5" />
                </div>
                <div className="pt-0.5">
                  <h2 className="text-sm font-semibold text-white">
                    Connected mentor &amp; project feedback
                  </h2>
                  <p className="text-xs text-blue-100/85 mt-0.5 leading-relaxed">
                    7 portfolio projects, rubric evaluations, and QR-verified certificates.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Horizontal Marquee Strip & Thought of the Day */}
          <div className="relative z-10 mt-8 space-y-4">
            <div
              className="marquee-container relative overflow-hidden py-1"
              style={{
                maskImage:
                  'linear-gradient(to right, transparent, black 8%, black 92%, transparent)',
                WebkitMaskImage:
                  'linear-gradient(to right, transparent, black 8%, black 92%, transparent)',
              }}
            >
              <div className="animate-marquee-tracks flex items-center gap-2.5 pr-2.5 w-max">
                {[...STACK_TRACKS, ...STACK_TRACKS].map((track, idx) => (
                  <button
                    key={`${track}-${idx}`}
                    type="button"
                    onClick={scrollToStack}
                    className="cursor-pointer inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-medium text-blue-50 transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>{track}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-white/[0.13] via-white/[0.08] to-sky-400/[0.12] border border-sky-200/30 backdrop-blur-md p-4 sm:p-5 shadow-[0_10px_30px_rgba(7,26,82,0.35)]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-thought-shimmer"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 inset-x-4 h-[2px] rounded-full bg-gradient-to-r from-transparent via-sky-300 to-transparent animate-thought-bottom-glow"
              />

              <div className="relative z-10">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.16em] text-sky-200 uppercase">
                    <span className="inline-block w-3.5 h-px bg-sky-300" aria-hidden="true" />
                    <span>Thought of the Day</span>
                  </div>
                  <span
                    aria-hidden="true"
                    className="font-display text-2xl leading-none text-sky-200/45 font-bold select-none"
                  >
                    &rdquo;
                  </span>
                </div>
                <p className="mt-2 text-xs sm:text-sm text-white font-medium leading-relaxed">
                  &ldquo;Without data, you&apos;re just another person with an opinion.&rdquo; — W.
                  Edwards Deming
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Right Authentication Panel */}
        <section
          aria-label="Portal Sign In"
          className="lg:col-span-6 relative flex flex-col justify-between px-6 py-6 sm:px-10 sm:py-8 lg:px-14"
          style={{
            background:
              'radial-gradient(circle at 20% 65%, rgba(219, 234, 254, 0.45) 0%, rgba(255, 255, 255, 1) 60%)',
          }}
        >
          {/* Top bar */}
          <div className="flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={scrollToStack}
              className="cursor-pointer text-xs font-medium text-slate-500 hover:text-blue-600 transition-colors whitespace-nowrap"
            >
              View 6-Month Curriculum Stack
            </button>
            <button
              type="button"
              onClick={onOpenVerify}
              className="cursor-pointer inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl shadow-xs transition-colors whitespace-nowrap shrink-0"
            >
              <Award className="w-4 h-4 text-blue-600" />
              Verify Certificate
            </button>
          </div>

          {/* Centered Form Area */}
          <div className="flex-1 flex items-center justify-center py-6">
            <div className="w-full max-w-[460px]">
              {/* Heading */}
              <div className="mb-5">
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                  {mode === 'signin'
                    ? showFirstRunAdminSetup
                      ? 'Initialize Super Admin'
                      : 'Sign in to Portal'
                    : mode === 'register'
                      ? `Register ${activeRoleLabel}`
                      : 'Recover your password'}
                </h2>
                <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">
                  {mode === 'signin'
                    ? showFirstRunAdminSetup
                      ? 'Create the founding Super Admin account to manage approvals, faculty, programs, and credentials.'
                      : 'Access your syllabus modules, interactive labs, projects, and certificate tracker.'
                    : mode === 'register'
                      ? selectedRole === 'super_admin' && adminStatus.superAdminCount === 0
                        ? 'Create the primary Super Admin account to unlock portal approvals and cohort governance.'
                        : 'Access your syllabus modules, interactive labs, projects, and certificate tracker.'
                      : 'Look up your account by Email ID or Mobile Number, then reset immediately via Inbuilt verification or a one-time code from the Super Admin Console.'}
                </p>
              </div>

              {/* Role Selector & Sign In / Register Switcher */}
              {mode !== 'forgot' && (
                <div className="space-y-2.5 mb-5">
                  <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100/90 border border-slate-200/80 rounded-xl">
                    {ROLE_OPTIONS.map((roleOpt) => {
                      const active = selectedRole === roleOpt.value;
                      return (
                        <button
                          key={roleOpt.value}
                          type="button"
                          onClick={() => {
                            setSelectedRole(roleOpt.value);
                            setErrorMsg('');
                            setSuccessMsg('');
                          }}
                          className={`cursor-pointer py-2 px-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                            active
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {roleOpt.shortLabel}
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100/90 border border-slate-200/80 rounded-xl">
                    <button
                      type="button"
                      onClick={() => switchMode('signin')}
                      className={`cursor-pointer py-2 px-3 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 ${
                        mode === 'signin'
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => switchMode('register')}
                      className={`cursor-pointer py-2 px-3 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 ${
                        mode === 'register'
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Register
                    </button>
                  </div>
                </div>
              )}

              {errorMsg && (
                <div className="mb-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 leading-relaxed">
                  {errorMsg}
                </div>
              )}

              {successMsg && (
                <div className="mb-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-start gap-2 leading-relaxed">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                  <span>{successMsg}</span>
                </div>
              )}

              {/* SIGN IN FORM */}
              {mode === 'signin' && (
                <form onSubmit={handleSignIn} className="space-y-4">
                  {showFirstRunAdminSetup && (
                    <>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          Super Admin Full Name
                        </label>
                        <input
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Program Director"
                          className="w-full px-3.5 py-3 text-sm bg-slate-50/90 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          Mobile number{' '}
                          <span className="font-normal text-slate-400">
                            (for inbuilt password recovery)
                          </span>
                        </label>
                        <div className="relative">
                          <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="tel"
                            value={phoneNumber}
                            onChange={(e) => setPhoneNumber(e.target.value)}
                            placeholder="e.g., +91 98765 43210"
                            className="w-full pl-10 pr-4 py-3 text-sm bg-slate-50/90 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          Recovery PIN{' '}
                          <span className="font-normal text-slate-400">
                            (optional, 4–8 digits)
                          </span>
                        </label>
                        <div className="relative">
                          <ShieldCheck className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type={showPassword ? 'text' : 'password'}
                            inputMode="numeric"
                            maxLength={8}
                            value={registerRecoveryPin}
                            onChange={(e) =>
                              setRegisterRecoveryPin(e.target.value.replace(/\D/g, '').slice(0, 8))
                            }
                            placeholder="Optional 4–8 digit PIN for password reset"
                            className="w-full pl-10 pr-4 py-3 text-sm font-mono bg-slate-50/90 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 placeholder:font-sans focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10"
                          />
                        </div>
                      </div>
                    </>
                  )}

                  <div>
                    <label
                      htmlFor="signin-email"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      {activeRoleLabel} Email
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="signin-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={
                          selectedRole === 'student'
                            ? 'student@university.edu'
                            : selectedRole === 'admin'
                              ? 'faculty@datacraft.academy'
                              : 'superadmin@datacraft.academy'
                        }
                        className="w-full pl-10 pr-4 py-3 text-sm bg-slate-50/90 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10 transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label
                        htmlFor="signin-password"
                        className="block text-xs font-semibold text-slate-700"
                      >
                        {showFirstRunAdminSetup ? 'Create Password (min 8 chars)' : 'Password'}
                      </label>
                      {!showFirstRunAdminSetup && (
                        <button
                          type="button"
                          onClick={() => switchMode('forgot')}
                          className="cursor-pointer text-xs font-semibold text-blue-600 hover:text-blue-700"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="signin-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={showFirstRunAdminSetup ? 8 : 1}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={`Enter ${activeRoleLabel} password`}
                        className="w-full pl-10 pr-11 py-3 text-sm bg-slate-50/90 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10 transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="cursor-pointer absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        aria-label="Toggle password visibility"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <label className="inline-flex items-center gap-2.5 cursor-pointer select-none pt-0.5">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={rememberEmail}
                      onClick={() => setRememberEmail((prev) => !prev)}
                      className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${
                        rememberEmail
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'bg-white border-slate-300 text-transparent'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </button>
                    <span className="text-xs font-medium text-slate-600">Remember my email</span>
                  </label>

                  <button
                    type="submit"
                    disabled={loadingAction}
                    className="cursor-pointer w-full py-3.5 px-5 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 disabled:opacity-60 rounded-xl shadow-lg shadow-blue-600/25 inline-flex items-center justify-center gap-2 transition-all"
                  >
                    <span>
                      {loadingAction
                        ? 'Signing in...'
                        : showFirstRunAdminSetup
                          ? 'Create Primary Super Admin'
                          : `Sign in as ${activeRoleLabel}`}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <p className="text-xs text-slate-500 text-center pt-1">
                    Don&apos;t have an account yet?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('register')}
                      className="cursor-pointer font-semibold text-blue-600 hover:text-blue-700"
                    >
                      Register for {activeRoleLabel} access
                    </button>
                  </p>
                </form>
              )}

              {/* REGISTER FORM (STUDENT, FACULTY/ADMIN, SUPER ADMIN) */}
              {mode === 'register' && (
                <form onSubmit={handleRegister} className="space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Full Name
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder={selectedRole === 'admin' ? 'Prof. Kavita Rao' : 'Aarav Mehta'}
                          className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-slate-50/90 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Username
                      </label>
                      <input
                        type="text"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder={selectedRole === 'admin' ? 'kavita_faculty' : 'aarav_codes'}
                        className="w-full px-3.5 py-2.5 text-sm bg-slate-50/90 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Email address
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={
                          selectedRole === 'student'
                            ? 'aarav@college.edu'
                            : selectedRole === 'admin'
                              ? 'faculty@datacraft.academy'
                              : 'superadmin@datacraft.academy'
                        }
                        className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50/90 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Mobile number{' '}
                      <span className="font-normal text-slate-400">
                        (for inbuilt password recovery)
                      </span>
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        placeholder="e.g., +91 98765 43210"
                        className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50/90 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Password
                      {selectedRole !== 'student' && (
                        <span className="font-normal text-slate-400"> (8+ characters)</span>
                      )}
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={selectedRole === 'student' ? 6 : 8}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="w-full pl-10 pr-11 py-2.5 text-sm bg-slate-50/90 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="cursor-pointer absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        aria-label="Toggle password visibility"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Recovery PIN{' '}
                      <span className="font-normal text-slate-400">
                        (optional, 4–8 digits for password reset)
                      </span>
                    </label>
                    <div className="relative">
                      <ShieldCheck className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        inputMode="numeric"
                        maxLength={8}
                        value={registerRecoveryPin}
                        onChange={(e) =>
                          setRegisterRecoveryPin(e.target.value.replace(/\D/g, '').slice(0, 8))
                        }
                        placeholder="Optional 4–8 digit PIN (or leave blank)"
                        className="w-full pl-10 pr-4 py-2.5 text-sm font-mono bg-slate-50/90 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 placeholder:font-sans focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10"
                      />
                    </div>
                  </div>

                  {(selectedRole === 'student' || selectedRole === 'admin') && (
                    <div className="flex items-start gap-2.5 pt-0.5 text-xs text-slate-500 leading-relaxed">
                      <KeyRound className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                      <span>
                        Your registration will be reviewed and approved by Super Admin before you
                        can sign in.
                      </span>
                    </div>
                  )}

                  {selectedRole === 'super_admin' && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Super Admin Authorization Passcode
                      </label>
                      <div className="relative">
                        <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="password"
                          value={superAdminAuthPasscode}
                          onChange={(e) => setSuperAdminAuthPasscode(e.target.value)}
                          placeholder={
                            adminStatus.superAdminCount === 0
                              ? 'Not required for first Super Admin (activates immediately)'
                              : 'Enter existing Super Admin password'
                          }
                          className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-slate-50/90 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10"
                        />
                      </div>
                    </div>
                  )}

                  <label className="inline-flex items-center gap-2.5 cursor-pointer select-none pt-0.5">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={rememberEmail}
                      onClick={() => setRememberEmail((prev) => !prev)}
                      className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${
                        rememberEmail
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'bg-white border-slate-300 text-transparent'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </button>
                    <span className="text-xs font-medium text-slate-600">Remember my email</span>
                  </label>

                  <button
                    type="submit"
                    disabled={loadingAction}
                    className="cursor-pointer w-full py-3.5 px-5 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 disabled:opacity-60 rounded-xl shadow-lg shadow-blue-600/25 inline-flex items-center justify-center gap-2 transition-all"
                  >
                    <span>
                      {loadingAction
                        ? 'Submitting Registration...'
                        : `Register ${activeRoleLabel} Account`}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <p className="text-xs text-slate-500 text-center pt-1">
                    Already approved?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('signin')}
                      className="cursor-pointer font-semibold text-blue-600 hover:text-blue-700"
                    >
                      Sign in to your portal
                    </button>
                  </p>
                </form>
              )}

              {/* FORGOT PASSWORD RECOVERY */}
              {mode === 'forgot' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setForgotStep('lookup');
                        setErrorMsg('');
                      }}
                      className={`cursor-pointer py-2 px-3 rounded-xl border text-xs font-semibold transition-all ${
                        forgotStep === 'lookup'
                          ? 'bg-blue-50 border-blue-500 text-blue-800'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      1. Find Account
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setForgotStep('verify');
                        setErrorMsg('');
                      }}
                      className={`cursor-pointer py-2 px-3 rounded-xl border text-xs font-semibold transition-all ${
                        forgotStep === 'verify'
                          ? 'bg-blue-50 border-blue-500 text-blue-800'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      2. Verify &amp; Reset
                    </button>
                  </div>

                  {forgotStep === 'lookup' ? (
                    <form onSubmit={handleLookupAccount} className="space-y-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          Registered Email ID or Mobile Number
                        </label>
                        <div className="relative">
                          <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            required
                            value={lookupIdentifier}
                            onChange={(e) => setLookupIdentifier(e.target.value)}
                            placeholder="you@example.com or +91 98765 43210"
                            className="w-full pl-10 pr-4 py-3 text-sm bg-slate-50/90 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10"
                          />
                        </div>
                        <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">
                          No external email or SMS configuration is required. Look up your account to
                          verify via your registered Email &amp; Mobile or a Super Admin code.
                        </p>
                      </div>

                      <button
                        type="submit"
                        disabled={loadingAction}
                        className="cursor-pointer w-full py-3.5 px-5 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 disabled:opacity-60 rounded-xl shadow-lg shadow-blue-600/25 inline-flex items-center justify-center gap-2 transition-all"
                      >
                        <span>{loadingAction ? 'Checking...' : 'Continue to Verification'}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </form>
                  ) : (
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100/90 border border-slate-200/80 rounded-xl">
                        <button
                          type="button"
                          onClick={() => {
                            setRecoveryMethod('inbuilt');
                            setErrorMsg('');
                          }}
                          className={`cursor-pointer py-2 px-2.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
                            recoveryMethod === 'inbuilt'
                              ? 'bg-blue-600 text-white shadow-sm'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Inbuilt (Email &amp; Mobile)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRecoveryMethod('code');
                            setErrorMsg('');
                          }}
                          className={`cursor-pointer py-2 px-2.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
                            recoveryMethod === 'code'
                              ? 'bg-blue-600 text-white shadow-sm'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Super Admin Code
                        </button>
                      </div>

                      {recoveryMethod === 'inbuilt' ? (
                        <form onSubmit={handleInbuiltReset} className="space-y-3.5">
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                              Registered Email ID
                            </label>
                            <div className="relative">
                              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                              <input
                                type="email"
                                required
                                value={recoveryEmail}
                                onChange={(e) => setRecoveryEmail(e.target.value)}
                                placeholder="you@example.com"
                                className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50/90 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                              Registered Mobile Number
                            </label>
                            <div className="relative">
                              <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                              <input
                                type="tel"
                                required
                                value={recoveryPhone}
                                onChange={(e) => setRecoveryPhone(e.target.value)}
                                placeholder="+91 98765 43210"
                                className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50/90 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                              Recovery PIN{' '}
                              <span className="font-normal text-slate-400">
                                (only if set during registration or in Profile)
                              </span>
                            </label>
                            <div className="relative">
                              <ShieldCheck className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                              <input
                                type={showPassword ? 'text' : 'password'}
                                inputMode="numeric"
                                maxLength={8}
                                value={recoveryPin}
                                onChange={(e) =>
                                  setRecoveryPin(e.target.value.replace(/\D/g, '').slice(0, 8))
                                }
                                placeholder="Leave blank if you did not set a PIN"
                                className="w-full pl-10 pr-4 py-2.5 text-sm font-mono bg-slate-50/90 border border-slate-200 rounded-xl text-slate-900 placeholder:font-sans focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                              New Password
                            </label>
                            <div className="relative">
                              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                              <input
                                type={showPassword ? 'text' : 'password'}
                                required
                                minLength={6}
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                placeholder="Enter your new password"
                                className="w-full pl-10 pr-11 py-2.5 text-sm bg-slate-50/90 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10"
                              />
                              <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="cursor-pointer absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                aria-label="Toggle password visibility"
                              >
                                {showPassword ? (
                                  <EyeOff className="w-4 h-4" />
                                ) : (
                                  <Eye className="w-4 h-4" />
                                )}
                              </button>
                            </div>
                          </div>

                          <button
                            type="submit"
                            disabled={loadingAction}
                            className="cursor-pointer w-full py-3.5 px-5 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 disabled:opacity-60 rounded-xl shadow-lg shadow-blue-600/25 inline-flex items-center justify-center gap-2 transition-all"
                          >
                            <KeyRound className="w-4 h-4" />
                            <span>
                              {loadingAction
                                ? 'Verifying & Updating...'
                                : 'Verify & Reset Password'}
                            </span>
                          </button>
                        </form>
                      ) : (
                        <div className="space-y-4">
                          <form
                            onSubmit={handleRequestReset}
                            className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3"
                          >
                            <div className="text-xs font-semibold text-slate-800">
                              Request a one-time code from Super Admin
                            </div>
                            <input
                              type="text"
                              required
                              value={codeIdentifier}
                              onChange={(e) => setCodeIdentifier(e.target.value)}
                              placeholder="Registered Email ID or Mobile Number"
                              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                            />
                            <input
                              type="text"
                              value={resetNote}
                              onChange={(e) => setResetNote(e.target.value)}
                              placeholder="Optional verification note (e.g., cohort batch)"
                              className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                            />
                            <button
                              type="submit"
                              disabled={loadingAction}
                              className="cursor-pointer w-full py-2 px-4 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 disabled:opacity-60 rounded-lg inline-flex items-center justify-center gap-1.5"
                            >
                              <KeyRound className="w-3.5 h-3.5" />
                              <span>
                                {loadingAction ? 'Submitting...' : 'Request One-Time Reset Code'}
                              </span>
                            </button>
                          </form>

                          <form onSubmit={handleCompleteReset} className="space-y-3">
                            <div>
                              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                Registered Email ID or Mobile Number
                              </label>
                              <div className="relative">
                                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                                <input
                                  type="text"
                                  required
                                  value={codeIdentifier}
                                  onChange={(e) => setCodeIdentifier(e.target.value)}
                                  placeholder="you@example.com or +91 98765 43210"
                                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50/90 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10"
                                />
                              </div>
                            </div>

                            <div>
                              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                6-Character One-Time Reset Code
                              </label>
                              <input
                                type="text"
                                required
                                value={resetCode}
                                onChange={(e) => setResetCode(e.target.value.toUpperCase())}
                                placeholder="e.g. X7K9M2"
                                className="w-full px-3.5 py-2.5 text-sm font-mono uppercase tracking-widest bg-slate-50/90 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10"
                              />
                            </div>

                            <div>
                              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                New Password
                              </label>
                              <div className="relative">
                                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                                <input
                                  type={showPassword ? 'text' : 'password'}
                                  required
                                  minLength={6}
                                  value={newPassword}
                                  onChange={(e) => setNewPassword(e.target.value)}
                                  placeholder="Enter your new password"
                                  className="w-full pl-10 pr-11 py-2.5 text-sm bg-slate-50/90 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10"
                                />
                                <button
                                  type="button"
                                  onClick={() => setShowPassword(!showPassword)}
                                  className="cursor-pointer absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                  aria-label="Toggle password visibility"
                                >
                                  {showPassword ? (
                                    <EyeOff className="w-4 h-4" />
                                  ) : (
                                    <Eye className="w-4 h-4" />
                                  )}
                                </button>
                              </div>
                            </div>

                            <button
                              type="submit"
                              disabled={loadingAction}
                              className="cursor-pointer w-full py-3.5 px-5 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 disabled:opacity-60 rounded-xl shadow-lg shadow-blue-600/25 inline-flex items-center justify-center gap-2 transition-all"
                            >
                              <KeyRound className="w-4 h-4" />
                              <span>
                                {loadingAction ? 'Updating Password...' : 'Set New Password'}
                              </span>
                            </button>
                          </form>
                        </div>
                      )}
                    </div>
                  )}

                  <p className="text-xs text-slate-500 text-center pt-1">
                    Remembered your password?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('signin')}
                      className="cursor-pointer font-semibold text-blue-600 hover:text-blue-700"
                    >
                      Back to Sign In
                    </button>
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="text-center text-xs text-slate-400">
            Data Analyst Internship Portal · 6-Month Cohort Program
          </div>
        </section>
      </main>

      <section
        id="curriculum-stack"
        className="bg-slate-50 border-t border-slate-200 px-6 sm:px-10 py-10"
      >
        <div className="max-w-5xl mx-auto">
          <ToolsYouLearnGrid />
        </div>
      </section>
    </div>
  );
}
