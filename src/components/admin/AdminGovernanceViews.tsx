import React, { useMemo, useState } from 'react';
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
import { EmptyState, StatusTag } from '../ui/PortalPrimitives';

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
}) {
  const [issuingUid, setIssuingUid] = useState<string | null>(null);
  const [message, setMessage] = useState('');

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
                          <button
                            type="button"
                            onClick={() =>
                              onToggleCertificateStatus(
                                cert.certificateId,
                                cert.status === 'Issued' ? 'Revoked' : 'Issued'
                              )
                            }
                            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md"
                          >
                            {cert.status === 'Issued' ? 'Revoke' : 'Reinstate'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={issuingUid === stu.uid}
                            onClick={() => handleIssue(stu)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-md"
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

  const filteredStudents = useMemo(
    () =>
      statusFilter === 'all'
        ? students
        : students.filter((s) => s.internshipStatus === statusFilter),
    [students, statusFilter]
  );

  const assignmentRates = assignments.map((a) => {
    const subs = assignmentSubmissions.filter(
      (s) =>
        s.assignmentId === a.id &&
        (s.status === 'Submitted' || s.status === 'Under Review' || s.status === 'Evaluated')
    ).length;
    const rate = students.length > 0 ? Math.round((subs / students.length) * 100) : 0;
    return { name: `M${a.weekNumber}`, rate };
  });

  const studentComparison = filteredStudents.map((stu) => {
    const doneLes = lessonProgress.filter((p) => p.studentUid === stu.uid && p.completed).length;
    const lesPct = lessons.length > 0 ? Math.round((doneLes / lessons.length) * 100) : 0;
    const stuEvals = evaluations.filter((e) => e.studentUid === stu.uid);
    const stuQuizzes = quizAttempts.filter((q) => q.studentUid === stu.uid);
    const combinedScores = [
      ...stuEvals.map((e) => (e.maxMarks > 0 ? Math.round((e.marks / e.maxMarks) * 100) : 0)),
      ...stuQuizzes.map((q) => q.percentage),
    ];
    const avgScore =
      combinedScores.length > 0
        ? Math.round(combinedScores.reduce((a, b) => a + b, 0) / combinedScores.length)
        : 0;
    return {
      name: stu.fullName.split(' ')[0],
      fullName: stu.fullName,
      lessonPct: lesPct,
      avgScore,
    };
  });

  const totalProjRate =
    students.length > 0 && projects.length > 0
      ? Math.round(
          (projectSubmissions.filter((s) => s.status === 'Evaluated' || s.status === 'Submitted')
            .length /
            (students.length * projects.length)) *
            100
        )
      : 0;

  const internshipCompletionRate =
    students.length > 0
      ? Math.round(
          (students.filter((s) => s.internshipStatus === 'Completed').length / students.length) *
            100
        )
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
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
          </select>
        </div>

        <div className="flex items-center gap-6 text-xs text-slate-600">
          <span>
            Modules Published: <strong className="font-mono">{modules.length}</strong>
          </span>
          <span>
            Project Submission Rate: <strong className="font-mono">{totalProjRate}%</strong>
          </span>
          <span>
            Internship Completion Rate:{' '}
            <strong className="font-mono">{internshipCompletionRate}%</strong>
          </span>
        </div>
      </div>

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
          Initialize or synchronize the 10-module Data Analyst track, the 8-module Excel Training
          Course, and the 8-module Power BI Course (lessons with video links, written tutorials,
          interactive labs, module MCQ quizzes, practical assignments, portfolio projects, and
          downloadable CSV datasets).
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
            : 'Sync Core Track, Excel & Power BI Courses'}
        </button>
      </div>
    </div>
  );
}
