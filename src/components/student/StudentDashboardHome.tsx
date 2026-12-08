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
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  Database,
  FileSpreadsheet,
  FolderKanban,
  Megaphone,
  Sigma,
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
  const pendingAsgnsCount = Math.max(0, assignments.length - completedAsgnsCount);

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
      cardStyle:
        'bg-gradient-to-b from-emerald-50/70 via-white to-white border-slate-200/90 border-t-2 border-t-emerald-500 hover:border-emerald-400',
      iconTile: 'bg-emerald-600 text-white',
      accentText: 'text-emerald-700',
      barClass: 'bg-gradient-to-r from-emerald-500 to-teal-500',
      ctaChip: 'bg-emerald-50 text-emerald-800 group-hover:bg-emerald-600 group-hover:text-white',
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
      hexColor: '#4f46e5',
      cardStyle:
        'bg-gradient-to-b from-indigo-50/70 via-white to-white border-slate-200/90 border-t-2 border-t-indigo-500 hover:border-indigo-400',
      iconTile: 'bg-indigo-600 text-white',
      accentText: 'text-indigo-700',
      barClass: 'bg-gradient-to-r from-indigo-500 to-blue-500',
      ctaChip: 'bg-indigo-50 text-indigo-800 group-hover:bg-indigo-600 group-hover:text-white',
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
      cardStyle:
        'bg-gradient-to-b from-violet-50/70 via-white to-white border-slate-200/90 border-t-2 border-t-violet-500 hover:border-violet-400',
      iconTile: 'bg-violet-600 text-white',
      accentText: 'text-violet-700',
      barClass: 'bg-gradient-to-r from-violet-500 to-purple-500',
      ctaChip: 'bg-violet-50 text-violet-800 group-hover:bg-violet-600 group-hover:text-white',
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
      cardStyle:
        'bg-gradient-to-b from-amber-50/75 via-white to-white border-slate-200/90 border-t-2 border-t-amber-500 hover:border-amber-400',
      iconTile: 'bg-amber-500 text-white',
      accentText: 'text-amber-700',
      barClass: 'bg-gradient-to-r from-amber-500 to-orange-500',
      ctaChip: 'bg-amber-50 text-amber-900 group-hover:bg-amber-500 group-hover:text-white',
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
      cardStyle:
        'bg-gradient-to-b from-teal-50/70 via-white to-white border-slate-200/90 border-t-2 border-t-teal-500 hover:border-teal-400',
      iconTile: 'bg-teal-600 text-white',
      accentText: 'text-teal-700',
      barClass: 'bg-gradient-to-r from-teal-500 to-cyan-500',
      ctaChip: 'bg-teal-50 text-teal-800 group-hover:bg-teal-600 group-hover:text-white',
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
      cardStyle:
        'bg-gradient-to-b from-sky-50/75 via-white to-white border-slate-200/90 border-t-2 border-t-sky-500 hover:border-sky-400',
      iconTile: 'bg-sky-600 text-white',
      accentText: 'text-sky-700',
      barClass: 'bg-gradient-to-r from-sky-500 to-blue-500',
      ctaChip: 'bg-sky-50 text-sky-800 group-hover:bg-sky-600 group-hover:text-white',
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
  const ringRadius = 38;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - overallProgress / 100);

  return (
    <div className="space-y-6">
      {/* Oceanic Indigo & Emerald Hero Deck */}
      <section className="rounded-2xl bg-gradient-to-br from-[#0f172a] via-[#1e1b4b] to-[#0d3b4c] text-white border border-indigo-900/60 p-6 sm:p-7">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-2xl">
            <div className="text-xs font-medium text-cyan-200/90">
              {profile.collegeName} · {profile.internshipStatus}
            </div>
            <h2 className="font-display text-2xl sm:text-[28px] font-bold text-white tracking-tight mt-1.5 text-balance">
              Welcome back, {profile.fullName}
            </h2>
            <p className="text-sm text-indigo-100/85 mt-2 leading-relaxed max-w-xl">
              Continue through all 6 specialized Data Analyst tracks with hands-on SQL, Excel,
              statistics, BI dashboards, and Python labs.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate(nextTrack.id)}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-950 bg-gradient-to-r from-emerald-400 to-teal-300 hover:from-emerald-300 hover:to-teal-200 rounded-xl transition-all whitespace-nowrap shrink-0"
              >
                Continue {nextTrack.ctaTrackName}
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('progress')}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-white/10 hover:bg-white/15 border border-white/20 rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                My Progress
              </button>
              {(overallProgress >= 80 || profile.internshipStatus === 'Completed') && (
                <button
                  type="button"
                  onClick={() => onNavigate('certificate')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-amber-200 bg-amber-400/15 hover:bg-amber-400/25 border border-amber-300/35 rounded-xl transition-colors whitespace-nowrap shrink-0"
                >
                  <Award className="w-4 h-4" />
                  Certificate
                </button>
              )}
            </div>
          </div>

          {/* Readiness Gauge Card */}
          <div className="bg-white/10 backdrop-blur-xs border border-white/15 rounded-xl p-5 lg:w-[348px] shrink-0">
            <div className="flex items-center gap-4">
              <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
                <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96" aria-hidden="true">
                  <defs>
                    <linearGradient id="studentReadinessGrad" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#34d399" />
                      <stop offset="100%" stopColor="#38bdf8" />
                    </linearGradient>
                  </defs>
                  <circle
                    cx="48"
                    cy="48"
                    r={ringRadius}
                    fill="none"
                    stroke="rgba(255,255,255,0.14)"
                    strokeWidth="8"
                  />
                  <circle
                    cx="48"
                    cy="48"
                    r={ringRadius}
                    fill="none"
                    stroke="url(#studentReadinessGrad)"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    className="transition-all duration-500"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-mono text-lg font-bold text-white tabular-nums">
                    {overallProgress}%
                  </span>
                </div>
              </div>

              <div className="min-w-0 flex-1">
                <div className="text-xs font-medium text-cyan-200">Internship Completion</div>
                <div className="text-sm font-semibold text-white mt-0.5">
                  {overallProgress >= 80
                    ? 'Certificate Eligible'
                    : overallProgress >= 40
                    ? 'Strong Momentum'
                    : 'Getting Started'}
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 pt-3 border-t border-white/15">
                  <div>
                    <div className="font-mono text-sm font-bold text-white tabular-nums">
                      {completedLessonsCount}/{lessons.length}
                    </div>
                    <div className="text-[11px] text-indigo-200/80">Lessons</div>
                  </div>
                  <div>
                    <div className="font-mono text-sm font-bold text-white tabular-nums">
                      {completedAsgnsCount}/{assignments.length}
                    </div>
                    <div className="text-[11px] text-indigo-200/80">Tasks</div>
                  </div>
                  <div>
                    <div className="font-mono text-sm font-bold text-emerald-300 tabular-nums">
                      {quizAttempts.length > 0 ? `${avgQuizScore}%` : '—'}
                    </div>
                    <div className="text-[11px] text-indigo-200/80">Quiz</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Step Internship KPI & Pathway Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate(nextTrack.id)}
          className="text-left bg-gradient-to-b from-sky-50/75 via-white to-white border border-slate-200/90 border-t-2 border-t-sky-500 hover:border-sky-400 rounded-xl p-5 transition-colors group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-sky-700">01 · Learn</span>
            <span className="w-8 h-8 rounded-lg bg-sky-600 text-white flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-sm font-semibold text-slate-900 group-hover:text-sky-800">
              Interactive Tracks
            </span>
            <span className="font-mono text-lg font-bold text-sky-700 tabular-nums">
              {lessonPct}%
            </span>
          </div>
          <div className="mt-2.5 w-full h-1.5 bg-sky-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-sky-500 to-cyan-500 rounded-full"
              style={{ width: `${lessonPct}%` }}
            />
          </div>
          <div className="text-xs text-slate-600 mt-2 tabular-nums">
            {completedLessonsCount} of {lessons.length} lessons completed
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('assignments')}
          className="text-left bg-gradient-to-b from-indigo-50/75 via-white to-white border border-slate-200/90 border-t-2 border-t-indigo-500 hover:border-indigo-400 rounded-xl p-5 transition-colors group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-indigo-700">02 · Practice</span>
            <span className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
              <FileSpreadsheet className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-sm font-semibold text-slate-900 group-hover:text-indigo-800">
              Assignments
            </span>
            <span className="font-mono text-lg font-bold text-indigo-700 tabular-nums">
              {completedAsgnsCount}/{assignments.length}
            </span>
          </div>
          <div className="mt-2.5 w-full h-1.5 bg-indigo-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 rounded-full"
              style={{
                width: `${
                  assignments.length > 0
                    ? Math.round((completedAsgnsCount / assignments.length) * 100)
                    : 0
                }%`,
              }}
            />
          </div>
          <div className="text-xs text-slate-600 mt-2 tabular-nums">
            {pendingAsgnsCount === 0
              ? 'All assignments submitted'
              : `${pendingAsgnsCount} pending submission`}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('projects')}
          className="text-left bg-gradient-to-b from-emerald-50/75 via-white to-white border border-slate-200/90 border-t-2 border-t-emerald-500 hover:border-emerald-400 rounded-xl p-5 transition-colors group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-emerald-700">03 · Build</span>
            <span className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
              <FolderKanban className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-sm font-semibold text-slate-900 group-hover:text-emerald-800">
              Capstone Projects
            </span>
            <span className="font-mono text-lg font-bold text-emerald-700 tabular-nums">
              {completedProjectsCount}/{projects.length}
            </span>
          </div>
          <div className="mt-2.5 w-full h-1.5 bg-emerald-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full"
              style={{
                width: `${
                  projects.length > 0
                    ? Math.round((completedProjectsCount / projects.length) * 100)
                    : 0
                }%`,
              }}
            />
          </div>
          <div className="text-xs text-slate-600 mt-2 tabular-nums">
            {projects.length - completedProjectsCount} remaining to complete
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('assessments')}
          className="text-left bg-gradient-to-b from-amber-50/75 via-white to-white border border-slate-200/90 border-t-2 border-t-amber-500 hover:border-amber-400 rounded-xl p-5 transition-colors group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-amber-700">04 · Verify</span>
            <span className="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center">
              {overallProgress >= 80 ? (
                <Award className="w-4 h-4" />
              ) : (
                <ClipboardCheck className="w-4 h-4" />
              )}
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-sm font-semibold text-slate-900 group-hover:text-amber-800">
              Quizzes &amp; Eval
            </span>
            <span className="font-mono text-lg font-bold text-amber-700 tabular-nums">
              {quizAttempts.length > 0 ? `${avgQuizScore}%` : '—'}
            </span>
          </div>
          <div className="mt-2.5 w-full h-1.5 bg-amber-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-500 to-orange-500 rounded-full"
              style={{ width: `${quizAttempts.length > 0 ? avgQuizScore : 0}%` }}
            />
          </div>
          <div className="text-xs text-slate-600 mt-2 tabular-nums">
            {quizAttempts.length > 0
              ? `${quizAttempts.length} checkpoint quiz${quizAttempts.length === 1 ? '' : 'zes'} logged`
              : 'Take your first checkpoint quiz'}
          </div>
        </button>
      </section>

      {/* Main 12-Col Analytics & Track Workspace */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 Columns: Skill Mastery Chart + 6 Track Cards */}
        <div className="lg:col-span-7 space-y-6">
          {/* Skill Track Mastery Chart */}
          {trackChartData.length > 0 && (
            <div className="bg-white border border-slate-200/90 rounded-xl overflow-hidden">
              <div className="px-6 py-4 bg-gradient-to-r from-indigo-50/75 via-sky-50/45 to-white border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900">
                    Skill Track Mastery
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                    {completedLessonsCount} of {lessons.length} total lessons completed across{' '}
                    {tracks.length} tracks
                  </p>
                </div>

                <div className="inline-flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200/80">
                  <button
                    type="button"
                    onClick={() => setChartMetric('pct')}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      chartMetric === 'pct'
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Mastery %
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartMetric('lessons')}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      chartMetric === 'lessons'
                        ? 'bg-indigo-600 text-white'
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

          {/* Learning Tracks Grid */}
          <div className="space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900">Learning Tracks</h3>
              <span className="text-xs font-medium text-indigo-700 tabular-nums">
                {tracks.length} specialized tracks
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
                    className={`text-left border rounded-xl p-5 transition-all group flex flex-col justify-between ${track.cardStyle}`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3 mb-3.5">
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
                      <div className="text-xs text-slate-600 mt-1">{track.subtitle}</div>
                    </div>

                    <div className="mt-4 pt-3.5 border-t border-slate-200/70">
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
        </div>

        {/* Right 5 Columns: Action Queue, Cohort Standings, Updates */}
        <div className="lg:col-span-5 space-y-6">
          {/* Up Next: Assignments */}
          <div className="bg-white border border-slate-200/90 rounded-xl overflow-hidden">
            <div className="px-6 py-4 bg-gradient-to-r from-sky-50/80 via-blue-50/45 to-white border-b border-slate-100 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-sky-600 text-white flex items-center justify-center shrink-0">
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                </span>
                <h3 className="text-base font-semibold text-slate-900 truncate">
                  Up Next: Assignments
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('assignments')}
                className="text-xs font-semibold text-sky-700 hover:text-sky-800 whitespace-nowrap shrink-0"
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
                        className="w-full text-left py-3 first:pt-1 last:pb-1 flex items-start justify-between gap-3 hover:bg-sky-50/40 rounded-lg px-2 -mx-2 transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-slate-900 truncate">
                            {a.title}
                          </div>
                          <div className="flex items-center gap-2 text-xs text-slate-500 mt-1 tabular-nums">
                            <span>Module {a.weekNumber}</span>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="w-3 h-3 text-sky-600" /> Due {a.dueDate}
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
          <div className="bg-white border border-slate-200/90 rounded-xl overflow-hidden">
            <div className="px-6 py-4 bg-gradient-to-r from-indigo-50/80 via-violet-50/45 to-white border-b border-slate-100 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
                  <Megaphone className="w-3.5 h-3.5" />
                </span>
                <h3 className="text-base font-semibold text-slate-900 truncate">Announcements</h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('announcements')}
                className="text-xs font-semibold text-indigo-700 hover:text-indigo-800 whitespace-nowrap shrink-0"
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
                      <div className="text-xs font-semibold text-indigo-700 mb-0.5">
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
            <div className="bg-white border border-slate-200/90 rounded-xl overflow-hidden">
              <div className="px-6 py-4 bg-gradient-to-r from-emerald-50/80 via-teal-50/45 to-white border-b border-slate-100 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
                    <Award className="w-3.5 h-3.5" />
                  </span>
                  <h3 className="text-base font-semibold text-slate-900 truncate">
                    Recent Mentor Feedback
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('progress')}
                  className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap shrink-0"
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
