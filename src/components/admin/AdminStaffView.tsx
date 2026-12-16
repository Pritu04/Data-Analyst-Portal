import React, { useMemo, useState } from 'react';
import {
  Activity,
  Check,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Mail,
  Phone,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react';
import type { StaffAccountSummary } from '../../lib/portalService';
import type { Assignment, Evaluation, SyllabusModule, UserProfile } from '../../types/portal';
import { EmptyState, ResponsiveModal, StatusTag, formatPortalDateTime } from '../ui/PortalPrimitives';

interface AdminStaffViewProps {
  currentUserUid: string;
  staff: StaffAccountSummary[];
  loading: boolean;
  modules?: SyllabusModule[];
  assignments?: Assignment[];
  students?: UserProfile[];
  evaluations?: Evaluation[];
  onOpenTracker?: () => void;
  onCreateStaff: (params: {
    fullName: string;
    email: string;
    password: string;
    role: 'admin' | 'super_admin';
    title?: string;
    phoneNumber?: string;
  }) => Promise<void>;
  onUpdateStaff: (
    uid: string,
    updates: {
      fullName?: string;
      title?: string;
      phoneNumber?: string;
      role?: 'admin' | 'super_admin';
      internshipStatus?: 'Active' | 'Suspended' | 'Pending';
      newPassword?: string;
    }
  ) => Promise<void>;
  onRegeneratePassword?: (uid: string) => Promise<{ newPassword: string }>;
  onDeleteStaff: (uid: string) => Promise<void>;
}

export function AdminStaffView({
  currentUserUid,
  staff,
  loading,
  modules = [],
  assignments = [],
  students = [],
  evaluations = [],
  onOpenTracker,
  onCreateStaff,
  onUpdateStaff,
  onRegeneratePassword,
  onDeleteStaff,
}: AdminStaffViewProps) {
  const [roleFilter, setRoleFilter] = useState<'all' | 'super_admin' | 'admin'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [revealedUids, setRevealedUids] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingMember, setEditingMember] = useState<StaffAccountSummary | null>(null);
  const [confirmDeleteUid, setConfirmDeleteUid] = useState<string | null>(null);
  const [busyUid, setBusyUid] = useState<string | null>(null);

  // Create form state
  const [newFullName, setNewFullName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState<'admin' | 'super_admin'>('admin');
  const [newTitle, setNewTitle] = useState('Analytics Faculty');
  const [newPhone, setNewPhone] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  // Edit form state
  const [editFullName, setEditFullName] = useState('');
  const [editRole, setEditRole] = useState<'admin' | 'super_admin'>('admin');
  const [editTitle, setEditTitle] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editStatus, setEditStatus] = useState<'Active' | 'Suspended'>('Active');
  const [editPassword, setEditPassword] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState('');

  const counts = useMemo(() => {
    const superAdmins = staff.filter((s) => s.role === 'super_admin').length;
    const faculty = staff.filter((s) => s.role === 'admin').length;
    const active = staff.filter((s) => s.internshipStatus !== 'Suspended').length;
    return { total: staff.length, superAdmins, faculty, active };
  }, [staff]);

  const filteredStaff = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return staff.filter((member) => {
      if (roleFilter !== 'all' && member.role !== roleFilter) return false;
      if (!q) return true;
      return (
        member.fullName.toLowerCase().includes(q) ||
        member.email.toLowerCase().includes(q) ||
        member.degree.toLowerCase().includes(q)
      );
    });
  }, [staff, roleFilter, searchTerm]);

  const openCreateModal = () => {
    setNewFullName('');
    setNewEmail('');
    setNewRole('admin');
    setNewTitle('Analytics Faculty');
    setNewPhone('');
    setNewPassword('');
    setCreateError('');
    setShowCreateModal(true);
  };

  const openEditModal = (member: StaffAccountSummary) => {
    setEditingMember(member);
    setEditFullName(member.fullName);
    setEditRole(member.role);
    setEditTitle(member.degree);
    setEditPhone(member.phoneNumber === 'Not provided' ? '' : member.phoneNumber);
    setEditStatus(member.internshipStatus === 'Suspended' ? 'Suspended' : 'Active');
    setEditPassword('');
    setEditError('');
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError('');
    if (newPassword.length < 8) {
      setCreateError('Password must be at least 8 characters long.');
      return;
    }
    setCreating(true);
    try {
      await onCreateStaff({
        fullName: newFullName.trim(),
        email: newEmail.trim(),
        password: newPassword,
        role: newRole,
        title: newTitle.trim() || (newRole === 'super_admin' ? 'Super Administrator' : 'Analytics Faculty'),
        phoneNumber: newPhone.trim() || undefined,
      });
      setShowCreateModal(false);
      setNotice({
        type: 'success',
        text: `Created ${newRole === 'super_admin' ? 'Super Admin' : 'Faculty'} account for ${newFullName.trim()}.`,
      });
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Unable to create account.');
    } finally {
      setCreating(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;
    setEditError('');
    if (editPassword.length > 0 && editPassword.length < 8) {
      setEditError('New password must be at least 8 characters long.');
      return;
    }
    setSavingEdit(true);
    try {
      await onUpdateStaff(editingMember.uid, {
        fullName: editFullName.trim(),
        title: editTitle.trim(),
        phoneNumber: editPhone.trim() || 'Not provided',
        role: editRole,
        internshipStatus: editStatus,
        ...(editPassword ? { newPassword: editPassword } : {}),
      });
      setEditingMember(null);
      setNotice({
        type: 'success',
        text: `Updated profile and access permissions for ${editFullName.trim()}.`,
      });
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'Unable to save changes.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleToggleStatus = async (member: StaffAccountSummary) => {
    setNotice(null);
    setBusyUid(member.uid);
    const nextStatus =
      member.internshipStatus === 'Pending' || member.internshipStatus === 'Suspended'
        ? 'Active'
        : 'Suspended';
    try {
      await onUpdateStaff(member.uid, { internshipStatus: nextStatus });
      setNotice({
        type: 'success',
        text: `${member.fullName} is now ${nextStatus}.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update staff status.',
      });
    } finally {
      setBusyUid(null);
    }
  };

  const handleRegenerateStaffPassword = async (member: StaffAccountSummary) => {
    if (!onRegeneratePassword) return;
    setNotice(null);
    setBusyUid(member.uid);
    try {
      const res = await onRegeneratePassword(member.uid);
      setRevealedUids((prev) => ({ ...prev, [member.uid]: true }));
      setNotice({
        type: 'success',
        text: `Regenerated password for ${member.email}: ${res.newPassword}`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to regenerate password.',
      });
    } finally {
      setBusyUid(null);
    }
  };

  const copyStaffText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 1600);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleDelete = async (member: StaffAccountSummary) => {
    setNotice(null);
    setBusyUid(member.uid);
    try {
      await onDeleteStaff(member.uid);
      setConfirmDeleteUid(null);
      setNotice({
        type: 'success',
        text: `Removed ${member.fullName} from the team directory.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to delete account.',
      });
    } finally {
      setBusyUid(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Primary Action */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            Faculty &amp; Super Admin Directory
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Add teaching faculty mentors, promote Super Admins, suspend access, or reset passwords.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {onOpenTracker && (
            <button
              type="button"
              onClick={onOpenTracker}
              className="cursor-pointer inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-xl transition-colors whitespace-nowrap"
            >
              <Activity className="w-4 h-4" />
              Faculty &amp; Student Tracker
            </button>
          )}
          <button
            type="button"
            onClick={openCreateModal}
            className="cursor-pointer inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add Faculty / Admin
          </button>
        </div>
      </div>

      {/* Role Hierarchy Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Staff</span>
            <Users className="w-4 h-4 text-blue-600" />
          </div>
          <div className="font-display text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {counts.total}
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

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Faculty Members</span>
            <GraduationCap className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="font-display text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {counts.faculty}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Active Accounts</span>
            <UserCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="font-display text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {counts.active}
          </div>
        </div>
      </div>

      {notice && (
        <div
          className={`p-3.5 rounded-xl border text-sm ${
            notice.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200/80 self-start">
          {(
            [
              { id: 'all', label: `All (${counts.total})` },
              { id: 'super_admin', label: `Super Admins (${counts.superAdmins})` },
              { id: 'admin', label: `Faculty (${counts.faculty})` },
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

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search name, email, or title..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-blue-600"
          />
        </div>
      </div>

      {/* Staff List */}
      {loading && staff.length === 0 ? (
        <div className="space-y-3">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-24 bg-white border border-slate-200 rounded-xl animate-pulse"
            />
          ))}
        </div>
      ) : filteredStaff.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="No Matching Faculty or Admin Accounts"
          description="Try clearing your search filter or add a new Faculty mentor or Super Admin account."
          action={
            <button
              type="button"
              onClick={openCreateModal}
              className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
            >
              <Plus className="w-4 h-4" />
              Add Faculty / Admin
            </button>
          }
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
          {filteredStaff.map((member) => {
            const isSelf = member.uid === currentUserUid;
            const isSuper = member.role === 'super_admin';
            const isSuspended = member.internshipStatus === 'Suspended';
            const isPending = member.internshipStatus === 'Pending';
            const isBusy = busyUid === member.uid;
            const isPasswordShown = Boolean(revealedUids[member.uid]);
            const modCount = modules.filter((m) => m.assignedFacultyUid === member.uid).length;
            const asgnCount = assignments.filter(
              (a) => (a.assignedFacultyUid || a.createdByUid) === member.uid
            ).length;
            const studentCount = students.filter(
              (s) => s.assignedFacultyUid === member.uid
            ).length;
            const evalCount = evaluations.filter(
              (ev) => ev.evaluatorUid === member.uid
            ).length;

            return (
              <div
                key={member.uid}
                className="p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 hover:bg-slate-50/70 transition-colors"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="text-sm sm:text-base font-bold text-slate-900">
                      {member.fullName}
                    </h3>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold rounded-md border ${
                        isSuper
                          ? 'bg-violet-50 text-violet-800 border-violet-200'
                          : 'bg-indigo-50 text-indigo-800 border-indigo-200'
                      }`}
                    >
                      {isSuper ? (
                        <ShieldCheck className="w-3.5 h-3.5" />
                      ) : (
                        <GraduationCap className="w-3.5 h-3.5" />
                      )}
                      {isSuper ? 'Super Admin' : 'Faculty'}
                    </span>
                    <StatusTag status={member.internshipStatus || 'Active'} />
                    {isSelf && (
                      <span className="text-xs font-semibold text-blue-700">· You</span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1 text-slate-700 font-medium">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      {member.email}
                    </span>
                    <span>· {member.degree}</span>
                    {member.phoneNumber && member.phoneNumber !== 'Not provided' && (
                      <span className="inline-flex items-center gap-1">
                        · <Phone className="w-3 h-3 text-slate-400" /> {member.phoneNumber}
                      </span>
                    )}
                    <span>· Updated {formatPortalDateTime(member.updatedAt)}</span>
                  </div>

                  {/* Super Admin Credential View */}
                  <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs">
                    <span className="text-slate-500 font-medium">Password:</span>
                    {member.visiblePassword ? (
                      <span className="inline-flex items-center gap-1">
                        <code className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono text-slate-800">
                          {isPasswordShown ? member.visiblePassword : '••••••••••••'}
                        </code>
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedUids((prev) => ({
                              ...prev,
                              [member.uid]: !prev[member.uid],
                            }))
                          }
                          className="cursor-pointer p-1 text-slate-500 hover:text-slate-900 rounded"
                          title={isPasswordShown ? 'Hide password' : 'Show password'}
                        >
                          {isPasswordShown ? (
                            <EyeOff className="w-3.5 h-3.5" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            copyStaffText(`pw:${member.uid}`, member.visiblePassword || '')
                          }
                          className="cursor-pointer p-1 text-slate-500 hover:text-blue-600 rounded"
                          title="Copy password"
                        >
                          {copiedKey === `pw:${member.uid}` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </span>
                    ) : (
                      <span className="text-slate-400 italic">
                        Click Regenerate or Edit to set &amp; view
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-medium tabular-nums">
                    <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200/80">
                      {modCount} {modCount === 1 ? 'Module' : 'Modules'}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200/80">
                      {asgnCount} {asgnCount === 1 ? 'Assignment Given' : 'Assignments Given'}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                      {studentCount} {studentCount === 1 ? 'Mentored Student' : 'Mentored Students'}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                      {evalCount} Graded
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => openEditModal(member)}
                    className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit
                  </button>

                  {onRegeneratePassword && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleRegenerateStaffPassword(member)}
                      className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-colors"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Regenerate
                    </button>
                  )}

                  {!isSelf && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleToggleStatus(member)}
                      className={`cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                        isPending
                          ? 'text-white bg-emerald-600 hover:bg-emerald-700 border-emerald-600'
                          : isSuspended
                            ? 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border-emerald-200'
                            : 'text-amber-800 bg-amber-50 hover:bg-amber-100 border-amber-200'
                      }`}
                    >
                      {isPending ? (
                        <>
                          <UserCheck className="w-3.5 h-3.5" />
                          Approve
                        </>
                      ) : isSuspended ? (
                        <>
                          <UserCheck className="w-3.5 h-3.5" />
                          Activate
                        </>
                      ) : (
                        <>
                          <UserX className="w-3.5 h-3.5" />
                          Suspend
                        </>
                      )}
                    </button>
                  )}

                  {!isSelf && (
                    confirmDeleteUid === member.uid ? (
                      <div className="inline-flex items-center gap-1 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1">
                        <span className="text-xs font-medium text-rose-800">Remove?</span>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDelete(member)}
                          className="cursor-pointer px-2 py-0.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteUid(null)}
                          className="cursor-pointer px-2 py-0.5 text-xs font-medium text-slate-600 hover:text-slate-900"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setConfirmDeleteUid(member.uid)}
                        className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 rounded-lg transition-colors"
                        title="Remove team member"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    )
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Staff Modal */}
      <ResponsiveModal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Add Faculty or Super Admin"
        subtitle="Faculty can teach, edit materials, grade submissions, and issue certificates. Super Admins also manage programs, curriculum sync, and staff roles."
        maxWidthClass="sm:max-w-lg"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          {createError && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {createError}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={newFullName}
              onChange={(e) => setNewFullName(e.target.value)}
              placeholder="Dr. Meera Deshmukh"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
              <input
                type="email"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="meera@datacraft.academy"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Role</label>
              <select
                value={newRole}
                onChange={(e) => {
                  const val = e.target.value === 'super_admin' ? 'super_admin' : 'admin';
                  setNewRole(val);
                  if (
                    newTitle === 'Analytics Faculty' ||
                    newTitle === 'Super Administrator'
                  ) {
                    setNewTitle(val === 'super_admin' ? 'Super Administrator' : 'Analytics Faculty');
                  }
                }}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="admin">Faculty (Teacher / Mentor)</option>
                <option value="super_admin">Super Admin (Full Governance)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Designation / Track Specialty
              </label>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="SQL & Python Mentor"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Phone Number (optional)
              </label>
              <input
                type="tel"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder="+91 98765 00000"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Initial Password (min 8 characters)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Set a secure initial password"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              className="cursor-pointer px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="cursor-pointer px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg"
            >
              {creating ? 'Creating Account...' : 'Create Staff Account'}
            </button>
          </div>
        </form>
      </ResponsiveModal>

      {/* Edit Staff Modal */}
      <ResponsiveModal
        open={Boolean(editingMember)}
        onClose={() => setEditingMember(null)}
        title={editingMember ? `Edit ${editingMember.fullName}` : 'Edit Staff Account'}
        subtitle={editingMember?.email}
        maxWidthClass="sm:max-w-lg"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          {editError && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {editError}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={editFullName}
              onChange={(e) => setEditFullName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Role</label>
              <select
                value={editRole}
                disabled={editingMember?.uid === currentUserUid}
                onChange={(e) =>
                  setEditRole(e.target.value === 'super_admin' ? 'super_admin' : 'admin')
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="admin">Faculty (Teacher / Mentor)</option>
                <option value="super_admin">Super Admin (Full Governance)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Account Status
              </label>
              <select
                value={editStatus}
                disabled={editingMember?.uid === currentUserUid}
                onChange={(e) =>
                  setEditStatus(e.target.value === 'Suspended' ? 'Suspended' : 'Active')
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="Active">Active</option>
                <option value="Suspended">Suspended</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Designation / Specialty
              </label>
              <input
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number</label>
              <input
                type="tel"
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                placeholder="Not provided"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1">
              <KeyRound className="w-3.5 h-3.5 text-slate-400" />
              Reset Password (leave blank to keep current password)
            </label>
            <input
              type="password"
              minLength={8}
              value={editPassword}
              onChange={(e) => setEditPassword(e.target.value)}
              placeholder="Minimum 8 characters if changing"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setEditingMember(null)}
              className="cursor-pointer px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingEdit}
              className="cursor-pointer px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg"
            >
              {savingEdit ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </ResponsiveModal>
    </div>
  );
}
