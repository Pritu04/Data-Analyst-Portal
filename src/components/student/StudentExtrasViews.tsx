import React, { useEffect, useRef, useState } from 'react';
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
  Download,
  Eye,
  EyeOff,
  FileText,
  KeyRound,
  Megaphone,
  Phone,
  Printer,
  Save,
  ShieldCheck,
  User,
} from 'lucide-react';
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
import { CertificateSheet } from '../CertificateSheet';
import { downloadCertificateAsPdf } from '../../lib/certificatePdf';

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
  const [printableOpen, setPrintableOpen] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState('');
  const certPaperRef = useRef<HTMLDivElement>(null);
  const issuedCert = certificates.find((c) => c.status === 'Issued') || certificates[0];

  const handleDownloadPdf = async () => {
    if (!issuedCert || !certPaperRef.current || downloadingPdf) return;
    setDownloadingPdf(true);
    setPdfError('');
    try {
      await downloadCertificateAsPdf(certPaperRef.current, issuedCert.certificateId);
    } catch (err) {
      setPdfError(err instanceof Error ? err.message : 'Unable to generate PDF document.');
    } finally {
      setDownloadingPdf(false);
    }
  };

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
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setPrintableOpen(true)}
            className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
          >
            <FileText className="w-4 h-4 text-blue-600" />
            Printable View
          </button>
          <button
            type="button"
            disabled={downloadingPdf}
            onClick={handleDownloadPdf}
            className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 rounded-lg transition-colors"
          >
            <Download className="w-4 h-4" />
            {downloadingPdf ? 'Generating PDF...' : 'Download as PDF'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
          >
            <Printer className="w-4 h-4" />
            Print
          </button>
        </div>
      </div>

      {pdfError && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 no-print">
          {pdfError}
        </div>
      )}

      <CertificateSheet
        certificate={issuedCert}
        paperRef={certPaperRef}
        printableMode={printableOpen}
        onClosePrintableMode={() => setPrintableOpen(false)}
      />
    </div>
  );
}

export function StudentProfileView({
  profile,
  onSaveProfile,
}: {
  profile: UserProfile;
  onSaveProfile: (updates: {
    fullName?: string;
    phoneNumber?: string;
    collegeName?: string;
    degree?: string;
    graduationYear?: number;
    recoveryPin?: string;
    clearRecoveryPin?: boolean;
  }) => Promise<void>;
}) {
  const normalizedInitialPhone =
    profile.phoneNumber && profile.phoneNumber !== 'Not provided' ? profile.phoneNumber : '';

  const [fullName, setFullName] = useState(profile.fullName);
  const [phoneNumber, setPhoneNumber] = useState(normalizedInitialPhone);
  const [collegeName, setCollegeName] = useState(profile.collegeName);
  const [degree, setDegree] = useState(profile.degree);
  const [graduationYear, setGraduationYear] = useState(String(profile.graduationYear));
  const [recoveryPin, setRecoveryPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [saving, setSaving] = useState(false);
  const [removingPin, setRemovingPin] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setFullName(profile.fullName);
    setPhoneNumber(
      profile.phoneNumber && profile.phoneNumber !== 'Not provided' ? profile.phoneNumber : ''
    );
    setCollegeName(profile.collegeName);
    setDegree(profile.degree);
    setGraduationYear(String(profile.graduationYear));
  }, [
    profile.uid,
    profile.fullName,
    profile.phoneNumber,
    profile.collegeName,
    profile.degree,
    profile.graduationYear,
  ]);

  const isStudent = profile.role === 'student';
  const roleLabel =
    profile.role === 'super_admin'
      ? 'Super Admin'
      : profile.role === 'admin'
        ? 'Faculty / Admin'
        : 'Student';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavedMsg('');
    setErrorMsg('');

    const cleanPin = recoveryPin.trim();
    if (cleanPin && !/^\d{4,8}$/.test(cleanPin)) {
      setErrorMsg('Recovery PIN must be 4 to 8 digits.');
      return;
    }

    setSaving(true);
    try {
      await onSaveProfile({
        fullName,
        phoneNumber: phoneNumber.trim(),
        collegeName,
        degree,
        graduationYear: Number(graduationYear) || 2026,
        ...(cleanPin ? { recoveryPin: cleanPin } : {}),
      });
      setRecoveryPin('');
      setSavedMsg(
        cleanPin
          ? 'Profile details and Recovery PIN updated.'
          : 'Profile details updated.'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveRecoveryPin = async () => {
    setSavedMsg('');
    setErrorMsg('');
    setRemovingPin(true);
    try {
      await onSaveProfile({ clearRecoveryPin: true });
      setRecoveryPin('');
      setSavedMsg('Personal Recovery PIN removed.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to remove Recovery PIN.');
    } finally {
      setRemovingPin(false);
    }
  };

  return (
    <div className="max-w-2xl bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-slate-200 mb-6">
        <div className="flex items-center gap-3">
          <User className="w-5 h-5 text-blue-600" />
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {isStudent ? 'Student Profile & Recovery' : 'Account Profile & Recovery'}
            </h2>
            <p className="text-xs text-slate-500">{profile.email}</p>
          </div>
        </div>
        <span className="px-2.5 py-1 text-xs font-semibold rounded-md bg-blue-50 text-blue-700 border border-blue-200">
          {roleLabel}
        </span>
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
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Mobile Number
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              Used for inbuilt Forgot Password verification. Must be unique to your account.
            </p>
          </div>

          {isStudent ? (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Graduation Year
              </label>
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
          ) : (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Designation / Title
              </label>
              <input
                type="text"
                required
                value={degree}
                onChange={(e) => setDegree(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            {isStudent ? 'College Name' : 'Academy / Department'}
          </label>
          <input
            type="text"
            required
            value={collegeName}
            onChange={(e) => setCollegeName(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        {isStudent && (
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
        )}

        {/* Optional Personal Recovery PIN */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-blue-600" />
              <span className="text-xs font-semibold text-slate-900">
                Personal Recovery PIN (Optional)
              </span>
            </div>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded-md border ${
                profile.hasRecoveryPin
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              <ShieldCheck className="w-3 h-3" />
              {profile.hasRecoveryPin ? 'PIN Configured' : 'Not Set'}
            </span>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            Add an optional 4 to 8 digit PIN for extra protection during inbuilt Email &amp; Mobile
            password recovery. Your PIN is hashed before storage and kept private to your account.
          </p>

          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <input
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                pattern="\d{4,8}"
                maxLength={8}
                value={recoveryPin}
                onChange={(e) => setRecoveryPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
                placeholder={
                  profile.hasRecoveryPin
                    ? 'Enter new 4–8 digit PIN to replace current PIN'
                    : 'Enter 4–8 digit numeric PIN'
                }
                className="w-full pl-3 pr-10 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 font-mono"
              />
              <button
                type="button"
                onClick={() => setShowPin((prev) => !prev)}
                className="cursor-pointer absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                aria-label={showPin ? 'Hide Recovery PIN' : 'Show Recovery PIN'}
              >
                {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {profile.hasRecoveryPin && (
              <button
                type="button"
                disabled={removingPin || saving}
                onClick={handleRemoveRecoveryPin}
                className="cursor-pointer px-3.5 py-2 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
              >
                {removingPin ? 'Removing...' : 'Remove PIN'}
              </button>
            )}
          </div>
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
          disabled={saving || removingPin}
          className="cursor-pointer inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
}
