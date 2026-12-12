import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BarChart2,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  ClipboardCheck,
  Clock,
  Database,
  Download,
  FileText,
  FileUp,
  Filter,
  FolderKanban,
  GitBranch,
  Layers,
  RotateCcw,
  Shield,
  Target,
  Wrench,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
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
  POWERBI_COURSE_MODULES,
  POWERBI_COURSE_PROGRAM_ID,
  PowerBISectionKey,
  getAssignmentIdForPowerBIModule,
  getQuizIdForPowerBIModule,
} from '../../lib/powerBICourseData';
import { downloadPortalFile, uploadPortalFile } from '../../lib/fileUpload';
import { LessonMarkdownRenderer } from '../ui/LessonMarkdownRenderer';
import { EmptyState, StatusTag, SubmissionHistoryTimeline } from '../ui/PortalPrimitives';
import { LessonNotesPanel } from './LessonNotesPanel';
import { ModuleStepBar } from './ModuleStepBar';

interface StudentPowerBICourseViewProps {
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
type SectionFilter = 'All' | PowerBISectionKey;
type LabMode = 'power_query' | 'data_model' | 'dax_dashboard';

interface ExecutiveKpiRow {
  date: string;
  month: string;
  quarter: string;
  region: 'North' | 'South' | 'East' | 'West';
  category: 'Enterprise SaaS' | 'Add-On' | 'Integration' | 'Compliance';
  product: string;
  unitsSold: number;
  grossRevenue: number;
  discountAmount: number;
  cogs: number;
  targetRevenue: number;
}

const EXECUTIVE_KPI_DATA: ExecutiveKpiRow[] = [
  {
    date: '2026-01-10',
    month: '2026-01',
    quarter: 'Q1',
    region: 'North',
    category: 'Enterprise SaaS',
    product: 'CloudSuite Pro',
    unitsSold: 14,
    grossRevenue: 168000,
    discountAmount: 12000,
    cogs: 52000,
    targetRevenue: 150000,
  },
  {
    date: '2026-01-18',
    month: '2026-01',
    quarter: 'Q1',
    region: 'South',
    category: 'Add-On',
    product: 'Analytics Add-On',
    unitsSold: 42,
    grossRevenue: 84000,
    discountAmount: 6000,
    cogs: 29000,
    targetRevenue: 80000,
  },
  {
    date: '2026-01-25',
    month: '2026-01',
    quarter: 'Q1',
    region: 'East',
    category: 'Integration',
    product: 'DataConnector Hub',
    unitsSold: 28,
    grossRevenue: 112000,
    discountAmount: 8400,
    cogs: 41000,
    targetRevenue: 115000,
  },
  {
    date: '2026-02-06',
    month: '2026-02',
    quarter: 'Q1',
    region: 'West',
    category: 'Enterprise SaaS',
    product: 'CloudSuite Pro',
    unitsSold: 18,
    grossRevenue: 216000,
    discountAmount: 16000,
    cogs: 64000,
    targetRevenue: 195000,
  },
  {
    date: '2026-02-14',
    month: '2026-02',
    quarter: 'Q1',
    region: 'North',
    category: 'Compliance',
    product: 'Security Shield',
    unitsSold: 22,
    grossRevenue: 132000,
    discountAmount: 9000,
    cogs: 44000,
    targetRevenue: 125000,
  },
  {
    date: '2026-02-22',
    month: '2026-02',
    quarter: 'Q1',
    region: 'South',
    category: 'Enterprise SaaS',
    product: 'CloudSuite Pro',
    unitsSold: 16,
    grossRevenue: 192000,
    discountAmount: 14500,
    cogs: 58000,
    targetRevenue: 185000,
  },
  {
    date: '2026-03-05',
    month: '2026-03',
    quarter: 'Q1',
    region: 'East',
    category: 'Enterprise SaaS',
    product: 'CloudSuite Pro',
    unitsSold: 20,
    grossRevenue: 240000,
    discountAmount: 18000,
    cogs: 72000,
    targetRevenue: 225000,
  },
  {
    date: '2026-03-14',
    month: '2026-03',
    quarter: 'Q1',
    region: 'West',
    category: 'Add-On',
    product: 'Analytics Add-On',
    unitsSold: 55,
    grossRevenue: 110000,
    discountAmount: 7500,
    cogs: 36000,
    targetRevenue: 105000,
  },
  {
    date: '2026-03-21',
    month: '2026-03',
    quarter: 'Q1',
    region: 'North',
    category: 'Integration',
    product: 'DataConnector Hub',
    unitsSold: 34,
    grossRevenue: 136000,
    discountAmount: 9500,
    cogs: 48000,
    targetRevenue: 130000,
  },
  {
    date: '2026-03-27',
    month: '2026-03',
    quarter: 'Q1',
    region: 'South',
    category: 'Compliance',
    product: 'Security Shield',
    unitsSold: 26,
    grossRevenue: 156000,
    discountAmount: 11000,
    cogs: 51000,
    targetRevenue: 150000,
  },
];

interface DirtyOrderRow {
  c1: string;
  c2: string;
  c3: string;
  c4: string;
  c5: string;
}

const RAW_DIRTY_ROWS: DirtyOrderRow[] = [
  { c1: 'Report Title: Q1 Raw Orders Export', c2: '', c3: '', c4: '', c5: '' },
  { c1: 'Generated On: 2026-04-01', c2: '', c3: '', c4: '', c5: '' },
  {
    c1: 'Order_ID',
    c2: 'Customer_Region_City',
    c3: 'Order_Date',
    c4: 'Gross_Amount_Text',
    c5: 'Discount_Pct',
  },
  { c1: 'ORD-501', c2: '  north - Chicago ', c3: '2026/01/08', c4: '"$24,000"', c5: '10%' },
  { c1: 'ORD-502', c2: 'SOUTH - Austin', c3: '01-14-2026', c4: '"$18,500"', c5: '5%' },
  { c1: 'ORD-502', c2: 'SOUTH - Austin', c3: '01-14-2026', c4: '"$18,500"', c5: '5%' },
  { c1: 'ORD-503', c2: '  east - New York', c3: '2026-02-03', c4: '"$31,200"', c5: '0%' },
  { c1: 'ORD-504', c2: 'West - Seattle', c3: '2026-02-19', c4: 'null', c5: '8%' },
  { c1: 'ORD-505', c2: 'North - Toronto', c3: '2026-03-04', c4: '"$27,600"', c5: '12%' },
];

interface DaxPreset {
  id: string;
  label: string;
  formula: string;
  description: string;
}

const DAX_PRESETS: DaxPreset[] = [
  {
    id: 'net_sales',
    label: 'Net Sales',
    formula: 'Net Sales = SUMX(Fact_Sales, Fact_Sales[Gross_Revenue] - Fact_Sales[Discount_Amount])',
    description: 'Iterates row-by-row to subtract discounts from gross revenue inside active slicer context.',
  },
  {
    id: 'gross_profit',
    label: 'Gross Profit',
    formula: 'Gross Profit = [Net Sales] - SUM(Fact_Sales[COGS])',
    description: 'Reuses the Net Sales measure minus Cost of Goods Sold.',
  },
  {
    id: 'gross_margin',
    label: 'Gross Margin %',
    formula: 'Gross Margin % = DIVIDE([Gross Profit], [Net Sales], 0)',
    description: 'Safe division returning 0 instead of Infinity when filtered slice has zero sales.',
  },
  {
    id: 'north_calc',
    label: 'CALCULATE North Sales',
    formula: 'North Sales = CALCULATE([Net Sales], Dim_Store[Region] = "North")',
    description: 'Overrides the Region filter context to force evaluation on North only.',
  },
  {
    id: 'regional_share',
    label: 'Regional Share % (REMOVEFILTERS)',
    formula:
      'Regional Share % = DIVIDE([Net Sales], CALCULATE([Net Sales], REMOVEFILTERS(Dim_Store[Region])), 0)',
    description: 'Divides current filtered Net Sales by all-region Net Sales (respecting Month/Category slicers).',
  },
  {
    id: 'target_attain',
    label: 'Target Attainment %',
    formula: 'Target Attainment % = DIVIDE([Net Sales], SUM(Fact_Sales[Target_Revenue]), 0)',
    description: 'Compares Net Sales against Target Revenue; >100% indicates quota beat.',
  },
  {
    id: 'distinct_products',
    label: 'DISTINCTCOUNT(Product)',
    formula: 'Active Products = DISTINCTCOUNT(Fact_Sales[Product])',
    description: 'Counts unique products sold within the currently active slicer selection.',
  },
];

function getDefaultLabModeForModule(moduleId: string): LabMode {
  if (moduleId === 'pbi_mod_01' || moduleId === 'pbi_mod_02' || moduleId === 'pbi_mod_03') {
    return 'power_query';
  }
  if (moduleId === 'pbi_mod_04') {
    return 'data_model';
  }
  return 'dax_dashboard';
}

function formatUsd(val: number): string {
  return `$${Math.round(val).toLocaleString('en-US')}`;
}

function evaluateDaxFormula(
  formulaInput: string,
  filteredRows: ExecutiveKpiRow[],
  nonRegionFilteredRows: ExecutiveKpiRow[]
): { label: string; formatted: string; explanation: string } {
  const normalized = formulaInput.toLowerCase();

  const calcMetrics = (rows: ExecutiveKpiRow[]) => {
    const gross = rows.reduce((s, r) => s + r.grossRevenue, 0);
    const discount = rows.reduce((s, r) => s + r.discountAmount, 0);
    const net = gross - discount;
    const cogs = rows.reduce((s, r) => s + r.cogs, 0);
    const profit = net - cogs;
    const target = rows.reduce((s, r) => s + r.targetRevenue, 0);
    const units = rows.reduce((s, r) => s + r.unitsSold, 0);
    return { gross, discount, net, cogs, profit, target, units };
  };

  const m = calcMetrics(filteredRows);

  if (normalized.includes('removefilters') || normalized.includes('regional share') || normalized.includes('all(')) {
    const allReg = calcMetrics(nonRegionFilteredRows);
    const share = allReg.net > 0 ? (m.net / allReg.net) * 100 : 0;
    return {
      label: 'Regional Share %',
      formatted: `${share.toFixed(1)}%`,
      explanation: `${formatUsd(m.net)} filtered Net Sales ÷ ${formatUsd(allReg.net)} all-region Net Sales.`,
    };
  }

  if (normalized.includes('calculate') && normalized.includes('"north"')) {
    const northRows = nonRegionFilteredRows.filter((r) => r.region === 'North');
    const nm = calcMetrics(northRows);
    return {
      label: 'North Sales (CALCULATE Override)',
      formatted: formatUsd(nm.net),
      explanation: `CALCULATE forces Region = "North" (${northRows.length} rows in active Month/Category filter).`,
    };
  }

  if (normalized.includes('calculate') && normalized.includes('"south"')) {
    const southRows = nonRegionFilteredRows.filter((r) => r.region === 'South');
    const sm = calcMetrics(southRows);
    return {
      label: 'South Sales (CALCULATE Override)',
      formatted: formatUsd(sm.net),
      explanation: `CALCULATE forces Region = "South" (${southRows.length} rows in active Month/Category filter).`,
    };
  }

  if (normalized.includes('gross margin') || (normalized.includes('divide') && normalized.includes('profit'))) {
    const margin = m.net > 0 ? (m.profit / m.net) * 100 : 0;
    return {
      label: 'Gross Margin %',
      formatted: `${margin.toFixed(1)}%`,
      explanation: `DIVIDE(${formatUsd(m.profit)}, ${formatUsd(m.net)}, 0) across ${filteredRows.length} filtered rows.`,
    };
  }

  if (normalized.includes('target') || normalized.includes('attainment')) {
    const att = m.target > 0 ? (m.net / m.target) * 100 : 0;
    return {
      label: 'Target Attainment %',
      formatted: `${att.toFixed(1)}%`,
      explanation: `${formatUsd(m.net)} Net Sales vs. ${formatUsd(m.target)} Target Revenue.`,
    };
  }

  if (normalized.includes('distinctcount')) {
    const distinctProds = new Set(filteredRows.map((r) => r.product)).size;
    return {
      label: 'DISTINCTCOUNT(Product)',
      formatted: String(distinctProds),
      explanation: `Unique products found across ${filteredRows.length} filtered transaction rows.`,
    };
  }

  if (normalized.includes('countrows')) {
    return {
      label: 'COUNTROWS(Fact_Sales)',
      formatted: String(filteredRows.length),
      explanation: `Active rows visible in Fact_Sales under current slicers.`,
    };
  }

  if (normalized.includes('gross profit') || normalized.includes('[net sales] - sum(fact_sales[cogs])')) {
    return {
      label: 'Gross Profit',
      formatted: formatUsd(m.profit),
      explanation: `${formatUsd(m.net)} Net Sales − ${formatUsd(m.cogs)} COGS.`,
    };
  }

  if (normalized.includes('cogs')) {
    return {
      label: 'Total COGS',
      formatted: formatUsd(m.cogs),
      explanation: `Sum of COGS across ${filteredRows.length} active rows.`,
    };
  }

  if (normalized.includes('units')) {
    return {
      label: 'Total Units Sold',
      formatted: m.units.toLocaleString('en-US'),
      explanation: `Sum of Units_Sold across ${filteredRows.length} active rows.`,
    };
  }

  return {
    label: 'Net Sales (SUMX)',
    formatted: formatUsd(m.net),
    explanation: `Gross Revenue (${formatUsd(m.gross)}) − Discounts (${formatUsd(m.discount)}) across ${filteredRows.length} active rows.`,
  };
}

export function StudentPowerBICourseView({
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
}: StudentPowerBICourseViewProps) {
  const powerBIModules = useMemo(
    () =>
      modules
        .filter(
          (m) => m.programId === POWERBI_COURSE_PROGRAM_ID || m.id.startsWith('pbi_mod_')
        )
        .sort((a, b) => a.orderIndex - b.orderIndex || a.weekNumber - b.weekNumber),
    [modules]
  );

  const [sectionFilter, setSectionFilter] = useState<SectionFilter>('All');
  const [selectedModuleId, setSelectedModuleId] = useState<string>(
    powerBIModules[0]?.id || 'pbi_mod_01'
  );
  const [selectedLessonId, setSelectedLessonId] = useState<string>('');
  const [activeTab, setActiveTab] = useState<LessonTab>('tutorial');
  const [showObjectives, setShowObjectives] = useState(true);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Power BI Lab interactive state
  const [labMode, setLabMode] = useState<LabMode>('power_query');
  const [pqStep, setPqStep] = useState<number>(4);
  const [selectedRelation, setSelectedRelation] = useState<'date' | 'store' | 'product'>('store');
  const [regionSlicer, setRegionSlicer] = useState<string>('All');
  const [categorySlicer, setCategorySlicer] = useState<string>('All');
  const [monthSlicer, setMonthSlicer] = useState<string>('All');
  const [rlsRole, setRlsRole] = useState<'All' | 'North_Manager' | 'South_Manager'>('All');
  const [daxInput, setDaxInput] = useState<string>(DAX_PRESETS[0].formula);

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
    if (sectionFilter === 'All') return powerBIModules;
    const allowedIds = new Set(
      POWERBI_COURSE_MODULES.filter((s) => s.sectionName === sectionFilter).map((s) => s.id)
    );
    return powerBIModules.filter((m) => allowedIds.has(m.id));
  }, [powerBIModules, sectionFilter]);

  useEffect(() => {
    if (visibleModules.length > 0 && !visibleModules.some((m) => m.id === selectedModuleId)) {
      setSelectedModuleId(visibleModules[0].id);
      setSelectedLessonId('');
    }
  }, [visibleModules, selectedModuleId]);

  const activeModule =
    visibleModules.find((m) => m.id === selectedModuleId) ||
    powerBIModules.find((m) => m.id === selectedModuleId) ||
    visibleModules[0] ||
    powerBIModules[0];

  const moduleSpec = POWERBI_COURSE_MODULES.find((m) => m.id === activeModule?.id);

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

  const allPowerBILessons = useMemo(() => {
    const modIds = new Set(powerBIModules.map((m) => m.id));
    return lessons.filter((l) => modIds.has(l.moduleId));
  }, [powerBIModules, lessons]);

  const completedPowerBILessonsCount = allPowerBILessons.filter((l) =>
    completedIds.has(l.id)
  ).length;
  const completedPowerBIModulesCount = powerBIModules.filter((m) => {
    const ml = lessons.filter((l) => l.moduleId === m.id);
    return ml.length > 0 && ml.every((l) => completedIds.has(l.id));
  }).length;
  const overallPowerBIPct =
    allPowerBILessons.length > 0
      ? Math.round((completedPowerBILessonsCount / allPowerBILessons.length) * 100)
      : 0;

  const moduleResources = useMemo(
    () => resources.filter((r) => r.moduleId === activeModule?.id && r.resourceType !== 'Video'),
    [resources, activeModule]
  );

  const linkedQuiz = useMemo(() => {
    if (!activeModule) return undefined;
    const expectedId = getQuizIdForPowerBIModule(activeModule.id);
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
    const expectedId = getAssignmentIdForPowerBIModule(activeModule.id);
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

  const powerBIProjects = useMemo(
    () =>
      projects.filter(
        (p) =>
          p.id.startsWith('proj_pbi_') ||
          (p.tools.length === 1 && p.tools[0] === 'Power BI')
      ),
    [projects]
  );

  // Filtered dataset for Power BI DAX & Dashboard Lab
  const nonRegionFilteredRows = useMemo(() => {
    return EXECUTIVE_KPI_DATA.filter((r) => {
      if (categorySlicer !== 'All' && r.category !== categorySlicer) return false;
      if (monthSlicer !== 'All' && r.month !== monthSlicer) return false;
      if (rlsRole === 'North_Manager' && r.region !== 'North') return false;
      if (rlsRole === 'South_Manager' && r.region !== 'South') return false;
      return true;
    });
  }, [categorySlicer, monthSlicer, rlsRole]);

  const filteredKpiRows = useMemo(() => {
    return nonRegionFilteredRows.filter((r) => {
      if (regionSlicer !== 'All' && r.region !== regionSlicer) return false;
      return true;
    });
  }, [nonRegionFilteredRows, regionSlicer]);

  const dashboardMetrics = useMemo(() => {
    const gross = filteredKpiRows.reduce((s, r) => s + r.grossRevenue, 0);
    const discount = filteredKpiRows.reduce((s, r) => s + r.discountAmount, 0);
    const netRevenue = gross - discount;
    const cogs = filteredKpiRows.reduce((s, r) => s + r.cogs, 0);
    const grossProfit = netRevenue - cogs;
    const targetRevenue = filteredKpiRows.reduce((s, r) => s + r.targetRevenue, 0);
    const grossMarginPct = netRevenue > 0 ? (grossProfit / netRevenue) * 100 : 0;
    const targetAttainmentPct = targetRevenue > 0 ? (netRevenue / targetRevenue) * 100 : 0;

    const byRegion = (['North', 'South', 'East', 'West'] as const).map((reg) => {
      const regRows = filteredKpiRows.filter((r) => r.region === reg);
      const regNet = regRows.reduce((s, r) => s + (r.grossRevenue - r.discountAmount), 0);
      const regCogs = regRows.reduce((s, r) => s + r.cogs, 0);
      const regTarget = regRows.reduce((s, r) => s + r.targetRevenue, 0);
      return {
        region: reg,
        netRevenue: regNet,
        targetRevenue: regTarget,
        grossProfit: regNet - regCogs,
        attainmentPct: regTarget > 0 ? Math.round((regNet / regTarget) * 100) : 0,
      };
    });

    return {
      netRevenue,
      grossProfit,
      targetRevenue,
      grossMarginPct,
      targetAttainmentPct,
      byRegion,
    };
  }, [filteredKpiRows]);

  const daxEvaluation = useMemo(
    () => evaluateDaxFormula(daxInput, filteredKpiRows, nonRegionFilteredRows),
    [daxInput, filteredKpiRows, nonRegionFilteredRows]
  );

  // Power Query step preview rows
  const pqPreview = useMemo(() => {
    if (pqStep === 0) {
      return {
        mCode: 'Source = Csv.Document(File.Contents("powerbi_dirty_orders_import.csv"))',
        headers: ['Column1', 'Column2', 'Column3', 'Column4', 'Column5'],
        rows: RAW_DIRTY_ROWS.map((r) => [r.c1, r.c2, r.c3, r.c4, r.c5]),
      };
    }
    if (pqStep === 1) {
      return {
        mCode:
          'Promoted = Table.PromoteHeaders(Table.Skip(Source, 2), [PromoteAllScalars=true])',
        headers: [
          'Order_ID',
          'Customer_Region_City',
          'Order_Date',
          'Gross_Amount_Text',
          'Discount_Pct',
        ],
        rows: RAW_DIRTY_ROWS.slice(3).map((r) => [r.c1, r.c2, r.c3, r.c4, r.c5]),
      };
    }
    if (pqStep === 2) {
      const deduped = RAW_DIRTY_ROWS.slice(3).filter((r, idx, arr) => {
        return arr.findIndex((x) => x.c1 === r.c1) === idx;
      });
      return {
        mCode: 'Deduplicated = Table.Distinct(Promoted, {"Order_ID"})',
        headers: [
          'Order_ID',
          'Customer_Region_City',
          'Order_Date',
          'Gross_Amount_Text',
          'Discount_Pct',
        ],
        rows: deduped.map((r) => [r.c1, r.c2, r.c3, r.c4, r.c5]),
      };
    }
    if (pqStep === 3) {
      const deduped = RAW_DIRTY_ROWS.slice(3).filter((r, idx, arr) => {
        return arr.findIndex((x) => x.c1 === r.c1) === idx;
      });
      return {
        mCode:
          'SplitTrim = Table.TransformColumns(Table.SplitColumn(Deduplicated, "Customer_Region_City", Splitter.SplitTextByDelimiter("-"), {"Region", "City"}), {{"Region", each Text.Proper(Text.Trim(_))}, {"City", each Text.Trim(_)}})',
        headers: ['Order_ID', 'Region', 'City', 'Order_Date', 'Gross_Amount_Text'],
        rows: deduped.map((r) => {
          const [rawReg = '', rawCity = ''] = r.c2.split('-');
          const cleanReg =
            rawReg.trim().charAt(0).toUpperCase() + rawReg.trim().slice(1).toLowerCase();
          return [r.c1, cleanReg, rawCity.trim(), r.c3, r.c4];
        }),
      };
    }
    const deduped = RAW_DIRTY_ROWS.slice(3).filter((r, idx, arr) => {
      return arr.findIndex((x) => x.c1 === r.c1) === idx;
    });
    return {
      mCode:
        'Typed = Table.TransformColumnTypes(Table.ReplaceValue(SplitTrim, "null", "0", Replacer.ReplaceText, {"Gross_Amount_Text"}), {{"Gross_Amount_USD", type number}, {"Order_Date", type date}})',
      headers: ['Order_ID', 'Region', 'City', 'Order_Date (Date)', 'Gross_Amount_USD (Number)'],
      rows: deduped.map((r) => {
        const [rawReg = '', rawCity = ''] = r.c2.split('-');
        const cleanReg =
          rawReg.trim().charAt(0).toUpperCase() + rawReg.trim().slice(1).toLowerCase();
        const isoDate =
          r.c3 === '01-14-2026' ? '2026-01-14' : r.c3.replace(/\//g, '-');
        const numericAmt = r.c4 === 'null' ? '$0' : r.c4.replace(/"/g, '');
        return [r.c1, cleanReg, rawCity.trim(), isoDate, numericAmt];
      }),
    };
  }, [pqStep]);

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
        if (answers[idx] === qq.correctIndex) {
          score += qq.points;
        }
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
      let fileName = linkedSubmission?.fileName || 'powerbi_solution_notes.txt';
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

  if (powerBIModules.length === 0) {
    return (
      <EmptyState
        icon={BarChart2}
        title="Power BI Course Not Yet Available"
        description="Your administrator has not published the 8-module Power BI Training Course yet."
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
              <span className="font-mono font-semibold text-amber-700">
                POWER BI TRAINING COURSE
              </span>
              <span aria-hidden="true">·</span>
              <span>Beginner to Advanced</span>
              <span aria-hidden="true">·</span>
              <span>Suggested Duration: 2 Weeks (14 Days)</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              8-Module Microsoft Power BI for Data Analysts
            </h1>
            <p className="text-sm text-slate-600 mt-1 max-w-3xl">
              Master Data Import, Power Query ETL, Star Schema Data Modeling (DAX), and Executive
              Dashboard Visualization with hands-on datasets, quizzes, and 4 portfolio projects.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                downloadPortalFile(
                  '/api/datasets/powerbi-executive-kpis',
                  'powerbi_executive_kpis.csv'
                )
              }
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-amber-900 bg-amber-50 border border-amber-200 hover:bg-amber-100 rounded-lg transition-colors"
            >
              <Download className="w-4 h-4" />
              Executive KPIs CSV
            </button>
            <button
              type="button"
              onClick={() =>
                downloadPortalFile(
                  '/api/datasets/powerbi-dax-cheatsheet',
                  'powerbi_dax_and_m_reference.txt'
                )
              }
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
            >
              <FileText className="w-4 h-4" />
              DAX &amp; M Guide (.txt)
            </button>
            <button
              type="button"
              onClick={onOpenProjects}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
            >
              <FolderKanban className="w-4 h-4" />
              Power BI Projects
            </button>
          </div>
        </div>

        {/* 4 Pillar Section Filters */}
        <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                'All',
                'Data Import',
                'Power Query',
                'Data Modeling (DAX)',
                'Dashboard Visualization',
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
                {completedPowerBIModulesCount}/{powerBIModules.length}
              </strong>
            </span>
            <span>
              Lessons:{' '}
              <strong className="text-slate-900 font-mono">
                {completedPowerBILessonsCount}/{allPowerBILessons.length}
              </strong>
            </span>
            <span className="font-mono font-semibold text-amber-800">
              {overallPowerBIPct}% Complete
            </span>
          </div>
        </div>

        <div className="mt-3 w-full h-2 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-amber-600 rounded-full transition-all"
            style={{ width: `${overallPowerBIPct}%` }}
          />
        </div>
      </header>

      {/* Main Layout: 8-Module Navigation Rail + Interactive Lesson Area */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Module Rail */}
        <aside className="lg:col-span-4 xl:col-span-3 bg-white border border-slate-200 rounded-xl overflow-hidden lg:sticky lg:top-20">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <div className="text-xs font-semibold text-slate-900">
              Power BI Modules ({visibleModules.length})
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
              const spec = POWERBI_COURSE_MODULES.find((s) => s.id === mod.id);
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
                          isSelected ? 'text-amber-700' : 'text-slate-500'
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
                                ? 'bg-amber-600 text-white font-semibold'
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
                                  lesActive ? 'text-amber-100' : 'text-slate-300'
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

        {/* Right Interactive Lesson Area */}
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

            {/* Module & Lesson Header Card */}
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
                    <span className="font-mono font-semibold text-amber-700">
                      Module {activeModule.weekNumber} of {powerBIModules.length}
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

              {/* Learning Objectives & Step-by-Step Exercise Toggle */}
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
                        <Target className="w-3.5 h-3.5 text-amber-600" />
                        Learning Objectives
                      </h3>
                      <ul className="space-y-1.5 text-xs text-slate-700">
                        {activeModule.objectives.map((obj, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="text-amber-600 font-mono">·</span>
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
                          className="mt-3 inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-amber-900 bg-amber-50 border border-amber-200 hover:bg-amber-100 rounded-md"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Download {moduleSpec.sampleDatasetName}
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Interactive Section Tabs */}
              <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-2">
                {(
                  [
                    { id: 'tutorial', label: 'Written Tutorial', icon: BookOpen },
                    { id: 'lab', label: 'Power Query, DAX & BI Lab', icon: BarChart2 },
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

            {/* TAB 1: Written Tutorial + Downloadable Materials */}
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
                      Downloadable Learning Materials &amp; Datasets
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

            {/* TAB 2: Interactive Power Query, Star Schema & DAX Dashboard Lab */}
            {activeTab === 'lab' && (
              <div className="space-y-5">
                <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-slate-900 mb-1">
                      Guided Practice Exercise · {activeModule.title}
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {activeModule.practicalExercise}
                    </p>
                  </div>
                  <div className="inline-flex p-1 bg-slate-100 border border-slate-200 rounded-lg shrink-0">
                    {(
                      [
                        { id: 'power_query', label: 'Power Query ETL', icon: Layers },
                        { id: 'data_model', label: 'Star Schema', icon: GitBranch },
                        { id: 'dax_dashboard', label: 'DAX & Dashboard', icon: BarChart2 },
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

                {/* LAB VIEW A: Power Query Applied Steps Simulator */}
                {labMode === 'power_query' && (
                  <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">
                          Power Query Applied Steps Simulator (powerbi_dirty_orders_import.csv)
                        </h3>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Click each step in Applied Steps to see how Power Query transforms dirty
                          CSV exports and updates the underlying M formula.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          downloadPortalFile(
                            '/api/datasets/powerbi-dirty-orders',
                            'powerbi_dirty_orders_import.csv'
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-900 bg-amber-50 border border-amber-200 hover:bg-amber-100 rounded-md"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download Raw CSV
                      </button>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                      <div className="lg:col-span-4 border border-slate-200 rounded-lg overflow-hidden">
                        <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-900">
                          Query Settings · Applied Steps
                        </div>
                        <div className="divide-y divide-slate-100">
                          {[
                            { step: 0, name: '0. Source (Raw CSV Import)' },
                            { step: 1, name: '1. Skip 2 Rows & Promote Headers' },
                            { step: 2, name: '2. Remove Duplicate Order_ID' },
                            { step: 3, name: '3. Split Region-City & Trim/Proper' },
                            { step: 4, name: '4. Clean Currency, Nulls & Dates' },
                          ].map((item) => (
                            <button
                              key={item.step}
                              type="button"
                              onClick={() => setPqStep(item.step)}
                              className={`w-full text-left px-3.5 py-2.5 text-xs font-medium transition-colors ${
                                pqStep === item.step
                                  ? 'bg-amber-50 text-amber-900 font-semibold'
                                  : 'bg-white text-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              {item.name}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="lg:col-span-8 space-y-4 min-w-0">
                        <div className="p-3 bg-slate-900 text-slate-100 rounded-lg font-mono text-xs overflow-x-auto">
                          <span className="text-amber-400 mr-2">fx</span>
                          {pqPreview.mCode}
                        </div>

                        <div className="border border-slate-200 rounded-lg overflow-x-auto">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead className="bg-slate-50 border-b border-slate-200">
                              <tr>
                                {pqPreview.headers.map((h) => (
                                  <th
                                    key={h}
                                    className="px-3 py-2 font-semibold text-slate-700 whitespace-nowrap"
                                  >
                                    {h}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 font-mono">
                              {pqPreview.rows.map((row, rIdx) => (
                                <tr key={rIdx} className="hover:bg-slate-50">
                                  {row.map((cell, cIdx) => (
                                    <td
                                      key={cIdx}
                                      className="px-3 py-2 text-slate-700 whitespace-nowrap"
                                    >
                                      {cell || '—'}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  </section>
                )}

                {/* LAB VIEW B: Star Schema Data Modeling View */}
                {labMode === 'data_model' && (
                  <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                    <div className="pb-4 border-b border-slate-200">
                      <h3 className="text-sm font-bold text-slate-900">
                        Star Schema Model View Inspector
                      </h3>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Inspect how Dimension tables filter the central Fact_Sales table via
                        One-to-Many (1:*) single-direction relationships.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                      {/* Dimension Tables */}
                      <div className="space-y-3">
                        <button
                          type="button"
                          onClick={() => setSelectedRelation('date')}
                          className={`w-full text-left p-4 rounded-xl border transition-colors ${
                            selectedRelation === 'date'
                              ? 'border-amber-500 bg-amber-50/50'
                              : 'border-slate-200 bg-white hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs font-mono text-slate-500 mb-1">
                            <span>DIMENSION (1)</span>
                            <span>1 : * Single</span>
                          </div>
                          <div className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                            <Database className="w-3.5 h-3.5 text-amber-600" />
                            Dim_Date
                          </div>
                          <div className="text-xs text-slate-600 font-mono mt-1.5">
                            PK: Date · Month · Quarter · Year
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => setSelectedRelation('store')}
                          className={`w-full text-left p-4 rounded-xl border transition-colors ${
                            selectedRelation === 'store'
                              ? 'border-amber-500 bg-amber-50/50'
                              : 'border-slate-200 bg-white hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs font-mono text-slate-500 mb-1">
                            <span>DIMENSION (1)</span>
                            <span>1 : * Single</span>
                          </div>
                          <div className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                            <Database className="w-3.5 h-3.5 text-amber-600" />
                            Dim_Store
                          </div>
                          <div className="text-xs text-slate-600 font-mono mt-1.5">
                            PK: Region · City · Store_Manager
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => setSelectedRelation('product')}
                          className={`w-full text-left p-4 rounded-xl border transition-colors ${
                            selectedRelation === 'product'
                              ? 'border-amber-500 bg-amber-50/50'
                              : 'border-slate-200 bg-white hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs font-mono text-slate-500 mb-1">
                            <span>DIMENSION (1)</span>
                            <span>1 : * Single</span>
                          </div>
                          <div className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                            <Database className="w-3.5 h-3.5 text-amber-600" />
                            Dim_Product
                          </div>
                          <div className="text-xs text-slate-600 font-mono mt-1.5">
                            PK: Product · Category · Unit_Cost
                          </div>
                        </button>
                      </div>

                      {/* Central Fact Table */}
                      <div className="p-5 rounded-xl border-2 border-slate-900 bg-slate-50 space-y-2">
                        <div className="text-xs font-mono font-semibold text-amber-700">
                          CENTRAL FACT TABLE (*)
                        </div>
                        <div className="text-base font-bold text-slate-900">Fact_Sales</div>
                        <ul className="text-xs font-mono text-slate-700 space-y-1 pt-2 border-t border-slate-200">
                          <li>FK: Date → Dim_Date[Date]</li>
                          <li>FK: Region → Dim_Store[Region]</li>
                          <li>FK: Product → Dim_Product[Product]</li>
                          <li className="pt-1 text-slate-900 font-semibold">
                            Metrics: Units_Sold, Gross_Revenue, Discount_Amount, COGS, Target_Revenue
                          </li>
                        </ul>
                      </div>

                      {/* Active Relationship Details */}
                      <div className="p-5 rounded-xl border border-slate-200 bg-white space-y-3">
                        <div className="text-xs font-semibold text-slate-900">
                          Selected Relationship Properties
                        </div>
                        <dl className="space-y-2 text-xs">
                          <div className="flex justify-between">
                            <dt className="text-slate-500">From Table (1):</dt>
                            <dd className="font-mono font-semibold text-slate-900">
                              {selectedRelation === 'date'
                                ? 'Dim_Date[Date]'
                                : selectedRelation === 'store'
                                  ? 'Dim_Store[Region]'
                                  : 'Dim_Product[Product]'}
                            </dd>
                          </div>
                          <div className="flex justify-between">
                            <dt className="text-slate-500">To Table (*):</dt>
                            <dd className="font-mono font-semibold text-slate-900">
                              {selectedRelation === 'date'
                                ? 'Fact_Sales[Date]'
                                : selectedRelation === 'store'
                                  ? 'Fact_Sales[Region]'
                                  : 'Fact_Sales[Product]'}
                            </dd>
                          </div>
                          <div className="flex justify-between">
                            <dt className="text-slate-500">Cardinality:</dt>
                            <dd className="font-mono text-emerald-700 font-semibold">
                              One to many (1:*)
                            </dd>
                          </div>
                          <div className="flex justify-between">
                            <dt className="text-slate-500">Cross-filter:</dt>
                            <dd className="font-mono text-slate-900">Single (Dim → Fact)</dd>
                          </div>
                          <div className="flex justify-between">
                            <dt className="text-slate-500">Status:</dt>
                            <dd className="font-mono text-emerald-700 font-semibold">Active</dd>
                          </div>
                        </dl>
                      </div>
                    </div>
                  </section>
                )}

                {/* LAB VIEW C: Live DAX Evaluator & Interactive Executive Dashboard */}
                {labMode === 'dax_dashboard' && (
                  <div className="space-y-5">
                    {/* Interactive Slicers + RLS Role Preview */}
                    <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                          <Filter className="w-3.5 h-3.5 text-amber-600" />
                          Report Slicers &amp; Row-Level Security (View As Role)
                        </h3>
                        <button
                          type="button"
                          onClick={() => {
                            setRegionSlicer('All');
                            setCategorySlicer('All');
                            setMonthSlicer('All');
                            setRlsRole('All');
                          }}
                          className="text-xs font-medium text-blue-600 hover:underline"
                        >
                          Reset All Filters
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Region Slicer
                          </label>
                          <select
                            value={regionSlicer}
                            onChange={(e) => setRegionSlicer(e.target.value)}
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                          >
                            <option value="All">All Regions</option>
                            <option value="North">North</option>
                            <option value="South">South</option>
                            <option value="East">East</option>
                            <option value="West">West</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Category Slicer
                          </label>
                          <select
                            value={categorySlicer}
                            onChange={(e) => setCategorySlicer(e.target.value)}
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                          >
                            <option value="All">All Categories</option>
                            <option value="Enterprise SaaS">Enterprise SaaS</option>
                            <option value="Integration">Integration</option>
                            <option value="Compliance">Compliance</option>
                            <option value="Add-On">Add-On</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Month Slicer
                          </label>
                          <select
                            value={monthSlicer}
                            onChange={(e) => setMonthSlicer(e.target.value)}
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                          >
                            <option value="All">All Q1 Months</option>
                            <option value="2026-01">2026-01 (Jan)</option>
                            <option value="2026-02">2026-02 (Feb)</option>
                            <option value="2026-03">2026-03 (Mar)</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1 flex items-center gap-1">
                            <Shield className="w-3 h-3 text-indigo-600" />
                            View As (RLS Role)
                          </label>
                          <select
                            value={rlsRole}
                            onChange={(e) =>
                              setRlsRole(
                                e.target.value as 'All' | 'North_Manager' | 'South_Manager'
                              )
                            }
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                          >
                            <option value="All">Executive (All Regions)</option>
                            <option value="North_Manager">
                              North_Manager ([Region]=&quot;North&quot;)
                            </option>
                            <option value="South_Manager">
                              South_Manager ([Region]=&quot;South&quot;)
                            </option>
                          </select>
                        </div>
                      </div>
                    </section>

                    {/* DAX Measure Evaluator */}
                    <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">
                          Interactive DAX Measure Evaluator
                        </h3>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Select a DAX measure preset or type your expression to see how active
                          slicers and CALCULATE() modify the Filter Context.
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {DAX_PRESETS.map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => setDaxInput(preset.formula)}
                            className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                              daxInput === preset.formula
                                ? 'bg-amber-600 text-white border-amber-600'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                        <div className="lg:col-span-8">
                          <textarea
                            rows={2}
                            value={daxInput}
                            onChange={(e) => setDaxInput(e.target.value)}
                            className="w-full h-full px-3.5 py-2.5 font-mono text-xs bg-slate-900 text-amber-200 rounded-lg border border-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-500"
                          />
                        </div>
                        <div className="lg:col-span-4 p-4 rounded-lg bg-slate-50 border border-slate-200 flex flex-col justify-center">
                          <div className="text-[11px] font-semibold text-slate-500">
                            {daxEvaluation.label}
                          </div>
                          <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-0.5">
                            {daxEvaluation.formatted}
                          </div>
                          <div className="text-[11px] text-slate-600 mt-1">
                            {daxEvaluation.explanation}
                          </div>
                        </div>
                      </div>
                    </section>

                    {/* 4 KPI Cards */}
                    <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="bg-white border border-slate-200 rounded-xl p-4">
                        <div className="text-xs text-slate-500">Net Revenue</div>
                        <div className="text-xl font-bold font-mono text-slate-900 tabular-nums mt-1">
                          {formatUsd(dashboardMetrics.netRevenue)}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
                          {filteredKpiRows.length} transactions visible
                        </div>
                      </div>
                      <div className="bg-white border border-slate-200 rounded-xl p-4">
                        <div className="text-xs text-slate-500">Gross Profit</div>
                        <div className="text-xl font-bold font-mono text-slate-900 tabular-nums mt-1">
                          {formatUsd(dashboardMetrics.grossProfit)}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-1">
                          Net Sales minus COGS
                        </div>
                      </div>
                      <div className="bg-white border border-slate-200 rounded-xl p-4">
                        <div className="text-xs text-slate-500">Gross Margin %</div>
                        <div className="text-xl font-bold font-mono text-emerald-700 tabular-nums mt-1">
                          {dashboardMetrics.grossMarginPct.toFixed(1)}%
                        </div>
                        <div className="text-[11px] text-slate-500 mt-1">
                          DIVIDE([Profit], [Net Sales])
                        </div>
                      </div>
                      <div className="bg-white border border-slate-200 rounded-xl p-4">
                        <div className="text-xs text-slate-500">Target Attainment %</div>
                        <div
                          className={`text-xl font-bold font-mono tabular-nums mt-1 ${
                            dashboardMetrics.targetAttainmentPct >= 100
                              ? 'text-emerald-700'
                              : 'text-amber-700'
                          }`}
                        >
                          {dashboardMetrics.targetAttainmentPct.toFixed(1)}%
                        </div>
                        <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
                          Target: {formatUsd(dashboardMetrics.targetRevenue)}
                        </div>
                      </div>
                    </section>

                    {/* Bar Chart + Regional Matrix */}
                    <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                      <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
                        <h4 className="text-sm font-bold text-slate-900 mb-1">
                          Regional Net Revenue vs. Target Revenue
                        </h4>
                        <p className="text-xs text-slate-500 mb-4">
                          Cross-filtered live by your active Slicers and RLS Role above.
                        </p>
                        <div className="h-64 w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={dashboardMetrics.byRegion}>
                              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                              <XAxis dataKey="region" tick={{ fontSize: 12 }} />
                              <YAxis
                                tick={{ fontSize: 11 }}
                                tickFormatter={(v) => `$${Math.round(Number(v) / 1000)}k`}
                              />
                              <Tooltip
                                formatter={(value) => formatUsd(Number(value ?? 0))}
                              />
                              <Legend wrapperStyle={{ fontSize: 12 }} />
                              <Bar
                                dataKey="netRevenue"
                                name="Net Revenue"
                                fill="#d97706"
                                radius={[4, 4, 0, 0]}
                              />
                              <Bar
                                dataKey="targetRevenue"
                                name="Target Revenue"
                                fill="#334155"
                                radius={[4, 4, 0, 0]}
                              />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </div>

                      <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5">
                        <h4 className="text-sm font-bold text-slate-900 mb-1">
                          Regional Scorecard Matrix
                        </h4>
                        <p className="text-xs text-slate-500 mb-4">
                          Attainment bars compare Net Revenue to regional quota.
                        </p>
                        <div className="divide-y divide-slate-100">
                          {dashboardMetrics.byRegion.map((row) => (
                            <div key={row.region} className="py-3 space-y-1.5">
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-semibold text-slate-900">{row.region}</span>
                                <span className="font-mono text-slate-700 tabular-nums">
                                  {formatUsd(row.netRevenue)} ({row.attainmentPct}%)
                                </span>
                              </div>
                              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${
                                    row.attainmentPct >= 100 ? 'bg-emerald-600' : 'bg-amber-600'
                                  }`}
                                  style={{ width: `${Math.min(100, row.attainmentPct)}%` }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </section>
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: Interactive Module MCQ Quiz */}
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
                                        ? 'border-amber-600 bg-amber-50/70 text-slate-900 font-medium'
                                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                                    }`}
                                  >
                                    <input
                                      type="radio"
                                      name={`pbi_quiz_${qq.id}`}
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
                          className="px-5 py-2.5 text-sm font-semibold text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-60 rounded-lg transition-colors"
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

            {/* TAB 4: Module Assignment Submission + Marks + 4 Power BI Practical Projects */}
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
                                ? 'bg-amber-600 text-white border-amber-600'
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
                          <span className="font-mono font-semibold text-indigo-700">
                            {linkedAssignment.assignmentScope === 'chapter' || linkedAssignment.lessonId
                              ? `Chapter-wise${linkedAssignment.lessonTitle ? ` · ${linkedAssignment.lessonTitle}` : ''}`
                              : 'Module-wise Power BI Assignment'}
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
                              <span className="font-mono text-indigo-600">{idx + 1}.</span>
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

                          <label className="flex items-center gap-2 p-3 border border-dashed border-slate-300 rounded-lg text-xs text-slate-700 cursor-pointer hover:border-amber-500">
                            <FileUp className="w-4 h-4 text-amber-600" />
                            <span>
                              {uploadFile
                                ? uploadFile.name
                                : linkedSubmission?.fileName
                                  ? `Current file: ${linkedSubmission.fileName} (click to replace)`
                                  : 'Upload .pbix, .pdf, .csv, or screenshot'}
                            </span>
                            <input
                              type="file"
                              accept=".pbix,.pdf,.csv,.txt,.png,.jpg,.xlsx"
                              className="hidden"
                              onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                            />
                          </label>

                          <textarea
                            rows={3}
                            value={assignmentNotes}
                            onChange={(e) => setAssignmentNotes(e.target.value)}
                            placeholder="Summarize your Power Query steps, Star Schema relationships, DAX measures, or 5 executive insights..."
                            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                          />

                          <button
                            type="submit"
                            disabled={
                              submittingAssignment ||
                              (!uploadFile && !assignmentNotes.trim() && !linkedSubmission)
                            }
                            className="px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg transition-colors"
                          >
                            {submittingAssignment ? 'Submitting...' : 'Submit Assignment'}
                          </button>
                        </form>
                      )}
                  </section>
                ) : null}

                {powerBIProjects.length > 0 && (
                  <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-base font-bold text-slate-900">
                          4 Practical Power BI Portfolio Projects
                        </h3>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Download starter datasets and submit your finished Power BI `.pbix`
                          dashboards in the Projects tab.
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
                      {powerBIProjects.map((proj) => (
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
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-amber-900 bg-amber-50 hover:bg-amber-100 rounded-md"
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
              modules={powerBIModules}
              activeModuleId={activeModule.id}
              accentColor="amber"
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
