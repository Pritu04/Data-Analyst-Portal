import React, { useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { QRCodeSVG } from 'qrcode.react';
import { Award, CheckCircle2, Megaphone, Printer, Save, User } from 'lucide-react';
import {
  Announcement,
  Assignment,
  AssignmentSubmission,
  Certificate,
  Lesson,
  LessonProgress,
  Project,
  ProjectSubmission,
  QuizAttempt,
  SyllabusModule,
  UserProfile,
} from '../../types/portal';
import { EmptyState, StatusTag } from '../ui/PortalPrimitives';

export function StudentProgressView({
  modules,
  lessons,
  lessonProgress,
  assignments,
  assignmentSubmissions,
  projects,
  projectSubmissions,
  quizAttempts,
}: {
  modules: SyllabusModule[];
  lessons: Lesson[];
  lessonProgress: LessonProgress[];
  assignments: Assignment[];
  assignmentSubmissions: AssignmentSubmission[];
  projects: Project[];
  projectSubmissions: ProjectSubmission[];
  quizAttempts: QuizAttempt[];
}) {
  const completedLessonIds = new Set(lessonProgress.filter((p) => p.completed).map((p) => p.lessonId));
  const lessonsCompleted = lessons.filter((l) => completedLessonIds.has(l.id)).length;
  const completedModules = modules.filter((m) => {
    const mLes = lessons.filter((l) => l.moduleId === m.id);
    return mLes.length > 0 && mLes.every((l) => completedLessonIds.has(l.id));
  }).length;

  const completedAssignments = assignments.filter((a) =>
    assignmentSubmissions.some(
      (s) => s.assignmentId === a.id && (s.status === 'Submitted' || s.status === 'Evaluated' || s.status === 'Under Review')
    )
  ).length;

  const completedProjects = projects.filter((p) =>
    projectSubmissions.some(
      (s) => s.projectId === p.id && (s.status === 'Submitted' || s.status === 'Evaluated' || s.status === 'Under Review')
    )
  ).length;

  const avgQuiz =
    quizAttempts.length > 0
      ? Math.round(quizAttempts.reduce((sum, q) => sum + q.percentage, 0) / quizAttempts.length)
      : 0;

  const summaryRows = [
    {
      metric: 'Lessons Completed',
      value: lessons.length > 0 ? Math.round((lessonsCompleted / lessons.length) * 100) : 0,
      detail: `${lessonsCompleted} / ${lessons.length}`,
    },
    {
      metric: 'Modules Completed',
      value: modules.length > 0 ? Math.round((completedModules / modules.length) * 100) : 0,
      detail: `${completedModules} / ${modules.length}`,
    },
    {
      metric: 'Assignments Completed',
      value: assignments.length > 0 ? Math.round((completedAssignments / assignments.length) * 100) : 0,
      detail: `${completedAssignments} / ${assignments.length}`,
    },
    {
      metric: 'Projects Submitted',
      value: projects.length > 0 ? Math.round((completedProjects / projects.length) * 100) : 0,
      detail: `${completedProjects} / ${projects.length}`,
    },
    {
      metric: 'Average Quiz Score',
      value: avgQuiz,
      detail: `${quizAttempts.length} attempts`,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {summaryRows.map((row) => (
          <div key={row.metric} className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-xs font-medium text-slate-500 mb-2">{row.metric}</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
              {row.value}%
            </div>
            <div className="text-xs text-slate-500 mt-1 tabular-nums">{row.detail}</div>
          </div>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h3 className="text-base font-semibold text-slate-900 mb-4">
          Overall Internship Progress Breakdown
        </h3>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={summaryRows}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="metric" tick={{ fontSize: 12, fill: '#475569' }} />
              <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 12, fill: '#64748b' }} />
              <Tooltip formatter={(v: unknown) => [`${v}%`, 'Progress']} />
              <Bar dataKey="value" fill="#2563eb" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

export function StudentAnnouncementsView({ announcements }: { announcements: Announcement[] }) {
  if (announcements.length === 0) {
    return (
      <EmptyState
        icon={Megaphone}
        title="No Announcements Yet"
        description="Important instructions, deadline reminders, and live session schedules will appear here."
      />
    );
  }

  const sorted = [...announcements].sort((a, b) => Number(b.isPinned) - Number(a.isPinned));

  return (
    <div className="space-y-4">
      {sorted.map((ann) => (
        <article key={ann.id} className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-2">
            <span className="font-medium text-blue-700">{ann.category}</span>
            {ann.isPinned && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-indigo-700">Pinned Notice</span>
              </>
            )}
          </div>
          <h3 className="text-lg font-bold text-slate-900 mb-2">{ann.title}</h3>
          <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">{ann.body}</p>
        </article>
      ))}
    </div>
  );
}

export function StudentCertificateView({
  certificates,
  lessonsCount,
  completedLessonsCount,
  assignmentsCount,
  completedAssignmentsCount,
  projectsCount,
  completedProjectsCount,
}: {
  certificates: Certificate[];
  lessonsCount: number;
  completedLessonsCount: number;
  assignmentsCount: number;
  completedAssignmentsCount: number;
  projectsCount: number;
  completedProjectsCount: number;
}) {
  const issuedCert = certificates.find((c) => c.status === 'Issued') || certificates[0];

  if (!issuedCert) {
    return (
      <div className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-3">
            <Award className="w-6 h-6 text-blue-600" />
            <h2 className="text-xl font-bold text-slate-900">
              Internship Completion Certificate
            </h2>
          </div>
          <p className="text-sm text-slate-600 mb-6">
            Certificates are issued exclusively by program administrators after verifying your
            curriculum, assignment, project, and assessment completion requirements.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 border border-slate-200 rounded-lg">
              <div className="text-xs text-slate-500 mb-1">Curriculum Lessons</div>
              <div className="text-lg font-bold font-mono tabular-nums text-slate-900">
                {completedLessonsCount} / {lessonsCount}
              </div>
            </div>
            <div className="p-4 border border-slate-200 rounded-lg">
              <div className="text-xs text-slate-500 mb-1">Evaluated Assignments</div>
              <div className="text-lg font-bold font-mono tabular-nums text-slate-900">
                {completedAssignmentsCount} / {assignmentsCount}
              </div>
            </div>
            <div className="p-4 border border-slate-200 rounded-lg">
              <div className="text-xs text-slate-500 mb-1">Evaluated Projects</div>
              <div className="text-lg font-bold font-mono tabular-nums text-slate-900">
                {completedProjectsCount} / {projectsCount}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 no-print">
        <div className="flex items-center gap-3">
          <StatusTag status={issuedCert.status} />
          <span className="text-sm text-slate-600 font-mono">{issuedCert.certificateId}</span>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
        >
          <Printer className="w-4 h-4" />
          Print / Save Certificate PDF
        </button>
      </div>

      <div className="bg-white border-2 border-slate-300 rounded-xl p-8 sm:p-12 max-w-4xl mx-auto">
        <div className="flex flex-wrap items-start justify-between gap-6 pb-8 border-b border-slate-200">
          <div>
            <p className="text-xs font-semibold text-blue-700 tracking-wide mb-2">
              {issuedCert.organizationName}
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
              Certificate of Internship Completion
            </h2>
          </div>
          <img
            src="/src/assets/images/certificate_seal_emblem_1796636729379.jpg"
            alt="Official Seal"
            referrerPolicy="no-referrer"
            className="w-20 h-20 object-cover rounded-lg border border-slate-200"
          />
        </div>

        <div className="py-10 space-y-4">
          <p className="text-sm text-slate-500">This is to certify that</p>
          <div className="text-3xl sm:text-4xl font-bold text-slate-900 font-display">
            {issuedCert.studentName}
          </div>
          <p className="text-sm sm:text-base text-slate-700 max-w-2xl leading-relaxed">
            has successfully completed the structured <strong>{issuedCert.duration}</strong>{' '}
            <strong>{issuedCert.internshipTitle}</strong>, demonstrating applied proficiency in
            Excel, SQL, Python, Statistics, Data Visualization, Power BI, and end-to-end industry
            capstone projects.
          </p>
        </div>

        <div className="pt-8 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-6 items-end">
          <div>
            <div className="text-xs text-slate-500 mb-1">Completion Date</div>
            <div className="text-sm font-semibold text-slate-900 tabular-nums">
              {issuedCert.completionDate}
            </div>
            <div className="text-xs text-slate-500 mt-3 mb-1">Certificate ID</div>
            <div className="text-xs font-mono font-semibold text-slate-900">
              {issuedCert.certificateId}
            </div>
          </div>

          <div>
            <div className="text-sm font-semibold text-slate-900 border-b border-slate-300 pb-1 mb-1">
              {issuedCert.authorizedSignatory}
            </div>
            <div className="text-xs text-slate-500">Authorized Signature</div>
          </div>

          <div className="flex sm:justify-end">
            <div className="flex flex-col items-center">
              <QRCodeSVG value={issuedCert.verificationUrl} size={88} />
              <span className="text-[11px] text-slate-500 mt-1.5 font-mono">
                Scan to Verify
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function StudentProfileView({
  profile,
  onSaveProfile,
}: {
  profile: UserProfile;
  onSaveProfile: (updates: {
    fullName: string;
    phoneNumber: string;
    collegeName: string;
    degree: string;
    graduationYear: number;
  }) => Promise<void>;
}) {
  const [fullName, setFullName] = useState(profile.fullName);
  const [phoneNumber, setPhoneNumber] = useState(profile.phoneNumber);
  const [collegeName, setCollegeName] = useState(profile.collegeName);
  const [degree, setDegree] = useState(profile.degree);
  const [graduationYear, setGraduationYear] = useState(String(profile.graduationYear));
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    setErrorMsg('');
    try {
      await onSaveProfile({
        fullName,
        phoneNumber,
        collegeName,
        degree,
        graduationYear: Number(graduationYear) || 2026,
      });
      setSavedMsg('Profile details updated.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
      <div className="flex items-center gap-3 pb-5 border-b border-slate-200 mb-6">
        <User className="w-5 h-5 text-blue-600" />
        <div>
          <h2 className="text-lg font-bold text-slate-900">Student Profile</h2>
          <p className="text-xs text-slate-500">{profile.email}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Phone Number</label>
            <input
              type="tel"
              required
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Graduation Year</label>
            <input
              type="number"
              required
              min={2015}
              max={2035}
              value={graduationYear}
              onChange={(e) => setGraduationYear(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 tabular-nums"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">College Name</label>
          <input
            type="text"
            required
            value={collegeName}
            onChange={(e) => setCollegeName(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Degree</label>
          <input
            type="text"
            required
            value={degree}
            onChange={(e) => setDegree(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        {errorMsg && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
            {errorMsg}
          </div>
        )}
        {savedMsg && (
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            {savedMsg}
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
}
