import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
} from 'recharts';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  FileSpreadsheet,
  FolderKanban,
  Megaphone,
} from 'lucide-react';
import {
  Announcement,
  Assignment,
  AssignmentSubmission,
  Evaluation,
  Lesson,
  LessonProgress,
  Project,
  ProjectSubmission,
  QuizAttempt,
  SyllabusModule,
  UserProfile,
} from '../../types/portal';
import { StatusTag } from '../ui/PortalPrimitives';
import { CourseFlowDiagram } from '../CourseFlowDiagram';
import { SixMonthRoadmapCard, ToolsYouLearnGrid } from '../ProgramShowcaseBlocks';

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
    return sub && (sub.status === 'Submitted' || sub.status === 'Under Review' || sub.status === 'Evaluated');
  }).length;
  const pendingAsgnsCount = Math.max(0, assignments.length - completedAsgnsCount);

  const completedProjectsCount = projects.filter((p) =>
    projectSubmissions.some(
      (s) => s.projectId === p.id && (s.status === 'Submitted' || s.status === 'Under Review' || s.status === 'Evaluated')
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

  // Module completion chart data
  const moduleChartData = modules.map((m) => {
    const modLessons = lessons.filter((l) => l.moduleId === m.id);
    const done = modLessons.filter((l) => completedLessonIds.has(l.id)).length;
    const pct = modLessons.length > 0 ? Math.round((done / modLessons.length) * 100) : 0;
    return {
      week: `M${m.weekNumber}`,
      title: m.title,
      completion: pct,
    };
  });

  // Assessment score history chart
  const scoreChartData = quizAttempts.map((q, idx) => ({
    attempt: `Quiz ${idx + 1}`,
    title: q.quizTitle,
    score: q.percentage,
  }));

  // Continue learning target
  const nextLesson = lessons.find((l) => !completedLessonIds.has(l.id)) || lessons[0];
  const nextLessonModule = nextLesson
    ? modules.find((m) => m.id === nextLesson.moduleId)
    : undefined;

  // Upcoming assignments
  const upcomingAssignments = assignments
    .filter((a) => {
      const sub = submissionByAsgn.get(a.id);
      return !sub || sub.status === 'Not Started' || sub.status === 'In Progress' || sub.status === 'Resubmission Required';
    })
    .slice(0, 4);

  const sortedAnnouncements = [...announcements]
    .sort((a, b) => Number(b.isPinned) - Number(a.isPinned))
    .slice(0, 3);

  const recentEvaluations = evaluations.slice(0, 4);

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-8 p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-2">
              <span>{profile.collegeName}</span>
              <span aria-hidden="true">·</span>
              <span>{profile.degree}</span>
              <span aria-hidden="true">·</span>
              <span>Class of {profile.graduationYear}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mb-2 text-balance">
              Welcome back, {profile.fullName}
            </h2>
            <p className="text-sm text-slate-600 max-w-2xl leading-relaxed">
              Track your 6-month, 10-module Job-Ready Data Analyst curriculum, submit practical
              datasets and 7 real-world projects for mentor review, and graduate with certification.
            </p>
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('syllabus', nextLessonModule?.id)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4" />
              {nextLesson ? `Continue: Module ${nextLesson.weekNumber}` : 'Explore Syllabus'}
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('assignments')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
            >
              View Pending Tasks ({pendingAsgnsCount})
            </button>
          </div>
        </div>
        <div className="lg:col-span-4 relative min-h-[180px] bg-slate-100">
          <img
            src="/src/assets/images/curriculum_banner_analytics_1796636730315.jpg"
            alt="Data Analytics Curriculum"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </section>

      {/* 6 Summary Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <span className="text-xs font-medium text-slate-500 block mb-2">
            Internship Progress
          </span>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
            {overallProgress}%
          </div>
          <div className="w-full h-1.5 bg-slate-100 rounded-full mt-3 overflow-hidden">
            <div
              className="h-full bg-blue-600 rounded-full transition-all"
              style={{ width: `${overallProgress}%` }}
            />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <span className="text-xs font-medium text-slate-500 block mb-2">
            Completed Assignments
          </span>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
            {completedAsgnsCount}
            <span className="text-sm font-normal text-slate-400"> / {assignments.length}</span>
          </div>
          <span className="text-xs text-slate-500 mt-2 block">Practical datasets</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <span className="text-xs font-medium text-slate-500 block mb-2">
            Pending Assignments
          </span>
          <div className="text-2xl font-bold font-mono tabular-nums text-amber-700">
            {pendingAsgnsCount}
          </div>
          <span className="text-xs text-slate-500 mt-2 block">Awaiting submission</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <span className="text-xs font-medium text-slate-500 block mb-2">
            Avg Assessment Score
          </span>
          <div className="text-2xl font-bold font-mono tabular-nums text-indigo-700">
            {quizAttempts.length > 0 ? `${avgQuizScore}%` : '—'}
          </div>
          <span className="text-xs text-slate-500 mt-2 block tabular-nums">
            {quizAttempts.length} attempt{quizAttempts.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <span className="text-xs font-medium text-slate-500 block mb-2">
            Completed Projects
          </span>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
            {completedProjectsCount}
            <span className="text-sm font-normal text-slate-400"> / {projects.length}</span>
          </div>
          <span className="text-xs text-slate-500 mt-2 block">Industry capstones</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <span className="text-xs font-medium text-slate-500 block mb-2">
            Internship Status
          </span>
          <div>
            <StatusTag status={profile.internshipStatus} />
          </div>
          <span className="text-xs text-slate-500 mt-2 block">6-Month Track</span>
        </div>
      </section>

      {/* Core Tools & 6-Month Learning Roadmap */}
      <section className="space-y-6">
        <ToolsYouLearnGrid />
        <SixMonthRoadmapCard onSelectSyllabus={() => onNavigate('syllabus')} />
      </section>

      {/* Course Flow Architecture Diagram */}
      <section>
        <CourseFlowDiagram
          counts={{
            programs: 1,
            modules: modules.length,
            lessons: lessons.length,
            assignments: assignments.length,
            projects: projects.length,
            assignmentSubmissions: completedAsgnsCount,
            projectSubmissions: completedProjectsCount,
            evaluations: evaluations.length,
          }}
          onSelectTarget={(tab) => onNavigate(tab)}
        />
      </section>

      {/* Interactive Progress Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                10-Module Curriculum Completion
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Lesson completion percentage across curriculum modules
              </p>
            </div>
            <span className="text-xs font-mono text-slate-600 tabular-nums">
              {completedLessonsCount} / {lessons.length} lessons
            </span>
          </div>
          <div className="h-64">
            {moduleChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={moduleChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="week" tick={{ fontSize: 12, fill: '#64748b' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748b' }} unit="%" />
                  <Tooltip
                    formatter={(value: unknown) => [`${value}%`, 'Completion']}
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="completion" fill="#2563eb" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                Curriculum modules will appear once published by the administrator.
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Assessment Score Trend
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Scores across technical checkpoints
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('assessments')}
              className="text-xs font-medium text-blue-600 hover:text-blue-700"
            >
              Take Quiz
            </button>
          </div>
          <div className="h-64">
            {scoreChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={scoreChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="attempt" tick={{ fontSize: 12, fill: '#64748b' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748b' }} unit="%" />
                  <Tooltip
                    formatter={(value: unknown) => [`${value}%`, 'Score']}
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="score"
                    stroke="#6366f1"
                    fill="#eef2ff"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center px-4">
                <ClipboardCheck className="w-8 h-8 text-slate-300 mb-2" />
                <p className="text-sm text-slate-500 mb-3">
                  No quiz attempts recorded yet.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('assessments')}
                  className="px-3.5 py-2 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
                >
                  Start First Assessment
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Internship Roadmap & Continue Learning */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-slate-900">
              10-Module Curriculum Roadmap
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('syllabus')}
              className="text-xs font-medium text-blue-600 hover:text-blue-700"
            >
              Open Full Syllabus
            </button>
          </div>
          {modules.length === 0 ? (
            <p className="text-sm text-slate-500 py-6">
              No published modules available yet.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {modules.map((mod) => {
                const modLessons = lessons.filter((l) => l.moduleId === mod.id);
                const done = modLessons.filter((l) => completedLessonIds.has(l.id)).length;
                const isDone = modLessons.length > 0 && done === modLessons.length;
                const inProg = done > 0 && done < modLessons.length;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => onNavigate('syllabus', mod.id)}
                    className="text-left p-3.5 border border-slate-200 hover:border-blue-400 rounded-lg transition-colors bg-slate-50/50 hover:bg-white"
                  >
                    <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                      <span className="font-mono">Module {mod.weekNumber}</span>
                      <span className="tabular-nums">
                        {done}/{modLessons.length}
                      </span>
                    </div>
                    <div className="text-sm font-semibold text-slate-900 line-clamp-1 mb-2">
                      {mod.title.replace(/^Module \d+:\s*/i, '')}
                    </div>
                    <div className="text-xs font-medium">
                      {isDone ? (
                        <span className="text-emerald-700 inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Completed
                        </span>
                      ) : inProg ? (
                        <span className="text-blue-700">In Progress</span>
                      ) : (
                        <span className="text-slate-500">Not Started</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Upcoming Assignments */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-slate-900">Upcoming Assignments</h3>
            <button
              type="button"
              onClick={() => onNavigate('assignments')}
              className="text-xs font-medium text-blue-600 hover:text-blue-700"
            >
              View All
            </button>
          </div>
          {upcomingAssignments.length === 0 ? (
            <div className="py-8 text-center">
              <FileSpreadsheet className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
              <p className="text-sm text-slate-600">All current assignments submitted.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {upcomingAssignments.map((a) => {
                const sub = submissionByAsgn.get(a.id);
                return (
                  <div key={a.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-medium text-slate-900">{a.title}</div>
                        <div className="flex items-center gap-2 text-xs text-slate-500 mt-1 tabular-nums">
                          <span>Module {a.weekNumber}</span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3 h-3" /> Due {a.dueDate}
                          </span>
                        </div>
                      </div>
                      <StatusTag status={sub?.status || 'Not Started'} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Announcements, Evaluations & Project Progress */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-blue-600" />
              Recent Announcements
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('announcements')}
              className="text-xs font-medium text-blue-600 hover:text-blue-700"
            >
              All
            </button>
          </div>
          {sortedAnnouncements.length === 0 ? (
            <p className="text-sm text-slate-500">No announcements posted yet.</p>
          ) : (
            <div className="space-y-4">
              {sortedAnnouncements.map((ann) => (
                <div key={ann.id} className="pb-4 border-b border-slate-100 last:border-0 last:pb-0">
                  <div className="text-xs text-slate-500 mb-1">
                    {ann.category} {ann.isPinned ? '· Pinned' : ''}
                  </div>
                  <div className="text-sm font-semibold text-slate-900 mb-1">{ann.title}</div>
                  <p className="text-xs text-slate-600 line-clamp-2">{ann.body}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-slate-900">
              Recent Evaluation Results
            </h3>
          </div>
          {recentEvaluations.length === 0 ? (
            <p className="text-sm text-slate-500">
              No evaluated submissions yet. Submit assignments or projects to receive mentor marks.
            </p>
          ) : (
            <div className="space-y-3">
              {recentEvaluations.map((ev) => (
                <div key={ev.id} className="pb-3 border-b border-slate-100 last:border-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-medium text-slate-500 capitalize">
                      {ev.targetType} Evaluation
                    </span>
                    <span className="text-sm font-bold font-mono tabular-nums text-slate-900">
                      {ev.marks} / {ev.maxMarks}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 line-clamp-2">{ev.feedback || 'Evaluated by mentor.'}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <FolderKanban className="w-4 h-4 text-indigo-600" />
              Project Progress
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('projects')}
              className="text-xs font-medium text-blue-600 hover:text-blue-700"
            >
              Projects
            </button>
          </div>
          {projects.length === 0 ? (
            <p className="text-sm text-slate-500">No industry projects published yet.</p>
          ) : (
            <div className="space-y-3">
              {projects.map((p) => {
                const sub = projectSubmissions.find((s) => s.projectId === p.id);
                return (
                  <div key={p.id} className="pb-3 border-b border-slate-100 last:border-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-slate-900 truncate">{p.title}</span>
                      <StatusTag status={sub?.status || 'Not Started'} />
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      {p.tools.join(' · ')}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
