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
} from 'recharts';
import {
  ArrowRight,
  Award,
  BarChart2,
  BarChart3,
  Calendar,
  CheckCircle2,
  Code2,
  Database,
  FileSpreadsheet,
  LayoutGrid,
  Megaphone,
  ShieldCheck,
  Sigma,
  User,
} from 'lucide-react';
import {
  Announcement,
  Assignment,
  AssignmentSubmission,
  Evaluation,
  LeaderboardEntry,
  Lesson,
  LessonProgress,
  Project,
  ProjectSubmission,
  QuizAttempt,
  SyllabusModule,
  UserProfile,
} from '../../types/portal';
import { StatusTag } from '../ui/PortalPrimitives';
import { TopStudentsLeaderboard } from './TopStudentsLeaderboard';

interface StudentDashboardHomeProps {
  profile: UserProfile;
  modules: SyllabusModule[];
  lessons: Lesson[];
  lessonProgress: LessonProgress[];
  assignments: Assignment[];
  assignmentSubmissions: AssignmentSubmission[];
  evaluations: Evaluation[];
  projects: Project[];
  projectSubmissions: ProjectSubmission[];
  quizAttempts: QuizAttempt[];
  announcements: Announcement[];
  leaderboard: LeaderboardEntry[];
  onNavigate: (tab: string, itemId?: string) => void;
}

export function StudentDashboardHome({
  profile,
  modules,
  lessons,
  lessonProgress,
  assignments,
  assignmentSubmissions,
  evaluations,
  projects,
  projectSubmissions,
  quizAttempts,
  announcements,
  leaderboard,
  onNavigate,
}: StudentDashboardHomeProps) {
  const [chartMetric, setChartMetric] = useState<'pct' | 'lessons'>('pct');

  const firstName = (profile.fullName || 'Student').trim().split(/\s+/)[0] || 'Student';

  const completedLessonIds = useMemo(
    () => new Set(lessonProgress.filter((p) => p.completed).map((p) => p.lessonId)),
    [lessonProgress]
  );

  const completedLessonsCount = lessons.filter((l) => completedLessonIds.has(l.id)).length;
  const lessonPct = lessons.length > 0 ? Math.round((completedLessonsCount / lessons.length) * 100) : 0;

  const submissionByAsgn = useMemo(
    () => new Map(assignmentSubmissions.map((s) => [s.assignmentId, s])),
    [assignmentSubmissions]
  );

  const completedAsgnsCount = assignments.filter((a) => {
    const sub = submissionByAsgn.get(a.id);
    return (
      sub &&
      (sub.status === 'Submitted' || sub.status === 'Under Review' || sub.status === 'Evaluated')
    );
  }).length;

  const completedProjectsCount = projects.filter((p) =>
    projectSubmissions.some(
      (s) =>
        s.projectId === p.id &&
        (s.status === 'Submitted' || s.status === 'Under Review' || s.status === 'Evaluated')
    )
  ).length;

  const avgQuizScore =
    quizAttempts.length > 0
      ? Math.round(quizAttempts.reduce((acc, q) => acc + q.percentage, 0) / quizAttempts.length)
      : 0;

  const overallProgress = Math.min(
    100,
    Math.round(
      lessonPct * 0.4 +
        (assignments.length > 0 ? (completedAsgnsCount / assignments.length) * 100 * 0.3 : 0) +
        (projects.length > 0 ? (completedProjectsCount / projects.length) * 100 * 0.2 : 0) +
        (quizAttempts.length > 0 ? Math.min(100, avgQuizScore) * 0.1 : 0)
    )
  );

  const buildTrackStats = (prefix: string) => {
    const mods = modules.filter((m) => m.id.startsWith(prefix));
    const trackLessons = lessons.filter((l) => l.moduleId.startsWith(prefix));
    const completed = trackLessons.filter((l) => completedLessonIds.has(l.id)).length;
    return {
      modulesCount: mods.length,
      completedCount: completed,
      totalCount: trackLessons.length,
    };
  };

  const tracks = [
    {
      id: 'excel-course',
      title: 'Excel & Live Formula Lab',
      subtitle: '2 Weeks · 8 Modules · Guides & formula runner',
      shortName: 'Excel',
      ctaTrackName: 'Excel Course',
      ...buildTrackStats('excel_mod_'),
      icon: FileSpreadsheet,
      hexColor: '#10b981',
      iconTile: 'bg-emerald-50 text-emerald-600',
      accentText: 'text-emerald-700',
      barClass: 'bg-gradient-to-r from-emerald-500 to-teal-500',
      ctaChip: 'bg-emerald-50 text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white',
      ctaLabel: 'Open Course',
    },
    {
      id: 'sql-course',
      title: 'SQL, Joins & Window Functions',
      subtitle: '2 Weeks · 8 Modules · Live SQL runner & CTEs',
      shortName: 'SQL',
      ctaTrackName: 'SQL Track',
      ...buildTrackStats('sql_mod_'),
      icon: Database,
      hexColor: '#2563eb',
      iconTile: 'bg-blue-50 text-blue-600',
      accentText: 'text-blue-700',
      barClass: 'bg-gradient-to-r from-blue-600 to-indigo-500',
      ctaChip: 'bg-blue-50 text-blue-700 group-hover:bg-blue-600 group-hover:text-white',
      ctaLabel: 'Open Track',
    },
    {
      id: 'statistics-course',
      title: 'Statistics, A/B Testing & OLS',
      subtitle: '2 Weeks · 8 Modules · Hypothesis lab & regression',
      shortName: 'Stats',
      ctaTrackName: 'Statistics Track',
      ...buildTrackStats('stats_mod_'),
      icon: Sigma,
      hexColor: '#8b5cf6',
      iconTile: 'bg-violet-50 text-violet-600',
      accentText: 'text-violet-700',
      barClass: 'bg-gradient-to-r from-violet-500 to-purple-500',
      ctaChip: 'bg-violet-50 text-violet-700 group-hover:bg-violet-600 group-hover:text-white',
      ctaLabel: 'Open Track',
    },
    {
      id: 'powerbi-course',
      title: 'Power BI, Power Query & DAX',
      subtitle: '2 Weeks · 8 Modules · Data modeling & dashboards',
      shortName: 'Power BI',
      ctaTrackName: 'Power BI Course',
      ...buildTrackStats('pbi_mod_'),
      icon: BarChart2,
      hexColor: '#f59e0b',
      iconTile: 'bg-amber-50 text-amber-600',
      accentText: 'text-amber-700',
      barClass: 'bg-gradient-to-r from-amber-500 to-orange-500',
      ctaChip: 'bg-amber-50 text-amber-800 group-hover:bg-amber-500 group-hover:text-white',
      ctaLabel: 'Open Course',
    },
    {
      id: 'tableau-course',
      title: 'Tableau & FIXED LOD Visuals',
      subtitle: '2 Weeks · 8 Modules · Shelf builder & stories',
      shortName: 'Tableau',
      ctaTrackName: 'Tableau Track',
      ...buildTrackStats('tab_mod_'),
      icon: BarChart3,
      hexColor: '#14b8a6',
      iconTile: 'bg-teal-50 text-teal-600',
      accentText: 'text-teal-700',
      barClass: 'bg-gradient-to-r from-teal-500 to-cyan-500',
      ctaChip: 'bg-teal-50 text-teal-700 group-hover:bg-teal-600 group-hover:text-white',
      ctaLabel: 'Open Track',
    },
    {
      id: 'python-course',
      title: 'Python, NumPy, Pandas & EDA',
      subtitle: '2 Weeks · 8 Modules · Interactive Python & charts',
      shortName: 'Python',
      ctaTrackName: 'Python Course',
      ...buildTrackStats('py_mod_'),
      icon: Code2,
      hexColor: '#0ea5e9',
      iconTile: 'bg-sky-50 text-sky-600',
      accentText: 'text-sky-700',
      barClass: 'bg-gradient-to-r from-sky-500 to-blue-500',
      ctaChip: 'bg-sky-50 text-sky-700 group-hover:bg-sky-600 group-hover:text-white',
      ctaLabel: 'Open Course',
    },
  ]
    .filter((track) => track.modulesCount > 0)
    .map((track) => ({
      ...track,
      pct: track.totalCount > 0 ? Math.round((track.completedCount / track.totalCount) * 100) : 0,
    }));

  const nextTrack =
    tracks.find((t) => t.totalCount > 0 && t.completedCount < t.totalCount) ||
    tracks[0] || { id: 'excel-course', ctaTrackName: 'Excel Course' };

  const upcomingAssignments = assignments
    .filter((a) => {
      const sub = submissionByAsgn.get(a.id);
      return (
        !sub ||
        sub.status === 'Not Started' ||
        sub.status === 'In Progress' ||
        sub.status === 'Resubmission Required'
      );
    })
    .slice(0, 4);

  const sortedAnnouncements = [...announcements]
    .sort((a, b) => Number(b.isPinned) - Number(a.isPinned))
    .slice(0, 3);

  const recentEvaluations = evaluations.slice(0, 3);

  const trackChartData = tracks.map((t) => ({
    name: t.shortName,
    fullName: t.ctaTrackName,
    pct: t.pct,
    completed: t.completedCount,
    total: t.totalCount,
    color: t.hexColor,
  }));

  // SVG Radial ring math
  const ringRadius = 32;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - overallProgress / 100);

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
              Continue through all 6 specialized Data Analyst tracks with hands-on SQL, Excel,
              statistics, BI dashboards, and Python labs.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate(nextTrack.id)}
                className="cursor-pointer inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-blue-700 bg-white hover:bg-blue-50 rounded-xl shadow-md transition-colors whitespace-nowrap"
              >
                <span>Continue {nextTrack.ctaTrackName}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('progress')}
                className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-white/15 hover:bg-white/25 border border-white/25 rounded-xl transition-colors whitespace-nowrap"
              >
                My Progress
              </button>
              {(overallProgress >= 80 || profile.internshipStatus === 'Completed') && (
                <button
                  type="button"
                  onClick={() => onNavigate('certificate')}
                  className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-amber-100 bg-amber-400/20 hover:bg-amber-400/30 border border-amber-300/40 rounded-xl transition-colors whitespace-nowrap"
                >
                  <Award className="w-4 h-4" />
                  Certificate
                </button>
              )}
            </div>

            {/* 3 Translucent Glass Stat Tiles */}
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-xl">
              <div className="rounded-xl bg-white/12 border border-white/20 backdrop-blur-sm px-4 py-3">
                <div className="text-[11px] font-medium text-blue-100/85">Account Status</div>
                <div className="text-base font-bold text-white mt-0.5">
                  {profile.internshipStatus || 'Active'}
                </div>
              </div>
              <div className="rounded-xl bg-white/12 border border-white/20 backdrop-blur-sm px-4 py-3">
                <div className="text-[11px] font-medium text-blue-100/85">Overall Progress</div>
                <div className="text-base font-bold text-white mt-0.5 tabular-nums">
                  {overallProgress}%
                </div>
              </div>
              <div className="rounded-xl bg-white/12 border border-white/20 backdrop-blur-sm px-4 py-3">
                <div className="text-[11px] font-medium text-blue-100/85">Student Workspace</div>
                <div className="text-base font-bold text-white mt-0.5 tabular-nums">
                  {tracks.length} Tracks Ready
                </div>
              </div>
            </div>
          </div>

          {/* Right Stacked Frosted Glass Cards with Live Readiness Ring */}
          <div className="hidden lg:flex items-center justify-center relative w-64 h-44 shrink-0 mr-2">
            <div
              aria-hidden="true"
              className="absolute w-48 h-32 rounded-2xl bg-white/10 border border-white/15 translate-x-7 -translate-y-5 rotate-6"
            />
            <div
              aria-hidden="true"
              className="absolute w-48 h-32 rounded-2xl bg-white/15 border border-white/20 translate-x-3 -translate-y-2 rotate-3"
            />
            <div className="relative w-48 h-32 rounded-2xl bg-white/20 border border-white/30 backdrop-blur-md shadow-xl flex items-center gap-3.5 px-4">
              <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
                <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
                  <circle
                    cx="40"
                    cy="40"
                    r={ringRadius}
                    fill="none"
                    stroke="rgba(255,255,255,0.22)"
                    strokeWidth="6"
                  />
                  <circle
                    cx="40"
                    cy="40"
                    r={ringRadius}
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    className="transition-all duration-500"
                  />
                </svg>
                <span className="absolute font-mono text-sm font-bold text-white tabular-nums">
                  {overallProgress}%
                </span>
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-medium text-blue-100">Readiness</div>
                <div className="text-xs font-bold text-white leading-snug mt-0.5">
                  {overallProgress >= 80
                    ? 'Certificate Ready'
                    : overallProgress >= 40
                    ? 'Strong Momentum'
                    : 'Track Active'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3 Signature Top-Accent White Metric Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <button
          type="button"
          onClick={() => onNavigate(nextTrack.id)}
          className="cursor-pointer text-left bg-white border border-slate-200/80 hover:border-emerald-300 rounded-2xl p-6 relative overflow-hidden shadow-[0_2px_12px_rgba(15,23,42,0.04)] transition-all"
        >
          <div className="h-[3px] bg-emerald-500 absolute top-0 inset-x-0" />
          <CheckCircle2
            aria-hidden="true"
            className="w-24 h-24 text-slate-100 absolute -right-3 -bottom-3 pointer-events-none"
          />
          <div className="relative z-10 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500">Lesson Completion</span>
            <span className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </span>
          </div>
          <div className="relative z-10 font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-3 tabular-nums">
            {lessonPct}%
          </div>
          <div className="relative z-10 text-xs text-slate-500 mt-1 tabular-nums">
            {completedLessonsCount} of {lessons.length} lessons completed
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('assignments')}
          className="cursor-pointer text-left bg-white border border-slate-200/80 hover:border-blue-300 rounded-2xl p-6 relative overflow-hidden shadow-[0_2px_12px_rgba(15,23,42,0.04)] transition-all"
        >
          <div className="h-[3px] bg-blue-600 absolute top-0 inset-x-0" />
          <ShieldCheck
            aria-hidden="true"
            className="w-24 h-24 text-slate-100 absolute -right-3 -bottom-3 pointer-events-none"
          />
          <div className="relative z-10 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500">Assignments &amp; Projects</span>
            <span className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </span>
          </div>
          <div className="relative z-10 font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-3 tabular-nums">
            {completedAsgnsCount}/{assignments.length} Tasks
          </div>
          <div className="relative z-10 text-xs text-slate-500 mt-1 tabular-nums">
            {completedProjectsCount}/{projects.length} capstone projects submitted
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('assessments')}
          className="cursor-pointer text-left bg-white border border-slate-200/80 hover:border-violet-300 rounded-2xl p-6 relative overflow-hidden shadow-[0_2px_12px_rgba(15,23,42,0.04)] transition-all"
        >
          <div className="h-[3px] bg-violet-600 absolute top-0 inset-x-0" />
          <LayoutGrid
            aria-hidden="true"
            className="w-24 h-24 text-slate-100 absolute -right-3 -bottom-3 pointer-events-none"
          />
          <div className="relative z-10 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500">Quiz Performance</span>
            <span className="w-9 h-9 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
              <LayoutGrid className="w-4 h-4" />
            </span>
          </div>
          <div className="relative z-10 font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-3 tabular-nums">
            {quizAttempts.length > 0 ? `${avgQuizScore}%` : 'Ready'}
          </div>
          <div className="relative z-10 text-xs text-slate-500 mt-1 tabular-nums">
            {quizAttempts.length > 0
              ? `${quizAttempts.length} checkpoint quiz${quizAttempts.length === 1 ? '' : 'zes'} logged`
              : 'Take your first checkpoint quiz'}
          </div>
        </button>
      </section>

      {/* Main 12-Col Learning Workspace & Account Panel */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 Columns: Learning Modules + Skill Track Mastery Chart */}
        <div className="lg:col-span-7 space-y-6">
          {/* Learning Track Modules Card */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
            <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  Student Learning Modules
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Your 6-track Data Analyst curriculum and interactive lab workspace
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-blue-50 border border-blue-100 text-[10px] font-bold tracking-wider uppercase text-blue-600">
                Student Portal
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {tracks.map((track) => {
                const Icon = track.icon;
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => onNavigate(track.id)}
                    className="cursor-pointer text-left border border-slate-200/80 bg-slate-50/50 hover:bg-blue-50/40 hover:border-blue-300 rounded-xl p-4.5 transition-all group flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <span
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${track.iconTile}`}
                        >
                          <Icon className="w-5 h-5" />
                        </span>
                        <span
                          className={`text-sm font-mono font-bold tabular-nums ${track.accentText}`}
                        >
                          {track.pct}%
                        </span>
                      </div>

                      <div className="text-sm font-bold text-slate-900 leading-snug">
                        {track.title}
                      </div>
                      <div className="text-xs text-slate-500 mt-1">{track.subtitle}</div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-200/70">
                      <div className="w-full h-1.5 bg-slate-200/70 rounded-full overflow-hidden mb-3">
                        <div
                          className={`h-full rounded-full transition-all ${track.barClass}`}
                          style={{ width: `${track.pct}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-slate-600 font-mono tabular-nums">
                          {track.completedCount}/{track.totalCount} lessons
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${track.ctaChip}`}
                        >
                          {track.ctaLabel}
                          <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Skill Track Mastery Chart */}
          {trackChartData.length > 0 && (
            <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
              <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900">
                    Skill Track Mastery
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    {completedLessonsCount} of {lessons.length} total lessons completed across{' '}
                    {tracks.length} tracks
                  </p>
                </div>

                <div className="inline-flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200/80">
                  <button
                    type="button"
                    onClick={() => setChartMetric('pct')}
                    className={`cursor-pointer px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      chartMetric === 'pct'
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Mastery %
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartMetric('lessons')}
                    className={`cursor-pointer px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      chartMetric === 'lessons'
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Lessons Done
                  </button>
                </div>
              </div>

              <div className="p-6">
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={trackChartData} barSize={32}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 12, fill: '#475569' }}
                        axisLine={{ stroke: '#e2e8f0' }}
                        tickLine={false}
                      />
                      <YAxis
                        domain={chartMetric === 'pct' ? [0, 100] : [0, 'auto']}
                        unit={chartMetric === 'pct' ? '%' : ''}
                        allowDecimals={false}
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
                          item: {
                            payload?: {
                              fullName?: string;
                              completed?: number;
                              total?: number;
                              pct?: number;
                            };
                          }
                        ) => {
                          const p = item?.payload;
                          if (chartMetric === 'pct') {
                            return [
                              `${value}% (${p?.completed ?? 0}/${p?.total ?? 0} lessons)`,
                              p?.fullName || 'Track',
                            ];
                          }
                          return [
                            `${value} of ${p?.total ?? 0} lessons (${p?.pct ?? 0}%)`,
                            p?.fullName || 'Track',
                          ];
                        }}
                      />
                      <Bar
                        dataKey={chartMetric === 'pct' ? 'pct' : 'completed'}
                        radius={[6, 6, 0, 0]}
                      >
                        {trackChartData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right 5 Columns: Account Card, Leaderboard, Assignments, Announcements */}
        <div className="lg:col-span-5 space-y-6">
          {/* Dark Royal-Blue My Account Information Card */}
          <div
            className="rounded-2xl p-6 text-white relative overflow-hidden shadow-[0_12px_30px_rgba(14,45,125,0.22)]"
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
                Your registered student account details
              </p>

              <div className="mt-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-3 py-1.5 border-b border-white/15">
                  <span className="text-blue-200/80">Full Name</span>
                  <span className="font-semibold text-white truncate">{profile.fullName}</span>
                </div>
                <div className="flex items-center justify-between gap-3 py-1.5 border-b border-white/15">
                  <span className="text-blue-200/80">College</span>
                  <span className="font-semibold text-white truncate">
                    {profile.collegeName || '—'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 py-1.5 border-b border-white/15">
                  <span className="text-blue-200/80">Degree</span>
                  <span className="font-semibold text-white truncate">
                    {profile.degree || '—'} ({profile.graduationYear})
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 py-1.5">
                  <span className="text-blue-200/80">Internship Status</span>
                  <span className="font-semibold text-sky-200">{profile.internshipStatus}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('profile')}
                className="cursor-pointer mt-5 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-blue-700 bg-white hover:bg-blue-50 rounded-xl shadow-sm transition-colors"
              >
                <User className="w-3.5 h-3.5" />
                <span>Manage Profile</span>
              </button>
            </div>
          </div>

          {/* Up Next: Assignments */}
          <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <FileSpreadsheet className="w-4 h-4" />
                </span>
                <h3 className="font-display text-base font-bold text-slate-900 truncate">
                  Up Next: Assignments
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('assignments')}
                className="cursor-pointer text-xs font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0"
              >
                Open All
              </button>
            </div>
            <div className="px-6 py-4">
              {upcomingAssignments.length === 0 ? (
                <div className="py-5 text-center">
                  <CheckCircle2 className="w-7 h-7 text-emerald-500 mx-auto mb-2" />
                  <p className="text-sm font-medium text-slate-800">
                    All current assignments submitted
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Check My Progress or Quizzes for your next milestone.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {upcomingAssignments.map((a) => {
                    const sub = submissionByAsgn.get(a.id);
                    return (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => onNavigate('assignments')}
                        className="cursor-pointer w-full text-left py-3 first:pt-1 last:pb-1 flex items-start justify-between gap-3 hover:bg-blue-50/40 rounded-lg px-2 -mx-2 transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-slate-900 truncate">
                            {a.title}
                          </div>
                          <div className="flex items-center gap-2 text-xs text-slate-500 mt-1 tabular-nums">
                            <span>Module {a.weekNumber}</span>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="w-3 h-3 text-blue-600" /> Due {a.dueDate}
                            </span>
                          </div>
                        </div>
                        <StatusTag status={sub?.status || 'Not Started'} />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Top Students Leaderboard */}
          <TopStudentsLeaderboard
            entries={leaderboard}
            currentStudentUid={profile.uid}
            currentStudentName={profile.fullName}
            currentCompletedLessons={completedLessonsCount}
            totalLessonsCount={lessons.length}
            onNavigate={onNavigate}
          />

          {/* Announcements */}
          <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                  <Megaphone className="w-4 h-4" />
                </span>
                <h3 className="font-display text-base font-bold text-slate-900 truncate">
                  Announcements
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('announcements')}
                className="cursor-pointer text-xs font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0"
              >
                View All
              </button>
            </div>
            <div className="px-6 py-4">
              {sortedAnnouncements.length === 0 ? (
                <p className="text-sm text-slate-500 py-2">No announcements posted yet.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {sortedAnnouncements.map((ann) => (
                    <div key={ann.id} className="py-3 first:pt-1 last:pb-1">
                      <div className="text-xs font-semibold text-blue-600 mb-0.5">
                        {ann.category}
                        {ann.isPinned ? ' · Pinned' : ''}
                      </div>
                      <div className="text-sm font-semibold text-slate-900">{ann.title}</div>
                      <p className="text-xs text-slate-600 line-clamp-2 mt-0.5">{ann.body}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Mentor Feedback (only shown when evaluations exist) */}
          {recentEvaluations.length > 0 && (
            <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                    <Award className="w-4 h-4" />
                  </span>
                  <h3 className="font-display text-base font-bold text-slate-900 truncate">
                    Recent Mentor Feedback
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('progress')}
                  className="cursor-pointer text-xs font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0"
                >
                  Details
                </button>
              </div>
              <div className="px-6 py-4 divide-y divide-slate-100">
                {recentEvaluations.map((ev) => (
                  <div key={ev.id} className="py-3 first:pt-1 last:pb-1">
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <span className="text-xs font-medium text-slate-500 capitalize">
                        {ev.targetType} Evaluation
                      </span>
                      <span className="text-sm font-bold font-mono tabular-nums text-emerald-700">
                        {ev.marks} / {ev.maxMarks}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 line-clamp-2">
                      {ev.feedback || 'Evaluated by mentor.'}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
