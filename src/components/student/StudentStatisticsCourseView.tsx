import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowRight,
  BookOpen,
  Calculator,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  ClipboardCheck,
  Clock,
  Download,
  FileText,
  FileUp,
  FolderKanban,
  RotateCcw,
  Sigma,
  Target,
  TrendingUp,
  Wrench,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Assignment,
  AssignmentFile,
  AssignmentSubmission,
  Evaluation,
  Lesson,
  LessonNote,
  LessonProgress,
  LessonResource,
  Project,
  Quiz,
  QuizAttempt,
  QuizQuestion,
  SyllabusModule,
} from '../../types/portal';
import {
  STATISTICS_COURSE_MODULES,
  STATISTICS_COURSE_PROGRAM_ID,
  StatisticsSectionKey,
  getAssignmentIdForStatisticsModule,
  getQuizIdForStatisticsModule,
} from '../../lib/statisticsCourseData';
import { downloadPortalFile, uploadPortalFile } from '../../lib/fileUpload';
import { LessonMarkdownRenderer } from '../ui/LessonMarkdownRenderer';
import { EmptyState, StatusTag, SubmissionHistoryTimeline } from '../ui/PortalPrimitives';
import { LessonNotesPanel } from './LessonNotesPanel';
import { ModuleStepBar } from './ModuleStepBar';

interface StudentStatisticsCourseViewProps {
  modules: SyllabusModule[];
  lessons: Lesson[];
  resources: LessonResource[];
  lessonProgress: LessonProgress[];
  lessonNotes: LessonNote[];
  quizzes: Quiz[];
  quizQuestions: QuizQuestion[];
  quizAttempts: QuizAttempt[];
  assignments: Assignment[];
  assignmentFiles: AssignmentFile[];
  assignmentSubmissions: AssignmentSubmission[];
  evaluations: Evaluation[];
  projects: Project[];
  onToggleLesson: (lesson: Lesson, completed: boolean) => Promise<void>;
  onSubmitAttempt: (params: {
    quizId: string;
    quizTitle: string;
    answers: number[];
    score: number;
    totalPoints: number;
    percentage: number;
    passed: boolean;
    timeSpentSeconds: number;
  }) => Promise<void>;
  onSubmitAssignment: (params: {
    assignmentId: string;
    status: 'In Progress' | 'Submitted';
    fileName: string;
    fileUrl: string;
    fileType: string;
    fileSize: number;
    notes: string;
  }) => Promise<void>;
  onSaveLessonNote: (params: {
    lessonId: string;
    moduleId: string;
    title: string;
    contentHtml: string;
  }) => Promise<LessonNote | null>;
  onDeleteLessonNote: (lessonId: string) => Promise<void>;
  onOpenProjects: () => void;
  onBackToDashboard?: () => void;
}

type LessonTab = 'tutorial' | 'lab' | 'quiz' | 'assignment';
type SectionFilter = 'All' | StatisticsSectionKey;
type LabMode = 'descriptive' | 'distribution' | 'ab_test' | 'regression';

interface ExperimentRow {
  sessionId: string;
  variant: 'Control_A' | 'Treatment_B';
  region: 'North' | 'South' | 'East' | 'West';
  sessionDurationSec: number;
  pagesViewed: number;
  marketingSpendUsd: number;
  orderValueUsd: number;
  converted: number;
}

const EXPERIMENT_DATA: ExperimentRow[] = [
  { sessionId: 'ST-01', variant: 'Control_A', region: 'North', sessionDurationSec: 145, pagesViewed: 4, marketingSpendUsd: 12, orderValueUsd: 78, converted: 0 },
  { sessionId: 'ST-02', variant: 'Control_A', region: 'South', sessionDurationSec: 162, pagesViewed: 5, marketingSpendUsd: 15, orderValueUsd: 92, converted: 1 },
  { sessionId: 'ST-03', variant: 'Control_A', region: 'East', sessionDurationSec: 130, pagesViewed: 3, marketingSpendUsd: 10, orderValueUsd: 65, converted: 0 },
  { sessionId: 'ST-04', variant: 'Control_A', region: 'West', sessionDurationSec: 188, pagesViewed: 6, marketingSpendUsd: 18, orderValueUsd: 110, converted: 1 },
  { sessionId: 'ST-05', variant: 'Control_A', region: 'North', sessionDurationSec: 174, pagesViewed: 5, marketingSpendUsd: 16, orderValueUsd: 95, converted: 0 },
  { sessionId: 'ST-06', variant: 'Control_A', region: 'South', sessionDurationSec: 155, pagesViewed: 4, marketingSpendUsd: 14, orderValueUsd: 84, converted: 0 },
  { sessionId: 'ST-07', variant: 'Treatment_B', region: 'North', sessionDurationSec: 210, pagesViewed: 7, marketingSpendUsd: 24, orderValueUsd: 138, converted: 1 },
  { sessionId: 'ST-08', variant: 'Treatment_B', region: 'South', sessionDurationSec: 196, pagesViewed: 6, marketingSpendUsd: 22, orderValueUsd: 126, converted: 1 },
  { sessionId: 'ST-09', variant: 'Treatment_B', region: 'East', sessionDurationSec: 225, pagesViewed: 8, marketingSpendUsd: 28, orderValueUsd: 152, converted: 1 },
  { sessionId: 'ST-10', variant: 'Treatment_B', region: 'West', sessionDurationSec: 204, pagesViewed: 7, marketingSpendUsd: 25, orderValueUsd: 142, converted: 0 },
  { sessionId: 'ST-11', variant: 'Treatment_B', region: 'North', sessionDurationSec: 240, pagesViewed: 9, marketingSpendUsd: 30, orderValueUsd: 168, converted: 1 },
  { sessionId: 'ST-12', variant: 'Treatment_B', region: 'East', sessionDurationSec: 510, pagesViewed: 14, marketingSpendUsd: 45, orderValueUsd: 420, converted: 1 },
];

const DESCRIPTIVE_PRESETS: Record<string, { label: string; values: string }> = {
  order_values: {
    label: 'Order Values (USD)',
    values: '78, 92, 65, 110, 95, 84, 138, 126, 152, 142, 168, 420',
  },
  session_duration: {
    label: 'Session Duration (sec)',
    values: '145, 162, 130, 188, 174, 155, 210, 196, 225, 204, 240, 510',
  },
  marketing_spend: {
    label: 'Marketing Spend (USD)',
    values: '12, 15, 10, 18, 16, 14, 24, 22, 28, 25, 30, 45',
  },
};

function getDefaultLabModeForModule(moduleId: string): LabMode {
  if (moduleId === 'stats_mod_01' || moduleId === 'stats_mod_02') return 'descriptive';
  if (moduleId === 'stats_mod_03' || moduleId === 'stats_mod_04') return 'distribution';
  if (moduleId === 'stats_mod_05' || moduleId === 'stats_mod_06') return 'ab_test';
  return 'regression';
}

function normalCdf(z: number): number {
  const sign = z < 0 ? -1 : 1;
  const x = Math.abs(z) / Math.sqrt(2);
  const t = 1 / (1 + 0.3275911 * x);
  const y =
    1 -
    ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t +
      0.254829592) *
      t *
      Math.exp(-x * x);
  return 0.5 * (1 + sign * y);
}

function calcPercentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0];
  const idx = (sorted.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  const weight = idx - lo;
  return sorted[lo] * (1 - weight) + sorted[hi] * weight;
}

export function StudentStatisticsCourseView({
  modules,
  lessons,
  resources,
  lessonProgress,
  lessonNotes,
  quizzes,
  quizQuestions,
  quizAttempts,
  assignments,
  assignmentFiles,
  assignmentSubmissions,
  evaluations,
  projects,
  onToggleLesson,
  onSubmitAttempt,
  onSubmitAssignment,
  onSaveLessonNote,
  onDeleteLessonNote,
  onOpenProjects,
  onBackToDashboard,
}: StudentStatisticsCourseViewProps) {
  const statsModules = useMemo(
    () =>
      modules
        .filter(
          (m) =>
            m.programId === STATISTICS_COURSE_PROGRAM_ID || m.id.startsWith('stats_mod_')
        )
        .sort((a, b) => a.orderIndex - b.orderIndex || a.weekNumber - b.weekNumber),
    [modules]
  );

  const [sectionFilter, setSectionFilter] = useState<SectionFilter>('All');
  const [selectedModuleId, setSelectedModuleId] = useState<string>(
    statsModules[0]?.id || 'stats_mod_01'
  );
  const [selectedLessonId, setSelectedLessonId] = useState<string>('');
  const [activeTab, setActiveTab] = useState<LessonTab>('tutorial');
  const [showObjectives, setShowObjectives] = useState(true);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Interactive Statistics Lab State
  const [labMode, setLabMode] = useState<LabMode>('descriptive');
  const [seriesInput, setSeriesInput] = useState<string>(
    DESCRIPTIVE_PRESETS.order_values.values
  );
  const [distMean, setDistMean] = useState<number>(180);
  const [distStd, setDistStd] = useState<number>(45);
  const [distX, setDistX] = useState<number>(270);

  // A/B Test Calculator State
  const [ctrlVisitors, setCtrlVisitors] = useState<number>(1200);
  const [ctrlConv, setCtrlConv] = useState<number>(108);
  const [treatVisitors, setTreatVisitors] = useState<number>(1200);
  const [treatConv, setTreatConv] = useState<number>(144);
  const [abAlpha, setAbAlpha] = useState<0.05 | 0.01>(0.05);

  // Correlation & OLS Regression State
  const [regXMetric, setRegXMetric] = useState<'marketingSpendUsd' | 'sessionDurationSec'>(
    'marketingSpendUsd'
  );
  const [includeOutlierSt12, setIncludeOutlierSt12] = useState<boolean>(true);
  const [predictSpendInput, setPredictSpendInput] = useState<number>(35);

  // Inline Quiz state
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [submittingQuiz, setSubmittingQuiz] = useState(false);
  const [latestQuizResult, setLatestQuizResult] = useState<{
    quizId: string;
    score: number;
    totalPoints: number;
    percentage: number;
    passed: boolean;
    answers: number[];
  } | null>(null);
  const quizStartRef = useRef<number>(Date.now());

  // Inline Assignment submission state
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string>('');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [assignmentNotes, setAssignmentNotes] = useState('');
  const [submittingAssignment, setSubmittingAssignment] = useState(false);

  const visibleModules = useMemo(() => {
    if (sectionFilter === 'All') return statsModules;
    const allowedIds = new Set(
      STATISTICS_COURSE_MODULES.filter((s) => s.sectionName === sectionFilter).map(
        (s) => s.id
      )
    );
    return statsModules.filter((m) => allowedIds.has(m.id));
  }, [statsModules, sectionFilter]);

  useEffect(() => {
    if (visibleModules.length > 0 && !visibleModules.some((m) => m.id === selectedModuleId)) {
      setSelectedModuleId(visibleModules[0].id);
      setSelectedLessonId('');
    }
  }, [visibleModules, selectedModuleId]);

  const activeModule =
    visibleModules.find((m) => m.id === selectedModuleId) ||
    statsModules.find((m) => m.id === selectedModuleId) ||
    visibleModules[0] ||
    statsModules[0];

  const moduleSpec = STATISTICS_COURSE_MODULES.find((m) => m.id === activeModule?.id);

  const moduleLessons = useMemo(
    () =>
      lessons
        .filter((l) => l.moduleId === activeModule?.id)
        .sort((a, b) => a.orderIndex - b.orderIndex),
    [lessons, activeModule]
  );

  const activeLesson =
    moduleLessons.find((l) => l.id === selectedLessonId) || moduleLessons[0];

  useEffect(() => {
    setQuizAnswers({});
    setLatestQuizResult(null);
    quizStartRef.current = Date.now();
    setUploadFile(null);
    setAssignmentNotes('');
    setStatusNotice('');
    setErrorMsg('');
    if (activeModule?.id) {
      setLabMode(getDefaultLabModeForModule(activeModule.id));
    }
  }, [activeModule?.id]);

  const completedIds = useMemo(
    () => new Set(lessonProgress.filter((p) => p.completed).map((p) => p.lessonId)),
    [lessonProgress]
  );

  const allStatsLessons = useMemo(() => {
    const modIds = new Set(statsModules.map((m) => m.id));
    return lessons.filter((l) => modIds.has(l.moduleId));
  }, [statsModules, lessons]);

  const completedStatsLessonsCount = allStatsLessons.filter((l) =>
    completedIds.has(l.id)
  ).length;
  const completedStatsModulesCount = statsModules.filter((m) => {
    const ml = lessons.filter((l) => l.moduleId === m.id);
    return ml.length > 0 && ml.every((l) => completedIds.has(l.id));
  }).length;
  const overallStatsPct =
    allStatsLessons.length > 0
      ? Math.round((completedStatsLessonsCount / allStatsLessons.length) * 100)
      : 0;

  const moduleResources = useMemo(
    () => resources.filter((r) => r.moduleId === activeModule?.id && r.resourceType !== 'Video'),
    [resources, activeModule]
  );

  const linkedQuiz = useMemo(() => {
    if (!activeModule) return undefined;
    const expectedId = getQuizIdForStatisticsModule(activeModule.id);
    return (
      quizzes.find((q) => q.moduleId === activeModule.id) ||
      quizzes.find((q) => q.id === expectedId)
    );
  }, [activeModule, quizzes]);

  const activeQuizQuestions = useMemo(
    () =>
      linkedQuiz
        ? quizQuestions
            .filter((qq) => qq.quizId === linkedQuiz.id)
            .sort((a, b) => a.orderIndex - b.orderIndex)
        : [],
    [linkedQuiz, quizQuestions]
  );

  const quizHistory = useMemo(
    () => (linkedQuiz ? quizAttempts.filter((a) => a.quizId === linkedQuiz.id) : []),
    [linkedQuiz, quizAttempts]
  );

  const moduleAssignments = useMemo(() => {
    if (!activeModule) return [];
    const matched = assignments.filter((a) => a.moduleId === activeModule.id);
    if (matched.length > 0) return matched;
    const expectedId = getAssignmentIdForStatisticsModule(activeModule.id);
    const fallback = assignments.find((a) => a.id === expectedId);
    return fallback ? [fallback] : [];
  }, [activeModule, assignments]);

  useEffect(() => {
    if (
      moduleAssignments.length > 0 &&
      !moduleAssignments.some((a) => a.id === selectedAssignmentId)
    ) {
      setSelectedAssignmentId(moduleAssignments[0].id);
      setUploadFile(null);
      setAssignmentNotes('');
    }
  }, [moduleAssignments, selectedAssignmentId]);

  const linkedAssignment = useMemo(
    () => moduleAssignments.find((a) => a.id === selectedAssignmentId) || moduleAssignments[0],
    [moduleAssignments, selectedAssignmentId]
  );

  const linkedAssignmentFiles = useMemo(
    () =>
      linkedAssignment
        ? assignmentFiles.filter((f) => f.assignmentId === linkedAssignment.id)
        : [],
    [linkedAssignment, assignmentFiles]
  );

  const linkedSubmission = useMemo(
    () =>
      linkedAssignment
        ? assignmentSubmissions.find((s) => s.assignmentId === linkedAssignment.id)
        : undefined,
    [linkedAssignment, assignmentSubmissions]
  );

  const linkedEvaluation = useMemo(
    () =>
      linkedSubmission
        ? evaluations.find((e) => e.submissionId === linkedSubmission.id)
        : undefined,
    [linkedSubmission, evaluations]
  );

  const statsProjects = useMemo(
    () =>
      projects.filter(
        (p) =>
          p.id.startsWith('proj_stats_') ||
          (p.tools.length > 0 && p.tools[0] === 'Statistics')
      ),
    [projects]
  );

  // LAB 1: Descriptive & Outlier Metrics
  const descriptiveSummary = useMemo(() => {
    const nums = seriesInput
      .split(/[\s,;]+/)
      .map((t) => Number(t.trim()))
      .filter((n) => Number.isFinite(n));

    if (nums.length === 0) {
      return {
        n: 0,
        mean: 0,
        median: 0,
        modeText: '—',
        variance: 0,
        stdDev: 0,
        q1: 0,
        q3: 0,
        iqr: 0,
        lowerFence: 0,
        upperFence: 0,
        outliers: [] as number[],
        chartData: [] as { index: string; value: number; isOutlier: boolean }[],
      };
    }

    const sorted = [...nums].sort((a, b) => a - b);
    const n = sorted.length;
    const sum = sorted.reduce((acc, v) => acc + v, 0);
    const mean = sum / n;
    const median = calcPercentile(sorted, 0.5);
    const q1 = calcPercentile(sorted, 0.25);
    const q3 = calcPercentile(sorted, 0.75);
    const iqr = q3 - q1;
    const lowerFence = q1 - 1.5 * iqr;
    const upperFence = q3 + 1.5 * iqr;
    const variance =
      n > 1 ? sorted.reduce((acc, v) => acc + (v - mean) ** 2, 0) / (n - 1) : 0;
    const stdDev = Math.sqrt(variance);

    const freq = new Map<number, number>();
    sorted.forEach((v) => freq.set(v, (freq.get(v) || 0) + 1));
    let maxFreq = 0;
    freq.forEach((c) => {
      if (c > maxFreq) maxFreq = c;
    });
    const modes: number[] = [];
    freq.forEach((c, v) => {
      if (c === maxFreq && maxFreq > 1) modes.push(v);
    });
    const modeText = modes.length > 0 ? modes.join(', ') : 'None (all unique)';

    const outliers = nums.filter((v) => v < lowerFence || v > upperFence);
    const chartData = nums.map((v, idx) => ({
      index: `#${idx + 1}`,
      value: v,
      isOutlier: v < lowerFence || v > upperFence,
    }));

    return {
      n,
      mean,
      median,
      modeText,
      variance,
      stdDev,
      q1,
      q3,
      iqr,
      lowerFence,
      upperFence,
      outliers,
      chartData,
    };
  }, [seriesInput]);

  // LAB 2: Normal Distribution & Z-Score Explorer
  const distributionSummary = useMemo(() => {
    const safeStd = Math.max(1, distStd);
    const z = (distX - distMean) / safeStd;
    const leftProb = normalCdf(z);
    const rightProb = 1 - leftProb;

    const points: { xVal: number; density: number }[] = [];
    const start = distMean - 3.5 * safeStd;
    const end = distMean + 3.5 * safeStd;
    const step = (end - start) / 40;
    for (let i = 0; i <= 40; i++) {
      const xv = start + i * step;
      const zv = (xv - distMean) / safeStd;
      const density =
        (1 / (safeStd * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * zv * zv);
      points.push({
        xVal: Math.round(xv * 10) / 10,
        density: Number((density * 1000).toFixed(3)),
      });
    }

    return { z, leftProb, rightProb, points };
  }, [distMean, distStd, distX]);

  // LAB 3: A/B Two-Proportion Hypothesis Test
  const abSummary = useMemo(() => {
    const n1 = Math.max(1, ctrlVisitors);
    const n2 = Math.max(1, treatVisitors);
    const c1 = Math.min(n1, Math.max(0, ctrlConv));
    const c2 = Math.min(n2, Math.max(0, treatConv));

    const p1 = c1 / n1;
    const p2 = c2 / n2;
    const absLift = p2 - p1;
    const relLiftPct = p1 > 0 ? (absLift / p1) * 100 : 0;

    const pooledP = (c1 + c2) / (n1 + n2);
    const pooledSe = Math.sqrt(Math.max(1e-9, pooledP * (1 - pooledP) * (1 / n1 + 1 / n2)));
    const zStat = absLift / pooledSe;
    const pValue = Math.max(0, Math.min(1, 2 * (1 - normalCdf(Math.abs(zStat)))));

    const unpooledSe = Math.sqrt(
      Math.max(1e-9, (p1 * (1 - p1)) / n1 + (p2 * (1 - p2)) / n2)
    );
    const zCrit = abAlpha === 0.01 ? 2.576 : 1.96;
    const ciLow = absLift - zCrit * unpooledSe;
    const ciHigh = absLift + zCrit * unpooledSe;
    const significant = pValue < abAlpha;

    return {
      p1,
      p2,
      absLift,
      relLiftPct,
      zStat,
      pValue,
      ciLow,
      ciHigh,
      significant,
    };
  }, [ctrlVisitors, ctrlConv, treatVisitors, treatConv, abAlpha]);

  // LAB 4: Correlation & OLS Regression
  const regressionSummary = useMemo(() => {
    const rows = includeOutlierSt12
      ? EXPERIMENT_DATA
      : EXPERIMENT_DATA.filter((r) => r.sessionId !== 'ST-12');
    const n = rows.length;
    const xs = rows.map((r) => r[regXMetric]);
    const ys = rows.map((r) => r.orderValueUsd);

    const meanX = xs.reduce((a, b) => a + b, 0) / n;
    const meanY = ys.reduce((a, b) => a + b, 0) / n;

    let sxx = 0;
    let syy = 0;
    let sxy = 0;
    for (let i = 0; i < n; i++) {
      const dx = xs[i] - meanX;
      const dy = ys[i] - meanY;
      sxx += dx * dx;
      syy += dy * dy;
      sxy += dx * dy;
    }

    const r = sxx > 0 && syy > 0 ? sxy / Math.sqrt(sxx * syy) : 0;
    const rSquared = r * r;
    const slope = sxx > 0 ? sxy / sxx : 0;
    const intercept = meanY - slope * meanX;

    let absErrSum = 0;
    let sqErrSum = 0;
    const scatterData = rows.map((row) => {
      const x = row[regXMetric];
      const y = row.orderValueUsd;
      const yHat = slope * x + intercept;
      const err = y - yHat;
      absErrSum += Math.abs(err);
      sqErrSum += err * err;
      return {
        sessionId: row.sessionId,
        x,
        y,
        yHat: Number(yHat.toFixed(1)),
      };
    });

    const mae = absErrSum / n;
    const rmse = Math.sqrt(sqErrSum / n);
    const predictedY = slope * predictSpendInput + intercept;

    return {
      n,
      r,
      rSquared,
      slope,
      intercept,
      mae,
      rmse,
      predictedY,
      scatterData,
    };
  }, [regXMetric, includeOutlierSt12, predictSpendInput]);

  const handleToggleLesson = async (les: Lesson) => {
    setErrorMsg('');
    setTogglingId(les.id);
    try {
      await onToggleLesson(les, !completedIds.has(les.id));
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to save lesson completion. Ensure email is verified.'
      );
    } finally {
      setTogglingId(null);
    }
  };

  const handleQuizSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkedQuiz || activeQuizQuestions.length === 0) return;
    setErrorMsg('');
    setSubmittingQuiz(true);
    try {
      const answers = activeQuizQuestions.map((qq) =>
        typeof quizAnswers[qq.id] === 'number' ? quizAnswers[qq.id] : -1
      );
      let score = 0;
      let totalPoints = 0;
      activeQuizQuestions.forEach((qq, idx) => {
        totalPoints += qq.points;
        if (answers[idx] === qq.correctIndex) score += qq.points;
      });
      const percentage = totalPoints > 0 ? Math.round((score / totalPoints) * 100) : 0;
      const passed = percentage >= linkedQuiz.passingPercentage;
      const timeSpentSeconds = Math.max(
        5,
        Math.round((Date.now() - quizStartRef.current) / 1000)
      );

      await onSubmitAttempt({
        quizId: linkedQuiz.id,
        quizTitle: linkedQuiz.title,
        answers,
        score,
        totalPoints,
        percentage,
        passed,
        timeSpentSeconds,
      });

      setLatestQuizResult({
        quizId: linkedQuiz.id,
        score,
        totalPoints,
        percentage,
        passed,
        answers,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to submit quiz attempt right now.'
      );
    } finally {
      setSubmittingQuiz(false);
    }
  };

  const handleAssignmentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkedAssignment) return;
    setErrorMsg('');
    setStatusNotice('');
    setSubmittingAssignment(true);
    try {
      let fileName = linkedSubmission?.fileName || 'statistics_solution_notes.txt';
      let fileUrl = linkedSubmission?.fileUrl || '';
      let fileType = linkedSubmission?.fileType || 'NOTES';
      let fileSize = linkedSubmission?.fileSize || 0;

      if (uploadFile) {
        const uploaded = await uploadPortalFile(uploadFile);
        fileName = uploaded.fileName;
        fileUrl = uploaded.fileUrl;
        fileType = uploaded.fileType;
        fileSize = uploaded.fileSize;
      }

      await onSubmitAssignment({
        assignmentId: linkedAssignment.id,
        status: 'Submitted',
        fileName,
        fileUrl,
        fileType,
        fileSize,
        notes: assignmentNotes,
      });
      setUploadFile(null);
      setStatusNotice('Assignment submitted successfully and queued for mentor evaluation.');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to submit assignment right now.'
      );
    } finally {
      setSubmittingAssignment(false);
    }
  };

  if (statsModules.length === 0) {
    return (
      <EmptyState
        icon={Sigma}
        title="Statistics Course Not Yet Available"
        description="Your administrator has not published the 8-module Statistics for Data Analysts Track yet."
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Course Overview Banner */}
      <header className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1.5">
              <span className="font-mono font-semibold text-violet-700">
                STATISTICS FOR DATA ANALYSTS
              </span>
              <span aria-hidden="true">·</span>
              <span>Beginner to Applied Inference</span>
              <span aria-hidden="true">·</span>
              <span>Suggested Duration: 2 Weeks (14 Days)</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              8-Module Applied Statistics &amp; Experimentation Track
            </h1>
            <p className="text-sm text-slate-600 mt-1 max-w-3xl">
              Master Descriptive Analytics, Tukey Outliers, Probability &amp; Z-Scores, A/B
              Hypothesis Testing, Pearson Correlation, and OLS Linear Regression with live interactive calculators.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                downloadPortalFile(
                  '/api/datasets/statistics-retail-experiments',
                  'statistics_retail_experiments.csv'
                )
              }
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-violet-900 bg-violet-50 border border-violet-200 hover:bg-violet-100 rounded-lg transition-colors"
            >
              <Download className="w-4 h-4" />
              Retail Experiments CSV
            </button>
            <button
              type="button"
              onClick={() =>
                downloadPortalFile(
                  '/api/datasets/statistics-cheatsheet',
                  'statistics_for_analysts_reference.txt'
                )
              }
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
            >
              <FileText className="w-4 h-4" />
              Formulas Guide (.txt)
            </button>
            <button
              type="button"
              onClick={onOpenProjects}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
            >
              <FolderKanban className="w-4 h-4" />
              Statistics Projects
            </button>
          </div>
        </div>

        {/* 4 Section Filters */}
        <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                'All',
                'Descriptive Statistics',
                'Probability & Distributions',
                'Hypothesis Testing & A/B',
                'Correlation, Regression & Forecasting',
              ] as const
            ).map((sec) => {
              const active = sectionFilter === sec;
              return (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setSectionFilter(sec)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {sec === 'All' ? 'All 8 Modules' : sec}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 tabular-nums">
            <span>
              Modules:{' '}
              <strong className="text-slate-900 font-mono">
                {completedStatsModulesCount}/{statsModules.length}
              </strong>
            </span>
            <span>
              Lessons:{' '}
              <strong className="text-slate-900 font-mono">
                {completedStatsLessonsCount}/{allStatsLessons.length}
              </strong>
            </span>
            <span className="font-mono font-semibold text-violet-700">
              {overallStatsPct}% Complete
            </span>
          </div>
        </div>

        <div className="mt-3 w-full h-2 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-violet-600 rounded-full transition-all"
            style={{ width: `${overallStatsPct}%` }}
          />
        </div>
      </header>

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-4 xl:col-span-3 bg-white border border-slate-200 rounded-xl overflow-hidden lg:sticky lg:top-20">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <div className="text-xs font-semibold text-slate-900">
              Statistics Modules ({visibleModules.length})
            </div>
            {sectionFilter !== 'All' && (
              <button
                type="button"
                onClick={() => setSectionFilter('All')}
                className="text-[11px] font-medium text-blue-600 hover:underline"
              >
                Show All
              </button>
            )}
          </div>

          <div className="divide-y divide-slate-100">
            {visibleModules.map((mod) => {
              const spec = STATISTICS_COURSE_MODULES.find((s) => s.id === mod.id);
              const modLessons = lessons
                .filter((l) => l.moduleId === mod.id)
                .sort((a, b) => a.orderIndex - b.orderIndex);
              const done = modLessons.filter((l) => completedIds.has(l.id)).length;
              const isSelected = activeModule?.id === mod.id;
              const isAllDone = modLessons.length > 0 && done === modLessons.length;

              return (
                <div key={mod.id} className={isSelected ? 'bg-slate-50/80' : 'bg-white'}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedModuleId(mod.id);
                      setSelectedLessonId('');
                    }}
                    className="w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex items-center justify-between text-[11px] text-slate-500 mb-0.5">
                      <span
                        className={`font-mono font-semibold ${
                          isSelected ? 'text-violet-700' : 'text-slate-500'
                        }`}
                      >
                        Module {mod.weekNumber}
                        {spec ? ` · ${spec.sectionName}` : ''}
                      </span>
                      <span className="tabular-nums font-mono">
                        {done}/{modLessons.length}
                      </span>
                    </div>
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`text-xs sm:text-sm font-semibold leading-snug ${
                          isSelected ? 'text-slate-900' : 'text-slate-800'
                        }`}
                      >
                        {mod.title}
                      </span>
                      {isAllDone && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      )}
                    </div>
                  </button>

                  {isSelected && modLessons.length > 0 && (
                    <div className="px-3 pb-3 space-y-1">
                      {modLessons.map((les, idx) => {
                        const lesDone = completedIds.has(les.id);
                        const lesActive = activeLesson?.id === les.id;
                        return (
                          <button
                            key={les.id}
                            type="button"
                            onClick={() => setSelectedLessonId(les.id)}
                            className={`w-full text-left px-3 py-2 rounded-lg text-xs flex items-start gap-2 transition-colors ${
                              lesActive
                                ? 'bg-violet-600 text-white font-semibold'
                                : 'text-slate-700 hover:bg-slate-200/70'
                            }`}
                          >
                            {lesDone ? (
                              <CheckCircle2
                                className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                                  lesActive ? 'text-white' : 'text-emerald-600'
                                }`}
                              />
                            ) : (
                              <Circle
                                className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                                  lesActive ? 'text-violet-100' : 'text-slate-300'
                                }`}
                              />
                            )}
                            <span className="leading-snug">
                              {idx + 1}. {les.title}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </aside>

        {/* Right Workspace */}
        {activeModule && (
          <div className="lg:col-span-8 xl:col-span-9 space-y-6">
            {errorMsg && (
              <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
                {errorMsg}
              </div>
            )}
            {statusNotice && (
              <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                {statusNotice}
              </div>
            )}

            {/* Header Card */}
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
                    <span className="font-mono font-semibold text-violet-700">
                      Module {activeModule.weekNumber} of {statsModules.length}
                    </span>
                    {moduleSpec && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-slate-700">
                          Section: {moduleSpec.sectionName}
                        </span>
                      </>
                    )}
                    {activeLesson && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {activeLesson.durationMinutes} min study
                        </span>
                      </>
                    )}
                  </div>
                  <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                    {activeLesson ? activeLesson.title : activeModule.title}
                  </h2>
                  <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                    {activeLesson ? activeLesson.summary : activeModule.description}
                  </p>
                </div>

                {activeLesson && (
                  <button
                    type="button"
                    disabled={togglingId === activeLesson.id}
                    onClick={() => handleToggleLesson(activeLesson)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors shrink-0 ${
                      completedIds.has(activeLesson.id)
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {completedIds.has(activeLesson.id) ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        Lesson Completed
                      </>
                    ) : (
                      <>
                        <Circle className="w-4 h-4 text-slate-400" />
                        Mark Complete
                      </>
                    )}
                  </button>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowObjectives((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                  {showObjectives ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                  {showObjectives
                    ? 'Hide Module Introduction, Objectives & Practice Exercise'
                    : 'Show Module Introduction, Objectives & Practice Exercise'}
                </button>

                {showObjectives && (
                  <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <h3 className="text-xs font-semibold text-slate-900 flex items-center gap-1.5 mb-2">
                        <Target className="w-3.5 h-3.5 text-violet-600" />
                        Learning Objectives
                      </h3>
                      <ul className="space-y-1.5 text-xs text-slate-700">
                        {activeModule.objectives.map((obj, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="text-violet-600 font-mono">·</span>
                            <span>{obj}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h3 className="text-xs font-semibold text-slate-900 flex items-center gap-1.5 mb-2">
                        <Wrench className="w-3.5 h-3.5 text-indigo-600" />
                        Step-by-Step Practical Exercise
                      </h3>
                      <p className="text-xs text-slate-700 leading-relaxed">
                        {activeModule.practicalExercise}
                      </p>
                      {moduleSpec && (
                        <button
                          type="button"
                          onClick={() =>
                            downloadPortalFile(
                              `/api/datasets/${moduleSpec.sampleDatasetSlug}`,
                              moduleSpec.sampleDatasetName
                            )
                          }
                          className="mt-3 inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-violet-900 bg-violet-50 border border-violet-200 hover:bg-violet-100 rounded-md"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Download {moduleSpec.sampleDatasetName}
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Section Tabs */}
              <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-2">
                {(
                  [
                    { id: 'tutorial', label: 'Written Tutorial', icon: BookOpen },
                    { id: 'lab', label: 'Interactive Statistics Lab', icon: Sigma },
                    {
                      id: 'quiz',
                      label: `Module Quiz (${activeQuizQuestions.length} MCQs)`,
                      icon: ClipboardCheck,
                    },
                    {
                      id: 'assignment',
                      label: 'Assignment & Projects',
                      icon: FolderKanban,
                    },
                  ] as const
                ).map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors ${
                        active
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* TAB 1: Written Tutorial + Resources */}
            {activeTab === 'tutorial' && (
              <div className="space-y-6">
                {activeLesson && (
                  <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
                    <LessonMarkdownRenderer content={activeLesson.content} />
                  </section>
                )}

                {activeLesson && (
                  <LessonNotesPanel
                    lesson={activeLesson}
                    moduleId={activeModule.id}
                    note={lessonNotes.find((n) => n.lessonId === activeLesson.id)}
                    onSaveNote={onSaveLessonNote}
                    onDeleteNote={onDeleteLessonNote}
                  />
                )}

                {moduleResources.length > 0 && (
                  <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <FileText className="w-4 h-4 text-blue-600" />
                      Downloadable Datasets &amp; Reference Guides
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {moduleResources.map((r) => (
                        <div
                          key={r.id}
                          className="flex items-center justify-between gap-3 p-3 border border-slate-200 rounded-lg"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-slate-900 truncate">
                              {r.title}
                            </div>
                            <div className="text-xs text-slate-500 truncate">
                              {r.resourceType} · {r.fileName}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => downloadPortalFile(r.fileUrl, r.fileName)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md shrink-0"
                          >
                            <Download className="w-3.5 h-3.5" />
                            Download
                          </button>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            )}

            {/* TAB 2: Interactive Statistics Lab */}
            {activeTab === 'lab' && (
              <div className="space-y-5">
                <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-slate-900 mb-1">
                      Guided Statistics Practice · {activeModule.title}
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {activeModule.practicalExercise}
                    </p>
                  </div>
                  <div className="inline-flex flex-wrap p-1 bg-slate-100 border border-slate-200 rounded-lg shrink-0 gap-1">
                    {(
                      [
                        { id: 'descriptive', label: 'Descriptive & IQR', icon: Calculator },
                        { id: 'distribution', label: 'Normal & Z-Score', icon: Activity },
                        { id: 'ab_test', label: 'A/B Test & CI', icon: Sigma },
                        { id: 'regression', label: 'Correlation & OLS', icon: TrendingUp },
                      ] as const
                    ).map((mode) => {
                      const MIcon = mode.icon;
                      const active = labMode === mode.id;
                      return (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => setLabMode(mode.id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                            active
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          <MIcon className="w-3.5 h-3.5" />
                          {mode.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* LAB A: Descriptive & Tukey Outlier Analyzer */}
                {labMode === 'descriptive' && (
                  <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">
                          Descriptive Statistics &amp; Tukey Outlier Analyzer
                        </h3>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Select a retail experiment column or paste your own numeric series to inspect center, Bessel spread, and 1.5×IQR outlier fences.
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {Object.entries(DESCRIPTIVE_PRESETS).map(([key, preset]) => (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setSeriesInput(preset.values)}
                            className={`px-2.5 py-1.5 text-xs font-medium rounded-md border ${
                              seriesInput === preset.values
                                ? 'bg-violet-600 text-white border-violet-600'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Numeric Sample Values (comma or space separated)
                      </label>
                      <input
                        type="text"
                        value={seriesInput}
                        onChange={(e) => setSeriesInput(e.target.value)}
                        className="w-full px-3.5 py-2 font-mono text-xs border border-slate-300 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-500"
                      />
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                      <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/70">
                        <div className="text-[11px] text-slate-500">Count (n)</div>
                        <div className="text-lg font-bold font-mono text-slate-900 tabular-nums mt-0.5">
                          {descriptiveSummary.n}
                        </div>
                      </div>
                      <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/70">
                        <div className="text-[11px] text-slate-500">Mean (x̄)</div>
                        <div className="text-lg font-bold font-mono text-violet-700 tabular-nums mt-0.5">
                          {descriptiveSummary.mean.toFixed(2)}
                        </div>
                      </div>
                      <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/70">
                        <div className="text-[11px] text-slate-500">Median (Q2)</div>
                        <div className="text-lg font-bold font-mono text-emerald-700 tabular-nums mt-0.5">
                          {descriptiveSummary.median.toFixed(2)}
                        </div>
                      </div>
                      <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/70">
                        <div className="text-[11px] text-slate-500">Sample Std (s)</div>
                        <div className="text-lg font-bold font-mono text-slate-900 tabular-nums mt-0.5">
                          {descriptiveSummary.stdDev.toFixed(2)}
                        </div>
                      </div>
                      <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/70">
                        <div className="text-[11px] text-slate-500">IQR (Q3 − Q1)</div>
                        <div className="text-lg font-bold font-mono text-slate-900 tabular-nums mt-0.5">
                          {descriptiveSummary.iqr.toFixed(2)}
                        </div>
                      </div>
                      <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/70">
                        <div className="text-[11px] text-slate-500">Upper Fence</div>
                        <div className="text-lg font-bold font-mono text-rose-700 tabular-nums mt-0.5">
                          {descriptiveSummary.upperFence.toFixed(1)}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
                      <div className="lg:col-span-8 h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={descriptiveSummary.chartData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                            <XAxis dataKey="index" tick={{ fontSize: 11 }} />
                            <YAxis tick={{ fontSize: 11 }} />
                            <Tooltip />
                            <ReferenceLine
                              y={descriptiveSummary.upperFence}
                              stroke="#e11d48"
                              strokeDasharray="4 4"
                              label={{ value: 'Upper Fence', fontSize: 10, fill: '#e11d48' }}
                            />
                            <ReferenceLine
                              y={descriptiveSummary.median}
                              stroke="#059669"
                              strokeDasharray="4 4"
                              label={{ value: 'Median', fontSize: 10, fill: '#059669' }}
                            />
                            <Bar dataKey="value" name="Observation" fill="#7c3aed" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                      <div className="lg:col-span-4 p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2.5 text-xs">
                        <div className="font-bold text-slate-900">Distribution Diagnostics</div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Mode:</span>
                          <span className="font-mono text-slate-900">{descriptiveSummary.modeText}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Variance (s²):</span>
                          <span className="font-mono text-slate-900">{descriptiveSummary.variance.toFixed(1)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Q1 / Q3:</span>
                          <span className="font-mono text-slate-900">
                            {descriptiveSummary.q1.toFixed(1)} / {descriptiveSummary.q3.toFixed(1)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Lower Fence:</span>
                          <span className="font-mono text-slate-900">{descriptiveSummary.lowerFence.toFixed(1)}</span>
                        </div>
                        <div className="pt-2 border-t border-slate-200">
                          <div className="text-slate-600 mb-1 font-medium">
                            Flagged Tukey Outliers ({descriptiveSummary.outliers.length}):
                          </div>
                          {descriptiveSummary.outliers.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                              {descriptiveSummary.outliers.map((o, i) => (
                                <span
                                  key={i}
                                  className="px-2 py-0.5 font-mono text-[11px] font-semibold bg-rose-100 text-rose-800 rounded"
                                >
                                  {o}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-emerald-700 font-medium">No observations outside fences</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </section>
                )}

                {/* LAB B: Normal Distribution & Z-Score Explorer */}
                {labMode === 'distribution' && (
                  <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                    <div className="pb-4 border-b border-slate-200">
                      <h3 className="text-sm font-bold text-slate-900">
                        Normal Distribution &amp; Z-Score Probability Explorer
                      </h3>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Adjust population Mean (μ), Standard Deviation (σ), and target observation (x) to compute standardized Z-scores and exact tail probabilities.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Population Mean (μ): <span className="font-mono">{distMean}</span>
                        </label>
                        <input
                          type="number"
                          value={distMean}
                          onChange={(e) => setDistMean(Number(e.target.value) || 0)}
                          className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Std Deviation (σ): <span className="font-mono">{distStd}</span>
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={distStd}
                          onChange={(e) => setDistStd(Math.max(1, Number(e.target.value) || 1))}
                          className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Observation (x): <span className="font-mono">{distX}</span>
                        </label>
                        <input
                          type="number"
                          value={distX}
                          onChange={(e) => setDistX(Number(e.target.value) || 0)}
                          className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="p-4 rounded-xl border border-slate-200 bg-slate-50">
                        <div className="text-xs text-slate-500">Z-Score</div>
                        <div className="text-2xl font-bold font-mono text-violet-700 tabular-nums mt-0.5">
                          {distributionSummary.z >= 0 ? '+' : ''}
                          {distributionSummary.z.toFixed(2)}σ
                        </div>
                        <div className="text-[11px] text-slate-500 mt-1">
                          (x − μ) / σ
                        </div>
                      </div>
                      <div className="p-4 rounded-xl border border-slate-200 bg-slate-50">
                        <div className="text-xs text-slate-500">Percentile P(X ≤ x)</div>
                        <div className="text-2xl font-bold font-mono text-emerald-700 tabular-nums mt-0.5">
                          {(distributionSummary.leftProb * 100).toFixed(1)}%
                        </div>
                        <div className="text-[11px] text-slate-500 mt-1">
                          Area left of x = {distX}
                        </div>
                      </div>
                      <div className="p-4 rounded-xl border border-slate-200 bg-slate-50">
                        <div className="text-xs text-slate-500">Upper Tail P(X &gt; x)</div>
                        <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-0.5">
                          {(distributionSummary.rightProb * 100).toFixed(1)}%
                        </div>
                        <div className="text-[11px] text-slate-500 mt-1">
                          Probability exceeding {distX}
                        </div>
                      </div>
                    </div>

                    <div className="h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={distributionSummary.points}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis dataKey="xVal" tick={{ fontSize: 11 }} />
                          <YAxis tick={{ fontSize: 11 }} />
                          <Tooltip />
                          <ReferenceLine
                            x={Math.round(distMean * 10) / 10}
                            stroke="#334155"
                            strokeDasharray="3 3"
                          />
                          <Area
                            type="monotone"
                            dataKey="density"
                            name="Relative Density"
                            stroke="#7c3aed"
                            fill="#ddd6fe"
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </section>
                )}

                {/* LAB C: A/B Test Significance & 95% CI Calculator */}
                {labMode === 'ab_test' && (
                  <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">
                          A/B Two-Proportion Hypothesis Test &amp; Confidence Interval Lab
                        </h3>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Test Control vs. Treatment conversion counts for two-tailed statistical significance and confidence bounds.
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-slate-600">Significance α:</span>
                        <button
                          type="button"
                          onClick={() => setAbAlpha(0.05)}
                          className={`px-2.5 py-1 text-xs font-mono rounded-md border ${
                            abAlpha === 0.05
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-700 border-slate-300'
                          }`}
                        >
                          0.05 (95% CI)
                        </button>
                        <button
                          type="button"
                          onClick={() => setAbAlpha(0.01)}
                          className={`px-2.5 py-1 text-xs font-mono rounded-md border ${
                            abAlpha === 0.01
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-700 border-slate-300'
                          }`}
                        >
                          0.01 (99% CI)
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Control Visitors (n₁)
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={ctrlVisitors}
                          onChange={(e) => setCtrlVisitors(Math.max(1, Number(e.target.value) || 1))}
                          className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Control Conversions (c₁)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={ctrlConv}
                          onChange={(e) => setCtrlConv(Math.max(0, Number(e.target.value) || 0))}
                          className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Treatment Visitors (n₂)
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={treatVisitors}
                          onChange={(e) => setTreatVisitors(Math.max(1, Number(e.target.value) || 1))}
                          className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Treatment Conversions (c₂)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={treatConv}
                          onChange={(e) => setTreatConv(Math.max(0, Number(e.target.value) || 0))}
                          className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                        />
                      </div>
                    </div>

                    <div
                      className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${
                        abSummary.significant
                          ? 'bg-emerald-50 border-emerald-200'
                          : 'bg-amber-50 border-amber-200'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-bold text-slate-900">
                          {abSummary.significant
                            ? `Statistically Significant (Reject H₀ at α = ${abAlpha})`
                            : `Not Statistically Significant (Fail to Reject H₀ at α = ${abAlpha})`}
                        </div>
                        <p className="text-xs text-slate-700 mt-0.5">
                          Control CVR: <strong>{(abSummary.p1 * 100).toFixed(2)}%</strong> · Treatment CVR:{' '}
                          <strong>{(abSummary.p2 * 100).toFixed(2)}%</strong> · Relative Lift:{' '}
                          <strong>
                            {abSummary.relLiftPct >= 0 ? '+' : ''}
                            {abSummary.relLiftPct.toFixed(1)}%
                          </strong>
                        </p>
                      </div>
                      <div className="text-right font-mono text-xs tabular-nums">
                        <div>
                          Z = <strong>{abSummary.zStat.toFixed(2)}</strong>
                        </div>
                        <div>
                          p-value = <strong>{abSummary.pValue.toFixed(4)}</strong>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="p-4 rounded-lg border border-slate-200 bg-slate-50">
                        <div className="text-xs text-slate-500">Absolute Lift</div>
                        <div className="text-lg font-bold font-mono text-slate-900 tabular-nums mt-0.5">
                          {abSummary.absLift >= 0 ? '+' : ''}
                          {(abSummary.absLift * 100).toFixed(2)} pp
                        </div>
                      </div>
                      <div className="p-4 rounded-lg border border-slate-200 bg-slate-50">
                        <div className="text-xs text-slate-500">
                          {abAlpha === 0.01 ? '99% CI' : '95% CI'} Lift Interval
                        </div>
                        <div className="text-lg font-bold font-mono text-violet-700 tabular-nums mt-0.5">
                          [{(abSummary.ciLow * 100).toFixed(2)}%, {(abSummary.ciHigh * 100).toFixed(2)}%]
                        </div>
                      </div>
                      <div className="p-4 rounded-lg border border-slate-200 bg-slate-50">
                        <div className="text-xs text-slate-500">Decision Guidance</div>
                        <div className="text-xs font-semibold text-slate-800 mt-1">
                          {abSummary.significant
                            ? 'Lift exceeds noise floor; validate SRM & segment parity before shipping.'
                            : 'Collect additional traffic or test a higher-impact variant.'}
                        </div>
                      </div>
                    </div>
                  </section>
                )}

                {/* LAB D: Correlation & OLS Regression Workbench */}
                {labMode === 'regression' && (
                  <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">
                          Correlation &amp; OLS Linear Regression Workbench (n = {regressionSummary.n})
                        </h3>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Explore Pearson r, R², OLS slope/intercept, and see how high-leverage outlier ST-12 ($420 order) influences model fit.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={regXMetric}
                          onChange={(e) =>
                            setRegXMetric(
                              e.target.value as 'marketingSpendUsd' | 'sessionDurationSec'
                            )
                          }
                          className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                        >
                          <option value="marketingSpendUsd">X: Marketing Spend (USD)</option>
                          <option value="sessionDurationSec">X: Session Duration (sec)</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => setIncludeOutlierSt12((prev) => !prev)}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-lg border ${
                            includeOutlierSt12
                              ? 'bg-violet-600 text-white border-violet-600'
                              : 'bg-white text-slate-700 border-slate-300'
                          }`}
                        >
                          {includeOutlierSt12 ? 'ST-12 Outlier: Included' : 'ST-12 Outlier: Excluded'}
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50">
                        <div className="text-[11px] text-slate-500">Pearson r</div>
                        <div className="text-xl font-bold font-mono text-violet-700 tabular-nums mt-0.5">
                          {regressionSummary.r.toFixed(3)}
                        </div>
                      </div>
                      <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50">
                        <div className="text-[11px] text-slate-500">R² Variance Explained</div>
                        <div className="text-xl font-bold font-mono text-emerald-700 tabular-nums mt-0.5">
                          {(regressionSummary.rSquared * 100).toFixed(1)}%
                        </div>
                      </div>
                      <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50">
                        <div className="text-[11px] text-slate-500">OLS Model</div>
                        <div className="text-xs font-bold font-mono text-slate-900 tabular-nums mt-1.5">
                          ŷ = {regressionSummary.slope.toFixed(2)}x{' '}
                          {regressionSummary.intercept >= 0 ? '+' : '−'}{' '}
                          {Math.abs(regressionSummary.intercept).toFixed(1)}
                        </div>
                      </div>
                      <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50">
                        <div className="text-[11px] text-slate-500">Forecast Error</div>
                        <div className="text-xs font-bold font-mono text-slate-900 tabular-nums mt-1.5">
                          MAE ${regressionSummary.mae.toFixed(1)} · RMSE ${regressionSummary.rmse.toFixed(1)}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
                      <div className="lg:col-span-8 h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <ScatterChart>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                            <XAxis
                              type="number"
                              dataKey="x"
                              name={regXMetric === 'marketingSpendUsd' ? 'Spend ($)' : 'Duration (s)'}
                              tick={{ fontSize: 11 }}
                            />
                            <YAxis
                              type="number"
                              dataKey="y"
                              name="Order Value ($)"
                              tick={{ fontSize: 11 }}
                            />
                            <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                            <Legend wrapperStyle={{ fontSize: 12 }} />
                            <Scatter
                              name="Observed Sessions"
                              data={regressionSummary.scatterData}
                              fill="#7c3aed"
                            />
                          </ScatterChart>
                        </ResponsiveContainer>
                      </div>
                      <div className="lg:col-span-4 p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
                        <div className="text-xs font-bold text-slate-900">
                          Point Forecast Simulator
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-600 mb-1">
                            Enter {regXMetric === 'marketingSpendUsd' ? 'Marketing Spend ($)' : 'Session Duration (sec)'}
                          </label>
                          <input
                            type="number"
                            value={predictSpendInput}
                            onChange={(e) => setPredictSpendInput(Number(e.target.value) || 0)}
                            className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg bg-white"
                          />
                        </div>
                        <div className="pt-2 border-t border-slate-200">
                          <div className="text-[11px] text-slate-500">Predicted Order Value (ŷ)</div>
                          <div className="text-2xl font-bold font-mono text-violet-700 tabular-nums mt-0.5">
                            ${regressionSummary.predictedY.toFixed(2)}
                          </div>
                        </div>
                      </div>
                    </div>
                  </section>
                )}
              </div>
            )}

            {/* TAB 3: Interactive Quiz */}
            {activeTab === 'quiz' && (
              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
                {!linkedQuiz || activeQuizQuestions.length === 0 ? (
                  <EmptyState
                    icon={ClipboardCheck}
                    title="No Quiz Available for This Module"
                    description="Your instructor has not added questions to this module quiz yet."
                  />
                ) : (
                  <>
                    <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200">
                      <div>
                        <div className="text-xs font-mono text-slate-500 mb-1">
                          Module {activeModule.weekNumber} Quiz · Pass {linkedQuiz.passingPercentage}%
                        </div>
                        <h3 className="text-lg font-bold text-slate-900">{linkedQuiz.title}</h3>
                        <p className="text-xs text-slate-600 mt-1">{linkedQuiz.description}</p>
                      </div>
                      <div className="flex items-center gap-2 text-xs font-mono text-slate-600 tabular-nums">
                        <Clock className="w-3.5 h-3.5" />
                        {linkedQuiz.durationMinutes} mins suggested
                      </div>
                    </div>

                    {latestQuizResult && latestQuizResult.quizId === linkedQuiz.id ? (
                      <div className="space-y-5">
                        <div
                          className={`p-5 rounded-xl border ${
                            latestQuizResult.passed
                              ? 'bg-emerald-50 border-emerald-200'
                              : 'bg-amber-50 border-amber-200'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-4">
                            <div>
                              <div className="text-xs font-semibold text-slate-700">
                                {latestQuizResult.passed ? 'Quiz Passed' : 'Keep Practicing'}
                              </div>
                              <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-0.5">
                                {latestQuizResult.score} / {latestQuizResult.totalPoints} pts (
                                {latestQuizResult.percentage}%)
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setLatestQuizResult(null);
                                setQuizAnswers({});
                                quizStartRef.current = Date.now();
                              }}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              Retake Quiz
                            </button>
                          </div>
                        </div>

                        <div className="space-y-3">
                          {activeQuizQuestions.map((qq, idx) => {
                            const chosen = latestQuizResult.answers[idx];
                            const isCorrect = chosen === qq.correctIndex;
                            return (
                              <div
                                key={qq.id}
                                className="p-4 border border-slate-200 rounded-lg space-y-1.5"
                              >
                                <div className="flex items-center justify-between gap-2 text-xs">
                                  <span className="font-mono text-slate-500">Question {idx + 1}</span>
                                  <span
                                    className={`font-semibold ${
                                      isCorrect ? 'text-emerald-700' : 'text-rose-700'
                                    }`}
                                  >
                                    {isCorrect ? 'Correct' : 'Incorrect'}
                                  </span>
                                </div>
                                <div className="text-sm font-semibold text-slate-900">
                                  {qq.prompt}
                                </div>
                                <div className="text-xs text-slate-600">
                                  Your answer:{' '}
                                  <strong>
                                    {chosen >= 0 ? qq.options[chosen] : 'Not answered'}
                                  </strong>{' '}
                                  · Correct answer:{' '}
                                  <strong className="text-emerald-700">
                                    {qq.options[qq.correctIndex]}
                                  </strong>
                                </div>
                                {qq.explanation && (
                                  <p className="text-xs text-slate-500 pt-1">{qq.explanation}</p>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <form onSubmit={handleQuizSubmit} className="space-y-5">
                        {activeQuizQuestions.map((qq, idx) => (
                          <div
                            key={qq.id}
                            className="p-4 border border-slate-200 rounded-lg space-y-3"
                          >
                            <div className="flex items-center justify-between text-xs text-slate-500">
                              <span className="font-mono">Question {idx + 1}</span>
                              <span className="font-mono tabular-nums">{qq.points} pts</span>
                            </div>
                            <div className="text-sm font-semibold text-slate-900">{qq.prompt}</div>
                            <div className="space-y-2">
                              {qq.options.map((opt, optIdx) => {
                                const selected = quizAnswers[qq.id] === optIdx;
                                return (
                                  <label
                                    key={optIdx}
                                    className={`flex items-center gap-3 p-2.5 rounded-lg border text-xs sm:text-sm cursor-pointer transition-colors ${
                                      selected
                                        ? 'border-violet-600 bg-violet-50/70 text-slate-900 font-medium'
                                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                                    }`}
                                  >
                                    <input
                                      type="radio"
                                      name={`stats_quiz_${qq.id}`}
                                      checked={selected}
                                      onChange={() =>
                                        setQuizAnswers((prev) => ({
                                          ...prev,
                                          [qq.id]: optIdx,
                                        }))
                                      }
                                    />
                                    <span>{opt}</span>
                                  </label>
                                );
                              })}
                            </div>
                          </div>
                        ))}

                        <button
                          type="submit"
                          disabled={submittingQuiz}
                          className="px-5 py-2.5 text-sm font-semibold text-white bg-violet-600 hover:bg-violet-700 disabled:opacity-60 rounded-lg transition-colors"
                        >
                          {submittingQuiz ? 'Scoring Quiz...' : 'Submit Module Quiz'}
                        </button>
                      </form>
                    )}

                    {quizHistory.length > 0 && (
                      <div className="pt-4 border-t border-slate-200">
                        <div className="text-xs font-semibold text-slate-700 mb-2">
                          Past Attempts ({quizHistory.length})
                        </div>
                        <div className="space-y-1.5">
                          {quizHistory.map((att) => (
                            <div
                              key={att.id}
                              className="flex items-center justify-between text-xs text-slate-600 py-1.5 border-b border-slate-100 last:border-0 tabular-nums"
                            >
                              <span>
                                Score: <strong>{att.score}/{att.totalPoints}</strong> (
                                {att.percentage}%)
                              </span>
                              <span
                                className={`font-semibold ${
                                  att.passed ? 'text-emerald-700' : 'text-amber-700'
                                }`}
                              >
                                {att.passed ? 'Passed' : 'Needs Review'}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </section>
            )}

            {/* TAB 4: Assignment & Portfolio Projects */}
            {activeTab === 'assignment' && (
              <div className="space-y-6">
                {moduleAssignments.length > 1 && (
                  <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs font-semibold text-slate-700">
                      Module &amp; Chapter Assignments ({moduleAssignments.length})
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {moduleAssignments.map((asgn, idx) => {
                        const sub = assignmentSubmissions.find((s) => s.assignmentId === asgn.id);
                        const isActive = linkedAssignment?.id === asgn.id;
                        return (
                          <button
                            key={asgn.id}
                            type="button"
                            onClick={() => {
                              setSelectedAssignmentId(asgn.id);
                              setUploadFile(null);
                              setAssignmentNotes(sub?.notes || '');
                              setErrorMsg('');
                              setStatusNotice('');
                            }}
                            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors text-left ${
                              isActive
                                ? 'bg-violet-600 text-white border-violet-600'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            {asgn.assignmentScope === 'chapter'
                              ? `Chapter Task ${idx + 1}: `
                              : `Lab ${idx + 1}: `}
                            {asgn.title}
                            {sub?.status === 'Evaluated' ? ' ✓' : ''}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {linkedAssignment ? (
                  <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                    <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1 tabular-nums">
                          <span className="font-mono font-semibold text-violet-700">
                            {linkedAssignment.assignmentScope === 'chapter' || linkedAssignment.lessonId
                              ? `Chapter-wise${linkedAssignment.lessonTitle ? ` · ${linkedAssignment.lessonTitle}` : ''}`
                              : 'Module-wise Statistics Assignment'}
                          </span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" />
                            Due {linkedAssignment.dueDate}
                          </span>
                          <span>·</span>
                          <span>{linkedAssignment.maxMarks} Marks</span>
                        </div>
                        <h3 className="text-lg font-bold text-slate-900">
                          {linkedAssignment.title}
                        </h3>
                      </div>
                      <StatusTag status={linkedSubmission?.status || 'Not Started'} />
                    </div>

                    <p className="text-sm text-slate-700 leading-relaxed">
                      {linkedAssignment.instructions}
                    </p>

                    {linkedAssignment.tasks.length > 0 && (
                      <div>
                        <div className="text-xs font-semibold text-slate-900 mb-2">
                          Required Checklist
                        </div>
                        <ul className="space-y-1.5 text-xs text-slate-700">
                          {linkedAssignment.tasks.map((t, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <span className="font-mono text-violet-600">{idx + 1}.</span>
                              <span>{t}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {linkedAssignmentFiles.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2">
                        {linkedAssignmentFiles.map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => downloadPortalFile(f.fileUrl, f.fileName)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md"
                          >
                            <Download className="w-3.5 h-3.5" />
                            Download {f.fileName}
                          </button>
                        ))}
                      </div>
                    )}

                    {linkedEvaluation && (
                      <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 space-y-1">
                        <div className="text-xs font-semibold text-emerald-900 tabular-nums">
                          Instructor Evaluation: {linkedEvaluation.marks} /{' '}
                          {linkedEvaluation.maxMarks} Marks ({linkedEvaluation.decision})
                        </div>
                        {linkedEvaluation.feedback && (
                          <p className="text-xs text-emerald-800">{linkedEvaluation.feedback}</p>
                        )}
                      </div>
                    )}

                    {linkedSubmission && <SubmissionHistoryTimeline submission={linkedSubmission} />}

                    {linkedAssignment.submissionsEnabled &&
                      linkedSubmission?.status !== 'Evaluated' && (
                        <form
                          onSubmit={handleAssignmentSubmit}
                          className="pt-4 border-t border-slate-200 space-y-4"
                        >
                          <div className="text-xs font-semibold text-slate-900">
                            {linkedSubmission ? 'Update Your Submission' : 'Submit Assignment Work'}
                          </div>

                          <label className="flex items-center gap-2 p-3 border border-dashed border-slate-300 rounded-lg text-xs text-slate-700 cursor-pointer hover:border-violet-500">
                            <FileUp className="w-4 h-4 text-violet-600" />
                            <span>
                              {uploadFile
                                ? uploadFile.name
                                : linkedSubmission?.fileName
                                  ? `Current file: ${linkedSubmission.fileName} (click to replace)`
                                  : 'Upload .xlsx, .csv, .ipynb, .py, .pdf, or summary report'}
                            </span>
                            <input
                              type="file"
                              accept=".xlsx,.xls,.csv,.ipynb,.py,.pdf,.txt,.png,.jpg"
                              className="hidden"
                              onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                            />
                          </label>

                          <textarea
                            rows={3}
                            value={assignmentNotes}
                            onChange={(e) => setAssignmentNotes(e.target.value)}
                            placeholder="Summarize your p-values, confidence intervals, outlier decisions, or OLS regression takeaways..."
                            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                          />

                          <button
                            type="submit"
                            disabled={
                              submittingAssignment ||
                              (!uploadFile && !assignmentNotes.trim() && !linkedSubmission)
                            }
                            className="px-5 py-2.5 text-sm font-semibold text-white bg-violet-600 hover:bg-violet-700 disabled:opacity-50 rounded-lg transition-colors"
                          >
                            {submittingAssignment ? 'Submitting...' : 'Submit Assignment'}
                          </button>
                        </form>
                      )}
                  </section>
                ) : null}

                {statsProjects.length > 0 && (
                  <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-base font-bold text-slate-900">
                          4 Practical Statistics Portfolio Projects
                        </h3>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Download starter experiment datasets and submit finished statistical reports in the Projects tab.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={onOpenProjects}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg"
                      >
                        Go to Projects Tab
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {statsProjects.map((proj) => (
                        <div
                          key={proj.id}
                          className="p-4 border border-slate-200 rounded-lg flex flex-col justify-between gap-3"
                        >
                          <div>
                            <div className="text-[11px] font-mono text-slate-500 tabular-nums mb-1">
                              {proj.maxMarks} marks · Due {proj.dueDate}
                            </div>
                            <h4 className="text-sm font-bold text-slate-900">{proj.title}</h4>
                            <p className="text-xs text-slate-600 mt-1 line-clamp-3">
                              {proj.description}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                            {proj.datasetUrl && (
                              <button
                                type="button"
                                onClick={() =>
                                  downloadPortalFile(proj.datasetUrl, proj.datasetName)
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-violet-900 bg-violet-50 hover:bg-violet-100 rounded-md"
                              >
                                <Download className="w-3.5 h-3.5" />
                                {proj.datasetName}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={onOpenProjects}
                              className="px-2.5 py-1.5 text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-md"
                            >
                              Submit Project
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            )}

            <ModuleStepBar
              modules={statsModules}
              activeModuleId={activeModule.id}
              accentColor="violet"
              onSelectModule={(targetModuleId) => {
                if (
                  sectionFilter !== 'All' &&
                  !visibleModules.some((m) => m.id === targetModuleId)
                ) {
                  setSectionFilter('All');
                }
                setSelectedModuleId(targetModuleId);
                setSelectedLessonId('');
                setActiveTab('tutorial');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onBackToDashboard={onBackToDashboard}
              onOpenProjects={onOpenProjects}
            />
          </div>
        )}
      </div>
    </div>
  );
}
