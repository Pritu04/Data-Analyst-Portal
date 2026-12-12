import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  Edit3,
  Eye,
  GraduationCap,
  History,
  Plus,
  Search,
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
  onChangeStatus,
  onUpdateCertificate,
}: {
  students: UserProfile[];
  lessons: Lesson[];
  lessonProgress: LessonProgress[];
  assignments?: Assignment[];
  assignmentSubmissions: AssignmentSubmission[];
  evaluations?: Evaluation[];
  quizAttempts: QuizAttempt[];
  certificates?: Certificate[];
  onChangeStatus: (uid: string, status: UserProfile['internshipStatus']) => Promise<void>;
  onUpdateCertificate?: (
    certId: string,
    updates: Partial<Certificate>
  ) => Promise<Certificate | void>;
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [updatingUid, setUpdatingUid] = useState<string | null>(null);
  const [selectedStudentUid, setSelectedStudentUid] = useState<string | null>(null);
  const [previewCert, setPreviewCert] = useState<Certificate | null>(null);
  const [editingCert, setEditingCert] = useState<Certificate | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      const matchesQuery =
        !q ||
        s.fullName.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.collegeName.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'all' || s.internshipStatus === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [students, search, statusFilter]);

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
    try {
      await onChangeStatus(uid, nextStatus);
    } finally {
      setUpdatingUid(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by student name, email, or college..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
          />
        </div>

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
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No Students Found"
          description="Registered students will appear here once they create an account."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3.5 font-medium">Student</th>
                  <th className="px-5 py-3.5 font-medium">Academic Details</th>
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

                  return (
                    <tr key={stu.uid} className="hover:bg-slate-50">
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-slate-900">{stu.fullName}</div>
                        <div className="text-xs text-slate-500">{stu.email}</div>
                        <div className="text-xs text-slate-400 font-mono">{stu.phoneNumber}</div>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="text-slate-800">{stu.collegeName}</div>
                        <div className="text-xs text-slate-500">
                          {stu.degree} · {stu.graduationYear}
                        </div>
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
                            <option value="Pending">Pending</option>
                            <option value="Suspended">Suspended</option>
                          </select>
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
            ? `${selectedStudent.email} · ${selectedStudent.collegeName}`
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
