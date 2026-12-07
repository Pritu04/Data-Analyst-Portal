import React from 'react';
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
  const completedLessonIds = new Set(
    lessonProgress.filter((p) => p.completed).map((p) => p.lessonId)
  );

  const completedLessonsCount = lessons.filter((l) => completedLessonIds.has(l.id)).length;
  const lessonPct = lessons.length > 0 ? Math.round((completedLessonsCount / lessons.length) * 100) : 0;

  const submissionByAsgn = new Map(assignmentSubmissions.map((s) => [s.assignmentId, s]));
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

  const overallProgress = Math.round(
    lessonPct * 0.4 +
      (assignments.length > 0 ? (completedAsgnsCount / assignments.length) * 100 * 0.3 : 0) +
      (projects.length > 0 ? (completedProjectsCount / projects.length) * 100 * 0.2 : 0) +
      (quizAttempts.length > 0 ? Math.min(100, avgQuizScore) * 0.1 : 0)
  );

  const excelModules = modules.filter((m) => m.id.startsWith('excel_mod_'));
  const excelLessons = lessons.filter((l) => l.moduleId.startsWith('excel_mod_'));
  const completedExcelLessons = excelLessons.filter((l) => completedLessonIds.has(l.id)).length;

  const sqlModules = modules.filter((m) => m.id.startsWith('sql_mod_'));
  const sqlLessons = lessons.filter((l) => l.moduleId.startsWith('sql_mod_'));
  const completedSqlLessons = sqlLessons.filter((l) => completedLessonIds.has(l.id)).length;

  const pbiModules = modules.filter((m) => m.id.startsWith('pbi_mod_'));
  const pbiLessons = lessons.filter((l) => l.moduleId.startsWith('pbi_mod_'));
  const completedPbiLessons = pbiLessons.filter((l) => completedLessonIds.has(l.id)).length;

  const pyModules = modules.filter((m) => m.id.startsWith('py_mod_'));
  const pyLessons = lessons.filter((l) => l.moduleId.startsWith('py_mod_'));
  const completedPyLessons = pyLessons.filter((l) => completedLessonIds.has(l.id)).length;

  const statsModules = modules.filter((m) => m.id.startsWith('stats_mod_'));
  const statsLessons = lessons.filter((l) => l.moduleId.startsWith('stats_mod_'));
  const completedStatsLessons = statsLessons.filter((l) => completedLessonIds.has(l.id)).length;

  const tabModules = modules.filter((m) => m.id.startsWith('tab_mod_'));
  const tabLessons = lessons.filter((l) => l.moduleId.startsWith('tab_mod_'));
  const completedTabLessons = tabLessons.filter((l) => completedLessonIds.has(l.id)).length;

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

  const tracks = [
    {
      id: 'excel-course',
      title: 'Excel & Live Formula Lab',
      subtitle: '2 Weeks · 8 Modules · Written guides & formula runner',
      shortName: 'Excel Course',
      modulesCount: excelModules.length,
      completedCount: completedExcelLessons,
      totalCount: excelLessons.length,
      icon: FileSpreadsheet,
      cardClass:
        'bg-gradient-to-br from-emerald-50/75 via-white to-white border-emerald-200/80 hover:border-emerald-400',
      iconClass: 'bg-emerald-600 text-white',
      accentText: 'text-emerald-700',
      barClass: 'bg-emerald-500',
      ctaClass: 'text-emerald-800 bg-emerald-100/70 group-hover:bg-emerald-600 group-hover:text-white',
      ctaLabel: 'Open Course',
    },
    {
      id: 'sql-course',
      title: 'SQL, Joins & Window Functions',
      subtitle: '2 Weeks · 8 Modules · Live SQL runner & CTEs',
      shortName: 'SQL Track',
      modulesCount: sqlModules.length,
      completedCount: completedSqlLessons,
      totalCount: sqlLessons.length,
      icon: Database,
      cardClass:
        'bg-gradient-to-br from-indigo-50/75 via-white to-white border-indigo-200/80 hover:border-indigo-400',
      iconClass: 'bg-indigo-600 text-white',
      accentText: 'text-indigo-700',
      barClass: 'bg-indigo-500',
      ctaClass: 'text-indigo-800 bg-indigo-100/70 group-hover:bg-indigo-600 group-hover:text-white',
      ctaLabel: 'Open Track',
    },
    {
      id: 'statistics-course',
      title: 'Statistics, A/B Testing & OLS',
      subtitle: '2 Weeks · 8 Modules · Hypothesis lab & regression',
      shortName: 'Statistics Track',
      modulesCount: statsModules.length,
      completedCount: completedStatsLessons,
      totalCount: statsLessons.length,
      icon: Sigma,
      cardClass:
        'bg-gradient-to-br from-violet-50/75 via-white to-white border-violet-200/80 hover:border-violet-400',
      iconClass: 'bg-violet-600 text-white',
      accentText: 'text-violet-700',
      barClass: 'bg-violet-500',
      ctaClass: 'text-violet-800 bg-violet-100/70 group-hover:bg-violet-600 group-hover:text-white',
      ctaLabel: 'Open Track',
    },
    {
      id: 'powerbi-course',
      title: 'Power BI, Power Query & DAX',
      subtitle: '2 Weeks · 8 Modules · Data modeling & dashboards',
      shortName: 'Power BI Course',
      modulesCount: pbiModules.length,
      completedCount: completedPbiLessons,
      totalCount: pbiLessons.length,
      icon: BarChart2,
      cardClass:
        'bg-gradient-to-br from-amber-50/80 via-white to-white border-amber-200/80 hover:border-amber-400',
      iconClass: 'bg-amber-500 text-white',
      accentText: 'text-amber-700',
      barClass: 'bg-amber-500',
      ctaClass: 'text-amber-900 bg-amber-100/80 group-hover:bg-amber-500 group-hover:text-white',
      ctaLabel: 'Open Course',
    },
    {
      id: 'tableau-course',
      title: 'Tableau & FIXED LOD Visuals',
      subtitle: '2 Weeks · 8 Modules · Shelf builder & stories',
      shortName: 'Tableau Track',
      modulesCount: tabModules.length,
      completedCount: completedTabLessons,
      totalCount: tabLessons.length,
      icon: BarChart3,
      cardClass:
        'bg-gradient-to-br from-teal-50/75 via-white to-white border-teal-200/80 hover:border-teal-400',
      iconClass: 'bg-teal-600 text-white',
      accentText: 'text-teal-700',
      barClass: 'bg-teal-500',
      ctaClass: 'text-teal-800 bg-teal-100/70 group-hover:bg-teal-600 group-hover:text-white',
      ctaLabel: 'Open Track',
    },
    {
      id: 'python-course',
      title: 'Python, NumPy, Pandas & EDA',
      subtitle: '2 Weeks · 8 Modules · Code lab & charts',
      shortName: 'Python Course',
      modulesCount: pyModules.length,
      completedCount: completedPyLessons,
      totalCount: pyLessons.length,
      icon: Code2,
      cardClass:
        'bg-gradient-to-br from-sky-50/80 via-white to-white border-sky-200/80 hover:border-sky-400',
      iconClass: 'bg-sky-600 text-white',
      accentText: 'text-sky-700',
      barClass: 'bg-sky-500',
      ctaClass: 'text-sky-800 bg-sky-100/70 group-hover:bg-sky-600 group-hover:text-white',
      ctaLabel: 'Open Course',
    },
  ].filter((track) => track.modulesCount > 0);

  const nextTrack =
    tracks.find((t) => t.totalCount > 0 && t.completedCount < t.totalCount) ||
    tracks[0] || { id: 'excel-course', shortName: 'Excel Course' };

  return (
    <div className="space-y-7">
      {/* Focused Hero Focal Anchor */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-[#0f2942] text-white p-6 sm:p-8 border border-slate-800">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-20 w-80 h-80 rounded-full bg-cyan-500/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-1/3 w-72 h-72 rounded-full bg-indigo-500/20 blur-3xl"
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-7">
          <div className="max-w-2xl">
            <div className="text-xs font-medium text-sky-200/90 mb-2">
              {profile.collegeName} · {profile.internshipStatus}
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight text-balance">
              Welcome back, {profile.fullName}
            </h2>
            <p className="text-sm text-slate-300 mt-2.5 leading-relaxed max-w-xl">
              Master all 6 Data Analyst tracks at your own pace with written tutorials, live Excel
              and SQL labs, statistical hypothesis testing, BI dashboards, and Python EDA.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate(nextTrack.id)}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                Continue {nextTrack.shortName}
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('progress')}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-white/10 hover:bg-white/15 border border-white/15 rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                My Progress
              </button>
            </div>
          </div>

          <div className="bg-white/[0.07] border border-white/15 rounded-xl p-5 lg:w-80 shrink-0">
            <div className="flex items-center justify-between text-xs text-slate-200 mb-2">
              <span className="font-medium">Overall Internship Completion</span>
              <span className="font-mono text-base font-bold text-emerald-300 tabular-nums">
                {overallProgress}%
              </span>
            </div>
            <div className="w-full h-2.5 bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-400 via-cyan-400 to-indigo-400 rounded-full transition-all"
                style={{ width: `${overallProgress}%` }}
              />
            </div>

            <div className="grid grid-cols-3 gap-3 pt-4 mt-4 border-t border-white/10">
              <div>
                <div className="text-lg font-bold font-mono tabular-nums text-white">
                  {completedLessonsCount}/{lessons.length}
                </div>
                <div className="text-[11px] text-slate-300">Lessons</div>
              </div>
              <div>
                <div className="text-lg font-bold font-mono tabular-nums text-white">
                  {completedAsgnsCount}/{assignments.length}
                </div>
                <div className="text-[11px] text-slate-300">Assignments</div>
              </div>
              <div>
                <div className="text-lg font-bold font-mono tabular-nums text-white">
                  {quizAttempts.length > 0 ? `${avgQuizScore}%` : '—'}
                </div>
                <div className="text-[11px] text-slate-300">Quiz Avg</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Guided 4-Step Learning Path */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('sql-course')}
          className="text-left bg-white border border-slate-200/90 hover:border-blue-400 rounded-xl p-5 transition-colors group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-blue-700">01. Learn</span>
            <span className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </span>
          </div>
          <div className="text-base font-semibold text-slate-900 group-hover:text-blue-700">
            Interactive Tracks
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            {completedLessonsCount} of {lessons.length} track lessons completed
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('assignments')}
          className="text-left bg-white border border-slate-200/90 hover:border-indigo-400 rounded-xl p-5 transition-colors group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-indigo-700">02. Practice</span>
            <span className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <FileSpreadsheet className="w-4 h-4" />
            </span>
          </div>
          <div className="text-base font-semibold text-slate-900 group-hover:text-indigo-700">
            Submit Assignments
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            {completedAsgnsCount} of {assignments.length} done · {pendingAsgnsCount} pending
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('projects')}
          className="text-left bg-white border border-slate-200/90 hover:border-emerald-400 rounded-xl p-5 transition-colors group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-emerald-700">03. Build</span>
            <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <FolderKanban className="w-4 h-4" />
            </span>
          </div>
          <div className="text-base font-semibold text-slate-900 group-hover:text-emerald-700">
            Capstone Projects
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            {completedProjectsCount} of {projects.length} projects completed
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('assessments')}
          className="text-left bg-white border border-slate-200/90 hover:border-amber-400 rounded-xl p-5 transition-colors group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-amber-700">04. Verify</span>
            <span className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              {overallProgress >= 80 ? (
                <Award className="w-4 h-4" />
              ) : (
                <ClipboardCheck className="w-4 h-4" />
              )}
            </span>
          </div>
          <div className="text-base font-semibold text-slate-900 group-hover:text-amber-700">
            Quizzes &amp; Certificate
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            {quizAttempts.length > 0
              ? `Avg score ${avgQuizScore}% (${quizAttempts.length} taken)`
              : 'Take your first checkpoint quiz'}
          </div>
        </button>
      </section>

      {/* Main 2-Column Workspace: Color-Coded Track Grid + Up Next */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Course Tracks Grid */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-bold text-slate-900">Learning Tracks</h3>
            <span className="text-xs text-slate-500 tabular-nums">
              {tracks.length} tracks · {completedLessonsCount}/{lessons.length} lessons completed
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {tracks.map((track) => {
              const Icon = track.icon;
              const pct =
                track.totalCount > 0
                  ? Math.round((track.completedCount / track.totalCount) * 100)
                  : 0;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => onNavigate(track.id)}
                  className={`text-left border rounded-xl p-5 transition-all group flex flex-col justify-between ${track.cardClass}`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-3.5">
                      <span
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${track.iconClass}`}
                      >
                        <Icon className="w-5 h-5" />
                      </span>
                      <span
                        className={`text-xs font-mono font-semibold tabular-nums ${track.accentText}`}
                      >
                        {pct}%
                      </span>
                    </div>

                    <div className="text-base font-bold text-slate-900 leading-snug">
                      {track.title}
                    </div>
                    <div className="text-xs text-slate-600 mt-1">{track.subtitle}</div>
                  </div>

                  <div className="mt-4 pt-3.5 border-t border-slate-200/70">
                    <div className="w-full h-1.5 bg-slate-200/70 rounded-full overflow-hidden mb-3">
                      <div
                        className={`h-full rounded-full transition-all ${track.barClass}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-slate-500 tabular-nums">
                        {track.completedCount}/{track.totalCount} lessons
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors ${track.ctaClass}`}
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

        {/* Up Next & Announcements */}
        <div className="lg:col-span-5 space-y-6">
          {/* Pending Assignments */}
          <div className="bg-white border border-slate-200/90 rounded-xl overflow-hidden">
            <div className="px-6 py-4 bg-gradient-to-r from-blue-50/70 to-white border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                </span>
                <h3 className="text-base font-semibold text-slate-900">Up Next: Assignments</h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('assignments')}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700"
              >
                Open All
              </button>
            </div>
            <div className="p-6">
              {upcomingAssignments.length === 0 ? (
                <div className="py-5 text-center">
                  <CheckCircle2 className="w-7 h-7 text-emerald-500 mx-auto mb-2" />
                  <p className="text-sm text-slate-600">All current assignments submitted.</p>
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
                        className="w-full text-left py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3 hover:bg-slate-50/70 rounded-lg px-2 -mx-2 transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-slate-900 truncate">
                            {a.title}
                          </div>
                          <div className="flex items-center gap-2 text-xs text-slate-500 mt-1 tabular-nums">
                            <span>Module {a.weekNumber}</span>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="w-3 h-3" /> Due {a.dueDate}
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
            <div className="px-6 py-4 bg-gradient-to-r from-indigo-50/70 to-white border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center">
                  <Megaphone className="w-3.5 h-3.5" />
                </span>
                <h3 className="text-base font-semibold text-slate-900">Announcements</h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('announcements')}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                View All
              </button>
            </div>
            <div className="p-6">
              {sortedAnnouncements.length === 0 ? (
                <p className="text-sm text-slate-500">No announcements posted yet.</p>
              ) : (
                <div className="space-y-3.5">
                  {sortedAnnouncements.map((ann) => (
                    <div
                      key={ann.id}
                      className="pb-3.5 border-b border-slate-100 last:border-0 last:pb-0"
                    >
                      <div className="text-xs font-medium text-indigo-700/80 mb-0.5">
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
              <div className="px-6 py-4 bg-gradient-to-r from-emerald-50/70 to-white border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                    <Award className="w-3.5 h-3.5" />
                  </span>
                  <h3 className="text-base font-semibold text-slate-900">Recent Mentor Feedback</h3>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('progress')}
                  className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
                >
                  Details
                </button>
              </div>
              <div className="p-6 space-y-3">
                {recentEvaluations.map((ev) => (
                  <div
                    key={ev.id}
                    className="pb-3 border-b border-slate-100 last:border-0 last:pb-0"
                  >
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
