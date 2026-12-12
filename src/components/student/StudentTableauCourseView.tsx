import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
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
  Layers,
  LayoutGrid,
  RotateCcw,
  Sliders,
  Target,
  Wrench,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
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
  TABLEAU_COURSE_MODULES,
  TABLEAU_COURSE_PROGRAM_ID,
  TableauSectionKey,
  getAssignmentIdForTableauModule,
  getQuizIdForTableauModule,
} from '../../lib/tableauCourseData';
import { downloadPortalFile, uploadPortalFile } from '../../lib/fileUpload';
import { LessonMarkdownRenderer } from '../ui/LessonMarkdownRenderer';
import { EmptyState, StatusTag, SubmissionHistoryTimeline } from '../ui/PortalPrimitives';
import { LessonNotesPanel } from './LessonNotesPanel';
import { ModuleStepBar } from './ModuleStepBar';

interface StudentTableauCourseViewProps {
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
type SectionFilter = 'All' | TableauSectionKey;
type StudioMode = 'shelf_builder' | 'calculated_lods' | 'story_dashboard';
type ShelfDimension = 'Region' | 'Category' | 'Sub_Category' | 'Segment' | 'Month';
type ShelfMeasure = 'SUM(Sales)' | 'SUM(Profit)' | 'AVG(Discount %)' | 'Profit Ratio %';

interface SuperstoreOrder {
  orderId: string;
  orderDate: string;
  month: string;
  region: 'West' | 'East' | 'South' | 'Central';
  state: string;
  category: 'Technology' | 'Office Supplies' | 'Furniture';
  subCategory: string;
  segment: 'Corporate' | 'Consumer' | 'Home Office';
  sales: number;
  quantity: number;
  discount: number;
  profit: number;
}

const SUPERSTORE_ORDERS: SuperstoreOrder[] = [
  { orderId: 'TB-2001', orderDate: '2026-01-06', month: '2026-01', region: 'West', state: 'California', category: 'Technology', subCategory: 'Machines', segment: 'Corporate', sales: 4200, quantity: 3, discount: 0.10, profit: 980 },
  { orderId: 'TB-2002', orderDate: '2026-01-12', month: '2026-01', region: 'East', state: 'New York', category: 'Office Supplies', subCategory: 'Binders', segment: 'Consumer', sales: 840, quantity: 6, discount: 0.00, profit: 310 },
  { orderId: 'TB-2003', orderDate: '2026-01-19', month: '2026-01', region: 'South', state: 'Texas', category: 'Furniture', subCategory: 'Tables', segment: 'Home Office', sales: 1950, quantity: 2, discount: 0.35, profit: -240 },
  { orderId: 'TB-2004', orderDate: '2026-01-27', month: '2026-01', region: 'Central', state: 'Illinois', category: 'Technology', subCategory: 'Phones', segment: 'Corporate', sales: 3100, quantity: 5, discount: 0.10, profit: 690 },
  { orderId: 'TB-2005', orderDate: '2026-02-04', month: '2026-02', region: 'West', state: 'Washington', category: 'Furniture', subCategory: 'Chairs', segment: 'Consumer', sales: 2640, quantity: 4, discount: 0.05, profit: 520 },
  { orderId: 'TB-2006', orderDate: '2026-02-11', month: '2026-02', region: 'East', state: 'Massachusetts', category: 'Technology', subCategory: 'Accessories', segment: 'Corporate', sales: 1780, quantity: 7, discount: 0.00, profit: 610 },
  { orderId: 'TB-2007', orderDate: '2026-02-18', month: '2026-02', region: 'South', state: 'Florida', category: 'Office Supplies', subCategory: 'Storage', segment: 'Consumer', sales: 1260, quantity: 5, discount: 0.20, profit: 140 },
  { orderId: 'TB-2008', orderDate: '2026-02-24', month: '2026-02', region: 'Central', state: 'Texas', category: 'Furniture', subCategory: 'Bookcases', segment: 'Home Office', sales: 1540, quantity: 3, discount: 0.30, profit: -180 },
  { orderId: 'TB-2009', orderDate: '2026-03-03', month: '2026-03', region: 'West', state: 'California', category: 'Technology', subCategory: 'Copiers', segment: 'Corporate', sales: 5400, quantity: 2, discount: 0.00, profit: 1890 },
  { orderId: 'TB-2010', orderDate: '2026-03-10', month: '2026-03', region: 'East', state: 'New York', category: 'Furniture', subCategory: 'Chairs', segment: 'Corporate', sales: 2890, quantity: 5, discount: 0.10, profit: 490 },
  { orderId: 'TB-2011', orderDate: '2026-03-17', month: '2026-03', region: 'South', state: 'Georgia', category: 'Technology', subCategory: 'Phones', segment: 'Consumer', sales: 2350, quantity: 4, discount: 0.05, profit: 580 },
  { orderId: 'TB-2012', orderDate: '2026-03-22', month: '2026-03', region: 'Central', state: 'Michigan', category: 'Office Supplies', subCategory: 'Appliances', segment: 'Corporate', sales: 1680, quantity: 4, discount: 0.00, profit: 460 },
  { orderId: 'TB-2013', orderDate: '2026-03-27', month: '2026-03', region: 'West', state: 'Oregon', category: 'Office Supplies', subCategory: 'Paper', segment: 'Home Office', sales: 620, quantity: 8, discount: 0.00, profit: 275 },
  { orderId: 'TB-2014', orderDate: '2026-03-30', month: '2026-03', region: 'East', state: 'Pennsylvania', category: 'Furniture', subCategory: 'Tables', segment: 'Consumer', sales: 1420, quantity: 2, discount: 0.40, profit: -310 },
];

const TABLEAU_CALC_PRESETS = [
  {
    id: 'profit_ratio',
    label: 'Profit Ratio %',
    formula: 'Profit Ratio = SUM([Profit]) / SUM([Sales])',
  },
  {
    id: 'fixed_region',
    label: '{FIXED [Region] : SUM([Sales])}',
    formula: '{ FIXED [Region] : SUM([Sales]) }',
  },
  {
    id: 'fixed_category',
    label: '{FIXED [Category] : AVG([Profit])}',
    formula: '{ FIXED [Category] : AVG([Profit]) }',
  },
  {
    id: 'discount_risk',
    label: 'Discount Risk IF/ELSE',
    formula: 'IF [Discount] >= 0.25 THEN "High Discount" ELSE "Healthy" END',
  },
  {
    id: 'running_sum',
    label: 'RUNNING_SUM(Sales)',
    formula: 'RUNNING_SUM(SUM([Sales]))',
  },
];

function getDefaultStudioModeForModule(moduleId: string): StudioMode {
  if (moduleId === 'tab_mod_01' || moduleId === 'tab_mod_02' || moduleId === 'tab_mod_03') {
    return 'shelf_builder';
  }
  if (moduleId === 'tab_mod_04' || moduleId === 'tab_mod_05' || moduleId === 'tab_mod_06') {
    return 'calculated_lods';
  }
  return 'story_dashboard';
}

function formatUsd(val: number): string {
  return val < 0
    ? `-$${Math.abs(Math.round(val)).toLocaleString('en-US')}`
    : `$${Math.round(val).toLocaleString('en-US')}`;
}

export function StudentTableauCourseView({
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
}: StudentTableauCourseViewProps) {
  const tableauModules = useMemo(
    () =>
      modules
        .filter(
          (m) =>
            m.programId === TABLEAU_COURSE_PROGRAM_ID || m.id.startsWith('tab_mod_')
        )
        .sort((a, b) => a.orderIndex - b.orderIndex || a.weekNumber - b.weekNumber),
    [modules]
  );

  const [sectionFilter, setSectionFilter] = useState<SectionFilter>('All');
  const [selectedModuleId, setSelectedModuleId] = useState<string>(
    tableauModules[0]?.id || 'tab_mod_01'
  );
  const [selectedLessonId, setSelectedLessonId] = useState<string>('');
  const [activeTab, setActiveTab] = useState<LessonTab>('tutorial');
  const [showObjectives, setShowObjectives] = useState(true);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Studio State
  const [studioMode, setStudioMode] = useState<StudioMode>('shelf_builder');
  const [colDimension, setColDimension] = useState<ShelfDimension>('Sub_Category');
  const [rowMeasure, setRowMeasure] = useState<ShelfMeasure>('SUM(Profit)');
  const [regionFilter, setRegionFilter] = useState<string>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [calcFormula, setCalcFormula] = useState<string>(
    TABLEAU_CALC_PRESETS[0].formula
  );
  const [topNParam, setTopNParam] = useState<number>(5);
  const [storyPoint, setStoryPoint] = useState<1 | 2>(1);
  const [discountCapPct, setDiscountCapPct] = useState<number>(40);
  const [storyClickedRegion, setStoryClickedRegion] = useState<string>('All');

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
    if (sectionFilter === 'All') return tableauModules;
    const allowedIds = new Set(
      TABLEAU_COURSE_MODULES.filter((s) => s.sectionName === sectionFilter).map(
        (s) => s.id
      )
    );
    return tableauModules.filter((m) => allowedIds.has(m.id));
  }, [tableauModules, sectionFilter]);

  useEffect(() => {
    if (visibleModules.length > 0 && !visibleModules.some((m) => m.id === selectedModuleId)) {
      setSelectedModuleId(visibleModules[0].id);
      setSelectedLessonId('');
    }
  }, [visibleModules, selectedModuleId]);

  const activeModule =
    visibleModules.find((m) => m.id === selectedModuleId) ||
    tableauModules.find((m) => m.id === selectedModuleId) ||
    visibleModules[0] ||
    tableauModules[0];

  const moduleSpec = TABLEAU_COURSE_MODULES.find((m) => m.id === activeModule?.id);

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
      setStudioMode(getDefaultStudioModeForModule(activeModule.id));
    }
  }, [activeModule?.id]);

  const completedIds = useMemo(
    () => new Set(lessonProgress.filter((p) => p.completed).map((p) => p.lessonId)),
    [lessonProgress]
  );

  const allTableauLessons = useMemo(() => {
    const modIds = new Set(tableauModules.map((m) => m.id));
    return lessons.filter((l) => modIds.has(l.moduleId));
  }, [tableauModules, lessons]);

  const completedTableauLessonsCount = allTableauLessons.filter((l) =>
    completedIds.has(l.id)
  ).length;
  const completedTableauModulesCount = tableauModules.filter((m) => {
    const ml = lessons.filter((l) => l.moduleId === m.id);
    return ml.length > 0 && ml.every((l) => completedIds.has(l.id));
  }).length;
  const overallTableauPct =
    allTableauLessons.length > 0
      ? Math.round((completedTableauLessonsCount / allTableauLessons.length) * 100)
      : 0;

  const moduleResources = useMemo(
    () => resources.filter((r) => r.moduleId === activeModule?.id && r.resourceType !== 'Video'),
    [resources, activeModule]
  );

  const linkedQuiz = useMemo(() => {
    if (!activeModule) return undefined;
    const expectedId = getQuizIdForTableauModule(activeModule.id);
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
    const expectedId = getAssignmentIdForTableauModule(activeModule.id);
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

  const tableauProjects = useMemo(
    () =>
      projects.filter(
        (p) =>
          p.id.startsWith('proj_tab_') ||
          (p.tools.length > 0 && p.tools[0] === 'Tableau')
      ),
    [projects]
  );

  // Studio 1: Shelf Builder Filtered Data
  const shelfFilteredOrders = useMemo(() => {
    return SUPERSTORE_ORDERS.filter((o) => {
      if (regionFilter !== 'All' && o.region !== regionFilter) return false;
      if (categoryFilter !== 'All' && o.category !== categoryFilter) return false;
      return true;
    });
  }, [regionFilter, categoryFilter]);

  const shelfKpis = useMemo(() => {
    const totalSales = shelfFilteredOrders.reduce((s, r) => s + r.sales, 0);
    const totalProfit = shelfFilteredOrders.reduce((s, r) => s + r.profit, 0);
    const profitRatio = totalSales > 0 ? (totalProfit / totalSales) * 100 : 0;
    const avgDiscount =
      shelfFilteredOrders.length > 0
        ? (shelfFilteredOrders.reduce((s, r) => s + r.discount, 0) /
            shelfFilteredOrders.length) *
          100
        : 0;
    return { totalSales, totalProfit, profitRatio, avgDiscount };
  }, [shelfFilteredOrders]);

  const shelfChartData = useMemo(() => {
    const groups = new Map<
      string,
      { sales: number; profit: number; discountSum: number; count: number }
    >();
    shelfFilteredOrders.forEach((o) => {
      const key =
        colDimension === 'Region'
          ? o.region
          : colDimension === 'Category'
            ? o.category
            : colDimension === 'Sub_Category'
              ? o.subCategory
              : colDimension === 'Segment'
                ? o.segment
                : o.month;
      const cur = groups.get(key) || { sales: 0, profit: 0, discountSum: 0, count: 0 };
      cur.sales += o.sales;
      cur.profit += o.profit;
      cur.discountSum += o.discount;
      cur.count += 1;
      groups.set(key, cur);
    });

    const rows = Array.from(groups.entries()).map(([label, g]) => {
      const metricValue =
        rowMeasure === 'SUM(Sales)'
          ? g.sales
          : rowMeasure === 'SUM(Profit)'
            ? g.profit
            : rowMeasure === 'AVG(Discount %)'
              ? Number(((g.discountSum / g.count) * 100).toFixed(1))
              : g.sales > 0
                ? Number(((g.profit / g.sales) * 100).toFixed(1))
                : 0;
      return {
        label,
        value: metricValue,
        sales: g.sales,
        profit: g.profit,
      };
    });

    if (colDimension !== 'Month') {
      rows.sort((a, b) => b.value - a.value);
    }
    return rows;
  }, [shelfFilteredOrders, colDimension, rowMeasure]);

  // Studio 2: Calculated Fields & LOD Evaluator
  const lodEvaluation = useMemo(() => {
    const lower = calcFormula.toLowerCase();
    const totalSales = shelfFilteredOrders.reduce((s, r) => s + r.sales, 0);
    const totalProfit = shelfFilteredOrders.reduce((s, r) => s + r.profit, 0);

    if (lower.includes('fixed') && lower.includes('region')) {
      const regTotals = (['West', 'East', 'South', 'Central'] as const).map((reg) => {
        const regRows = SUPERSTORE_ORDERS.filter((r) => r.region === reg);
        const sumSales = regRows.reduce((s, r) => s + r.sales, 0);
        return { key: reg, result: formatUsd(sumSales), detail: `${regRows.length} orders (ignores Sub-Category view)` };
      });
      return {
        headline: '{ FIXED [Region] : SUM([Sales]) }',
        summaryValue: formatUsd(SUPERSTORE_ORDERS.reduce((s, r) => s + r.sales, 0)),
        note: 'Evaluates before regular Blue Dimension filters at Region granularity.',
        breakdown: regTotals,
      };
    }

    if (lower.includes('fixed') && lower.includes('category')) {
      const catTotals = (['Technology', 'Office Supplies', 'Furniture'] as const).map((cat) => {
        const catRows = SUPERSTORE_ORDERS.filter((r) => r.category === cat);
        const avgProfit =
          catRows.length > 0
            ? catRows.reduce((s, r) => s + r.profit, 0) / catRows.length
            : 0;
        return { key: cat, result: formatUsd(avgProfit), detail: `Avg Profit per order (${catRows.length} orders)` };
      });
      return {
        headline: '{ FIXED [Category] : AVG([Profit]) }',
        summaryValue: `${catTotals.length} Categories`,
        note: 'Fixed Category averages stay stable when drilling down to States or Segments.',
        breakdown: catTotals,
      };
    }

    if (lower.includes('discount') && lower.includes('if')) {
      const high = shelfFilteredOrders.filter((r) => r.discount >= 0.25);
      const healthy = shelfFilteredOrders.filter((r) => r.discount < 0.25);
      return {
        headline: 'Row-Level Discount Risk Tier',
        summaryValue: `${high.length} High-Discount Orders`,
        note: 'Orders ≥25% discount (TB-2003, TB-2008, TB-2014) generated every negative profit order.',
        breakdown: [
          {
            key: 'High Discount (≥25%)',
            result: formatUsd(high.reduce((s, r) => s + r.profit, 0)),
            detail: `${high.length} orders · Total Sales ${formatUsd(high.reduce((s, r) => s + r.sales, 0))}`,
          },
          {
            key: 'Healthy (<25%)',
            result: formatUsd(healthy.reduce((s, r) => s + r.profit, 0)),
            detail: `${healthy.length} orders · Total Sales ${formatUsd(healthy.reduce((s, r) => s + r.sales, 0))}`,
          },
        ],
      };
    }

    if (lower.includes('running_sum')) {
      let running = 0;
      const byMonth = (['2026-01', '2026-02', '2026-03'] as const).map((m) => {
        const mSales = shelfFilteredOrders
          .filter((r) => r.month === m)
          .reduce((s, r) => s + r.sales, 0);
        running += mSales;
        return {
          key: m,
          result: formatUsd(running),
          detail: `Monthly Sales: ${formatUsd(mSales)}`,
        };
      });
      return {
        headline: 'RUNNING_SUM(SUM([Sales]))',
        summaryValue: formatUsd(running),
        note: 'Table Calculation evaluates last on the filtered monthly table.',
        breakdown: byMonth,
      };
    }

    const ratio = totalSales > 0 ? (totalProfit / totalSales) * 100 : 0;
    const subRankings = Array.from(
      shelfFilteredOrders.reduce((map, r) => {
        const cur = map.get(r.subCategory) || { sales: 0, profit: 0 };
        cur.sales += r.sales;
        cur.profit += r.profit;
        map.set(r.subCategory, cur);
        return map;
      }, new Map<string, { sales: number; profit: number }>())
    )
      .sort((a, b) => b[1].sales - a[1].sales)
      .slice(0, topNParam)
      .map(([sub, val]) => ({
        key: sub,
        result: `${val.sales > 0 ? ((val.profit / val.sales) * 100).toFixed(1) : '0.0'}%`,
        detail: `Sales ${formatUsd(val.sales)} · Profit ${formatUsd(val.profit)}`,
      }));

    return {
      headline: 'Aggregate Profit Ratio = SUM([Profit]) / SUM([Sales])',
      summaryValue: `${ratio.toFixed(1)}%`,
      note: `Showing Top ${topNParam} Sub-Categories by Sales.`,
      breakdown: subRankings,
    };
  }, [calcFormula, shelfFilteredOrders, topNParam]);

  // Studio 3: Executive Story & What-If Margin Simulator
  const storyAnalytics = useMemo(() => {
    const cap = discountCapPct / 100;
    const activeOrders =
      storyClickedRegion === 'All'
        ? SUPERSTORE_ORDERS
        : SUPERSTORE_ORDERS.filter((o) => o.region === storyClickedRegion);

    const actualProfit = activeOrders.reduce((s, o) => s + o.profit, 0);
    const simulatedProfit = activeOrders.reduce((s, o) => {
      if (o.discount > cap) {
        return s + o.profit + o.sales * (o.discount - cap);
      }
      return s + o.profit;
    }, 0);
    const recoveredProfit = simulatedProfit - actualProfit;

    const byRegion = (['West', 'East', 'South', 'Central'] as const).map((reg) => {
      const rows = SUPERSTORE_ORDERS.filter((o) => o.region === reg);
      const sales = rows.reduce((s, o) => s + o.sales, 0);
      const profit = rows.reduce((s, o) => s + o.profit, 0);
      const ratio = sales > 0 ? Number(((profit / sales) * 100).toFixed(1)) : 0;
      return { region: reg, sales, profit, ratio };
    });

    const atRiskOrders = activeOrders.filter((o) => o.discount >= 0.2);

    return {
      actualProfit,
      simulatedProfit,
      recoveredProfit,
      byRegion,
      atRiskOrders,
    };
  }, [discountCapPct, storyClickedRegion]);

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
      let fileName = linkedSubmission?.fileName || 'tableau_solution_notes.txt';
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

  if (tableauModules.length === 0) {
    return (
      <EmptyState
        icon={BarChart3}
        title="Tableau Track Not Yet Available"
        description="Your administrator has not published the 8-module Tableau Training Course yet."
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
              <span className="font-mono font-semibold text-sky-700">
                TABLEAU VISUAL ANALYTICS TRACK
              </span>
              <span aria-hidden="true">·</span>
              <span>Beginner to Advanced</span>
              <span aria-hidden="true">·</span>
              <span>Suggested Duration: 2 Weeks (14 Days)</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              8-Module Tableau for Data Analysts &amp; Storytellers
            </h1>
            <p className="text-sm text-slate-600 mt-1 max-w-3xl">
              Master Blue vs. Green Pills, Relationships, Dual-Axis Charts, Context Filters, FIXED/INCLUDE LODs, Parameters, and Executive Tableau Stories.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                downloadPortalFile(
                  '/api/datasets/tableau-superstore-sales',
                  'tableau_superstore_analytics.csv'
                )
              }
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-sky-900 bg-sky-50 border border-sky-200 hover:bg-sky-100 rounded-lg transition-colors"
            >
              <Download className="w-4 h-4" />
              Superstore CSV
            </button>
            <button
              type="button"
              onClick={() =>
                downloadPortalFile(
                  '/api/datasets/tableau-cheatsheet',
                  'tableau_calculations_and_lod_reference.txt'
                )
              }
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
            >
              <FileText className="w-4 h-4" />
              Calcs &amp; LOD Guide (.txt)
            </button>
            <button
              type="button"
              onClick={onOpenProjects}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
            >
              <FolderKanban className="w-4 h-4" />
              Tableau Projects
            </button>
          </div>
        </div>

        {/* 4 Section Filters */}
        <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                'All',
                'Tableau Foundations',
                'Visual Analytics',
                'Calculations & LODs',
                'Dashboards & Stories',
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
                {completedTableauModulesCount}/{tableauModules.length}
              </strong>
            </span>
            <span>
              Lessons:{' '}
              <strong className="text-slate-900 font-mono">
                {completedTableauLessonsCount}/{allTableauLessons.length}
              </strong>
            </span>
            <span className="font-mono font-semibold text-sky-700">
              {overallTableauPct}% Complete
            </span>
          </div>
        </div>

        <div className="mt-3 w-full h-2 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-sky-600 rounded-full transition-all"
            style={{ width: `${overallTableauPct}%` }}
          />
        </div>
      </header>

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-4 xl:col-span-3 bg-white border border-slate-200 rounded-xl overflow-hidden lg:sticky lg:top-20">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <div className="text-xs font-semibold text-slate-900">
              Tableau Modules ({visibleModules.length})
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
              const spec = TABLEAU_COURSE_MODULES.find((s) => s.id === mod.id);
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
                          isSelected ? 'text-sky-700' : 'text-slate-500'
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
                                ? 'bg-sky-600 text-white font-semibold'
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
                                  lesActive ? 'text-sky-100' : 'text-slate-300'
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

            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
                    <span className="font-mono font-semibold text-sky-700">
                      Module {activeModule.weekNumber} of {tableauModules.length}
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
                        <Target className="w-3.5 h-3.5 text-sky-600" />
                        Learning Objectives
                      </h3>
                      <ul className="space-y-1.5 text-xs text-slate-700">
                        {activeModule.objectives.map((obj, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="text-sky-600 font-mono">·</span>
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
                          className="mt-3 inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-sky-900 bg-sky-50 border border-sky-200 hover:bg-sky-100 rounded-md"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Download {moduleSpec.sampleDatasetName}
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-2">
                {(
                  [
                    { id: 'tutorial', label: 'Written Tutorial', icon: BookOpen },
                    { id: 'lab', label: 'Interactive Tableau Studio', icon: BarChart3 },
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

            {/* TAB 2: Interactive Tableau Visual Studio */}
            {activeTab === 'lab' && (
              <div className="space-y-5">
                <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-slate-900 mb-1">
                      Tableau Visual Studio · {activeModule.title}
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {activeModule.practicalExercise}
                    </p>
                  </div>
                  <div className="inline-flex flex-wrap p-1 bg-slate-100 border border-slate-200 rounded-lg shrink-0 gap-1">
                    {(
                      [
                        { id: 'shelf_builder', label: 'Shelf Builder', icon: Layers },
                        { id: 'calculated_lods', label: 'Calcs & LODs', icon: Sliders },
                        { id: 'story_dashboard', label: 'Story & What-If', icon: LayoutGrid },
                      ] as const
                    ).map((mode) => {
                      const MIcon = mode.icon;
                      const active = studioMode === mode.id;
                      return (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => setStudioMode(mode.id)}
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

                {/* STUDIO A: Columns & Rows Shelf Builder */}
                {studioMode === 'shelf_builder' && (
                  <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">
                          Columns &amp; Rows Shelf Studio (tableau_superstore_analytics.csv)
                        </h3>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Pair Blue Discrete Dimensions on Columns with Green Continuous Measures on Rows and inspect how Tableau aggregates across 14 orders.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setRegionFilter('All');
                          setCategoryFilter('All');
                        }}
                        className="text-xs font-medium text-blue-600 hover:underline"
                      >
                        Reset Filters
                      </button>
                    </div>

                    {/* Simulated Tableau Shelves */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="p-3 rounded-lg border border-slate-200 bg-slate-50 flex items-center gap-3">
                        <span className="text-[11px] font-semibold text-slate-500 uppercase w-20 shrink-0">
                          Columns
                        </span>
                        <select
                          value={colDimension}
                          onChange={(e) => setColDimension(e.target.value as ShelfDimension)}
                          className="flex-1 px-3 py-1.5 text-xs font-semibold text-white bg-sky-600 rounded-full border border-sky-700 focus:outline-none"
                        >
                          <option value="Sub_Category">Blue Pill: Sub_Category</option>
                          <option value="Region">Blue Pill: Region</option>
                          <option value="Category">Blue Pill: Category</option>
                          <option value="Segment">Blue Pill: Segment</option>
                          <option value="Month">Blue Pill: MONTH(Order_Date)</option>
                        </select>
                      </div>
                      <div className="p-3 rounded-lg border border-slate-200 bg-slate-50 flex items-center gap-3">
                        <span className="text-[11px] font-semibold text-slate-500 uppercase w-20 shrink-0">
                          Rows
                        </span>
                        <select
                          value={rowMeasure}
                          onChange={(e) => setRowMeasure(e.target.value as ShelfMeasure)}
                          className="flex-1 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 rounded-full border border-emerald-700 focus:outline-none"
                        >
                          <option value="SUM(Profit)">Green Pill: SUM(Profit)</option>
                          <option value="SUM(Sales)">Green Pill: SUM(Sales)</option>
                          <option value="Profit Ratio %">Green Pill: Profit Ratio %</option>
                          <option value="AVG(Discount %)">Green Pill: AVG(Discount %)</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Region Filter
                        </label>
                        <select
                          value={regionFilter}
                          onChange={(e) => setRegionFilter(e.target.value)}
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                        >
                          <option value="All">All Regions</option>
                          <option value="West">West</option>
                          <option value="East">East</option>
                          <option value="South">South</option>
                          <option value="Central">Central</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Category Filter
                        </label>
                        <select
                          value={categoryFilter}
                          onChange={(e) => setCategoryFilter(e.target.value)}
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                        >
                          <option value="All">All Categories</option>
                          <option value="Technology">Technology</option>
                          <option value="Office Supplies">Office Supplies</option>
                          <option value="Furniture">Furniture</option>
                        </select>
                      </div>
                    </div>

                    {/* 4 BAN KPI Cards */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                      <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/70">
                        <div className="text-[11px] text-slate-500">SUM(Sales)</div>
                        <div className="text-lg font-bold font-mono text-slate-900 tabular-nums mt-0.5">
                          {formatUsd(shelfKpis.totalSales)}
                        </div>
                      </div>
                      <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/70">
                        <div className="text-[11px] text-slate-500">SUM(Profit)</div>
                        <div
                          className={`text-lg font-bold font-mono tabular-nums mt-0.5 ${
                            shelfKpis.totalProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {formatUsd(shelfKpis.totalProfit)}
                        </div>
                      </div>
                      <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/70">
                        <div className="text-[11px] text-slate-500">Profit Ratio %</div>
                        <div className="text-lg font-bold font-mono text-sky-700 tabular-nums mt-0.5">
                          {shelfKpis.profitRatio.toFixed(1)}%
                        </div>
                      </div>
                      <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/70">
                        <div className="text-[11px] text-slate-500">AVG(Discount)</div>
                        <div className="text-lg font-bold font-mono text-slate-900 tabular-nums mt-0.5">
                          {shelfKpis.avgDiscount.toFixed(1)}%
                        </div>
                      </div>
                    </div>

                    <div className="h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        {colDimension === 'Month' ? (
                          <LineChart data={shelfChartData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                            <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                            <YAxis tick={{ fontSize: 11 }} />
                            <Tooltip />
                            <Line
                              type="monotone"
                              dataKey="value"
                              name={rowMeasure}
                              stroke="#0284c7"
                              strokeWidth={2.5}
                            />
                          </LineChart>
                        ) : (
                          <BarChart data={shelfChartData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                            <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                            <YAxis tick={{ fontSize: 11 }} />
                            <Tooltip />
                            <ReferenceLine y={0} stroke="#64748b" />
                            <Bar dataKey="value" name={rowMeasure} radius={[4, 4, 0, 0]}>
                              {shelfChartData.map((entry, idx) => (
                                <Cell
                                  key={idx}
                                  fill={entry.value < 0 ? '#e11d48' : '#0284c7'}
                                />
                              ))}
                            </Bar>
                          </BarChart>
                        )}
                      </ResponsiveContainer>
                    </div>
                  </section>
                )}

                {/* STUDIO B: Calculated Fields & LOD Evaluator */}
                {studioMode === 'calculated_lods' && (
                  <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">
                          Calculated Fields, Table Calcs &amp; FIXED LOD Evaluator
                        </h3>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Select a Tableau formula preset or customize it, adjust the Top-N Parameter slider, and inspect evaluated granularity.
                        </p>
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-medium text-slate-600">Top-N Parameter:</span>
                        <input
                          type="range"
                          min={2}
                          max={9}
                          value={topNParam}
                          onChange={(e) => setTopNParam(Number(e.target.value))}
                        />
                        <span className="font-mono font-bold text-sky-700 w-6 text-right">
                          {topNParam}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {TABLEAU_CALC_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => setCalcFormula(preset.formula)}
                          className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                            calcFormula === preset.formula
                              ? 'bg-sky-600 text-white border-sky-600'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                      <div className="lg:col-span-7">
                        <textarea
                          rows={2}
                          value={calcFormula}
                          onChange={(e) => setCalcFormula(e.target.value)}
                          className="w-full h-full px-3.5 py-2.5 font-mono text-xs bg-slate-900 text-sky-200 rounded-lg border border-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500"
                        />
                      </div>
                      <div className="lg:col-span-5 p-4 rounded-lg bg-slate-50 border border-slate-200 flex flex-col justify-center">
                        <div className="text-[11px] font-semibold text-slate-500">
                          {lodEvaluation.headline}
                        </div>
                        <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-0.5">
                          {lodEvaluation.summaryValue}
                        </div>
                        <div className="text-[11px] text-slate-600 mt-1">
                          {lodEvaluation.note}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {lodEvaluation.breakdown.map((item) => (
                        <div
                          key={item.key}
                          className="p-3.5 rounded-lg border border-slate-200 bg-white space-y-1"
                        >
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-slate-900">{item.key}</span>
                            <span className="font-mono font-bold text-sky-700 tabular-nums">
                              {item.result}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500">{item.detail}</div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* STUDIO C: Executive Dashboard & 2-Point Tableau Story Preview */}
                {studioMode === 'story_dashboard' && (
                  <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">
                          Executive Tableau Story &amp; What-If Discount Simulator
                        </h3>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Step through the 2-Point Tableau Story, click a Region to cross-filter, and adjust the What-If Max Discount Cap parameter.
                        </p>
                      </div>
                      <div className="inline-flex p-1 bg-slate-100 rounded-lg border border-slate-200">
                        <button
                          type="button"
                          onClick={() => setStoryPoint(1)}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-md ${
                            storyPoint === 1
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          1. Regional Margin Overview
                        </button>
                        <button
                          type="button"
                          onClick={() => setStoryPoint(2)}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-md ${
                            storyPoint === 2
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          2. Discount Leakage Audit
                        </button>
                      </div>
                    </div>

                    {/* Interactive Controls: Filter Action + Discount Parameter */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <div>
                        <div className="text-[11px] font-semibold text-slate-600 mb-1.5">
                          Dashboard Filter Action (Click Region)
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {(['All', 'West', 'East', 'South', 'Central'] as const).map((reg) => (
                            <button
                              key={reg}
                              type="button"
                              onClick={() => setStoryClickedRegion(reg)}
                              className={`px-2.5 py-1 text-xs font-medium rounded-md border ${
                                storyClickedRegion === reg
                                  ? 'bg-sky-600 text-white border-sky-600'
                                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                              }`}
                            >
                              {reg === 'All' ? 'All Regions' : reg}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 mb-1.5">
                          <span>Parameter: [Max Discount Cap]</span>
                          <span className="font-mono text-sky-700">{discountCapPct}% Cap</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={40}
                          step={5}
                          value={discountCapPct}
                          onChange={(e) => setDiscountCapPct(Number(e.target.value))}
                          className="w-full"
                        />
                        <div className="flex justify-between text-[11px] text-slate-500 mt-1 font-mono">
                          <span>Simulated Profit: {formatUsd(storyAnalytics.simulatedProfit)}</span>
                          <span className="text-emerald-700 font-semibold">
                            Recovered: +{formatUsd(storyAnalytics.recoveredProfit)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {storyPoint === 1 ? (
                      <div className="space-y-4">
                        <div className="p-3.5 rounded-lg bg-sky-50 border border-sky-200 text-xs text-sky-900">
                          <strong>Story Point 1 Takeaway:</strong> West leads margin performance thanks to high-margin Technology sales (Copiers &amp; Machines), while South and East suffer localized discount losses.
                        </div>
                        <div className="h-64 w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={storyAnalytics.byRegion}>
                              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                              <XAxis dataKey="region" tick={{ fontSize: 12 }} />
                              <YAxis tick={{ fontSize: 11 }} />
                              <Tooltip />
                              <Legend wrapperStyle={{ fontSize: 12 }} />
                              <Bar dataKey="sales" name="Sales ($)" fill="#334155" radius={[4, 4, 0, 0]} />
                              <Bar dataKey="profit" name="Profit ($)" fill="#0284c7" radius={[4, 4, 0, 0]} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-900">
                          <strong>Story Point 2 Takeaway:</strong> Just 3 Furniture orders with 30–40% discounts (TB-2003, TB-2008, TB-2014) created -$730 in losses. Lower the [Max Discount Cap] slider above to 15% to preview profit recovery.
                        </div>
                        <div className="border border-slate-200 rounded-lg overflow-x-auto">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead className="bg-slate-50 border-b border-slate-200">
                              <tr>
                                <th className="px-3 py-2 font-semibold text-slate-700">Order</th>
                                <th className="px-3 py-2 font-semibold text-slate-700">Region / State</th>
                                <th className="px-3 py-2 font-semibold text-slate-700">Sub-Category</th>
                                <th className="px-3 py-2 font-semibold text-slate-700">Sales</th>
                                <th className="px-3 py-2 font-semibold text-slate-700">Discount</th>
                                <th className="px-3 py-2 font-semibold text-slate-700">Actual Profit</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 font-mono">
                              {storyAnalytics.atRiskOrders.map((o) => (
                                <tr key={o.orderId} className="hover:bg-slate-50">
                                  <td className="px-3 py-2 text-slate-900">{o.orderId}</td>
                                  <td className="px-3 py-2 text-slate-700">
                                    {o.region} · {o.state}
                                  </td>
                                  <td className="px-3 py-2 text-slate-700">{o.subCategory}</td>
                                  <td className="px-3 py-2 text-slate-700">{formatUsd(o.sales)}</td>
                                  <td className="px-3 py-2 text-amber-700 font-semibold">
                                    {Math.round(o.discount * 100)}%
                                  </td>
                                  <td
                                    className={`px-3 py-2 font-bold ${
                                      o.profit < 0 ? 'text-rose-700' : 'text-emerald-700'
                                    }`}
                                  >
                                    {formatUsd(o.profit)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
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
                                        ? 'border-sky-600 bg-sky-50/70 text-slate-900 font-medium'
                                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                                    }`}
                                  >
                                    <input
                                      type="radio"
                                      name={`tab_quiz_${qq.id}`}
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
                          className="px-5 py-2.5 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 disabled:opacity-60 rounded-lg transition-colors"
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
                                ? 'bg-sky-600 text-white border-sky-600'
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
                          <span className="font-mono font-semibold text-sky-700">
                            {linkedAssignment.assignmentScope === 'chapter' || linkedAssignment.lessonId
                              ? `Chapter-wise${linkedAssignment.lessonTitle ? ` · ${linkedAssignment.lessonTitle}` : ''}`
                              : 'Module-wise Tableau Assignment'}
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
                              <span className="font-mono text-sky-600">{idx + 1}.</span>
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

                          <label className="flex items-center gap-2 p-3 border border-dashed border-slate-300 rounded-lg text-xs text-slate-700 cursor-pointer hover:border-sky-500">
                            <FileUp className="w-4 h-4 text-sky-600" />
                            <span>
                              {uploadFile
                                ? uploadFile.name
                                : linkedSubmission?.fileName
                                  ? `Current file: ${linkedSubmission.fileName} (click to replace)`
                                  : 'Upload .twbx, .twb, .pdf, .csv, or dashboard screenshot'}
                            </span>
                            <input
                              type="file"
                              accept=".twbx,.twb,.pdf,.csv,.txt,.png,.jpg,.xlsx"
                              className="hidden"
                              onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                            />
                          </label>

                          <textarea
                            rows={3}
                            value={assignmentNotes}
                            onChange={(e) => setAssignmentNotes(e.target.value)}
                            placeholder="Share your Tableau Public link, Calculated Fields, LOD formulas, or key executive insights..."
                            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                          />

                          <button
                            type="submit"
                            disabled={
                              submittingAssignment ||
                              (!uploadFile && !assignmentNotes.trim() && !linkedSubmission)
                            }
                            className="px-5 py-2.5 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 disabled:opacity-50 rounded-lg transition-colors"
                          >
                            {submittingAssignment ? 'Submitting...' : 'Submit Assignment'}
                          </button>
                        </form>
                      )}
                  </section>
                ) : null}

                {tableauProjects.length > 0 && (
                  <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-base font-bold text-slate-900">
                          4 Practical Tableau Portfolio Projects
                        </h3>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Download starter datasets and submit your finished `.twbx` dashboards or Tableau Public links in the Projects tab.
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
                      {tableauProjects.map((proj) => (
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
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-sky-900 bg-sky-50 hover:bg-sky-100 rounded-md"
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
              modules={tableauModules}
              activeModuleId={activeModule.id}
              accentColor="sky"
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
