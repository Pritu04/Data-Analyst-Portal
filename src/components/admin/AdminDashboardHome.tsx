import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
  PieChart,
  Pie,
} from 'recharts';
import {
  Activity,
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  CheckSquare,
  Clock,
  KeyRound,
  Layers,
  LayoutGrid,
  Settings,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  Assignment,
  AssignmentSubmission,
  Evaluation,
  Lesson,
  LessonProgress,
  ProjectSubmission,
  QuizAttempt,
  SyllabusModule,
  UserProfile,
} from '../../types/portal';
import { StatusTag } from '../ui/PortalPrimitives';

interface AdminDashboardHomeProps {
  students: UserProfile[];
  modules: SyllabusModule[];
  lessons: Lesson[];
  lessonProgress: LessonProgress[];
  assignments: Assignment[];
  assignmentSubmissions: AssignmentSubmission[];
  projectSubmissions: ProjectSubmission[];
  evaluations: Evaluation[];
  quizAttempts: QuizAttempt[];
  pendingApprovalsCount?: number;
  openResetRequestsCount?: number;
  onNavigate: (tab: string) => void;
}

const TRACK_DEFINITIONS = [
  { key: 'excel', label: 'Excel', prefix: 'excel_mod_', color: '#10b981' },
  { key: 'sql', label: 'SQL', prefix: 'sql_mod_', color: '#4f46e5' },
  { key: 'stats', label: 'Statistics', prefix: 'stats_mod_', color: '#8b5cf6' },
  { key: 'pbi', label: 'Power BI', prefix: 'pbi_mod_', color: '#f59e0b' },
  { key: 'tab', label: 'Tableau', prefix: 'tab_mod_', color: '#14b8a6' },
  { key: 'py', label: 'Python', prefix: 'py_mod_', color: '#0ea5e9' },
];

export function AdminDashboardHome({
  students,
  modules,
  lessons,
  lessonProgress,
  assignments,
  assignmentSubmissions,
  projectSubmissions,
  evaluations,
  quizAttempts,
  pendingApprovalsCount = 0,
  openResetRequestsCount = 0,
  onNavigate,
}: AdminDashboardHomeProps) {
  const { profile, isSuperAdmin } = useAuth();
  const [chartView, setChartView] = useState<'track' | 'week'>('track');
  const [pipelineView, setPipelineView] = useState<'cohort' | 'grading'>('cohort');
  const [queueFilter, setQueueFilter] = useState<'all' | 'Assignment' | 'Project'>('all');

  const firstName =
    (profile?.fullName || (isSuperAdmin ? 'Director' : 'Faculty')).trim().split(/\s+/)[0] ||
    (isSuperAdmin ? 'Director' : 'Faculty');

  const totalStudents = students.length;
  const activeInterns = students.filter((s) => s.internshipStatus === 'Active').length;
  const completedInternships = students.filter((s) => s.internshipStatus === 'Completed').length;
  const otherStatusStudents = Math.max(0, totalStudents - activeInterns - completedInternships);

  const awaitingEvalAssignments = assignmentSubmissions.filter(
    (s) => s.status === 'Submitted' || s.status === 'Under Review'
  );
  const awaitingEvalProjects = projectSubmissions.filter(
    (s) => s.status === 'Submitted' || s.status === 'Under Review'
  );
  const awaitingEvaluationCount = awaitingEvalAssignments.length + awaitingEvalProjects.length;

  const expectedTotalSubmissions = totalStudents * assignments.length;
  const submittedOrEvalCount = assignmentSubmissions.filter(
    (s) => s.status === 'Submitted' || s.status === 'Under Review' || s.status === 'Evaluated'
  ).length;

  const evalPercentages = evaluations.map((e) =>
    e.maxMarks > 0 ? Math.round((e.marks / e.maxMarks) * 100) : 0
  );
  const quizPercentages = quizAttempts.map((q) => q.percentage);
  const allScores = [...evalPercentages, ...quizPercentages];
  const avgPerformance =
    allScores.length > 0
      ? Math.round(allScores.reduce((acc, v) => acc + v, 0) / allScores.length)
      : 0;

  const completedProgressLessonIdsByStudent = useMemo(() => {
    const completedSet = new Set<string>();
    lessonProgress.forEach((lp) => {
      if (lp.completed) {
        completedSet.add(`${lp.studentUid}:${lp.lessonId}`);
      }
    });
    return completedSet;
  }, [lessonProgress]);

  const trackCompletionData = useMemo(() => {
    const rows = TRACK_DEFINITIONS.map((track) => {
      const trackLessons = lessons.filter((l) => l.moduleId.startsWith(track.prefix));
      const trackLessonIds = new Set(trackLessons.map((l) => l.id));
      const expected = totalStudents * trackLessons.length;
      const completed =
        expected > 0
          ? lessonProgress.filter((lp) => lp.completed && trackLessonIds.has(lp.lessonId)).length
          : 0;
      const rate = expected > 0 ? Math.min(100, Math.round((completed / expected) * 100)) : 0;
      return {
        name: track.label,
        rate,
        completed,
        expected,
        color: track.color,
        hasModules: modules.some((m) => m.id.startsWith(track.prefix)),
      };
    }).filter((r) => r.hasModules);

    const coreLessons = lessons.filter(
      (l) => !TRACK_DEFINITIONS.some((t) => l.moduleId.startsWith(t.prefix))
    );
    if (coreLessons.length > 0) {
      const coreIds = new Set(coreLessons.map((l) => l.id));
      const expected = totalStudents * coreLessons.length;
      const completed =
        expected > 0
          ? lessonProgress.filter((lp) => lp.completed && coreIds.has(lp.lessonId)).length
          : 0;
      const rate = expected > 0 ? Math.min(100, Math.round((completed / expected) * 100)) : 0;
      rows.unshift({
        name: 'Core',
        rate,
        completed,
        expected,
        color: '#2563eb',
        hasModules: true,
      });
    }
    return rows;
  }, [modules, lessons, lessonProgress, totalStudents]);

  const weekCompletionData = useMemo(() => {
    const weekMap = new Map<number, string[]>();
    const coreModules = modules.filter(
      (m) => !TRACK_DEFINITIONS.some((t) => m.id.startsWith(t.prefix))
    );
    const sourceModules = coreModules.length > 0 ? coreModules : modules;

    sourceModules.forEach((m) => {
      const existing = weekMap.get(m.weekNumber) || [];
      existing.push(m.id);
      weekMap.set(m.weekNumber, existing);
    });

    return Array.from(weekMap.entries())
      .sort(([a], [b]) => a - b)
      .map(([weekNum, modIds]) => {
        const modSet = new Set(modIds);
        const weekLessons = lessons.filter((l) => modSet.has(l.moduleId));
        const weekLessonIds = new Set(weekLessons.map((l) => l.id));
        const expected = totalStudents * weekLessons.length;
        const completed =
          expected > 0
            ? lessonProgress.filter((lp) => lp.completed && weekLessonIds.has(lp.lessonId)).length
            : 0;
        const rate = expected > 0 ? Math.min(100, Math.round((completed / expected) * 100)) : 0;
        return {
          name: `W${weekNum}`,
          rate,
          completed,
          expected,
          color: 'url(#adminWeekGrad)',
        };
      });
  }, [modules, lessons, lessonProgress, totalStudents]);

  const activeBarData = chartView === 'track' ? trackCompletionData : weekCompletionData;

  const cohortPieData = [
    { name: 'Active', value: activeInterns, color: '#2563eb' },
    { name: 'Completed', value: completedInternships, color: '#10b981' },
    { name: 'Other / Pending', value: otherStatusStudents, color: '#94a3b8' },
  ].filter((d) => d.value > 0);

  const allDeliverables = [...assignmentSubmissions, ...projectSubmissions];
  const evaluatedDeliverablesCount = allDeliverables.filter((s) => s.status === 'Evaluated').length;
  const awaitingDeliverablesCount = awaitingEvaluationCount;
  const draftOrResubmitCount = allDeliverables.filter(
    (s) =>
      s.status === 'In Progress' ||
      s.status === 'Resubmission Required' ||
      s.status === 'Not Started'
  ).length;

  const gradingPieData = [
    { name: 'Evaluated', value: evaluatedDeliverablesCount, color: '#10b981' },
    { name: 'Awaiting Review', value: awaitingDeliverablesCount, color: '#f59e0b' },
    { name: 'Draft / Resubmit', value: draftOrResubmitCount, color: '#2563eb' },
  ].filter((d) => d.value > 0);

  const activePieData = pipelineView === 'cohort' ? cohortPieData : gradingPieData;
  const pieCenterValue = pipelineView === 'cohort' ? totalStudents : allDeliverables.length;
  const pieCenterLabel = pipelineView === 'cohort' ? 'Students' : 'Submissions';

  const reviewQueue = [
    ...awaitingEvalAssignments.map((s) => ({
      id: s.id,
      studentName: s.studentName,
      type: 'Assignment' as const,
      fileName: s.fileName,
      status: s.status,
    })),
    ...awaitingEvalProjects.map((s) => ({
      id: s.id,
      studentName: s.studentName,
      type: 'Project' as const,
      fileName: s.fileName,
      status: s.status,
    })),
  ];

  const filteredQueue =
    queueFilter === 'all'
      ? reviewQueue
      : reviewQueue.filter((item) => item.type === queueFilter);

  const submissionRatePct =
    expectedTotalSubmissions > 0
      ? Math.min(100, Math.round((submittedOrEvalCount / expectedTotalSubmissions) * 100))
      : 0;
  const totalReviewable = evaluatedDeliverablesCount + awaitingEvaluationCount;
  const gradingCoveragePct =
    totalReviewable > 0 ? Math.round((evaluatedDeliverablesCount / totalReviewable) * 100) : 0;
  const graduationRatePct =
    totalStudents > 0 ? Math.round((completedInternships / totalStudents) * 100) : 0;
  const avgQuizPct =
    quizAttempts.length > 0
      ? Math.round(quizAttempts.reduce((acc, q) => acc + q.percentage, 0) / quizAttempts.length)
      : 0;

  const managementModules = [
    {
      id: 'submissions',
      title: 'Grading Queue',
      detail: `${awaitingEvaluationCount} awaiting review`,
      icon: CheckSquare,
      iconClass: 'bg-blue-50 text-blue-600',
    },
    {
      id: 'students',
      title: 'Assigned Students',
      detail: `${totalStudents} enrolled interns`,
      icon: Users,
      iconClass: 'bg-emerald-50 text-emerald-600',
    },
    {
      id: 'syllabus',
      title: 'Curriculum Modules',
      detail: `${modules.length} active modules`,
      icon: Layers,
      iconClass: 'bg-indigo-50 text-indigo-600',
    },
    {
      id: 'teaching',
      title: 'Teach & Read Material',
      detail: `${lessons.length} formatted study lessons`,
      icon: BookOpen,
      iconClass: 'bg-sky-50 text-sky-600',
    },
    {
      id: 'reports',
      title: 'Cohort Reports',
      detail: 'Export CSV & PDF analytics',
      icon: BarChart3,
      iconClass: 'bg-violet-50 text-violet-600',
    },
    {
      id: 'certificates',
      title: 'Certificates',
      detail: 'Issue & verify credentials',
      icon: Award,
      iconClass: 'bg-amber-50 text-amber-600',
    },
    ...(isSuperAdmin
      ? [
          {
            id: 'credentials',
            title: 'Approvals & Passwords',
            detail:
              pendingApprovalsCount + openResetRequestsCount > 0
                ? `${pendingApprovalsCount} approvals · ${openResetRequestsCount} reset requests`
                : 'View emails, passwords & approve users',
            icon: KeyRound,
            iconClass: 'bg-amber-50 text-amber-600',
          },
          {
            id: 'staff',
            title: 'Faculty & Admins',
            detail: 'Manage teaching staff & roles',
            icon: ShieldCheck,
            iconClass: 'bg-purple-50 text-purple-600',
          },
          {
            id: 'tracking',
            title: 'Faculty & Student Tracker',
            detail: 'Modules, assignments & mentor tracks',
            icon: Activity,
            iconClass: 'bg-cyan-50 text-cyan-600',
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      {/* Royal-Blue Hero Banner matching Reference Dashboard */}
      <section
        className="rounded-2xl p-6 sm:p-8 text-white relative overflow-hidden shadow-[0_14px_36px_rgba(22,73,200,0.22)]"
        style={{
          background:
            'linear-gradient(135deg, #1649c8 0%, #1d5de6 55%, #2563eb 100%)',
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)',
            backgroundSize: '42px 42px',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 w-72 h-72 rounded-full bg-sky-300/20 blur-3xl"
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
          <div className="flex-1 max-w-2xl">
            <h2 className="font-display text-2xl sm:text-[32px] font-extrabold tracking-tight text-white leading-tight">
              Welcome back, {firstName}!
            </h2>
            <p className="text-sm text-blue-100/90 mt-2 leading-relaxed max-w-xl">
              Manage your enrolled interns, review their daily progress, evaluate submissions,
              and guide them throughout their Data Analyst journey.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('submissions')}
                className="cursor-pointer inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-blue-700 bg-white hover:bg-blue-50 rounded-xl shadow-md transition-colors whitespace-nowrap"
              >
                <span>Review Grading Queue</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('teaching')}
                className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-white/15 hover:bg-white/25 border border-white/25 rounded-xl transition-colors whitespace-nowrap"
              >
                <BookOpen className="w-4 h-4" />
                Teach &amp; Read
              </button>
              <button
                type="button"
                onClick={() => onNavigate('students')}
                className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-white/15 hover:bg-white/25 border border-white/25 rounded-xl transition-colors whitespace-nowrap"
              >
                View Students
              </button>
            </div>

            {/* 3 Translucent Glass Stat Tiles */}
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-xl">
              <div className="rounded-xl bg-white/12 border border-white/20 backdrop-blur-sm px-4 py-3">
                <div className="text-[11px] font-medium text-blue-100/85">Account Status</div>
                <div className="text-base font-bold text-white mt-0.5 tabular-nums">
                  {profile?.internshipStatus || 'Active'}
                </div>
              </div>
              <div className="rounded-xl bg-white/12 border border-white/20 backdrop-blur-sm px-4 py-3">
                <div className="text-[11px] font-medium text-blue-100/85">Portal Access</div>
                <div className="text-base font-bold text-white mt-0.5">
                  {isSuperAdmin ? 'Super Admin' : 'Faculty Mentor'}
                </div>
              </div>
              <div className="rounded-xl bg-white/12 border border-white/20 backdrop-blur-sm px-4 py-3">
                <div className="text-[11px] font-medium text-blue-100/85">Review Queue</div>
                <div className="text-base font-bold text-white mt-0.5 tabular-nums">
                  {awaitingEvaluationCount > 0 ? `${awaitingEvaluationCount} Pending` : 'Available'}
                </div>
              </div>
            </div>
          </div>

          {/* Right Stacked Frosted Glass Cards Graphic */}
          <div
            aria-hidden="true"
            className="hidden lg:flex items-center justify-center relative w-64 h-44 shrink-0 mr-2"
          >
            <div className="absolute w-44 h-28 rounded-2xl bg-white/10 border border-white/15 translate-x-7 -translate-y-5 rotate-6" />
            <div className="absolute w-44 h-28 rounded-2xl bg-white/15 border border-white/20 translate-x-3 -translate-y-2 rotate-3" />
            <div className="relative w-44 h-28 rounded-2xl bg-white/20 border border-white/30 backdrop-blur-md shadow-xl flex items-center justify-center">
              <LayoutGrid className="w-10 h-10 text-white stroke-[1.75]" />
            </div>
          </div>
        </div>
      </section>

      {isSuperAdmin && (pendingApprovalsCount > 0 || openResetRequestsCount > 0) && (
        <section className="rounded-2xl bg-amber-50 border border-amber-200 px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0 mt-0.5">
              <KeyRound className="w-4 h-4" />
            </span>
            <div>
              <div className="text-sm font-bold text-amber-950">
                Action Required: {pendingApprovalsCount} pending account{' '}
                {pendingApprovalsCount === 1 ? 'approval' : 'approvals'} &amp;{' '}
                {openResetRequestsCount} password reset{' '}
                {openResetRequestsCount === 1 ? 'request' : 'requests'}
              </div>
              <p className="text-xs text-amber-800 mt-0.5">
                Approve newly registered Students/Faculty or issue reset codes and regenerate
                passwords from the Credential Vault.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('credentials')}
            className="cursor-pointer inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-xl shadow-xs transition-colors whitespace-nowrap shrink-0"
          >
            <span>Open Approvals &amp; Passwords</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </section>
      )}

      {/* 3 Signature Top-Accent White Metric Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 relative overflow-hidden shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
          <div className="h-[3px] bg-emerald-500 absolute top-0 inset-x-0" />
          <CheckCircle2
            aria-hidden="true"
            className="w-24 h-24 text-slate-100 absolute -right-3 -bottom-3 pointer-events-none"
          />
          <div className="relative z-10 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500">Cohort Status</span>
            <span className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </span>
          </div>
          <div className="relative z-10 font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-3 tabular-nums">
            {activeInterns} Active
          </div>
          <div className="relative z-10 text-xs text-slate-500 mt-1 tabular-nums">
            {totalStudents} registered · {completedInternships} completed
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 relative overflow-hidden shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
          <div className="h-[3px] bg-blue-600 absolute top-0 inset-x-0" />
          <ShieldCheck
            aria-hidden="true"
            className="w-24 h-24 text-slate-100 absolute -right-3 -bottom-3 pointer-events-none"
          />
          <div className="relative z-10 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500">Awaiting Evaluation</span>
            <span className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </span>
          </div>
          <div className="relative z-10 font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-3 tabular-nums">
            {awaitingEvaluationCount} Pending
          </div>
          <div className="relative z-10 text-xs text-slate-500 mt-1 tabular-nums">
            {awaitingEvalAssignments.length} assignments · {awaitingEvalProjects.length} projects
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 relative overflow-hidden shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
          <div className="h-[3px] bg-violet-600 absolute top-0 inset-x-0" />
          <LayoutGrid
            aria-hidden="true"
            className="w-24 h-24 text-slate-100 absolute -right-3 -bottom-3 pointer-events-none"
          />
          <div className="relative z-10 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500">Cohort Performance</span>
            <span className="w-9 h-9 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
              <LayoutGrid className="w-4 h-4" />
            </span>
          </div>
          <div className="relative z-10 font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-3 tabular-nums">
            {allScores.length > 0 ? `${avgPerformance}%` : 'Ready'}
          </div>
          <div className="relative z-10 text-xs text-slate-500 mt-1 tabular-nums">
            {completedProgressLessonIdsByStudent.size} total lesson completions logged
          </div>
        </div>
      </section>

      {/* Management Modules + My Account Information Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 bg-white border border-slate-200/80 rounded-2xl p-6 shadow-[0_2px_12px_rgba(15,23,42,0.04)] flex flex-col justify-between">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                Admin Management Modules
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Your cohort governance and evaluation workspace
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-blue-50 border border-blue-100 text-[10px] font-bold tracking-wider uppercase text-blue-600">
              Admin Portal
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
            {managementModules.map((mod) => {
              const Icon = mod.icon;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => onNavigate(mod.id)}
                  className="cursor-pointer text-left p-4 rounded-xl border border-slate-200/80 bg-slate-50/60 hover:bg-blue-50/50 hover:border-blue-300 transition-all group"
                >
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${mod.iconClass}`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 transition-colors" />
                  </div>
                  <div className="text-sm font-semibold text-slate-900 group-hover:text-blue-700">
                    {mod.title}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5 tabular-nums">{mod.detail}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Dark Royal-Blue Account Information Card */}
        <div
          className="lg:col-span-4 rounded-2xl p-6 text-white relative overflow-hidden shadow-[0_12px_30px_rgba(14,45,125,0.22)] flex flex-col justify-between"
          style={{
            background:
              'linear-gradient(145deg, #0d2b7a 0%, #1542b3 55%, #1d57db 100%)',
          }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -bottom-10 w-44 h-44 rounded-full bg-sky-400/15 blur-2xl"
          />

          <div className="relative z-10">
            <h3 className="font-display text-base font-bold text-white">
              My Account Information
            </h3>
            <p className="text-xs text-blue-100/80 mt-0.5">
              Your registered administrator account details
            </p>

            <div className="mt-5 space-y-3 text-xs">
              <div className="flex items-center justify-between gap-3 py-2 border-b border-white/15">
                <span className="text-blue-200/80">Full Name</span>
                <span className="font-semibold text-white truncate">
                  {profile?.fullName || 'Administrator'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 py-2 border-b border-white/15">
                <span className="text-blue-200/80">Email</span>
                <span className="font-semibold text-white truncate">
                  {profile?.email || '—'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 py-2 border-b border-white/15">
                <span className="text-blue-200/80">Access Role</span>
                <span className="font-semibold text-sky-200">
                  {isSuperAdmin ? 'Super Administrator' : 'Faculty Mentor'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 py-2">
                <span className="text-blue-200/80">Cohort Scope</span>
                <span className="font-semibold text-white tabular-nums">
                  {modules.length} Modules · {totalStudents} Interns
                </span>
              </div>
            </div>
          </div>

          <div className="relative z-10 mt-6">
            {isSuperAdmin ? (
              <button
                type="button"
                onClick={() => onNavigate('settings')}
                className="cursor-pointer w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-blue-700 bg-white hover:bg-blue-50 rounded-xl shadow-sm transition-colors"
              >
                <Settings className="w-3.5 h-3.5" />
                <span>Workspace Settings</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('syllabus')}
                className="cursor-pointer w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-blue-700 bg-white hover:bg-blue-50 rounded-xl shadow-sm transition-colors"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Manage Curriculum</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Primary Analytics Row: Track/Week Bar Chart + Cohort/Grading Donut */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Curriculum Completion Bar Chart */}
        <div className="lg:col-span-7 bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
          <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                Cohort Curriculum Engagement
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {chartView === 'track'
                  ? 'Average lesson completion across specialized analyst tracks'
                  : 'Average lesson completion across curriculum weeks'}
              </p>
            </div>

            <div className="inline-flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200/80">
              <button
                type="button"
                onClick={() => setChartView('track')}
                className={`cursor-pointer px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  chartView === 'track'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                By Skill Track
              </button>
              <button
                type="button"
                onClick={() => setChartView('week')}
                className={`cursor-pointer px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  chartView === 'week'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                By Week
              </button>
            </div>
          </div>

          <div className="p-6">
            {activeBarData.length === 0 ? (
              <div className="h-64 flex flex-col items-center justify-center text-center">
                <Layers className="w-8 h-8 text-blue-300 mb-2" />
                <p className="text-sm font-medium text-slate-700">No modules configured yet</p>
                <p className="text-xs text-slate-500 mt-1">
                  Add syllabus modules to start tracking cohort lesson engagement.
                </p>
              </div>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={activeBarData} barSize={30}>
                    <defs>
                      <linearGradient id="adminWeekGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#2563eb" />
                        <stop offset="100%" stopColor="#06b6d4" />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 12, fill: '#475569' }}
                      axisLine={{ stroke: '#e2e8f0' }}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[0, 100]}
                      unit="%"
                      tick={{ fontSize: 12, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: '#f1f5f9' }}
                      contentStyle={{
                        borderRadius: '10px',
                        border: '1px solid #cbd5e1',
                        fontSize: '12px',
                        backgroundColor: '#ffffff',
                      }}
                      formatter={(
                        value: unknown,
                        _name: unknown,
                        item: { payload?: { completed?: number; expected?: number; name?: string } }
                      ) => {
                        const p = item?.payload;
                        return [
                          `${value}% (${p?.completed ?? 0}/${p?.expected ?? 0} completions)`,
                          p?.name || 'Track',
                        ];
                      }}
                    />
                    <Bar dataKey="rate" radius={[6, 6, 0, 0]}>
                      {activeBarData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        {/* Cohort & Submission Pipeline Donut */}
        <div className="lg:col-span-5 bg-white border border-slate-200/80 rounded-2xl overflow-hidden flex flex-col justify-between shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
          <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                {pipelineView === 'cohort' ? 'Cohort Breakdown' : 'Grading Pipeline'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {pipelineView === 'cohort'
                  ? 'Distribution of student enrollment statuses'
                  : 'Deliverable status across assignments & projects'}
              </p>
            </div>

            <div className="inline-flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200/80">
              <button
                type="button"
                onClick={() => setPipelineView('cohort')}
                className={`cursor-pointer px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  pipelineView === 'cohort'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Cohort
              </button>
              <button
                type="button"
                onClick={() => setPipelineView('grading')}
                className={`cursor-pointer px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  pipelineView === 'grading'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Grading
              </button>
            </div>
          </div>

          <div className="p-6 flex-1 flex flex-col justify-center">
            {activePieData.length === 0 ? (
              <div className="py-10 text-center">
                <Users className="w-8 h-8 text-blue-300 mx-auto mb-2" />
                <p className="text-sm font-medium text-slate-700">
                  {pipelineView === 'cohort'
                    ? 'No students enrolled yet'
                    : 'No submissions recorded yet'}
                </p>
                <p className="text-xs text-slate-500 mt-1 mb-4">
                  {pipelineView === 'cohort'
                    ? 'Students appear here as soon as they register.'
                    : 'Assignment and project submissions will populate the pipeline.'}
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate(pipelineView === 'cohort' ? 'students' : 'submissions')}
                  className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
                >
                  {pipelineView === 'cohort' ? 'Manage Students' : 'Open Grading Queue'}
                </button>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row items-center gap-6">
                <div className="relative w-44 h-44 shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={activePieData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={52}
                        outerRadius={76}
                        paddingAngle={3}
                        stroke="none"
                      >
                        {activePieData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          borderRadius: '10px',
                          border: '1px solid #cbd5e1',
                          fontSize: '12px',
                          backgroundColor: '#ffffff',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-mono text-xl font-bold text-slate-900 tabular-nums">
                      {pieCenterValue}
                    </span>
                    <span className="text-[11px] text-slate-500">{pieCenterLabel}</span>
                  </div>
                </div>

                <div className="flex-1 w-full divide-y divide-slate-100">
                  {activePieData.map((entry) => {
                    const share =
                      pieCenterValue > 0 ? Math.round((entry.value / pieCenterValue) * 100) : 0;
                    return (
                      <div
                        key={entry.name}
                        className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-sm shrink-0"
                            style={{ backgroundColor: entry.color }}
                          />
                          <span className="text-xs font-medium text-slate-700 truncate">
                            {entry.name}
                          </span>
                        </div>
                        <div className="font-mono text-xs font-semibold text-slate-900 tabular-nums shrink-0">
                          {entry.value} <span className="text-slate-400">({share}%)</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Operational Action Row: Review Queue + Cohort Health Benchmarks */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Submissions Awaiting Review */}
        <div className="lg:col-span-7 bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
          <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <Clock className="w-4 h-4" />
              </span>
              <h3 className="font-display text-base font-bold text-slate-900">
                Submissions Awaiting Review
              </h3>
            </div>

            <div className="flex items-center gap-3">
              <div className="inline-flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200/80">
                {(['all', 'Assignment', 'Project'] as const).map((filterKey) => (
                  <button
                    key={filterKey}
                    type="button"
                    onClick={() => setQueueFilter(filterKey)}
                    className={`cursor-pointer px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      queueFilter === filterKey
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {filterKey === 'all' ? 'All' : `${filterKey}s`}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => onNavigate('submissions')}
                className="cursor-pointer text-xs font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap"
              >
                Open Queue
              </button>
            </div>
          </div>

          <div className="px-6 py-4">
            {filteredQueue.length === 0 ? (
              <div className="py-10 text-center">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                <p className="text-sm font-medium text-slate-800">
                  {queueFilter === 'all'
                    ? 'All caught up — no deliverables waiting for review'
                    : `No ${queueFilter.toLowerCase()} submissions waiting right now`}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  New student uploads will appear here for mentor evaluation.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {filteredQueue.slice(0, 6).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate('submissions')}
                    className="cursor-pointer w-full text-left py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3 hover:bg-blue-50/40 rounded-lg px-2 -mx-2 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 truncate">
                        {item.studentName}
                      </div>
                      <div className="text-xs text-slate-500 truncate mt-0.5">
                        {item.type} · {item.fileName}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <StatusTag status={item.status} />
                      <ArrowRight className="w-3.5 h-3.5 text-blue-600" />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Cohort Benchmarks & Quick Operations */}
        <div className="lg:col-span-5 bg-white border border-slate-200/80 rounded-2xl overflow-hidden flex flex-col justify-between shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
          <div>
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  Cohort Benchmarks
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Live completion and evaluation coverage metrics
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('reports')}
                className="cursor-pointer text-xs font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap"
              >
                Reports
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-medium text-slate-700">Assignment Submission Rate</span>
                  <span className="font-mono font-semibold text-blue-700 tabular-nums">
                    {submissionRatePct}% ({submittedOrEvalCount}/{expectedTotalSubmissions})
                  </span>
                </div>
                <div className="w-full h-2 bg-blue-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-blue-600 to-sky-500 rounded-full transition-all"
                    style={{ width: `${submissionRatePct}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-medium text-slate-700">Grading Turnaround Coverage</span>
                  <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                    {gradingCoveragePct}% ({evaluatedDeliverablesCount}/{totalReviewable})
                  </span>
                </div>
                <div className="w-full h-2 bg-emerald-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full transition-all"
                    style={{ width: `${gradingCoveragePct}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-medium text-slate-700">Quiz Score Average</span>
                  <span className="font-mono font-semibold text-sky-700 tabular-nums">
                    {quizAttempts.length > 0
                      ? `${avgQuizPct}% (${quizAttempts.length} attempts)`
                      : 'No attempts yet'}
                  </span>
                </div>
                <div className="w-full h-2 bg-sky-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-sky-500 to-cyan-500 rounded-full transition-all"
                    style={{ width: `${avgQuizPct}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-medium text-slate-700">Internship Graduation Rate</span>
                  <span className="font-mono font-semibold text-violet-700 tabular-nums">
                    {graduationRatePct}% ({completedInternships}/{totalStudents})
                  </span>
                </div>
                <div className="w-full h-2 bg-violet-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-violet-500 to-purple-500 rounded-full transition-all"
                    style={{ width: `${graduationRatePct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 px-6 py-4 bg-slate-50/80 border-t border-slate-100">
            <button
              type="button"
              onClick={() => onNavigate('students')}
              className="cursor-pointer flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-blue-50 hover:border-blue-300 rounded-xl transition-colors whitespace-nowrap"
            >
              <Users className="w-3.5 h-3.5 text-blue-600" />
              Students
            </button>
            <button
              type="button"
              onClick={() => onNavigate('syllabus')}
              className="cursor-pointer flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-blue-50 hover:border-blue-300 rounded-xl transition-colors whitespace-nowrap"
            >
              <Layers className="w-3.5 h-3.5 text-indigo-600" />
              Modules
            </button>
            <button
              type="button"
              onClick={() => onNavigate('certificates')}
              className="cursor-pointer flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-semibold text-white bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 rounded-xl transition-all whitespace-nowrap"
            >
              <Award className="w-3.5 h-3.5" />
              Certify
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
