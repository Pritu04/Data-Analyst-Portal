import React from 'react';
import {
  ArrowRight,
  Award,
  BarChart2,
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

  const coreModules = modules.filter(
    (m) => !m.id.startsWith('excel_mod_') && !m.id.startsWith('pbi_mod_')
  );
  const excelModules = modules.filter((m) => m.id.startsWith('excel_mod_'));
  const excelLessons = lessons.filter((l) => l.moduleId.startsWith('excel_mod_'));
  const completedExcelLessons = excelLessons.filter((l) => completedLessonIds.has(l.id)).length;

  const pbiModules = modules.filter((m) => m.id.startsWith('pbi_mod_'));
  const pbiLessons = lessons.filter((l) => l.moduleId.startsWith('pbi_mod_'));
  const completedPbiLessons = pbiLessons.filter((l) => completedLessonIds.has(l.id)).length;

  const nextLesson =
    lessons.find(
      (l) =>
        !l.moduleId.startsWith('excel_mod_') &&
        !l.moduleId.startsWith('pbi_mod_') &&
        !completedLessonIds.has(l.id)
    ) ||
    lessons.find(
      (l) => !l.moduleId.startsWith('excel_mod_') && !l.moduleId.startsWith('pbi_mod_')
    ) ||
    lessons[0];
  const nextLessonModule = nextLesson
    ? modules.find((m) => m.id === nextLesson.moduleId)
    : undefined;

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

  return (
    <div className="space-y-6">
      {/* Focused Next-Step Hero */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-2xl">
            <div className="text-xs text-slate-500 mb-1.5">
              {profile.collegeName} · {profile.internshipStatus}
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Welcome back, {profile.fullName}
            </h2>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
              Follow the 4 steps below at your own pace: read each written module guide, practice
              formulas in the 8-module Excel Course, build portfolio projects, and pass your quizzes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('excel-course')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Excel Course ({excelModules.length} Modules)
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('powerbi-course')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg transition-colors"
            >
              <BarChart2 className="w-4 h-4" />
              Power BI Course ({pbiModules.length} Modules)
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('syllabus', nextLessonModule?.id)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
            >
              <BookOpen className="w-4 h-4" />
              {nextLesson
                ? `Continue: Module ${nextLesson.weekNumber}`
                : 'Open Syllabus'}
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('progress')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              My Progress ({overallProgress}%)
            </button>
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-slate-100">
          <div className="flex items-center justify-between text-xs text-slate-600 mb-2">
            <span className="font-medium">Overall Internship Completion</span>
            <span className="font-mono font-semibold text-slate-900 tabular-nums">
              {overallProgress}%
            </span>
          </div>
          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-600 rounded-full transition-all"
              style={{ width: `${overallProgress}%` }}
            />
          </div>
        </div>
      </section>

      {/* Guided 4-Step Learning Path */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('syllabus', nextLessonModule?.id)}
          className="text-left bg-white border border-slate-200 hover:border-blue-400 rounded-xl p-5 transition-colors group"
        >
          <div className="flex items-center justify-between text-xs font-medium text-blue-700 mb-3">
            <span className="font-mono">STEP 1 · LEARN</span>
            <BookOpen className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-base font-semibold text-slate-900 group-hover:text-blue-700">
            Read Syllabus
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            {completedLessonsCount} of {lessons.length} lessons read
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('assignments')}
          className="text-left bg-white border border-slate-200 hover:border-blue-400 rounded-xl p-5 transition-colors group"
        >
          <div className="flex items-center justify-between text-xs font-medium text-indigo-700 mb-3">
            <span className="font-mono">STEP 2 · PRACTICE</span>
            <FileSpreadsheet className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-base font-semibold text-slate-900 group-hover:text-blue-700">
            Submit Assignments
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            {completedAsgnsCount} of {assignments.length} done · {pendingAsgnsCount} pending
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('projects')}
          className="text-left bg-white border border-slate-200 hover:border-blue-400 rounded-xl p-5 transition-colors group"
        >
          <div className="flex items-center justify-between text-xs font-medium text-emerald-700 mb-3">
            <span className="font-mono">STEP 3 · BUILD</span>
            <FolderKanban className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-base font-semibold text-slate-900 group-hover:text-blue-700">
            Capstone Projects
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            {completedProjectsCount} of {projects.length} projects completed
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('assessments')}
          className="text-left bg-white border border-slate-200 hover:border-blue-400 rounded-xl p-5 transition-colors group"
        >
          <div className="flex items-center justify-between text-xs font-medium text-amber-700 mb-3">
            <span className="font-mono">STEP 4 · VERIFY</span>
            {overallProgress >= 80 ? (
              <Award className="w-4 h-4 text-amber-600" />
            ) : (
              <ClipboardCheck className="w-4 h-4 text-amber-600" />
            )}
          </div>
          <div className="text-base font-semibold text-slate-900 group-hover:text-blue-700">
            Quizzes & Certificate
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            {quizAttempts.length > 0
              ? `Avg score ${avgQuizScore}% (${quizAttempts.length} taken)`
              : 'Take your first checkpoint quiz'}
          </div>
        </button>
      </section>

      {/* Main 2-Column Workspace: Modules + Up Next */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Course Modules */}
        <div className="lg:col-span-7 space-y-6">
          {excelModules.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('excel-course')}
              className="w-full text-left bg-white border border-emerald-200 hover:border-emerald-400 rounded-xl p-5 transition-colors flex flex-wrap items-center justify-between gap-4"
            >
              <div>
                <div className="text-xs font-mono font-semibold text-emerald-700">
                  EXCEL TRAINING COURSE · 2 WEEKS (14 DAYS)
                </div>
                <div className="text-base font-bold text-slate-900 mt-0.5">
                  Interactive 8-Module Excel Course & Live Simulator
                </div>
                <div className="text-xs text-slate-600 mt-1 tabular-nums">
                  {completedExcelLessons}/{excelLessons.length} lessons completed · Videos,
                  VLOOKUP/XLOOKUP lab, quizzes & 4 projects
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 rounded-lg shrink-0">
                Open Course
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>
          )}

          {pbiModules.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('powerbi-course')}
              className="w-full text-left bg-white border border-amber-200 hover:border-amber-400 rounded-xl p-5 transition-colors flex flex-wrap items-center justify-between gap-4"
            >
              <div>
                <div className="text-xs font-mono font-semibold text-amber-700">
                  POWER BI TRAINING COURSE · 2 WEEKS (14 DAYS)
                </div>
                <div className="text-base font-bold text-slate-900 mt-0.5">
                  Interactive 8-Module Power BI, Power Query &amp; DAX Track
                </div>
                <div className="text-xs text-slate-600 mt-1 tabular-nums">
                  {completedPbiLessons}/{pbiLessons.length} lessons completed · Data Import, Power
                  Query, DAX Modeling &amp; Dashboards
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-amber-900 bg-amber-50 rounded-lg shrink-0">
                Open Course
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>
          )}

          <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Data Analyst Core Modules ({coreModules.length})
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Click any module to open its written study guide
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('syllabus')}
              className="text-xs font-medium text-blue-600 hover:text-blue-700"
            >
              View All
            </button>
          </div>

          {coreModules.length === 0 ? (
            <p className="text-sm text-slate-500 py-6">
              No published modules available yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
              {coreModules.map((mod) => {
                const modLessons = lessons.filter((l) => l.moduleId === mod.id);
                const done = modLessons.filter((l) => completedLessonIds.has(l.id)).length;
                const isDone = modLessons.length > 0 && done === modLessons.length;
                const inProg = done > 0 && done < modLessons.length;

                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => onNavigate('syllabus', mod.id)}
                    className="w-full text-left px-4 py-3.5 bg-white hover:bg-slate-50 transition-colors flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono font-medium text-slate-600">
                          Module {mod.weekNumber}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {done}/{modLessons.length} lessons
                        </span>
                      </div>
                      <div className="text-sm font-semibold text-slate-900 truncate mt-0.5">
                        {mod.title.replace(/^Module \d+:\s*/i, '')}
                      </div>
                    </div>

                    <div className="shrink-0 text-xs font-medium">
                      {isDone ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Completed
                        </span>
                      ) : inProg ? (
                        <span className="text-blue-700">In Progress</span>
                      ) : (
                        <span className="text-slate-500 inline-flex items-center gap-1">
                          Start <ArrowRight className="w-3 h-3" />
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
          </div>
        </div>

        {/* Up Next & Announcements */}
        <div className="lg:col-span-5 space-y-6">
          {/* Pending Assignments */}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-slate-900">Up Next: Assignments</h3>
              <button
                type="button"
                onClick={() => onNavigate('assignments')}
                className="text-xs font-medium text-blue-600 hover:text-blue-700"
              >
                Open All
              </button>
            </div>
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
                      className="w-full text-left py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3 hover:opacity-80 transition-opacity"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 truncate">{a.title}</div>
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

          {/* Announcements */}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-blue-600" />
                Announcements
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('announcements')}
                className="text-xs font-medium text-blue-600 hover:text-blue-700"
              >
                View All
              </button>
            </div>
            {sortedAnnouncements.length === 0 ? (
              <p className="text-sm text-slate-500">No announcements posted yet.</p>
            ) : (
              <div className="space-y-3.5">
                {sortedAnnouncements.map((ann) => (
                  <div
                    key={ann.id}
                    className="pb-3.5 border-b border-slate-100 last:border-0 last:pb-0"
                  >
                    <div className="text-xs text-slate-500 mb-0.5">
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

          {/* Mentor Feedback (only shown when evaluations exist) */}
          {recentEvaluations.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-semibold text-slate-900">Recent Mentor Feedback</h3>
                <button
                  type="button"
                  onClick={() => onNavigate('progress')}
                  className="text-xs font-medium text-blue-600 hover:text-blue-700"
                >
                  Details
                </button>
              </div>
              <div className="space-y-3">
                {recentEvaluations.map((ev) => (
                  <div
                    key={ev.id}
                    className="pb-3 border-b border-slate-100 last:border-0 last:pb-0"
                  >
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <span className="text-xs font-medium text-slate-500 capitalize">
                        {ev.targetType} Evaluation
                      </span>
                      <span className="text-sm font-bold font-mono tabular-nums text-slate-900">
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
