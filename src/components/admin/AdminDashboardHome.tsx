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
import { ArrowRight, Award, CheckSquare, Users } from 'lucide-react';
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

  return (
    <div className="space-y-8">
      {/* 6 Admin Summary Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <span className="text-xs font-medium text-slate-500 block mb-2">
            Registered Students
          </span>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
            {totalStudents}
          </div>
          <span className="text-xs text-slate-500 mt-2 block">Enrolled cohort</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <span className="text-xs font-medium text-slate-500 block mb-2">Active Interns</span>
          <div className="text-2xl font-bold font-mono tabular-nums text-blue-700">
            {activeInterns}
          </div>
          <span className="text-xs text-slate-500 mt-2 block">Currently in track</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <span className="text-xs font-medium text-slate-500 block mb-2">
            Completed Internships
          </span>
          <div className="text-2xl font-bold font-mono tabular-nums text-emerald-700">
            {completedInternships}
          </div>
          <span className="text-xs text-slate-500 mt-2 block">Graduated interns</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <span className="text-xs font-medium text-slate-500 block mb-2">
            Pending Assignments
          </span>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
            {pendingAssignmentsCount}
          </div>
          <span className="text-xs text-slate-500 mt-2 block">Across cohort</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <span className="text-xs font-medium text-slate-500 block mb-2">
            Awaiting Evaluation
          </span>
          <div className="text-2xl font-bold font-mono tabular-nums text-amber-700">
            {awaitingEvaluationCount}
          </div>
          <span className="text-xs text-slate-500 mt-2 block">Needs mentor review</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <span className="text-xs font-medium text-slate-500 block mb-2">
            Avg Student Performance
          </span>
          <div className="text-2xl font-bold font-mono tabular-nums text-indigo-700">
            {allScores.length > 0 ? `${avgPerformance}%` : '—'}
          </div>
          <span className="text-xs text-slate-500 mt-2 block">Quizzes & evaluations</span>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-5">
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
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
            >
              Full Analytics
            </button>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={moduleCompletionData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="week" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip formatter={(v: unknown) => [`${v}%`, 'Completion Rate']} />
                <Bar dataKey="rate" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-slate-900">
                Submissions Awaiting Review
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('submissions')}
                className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
              >
                Open Queue
              </button>
            </div>
            {reviewQueue.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-500">
                No submissions waiting for review right now.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {reviewQueue.map((item) => (
                  <div key={item.id} className="py-3 flex items-center justify-between gap-3">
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

          <div className="grid grid-cols-3 gap-2 pt-4 mt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => onNavigate('students')}
              className="flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              <Users className="w-3.5 h-3.5" />
              Students
            </button>
            <button
              type="button"
              onClick={() => onNavigate('submissions')}
              className="flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              <CheckSquare className="w-3.5 h-3.5" />
              Grade
            </button>
            <button
              type="button"
              onClick={() => onNavigate('certificates')}
              className="flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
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
