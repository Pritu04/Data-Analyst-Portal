import React, { useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  Award,
  CheckCircle2,
  Edit3,
  Eye,
  FileSpreadsheet,
  FileText,
  Megaphone,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  Announcement,
  Assignment,
  AssignmentSubmission,
  Certificate,
  Evaluation,
  InternshipProgram,
  Lesson,
  LessonProgress,
  Project,
  ProjectSubmission,
  QuizAttempt,
  SyllabusModule,
  UserProfile,
} from '../../types/portal';
import { EmptyState, ResponsiveModal, StatusTag } from '../ui/PortalPrimitives';
import { CertificateSheet } from '../CertificateSheet';
import {
  buildCohortAnalyticsReport,
  exportCohortReportCsv,
  exportCohortReportPdf,
} from '../../lib/reportsExport';

export function AdminAnnouncementsView({
  announcements,
  authorUid,
  onSaveAnnouncement,
  onDeleteAnnouncement,
}: {
  announcements: Announcement[];
  authorUid: string;
  onSaveAnnouncement: (
    ann: Omit<Announcement, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<void>;
  onDeleteAnnouncement: (id: string) => Promise<void>;
}) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<Announcement['category']>('General');
  const [isPinned, setIsPinned] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveAnnouncement({
        title,
        body,
        category,
        isPinned,
        isPublished: true,
        authorUid,
      });
      setTitle('');
      setBody('');
      setIsPinned(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-7 space-y-3">
        {announcements.length === 0 ? (
          <EmptyState
            icon={Megaphone}
            title="No Announcements"
            description="Publish cohort updates, assignment notices, and live session reminders."
          />
        ) : (
          announcements.map((a) => (
            <div key={a.id} className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-medium text-indigo-700 mb-1">
                    {a.category} {a.isPinned ? '· Pinned' : ''}
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{a.title}</h3>
                  <p className="text-sm text-slate-600 mt-1">{a.body}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteAnnouncement(a.id)}
                  className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
      >
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Plus className="w-4 h-4 text-indigo-600" />
          Publish Announcement
        </h3>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Title</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as Announcement['category'])}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          >
            <option value="General">General</option>
            <option value="Assignment">Assignment</option>
            <option value="Deadline">Deadline</option>
            <option value="Live Session">Live Session</option>
            <option value="Instructions">Instructions</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Message</label>
          <textarea
            rows={4}
            required
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={isPinned}
            onChange={(e) => setIsPinned(e.target.checked)}
          />
          Pin to student dashboard
        </label>
        <button
          type="submit"
          disabled={saving}
          className="w-full py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
        >
          {saving ? 'Publishing...' : 'Publish Announcement'}
        </button>
      </form>
    </div>
  );
}

export function CertificateEditModal({
  certificate,
  onClose,
  onSave,
  canManageStatus = true,
}: {
  certificate: Certificate | null;
  onClose: () => void;
  onSave: (certificateId: string, updates: Partial<Certificate>) => Promise<Certificate | void>;
  canManageStatus?: boolean;
}) {
  const [studentName, setStudentName] = useState('');
  const [internshipTitle, setInternshipTitle] = useState('');
  const [duration, setDuration] = useState('');
  const [completionDate, setCompletionDate] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [authorizedSignatory, setAuthorizedSignatory] = useState('');
  const [status, setStatus] = useState<'Issued' | 'Revoked'>('Issued');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!certificate) return;
    setStudentName(certificate.studentName || '');
    setInternshipTitle(certificate.internshipTitle || '');
    setDuration(certificate.duration || '');
    setCompletionDate(certificate.completionDate || '');
    setOrganizationName(certificate.organizationName || '');
    setAuthorizedSignatory(certificate.authorizedSignatory || '');
    setStatus(certificate.status === 'Revoked' ? 'Revoked' : 'Issued');
    setError('');
  }, [certificate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!certificate) return;
    setSaving(true);
    setError('');
    try {
      await onSave(certificate.certificateId, {
        studentName: studentName.trim(),
        internshipTitle: internshipTitle.trim(),
        duration: duration.trim(),
        completionDate: completionDate.trim(),
        organizationName: organizationName.trim(),
        authorizedSignatory: authorizedSignatory.trim(),
        ...(canManageStatus ? { status } : {}),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save certificate changes.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ResponsiveModal
      open={Boolean(certificate)}
      onClose={onClose}
      title={certificate ? `Edit Certificate · ${certificate.certificateId}` : 'Edit Certificate'}
      subtitle="Update recipient name, program title, dates, signatory, or credential status."
      maxWidthClass="sm:max-w-xl"
      zIndexClass="z-[70]"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
            {error}
          </div>
        )}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Recipient / Student Name
          </label>
          <input
            type="text"
            required
            value={studentName}
            onChange={(e) => setStudentName(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Internship / Program Title
            </label>
            <input
              type="text"
              required
              value={internshipTitle}
              onChange={(e) => setInternshipTitle(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Program Duration
            </label>
            <input
              type="text"
              required
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Completion Date
            </label>
            <input
              type="date"
              required
              value={completionDate}
              onChange={(e) => setCompletionDate(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Credential Status
            </label>
            <select
              value={status}
              disabled={!canManageStatus}
              onChange={(e) => setStatus(e.target.value as 'Issued' | 'Revoked')}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-600"
            >
              <option value="Issued">Issued (Verified)</option>
              <option value="Revoked">Revoked</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Organization Name
            </label>
            <input
              type="text"
              required
              value={organizationName}
              onChange={(e) => setOrganizationName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Authorized Signatory
            </label>
            <input
              type="text"
              required
              value={authorizedSignatory}
              onChange={(e) => setAuthorizedSignatory(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
            />
          </div>
        </div>
        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-lg cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Certificate Changes'}
          </button>
        </div>
      </form>
    </ResponsiveModal>
  );
}

export function AdminCertificatesView({
  students,
  programs,
  lessons,
  lessonProgress,
  assignments,
  assignmentSubmissions,
  projects,
  projectSubmissions,
  certificates,
  adminUid,
  onIssueCertificate,
  onToggleCertificateStatus,
  onUpdateCertificate,
  canManageStatus = true,
}: {
  students: UserProfile[];
  programs: InternshipProgram[];
  lessons: Lesson[];
  lessonProgress: LessonProgress[];
  assignments: Assignment[];
  assignmentSubmissions: AssignmentSubmission[];
  projects: Project[];
  projectSubmissions: ProjectSubmission[];
  certificates: Certificate[];
  adminUid: string;
  onIssueCertificate: (params: {
    certificateId: string;
    studentUid: string;
    studentName: string;
    internshipTitle: string;
    duration: string;
    completionDate: string;
    organizationName: string;
    authorizedSignatory: string;
    verificationUrl: string;
    issuedByUid: string;
  }) => Promise<void>;
  onToggleCertificateStatus: (certId: string, status: 'Issued' | 'Revoked') => Promise<void>;
  onUpdateCertificate?: (
    certId: string,
    updates: Partial<Certificate>
  ) => Promise<Certificate | void>;
  canManageStatus?: boolean;
}) {
  const [issuingUid, setIssuingUid] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [previewCert, setPreviewCert] = useState<Certificate | null>(null);
  const [editingCert, setEditingCert] = useState<Certificate | null>(null);

  const defaultProgram = programs[0];

  const handleIssue = async (stu: UserProfile) => {
    setIssuingUid(stu.uid);
    setMessage('');
    try {
      const certId = `CERT-DA-2026-${stu.uid.slice(0, 6).toUpperCase()}`;
      const origin = window.location.origin;
      const verificationUrl = `${origin}/?verify=${certId}`;
      await onIssueCertificate({
        certificateId: certId,
        studentUid: stu.uid,
        studentName: stu.fullName,
        internshipTitle: defaultProgram?.title || 'Data Analyst Internship Program',
        duration:
          defaultProgram?.durationWeeks === 24
            ? '6 Months (10 Modules)'
            : `${defaultProgram?.durationWeeks || 24} Weeks`,
        completionDate: new Date().toISOString().slice(0, 10),
        organizationName: defaultProgram?.organizationName || 'DataCraft Analytics Academy',
        authorizedSignatory:
          defaultProgram?.authorizedSignatory || 'Priti Gaikwad, Lead Analytics Director',
        verificationUrl,
        issuedByUid: adminUid,
      });
      setMessage(`Issued certificate ${certId} to ${stu.fullName}.`);
    } finally {
      setIssuingUid(null);
    }
  };

  return (
    <div className="space-y-6">
      {message && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {message}
        </div>
      )}

      {students.length === 0 ? (
        <EmptyState
          icon={Award}
          title="No Registered Interns"
          description="Verify completion requirements and issue certificates once interns enroll."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3.5 font-medium">Intern</th>
                  <th className="px-5 py-3.5 font-medium text-right">Lessons</th>
                  <th className="px-5 py-3.5 font-medium text-right">Assignments</th>
                  <th className="px-5 py-3.5 font-medium text-right">Projects</th>
                  <th className="px-5 py-3.5 font-medium">Certificate</th>
                  <th className="px-5 py-3.5 font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((stu) => {
                  const doneLessons = lessonProgress.filter(
                    (p) => p.studentUid === stu.uid && p.completed
                  ).length;
                  const evalAsgns = assignmentSubmissions.filter(
                    (s) => s.studentUid === stu.uid && s.status === 'Evaluated'
                  ).length;
                  const evalProjs = projectSubmissions.filter(
                    (s) => s.studentUid === stu.uid && s.status === 'Evaluated'
                  ).length;
                  const cert = certificates.find((c) => c.studentUid === stu.uid);

                  return (
                    <tr key={stu.uid} className="hover:bg-slate-50">
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-slate-900">{stu.fullName}</div>
                        <div className="text-xs text-slate-500">{stu.email}</div>
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono tabular-nums">
                        {doneLessons} / {lessons.length}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono tabular-nums">
                        {evalAsgns} / {assignments.length}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono tabular-nums">
                        {evalProjs} / {projects.length}
                      </td>
                      <td className="px-5 py-3.5">
                        {cert ? (
                          <div>
                            <StatusTag status={cert.status} />
                            <div className="text-[11px] font-mono text-slate-500 mt-1">
                              {cert.certificateId}
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">Not Issued</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        {cert ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setPreviewCert(cert)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-md cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              View Certificate
                            </button>
                            {onUpdateCertificate && (
                              <button
                                type="button"
                                onClick={() => setEditingCert(cert)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-md cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                Edit
                              </button>
                            )}
                            {canManageStatus && (
                              <button
                                type="button"
                                onClick={() =>
                                  onToggleCertificateStatus(
                                    cert.certificateId,
                                    cert.status === 'Issued' ? 'Revoked' : 'Issued'
                                  )
                                }
                                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
                              >
                                {cert.status === 'Issued' ? 'Revoke' : 'Reinstate'}
                              </button>
                            )}
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={issuingUid === stu.uid}
                            onClick={() => handleIssue(stu)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-md cursor-pointer"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            {issuingUid === stu.uid ? 'Issuing...' : 'Issue Certificate'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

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
          canManageStatus={canManageStatus}
          onClose={() => setEditingCert(null)}
          onSave={async (certId, updates) => {
            const updated = await onUpdateCertificate(certId, updates);
            if (updated) {
              setPreviewCert((curr) => (curr && curr.certificateId === certId ? updated : curr));
            }
            setMessage(`Updated certificate ${certId}.`);
            return updated;
          }}
        />
      )}
    </div>
  );
}

export function AdminReportsView({
  students,
  modules,
  lessons,
  lessonProgress,
  assignments,
  assignmentSubmissions,
  projects,
  projectSubmissions,
  evaluations,
  quizAttempts,
}: {
  students: UserProfile[];
  modules: SyllabusModule[];
  lessons: Lesson[];
  lessonProgress: LessonProgress[];
  assignments: Assignment[];
  assignmentSubmissions: AssignmentSubmission[];
  projects: Project[];
  projectSubmissions: ProjectSubmission[];
  evaluations: Evaluation[];
  quizAttempts: QuizAttempt[];
}) {
  const [statusFilter, setStatusFilter] = useState('all');
  const [exportNotice, setExportNotice] = useState('');
  const [exportingFormat, setExportingFormat] = useState<'csv' | 'pdf' | null>(null);

  const filteredStudents = useMemo(
    () =>
      statusFilter === 'all'
        ? students
        : students.filter((s) => s.internshipStatus === statusFilter),
    [students, statusFilter]
  );

  const analyticsReport = useMemo(
    () =>
      buildCohortAnalyticsReport({
        allStudents: students,
        filteredStudents,
        statusFilter,
        modules,
        lessons,
        lessonProgress,
        assignments,
        assignmentSubmissions,
        projects,
        projectSubmissions,
        evaluations,
        quizAttempts,
      }),
    [
      students,
      filteredStudents,
      statusFilter,
      modules,
      lessons,
      lessonProgress,
      assignments,
      assignmentSubmissions,
      projects,
      projectSubmissions,
      evaluations,
      quizAttempts,
    ]
  );

  const assignmentRates = analyticsReport.modules.map((m) => ({
    name: m.moduleCode,
    rate: m.submissionRatePct,
  }));

  const studentComparison = analyticsReport.students.map((stu) => ({
    name: stu.fullName.split(' ')[0],
    fullName: stu.fullName,
    lessonPct: stu.lessonCompletionPct,
    avgScore: stu.overallAvgScorePct,
  }));

  const totalProjRate = analyticsReport.summary.projectSubmissionRatePct;
  const internshipCompletionRate = analyticsReport.summary.internshipCompletionRatePct;

  const handleExportCsv = () => {
    setExportingFormat('csv');
    try {
      const fileName = exportCohortReportCsv(analyticsReport);
      setExportNotice(`Exported CSV report: ${fileName}`);
    } finally {
      setExportingFormat(null);
    }
  };

  const handleExportPdf = () => {
    setExportingFormat('pdf');
    try {
      const fileName = exportCohortReportPdf(analyticsReport);
      setExportNotice(`Exported PDF report: ${fileName}`);
    } finally {
      setExportingFormat(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl p-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-600">Cohort Status Filter:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-sm bg-white border border-slate-300 rounded-lg px-3 py-1.5"
            >
              <option value="all">All Students</option>
              <option value="Active">Active</option>
              <option value="Completed">Completed</option>
              <option value="Pending">Pending</option>
              <option value="Suspended">Suspended</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs text-slate-600">
            <span>
              Modules Published:{' '}
              <strong className="font-mono text-slate-900">
                {analyticsReport.summary.publishedModulesCount}
              </strong>
            </span>
            <span>
              Project Submission Rate:{' '}
              <strong className="font-mono text-slate-900">{totalProjRate}%</strong>
            </span>
            <span>
              Internship Completion Rate:{' '}
              <strong className="font-mono text-slate-900">{internshipCompletionRate}%</strong>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={exportingFormat !== null}
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-60 rounded-lg border border-slate-200 transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            {exportingFormat === 'csv' ? 'Exporting CSV...' : 'Export CSV'}
          </button>
          <button
            type="button"
            disabled={exportingFormat !== null}
            onClick={handleExportPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            {exportingFormat === 'pdf' ? 'Generating PDF...' : 'Export PDF'}
          </button>
        </div>
      </div>

      {exportNotice && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800 flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {exportNotice}
          </span>
          <button
            type="button"
            onClick={() => setExportNotice('')}
            className="text-emerald-700 hover:text-emerald-900 text-xs font-semibold"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-base font-semibold text-slate-900 mb-4">
            Assignment Submission Rates by Module
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={assignmentRates}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip formatter={(v: unknown) => [`${v}%`, 'Submission Rate']} />
                <Bar dataKey="rate" fill="#2563eb" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-base font-semibold text-slate-900 mb-4">
            Student Performance Comparison
          </h3>
          <div className="h-64">
            {studentComparison.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                No student data matches the current filter.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={studentComparison}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 12, fill: '#64748b' }} />
                  <Tooltip />
                  <Bar dataKey="lessonPct" name="Lessons %" fill="#6366f1" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="avgScore" name="Avg Score %" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Student Performance Metrics Breakdown
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Showing {analyticsReport.students.length} intern
              {analyticsReport.students.length === 1 ? '' : 's'} · Avg Lesson Progress{' '}
              <span className="font-mono font-semibold text-slate-700">
                {analyticsReport.summary.avgLessonCompletionPct}%
              </span>{' '}
              · Avg Score{' '}
              <span className="font-mono font-semibold text-slate-700">
                {analyticsReport.summary.avgCohortScorePct}%
              </span>
            </p>
          </div>
        </div>

        {analyticsReport.students.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">
            No student performance records match the current status filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3 font-medium">Intern</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium text-right">Lessons</th>
                  <th className="px-5 py-3 font-medium text-right">Assignments</th>
                  <th className="px-5 py-3 font-medium text-right">Quizzes</th>
                  <th className="px-5 py-3 font-medium text-right">Overall Avg</th>
                  <th className="px-5 py-3 font-medium text-right">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {analyticsReport.students.map((stu) => (
                  <tr key={stu.uid} className="hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <div className="font-semibold text-slate-900">{stu.fullName}</div>
                      <div className="text-xs text-slate-500">{stu.email}</div>
                    </td>
                    <td className="px-5 py-3">
                      <StatusTag status={stu.internshipStatus} />
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums text-slate-700">
                      {stu.lessonsCompleted}/{stu.totalLessons}{' '}
                      <span className="text-slate-400">({stu.lessonCompletionPct}%)</span>
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums text-slate-700">
                      {stu.assignmentsSubmitted}/{stu.totalAssignments}{' '}
                      <span className="text-slate-400">({stu.assignmentsEvaluated} eval)</span>
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums text-slate-700">
                      {stu.quizzesPassed}/{stu.quizzesAttempted}{' '}
                      <span className="text-slate-400">({stu.avgQuizPct}%)</span>
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums font-semibold text-emerald-700">
                      {stu.overallAvgScorePct}%
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums font-semibold text-indigo-700">
                      {stu.leaderboardPoints}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export function AdminSettingsView({
  onSeedCurriculum,
}: {
  onSeedCurriculum: () => Promise<string>;
}) {
  const [running, setRunning] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const handleSeed = async () => {
    setRunning(true);
    setStatusMsg('');
    try {
      const msg = await onSeedCurriculum();
      setStatusMsg(msg);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Curriculum & Portal Controls</h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          Initialize or synchronize the 8-module Excel, SQL, Statistics, Power BI, Tableau, and
          Python tracks along with the core Data Analyst track (written tutorials, interactive
          labs, module MCQ quizzes, practical assignments, portfolio projects, and downloadable CSV
          datasets).
        </p>

        {statusMsg && (
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
            {statusMsg}
          </div>
        )}

        <button
          type="button"
          disabled={running}
          onClick={handleSeed}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-lg transition-colors"
        >
          <RefreshCw className={`w-4 h-4 ${running ? 'animate-spin' : ''}`} />
          {running
            ? 'Synchronizing...'
            : 'Sync All Data Analyst Tracks & Datasets'}
        </button>
      </div>
    </div>
  );
}
