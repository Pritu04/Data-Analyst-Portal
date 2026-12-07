import React from 'react';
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
  ArrowRight,
  Award,
  BarChart3,
  CheckCircle2,
  CheckSquare,
  ClipboardList,
  Clock,
  GraduationCap,
  TrendingUp,
  Users,
} from 'lucide-react';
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
  onNavigate: (tab: string) => void;
}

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
  onNavigate,
}: AdminDashboardHomeProps) {
  const totalStudents = students.length;
  const activeInterns = students.filter((s) => s.internshipStatus === 'Active').length;
  const completedInternships = students.filter((s) => s.internshipStatus === 'Completed').length;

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
  const pendingAssignmentsCount = Math.max(0, expectedTotalSubmissions - submittedOrEvalCount);

  const evalPercentages = evaluations.map((e) =>
    e.maxMarks > 0 ? Math.round((e.marks / e.maxMarks) * 100) : 0
  );
  const quizPercentages = quizAttempts.map((q) => q.percentage);
  const allScores = [...evalPercentages, ...quizPercentages];
  const avgPerformance =
    allScores.length > 0
      ? Math.round(allScores.reduce((acc, v) => acc + v, 0) / allScores.length)
      : 0;

  // Module completion chart across students
  const moduleCompletionData = modules.map((m) => {
    const modLessons = lessons.filter((l) => l.moduleId === m.id);
    const modLessonIds = new Set(modLessons.map((l) => l.id));
    if (totalStudents === 0 || modLessons.length === 0) {
      return { week: `M${m.weekNumber}`, rate: 0 };
    }
    const completedRecords = lessonProgress.filter(
      (lp) => lp.completed && modLessonIds.has(lp.lessonId)
    ).length;
    const rate = Math.round((completedRecords / (totalStudents * modLessons.length)) * 100);
    return { week: `M${m.weekNumber}`, rate: Math.min(100, rate) };
  });

  // Recent submissions queue
  const reviewQueue = [
    ...awaitingEvalAssignments.map((s) => ({
      id: s.id,
      studentName: s.studentName,
      type: 'Assignment',
      fileName: s.fileName,
      status: s.status,
    })),
    ...awaitingEvalProjects.map((s) => ({
      id: s.id,
      studentName: s.studentName,
      type: 'Project',
      fileName: s.fileName,
      status: s.status,
    })),
  ].slice(0, 6);

  const kpiCards = [
    {
      label: 'Registered Students',
      value: totalStudents,
      sub: 'Enrolled cohort',
      icon: Users,
      cardBg: 'bg-gradient-to-br from-slate-50 to-white border-slate-200/90',
      iconWrap: 'bg-slate-900 text-white',
      valueColor: 'text-slate-900',
    },
    {
      label: 'Active Interns',
      value: activeInterns,
      sub: 'Currently in track',
      icon: GraduationCap,
      cardBg: 'bg-gradient-to-br from-sky-50/80 to-white border-sky-200/80',
      iconWrap: 'bg-sky-600 text-white',
      valueColor: 'text-sky-700',
    },
    {
      label: 'Completed Internships',
      value: completedInternships,
      sub: 'Graduated interns',
      icon: CheckCircle2,
      cardBg: 'bg-gradient-to-br from-emerald-50/80 to-white border-emerald-200/80',
      iconWrap: 'bg-emerald-600 text-white',
      valueColor: 'text-emerald-700',
    },
    {
      label: 'Pending Assignments',
      value: pendingAssignmentsCount,
      sub: 'Across cohort',
      icon: ClipboardList,
      cardBg: 'bg-gradient-to-br from-violet-50/75 to-white border-violet-200/80',
      iconWrap: 'bg-violet-600 text-white',
      valueColor: 'text-violet-700',
    },
    {
      label: 'Awaiting Evaluation',
      value: awaitingEvaluationCount,
      sub: 'Needs mentor review',
      icon: Clock,
      cardBg: 'bg-gradient-to-br from-amber-50/80 to-white border-amber-200/80',
      iconWrap: 'bg-amber-500 text-white',
      valueColor: 'text-amber-700',
    },
    {
      label: 'Avg Performance',
      value: allScores.length > 0 ? `${avgPerformance}%` : '—',
      sub: 'Quizzes & evaluations',
      icon: TrendingUp,
      cardBg: 'bg-gradient-to-br from-indigo-50/80 to-white border-indigo-200/80',
      iconWrap: 'bg-indigo-600 text-white',
      valueColor: 'text-indigo-700',
    },
  ];

  return (
    <div className="space-y-7">
      {/* Admin Hero Overview Strip */}
      <section className="rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border border-slate-800">
        <div>
          <div className="text-xs font-medium text-indigo-200/90">Cohort Operations &amp; Grading</div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-white mt-1">
            Administrator Overview
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Monitor track completion across {modules.length} modules and review pending student
            deliverables.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('submissions')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-xl transition-colors whitespace-nowrap"
          >
            <CheckSquare className="w-3.5 h-3.5" />
            Review Queue ({awaitingEvaluationCount})
          </button>
          <button
            type="button"
            onClick={() => onNavigate('reports')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-white/10 hover:bg-white/15 border border-white/15 rounded-xl transition-colors whitespace-nowrap"
          >
            <BarChart3 className="w-3.5 h-3.5" />
            Full Analytics
          </button>
        </div>
      </section>

      {/* 6 Admin Summary Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className={`border rounded-xl p-5 ${card.cardBg}`}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium text-slate-600">{card.label}</span>
                <span
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${card.iconWrap}`}
                >
                  <Icon className="w-4 h-4" />
                </span>
              </div>
              <div className={`text-2xl font-bold font-mono tabular-nums ${card.valueColor}`}>
                {card.value}
              </div>
              <span className="text-xs text-slate-500 mt-1.5 block">{card.sub}</span>
            </div>
          );
        })}
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200/90 rounded-xl overflow-hidden">
          <div className="px-6 py-4 bg-gradient-to-r from-indigo-50/70 to-white border-b border-slate-100 flex items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Cohort Module Completion Rates
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Average lesson completion percentage across Module 1 to Module {modules.length || 10}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 whitespace-nowrap"
            >
              Full Analytics
            </button>
          </div>
          <div className="p-6">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={moduleCompletionData}>
                  <defs>
                    <linearGradient id="adminModuleBarGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#4f46e5" />
                      <stop offset="100%" stopColor="#0ea5e9" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="week" tick={{ fontSize: 12, fill: '#64748b' }} />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 12, fill: '#64748b' }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '10px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                    }}
                    formatter={(v: unknown) => [`${v}%`, 'Completion Rate']}
                  />
                  <Bar dataKey="rate" fill="url(#adminModuleBarGradient)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-xl overflow-hidden flex flex-col justify-between">
          <div>
            <div className="px-6 py-4 bg-gradient-to-r from-amber-50/75 to-white border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
                  <Clock className="w-3.5 h-3.5" />
                </span>
                <h3 className="text-base font-semibold text-slate-900">
                  Submissions Awaiting Review
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('submissions')}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                Open Queue
              </button>
            </div>
            <div className="p-6">
              {reviewQueue.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-500">
                  No submissions waiting for review right now.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {reviewQueue.map((item) => (
                    <div key={item.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 truncate">
                          {item.studentName}
                        </div>
                        <div className="text-xs text-slate-500 truncate">
                          {item.type} · {item.fileName}
                        </div>
                      </div>
                      <StatusTag status={item.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 px-6 py-4 bg-slate-50/70 border-t border-slate-100">
            <button
              type="button"
              onClick={() => onNavigate('students')}
              className="flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <Users className="w-3.5 h-3.5 text-sky-600" />
              Students
            </button>
            <button
              type="button"
              onClick={() => onNavigate('submissions')}
              className="flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <CheckSquare className="w-3.5 h-3.5 text-amber-600" />
              Grade
            </button>
            <button
              type="button"
              onClick={() => onNavigate('certificates')}
              className="flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
            >
              <Award className="w-3.5 h-3.5" />
              Certify
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
