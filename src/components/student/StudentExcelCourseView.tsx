import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  ClipboardCheck,
  Clock,
  Download,
  FileSpreadsheet,
  FileText,
  FileUp,
  FolderKanban,
  RotateCcw,
  Target,
  Wrench,
} from 'lucide-react';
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
  EXCEL_COURSE_MODULES,
  EXCEL_COURSE_PROGRAM_ID,
  getAssignmentIdForExcelModule,
  getQuizIdForExcelModule,
} from '../../lib/excelCourseData';
import { WorkbookData } from '../../lib/excelFormulaEngine';
import { downloadPortalFile, uploadPortalFile } from '../../lib/fileUpload';
import { ExcelPreset, ExcelSimulator } from '../ExcelSimulator';
import { LessonMarkdownRenderer } from '../ui/LessonMarkdownRenderer';
import { EmptyState, StatusTag, SubmissionHistoryTimeline } from '../ui/PortalPrimitives';
import { LessonNotesPanel } from './LessonNotesPanel';
import { ModuleStepBar } from './ModuleStepBar';

interface StudentExcelCourseViewProps {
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

type LessonTab = 'tutorial' | 'practice' | 'quiz' | 'assignment';

function getModuleSimulatorConfig(moduleId: string): {
  title: string;
  subtitle: string;
  workbook: WorkbookData;
  defaultCell: string;
  presets: ExcelPreset[];
} {
  if (moduleId === 'excel_mod_05') {
    return {
      title: 'Data Cleaning Excel Lab (TRIM, CLEAN, PROPER)',
      subtitle: 'Clean raw messy customer names and verify character counts in Column F.',
      defaultCell: 'F2',
      workbook: {
        activeSheet: 'Dirty_Customers',
        sheets: {
          Dirty_Customers: {
            name: 'Dirty_Customers',
            columns: ['A', 'B', 'C', 'D', 'E', 'F'],
            rowCount: 7,
            cells: {
              A1: 'Customer_ID',
              B1: 'Raw_Name',
              C1: 'City',
              D1: 'Total_Spend',
              E1: 'Status',
              F1: 'Cleaned_Name',
              A2: 'CUST-101',
              B2: '  rahul   SHARMA ',
              C2: '  MUMBAI ',
              D2: '15400',
              E2: 'Active',
              F2: '=PROPER(TRIM(CLEAN(B2)))',
              A3: 'CUST-102',
              B3: '  ananya   verma',
              C3: 'delhi ',
              D3: '2800',
              E3: 'Active',
              F3: '=PROPER(TRIM(CLEAN(B3)))',
              A4: 'CUST-103',
              B4: 'vikram  PATEL  ',
              C4: 'PUNE',
              D4: '8900',
              E4: 'Inactive',
              F4: '=PROPER(TRIM(CLEAN(B4)))',
              A5: 'CUST-104',
              B5: '  sneha   iyer',
              C5: 'chennai',
              D5: '22500',
              E5: 'Active',
              F5: '=PROPER(TRIM(CLEAN(B5)))',
              A6: 'Clean City B2:',
              B6: '=PROPER(TRIM(C2))',
              C6: 'Name Len:',
              D6: '=LEN(F2)',
              E6: 'Total Spend:',
              F6: '=SUM(D2:D5)',
            },
          },
        },
      },
      presets: [
        {
          label: 'TRIM + CLEAN + PROPER',
          targetCell: 'F2',
          formula: '=PROPER(TRIM(CLEAN(B2)))',
          hint: 'Removes extra spaces, control characters, and standardizes Title Case.',
        },
        {
          label: 'TRIM Only',
          targetCell: 'F3',
          formula: '=TRIM(B3)',
          hint: 'Removes leading, trailing, and duplicate internal spaces.',
        },
        {
          label: 'UPPER City',
          targetCell: 'B6',
          formula: '=UPPER(TRIM(C2))',
          hint: 'Standardizes city codes to uniform UPPERCASE.',
        },
        {
          label: 'Check Character Length',
          targetCell: 'D6',
          formula: '=LEN(F2)',
          hint: 'Verify trailing spaces were removed.',
        },
      ],
    };
  }

  if (moduleId === 'excel_mod_07' || moduleId === 'excel_mod_08') {
    return {
      title: 'Pivot Summary & Executive KPI Sheet',
      subtitle: 'Practice regional aggregation, Pivot-style summaries, SUBTOTAL, and share %.',
      defaultCell: 'D8',
      workbook: {
        activeSheet: 'Pivot_Dashboard',
        sheets: {
          Pivot_Dashboard: {
            name: 'Pivot_Dashboard',
            columns: ['A', 'B', 'C', 'D', 'E', 'F'],
            rowCount: 11,
            cells: {
              A1: 'Order_ID',
              B1: 'Product',
              C1: 'Region',
              D1: 'Sales',
              E1: 'Quantity',
              F1: 'Tier',
              A2: '101',
              B2: 'Laptop',
              C2: 'North',
              D2: '50000',
              E2: '2',
              F2: '=IF(D2>=10000,"High Sales","Low Sales")',
              A3: '102',
              B3: 'Mouse',
              C3: 'South',
              D3: '500',
              E3: '5',
              F3: '=IF(D3>=10000,"High Sales","Low Sales")',
              A4: '103',
              B4: 'Keyboard',
              C4: 'East',
              D4: '1500',
              E4: '3',
              F4: '=IF(D4>=10000,"High Sales","Low Sales")',
              A5: '104',
              B5: 'Monitor',
              C5: 'West',
              D5: '12000',
              E5: '2',
              F5: '=IF(D5>=10000,"High Sales","Low Sales")',
              A6: '105',
              B6: 'Laptop',
              C6: 'South',
              D6: '50000',
              E6: '1',
              F6: '=IF(D6>=10000,"High Sales","Low Sales")',
              A8: 'Region_Summary',
              B8: 'North',
              C8: 'South',
              D8: '=SUMIF(C2:C6,"North",D2:D6)',
              E8: '=SUMIF(C2:C6,"South",D2:D6)',
              F8: 'KPI_Total',
              A9: 'East / West',
              B9: '=SUMIF(C2:C6,"East",D2:D6)',
              C9: '=SUMIF(C2:C6,"West",D2:D6)',
              D9: '=SUBTOTAL(9,D2:D6)',
              E9: '=AVERAGE(D2:D6)',
              F9: '=MAX(D2:D6)',
            },
          },
        },
      },
      presets: [
        {
          label: 'SUBTOTAL Sales',
          targetCell: 'D9',
          formula: '=SUBTOTAL(9,D2:D6)',
          hint: 'Sums visible rows in filtered KPI tables (function 9 = SUM).',
        },
        {
          label: 'North Pivot Total',
          targetCell: 'D8',
          formula: '=SUMIF(C2:C6,"North",D2:D6)',
          hint: 'Matches the Pivot Table North total: 50,000.',
        },
        {
          label: 'South Pivot Total',
          targetCell: 'E8',
          formula: '=SUMIF(C2:C6,"South",D2:D6)',
          hint: 'Matches the Pivot Table South total: 50,500.',
        },
        {
          label: 'Top Order KPI',
          targetCell: 'F9',
          formula: '=MAX(D2:D6)',
          hint: 'Feeds an executive Dashboard KPI card.',
        },
      ],
    };
  }

  // Modules 1, 2, 3, 4, 6 -> exact 5-row Sales Data table from the syllabus
  const modulePresetsMap: Record<string, ExcelPreset[]> = {
    excel_mod_01: [
      {
        label: 'Sum Sales (D2:D6)',
        targetCell: 'D8',
        formula: '=SUM(D2:D6)',
        hint: 'Adds all sales values in range D2:D6 (114,000).',
      },
      {
        label: 'Count Products (B2:B6)',
        targetCell: 'D9',
        formula: '=COUNTA(B2:B6)',
        hint: 'Counts non-empty product entries (5).',
      },
      {
        label: 'Row Revenue (D2*1)',
        targetCell: 'F2',
        formula: '=D2/E2',
        hint: 'Unit price check using cell references D2 and E2.',
      },
    ],
    excel_mod_02: [
      {
        label: 'SUM(D2:D6)',
        targetCell: 'D8',
        formula: '=SUM(D2:D6)',
        hint: 'Total sales = 114,000.',
      },
      {
        label: 'AVERAGE(D2:D6)',
        targetCell: 'D9',
        formula: '=AVERAGE(D2:D6)',
        hint: 'Average order sales = 22,800.',
      },
      {
        label: 'MAX(D2:D6)',
        targetCell: 'D10',
        formula: '=MAX(D2:D6)',
        hint: 'Highest order sales = 50,000.',
      },
      {
        label: 'MIN(D2:D6)',
        targetCell: 'D11',
        formula: '=MIN(D2:D6)',
        hint: 'Lowest order sales = 500.',
      },
      {
        label: 'COUNT vs COUNTA',
        targetCell: 'F8',
        formula: '=COUNTA(B2:B6)',
        hint: 'COUNTA counts text cells (5); COUNT(B2:B6) returns 0.',
      },
    ],
    excel_mod_03: [
      {
        label: 'IF >= 10000',
        targetCell: 'F2',
        formula: '=IF(D2>=10000,"High Sales","Low Sales")',
        hint: 'Classifies Order 101 (50,000) as High Sales.',
      },
      {
        label: 'IFS 3-Tier',
        targetCell: 'F3',
        formula: '=IFS(D3>=40000,"VIP",D3>=10000,"High",TRUE,"Low Sales")',
        hint: 'Multi-tier classification without deep nested IFs.',
      },
      {
        label: 'AND Condition',
        targetCell: 'F8',
        formula: '=IF(AND(C2="North",D2>=10000),"Top North","Standard")',
        hint: 'Checks both Region = North AND Sales >= 10,000.',
      },
      {
        label: 'IFERROR Safe Lookup',
        targetCell: 'F9',
        formula: '=IFERROR(VLOOKUP(999,A2:E6,2,FALSE),"Order Not Found")',
        hint: 'Replaces #N/A cleanly with a readable message.',
      },
    ],
    excel_mod_04: [
      {
        label: 'VLOOKUP(101)',
        targetCell: 'F8',
        formula: '=VLOOKUP(101,A2:E6,2,FALSE)',
        hint: 'Finds Product for Order ID 101 ("Laptop").',
      },
      {
        label: 'XLOOKUP(101)',
        targetCell: 'F9',
        formula: '=XLOOKUP(101,A2:A6,B2:B6,"Not Found")',
        hint: 'Modern exact lookup returning "Laptop".',
      },
      {
        label: 'INDEX + MATCH',
        targetCell: 'F10',
        formula: '=INDEX(B2:B6,MATCH(104,A2:A6,0))',
        hint: 'Flexible lookup returning "Monitor" for Order 104.',
      },
      {
        label: 'HLOOKUP Header',
        targetCell: 'F11',
        formula: '=HLOOKUP("Sales",A1:E6,2,FALSE)',
        hint: 'Looks horizontally for "Sales" header and returns row 2.',
      },
    ],
    excel_mod_06: [
      {
        label: 'SUMIF North',
        targetCell: 'D8',
        formula: '=SUMIF(C2:C6,"North",D2:D6)',
        hint: 'Calculates total sales for North region (50,000).',
      },
      {
        label: 'COUNTIF South',
        targetCell: 'D9',
        formula: '=COUNTIF(C2:C6,"South")',
        hint: 'Counts orders from South region (2).',
      },
      {
        label: 'SUMIFS Laptop + South',
        targetCell: 'F8',
        formula: '=SUMIFS(D2:D6,B2:B6,"Laptop",C2:C6,"South")',
        hint: 'Multi-criteria sum for Laptops sold in South (50,000).',
      },
      {
        label: 'AVERAGEIF South',
        targetCell: 'F9',
        formula: '=AVERAGEIF(C2:C6,"South",D2:D6)',
        hint: 'Average order value in South region (25,250).',
      },
    ],
  };

  return {
    title: 'Interactive Sales Data Sheet (Order ID 101–105)',
    subtitle:
      'Edit any cell or click a formula preset below to test calculations immediately on the Sales dataset.',
    defaultCell: moduleId === 'excel_mod_04' || moduleId === 'excel_mod_03' ? 'F8' : 'D8',
    workbook: {
      activeSheet: 'Sales',
      sheets: {
        Sales: {
          name: 'Sales',
          columns: ['A', 'B', 'C', 'D', 'E', 'F'],
          rowCount: 11,
          cells: {
            A1: 'Order_ID',
            B1: 'Product',
            C1: 'Region',
            D1: 'Sales',
            E1: 'Quantity',
            F1: 'Sales_Tier',
            A2: '101',
            B2: 'Laptop',
            C2: 'North',
            D2: '50000',
            E2: '2',
            F2: '=IF(D2>=10000,"High Sales","Low Sales")',
            A3: '102',
            B3: 'Mouse',
            C3: 'South',
            D3: '500',
            E3: '5',
            F3: '=IF(D3>=10000,"High Sales","Low Sales")',
            A4: '103',
            B4: 'Keyboard',
            C4: 'East',
            D4: '1500',
            E4: '3',
            F4: '=IF(D4>=10000,"High Sales","Low Sales")',
            A5: '104',
            B5: 'Monitor',
            C5: 'West',
            D5: '12000',
            E5: '2',
            F5: '=IF(D5>=10000,"High Sales","Low Sales")',
            A6: '105',
            B6: 'Laptop',
            C6: 'South',
            D6: '50000',
            E6: '1',
            F6: '=IF(D6>=10000,"High Sales","Low Sales")',
            A8: 'Total Sales:',
            B8: '',
            C8: '',
            D8: '=SUM(D2:D6)',
            E8: 'Formula Lab:',
            F8: '=VLOOKUP(101,A2:E6,2,FALSE)',
            A9: 'Average Sales:',
            B9: '',
            C9: '',
            D9: '=AVERAGE(D2:D6)',
            E9: 'XLOOKUP 101:',
            F9: '=XLOOKUP(101,A2:A6,B2:B6,"Not Found")',
            A10: 'Highest Sales:',
            B10: '',
            C10: '',
            D10: '=MAX(D2:D6)',
            E10: 'North Sales:',
            F10: '=SUMIF(C2:C6,"North",D2:D6)',
            A11: 'Lowest Sales:',
            B11: '',
            C11: '',
            D11: '=MIN(D2:D6)',
            E11: 'South Orders:',
            F11: '=COUNTIF(C2:C6,"South")',
          },
        },
      },
    },
    presets: modulePresetsMap[moduleId] || modulePresetsMap.excel_mod_02,
  };
}

export function StudentExcelCourseView({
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
}: StudentExcelCourseViewProps) {
  const excelModules = useMemo(
    () =>
      modules
        .filter(
          (m) => m.programId === EXCEL_COURSE_PROGRAM_ID || m.id.startsWith('excel_mod_')
        )
        .sort((a, b) => a.orderIndex - b.orderIndex || a.weekNumber - b.weekNumber),
    [modules]
  );

  const [selectedModuleId, setSelectedModuleId] = useState<string>(
    excelModules[0]?.id || 'excel_mod_01'
  );
  const [selectedLessonId, setSelectedLessonId] = useState<string>('');
  const [activeTab, setActiveTab] = useState<LessonTab>('tutorial');
  const [showObjectives, setShowObjectives] = useState(true);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Formula injection into ExcelSimulator
  const [injectedFormula, setInjectedFormula] = useState<{
    formula: string;
    targetCell?: string;
    timestamp: number;
  } | null>(null);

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

  useEffect(() => {
    if (excelModules.length > 0 && !excelModules.some((m) => m.id === selectedModuleId)) {
      setSelectedModuleId(excelModules[0].id);
    }
  }, [excelModules, selectedModuleId]);

  const activeModule =
    excelModules.find((m) => m.id === selectedModuleId) || excelModules[0];
  const moduleSpec = EXCEL_COURSE_MODULES.find((m) => m.id === activeModule?.id);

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
  }, [activeModule?.id]);

  const completedIds = useMemo(
    () => new Set(lessonProgress.filter((p) => p.completed).map((p) => p.lessonId)),
    [lessonProgress]
  );

  const allExcelLessons = useMemo(() => {
    const modIds = new Set(excelModules.map((m) => m.id));
    return lessons.filter((l) => modIds.has(l.moduleId));
  }, [excelModules, lessons]);

  const completedExcelLessonsCount = allExcelLessons.filter((l) =>
    completedIds.has(l.id)
  ).length;
  const completedExcelModulesCount = excelModules.filter((m) => {
    const ml = lessons.filter((l) => l.moduleId === m.id);
    return ml.length > 0 && ml.every((l) => completedIds.has(l.id));
  }).length;
  const overallExcelPct =
    allExcelLessons.length > 0
      ? Math.round((completedExcelLessonsCount / allExcelLessons.length) * 100)
      : 0;

  // Resources for active module (written guides & datasets only)
  const moduleResources = useMemo(
    () => resources.filter((r) => r.moduleId === activeModule?.id && r.resourceType !== 'Video'),
    [resources, activeModule]
  );

  // Linked Quiz for active module
  const linkedQuiz = useMemo(() => {
    if (!activeModule) return undefined;
    const expectedId = getQuizIdForExcelModule(activeModule.id);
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

  // All Linked Assignments for active module
  const moduleAssignments = useMemo(() => {
    if (!activeModule) return [];
    const matched = assignments.filter((a) => a.moduleId === activeModule.id);
    if (matched.length > 0) return matched;
    const expectedId = getAssignmentIdForExcelModule(activeModule.id);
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
    () =>
      moduleAssignments.find((a) => a.id === selectedAssignmentId) ||
      moduleAssignments[0],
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

  const excelProjects = useMemo(
    () =>
      projects.filter(
        (p) =>
          p.id.startsWith('proj_excel_') ||
          (p.tools.length === 1 && p.tools[0] === 'Excel')
      ),
    [projects]
  );

  const simConfig = useMemo(
    () => getModuleSimulatorConfig(activeModule?.id || 'excel_mod_01'),
    [activeModule?.id]
  );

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

  const handleRunExcelFormula = (formula: string) => {
    setActiveTab('practice');
    setInjectedFormula({
      formula,
      targetCell: simConfig.defaultCell,
      timestamp: Date.now(),
    });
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
      let fileName = linkedSubmission?.fileName || 'excel_workbook_notes.txt';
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

  if (excelModules.length === 0) {
    return (
      <EmptyState
        icon={FileSpreadsheet}
        title="Excel Course Not Yet Available"
        description="Your administrator has not published the 8-module Excel Training Course yet."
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
              <span className="font-mono font-semibold text-emerald-700">
                EXCEL TRAINING COURSE
              </span>
              <span aria-hidden="true">·</span>
              <span>Beginner to Advanced</span>
              <span aria-hidden="true">·</span>
              <span>Suggested Duration: 2 Weeks (14 Days)</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              8-Module Microsoft Excel for Data Analysts
            </h1>
            <p className="text-sm text-slate-600 mt-1 max-w-3xl">
              Learn step-by-step with written formula guides, an interactive Excel sheet simulator,
              module MCQ quizzes, and 4 practical datasets & projects.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                downloadPortalFile(
                  '/api/datasets/excel-course-sales-sample',
                  'excel_sales_practice.csv'
                )
              }
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg transition-colors"
            >
              <Download className="w-4 h-4" />
              Sample Sales CSV
            </button>
            <button
              type="button"
              onClick={() =>
                downloadPortalFile(
                  '/api/datasets/excel-course-cheatsheet',
                  'excel_analyst_formula_reference.txt'
                )
              }
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
            >
              <FileText className="w-4 h-4" />
              Formula Guide (.txt)
            </button>
            <button
              type="button"
              onClick={onOpenProjects}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
            >
              <FolderKanban className="w-4 h-4" />
              Excel Projects
            </button>
          </div>
        </div>

        {/* Course Progress Strip */}
        <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-6 text-xs text-slate-600 tabular-nums">
            <span>
              Modules Completed:{' '}
              <strong className="text-slate-900 font-mono">
                {completedExcelModulesCount} / {excelModules.length}
              </strong>
            </span>
            <span>
              Lessons Completed:{' '}
              <strong className="text-slate-900 font-mono">
                {completedExcelLessonsCount} / {allExcelLessons.length}
              </strong>
            </span>
            <span>
              Course Progress:{' '}
              <strong className="text-emerald-700 font-mono">{overallExcelPct}%</strong>
            </span>
          </div>
          <div className="w-full sm:w-64 h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-600 rounded-full transition-all"
              style={{ width: `${overallExcelPct}%` }}
            />
          </div>
        </div>
      </header>

      {/* Main Layout: 8-Module Navigation Rail + Interactive Lesson Area */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 8-Module Rail */}
        <aside className="lg:col-span-4 xl:col-span-3 bg-white border border-slate-200 rounded-xl overflow-hidden lg:sticky lg:top-20">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50">
            <div className="text-xs font-semibold text-slate-900">
              Excel Course Modules (1–8)
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {excelModules.map((mod) => {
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
                          isSelected ? 'text-emerald-700' : 'text-slate-500'
                        }`}
                      >
                        Module {mod.weekNumber}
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
                                ? 'bg-emerald-600 text-white font-semibold'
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
                                  lesActive ? 'text-emerald-100' : 'text-slate-300'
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
                    <span className="font-mono font-semibold text-emerald-700">
                      Module {activeModule.weekNumber} of {excelModules.length}
                    </span>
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
                        <Target className="w-3.5 h-3.5 text-emerald-600" />
                        Learning Objectives
                      </h3>
                      <ul className="space-y-1.5 text-xs text-slate-700">
                        {activeModule.objectives.map((obj, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="text-emerald-600 font-mono">·</span>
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
                          className="mt-3 inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-md"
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
                    { id: 'practice', label: 'Excel Formula Practice Sheet', icon: FileSpreadsheet },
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
                {/* Written Tutorial & Clickable Formula Examples */}
                {activeLesson && (
                  <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
                    <LessonMarkdownRenderer
                      content={activeLesson.content}
                      onRunExcelFormula={handleRunExcelFormula}
                    />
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

                {/* Downloadable Learning Materials */}
                {moduleResources.length > 0 && (
                  <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <FileText className="w-4 h-4 text-blue-600" />
                      Downloadable Learning Materials & Datasets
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

            {/* TAB 2: Live Excel Simulator Practice Sheet */}
            {activeTab === 'practice' && (
              <div className="space-y-4">
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs font-semibold text-slate-900 mb-1">
                    Guided Practice Exercise · {activeModule.title}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {activeModule.practicalExercise}
                  </p>
                </div>

                <ExcelSimulator
                  key={activeModule.id}
                  id="excel-course-simulator"
                  title={simConfig.title}
                  subtitle={simConfig.subtitle}
                  initialWorkbook={simConfig.workbook}
                  defaultSelectedCell={simConfig.defaultCell}
                  presets={simConfig.presets}
                  injectedFormula={injectedFormula}
                />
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
                                        ? 'border-emerald-600 bg-emerald-50/70 text-slate-900 font-medium'
                                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                                    }`}
                                  >
                                    <input
                                      type="radio"
                                      name={`quiz_${qq.id}`}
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
                          className="px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 rounded-lg transition-colors"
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

            {/* TAB 4: Module Assignment Submission + Marks + 4 Excel Practical Projects */}
            {activeTab === 'assignment' && (
              <div className="space-y-6">
                {moduleAssignments.length > 1 && (
                  <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs font-semibold text-slate-700">
                      Module Assignments ({moduleAssignments.length})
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
                                ? 'bg-indigo-600 text-white border-indigo-600'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            {asgn.assignmentScope === 'chapter'
                              ? `Chapter Lab ${idx + 1}: `
                              : `Lab ${idx + 1}: `}
                            {asgn.title.replace(/^Excel Assignment \d+:\s*/, '')}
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
                              : 'Module-wise Excel Assignment'}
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

                          <label className="flex items-center gap-2 p-3 border border-dashed border-slate-300 rounded-lg text-xs text-slate-700 cursor-pointer hover:border-emerald-500">
                            <FileUp className="w-4 h-4 text-emerald-600" />
                            <span>
                              {uploadFile
                                ? uploadFile.name
                                : linkedSubmission?.fileName
                                  ? `Current file: ${linkedSubmission.fileName} (click to replace)`
                                  : 'Upload .xlsx, .csv, or .pdf workbook'}
                            </span>
                            <input
                              type="file"
                              accept=".xlsx,.xls,.csv,.pdf,.txt,.png"
                              className="hidden"
                              onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                            />
                          </label>

                          <textarea
                            rows={3}
                            value={assignmentNotes}
                            onChange={(e) => setAssignmentNotes(e.target.value)}
                            placeholder="Summarize the formulas used, regional totals, or your 5 business insights..."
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

                {/* 4 Practical Excel Projects Showcase */}
                {excelProjects.length > 0 && (
                  <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-base font-bold text-slate-900">
                          4 Practical Excel Portfolio Projects
                        </h3>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Download starter datasets and submit your finished Excel workbooks in the
                          Projects tab.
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
                      {excelProjects.map((proj) => (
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
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-md"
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
              modules={excelModules}
              activeModuleId={activeModule.id}
              accentColor="emerald"
              onSelectModule={(targetModuleId) => {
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
