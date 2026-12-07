import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Circle,
  Download,
  FileSpreadsheet,
  FileText,
  HelpCircle,
  ListChecks,
  Printer,
  Search,
  Target,
  Wrench,
} from 'lucide-react';
import {
  Assignment,
  Lesson,
  LessonProgress,
  LessonResource,
  SyllabusModule,
} from '../../types/portal';
import { downloadPortalFile } from '../../lib/fileUpload';
import { DETAILED_LESSONS } from '../../lib/detailedSyllabus';
import { EXCEL_COURSE_PROGRAM_ID } from '../../lib/excelCourseData';
import { POWERBI_COURSE_PROGRAM_ID } from '../../lib/powerBICourseData';
import { EmptyState } from '../ui/PortalPrimitives';
import { LessonMarkdownRenderer } from '../ui/LessonMarkdownRenderer';
import { InteractiveSheetSandbox } from './InteractiveSheetSandbox';
import { ExcelFormulaHelp } from '../ExcelFormulaHelp';

interface StudentSyllabusViewProps {
  modules: SyllabusModule[];
  lessons: Lesson[];
  resources: LessonResource[];
  lessonProgress: LessonProgress[];
  assignments: Assignment[];
  initialModuleId?: string;
  onToggleLesson: (lesson: Lesson, completed: boolean) => Promise<void>;
  onOpenAssignment: () => void;
}

export function StudentSyllabusView({
  modules: allModules,
  lessons: allLessons,
  resources,
  lessonProgress,
  assignments,
  initialModuleId,
  onToggleLesson,
  onOpenAssignment,
}: StudentSyllabusViewProps) {
  const modules = useMemo(
    () =>
      allModules.filter(
        (m) =>
          !m.id.startsWith('excel_mod_') &&
          m.programId !== EXCEL_COURSE_PROGRAM_ID &&
          !m.id.startsWith('pbi_mod_') &&
          m.programId !== POWERBI_COURSE_PROGRAM_ID
      ),
    [allModules]
  );

  const lessons = useMemo(() => {
    const coreIds = new Set(modules.map((m) => m.id));
    return allLessons.filter((l) => coreIds.has(l.moduleId));
  }, [allLessons, modules]);

  const [viewMode, setViewMode] = useState<'study' | 'formula_help' | 'full_outline'>('study');
  const [selectedModuleId, setSelectedModuleId] = useState<string>(
    initialModuleId || modules[0]?.id || ''
  );
  const [selectedLessonId, setSelectedLessonId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showObjectives, setShowObjectives] = useState(false);
  const [workspacePane, setWorkspacePane] = useState<'both' | 'sheet' | 'guide'>('guide');
  const [injectedFormula, setInjectedFormula] = useState<{
    formula: string;
    timestamp: number;
  } | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (initialModuleId) {
      setSelectedModuleId(initialModuleId);
      setSelectedLessonId('');
      setViewMode('study');
    }
  }, [initialModuleId]);

  const completedIds = useMemo(
    () => new Set(lessonProgress.filter((p) => p.completed).map((p) => p.lessonId)),
    [lessonProgress]
  );

  const getLessonStudyContent = (les: Lesson): string => {
    const detailed = DETAILED_LESSONS[les.id];
    if (detailed && (!les.content || les.content.trim().length < 700)) {
      return detailed.content;
    }
    return les.content;
  };

  const getLessonStudySummary = (les: Lesson): string => {
    const detailed = DETAILED_LESSONS[les.id];
    if (detailed && (!les.summary || les.summary.trim().length < 95)) {
      return detailed.summary;
    }
    return les.summary;
  };

  const filteredModules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return modules;
    return modules.filter((m) => {
      const modMatch =
        m.title.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q) ||
        `module ${m.weekNumber}`.includes(q) ||
        `week ${m.weekNumber}`.includes(q);
      if (modMatch) return true;
      return lessons.some(
        (l) =>
          l.moduleId === m.id &&
          (l.title.toLowerCase().includes(q) ||
            l.summary.toLowerCase().includes(q) ||
            getLessonStudyContent(l).toLowerCase().includes(q))
      );
    });
  }, [modules, lessons, searchQuery]);

  const activeModule =
    modules.find((m) => m.id === selectedModuleId) || filteredModules[0] || modules[0];

  const moduleLessons = useMemo(
    () =>
      lessons
        .filter((l) => l.moduleId === activeModule?.id)
        .sort((a, b) => a.orderIndex - b.orderIndex),
    [lessons, activeModule]
  );

  const orderedAllLessons = useMemo(() => {
    const modOrder = new Map(modules.map((m, idx) => [m.id, idx]));
    return [...lessons].sort((a, b) => {
      const mDiff =
        (modOrder.get(a.moduleId) ?? a.weekNumber) - (modOrder.get(b.moduleId) ?? b.weekNumber);
      if (mDiff !== 0) return mDiff;
      return a.orderIndex - b.orderIndex;
    });
  }, [modules, lessons]);

  const activeLesson =
    moduleLessons.find((l) => l.id === selectedLessonId) || moduleLessons[0];

  // Auto-open Study + Excel Working Area on Excel (Module 2) and Statistics (Module 5) lessons
  useEffect(() => {
    if (!activeLesson) return;
    const isSpreadsheetOrStats =
      activeLesson.id.startsWith('les_m02') ||
      activeLesson.id.startsWith('les_m05') ||
      getLessonStudyContent(activeLesson).includes('```excel');
    setWorkspacePane(isSpreadsheetOrStats ? 'both' : 'guide');
  }, [activeLesson?.id]);

  const activeLessonIndexInModule = activeLesson
    ? moduleLessons.findIndex((l) => l.id === activeLesson.id) + 1
    : 1;

  const activeGlobalIndex = activeLesson
    ? orderedAllLessons.findIndex((l) => l.id === activeLesson.id)
    : -1;
  const prevLesson = activeGlobalIndex > 0 ? orderedAllLessons[activeGlobalIndex - 1] : null;
  const nextLesson =
    activeGlobalIndex >= 0 && activeGlobalIndex < orderedAllLessons.length - 1
      ? orderedAllLessons[activeGlobalIndex + 1]
      : null;

  const moduleResources = useMemo(
    () => resources.filter((r) => r.moduleId === activeModule?.id && r.resourceType !== 'Video'),
    [resources, activeModule]
  );

  const relatedAssignments = useMemo(
    () => assignments.filter((a) => a.moduleId === activeModule?.id),
    [assignments, activeModule]
  );

  const navigateToLesson = (les: Lesson) => {
    setSelectedModuleId(les.moduleId);
    setSelectedLessonId(les.id);
    setViewMode('study');
  };

  const handleRunExcelFormula = (formula: string) => {
    setWorkspacePane((prev) => (prev === 'sheet' ? 'sheet' : 'both'));
    setInjectedFormula({ formula, timestamp: Date.now() });
    setTimeout(() => {
      document.getElementById('excel-working-area')?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }, 60);
  };

  const handleToggle = async (lesson: Lesson, forceState?: boolean) => {
    setErrorMsg('');
    setTogglingId(lesson.id);
    try {
      const nextCompleted =
        typeof forceState === 'boolean' ? forceState : !completedIds.has(lesson.id);
      await onToggleLesson(lesson, nextCompleted);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update lesson completion.');
    } finally {
      setTogglingId(null);
    }
  };

  const handleCompleteAndContinue = async () => {
    if (!activeLesson) return;
    if (!completedIds.has(activeLesson.id)) {
      await handleToggle(activeLesson, true);
    }
    if (nextLesson) {
      navigateToLesson(nextLesson);
    }
  };

  if (modules.length === 0) {
    return (
      <EmptyState
        icon={BookOpen}
        title="Syllabus Not Yet Published"
        description="Your internship administrator has not published curriculum modules yet. Check back shortly."
      />
    );
  }

  const totalCompletedLessons = lessons.filter((l) => completedIds.has(l.id)).length;
  const overallPct =
    lessons.length > 0 ? Math.round((totalCompletedLessons / lessons.length) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Editorial Top Curriculum Bar */}
      <header className="bg-white border border-slate-200 rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-4 no-print">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>{modules.length} Modules</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{lessons.length} Written Study Guides</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono font-medium text-slate-700 tabular-nums">
              {totalCompletedLessons}/{lessons.length} done ({overallPct}%)
            </span>
          </div>
          <div className="w-48 h-1.5 bg-slate-100 rounded-full mt-2 overflow-hidden">
            <div
              className="h-full bg-blue-600 rounded-full transition-all"
              style={{ width: `${overallPct}%` }}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 bg-slate-100 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => setViewMode('study')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                viewMode === 'study'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              Interactive Study
            </button>
            <button
              type="button"
              onClick={() => setViewMode('formula_help')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                viewMode === 'formula_help'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              Formula Help
            </button>
            <button
              type="button"
              onClick={() => setViewMode('full_outline')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                viewMode === 'full_outline'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ListChecks className="w-3.5 h-3.5" />
              Full Outline
            </button>
          </div>

          {viewMode === 'full_outline' && (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
            >
              <Printer className="w-3.5 h-3.5" />
              Print
            </button>
          )}
        </div>
      </header>

      {viewMode === 'formula_help' ? (
        <ExcelFormulaHelp />
      ) : viewMode === 'full_outline' ? (
        /* Full 10-Module Curriculum Outline */
        <div className="space-y-5">
          {filteredModules.map((mod) => {
            const modLessons = lessons
              .filter((l) => l.moduleId === mod.id)
              .sort((a, b) => a.orderIndex - b.orderIndex);
            const doneCount = modLessons.filter((l) => completedIds.has(l.id)).length;
            const modResources = resources.filter(
              (r) => r.moduleId === mod.id && r.resourceType !== 'Video'
            );

            return (
              <section
                key={mod.id}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
                  <div>
                    <div className="text-xs font-mono text-blue-700">
                      Module {String(mod.weekNumber).padStart(2, '0')}
                    </div>
                    <h2 className="text-lg sm:text-xl font-bold text-slate-900 mt-0.5">
                      {mod.title.replace(/^Module \d+:\s*/i, '')}
                    </h2>
                    <p className="text-sm text-slate-600 mt-1.5 leading-relaxed max-w-4xl">
                      {mod.description}
                    </p>
                  </div>
                  <span className="text-xs font-mono text-slate-600 tabular-nums shrink-0">
                    {doneCount}/{modLessons.length} completed
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-xs font-semibold text-slate-900 flex items-center gap-1.5 mb-2">
                      <Target className="w-3.5 h-3.5 text-blue-600" />
                      Module Objectives
                    </h3>
                    <ul className="space-y-1.5 text-xs text-slate-700">
                      {mod.objectives.map((obj, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="text-blue-600 font-mono">·</span>
                          <span>{obj}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold text-slate-900 flex items-center gap-1.5 mb-2">
                      <Wrench className="w-3.5 h-3.5 text-indigo-600" />
                      Hands-On Practical Exercise
                    </h3>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      {mod.practicalExercise}
                    </p>
                  </div>
                </div>

                <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg overflow-hidden">
                  {modLessons.map((les, idx) => {
                    const isDone = completedIds.has(les.id);
                    return (
                      <div
                        key={les.id}
                        className="p-4 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            {isDone ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            ) : (
                              <Circle className="w-4 h-4 text-slate-300 shrink-0" />
                            )}
                            <span className="text-sm font-semibold text-slate-900">
                              {idx + 1}. {les.title}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 mt-1 pl-6 leading-relaxed">
                            {getLessonStudySummary(les)}
                          </p>
                        </div>
                        <div className="flex items-center gap-3 pl-6 sm:pl-0 shrink-0 no-print">
                          <span className="text-xs text-slate-500 font-mono tabular-nums">
                            {les.durationMinutes} min
                          </span>
                          <button
                            type="button"
                            onClick={() => navigateToLesson(les)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors"
                          >
                            Open Guide
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {modResources.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 pt-1 no-print">
                    <span className="text-xs font-medium text-slate-500">Datasets & Files:</span>
                    {modResources.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => downloadPortalFile(r.fileUrl, r.fileName)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md"
                      >
                        <Download className="w-3 h-3" />
                        {r.fileName}
                      </button>
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      ) : (
        /* Interactive Study Workspace: Left Accordion Rail + Right Editorial Workbook + Excel Sheet */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Module & Lesson Accordion Rail */}
          <aside className="lg:col-span-4 xl:col-span-3 bg-white border border-slate-200 rounded-xl overflow-hidden lg:sticky lg:top-20 no-print">
            <div className="p-3.5 border-b border-slate-200">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Find VLOOKUP, SQL, DAX..."
                  className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div className="divide-y divide-slate-100 max-h-[700px] overflow-y-auto">
              {filteredModules.map((mod) => {
                const modLessons = lessons
                  .filter((l) => l.moduleId === mod.id)
                  .sort((a, b) => a.orderIndex - b.orderIndex);
                const done = modLessons.filter((l) => completedIds.has(l.id)).length;
                const isSelected = activeModule?.id === mod.id;
                const allDone = modLessons.length > 0 && done === modLessons.length;

                return (
                  <div key={mod.id} className={isSelected ? 'bg-slate-50/70' : 'bg-white'}>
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
                          className={`font-mono font-medium ${
                            isSelected ? 'text-blue-700' : 'text-slate-500'
                          }`}
                        >
                          Module {String(mod.weekNumber).padStart(2, '0')}
                        </span>
                        <span className="tabular-nums">
                          {done}/{modLessons.length}
                        </span>
                      </div>
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className={`text-xs sm:text-sm font-semibold leading-snug ${
                            isSelected ? 'text-blue-900' : 'text-slate-900'
                          }`}
                        >
                          {mod.title.replace(/^Module \d+:\s*/i, '')}
                        </span>
                        {allDone && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        )}
                      </div>
                    </button>

                    {/* Nested Lessons for Active Module */}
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
                                  ? 'bg-blue-600 text-white font-semibold'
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
                                    lesActive ? 'text-blue-200' : 'text-slate-300'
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

          {/* Right Editorial Study Guide + Interactive Excel Working Area */}
          {activeModule && (
            <div className="lg:col-span-8 xl:col-span-9 space-y-6">
              {errorMsg && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
                  {errorMsg}
                </div>
              )}

              {/* Lesson Editorial Header + Quick Controls */}
              {activeLesson && (
                <article className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="p-6 sm:p-8 border-b border-slate-200">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-2">
                          <span>Module {activeModule.weekNumber}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            Lesson {activeLessonIndexInModule} of {moduleLessons.length}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {activeLesson.durationMinutes} min study
                          </span>
                        </div>
                        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight text-balance">
                          {activeLesson.title}
                        </h1>
                        <p className="text-sm text-slate-600 mt-2 leading-relaxed max-w-3xl">
                          {getLessonStudySummary(activeLesson)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
                        <div className="inline-flex p-1 bg-slate-100 rounded-lg border border-slate-200">
                          <button
                            type="button"
                            onClick={() => setWorkspacePane('guide')}
                            className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
                              workspacePane === 'guide'
                                ? 'bg-white text-slate-900 shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            Study Only
                          </button>
                          <button
                            type="button"
                            onClick={() => setWorkspacePane('sheet')}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
                              workspacePane === 'sheet'
                                ? 'bg-emerald-600 text-white shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            <FileSpreadsheet className="w-3.5 h-3.5" />
                            Excel Sheet
                          </button>
                          <button
                            type="button"
                            onClick={() => setWorkspacePane('both')}
                            className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
                              workspacePane === 'both'
                                ? 'bg-white text-slate-900 shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            Both
                          </button>
                        </div>

                        <button
                          type="button"
                          disabled={togglingId === activeLesson.id}
                          onClick={() => handleToggle(activeLesson)}
                          className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors ${
                            completedIds.has(activeLesson.id)
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                              : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {completedIds.has(activeLesson.id) ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" /> Completed
                            </>
                          ) : (
                            <>
                              <Circle className="w-3.5 h-3.5" /> Mark Complete
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Collapsible Module Objectives & Exercise */}
                    <div className="mt-4 pt-4 border-t border-slate-100 no-print">
                      <button
                        type="button"
                        onClick={() => setShowObjectives((prev) => !prev)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-blue-700 transition-colors"
                      >
                        {showObjectives ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                        {showObjectives
                          ? 'Hide module objectives & practical exercise'
                          : 'View module objectives & practical exercise'}
                      </button>

                      {showObjectives && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4 pt-4 border-t border-slate-100">
                          <div>
                            <h3 className="text-xs font-semibold text-slate-900 flex items-center gap-1.5 mb-2">
                              <Target className="w-3.5 h-3.5 text-blue-600" />
                              Learning Objectives
                            </h3>
                            <ul className="space-y-1.5 text-xs text-slate-600">
                              {activeModule.objectives.map((obj, idx) => (
                                <li key={idx} className="flex items-start gap-2">
                                  <span className="text-blue-600 font-mono">·</span>
                                  <span>{obj}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <h3 className="text-xs font-semibold text-slate-900 flex items-center gap-1.5 mb-2">
                              <Wrench className="w-3.5 h-3.5 text-indigo-600" />
                              Practical Exercise
                            </h3>
                            <p className="text-xs text-slate-600 leading-relaxed">
                              {activeModule.practicalExercise}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Editorial Reading Body */}
                  {workspacePane !== 'sheet' && (
                    <div className="p-6 sm:p-8">
                      <LessonMarkdownRenderer
                        content={getLessonStudyContent(activeLesson)}
                        onRunExcelFormula={handleRunExcelFormula}
                      />

                      {/* Sequential Lesson Footer Navigation */}
                      <div className="mt-8 pt-6 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 no-print">
                        <button
                          type="button"
                          disabled={!prevLesson}
                          onClick={() => prevLesson && navigateToLesson(prevLesson)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-40 rounded-lg"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                          Previous Lesson
                        </button>

                        <button
                          type="button"
                          disabled={togglingId === activeLesson.id}
                          onClick={handleCompleteAndContinue}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {nextLesson
                            ? completedIds.has(activeLesson.id)
                              ? 'Next Lesson'
                              : 'Mark Complete & Continue'
                            : completedIds.has(activeLesson.id)
                              ? 'Completed'
                              : 'Mark Final Lesson Complete'}
                          {nextLesson && <ArrowRight className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              )}

              {/* Interactive Excel Sheet Working Area */}
              {(workspacePane === 'sheet' || workspacePane === 'both') && (
                <InteractiveSheetSandbox
                  lessonId={activeLesson?.id}
                  injectedFormula={injectedFormula}
                />
              )}

              {/* Compact Datasets & Module Assignments */}
              {(moduleResources.length > 0 || relatedAssignments.length > 0) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 no-print">
                  {moduleResources.length > 0 && (
                    <div className="bg-white border border-slate-200 rounded-xl p-5">
                      <h3 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
                        <FileText className="w-4 h-4 text-blue-600" />
                        Datasets & Study Files
                      </h3>
                      <div className="space-y-2">
                        {moduleResources.map((r) => (
                          <div
                            key={r.id}
                            className="flex items-center justify-between gap-3 p-2.5 border border-slate-200 rounded-lg"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-slate-900 truncate">
                                {r.title}
                              </div>
                              <div className="text-xs text-slate-500">
                                {r.resourceType} · {r.fileName}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => downloadPortalFile(r.fileUrl, r.fileName)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md shrink-0"
                            >
                              <Download className="w-3.5 h-3.5" />
                              Download
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {relatedAssignments.length > 0 && (
                    <div className="bg-white border border-slate-200 rounded-xl p-5">
                      <h3 className="text-sm font-semibold text-slate-900 mb-3">
                        Module Assignments
                      </h3>
                      <div className="space-y-2">
                        {relatedAssignments.map((a) => (
                          <div
                            key={a.id}
                            className="p-2.5 border border-slate-200 rounded-lg flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-slate-900 truncate">
                                {a.title}
                              </div>
                              <div className="text-xs text-slate-500 tabular-nums">
                                Due {a.dueDate} · {a.maxMarks} marks
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={onOpenAssignment}
                              className="px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md shrink-0"
                            >
                              Open
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
