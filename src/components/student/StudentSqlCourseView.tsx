import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  ClipboardCheck,
  Clock,
  Code2,
  Database,
  Download,
  ExternalLink,
  Eye,
  FileText,
  FileUp,
  FolderKanban,
  HelpCircle,
  Play,
  RotateCcw,
  Table2,
  Terminal,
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
  SQL_COURSE_MODULES,
  SQL_COURSE_PROGRAM_ID,
  SqlSectionKey,
  getAssignmentIdForSqlModule,
  getQuizIdForSqlModule,
} from '../../lib/sqlCourseData';
import {
  SQL_CODING_CHALLENGES,
  SQL_LAB_PRESETS,
  SQL_TABLES,
  SqlChallengeCheckResult,
  SqlCodingChallenge,
  SqlTableName,
  runSqlQuerySimulation,
  verifySqlChallengeResult,
} from '../../lib/sqlLabEngine';
import { downloadPortalFile, uploadPortalFile } from '../../lib/fileUpload';
import { LessonMarkdownRenderer } from '../ui/LessonMarkdownRenderer';
import { EmptyState, StatusTag, SubmissionHistoryTimeline } from '../ui/PortalPrimitives';
import { LessonNotesPanel } from './LessonNotesPanel';
import { ModuleStepBar } from './ModuleStepBar';

interface StudentSqlCourseViewProps {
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
type SectionFilter = 'All' | SqlSectionKey;
type SqlLabMode = 'challenges' | 'sandbox';

const SOLVED_CHALLENGES_STORAGE_KEY = 'sql_coding_challenges_solved_v1';

function loadSolvedChallengeIds(): string[] {
  try {
    const raw = window.localStorage.getItem(SOLVED_CHALLENGES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function StudentSqlCourseView({
  modules: allModules,
  lessons: allLessons,
  resources: allResources,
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
}: StudentSqlCourseViewProps) {
  const sqlModules = useMemo(
    () =>
      allModules
        .filter((m) => m.programId === SQL_COURSE_PROGRAM_ID || m.id.startsWith('sql_mod_'))
        .sort((a, b) => a.orderIndex - b.orderIndex || a.weekNumber - b.weekNumber),
    [allModules]
  );

  const [sectionFilter, setSectionFilter] = useState<SectionFilter>('All');
  const [selectedModuleId, setSelectedModuleId] = useState<string>(
    sqlModules[0]?.id || 'sql_mod_01'
  );
  const [activeTab, setActiveTab] = useState<LessonTab>('tutorial');
  const [selectedLessonId, setSelectedLessonId] = useState<string>('');
  const [showObjectives, setShowObjectives] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');

  // SQL Runner & Interactive Challenges state
  const [labMode, setLabMode] = useState<SqlLabMode>('challenges');
  const [solvedChallengeIds, setSolvedChallengeIds] = useState<string[]>(() =>
    loadSolvedChallengeIds()
  );
  const [activeChallengeId, setActiveChallengeId] = useState<string>(
    SQL_CODING_CHALLENGES[0]?.id || 'sql_ch_01'
  );
  const [showChallengeHint, setShowChallengeHint] = useState(false);
  const [challengeCheck, setChallengeCheck] = useState<SqlChallengeCheckResult | null>(null);
  const [sqlInput, setSqlInput] = useState(
    SQL_CODING_CHALLENGES[0]?.starterQuery || SQL_LAB_PRESETS.sql_mod_01[0].query
  );
  const [sqlResult, setSqlResult] = useState(() =>
    runSqlQuerySimulation(SQL_LAB_PRESETS.sql_mod_01[0].query)
  );
  const [previewTable, setPreviewTable] = useState<SqlTableName>('orders');

  // Quiz state
  const [quizStarted, setQuizStarted] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [submittingQuiz, setSubmittingQuiz] = useState(false);
  const [justSubmittedQuizId, setJustSubmittedQuizId] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  // Assignment state
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string>('');
  const [file, setFile] = useState<File | null>(null);
  const [notes, setNotes] = useState('');
  const [uploadingAssignment, setUploadingAssignment] = useState(false);
  const [asgnNotice, setAsgnNotice] = useState('');

  useEffect(() => {
    if (sqlModules.length > 0 && !sqlModules.some((m) => m.id === selectedModuleId)) {
      setSelectedModuleId(sqlModules[0].id);
    }
  }, [sqlModules, selectedModuleId]);

  const activeModule = sqlModules.find((m) => m.id === selectedModuleId) || sqlModules[0];
  const activeMeta = useMemo(
    () => SQL_COURSE_MODULES.find((m) => m.id === activeModule?.id),
    [activeModule]
  );

  const completedLessonIds = useMemo(
    () => new Set(lessonProgress.filter((p) => p.completed).map((p) => p.lessonId)),
    [lessonProgress]
  );

  const sqlModuleLessonsMap = useMemo(() => {
    const map = new Map<string, Lesson[]>();
    for (const m of sqlModules) {
      map.set(
        m.id,
        allLessons
          .filter((l) => l.moduleId === m.id)
          .sort((a, b) => a.orderIndex - b.orderIndex)
      );
    }
    return map;
  }, [sqlModules, allLessons]);

  const totalSqlLessons = useMemo(() => {
    const modIds = new Set(sqlModules.map((m) => m.id));
    return allLessons.filter((l) => modIds.has(l.moduleId));
  }, [sqlModules, allLessons]);

  const completedSqlLessonsCount = totalSqlLessons.filter((l) =>
    completedLessonIds.has(l.id)
  ).length;

  const completedSqlModulesCount = sqlModules.filter((m) => {
    const modLessons = sqlModuleLessonsMap.get(m.id) || [];
    return modLessons.length > 0 && modLessons.every((l) => completedLessonIds.has(l.id));
  }).length;

  const overallCoursePct =
    totalSqlLessons.length > 0
      ? Math.round((completedSqlLessonsCount / totalSqlLessons.length) * 100)
      : 0;

  const moduleLessons = activeModule ? sqlModuleLessonsMap.get(activeModule.id) || [] : [];
  const activeLesson =
    moduleLessons.find((l) => l.id === selectedLessonId) || moduleLessons[0];

  const moduleResources = useMemo(
    () => (activeModule ? allResources.filter((r) => r.moduleId === activeModule.id) : []),
    [allResources, activeModule]
  );

  const linkedQuiz = useMemo(() => {
    if (!activeModule) return undefined;
    const expectedId = getQuizIdForSqlModule(activeModule.id);
    return (
      quizzes.find((q) => q.id === expectedId) ||
      quizzes.find((q) => q.moduleId === activeModule.id)
    );
  }, [activeModule, quizzes]);

  const linkedQuestions = useMemo(
    () =>
      linkedQuiz
        ? quizQuestions
            .filter((qq) => qq.quizId === linkedQuiz.id)
            .sort((a, b) => a.orderIndex - b.orderIndex)
        : [],
    [linkedQuiz, quizQuestions]
  );

  const linkedQuizAttempts = useMemo(
    () => (linkedQuiz ? quizAttempts.filter((qa) => qa.quizId === linkedQuiz.id) : []),
    [linkedQuiz, quizAttempts]
  );

  const bestQuizAttempt = useMemo(() => {
    if (linkedQuizAttempts.length === 0) return undefined;
    return [...linkedQuizAttempts].sort((a, b) => b.percentage - a.percentage)[0];
  }, [linkedQuizAttempts]);

  const moduleAssignments = useMemo(() => {
    if (!activeModule) return [];
    const expectedId = getAssignmentIdForSqlModule(activeModule.id);
    const list = assignments.filter((a) => a.moduleId === activeModule.id);
    return [...list].sort((a, b) => {
      if (a.id === expectedId) return -1;
      if (b.id === expectedId) return 1;
      return a.id.localeCompare(b.id);
    });
  }, [activeModule, assignments]);

  const linkedAssignment = useMemo(() => {
    if (moduleAssignments.length === 0) return undefined;
    return (
      moduleAssignments.find((a) => a.id === selectedAssignmentId) || moduleAssignments[0]
    );
  }, [moduleAssignments, selectedAssignmentId]);

  const linkedAssignmentFiles = useMemo(
    () =>
      linkedAssignment
        ? assignmentFiles.filter((af) => af.assignmentId === linkedAssignment.id)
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

  const sqlProjects = useMemo(
    () =>
      projects.filter(
        (p) =>
          p.id.startsWith('proj_sql_') ||
          p.tools.some((t) => t.toLowerCase().includes('sql'))
      ),
    [projects]
  );

  const presets = useMemo(
    () => SQL_LAB_PRESETS[activeModule?.id || 'sql_mod_01'] || SQL_LAB_PRESETS.sql_mod_01,
    [activeModule]
  );

  const moduleChallenges = useMemo(
    () =>
      SQL_CODING_CHALLENGES.filter(
        (ch) => ch.moduleId === (activeModule?.id || 'sql_mod_01')
      ),
    [activeModule]
  );

  const activeChallenge: SqlCodingChallenge | undefined = useMemo(
    () => moduleChallenges.find((ch) => ch.id === activeChallengeId) || moduleChallenges[0],
    [moduleChallenges, activeChallengeId]
  );

  useEffect(() => {
    setSelectedLessonId('');
    setSelectedAssignmentId('');
    setQuizStarted(false);
    setAnswers({});
    setJustSubmittedQuizId(null);
    setAsgnNotice('');
    setNotes('');
    setFile(null);
    setShowChallengeHint(false);
    setChallengeCheck(null);
    const firstChallenge = moduleChallenges[0];
    if (labMode === 'challenges' && firstChallenge) {
      setActiveChallengeId(firstChallenge.id);
      setSqlInput(firstChallenge.starterQuery);
      setSqlResult(runSqlQuerySimulation(firstChallenge.starterQuery));
    } else {
      const firstPreset = presets[0];
      if (firstPreset) {
        setSqlInput(firstPreset.query);
        setSqlResult(runSqlQuerySimulation(firstPreset.query));
      }
    }
  }, [activeModule?.id]);

  useEffect(() => {
    if (!quizStarted || !linkedQuiz) return;
    timerRef.current = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          if (timerRef.current) window.clearInterval(timerRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [quizStarted, linkedQuiz?.id]);

  const filteredModules = useMemo(() => {
    if (sectionFilter === 'All') return sqlModules;
    const allowedIds = new Set(
      SQL_COURSE_MODULES.filter((m) => m.sectionName === sectionFilter).map((m) => m.id)
    );
    return sqlModules.filter((m) => allowedIds.has(m.id));
  }, [sqlModules, sectionFilter]);

  const handleToggle = async (lesson: Lesson) => {
    setActionError('');
    setTogglingId(lesson.id);
    try {
      await onToggleLesson(lesson, !completedLessonIds.has(lesson.id));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to update lesson status.');
    } finally {
      setTogglingId(null);
    }
  };

  const handleStartQuiz = () => {
    if (!linkedQuiz) return;
    setAnswers({});
    setJustSubmittedQuizId(null);
    setSecondsLeft((linkedQuiz.durationMinutes || 12) * 60);
    setQuizStarted(true);
  };

  const handleSubmitQuiz = async () => {
    if (!linkedQuiz || linkedQuestions.length === 0) return;
    setSubmittingQuiz(true);
    setActionError('');
    try {
      let score = 0;
      let totalPoints = 0;
      const answerList: number[] = [];
      linkedQuestions.forEach((q) => {
        const chosen = answers[q.id] ?? -1;
        answerList.push(chosen);
        totalPoints += q.points;
        if (chosen === q.correctIndex) score += q.points;
      });
      const percentage = totalPoints > 0 ? Math.round((score / totalPoints) * 100) : 0;
      const passed = percentage >= (linkedQuiz.passingPercentage || 70);
      const timeSpentSeconds = Math.max(
        1,
        (linkedQuiz.durationMinutes || 12) * 60 - secondsLeft
      );
      await onSubmitAttempt({
        quizId: linkedQuiz.id,
        quizTitle: linkedQuiz.title,
        answers: answerList,
        score,
        totalPoints,
        percentage,
        passed,
        timeSpentSeconds,
      });
      setQuizStarted(false);
      setJustSubmittedQuizId(linkedQuiz.id);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to submit quiz attempt.');
    } finally {
      setSubmittingQuiz(false);
    }
  };

  const handleUploadAssignment = async (status: 'In Progress' | 'Submitted') => {
    if (!linkedAssignment) return;
    setUploadingAssignment(true);
    setAsgnNotice('');
    setActionError('');
    try {
      let fileUrl = linkedSubmission?.fileUrl || '';
      let fileName = linkedSubmission?.fileName || 'sql_solution_queries.sql';
      let fileType = linkedSubmission?.fileType || 'SQL';
      let fileSize = linkedSubmission?.fileSize || 0;

      if (file) {
        const uploaded = await uploadPortalFile(file);
        fileUrl = uploaded.fileUrl;
        fileName = uploaded.fileName;
        fileType = uploaded.fileType;
        fileSize = uploaded.fileSize;
      } else if (!fileUrl && notes.trim()) {
        fileUrl = 'inline://sql-notes';
      }

      if (!fileUrl && status === 'Submitted') {
        setActionError('Please upload your .sql script or add query notes before submitting.');
        return;
      }

      await onSubmitAssignment({
        assignmentId: linkedAssignment.id,
        status,
        fileName,
        fileUrl,
        fileType,
        fileSize,
        notes: notes.trim() || linkedSubmission?.notes || '',
      });
      setFile(null);
      setAsgnNotice(
        status === 'Submitted'
          ? 'SQL assignment submitted for mentor review.'
          : 'Draft progress saved.'
      );
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to save assignment submission.');
    } finally {
      setUploadingAssignment(false);
    }
  };

  const handleSelectChallenge = (challenge: SqlCodingChallenge) => {
    setLabMode('challenges');
    setActiveChallengeId(challenge.id);
    setShowChallengeHint(false);
    setChallengeCheck(null);
    setSqlInput(challenge.starterQuery);
    setSqlResult(runSqlQuerySimulation(challenge.starterQuery));
  };

  const handleCheckChallenge = () => {
    if (!activeChallenge) {
      setSqlResult(runSqlQuerySimulation(sqlInput));
      return;
    }
    const result = verifySqlChallengeResult(activeChallenge, sqlInput);
    setChallengeCheck(result);
    setSqlResult(result.execution);
    if (result.passed && !solvedChallengeIds.includes(activeChallenge.id)) {
      const next = [...solvedChallengeIds, activeChallenge.id];
      setSolvedChallengeIds(next);
      try {
        window.localStorage.setItem(SOLVED_CHALLENGES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
    }
  };

  if (sqlModules.length === 0) {
    return (
      <EmptyState
        icon={Database}
        title="SQL Track Not Loaded"
        description="Your SQL for Data Analytics modules are being synchronized."
      />
    );
  }

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const previewRows = SQL_TABLES[previewTable];
  const previewCols = Object.keys(previewRows[0] || {});

  return (
    <div className="space-y-6">
      {/* Course Header Banner */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold text-indigo-700 mb-1.5">
              <Database className="w-4 h-4" />
              SQL FOR DATA ANALYTICS · 2 WEEKS (14 DAYS) · 8 MODULES
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              Relational SQL, Joins, CTEs &amp; Window Functions
            </h2>
            <p className="text-sm text-slate-600 mt-1 leading-relaxed">
              Write and execute real SQL queries against multi-table retail &amp; customer datasets,
              master GROUP BY, Joins, CTEs, and Window Functions, and complete 4 portfolio projects.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                downloadPortalFile('/api/datasets/sql-retail-schema', 'retail_analytics_schema.sql')
              }
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-indigo-800 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Retail Schema (.sql)
            </button>
            <button
              type="button"
              onClick={() =>
                downloadPortalFile('/api/datasets/sql-customer-orders', 'customer_orders_schema_and_seed.sql')
              }
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Customer Orders (.sql)
            </button>
            <button
              type="button"
              onClick={() =>
                downloadPortalFile('/api/datasets/sql-cheatsheet', 'sql_analyst_query_reference.txt')
              }
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              <FileText className="w-3.5 h-3.5" />
              SQL Cheat Sheet
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
          <div className="md:col-span-2">
            <div className="flex items-center justify-between text-xs text-slate-600 mb-1.5">
              <span className="font-medium">
                Track Completion ({completedSqlLessonsCount}/{totalSqlLessons.length} lessons ·{' '}
                {completedSqlModulesCount}/{sqlModules.length} modules)
              </span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {overallCoursePct}%
              </span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-600 rounded-full transition-all"
                style={{ width: `${overallCoursePct}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-start md:justify-end gap-3">
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-700 bg-indigo-50 border border-indigo-200 px-2.5 py-1 rounded-md font-mono font-medium">
              <Award className="w-3.5 h-3.5 text-indigo-600" />
              {solvedChallengeIds.length}/{SQL_CODING_CHALLENGES.length} Challenges
            </span>
            <div className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-slate-400" />
              <span className="text-xs text-slate-600">
                Pace: <strong className="text-slate-900">~4 modules / week</strong>
              </span>
            </div>
          </div>
        </div>
      </section>

      {actionError && (
        <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
          {actionError}
        </div>
      )}

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Module Navigation Sidebar */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap gap-1.5 pb-3 border-b border-slate-100">
            {(
              [
                'All',
                'SQL Foundations',
                'Filtering & Joins',
                'CTEs & Window Functions',
                'Views, Optimization & Case Studies',
              ] as SectionFilter[]
            ).map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => setSectionFilter(sec)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors ${
                  sectionFilter === sec
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {sec}
              </button>
            ))}
          </div>

          <div className="space-y-1.5">
            {filteredModules.map((mod) => {
              const modLessons = sqlModuleLessonsMap.get(mod.id) || [];
              const doneCount = modLessons.filter((l) => completedLessonIds.has(l.id)).length;
              const allDone = modLessons.length > 0 && doneCount === modLessons.length;
              const isSelected = mod.id === activeModule?.id;
              const meta = SQL_COURSE_MODULES.find((m) => m.id === mod.id);

              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => setSelectedModuleId(mod.id)}
                  className={`w-full text-left p-3 rounded-lg border transition-colors ${
                    isSelected
                      ? 'bg-indigo-50/70 border-indigo-400'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-500">
                    <span>
                      MODULE {mod.weekNumber} · {meta?.sectionName || 'SQL'}
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      {allDone ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Circle className="w-3.5 h-3.5 text-slate-300" />
                      )}
                      {doneCount}/{modLessons.length}
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-slate-900 mt-1 line-clamp-2">
                    {mod.title.replace(/^Module \d+:\s*/, '')}
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Active Module Workspace */}
        <div className="lg:col-span-8 space-y-5">
          {activeModule && (
            <>
              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-mono text-indigo-700 font-semibold">
                      MODULE {activeModule.weekNumber} OF {sqlModules.length} ·{' '}
                      {activeMeta?.sectionName || 'SQL Analytics'}
                    </div>
                    <h3 className="text-lg sm:text-xl font-bold text-slate-900 mt-1">
                      {activeModule.title}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowObjectives(!showObjectives)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md"
                  >
                    Learning Objectives
                    {showObjectives ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>

                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  {activeModule.description}
                </p>

                {showObjectives && (
                  <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <div className="text-xs font-semibold text-slate-800 mb-1.5">
                        Key Learning Outcomes
                      </div>
                      <ul className="space-y-1.5 text-xs text-slate-600 list-disc pl-4">
                        {activeModule.objectives.map((obj, idx) => (
                          <li key={idx}>{obj}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="bg-indigo-50/70 border border-indigo-200 rounded-lg p-3.5">
                      <div className="text-xs font-semibold text-indigo-900 flex items-center gap-1.5 mb-1">
                        <Wrench className="w-3.5 h-3.5" />
                        Module Practical Exercise
                      </div>
                      <p className="text-xs text-indigo-800 leading-relaxed">
                        {activeModule.practicalExercise}
                      </p>
                    </div>
                  </div>
                )}

                {/* 4-Tab Switcher */}
                <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap gap-2">
                  {(
                    [
                      { id: 'tutorial', label: 'Written Tutorial', icon: BookOpen },
                      { id: 'lab', label: 'Interactive SQL Runner', icon: Terminal },
                      { id: 'quiz', label: 'Module Quiz', icon: ClipboardCheck },
                      { id: 'assignment', label: 'Lab Assignment', icon: FileUp },
                    ] as const
                  ).map((tab) => {
                    const Icon = tab.icon;
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
                          active
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* TAB 1: WRITTEN TUTORIAL */}
              {activeTab === 'tutorial' && (
                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                  {moduleLessons.length > 1 && (
                    <div className="flex flex-wrap gap-2">
                      {moduleLessons.map((les, idx) => {
                        const done = completedLessonIds.has(les.id);
                        const active = les.id === activeLesson?.id;
                        return (
                          <button
                            key={les.id}
                            type="button"
                            onClick={() => setSelectedLessonId(les.id)}
                            className={`inline-flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border transition-colors ${
                              active
                                ? 'border-indigo-500 bg-indigo-50 text-indigo-900'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {done ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Circle className="w-3.5 h-3.5 text-slate-400" />
                            )}
                            Lesson {idx + 1}: {les.title}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {activeLesson && (
                    <div className="space-y-5">
                      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
                        <div>
                          <h4 className="text-base font-bold text-slate-900">
                            {activeLesson.title}
                          </h4>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {activeLesson.summary} · {activeLesson.durationMinutes} mins
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={togglingId === activeLesson.id}
                          onClick={() => handleToggle(activeLesson)}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
                            completedLessonIds.has(activeLesson.id)
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-slate-900 text-white hover:bg-slate-800'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {completedLessonIds.has(activeLesson.id)
                            ? 'Completed'
                            : 'Mark Lesson Complete'}
                        </button>
                      </div>

                      <div className="prose prose-sm max-w-none">
                        <LessonMarkdownRenderer content={activeLesson.content} />
                      </div>

                      {moduleResources.length > 0 && (
                        <div className="pt-4 border-t border-slate-100">
                          <div className="text-xs font-semibold text-slate-800 mb-2.5">
                            Module Datasets &amp; SQL Scripts
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {moduleResources.map((res) => (
                              <button
                                key={res.id}
                                type="button"
                                onClick={() => downloadPortalFile(res.fileUrl, res.fileName)}
                                className="flex items-center justify-between gap-2 p-3 rounded-lg border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 text-left transition-colors"
                              >
                                <div className="min-w-0">
                                  <div className="text-xs font-semibold text-slate-900 truncate">
                                    {res.title}
                                  </div>
                                  <div className="text-[11px] font-mono text-slate-500 truncate">
                                    {res.resourceType} · {res.fileName}
                                  </div>
                                </div>
                                <Download className="w-4 h-4 text-indigo-600 shrink-0" />
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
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
                </div>
              )}

              {/* TAB 2: INTERACTIVE SQL RUNNER & CODING CHALLENGES */}
              {activeTab === 'lab' && (
                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h4 className="text-base font-bold text-slate-900 flex items-center gap-2">
                        <Terminal className="w-4 h-4 text-indigo-600" />
                        Interactive SQL Query Console &amp; Coding Challenges
                      </h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Live tables: <span className="font-mono">customers</span> (5),{' '}
                        <span className="font-mono">orders</span> (7),{' '}
                        <span className="font-mono">products</span> (4),{' '}
                        <span className="font-mono">support_tickets</span> (6).
                      </p>
                    </div>

                    <div className="inline-flex items-center rounded-lg bg-slate-100 p-1">
                      <button
                        type="button"
                        onClick={() => {
                          setLabMode('challenges');
                          setChallengeCheck(null);
                          if (activeChallenge) {
                            setSqlInput(activeChallenge.starterQuery);
                            setSqlResult(runSqlQuerySimulation(activeChallenge.starterQuery));
                          }
                        }}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                          labMode === 'challenges'
                            ? 'bg-indigo-600 text-white'
                            : 'text-slate-700 hover:text-slate-900'
                        }`}
                      >
                        <Code2 className="w-3.5 h-3.5" />
                        Coding Challenges ({moduleChallenges.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setLabMode('sandbox');
                          setChallengeCheck(null);
                          const p = presets[0];
                          if (p) {
                            setSqlInput(p.query);
                            setSqlResult(runSqlQuerySimulation(p.query));
                          }
                        }}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                          labMode === 'sandbox'
                            ? 'bg-indigo-600 text-white'
                            : 'text-slate-700 hover:text-slate-900'
                        }`}
                      >
                        <Terminal className="w-3.5 h-3.5" />
                        Preset Examples ({presets.length})
                      </button>
                    </div>
                  </div>

                  {/* Challenge Selector & Prompt Card */}
                  {labMode === 'challenges' && moduleChallenges.length > 0 && activeChallenge && (
                    <div className="space-y-3">
                      <div className="flex flex-wrap gap-2">
                        {moduleChallenges.map((ch, idx) => {
                          const isSelected = ch.id === activeChallenge.id;
                          const isSolved = solvedChallengeIds.includes(ch.id);
                          return (
                            <button
                              key={ch.id}
                              type="button"
                              onClick={() => handleSelectChallenge(ch)}
                              className={`inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors ${
                                isSelected
                                  ? 'bg-indigo-50 border-indigo-500 text-indigo-900'
                                  : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                              }`}
                            >
                              {isSolved ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              ) : (
                                <Circle className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                              )}
                              <span>
                                Challenge {idx + 1}: {ch.title}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-4 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2 py-0.5 text-[11px] font-mono font-semibold rounded ${
                                activeChallenge.difficulty === 'Interview'
                                  ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                  : activeChallenge.difficulty === 'Intermediate'
                                    ? 'bg-blue-100 text-blue-800 border border-blue-200'
                                    : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              }`}
                            >
                              {activeChallenge.difficulty}
                            </span>
                            <span className="text-xs font-bold text-slate-900">
                              {activeChallenge.title}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setShowChallengeHint(!showChallengeHint)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-indigo-800 bg-white hover:bg-indigo-100 border border-indigo-200 rounded-md"
                            >
                              <HelpCircle className="w-3 h-3" />
                              {showChallengeHint ? 'Hide Hint' : 'Hint'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setSqlInput(activeChallenge.solutionQuery);
                                setChallengeCheck(null);
                                setSqlResult(runSqlQuerySimulation(activeChallenge.solutionQuery));
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-md"
                            >
                              <Eye className="w-3 h-3" />
                              Reveal Solution
                            </button>
                          </div>
                        </div>

                        <p className="text-xs text-slate-700 leading-relaxed">
                          {activeChallenge.prompt}
                        </p>

                        {showChallengeHint && (
                          <div className="p-2.5 rounded-lg bg-white border border-indigo-200 text-xs text-indigo-900">
                            <strong>Hint:</strong> {activeChallenge.hint}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Preset Examples Bar */}
                  {labMode === 'sandbox' && (
                    <div className="flex flex-wrap gap-2">
                      {presets.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            setSqlInput(preset.query);
                            setChallengeCheck(null);
                            setSqlResult(runSqlQuerySimulation(preset.query));
                          }}
                          className="px-2.5 py-1.5 text-xs font-medium bg-indigo-50 text-indigo-800 hover:bg-indigo-100 border border-indigo-200 rounded-md transition-colors"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* SQL Query Editor */}
                  <div className="rounded-xl border border-slate-800 bg-slate-950 overflow-hidden">
                    <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 bg-slate-900 border-b border-slate-800">
                      <span className="text-[11px] font-mono text-slate-300">
                        sql_runner&gt; PostgreSQL / ANSI SQL Workbench
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const resetQ =
                              labMode === 'challenges' && activeChallenge
                                ? activeChallenge.starterQuery
                                : presets[0]?.query || '';
                            setSqlInput(resetQ);
                            setChallengeCheck(null);
                            setSqlResult(runSqlQuerySimulation(resetQ));
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:text-white rounded"
                        >
                          <RotateCcw className="w-3 h-3" />
                          Reset
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setChallengeCheck(null);
                            setSqlResult(runSqlQuerySimulation(sqlInput));
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-white bg-slate-700 hover:bg-slate-600 rounded-md transition-colors"
                        >
                          <Play className="w-3 h-3" />
                          Run Query
                        </button>
                        {labMode === 'challenges' && activeChallenge && (
                          <button
                            type="button"
                            onClick={handleCheckChallenge}
                            className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-md transition-colors"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            Check Solution
                          </button>
                        )}
                      </div>
                    </div>
                    <textarea
                      rows={9}
                      value={sqlInput}
                      onChange={(e) => setSqlInput(e.target.value)}
                      spellCheck={false}
                      className="w-full p-4 bg-slate-950 text-sky-300 font-mono text-xs leading-relaxed focus:outline-none resize-y"
                    />
                  </div>

                  {/* Automated Challenge Verification Banner */}
                  {challengeCheck && (
                    <div
                      className={`p-3.5 rounded-xl border text-xs flex items-start gap-2.5 ${
                        challengeCheck.passed
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                          : 'bg-amber-50 border-amber-200 text-amber-900'
                      }`}
                    >
                      {challengeCheck.passed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <div className="font-semibold">
                          {challengeCheck.passed ? 'Challenge Verified' : 'Needs Adjustment'}
                        </div>
                        <div className="mt-0.5">{challengeCheck.feedback}</div>
                      </div>
                    </div>
                  )}

                  {/* Query Execution Result */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-mono">
                      {sqlResult.status === 'ok' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                      )}
                      <span
                        className={
                          sqlResult.status === 'ok'
                            ? 'text-emerald-800 font-semibold'
                            : 'text-rose-700 font-semibold'
                        }
                      >
                        {sqlResult.message}
                      </span>
                    </div>

                    {sqlResult.headers && sqlResult.rows && (
                      <div className="overflow-x-auto bg-white border border-slate-200 rounded-lg">
                        <table className="w-full text-xs text-left">
                          <thead className="bg-slate-100 text-slate-700 font-mono">
                            <tr>
                              {sqlResult.headers.map((h) => (
                                <th key={h} className="px-3 py-2 font-semibold whitespace-nowrap">
                                  {h}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 font-mono">
                            {sqlResult.rows.length === 0 ? (
                              <tr>
                                <td
                                  colSpan={sqlResult.headers.length}
                                  className="px-3 py-4 text-center text-slate-500"
                                >
                                  (0 rows matched query conditions)
                                </td>
                              </tr>
                            ) : (
                              sqlResult.rows.map((row, idx) => (
                                <tr key={idx}>
                                  {sqlResult.headers!.map((h) => (
                                    <td
                                      key={h}
                                      className="px-3 py-2 text-slate-700 tabular-nums whitespace-nowrap"
                                    >
                                      {row[h] === null || row[h] === undefined
                                        ? 'NULL'
                                        : String(row[h])}
                                    </td>
                                  ))}
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  {/* Interactive Schema Browser */}
                  <div className="border border-slate-200 rounded-xl p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                        <Table2 className="w-4 h-4 text-indigo-600" />
                        Database Schema &amp; Table Preview
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {(['orders', 'customers', 'products', 'support_tickets'] as const).map((tbl) => (
                          <button
                            key={tbl}
                            type="button"
                            onClick={() => setPreviewTable(tbl)}
                            className={`px-2.5 py-1 text-[11px] font-mono font-medium rounded-md ${
                              previewTable === tbl
                                ? 'bg-indigo-600 text-white'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            {tbl} ({SQL_TABLES[tbl].length})
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="overflow-x-auto border border-slate-200 rounded-lg">
                      <table className="w-full text-[11px] text-left font-mono">
                        <thead className="bg-slate-50 text-slate-700">
                          <tr>
                            {previewCols.map((c) => (
                              <th key={c} className="px-3 py-2 font-semibold whitespace-nowrap">
                                {c}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {previewRows.map((r, i) => (
                            <tr key={i}>
                              {previewCols.map((c) => (
                                <td key={c} className="px-3 py-1.5 text-slate-600 whitespace-nowrap">
                                  {String(r[c] ?? 'NULL')}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: MODULE QUIZ */}
              {activeTab === 'quiz' && (
                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                  {!linkedQuiz ? (
                    <p className="text-xs text-slate-500">No quiz linked to this module yet.</p>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
                        <div>
                          <h4 className="text-base font-bold text-slate-900">{linkedQuiz.title}</h4>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {linkedQuiz.description} · {linkedQuestions.length} questions · Pass{' '}
                            {linkedQuiz.passingPercentage}%
                          </p>
                        </div>
                        {bestQuizAttempt && (
                          <StatusTag
                            status={bestQuizAttempt.passed ? 'Completed' : 'Resubmission Required'}
                          />
                        )}
                      </div>

                      {justSubmittedQuizId === linkedQuiz.id && bestQuizAttempt && (
                        <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                          Latest Quiz Result: <strong>{bestQuizAttempt.percentage}%</strong> (
                          {bestQuizAttempt.score}/{bestQuizAttempt.totalPoints} pts) —{' '}
                          {bestQuizAttempt.passed ? 'Passed!' : 'Keep practicing and try again.'}
                        </div>
                      )}

                      {!quizStarted ? (
                        <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-50 border border-slate-200 rounded-lg p-4">
                          <div className="text-xs text-slate-600 space-y-1">
                            <div>
                              Duration:{' '}
                              <strong className="text-slate-900">
                                {linkedQuiz.durationMinutes} minutes
                              </strong>
                            </div>
                            <div>
                              Best Score:{' '}
                              <strong className="text-slate-900 font-mono">
                                {bestQuizAttempt ? `${bestQuizAttempt.percentage}%` : 'Not attempted'}
                              </strong>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={handleStartQuiz}
                            className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
                          >
                            {linkedQuizAttempts.length > 0 ? 'Retake Quiz' : 'Start Module Quiz'}
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-5">
                          <div className="flex items-center justify-between text-xs font-mono text-slate-600 bg-slate-50 px-3 py-2 rounded-lg">
                            <span>Questions: {linkedQuestions.length}</span>
                            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                              <Clock className="w-3.5 h-3.5 text-indigo-600" />
                              {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
                            </span>
                          </div>

                          {linkedQuestions.map((qq, idx) => (
                            <div
                              key={qq.id}
                              className="p-4 rounded-lg border border-slate-200 space-y-2.5"
                            >
                              <div className="text-xs font-semibold text-slate-900">
                                {idx + 1}. {qq.prompt}
                              </div>
                              <div className="space-y-1.5">
                                {qq.options.map((opt, optIdx) => (
                                  <label
                                    key={optIdx}
                                    className={`flex items-center gap-2.5 p-2.5 rounded-md border text-xs cursor-pointer transition-colors ${
                                      answers[qq.id] === optIdx
                                        ? 'border-indigo-500 bg-indigo-50 text-indigo-900'
                                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                                    }`}
                                  >
                                    <input
                                      type="radio"
                                      name={`sql_quiz_${qq.id}`}
                                      checked={answers[qq.id] === optIdx}
                                      onChange={() =>
                                        setAnswers((prev) => ({ ...prev, [qq.id]: optIdx }))
                                      }
                                    />
                                    <span>{opt}</span>
                                  </label>
                                ))}
                              </div>
                            </div>
                          ))}

                          <button
                            type="button"
                            disabled={submittingQuiz}
                            onClick={handleSubmitQuiz}
                            className="w-full py-2.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-lg"
                          >
                            {submittingQuiz ? 'Grading Quiz...' : 'Submit Answers'}
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {/* TAB 4: LAB ASSIGNMENT */}
              {activeTab === 'assignment' && (
                <div className="space-y-4">
                  {moduleAssignments.length > 1 && (
                    <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="text-xs font-semibold text-slate-700">
                        Module Database Query Assignments ({moduleAssignments.length})
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {moduleAssignments.map((asgn, idx) => {
                          const sub = assignmentSubmissions.find(
                            (s) => s.assignmentId === asgn.id
                          );
                          const isActive = linkedAssignment?.id === asgn.id;
                          return (
                            <button
                              key={asgn.id}
                              type="button"
                              onClick={() => {
                                setSelectedAssignmentId(asgn.id);
                                setFile(null);
                                setNotes(sub?.notes || '');
                                setAsgnNotice('');
                                setActionError('');
                              }}
                              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors text-left ${
                                isActive
                                  ? 'bg-indigo-600 text-white border-indigo-600'
                                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                              }`}
                            >
                              {asgn.assignmentScope === 'chapter'
                                ? `Chapter Lab ${idx + 1}: `
                                : `Query Lab ${idx + 1}: `}
                              {asgn.title.replace(/^SQL Lab \d+:\s*/, '')}
                              {sub?.status === 'Evaluated' ? ' ✓' : ''}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                    {!linkedAssignment ? (
                      <p className="text-xs text-slate-500">No assignment linked to this module.</p>
                    ) : (
                      <>
                        <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
                          <div>
                            <div className="text-xs font-mono text-indigo-700 font-semibold mb-1">
                              {linkedAssignment.assignmentScope === 'chapter' || linkedAssignment.lessonId
                                ? `Chapter-wise${linkedAssignment.lessonTitle ? ` · ${linkedAssignment.lessonTitle}` : ''}`
                                : 'Module-wise SQL Assignment'}
                            </div>
                            <h4 className="text-base font-bold text-slate-900">
                              {linkedAssignment.title}
                            </h4>
                          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                            Due {linkedAssignment.dueDate} · Max {linkedAssignment.maxMarks} pts
                          </p>
                        </div>
                        <StatusTag status={linkedSubmission?.status || 'Not Started'} />
                      </div>

                      <p className="text-xs text-slate-700 leading-relaxed">
                        {linkedAssignment.instructions}
                      </p>

                      {linkedAssignment.tasks.length > 0 && (
                        <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                          <div className="text-xs font-semibold text-slate-800 mb-2">
                            Checklist Tasks
                          </div>
                          <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-4">
                            {linkedAssignment.tasks.map((t, idx) => (
                              <li key={idx}>{t}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {linkedAssignmentFiles.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {linkedAssignmentFiles.map((af) => (
                            <button
                              key={af.id}
                              type="button"
                              onClick={() => downloadPortalFile(af.fileUrl, af.fileName)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-800 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-md"
                            >
                              <Download className="w-3.5 h-3.5" />
                              {af.fileName}
                            </button>
                          ))}
                        </div>
                      )}

                      {linkedEvaluation && (
                        <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-1">
                          <div className="font-semibold">
                            Mentor Score: {linkedEvaluation.marks}/{linkedEvaluation.maxMarks}
                          </div>
                          <div>{linkedEvaluation.feedback}</div>
                        </div>
                      )}

                      {linkedSubmission && <SubmissionHistoryTimeline submission={linkedSubmission} />}

                      {asgnNotice && (
                        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                          {asgnNotice}
                        </div>
                      )}

                      <div className="space-y-3 pt-2 border-t border-slate-100">
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Upload SQL Script (.sql, .txt, .pdf, .csv)
                          </label>
                          <input
                            type="file"
                            accept=".sql,.txt,.pdf,.csv,.json"
                            onChange={(e) => setFile(e.target.files?.[0] || null)}
                            className="block w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            SQL Queries &amp; Analytical Findings
                          </label>
                          <textarea
                            rows={3}
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder={
                              linkedSubmission?.notes ||
                              'Paste your SQL queries or key business findings...'
                            }
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
                          />
                        </div>

                        <div className="flex flex-wrap gap-2.5">
                          <button
                            type="button"
                            disabled={uploadingAssignment}
                            onClick={() => handleUploadAssignment('In Progress')}
                            className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                          >
                            Save Draft
                          </button>
                          <button
                            type="button"
                            disabled={uploadingAssignment}
                            onClick={() => handleUploadAssignment('Submitted')}
                            className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-lg"
                          >
                            {uploadingAssignment ? 'Submitting...' : 'Submit Assignment'}
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                  </div>
                </div>
              )}

              {/* Linked SQL Portfolio Projects */}
              {sqlProjects.length > 0 && (
                <div className="bg-white border border-slate-200 rounded-xl p-6">
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                        <FolderKanban className="w-4 h-4 text-indigo-600" />
                        SQL Portfolio Projects ({sqlProjects.length})
                      </h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Apply Joins, CTEs, and Window Functions to real business datasets.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onOpenProjects}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                    >
                      Open Projects Tab
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {sqlProjects.map((proj) => (
                      <div
                        key={proj.id}
                        className="p-4 rounded-lg border border-slate-200 flex flex-col justify-between gap-2"
                      >
                        <div>
                          <div className="text-xs font-semibold text-slate-900">{proj.title}</div>
                          <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                            {proj.description}
                          </p>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                          <span>Due {proj.dueDate}</span>
                          <button
                            type="button"
                            onClick={onOpenProjects}
                            className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:text-indigo-700"
                          >
                            Submit
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <ModuleStepBar
                modules={sqlModules}
                activeModuleId={activeModule.id}
                accentColor="indigo"
                onSelectModule={(targetModuleId) => {
                  if (
                    sectionFilter !== 'All' &&
                    !filteredModules.some((m) => m.id === targetModuleId)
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
            </>
          )}
        </div>
      </div>
    </div>
  );
}
