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
  ArrowRight,
  Award,
  BarChart3,
  CheckCircle2,
  CheckSquare,
  ClipboardList,
  Clock,
  GraduationCap,
  Layers,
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
  onNavigate,
}: AdminDashboardHomeProps) {
  const [chartView, setChartView] = useState<'track' | 'week'>('track');
  const [pipelineView, setPipelineView] = useState<'cohort' | 'grading'>('cohort');
  const [queueFilter, setQueueFilter] = useState<'all' | 'Assignment' | 'Project'>('all');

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
        color: '#3b82f6',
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
    { name: 'Active', value: activeInterns, color: '#0ea5e9' },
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
    { name: 'Draft / Resubmit', value: draftOrResubmitCount, color: '#6366f1' },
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

  const kpiCards = [
    {
      label: 'Registered Students',
      value: totalStudents,
      sub: 'Enrolled cohort',
      icon: Users,
      cardStyle:
        'bg-gradient-to-b from-slate-50/90 via-white to-white border-slate-200/90 border-t-2 border-t-slate-700',
      iconWrap: 'bg-slate-800 text-white',
      valueColor: 'text-slate-900',
    },
    {
      label: 'Active Interns',
      value: activeInterns,
      sub: 'Currently in track',
      icon: GraduationCap,
      cardStyle:
        'bg-gradient-to-b from-sky-50/80 via-white to-white border-slate-200/90 border-t-2 border-t-sky-500',
      iconWrap: 'bg-sky-600 text-white',
      valueColor: 'text-sky-700',
    },
    {
      label: 'Completed',
      value: completedInternships,
      sub: 'Graduated interns',
      icon: CheckCircle2,
      cardStyle:
        'bg-gradient-to-b from-emerald-50/80 via-white to-white border-slate-200/90 border-t-2 border-t-emerald-500',
      iconWrap: 'bg-emerald-600 text-white',
      valueColor: 'text-emerald-700',
    },
    {
      label: 'Pending Tasks',
      value: pendingAssignmentsCount,
      sub: 'Unsent across cohort',
      icon: ClipboardList,
      cardStyle:
        'bg-gradient-to-b from-violet-50/80 via-white to-white border-slate-200/90 border-t-2 border-t-violet-500',
      iconWrap: 'bg-violet-600 text-white',
      valueColor: 'text-violet-700',
    },
    {
      label: 'Awaiting Review',
      value: awaitingEvaluationCount,
      sub: 'Needs mentor grading',
      icon: Clock,
      cardStyle:
        'bg-gradient-to-b from-amber-50/80 via-white to-white border-slate-200/90 border-t-2 border-t-amber-500',
      iconWrap: 'bg-amber-500 text-white',
      valueColor: awaitingEvaluationCount > 0 ? 'text-amber-700' : 'text-slate-900',
    },
    {
      label: 'Avg Performance',
      value: allScores.length > 0 ? `${avgPerformance}%` : '—',
      sub: `${completedProgressLessonIdsByStudent.size} lessons logged`,
      icon: TrendingUp,
      cardStyle:
        'bg-gradient-to-b from-indigo-50/80 via-white to-white border-slate-200/90 border-t-2 border-t-indigo-500',
      iconWrap: 'bg-indigo-600 text-white',
      valueColor: 'text-indigo-700',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Oceanic Indigo & Emerald Executive Hero */}
      <section className="rounded-2xl bg-gradient-to-br from-[#0f172a] via-[#1e1b4b] to-[#0d3b4c] text-white border border-indigo-900/60 p-6 sm:p-7 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
        <div>
          <div className="text-xs font-medium text-cyan-200/90">
            Cohort Operations · {modules.length} Curriculum Modules · {lessons.length} Lessons
          </div>
          <h2 className="font-display text-2xl font-bold text-white tracking-tight mt-1.5">
            Administrator Overview
          </h2>
          <p className="text-sm text-indigo-100/85 mt-1.5 max-w-2xl">
            Monitor cohort progression across all specialized tracks, review submitted deliverables,
            and verify certificate readiness.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('submissions')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-950 bg-gradient-to-r from-emerald-400 to-teal-300 hover:from-emerald-300 hover:to-teal-200 rounded-xl transition-all whitespace-nowrap shrink-0"
          >
            <CheckSquare className="w-4 h-4" />
            Review Queue ({awaitingEvaluationCount})
          </button>
          <button
            type="button"
            onClick={() => onNavigate('reports')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-white/10 hover:bg-white/15 border border-white/20 rounded-xl transition-colors whitespace-nowrap shrink-0"
          >
            <BarChart3 className="w-4 h-4" />
            Full Analytics
          </button>
          <button
            type="button"
            onClick={() => onNavigate('certificates')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-amber-200 bg-amber-400/15 hover:bg-amber-400/25 border border-amber-300/35 rounded-xl transition-colors whitespace-nowrap shrink-0"
          >
            <Award className="w-4 h-4" />
            Certificates
          </button>
        </div>
      </section>

      {/* 6 Color-Coded Executive KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className={`border rounded-xl p-5 flex flex-col justify-between ${card.cardStyle}`}
            >
              <div className="flex items-center justify-between gap-2 mb-3">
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
              <span className="text-xs text-slate-600 mt-1.5 block truncate">{card.sub}</span>
            </div>
          );
        })}
      </section>

      {/* Primary Analytics Row: Track/Week Bar Chart + Cohort/Grading Donut */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Curriculum Completion Bar Chart */}
        <div className="lg:col-span-7 bg-white border border-slate-200/90 rounded-xl overflow-hidden">
          <div className="px-6 py-4 bg-gradient-to-r from-indigo-50/75 via-sky-50/45 to-white border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                Cohort Curriculum Engagement
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                {chartView === 'track'
                  ? 'Average lesson completion across specialized analyst tracks'
                  : 'Average lesson completion across curriculum weeks'}
              </p>
            </div>

            <div className="inline-flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200/80">
              <button
                type="button"
                onClick={() => setChartView('track')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  chartView === 'track'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                By Skill Track
              </button>
              <button
                type="button"
                onClick={() => setChartView('week')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  chartView === 'week'
                    ? 'bg-indigo-600 text-white'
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
                <Layers className="w-8 h-8 text-indigo-300 mb-2" />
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
                        <stop offset="0%" stopColor="#4f46e5" />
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
        <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-xl overflow-hidden flex flex-col justify-between">
          <div className="px-6 py-4 bg-gradient-to-r from-sky-50/75 via-emerald-50/40 to-white border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                {pipelineView === 'cohort' ? 'Cohort Breakdown' : 'Grading Pipeline'}
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                {pipelineView === 'cohort'
                  ? 'Distribution of student enrollment statuses'
                  : 'Deliverable status across assignments & projects'}
              </p>
            </div>

            <div className="inline-flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200/80">
              <button
                type="button"
                onClick={() => setPipelineView('cohort')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  pipelineView === 'cohort'
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Cohort
              </button>
              <button
                type="button"
                onClick={() => setPipelineView('grading')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  pipelineView === 'grading'
                    ? 'bg-sky-600 text-white'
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
                <Users className="w-8 h-8 text-sky-300 mx-auto mb-2" />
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
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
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
        <div className="lg:col-span-7 bg-white border border-slate-200/90 rounded-xl overflow-hidden">
          <div className="px-6 py-4 bg-gradient-to-r from-amber-50/80 via-orange-50/40 to-white border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-lg bg-amber-500 text-white flex items-center justify-center shrink-0">
                <Clock className="w-3.5 h-3.5" />
              </span>
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Submissions Awaiting Review
                </h3>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="inline-flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200/80">
                {(['all', 'Assignment', 'Project'] as const).map((filterKey) => (
                  <button
                    key={filterKey}
                    type="button"
                    onClick={() => setQueueFilter(filterKey)}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      queueFilter === filterKey
                        ? 'bg-amber-500 text-white'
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
                className="text-xs font-semibold text-amber-700 hover:text-amber-800 whitespace-nowrap"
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
                    className="w-full text-left py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3 hover:bg-amber-50/40 rounded-lg px-2 -mx-2 transition-colors"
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
                      <ArrowRight className="w-3.5 h-3.5 text-amber-600" />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Cohort Benchmarks & Quick Operations */}
        <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-xl overflow-hidden flex flex-col justify-between">
          <div>
            <div className="px-6 py-4 bg-gradient-to-r from-emerald-50/75 via-teal-50/40 to-white border-b border-slate-100 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900">Cohort Benchmarks</h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Live completion and evaluation coverage metrics
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('reports')}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
              >
                Reports
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-medium text-slate-700">Assignment Submission Rate</span>
                  <span className="font-mono font-semibold text-indigo-700 tabular-nums">
                    {submissionRatePct}% ({submittedOrEvalCount}/{expectedTotalSubmissions})
                  </span>
                </div>
                <div className="w-full h-2 bg-indigo-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-indigo-500 to-blue-500 rounded-full transition-all"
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
              className="flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-sky-50 hover:border-sky-300 rounded-lg transition-colors whitespace-nowrap"
            >
              <Users className="w-3.5 h-3.5 text-sky-600" />
              Students
            </button>
            <button
              type="button"
              onClick={() => onNavigate('syllabus')}
              className="flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-indigo-50 hover:border-indigo-300 rounded-lg transition-colors whitespace-nowrap"
            >
              <Layers className="w-3.5 h-3.5 text-indigo-600" />
              Modules
            </button>
            <button
              type="button"
              onClick={() => onNavigate('certificates')}
              className="flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-semibold text-white bg-gradient-to-r from-indigo-600 to-teal-600 hover:from-indigo-700 hover:to-teal-700 rounded-lg transition-all whitespace-nowrap"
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
