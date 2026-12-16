import React, { useMemo, useState } from 'react';
import {
  Award,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  GraduationCap,
  History,
  KeyRound,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  Assignment,
  AssignmentSubmission,
  Certificate,
  Evaluation,
  InternshipProgram,
  Lesson,
  LessonProgress,
  QuizAttempt,
  StaffProfileSummary,
  UserProfile,
} from '../../types/portal';
import {
  EmptyState,
  ResponsiveModal,
  StatusTag,
  SubmissionHistoryTimeline,
  formatPortalDateTime,
} from '../ui/PortalPrimitives';
import { CertificateSheet } from '../CertificateSheet';
import { CertificateEditModal } from './AdminGovernanceViews';

export function AdminStudentsView({
  students,
  lessons,
  lessonProgress,
  assignments = [],
  assignmentSubmissions,
  evaluations = [],
  quizAttempts,
  certificates = [],
  staffProfiles = [],
  programs = [],
  isSuperAdmin = false,
  studentPasswords = {},
  onChangeStatus,
  onRegeneratePassword,
  onUpdateCertificate,
  onCreateStudent,
  onUpdateStudent,
  onDeleteStudent,
}: {
  students: UserProfile[];
  lessons: Lesson[];
  lessonProgress: LessonProgress[];
  assignments?: Assignment[];
  assignmentSubmissions: AssignmentSubmission[];
  evaluations?: Evaluation[];
  quizAttempts: QuizAttempt[];
  certificates?: Certificate[];
  staffProfiles?: StaffProfileSummary[];
  programs?: InternshipProgram[];
  isSuperAdmin?: boolean;
  studentPasswords?: Record<string, string | null>;
  onChangeStatus: (uid: string, status: UserProfile['internshipStatus']) => Promise<void>;
  onRegeneratePassword?: (uid: string) => Promise<{ newPassword: string }>;
  onUpdateCertificate?: (
    certId: string,
    updates: Partial<Certificate>
  ) => Promise<Certificate | void>;
  onCreateStudent?: (params: {
    fullName: string;
    email: string;
    password: string;
    phoneNumber?: string;
    collegeName?: string;
    degree?: string;
    graduationYear?: number;
    internshipStatus?: UserProfile['internshipStatus'];
    programId?: string;
    assignedFacultyUid?: string;
  }) => Promise<void>;
  onUpdateStudent?: (
    uid: string,
    updates: {
      fullName?: string;
      email?: string;
      phoneNumber?: string;
      collegeName?: string;
      degree?: string;
      graduationYear?: number;
      internshipStatus?: UserProfile['internshipStatus'];
      programId?: string;
      assignedFacultyUid?: string;
      newPassword?: string;
    }
  ) => Promise<void>;
  onDeleteStudent?: (uid: string) => Promise<void>;
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [facultyFilter, setFacultyFilter] = useState<string>('all');
  const [updatingUid, setUpdatingUid] = useState<string | null>(null);
  const [selectedStudentUid, setSelectedStudentUid] = useState<string | null>(null);
  const [previewCert, setPreviewCert] = useState<Certificate | null>(null);
  const [editingCert, setEditingCert] = useState<Certificate | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Create student modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [newFullName, setNewFullName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newCollege, setNewCollege] = useState('');
  const [newDegree, setNewDegree] = useState('B.Tech / B.Sc');
  const [newGradYear, setNewGradYear] = useState('2026');
  const [newStatus, setNewStatus] = useState<UserProfile['internshipStatus']>('Active');
  const [newProgramId, setNewProgramId] = useState(programs[0]?.id || '');
  const [newFacultyUid, setNewFacultyUid] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  // Edit student modal state
  const [editingStudent, setEditingStudent] = useState<UserProfile | null>(null);
  const [editFullName, setEditFullName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editCollege, setEditCollege] = useState('');
  const [editDegree, setEditDegree] = useState('');
  const [editGradYear, setEditGradYear] = useState('2026');
  const [editStatus, setEditStatus] = useState<UserProfile['internshipStatus']>('Active');
  const [editProgramId, setEditProgramId] = useState('');
  const [editFacultyUid, setEditFacultyUid] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState('');

  // Delete confirmation state & credential visibility
  const [confirmDeleteUid, setConfirmDeleteUid] = useState<string | null>(null);
  const [revealedStudentUids, setRevealedStudentUids] = useState<Record<string, boolean>>({});
  const [copiedStudentKey, setCopiedStudentKey] = useState<string | null>(null);

  const staffMap = useMemo(
    () => new Map(staffProfiles.map((s) => [s.uid, s])),
    [staffProfiles]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      const mentorName =
        (s.assignedFacultyUid ? staffMap.get(s.assignedFacultyUid)?.fullName : '') ||
        s.assignedFacultyName ||
        '';
      const matchesQuery =
        !q ||
        s.fullName.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.collegeName.toLowerCase().includes(q) ||
        mentorName.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'all' || s.internshipStatus === statusFilter;
      const matchesFaculty =
        facultyFilter === 'all'
          ? true
          : facultyFilter === 'unassigned'
            ? !s.assignedFacultyUid
            : s.assignedFacultyUid === facultyFilter;
      return matchesQuery && matchesStatus && matchesFaculty;
    });
  }, [students, search, statusFilter, facultyFilter, staffMap]);

  const selectedStudent = useMemo(
    () => (selectedStudentUid ? students.find((s) => s.uid === selectedStudentUid) || null : null),
    [students, selectedStudentUid]
  );

  const selectedStudentRecords = useMemo(() => {
    if (!selectedStudent) return [];
    const stuSubs = assignmentSubmissions.filter((s) => s.studentUid === selectedStudent.uid);
    const subByAsgn = new Map(stuSubs.map((s) => [s.assignmentId, s]));
    const evalBySub = new Map(evaluations.map((e) => [e.submissionId, e]));

    const relevantAssignments = assignments.filter(
      (a) =>
        a.assignedToAll ||
        a.assignedStudentUids.includes(selectedStudent.uid) ||
        subByAsgn.has(a.id)
    );

    return relevantAssignments
      .map((a) => {
        const sub = subByAsgn.get(a.id);
        const ev = sub ? evalBySub.get(sub.id) : undefined;
        return {
          assignment: a,
          submission: sub,
          evaluation: ev,
          sortTime: sub
            ? new Date(String(sub.completedAt || sub.updatedAt || sub.submittedAt || 0)).getTime()
            : 0,
        };
      })
      .sort((a, b) => b.sortTime - a.sortTime || a.assignment.weekNumber - b.assignment.weekNumber);
  }, [selectedStudent, assignments, assignmentSubmissions, evaluations]);

  const selectedStudentCert = selectedStudent
    ? certificates.find((c) => c.studentUid === selectedStudent.uid)
    : undefined;

  const handleStatusChange = async (uid: string, nextStatus: UserProfile['internshipStatus']) => {
    setUpdatingUid(uid);
    setNotice(null);
    try {
      await onChangeStatus(uid, nextStatus);
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update student status.',
      });
    } finally {
      setUpdatingUid(null);
    }
  };

  const handleRegenerateStudentPassword = async (stu: UserProfile) => {
    if (!onRegeneratePassword) return;
    setUpdatingUid(stu.uid);
    setNotice(null);
    try {
      const res = await onRegeneratePassword(stu.uid);
      setRevealedStudentUids((prev) => ({ ...prev, [stu.uid]: true }));
      setNotice({
        type: 'success',
        text: `Regenerated password for ${stu.email}: ${res.newPassword}`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to regenerate student password.',
      });
    } finally {
      setUpdatingUid(null);
    }
  };

  const copyStudentText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedStudentKey(key);
      window.setTimeout(() => setCopiedStudentKey((curr) => (curr === key ? null : curr)), 1600);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleInlineMentorChange = async (uid: string, facultyUid: string) => {
    if (!onUpdateStudent) return;
    setUpdatingUid(uid);
    setNotice(null);
    try {
      await onUpdateStudent(uid, { assignedFacultyUid: facultyUid });
      const mentorName = facultyUid ? staffMap.get(facultyUid)?.fullName || 'faculty' : 'Unassigned';
      setNotice({
        type: 'success',
        text: `Updated faculty mentor assignment to ${mentorName}.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to assign faculty mentor.',
      });
    } finally {
      setUpdatingUid(null);
    }
  };

  const openCreateModal = () => {
    setNewFullName('');
    setNewEmail('');
    setNewPassword('');
    setNewPhone('');
    setNewCollege('');
    setNewDegree('B.Tech / B.Sc');
    setNewGradYear('2026');
    setNewStatus('Active');
    setNewProgramId(programs[0]?.id || '');
    setNewFacultyUid('');
    setCreateError('');
    setCreateOpen(true);
  };

  const openEditModal = (stu: UserProfile) => {
    setEditingStudent(stu);
    setEditFullName(stu.fullName);
    setEditEmail(stu.email);
    setEditPhone(stu.phoneNumber === 'Not provided' ? '' : stu.phoneNumber);
    setEditCollege(stu.collegeName);
    setEditDegree(stu.degree);
    setEditGradYear(String(stu.graduationYear || 2026));
    setEditStatus(stu.internshipStatus);
    setEditProgramId(stu.programId || programs[0]?.id || '');
    setEditFacultyUid(stu.assignedFacultyUid || '');
    setEditPassword('');
    setEditError('');
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onCreateStudent) return;
    setCreateError('');
    if (newPassword.length < 6) {
      setCreateError('Password must be at least 6 characters long.');
      return;
    }
    setCreating(true);
    try {
      await onCreateStudent({
        fullName: newFullName.trim(),
        email: newEmail.trim(),
        password: newPassword,
        phoneNumber: newPhone.trim() || undefined,
        collegeName: newCollege.trim() || undefined,
        degree: newDegree.trim() || undefined,
        graduationYear: Number(newGradYear) || 2026,
        internshipStatus: newStatus,
        programId: newProgramId || undefined,
        assignedFacultyUid: newFacultyUid || undefined,
      });
      setCreateOpen(false);
      setNotice({
        type: 'success',
        text: `Enrolled student ${newFullName.trim()} successfully.`,
      });
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Unable to create student account.');
    } finally {
      setCreating(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent || !onUpdateStudent) return;
    setEditError('');
    if (editPassword.length > 0 && editPassword.length < 6) {
      setEditError('New password must be at least 6 characters long.');
      return;
    }
    setSavingEdit(true);
    try {
      await onUpdateStudent(editingStudent.uid, {
        fullName: editFullName.trim(),
        email: editEmail.trim(),
        phoneNumber: editPhone.trim() || 'Not provided',
        collegeName: editCollege.trim(),
        degree: editDegree.trim(),
        graduationYear: Number(editGradYear) || 2026,
        internshipStatus: editStatus,
        programId: editProgramId || undefined,
        assignedFacultyUid: editFacultyUid,
        ...(editPassword ? { newPassword: editPassword } : {}),
      });
      setEditingStudent(null);
      setNotice({
        type: 'success',
        text: `Updated student details for ${editFullName.trim()}.`,
      });
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'Unable to save student changes.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteStudent = async (stu: UserProfile) => {
    if (!onDeleteStudent) return;
    setUpdatingUid(stu.uid);
    setNotice(null);
    try {
      await onDeleteStudent(stu.uid);
      setConfirmDeleteUid(null);
      setNotice({
        type: 'success',
        text: `Removed student ${stu.fullName} from the portal.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to delete student account.',
      });
    } finally {
      setUpdatingUid(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student, email, college, or mentor..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
            />
          </div>

          {staffProfiles.length > 0 && (
            <select
              aria-label="Filter by assigned faculty mentor"
              value={facultyFilter}
              onChange={(e) => setFacultyFilter(e.target.value)}
              className="text-xs font-medium bg-white border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-600"
            >
              <option value="all">All Mentors</option>
              <option value="unassigned">Unassigned Mentor</option>
              {staffProfiles.map((st) => (
                <option key={st.uid} value={st.uid}>
                  Mentor: {st.fullName}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {['all', 'Active', 'Completed', 'Pending', 'Suspended'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  statusFilter === st
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st === 'all' ? 'All' : st}
              </button>
            ))}
          </div>

          {isSuperAdmin && onCreateStudent && (
            <button
              type="button"
              onClick={openCreateModal}
              className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Add Student
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div
          className={`p-3.5 rounded-xl border text-sm flex items-center justify-between gap-2 ${
            notice.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-xs font-semibold opacity-75 hover:opacity-100 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No Students Found"
          description="Registered or enrolled students matching your filters will appear here."
          action={
            isSuperAdmin && onCreateStudent ? (
              <button
                type="button"
                onClick={openCreateModal}
                className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
              >
                <Plus className="w-4 h-4" />
                Add First Student
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3.5 font-medium">Student</th>
                  <th className="px-5 py-3.5 font-medium">Academic Details</th>
                  <th className="px-5 py-3.5 font-medium">Assigned Faculty</th>
                  <th className="px-5 py-3.5 font-medium text-right">Lessons</th>
                  <th className="px-5 py-3.5 font-medium text-right">Submissions</th>
                  <th className="px-5 py-3.5 font-medium text-right">Quiz Avg</th>
                  <th className="px-5 py-3.5 font-medium">Status</th>
                  <th className="px-5 py-3.5 font-medium">Records &amp; Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((stu) => {
                  const doneLessons = lessonProgress.filter(
                    (p) => p.studentUid === stu.uid && p.completed
                  ).length;
                  const lessonPct =
                    lessons.length > 0 ? Math.round((doneLessons / lessons.length) * 100) : 0;
                  const stuSubs = assignmentSubmissions.filter(
                    (s) => s.studentUid === stu.uid && s.status !== 'Not Started'
                  );
                  const stuCompletedSubs = stuSubs.filter(
                    (s) => s.status === 'Submitted' || s.status === 'Evaluated'
                  ).length;
                  const stuQuizzes = quizAttempts.filter((q) => q.studentUid === stu.uid);
                  const avgScore =
                    stuQuizzes.length > 0
                      ? Math.round(
                          stuQuizzes.reduce((sum, q) => sum + q.percentage, 0) / stuQuizzes.length
                        )
                      : null;
                  const cert = certificates.find((c) => c.studentUid === stu.uid);
                  const mentorName =
                    (stu.assignedFacultyUid
                      ? staffMap.get(stu.assignedFacultyUid)?.fullName
                      : undefined) || stu.assignedFacultyName;
                  const studentPw = studentPasswords[stu.uid] ?? null;
                  const isPwShown = Boolean(revealedStudentUids[stu.uid]);

                  return (
                    <tr key={stu.uid} className="hover:bg-slate-50">
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-slate-900">{stu.fullName}</div>
                        <div className="text-xs text-slate-500">{stu.email}</div>
                        <div className="text-xs text-slate-400 font-mono">{stu.phoneNumber}</div>
                        {isSuperAdmin && (
                          <div className="mt-1.5 flex items-center gap-1.5 text-[11px]">
                            <span className="text-slate-500 font-medium">PW:</span>
                            {studentPw ? (
                              <>
                                <code className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono text-slate-800">
                                  {isPwShown ? studentPw : '••••••••'}
                                </code>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setRevealedStudentUids((prev) => ({
                                      ...prev,
                                      [stu.uid]: !prev[stu.uid],
                                    }))
                                  }
                                  className="cursor-pointer p-0.5 text-slate-500 hover:text-slate-900"
                                  title={isPwShown ? 'Hide password' : 'Show password'}
                                >
                                  {isPwShown ? (
                                    <EyeOff className="w-3 h-3" />
                                  ) : (
                                    <Eye className="w-3 h-3" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => copyStudentText(`pw:${stu.uid}`, studentPw)}
                                  className="cursor-pointer p-0.5 text-slate-500 hover:text-blue-600"
                                  title="Copy password"
                                >
                                  {copiedStudentKey === `pw:${stu.uid}` ? (
                                    <Check className="w-3 h-3 text-emerald-600" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                </button>
                              </>
                            ) : (
                              <span className="text-slate-400 italic">Not set in vault</span>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="text-slate-800">{stu.collegeName}</div>
                        <div className="text-xs text-slate-500">
                          {stu.degree} · {stu.graduationYear}
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        {isSuperAdmin && onUpdateStudent ? (
                          <select
                            aria-label={`Assign faculty mentor for ${stu.fullName}`}
                            disabled={updatingUid === stu.uid}
                            value={stu.assignedFacultyUid || ''}
                            onChange={(e) => handleInlineMentorChange(stu.uid, e.target.value)}
                            className="text-xs border border-slate-300 rounded-md px-2 py-1.5 bg-white max-w-[175px] focus:outline-none focus:ring-2 focus:ring-indigo-600"
                          >
                            <option value="">Unassigned</option>
                            {staffProfiles.map((st) => (
                              <option key={st.uid} value={st.uid}>
                                {st.fullName}
                              </option>
                            ))}
                          </select>
                        ) : mentorName ? (
                          <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-indigo-800 bg-indigo-50 border border-indigo-200 rounded-md">
                            <UserCheck className="w-3 h-3" />
                            {mentorName}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">Unassigned</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono tabular-nums text-slate-700">
                        {lessonPct}%
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono tabular-nums text-slate-700">
                        {stuCompletedSubs}/{assignments.length || stuSubs.length}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono tabular-nums text-slate-700">
                        {avgScore !== null ? `${avgScore}%` : '—'}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusTag status={stu.internshipStatus} />
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedStudentUid(stu.uid)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-md cursor-pointer"
                          >
                            <History className="w-3.5 h-3.5" />
                            Records
                          </button>

                          {cert && (
                            <button
                              type="button"
                              onClick={() => setPreviewCert(cert)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md cursor-pointer"
                              title="View issued certificate"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              Cert
                            </button>
                          )}

                          {isSuperAdmin && stu.internshipStatus === 'Pending' && (
                            <button
                              type="button"
                              disabled={updatingUid === stu.uid}
                              onClick={() => handleStatusChange(stu.uid, 'Active')}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-md cursor-pointer disabled:opacity-60"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              Approve
                            </button>
                          )}

                          {!isSuperAdmin && stu.internshipStatus === 'Pending' ? (
                            <span className="px-2 py-1 text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-md">
                              Awaiting Super Admin
                            </span>
                          ) : (
                            <select
                              aria-label={`Update status for ${stu.fullName}`}
                              disabled={updatingUid === stu.uid}
                              value={stu.internshipStatus}
                              onChange={(e) =>
                                handleStatusChange(
                                  stu.uid,
                                  e.target.value as UserProfile['internshipStatus']
                                )
                              }
                              className="text-xs border border-slate-300 rounded-md px-2 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
                            >
                              <option value="Active">Active</option>
                              <option value="Completed">Completed</option>
                              {isSuperAdmin && <option value="Pending">Pending</option>}
                              <option value="Suspended">Suspended</option>
                            </select>
                          )}

                          {isSuperAdmin && onRegeneratePassword && (
                            <button
                              type="button"
                              disabled={updatingUid === stu.uid}
                              onClick={() => handleRegenerateStudentPassword(stu)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-md cursor-pointer"
                              title="Regenerate student password"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              Reset PW
                            </button>
                          )}

                          {isSuperAdmin && onUpdateStudent && (
                            <button
                              type="button"
                              disabled={updatingUid === stu.uid}
                              onClick={() => openEditModal(stu)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
                              title="Edit student profile, mentor, or password"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              Edit
                            </button>
                          )}

                          {isSuperAdmin &&
                            onDeleteStudent &&
                            (confirmDeleteUid === stu.uid ? (
                              <div className="inline-flex items-center gap-1 bg-rose-50 border border-rose-200 rounded-md px-2 py-1">
                                <button
                                  type="button"
                                  disabled={updatingUid === stu.uid}
                                  onClick={() => handleDeleteStudent(stu)}
                                  className="px-2 py-0.5 text-[11px] font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded cursor-pointer"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteUid(null)}
                                  className="px-1.5 py-0.5 text-[11px] font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                disabled={updatingUid === stu.uid}
                                onClick={() => setConfirmDeleteUid(stu.uid)}
                                className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 rounded-md cursor-pointer"
                                title="Remove student"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            ))}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Student Assignment Completion & History Modal */}
      <ResponsiveModal
        open={Boolean(selectedStudent)}
        onClose={() => setSelectedStudentUid(null)}
        title={selectedStudent ? `${selectedStudent.fullName} · Assignment Records` : 'Records'}
        subtitle={
          selectedStudent
            ? `${selectedStudent.email} · ${selectedStudent.collegeName}${
                selectedStudent.assignedFacultyName
                  ? ` · Mentor: ${selectedStudent.assignedFacultyName}`
                  : ''
              }`
            : undefined
        }
        maxWidthClass="sm:max-w-3xl"
      >
        {selectedStudent && (
          <div className="space-y-5">
            {selectedStudentCert && (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                    <Award className="w-4 h-4" />
                    Certificate {selectedStudentCert.status}: {selectedStudentCert.certificateId}
                  </div>
                  <div className="text-xs text-emerald-800 mt-0.5">
                    Issued on {selectedStudentCert.completionDate}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewCert(selectedStudentCert)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    View Certificate
                  </button>
                  {onUpdateCertificate && (
                    <button
                      type="button"
                      onClick={() => setEditingCert(selectedStudentCert)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-amber-900 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-lg cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Edit
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="space-y-3">
              {selectedStudentRecords.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500 border border-dashed border-slate-300 rounded-xl">
                  No assignments found for this student yet.
                </div>
              ) : (
                selectedStudentRecords.map(({ assignment, submission, evaluation }) => {
                  const isChapter =
                    assignment.assignmentScope === 'chapter' || Boolean(assignment.lessonId);
                  const assignedBy =
                    (assignment.assignedFacultyUid
                      ? staffMap.get(assignment.assignedFacultyUid)?.fullName
                      : undefined) ||
                    assignment.assignedFacultyName ||
                    assignment.createdByName;
                  const evaluatedBy = evaluation?.evaluatorUid
                    ? staffMap.get(evaluation.evaluatorUid)?.fullName || evaluation.evaluatorUid
                    : undefined;
                  return (
                    <div
                      key={assignment.id}
                      className="border border-slate-200 rounded-xl p-4 space-y-3 bg-white"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono text-slate-500">
                            <span className="font-semibold text-indigo-700">
                              Module {assignment.weekNumber}
                            </span>
                            <span>·</span>
                            <span>
                              {isChapter
                                ? `Chapter: ${assignment.lessonTitle || 'Specific Lesson'}`
                                : 'Module-wise'}
                            </span>
                            <span>·</span>
                            <span>Max {assignment.maxMarks} marks</span>
                            {assignedBy && (
                              <>
                                <span>·</span>
                                <span className="font-sans font-medium text-slate-700">
                                  Given by {assignedBy}
                                </span>
                              </>
                            )}
                          </div>
                          <h4 className="text-sm font-bold text-slate-900 mt-0.5">
                            {assignment.title}
                          </h4>
                        </div>
                        <StatusTag status={submission?.status || 'Not Started'} />
                      </div>

                      {submission ? (
                        <div className="space-y-2.5">
                          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 font-mono tabular-nums">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-slate-400" />
                              First Submitted: {formatPortalDateTime(submission.submittedAt)}
                            </span>
                            {submission.completedAt && (
                              <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Completed: {formatPortalDateTime(submission.completedAt)}
                              </span>
                            )}
                            {evaluation && (
                              <span className="font-semibold text-indigo-700">
                                Score: {evaluation.marks}/{evaluation.maxMarks}
                                {evaluatedBy ? ` (by ${evaluatedBy})` : ''}
                              </span>
                            )}
                          </div>

                          <SubmissionHistoryTimeline submission={submission} />
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400">No submission recorded yet.</p>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </ResponsiveModal>

      {/* Create Student Modal (Super Admin) */}
      <ResponsiveModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Enroll New Student"
        subtitle="Create a student portal account, assign a cohort program, and optionally assign a faculty mentor."
        maxWidthClass="sm:max-w-lg"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          {createError && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {createError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={newFullName}
                onChange={(e) => setNewFullName(e.target.value)}
                placeholder="Riya Kulkarni"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
              <input
                type="email"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="riya.k@college.edu"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Initial Password (min 6 chars)
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Set temporary password"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number</label>
              <input
                type="tel"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder="+91 98765 00000"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">College / University</label>
              <input
                type="text"
                value={newCollege}
                onChange={(e) => setNewCollege(e.target.value)}
                placeholder="Pune Institute of Technology"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Grad Year</label>
              <input
                type="number"
                min={2000}
                max={2040}
                value={newGradYear}
                onChange={(e) => setNewGradYear(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Degree / Branch</label>
              <input
                type="text"
                value={newDegree}
                onChange={(e) => setNewDegree(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Internship Status</label>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value as UserProfile['internshipStatus'])}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Active">Active</option>
                <option value="Pending">Pending</option>
                <option value="Completed">Completed</option>
                <option value="Suspended">Suspended</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Assigned Faculty Mentor
              </label>
              <select
                value={newFacultyUid}
                onChange={(e) => setNewFacultyUid(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="">Unassigned</option>
                {staffProfiles.map((st) => (
                  <option key={st.uid} value={st.uid}>
                    {st.fullName} ({st.role === 'super_admin' ? 'Super Admin' : 'Faculty'})
                  </option>
                ))}
              </select>
            </div>
            {programs.length > 0 && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Program</label>
                <select
                  value={newProgramId}
                  onChange={(e) => setNewProgramId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {programs.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="cursor-pointer px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="cursor-pointer px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg"
            >
              {creating ? 'Enrolling...' : 'Enroll Student'}
            </button>
          </div>
        </form>
      </ResponsiveModal>

      {/* Edit Student Modal (Super Admin) */}
      <ResponsiveModal
        open={Boolean(editingStudent)}
        onClose={() => setEditingStudent(null)}
        title={editingStudent ? `Manage Student · ${editingStudent.fullName}` : 'Manage Student'}
        subtitle={editingStudent?.email}
        maxWidthClass="sm:max-w-lg"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          {editError && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {editError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={editFullName}
                onChange={(e) => setEditFullName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
              <input
                type="email"
                required
                value={editEmail}
                onChange={(e) => setEditEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number</label>
              <input
                type="tel"
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Internship Status</label>
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value as UserProfile['internshipStatus'])}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Active">Active</option>
                <option value="Completed">Completed</option>
                <option value="Pending">Pending</option>
                <option value="Suspended">Suspended</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">College / University</label>
              <input
                type="text"
                required
                value={editCollege}
                onChange={(e) => setEditCollege(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Grad Year</label>
              <input
                type="number"
                min={2000}
                max={2040}
                value={editGradYear}
                onChange={(e) => setEditGradYear(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Degree</label>
              <input
                type="text"
                required
                value={editDegree}
                onChange={(e) => setEditDegree(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Assigned Faculty Mentor
              </label>
              <select
                value={editFacultyUid}
                onChange={(e) => setEditFacultyUid(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="">Unassigned</option>
                {staffProfiles.map((st) => (
                  <option key={st.uid} value={st.uid}>
                    {st.fullName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {programs.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Program</label>
              <select
                value={editProgramId}
                onChange={(e) => setEditProgramId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {programs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1">
              <KeyRound className="w-3.5 h-3.5 text-slate-400" />
              Reset Password (leave blank to keep current password)
            </label>
            <input
              type="password"
              minLength={6}
              value={editPassword}
              onChange={(e) => setEditPassword(e.target.value)}
              placeholder="Minimum 6 characters if changing"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setEditingStudent(null)}
              className="cursor-pointer px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingEdit}
              className="cursor-pointer px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg"
            >
              {savingEdit ? 'Saving...' : 'Save Student'}
            </button>
          </div>
        </form>
      </ResponsiveModal>

      {previewCert && (
        <CertificateSheet
          certificate={previewCert}
          printableMode
          onEditClick={onUpdateCertificate ? () => setEditingCert(previewCert) : undefined}
          onClosePrintableMode={() => setPreviewCert(null)}
        />
      )}

      {onUpdateCertificate && (
        <CertificateEditModal
          certificate={editingCert}
          onClose={() => setEditingCert(null)}
          onSave={async (certId, updates) => {
            const updated = await onUpdateCertificate(certId, updates);
            if (updated) {
              setPreviewCert((curr) => (curr && curr.certificateId === certId ? updated : curr));
            }
            return updated;
          }}
        />
      )}
    </div>
  );
}

export function AdminProgramsView({
  programs,
  onSaveProgram,
}: {
  programs: InternshipProgram[];
  onSaveProgram: (
    program: Omit<InternshipProgram, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<void>;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [durationWeeks, setDurationWeeks] = useState('12');
  const [organizationName, setOrganizationName] = useState('DataCraft Analytics Academy');
  const [authorizedSignatory, setAuthorizedSignatory] = useState(
    'Priti Gaikwad, Lead Analytics Director'
  );
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const openCreateProgram = () => {
    setEditingId(undefined);
    setTitle('');
    setDescription('');
    setDurationWeeks('12');
    setOrganizationName('DataCraft Analytics Academy');
    setAuthorizedSignatory('Priti Gaikwad, Lead Analytics Director');
    setIsActive(true);
    setModalOpen(true);
  };

  const loadForEdit = (p: InternshipProgram) => {
    setEditingId(p.id);
    setTitle(p.title);
    setDescription(p.description);
    setDurationWeeks(String(p.durationWeeks));
    setOrganizationName(p.organizationName);
    setAuthorizedSignatory(p.authorizedSignatory);
    setIsActive(p.isActive);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveProgram(
        {
          title,
          description,
          durationWeeks: Number(durationWeeks) || 12,
          organizationName,
          authorizedSignatory,
          isActive,
        },
        editingId
      );
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={openCreateProgram}
          className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Create Internship Program
        </button>
      </div>

      {programs.length === 0 ? (
        <EmptyState
          icon={GraduationCap}
          title="No Internship Programs"
          description="Create an internship cohort configuration using the button above."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {programs.map((p) => (
            <div key={p.id} className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div>
                    <span className="text-xs font-mono text-slate-500">
                      {p.durationWeeks} Weeks · {p.organizationName}
                    </span>
                    <h3 className="text-lg font-bold text-slate-900">{p.title}</h3>
                  </div>
                  <StatusTag status={p.isActive ? 'Active' : 'Suspended'} />
                </div>
                <p className="text-sm text-slate-600 mb-4">{p.description}</p>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs text-slate-500">
                <span>Signatory: {p.authorizedSignatory}</span>
                <button
                  type="button"
                  onClick={() => loadForEdit(p)}
                  className="font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
                >
                  Edit Program
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ResponsiveModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Program' : 'Create Internship Program'}
        subtitle="Program organization & signatory details appear on issued certificates."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Program Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Data Analyst Internship Program"
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Duration (Weeks)
              </label>
              <input
                type="number"
                min={1}
                max={52}
                required
                value={durationWeeks}
                onChange={(e) => setDurationWeeks(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                Program Active
              </label>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Organization Name
            </label>
            <input
              type="text"
              required
              value={organizationName}
              onChange={(e) => setOrganizationName(e.target.value)}
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Authorized Signatory (for Certificates)
            </label>
            <input
              type="text"
              required
              value={authorizedSignatory}
              onChange={(e) => setAuthorizedSignatory(e.target.value)}
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-lg cursor-pointer"
            >
              {saving ? 'Saving...' : editingId ? 'Update Program' : 'Create Program'}
            </button>
          </div>
        </form>
      </ResponsiveModal>
    </div>
  );
}
