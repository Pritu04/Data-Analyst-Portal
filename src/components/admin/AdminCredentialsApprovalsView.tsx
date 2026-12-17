import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Mail,
  RefreshCw,
  Search,
  Shield,
  ShieldCheck,
  ShieldPlus,
  Trash2,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react';
import type { ManagedAccountSummary, PasswordResetRequest, UserRole } from '../../types/portal';
import { EmptyState, ResponsiveModal, StatusTag, formatPortalDateTime } from '../ui/PortalPrimitives';

interface AdminCredentialsApprovalsViewProps {
  currentUserUid: string;
  accounts: ManagedAccountSummary[];
  resetRequests: PasswordResetRequest[];
  loading: boolean;
  onRefresh: () => Promise<void>;
  onApproveAccount: (uid: string) => Promise<void>;
  onDeclineAccount: (uid: string) => Promise<void>;
  onRegeneratePassword: (uid: string) => Promise<{ account: ManagedAccountSummary; newPassword: string }>;
  onChangePassword: (
    uid: string,
    newPassword: string
  ) => Promise<{ account: ManagedAccountSummary; newPassword: string }>;
  onIssueResetCode: (
    requestId: string
  ) => Promise<{ resetRequest: PasswordResetRequest; issuedCode: string }>;
  onDismissResetRequest: (requestId: string) => Promise<void>;
}

const ROLE_LABELS: Record<UserRole, string> = {
  student: 'Student',
  admin: 'Faculty / Admin',
  super_admin: 'Super Admin',
};

export function AdminCredentialsApprovalsView({
  currentUserUid,
  accounts,
  resetRequests,
  loading,
  onRefresh,
  onApproveAccount,
  onDeclineAccount,
  onRegeneratePassword,
  onChangePassword,
  onIssueResetCode,
  onDismissResetRequest,
}: AdminCredentialsApprovalsViewProps) {
  const [roleFilter, setRoleFilter] = useState<'all' | 'Pending' | UserRole>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [revealAll, setRevealAll] = useState(false);
  const [revealedUids, setRevealedUids] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [issuedCodesById, setIssuedCodesById] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Change password modal
  const [passwordTarget, setPasswordTarget] = useState<ManagedAccountSummary | null>(null);
  const [customPassword, setCustomPassword] = useState('');
  const [showCustomPassword, setShowCustomPassword] = useState(true);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  const pendingAccounts = useMemo(
    () => accounts.filter((a) => a.internshipStatus === 'Pending'),
    [accounts]
  );

  const openResetRequests = useMemo(
    () => resetRequests.filter((r) => r.status !== 'Completed'),
    [resetRequests]
  );

  const counts = useMemo(() => {
    return {
      total: accounts.length,
      pending: pendingAccounts.length,
      students: accounts.filter((a) => a.role === 'student').length,
      faculty: accounts.filter((a) => a.role === 'admin').length,
      superAdmins: accounts.filter((a) => a.role === 'super_admin').length,
      openResets: openResetRequests.length,
    };
  }, [accounts, pendingAccounts.length, openResetRequests.length]);

  const filteredAccounts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return accounts.filter((acc) => {
      if (roleFilter === 'Pending' && acc.internshipStatus !== 'Pending') return false;
      if (
        roleFilter !== 'all' &&
        roleFilter !== 'Pending' &&
        acc.role !== roleFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        acc.fullName.toLowerCase().includes(q) ||
        acc.email.toLowerCase().includes(q) ||
        (acc.collegeName || '').toLowerCase().includes(q) ||
        (acc.degree || '').toLowerCase().includes(q)
      );
    });
  }, [accounts, roleFilter, searchTerm]);

  const accountByUid = useMemo(
    () => new Map(accounts.map((a) => [a.uid, a])),
    [accounts]
  );

  const copyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((curr) => (curr === key ? null : curr));
      }, 1800);
    } catch {
      // Clipboard API fallback ignored
    }
  };

  const toggleReveal = (uid: string) => {
    setRevealedUids((prev) => ({ ...prev, [uid]: !prev[uid] }));
  };

  const handleApprove = async (acc: ManagedAccountSummary) => {
    setBusyKey(`approve:${acc.uid}`);
    setNotice(null);
    try {
      await onApproveAccount(acc.uid);
      setNotice({
        type: 'success',
        text: `Approved ${acc.fullName} (${ROLE_LABELS[acc.role]}). They can now sign in.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to approve account.',
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleDeclineOrSuspend = async (acc: ManagedAccountSummary) => {
    setBusyKey(`decline:${acc.uid}`);
    setNotice(null);
    try {
      await onDeclineAccount(acc.uid);
      setNotice({
        type: 'success',
        text: `${acc.fullName} (${acc.email}) has been suspended/declined.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to suspend account.',
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleRegenerate = async (acc: ManagedAccountSummary) => {
    setBusyKey(`regen:${acc.uid}`);
    setNotice(null);
    try {
      const res = await onRegeneratePassword(acc.uid);
      setRevealedUids((prev) => ({ ...prev, [acc.uid]: true }));
      setNotice({
        type: 'success',
        text: `Regenerated password for ${acc.email}: ${res.newPassword}`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to regenerate password.',
      });
    } finally {
      setBusyKey(null);
    }
  };

  const openChangePasswordModal = (acc: ManagedAccountSummary) => {
    setPasswordTarget(acc);
    setCustomPassword('');
    setShowCustomPassword(true);
    setPasswordError('');
  };

  const handleSaveCustomPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordTarget) return;
    setPasswordError('');
    const minLen = passwordTarget.role === 'student' ? 6 : 8;
    if (customPassword.length < minLen) {
      setPasswordError(`Password must be at least ${minLen} characters for ${ROLE_LABELS[passwordTarget.role]}.`);
      return;
    }
    setSavingPassword(true);
    try {
      const res = await onChangePassword(passwordTarget.uid, customPassword);
      setRevealedUids((prev) => ({ ...prev, [passwordTarget.uid]: true }));
      setNotice({
        type: 'success',
        text: `Updated password for ${passwordTarget.email}: ${res.newPassword}`,
      });
      setPasswordTarget(null);
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleIssueCode = async (req: PasswordResetRequest) => {
    setBusyKey(`issue:${req.id}`);
    setNotice(null);
    try {
      const result = await onIssueResetCode(req.id);
      setIssuedCodesById((prev) => ({ ...prev, [req.id]: result.issuedCode }));
      setNotice({
        type: 'success',
        text: `Issued one-time 6-character reset code ${result.issuedCode} for ${req.email}. Share this code securely with the user (hashed in storage).`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to issue reset code.',
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleDismissReset = async (req: PasswordResetRequest) => {
    setBusyKey(`dismiss:${req.id}`);
    setNotice(null);
    try {
      await onDismissResetRequest(req.id);
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to dismiss reset request.',
      });
    } finally {
      setBusyKey(null);
    }
  };

  const renderRoleBadge = (role: UserRole) => {
    if (role === 'super_admin') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded-md border bg-violet-50 text-violet-800 border-violet-200">
          <ShieldPlus className="w-3 h-3" />
          Super Admin
        </span>
      );
    }
    if (role === 'admin') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded-md border bg-indigo-50 text-indigo-800 border-indigo-200">
          <Shield className="w-3 h-3" />
          Faculty / Admin
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded-md border bg-sky-50 text-sky-800 border-sky-200">
        <GraduationCap className="w-3 h-3" />
        Student
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            Approvals, Password Recovery &amp; Credential Vault
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Approve new Student, Faculty, and Super Admin registrations, resolve forgot-password
            requests, view emails &amp; passwords, or change/regenerate any password.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setRevealAll((prev) => !prev)}
            className="cursor-pointer inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl transition-colors whitespace-nowrap"
          >
            {revealAll ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {revealAll ? 'Hide All Passwords' : 'Show All Passwords'}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onRefresh}
            className="cursor-pointer inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-xl shadow-xs transition-colors whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Vault
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Pending Approvals</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="font-display text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {counts.pending}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Reset Requests</span>
            <KeyRound className="w-4 h-4 text-rose-600" />
          </div>
          <div className="font-display text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {counts.openResets}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Students</span>
            <GraduationCap className="w-4 h-4 text-sky-600" />
          </div>
          <div className="font-display text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {counts.students}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Faculty / Admins</span>
            <Shield className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="font-display text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {counts.faculty}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Super Admins</span>
            <ShieldCheck className="w-4 h-4 text-violet-600" />
          </div>
          <div className="font-display text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {counts.superAdmins}
          </div>
        </div>
      </div>

      {notice && (
        <div
          className={`p-3.5 rounded-xl border text-sm flex items-center justify-between gap-3 ${
            notice.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <span className="break-all">{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-xs font-semibold opacity-75 hover:opacity-100 cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Pending Registration Approvals Section */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-amber-50/60">
          <div className="flex items-center gap-2.5">
            <Clock className="w-4 h-4 text-amber-600" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Pending Account Approvals ({pendingAccounts.length})
              </h3>
              <p className="text-xs text-slate-600">
                Newly registered Students and Faculty cannot sign in until approved here.
              </p>
            </div>
          </div>
        </div>

        {pendingAccounts.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            All registrations have been reviewed — no pending accounts right now.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {pendingAccounts.map((acc) => (
              <div
                key={acc.uid}
                className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">{acc.fullName}</span>
                    {renderRoleBadge(acc.role)}
                    <StatusTag status={acc.internshipStatus} />
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1 font-medium text-slate-800">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      {acc.email}
                    </span>
                    {acc.collegeName && <span>· {acc.collegeName}</span>}
                    {acc.degree && <span>· {acc.degree}</span>}
                    <span>· Registered {formatPortalDateTime(acc.createdAt)}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busyKey === `approve:${acc.uid}`}
                    onClick={() => handleApprove(acc)}
                    className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 rounded-lg transition-colors"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    Approve Access
                  </button>
                  <button
                    type="button"
                    disabled={busyKey === `decline:${acc.uid}`}
                    onClick={() => handleDeclineOrSuspend(acc)}
                    className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 disabled:opacity-60 rounded-lg transition-colors"
                  >
                    <UserX className="w-3.5 h-3.5" />
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Forgot Password Requests Queue */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50">
          <div className="flex items-center gap-2.5">
            <KeyRound className="w-4 h-4 text-blue-600" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Forgot Password Requests ({openResetRequests.length} active)
              </h3>
              <p className="text-xs text-slate-500">
                Issue a 6-character reset code for the user, or regenerate/change their password directly.
              </p>
            </div>
          </div>
        </div>

        {resetRequests.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">
            No password reset requests have been submitted yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {resetRequests.map((req) => {
              const linkedAccount = accountByUid.get(req.uid);
              const transientCode = issuedCodesById[req.id];
              return (
                <div
                  key={req.id}
                  className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">{req.fullName}</span>
                      {renderRoleBadge(req.role)}
                      <span
                        className={`px-2 py-0.5 text-[11px] font-semibold rounded-md border ${
                          req.status === 'Code Issued'
                            ? 'bg-blue-50 text-blue-800 border-blue-200'
                            : req.status === 'Completed'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {req.status}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                      <span className="font-medium text-slate-800">{req.email}</span>
                      {linkedAccount?.phoneNumber &&
                        linkedAccount.phoneNumber !== 'Not provided' && (
                          <span>· {linkedAccount.phoneNumber}</span>
                        )}
                      <span>· Requested {formatPortalDateTime(req.requestedAt)}</span>
                      {req.note && <span className="text-slate-500">· Note: &ldquo;{req.note}&rdquo;</span>}
                    </div>

                    {req.status === 'Code Issued' && transientCode ? (
                      <div className="inline-flex items-center gap-2 mt-1.5 px-3 py-1.5 rounded-lg bg-blue-50 border border-blue-200 text-xs">
                        <span className="text-blue-700 font-medium">One-Time Code:</span>
                        <code className="font-mono font-bold text-blue-950 tracking-widest">
                          {transientCode}
                        </code>
                        <button
                          type="button"
                          onClick={() => copyText(`code:${req.id}`, transientCode)}
                          className="cursor-pointer inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold text-blue-700 bg-white border border-blue-200 rounded hover:bg-blue-100"
                        >
                          {copiedKey === `code:${req.id}` ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-600" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              Copy
                            </>
                          )}
                        </button>
                      </div>
                    ) : req.status === 'Code Issued' ? (
                      <div className="inline-flex items-center gap-2 mt-1.5 px-3 py-1 rounded-lg bg-slate-100 border border-slate-200 text-[11px] text-slate-600">
                        One-time code active (hashed in storage) — click Reissue Code to generate a new viewable code.
                      </div>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {req.status !== 'Completed' && (
                      <>
                        <button
                          type="button"
                          disabled={busyKey === `issue:${req.id}`}
                          onClick={() => handleIssueCode(req)}
                          className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          {req.status === 'Code Issued' ? 'Reissue Code' : 'Issue Reset Code'}
                        </button>

                        {linkedAccount && (
                          <>
                            <button
                              type="button"
                              disabled={busyKey === `regen:${linkedAccount.uid}`}
                              onClick={() => handleRegenerate(linkedAccount)}
                              className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              Regenerate Password
                            </button>
                            <button
                              type="button"
                              onClick={() => openChangePasswordModal(linkedAccount)}
                              className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                            >
                              Change Password
                            </button>
                          </>
                        )}
                      </>
                    )}
                    <button
                      type="button"
                      disabled={busyKey === `dismiss:${req.id}`}
                      onClick={() => handleDismissReset(req)}
                      className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg"
                      title="Dismiss request"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* All Accounts & Credentials Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200/80">
            {(
              [
                { id: 'all', label: `All (${counts.total})` },
                { id: 'Pending', label: `Pending (${counts.pending})` },
                { id: 'student', label: `Students (${counts.students})` },
                { id: 'admin', label: `Faculty (${counts.faculty})` },
                { id: 'super_admin', label: `Super Admins (${counts.superAdmins})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setRoleFilter(tab.id)}
                className={`cursor-pointer px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  roleFilter === tab.id
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search name, email, or college..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-blue-600"
            />
          </div>
        </div>

        {filteredAccounts.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={Users}
              title="No Matching Accounts"
              description="Try clearing your search or switching the role filter."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3.5 font-medium">User &amp; Role</th>
                  <th className="px-5 py-3.5 font-medium">Email</th>
                  <th className="px-5 py-3.5 font-medium">Password</th>
                  <th className="px-5 py-3.5 font-medium">Status</th>
                  <th className="px-5 py-3.5 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAccounts.map((acc) => {
                  const isSelf = acc.uid === currentUserUid;
                  const isShown = revealAll || Boolean(revealedUids[acc.uid]);
                  const hasPassword = Boolean(acc.visiblePassword);
                  return (
                    <tr key={acc.uid} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-slate-900">{acc.fullName}</span>
                          {renderRoleBadge(acc.role)}
                          {isSelf && (
                            <span className="text-[11px] font-semibold text-blue-700">· You</span>
                          )}
                        </div>
                        {(acc.collegeName || acc.degree) && (
                          <div className="text-xs text-slate-500 mt-0.5">
                            {[acc.degree, acc.collegeName].filter(Boolean).join(' · ')}
                          </div>
                        )}
                      </td>

                      <td className="px-5 py-3.5">
                        <div className="inline-flex items-center gap-2">
                          <span className="text-xs font-mono text-slate-800">{acc.email}</span>
                          <button
                            type="button"
                            onClick={() => copyText(`email:${acc.uid}`, acc.email)}
                            className="cursor-pointer p-1 text-slate-400 hover:text-blue-600 rounded"
                            title="Copy email"
                          >
                            {copiedKey === `email:${acc.uid}` ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>

                      <td className="px-5 py-3.5">
                        {hasPassword ? (
                          <div className="inline-flex items-center gap-1.5">
                            <code className="px-2 py-1 rounded bg-slate-100 border border-slate-200 text-xs font-mono text-slate-800">
                              {isShown ? acc.visiblePassword : '••••••••••••'}
                            </code>
                            <button
                              type="button"
                              onClick={() => toggleReveal(acc.uid)}
                              className="cursor-pointer p-1 text-slate-500 hover:text-slate-900 rounded"
                              title={isShown ? 'Hide password' : 'Show password'}
                            >
                              {isShown ? (
                                <EyeOff className="w-3.5 h-3.5" />
                              ) : (
                                <Eye className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                copyText(`pw:${acc.uid}`, acc.visiblePassword || '')
                              }
                              className="cursor-pointer p-1 text-slate-500 hover:text-blue-600 rounded"
                              title="Copy password"
                            >
                              {copiedKey === `pw:${acc.uid}` ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400 italic">
                            Legacy account — regenerate or change to view
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-3.5">
                        <StatusTag status={acc.internshipStatus} />
                      </td>

                      <td className="px-5 py-3.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openChangePasswordModal(acc)}
                            className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                            Change
                          </button>

                          <button
                            type="button"
                            disabled={busyKey === `regen:${acc.uid}`}
                            onClick={() => handleRegenerate(acc)}
                            className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-md disabled:opacity-60"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            Regenerate
                          </button>

                          {acc.internshipStatus === 'Pending' && (
                            <button
                              type="button"
                              disabled={busyKey === `approve:${acc.uid}`}
                              onClick={() => handleApprove(acc)}
                              className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-md disabled:opacity-60"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              Approve
                            </button>
                          )}

                          {!isSelf && acc.internshipStatus === 'Suspended' && (
                            <button
                              type="button"
                              disabled={busyKey === `approve:${acc.uid}`}
                              onClick={() => handleApprove(acc)}
                              className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md disabled:opacity-60"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              Activate
                            </button>
                          )}

                          {!isSelf && acc.internshipStatus !== 'Suspended' && (
                            <button
                              type="button"
                              disabled={busyKey === `decline:${acc.uid}`}
                              onClick={() => handleDeclineOrSuspend(acc)}
                              className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-md disabled:opacity-60"
                            >
                              <UserX className="w-3.5 h-3.5" />
                              {acc.internshipStatus === 'Pending' ? 'Decline' : 'Suspend'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Change Password Modal */}
      <ResponsiveModal
        open={Boolean(passwordTarget)}
        onClose={() => setPasswordTarget(null)}
        title={passwordTarget ? `Change Password · ${passwordTarget.fullName}` : 'Change Password'}
        subtitle={
          passwordTarget
            ? `${passwordTarget.email} (${ROLE_LABELS[passwordTarget.role]})`
            : undefined
        }
        maxWidthClass="sm:max-w-md"
      >
        <form onSubmit={handleSaveCustomPassword} className="space-y-4">
          {passwordError && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {passwordError}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              New Password (min {passwordTarget?.role === 'student' ? 6 : 8} characters)
            </label>
            <div className="relative">
              <input
                type={showCustomPassword ? 'text' : 'password'}
                required
                minLength={passwordTarget?.role === 'student' ? 6 : 8}
                value={customPassword}
                onChange={(e) => setCustomPassword(e.target.value)}
                placeholder="Enter new password"
                className="w-full pl-3.5 pr-10 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <button
                type="button"
                onClick={() => setShowCustomPassword((p) => !p)}
                className="cursor-pointer absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                {showCustomPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setPasswordTarget(null)}
              className="cursor-pointer px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingPassword}
              className="cursor-pointer px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg"
            >
              {savingPassword ? 'Updating...' : 'Save New Password'}
            </button>
          </div>
        </form>
      </ResponsiveModal>
    </div>
  );
}
