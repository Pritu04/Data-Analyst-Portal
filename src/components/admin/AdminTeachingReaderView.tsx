import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  Edit3,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  FileUp,
  Layers,
  Plus,
  Send,
} from 'lucide-react';
import {
  Assignment,
  AssignmentFile,
  Lesson,
  LessonResource,
  SyllabusModule,
  UserProfile,
} from '../../types/portal';
import { EXCEL_COURSE_PROGRAM_ID } from '../../lib/excelCourseData';
import { SQL_COURSE_PROGRAM_ID } from '../../lib/sqlCourseData';
import { STATISTICS_COURSE_PROGRAM_ID } from '../../lib/statisticsCourseData';
import { POWERBI_COURSE_PROGRAM_ID } from '../../lib/powerBICourseData';
import { TABLEAU_COURSE_PROGRAM_ID } from '../../lib/tableauCourseData';
import { PYTHON_COURSE_PROGRAM_ID } from '../../lib/pythonCourseData';
import { downloadPortalFile, uploadPortalFile } from '../../lib/fileUpload';
import { LessonMarkdownRenderer } from '../ui/LessonMarkdownRenderer';
import { EmptyState, ResponsiveModal, formatPortalDateTime } from '../ui/PortalPrimitives';

type CourseTrackFilter =
  | 'all'
  | 'excel'
  | 'sql'
  | 'stats'
  | 'powerbi'
  | 'tableau'
  | 'python'
  | 'core';

function isExcelModule(m: SyllabusModule): boolean {
  return m.programId === EXCEL_COURSE_PROGRAM_ID || m.id.startsWith('excel_mod_');
}
function isSqlModule(m: SyllabusModule): boolean {
  return m.programId === SQL_COURSE_PROGRAM_ID || m.id.startsWith('sql_mod_');
}
function isStatsModule(m: SyllabusModule): boolean {
  return m.programId === STATISTICS_COURSE_PROGRAM_ID || m.id.startsWith('stats_mod_');
}
function isPowerBIModule(m: SyllabusModule): boolean {
  return m.programId === POWERBI_COURSE_PROGRAM_ID || m.id.startsWith('pbi_mod_');
}
function isTableauModule(m: SyllabusModule): boolean {
  return m.programId === TABLEAU_COURSE_PROGRAM_ID || m.id.startsWith('tab_mod_');
}
function isPythonModule(m: SyllabusModule): boolean {
  return m.programId === PYTHON_COURSE_PROGRAM_ID || m.id.startsWith('py_mod_');
}
function isCoreModule(m: SyllabusModule): boolean {
  return (
    !isExcelModule(m) &&
    !isSqlModule(m) &&
    !isStatsModule(m) &&
    !isPowerBIModule(m) &&
    !isTableauModule(m) &&
    !isPythonModule(m)
  );
}

function getTrackLabel(m: SyllabusModule): string {
  if (isExcelModule(m)) return 'Excel';
  if (isSqlModule(m)) return 'SQL';
  if (isStatsModule(m)) return 'Statistics';
  if (isPowerBIModule(m)) return 'Power BI';
  if (isTableauModule(m)) return 'Tableau';
  if (isPythonModule(m)) return 'Python';
  return 'Core';
}

function defaultDueDatePlusDays(days = 7): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function AdminTeachingReaderView({
  modules,
  lessons,
  resources,
  assignments,
  assignmentFiles,
  students,
  initialModuleId,
  initialLessonId,
  onSaveModule,
  onSaveAssignment,
  onAttachAssignmentFile,
  onOpenManageSyllabus,
  onOpenLessonEditor,
}: {
  modules: SyllabusModule[];
  lessons: Lesson[];
  resources: LessonResource[];
  assignments: Assignment[];
  assignmentFiles: AssignmentFile[];
  students: UserProfile[];
  initialModuleId?: string;
  initialLessonId?: string;
  onSaveModule: (
    mod: Omit<SyllabusModule, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<void>;
  onSaveAssignment: (
    asgn: Omit<Assignment, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<string>;
  onAttachAssignmentFile: (file: Omit<AssignmentFile, 'id' | 'createdAt'>) => Promise<void>;
  onOpenManageSyllabus?: () => void;
  onOpenLessonEditor?: () => void;
}) {
  const [trackFilter, setTrackFilter] = useState<CourseTrackFilter>('all');
  const [selectedModuleId, setSelectedModuleId] = useState<string>(
    initialModuleId || modules[0]?.id || ''
  );
  const [selectedLessonId, setSelectedLessonId] = useState<string>(initialLessonId || '');
  const [togglingModuleId, setTogglingModuleId] = useState<string | null>(null);
  const [dispatchingAsgnId, setDispatchingAsgnId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');

  // Quick Dispatch Assignment Modal State
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [asgnScope, setAsgnScope] = useState<'module' | 'chapter'>('module');
  const [asgnLessonId, setAsgnLessonId] = useState('');
  const [asgnTitle, setAsgnTitle] = useState('');
  const [asgnInstructions, setAsgnInstructions] = useState('');
  const [asgnTasksText, setAsgnTasksText] = useState('');
  const [asgnDueDate, setAsgnDueDate] = useState(defaultDueDatePlusDays(7));
  const [asgnMaxMarks, setAsgnMaxMarks] = useState('100');
  const [asgnAssignedToAll, setAsgnAssignedToAll] = useState(true);
  const [asgnSelectedStudents, setAsgnSelectedStudents] = useState<string[]>([]);
  const [asgnDatasetFile, setAsgnDatasetFile] = useState<File | null>(null);
  const [markModuleTaughtOnSend, setMarkModuleTaughtOnSend] = useState(true);
  const [sendingAsgn, setSendingAsgn] = useState(false);

  const visibleModules = useMemo(() => {
    const filtered =
      trackFilter === 'excel'
        ? modules.filter(isExcelModule)
        : trackFilter === 'sql'
          ? modules.filter(isSqlModule)
          : trackFilter === 'stats'
            ? modules.filter(isStatsModule)
            : trackFilter === 'powerbi'
              ? modules.filter(isPowerBIModule)
              : trackFilter === 'tableau'
                ? modules.filter(isTableauModule)
                : trackFilter === 'python'
                  ? modules.filter(isPythonModule)
                  : trackFilter === 'core'
                    ? modules.filter(isCoreModule)
                    : modules;
    return [...filtered].sort((a, b) => a.orderIndex - b.orderIndex || a.weekNumber - b.weekNumber);
  }, [modules, trackFilter]);

  useEffect(() => {
    if (initialModuleId && modules.some((m) => m.id === initialModuleId)) {
      setSelectedModuleId(initialModuleId);
      setTrackFilter('all');
    }
  }, [initialModuleId, modules]);

  useEffect(() => {
    if (initialLessonId && lessons.some((l) => l.id === initialLessonId)) {
      setSelectedLessonId(initialLessonId);
    }
  }, [initialLessonId, lessons]);

  useEffect(() => {
    if (visibleModules.length === 0) return;
    if (!visibleModules.some((m) => m.id === selectedModuleId)) {
      setSelectedModuleId(visibleModules[0].id);
    }
  }, [visibleModules, selectedModuleId]);

  const activeModule = useMemo(
    () => visibleModules.find((m) => m.id === selectedModuleId) || visibleModules[0] || null,
    [visibleModules, selectedModuleId]
  );

  const moduleLessons = useMemo(
    () =>
      activeModule
        ? lessons
            .filter((l) => l.moduleId === activeModule.id)
            .sort((a, b) => a.orderIndex - b.orderIndex)
        : [],
    [activeModule, lessons]
  );

  useEffect(() => {
    if (moduleLessons.length === 0) {
      setSelectedLessonId('');
      return;
    }
    if (!moduleLessons.some((l) => l.id === selectedLessonId)) {
      setSelectedLessonId(moduleLessons[0].id);
    }
  }, [moduleLessons, selectedLessonId]);

  const activeLesson = useMemo(
    () => moduleLessons.find((l) => l.id === selectedLessonId) || moduleLessons[0] || null,
    [moduleLessons, selectedLessonId]
  );

  const activeLessonIndex = activeLesson
    ? moduleLessons.findIndex((l) => l.id === activeLesson.id)
    : -1;

  const moduleResources = useMemo(() => {
    if (!activeModule) return [];
    return resources.filter(
      (r) =>
        r.moduleId === activeModule.id &&
        (!r.lessonId || !activeLesson || r.lessonId === activeLesson.id)
    );
  }, [resources, activeModule, activeLesson]);

  const moduleAssignments = useMemo(
    () =>
      activeModule ? assignments.filter((a) => a.moduleId === activeModule.id) : [],
    [assignments, activeModule]
  );

  const handleToggleModuleCompleted = async (mod: SyllabusModule) => {
    setTogglingModuleId(mod.id);
    setNotice('');
    try {
      const nextCompleted = !mod.facultyCompleted;
      await onSaveModule(
        {
          programId: mod.programId,
          weekNumber: mod.weekNumber,
          title: mod.title,
          description: mod.description,
          objectives: mod.objectives,
          practicalExercise: mod.practicalExercise,
          orderIndex: mod.orderIndex,
          isPublished: mod.isPublished,
          facultyCompleted: nextCompleted,
          facultyCompletedAt: nextCompleted ? new Date().toISOString() : undefined,
        },
        mod.id
      );
      setNotice(
        nextCompleted
          ? `Marked Module ${mod.weekNumber} (${mod.title}) as taught. Module-wise assignments are ready below to send to students.`
          : `Reopened Module ${mod.weekNumber} (${mod.title}) as in progress.`
      );
    } finally {
      setTogglingModuleId(null);
    }
  };

  const handleOneClickSendExistingAssignment = async (asgn: Assignment) => {
    setDispatchingAsgnId(asgn.id);
    setNotice('');
    try {
      await onSaveAssignment(
        {
          title: asgn.title,
          instructions: asgn.instructions,
          moduleId: asgn.moduleId,
          weekNumber: asgn.weekNumber,
          assignmentScope: asgn.assignmentScope,
          lessonId: asgn.lessonId,
          lessonTitle: asgn.lessonTitle,
          dueDate: asgn.dueDate || defaultDueDatePlusDays(7),
          maxMarks: asgn.maxMarks,
          tasks: asgn.tasks,
          submissionsEnabled: true,
          assignedToAll:
            asgn.assignedToAll || asgn.assignedStudentUids.length === 0,
          assignedStudentUids: asgn.assignedStudentUids,
          isPublished: true,
        },
        asgn.id
      );
      setNotice(`Assignment "${asgn.title}" is now live and open for student submissions.`);
    } finally {
      setDispatchingAsgnId(null);
    }
  };

  const openQuickDispatchModal = (scope: 'module' | 'chapter', presetLesson?: Lesson | null) => {
    if (!activeModule) return;
    const targetLesson = presetLesson || activeLesson || moduleLessons[0];
    setAsgnScope(scope);
    setAsgnLessonId(targetLesson?.id || '');
    if (scope === 'chapter' && targetLesson) {
      setAsgnTitle(`M${activeModule.weekNumber} Chapter Task: ${targetLesson.title}`);
      setAsgnInstructions(
        `Complete the practical exercises covered in "${targetLesson.title}" (${getTrackLabel(activeModule)} Module ${activeModule.weekNumber}) and submit your workbook, script, or report.`
      );
      setAsgnTasksText(
        activeModule.practicalExercise
          ? `${activeModule.practicalExercise}\nVerify outputs and attach your solution file`
          : `Review study notes for ${targetLesson.title}\nComplete hands-on exercise and attach final file`
      );
    } else {
      setAsgnTitle(`Module ${activeModule.weekNumber} Assignment: ${activeModule.title}`);
      setAsgnInstructions(
        activeModule.practicalExercise ||
          `Apply all concepts taught across Module ${activeModule.weekNumber} (${activeModule.title}) and upload your completed deliverable.`
      );
      setAsgnTasksText(
        activeModule.objectives.length > 0
          ? activeModule.objectives.slice(0, 4).join('\n')
          : 'Complete module practical deliverables\nUpload workbook / query script / dashboard export'
      );
    }
    setAsgnDueDate(defaultDueDatePlusDays(7));
    setAsgnMaxMarks('100');
    setAsgnAssignedToAll(true);
    setAsgnSelectedStudents([]);
    setAsgnDatasetFile(null);
    setMarkModuleTaughtOnSend(!activeModule.facultyCompleted);
    setAssignModalOpen(true);
  };

  const handleDispatchNewAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeModule) return;
    setSendingAsgn(true);
    setNotice('');
    try {
      const effectiveLessonId = asgnScope === 'chapter' ? asgnLessonId : '';
      const matchedLesson = effectiveLessonId
        ? lessons.find((l) => l.id === effectiveLessonId)
        : undefined;
      const savedId = await onSaveAssignment({
        title: asgnTitle.trim(),
        instructions: asgnInstructions.trim(),
        moduleId: activeModule.id,
        weekNumber: activeModule.weekNumber,
        assignmentScope: asgnScope,
        lessonId: effectiveLessonId || undefined,
        lessonTitle: matchedLesson?.title,
        dueDate: asgnDueDate,
        maxMarks: Number(asgnMaxMarks) || 100,
        tasks: asgnTasksText
          .split('\n')
          .map((t) => t.trim())
          .filter(Boolean),
        submissionsEnabled: true,
        assignedToAll: asgnAssignedToAll,
        assignedStudentUids: asgnAssignedToAll ? [] : asgnSelectedStudents,
        isPublished: true,
      });

      if (asgnDatasetFile) {
        const uploaded = await uploadPortalFile(asgnDatasetFile);
        await onAttachAssignmentFile({
          assignmentId: savedId,
          title: uploaded.fileName,
          fileName: uploaded.fileName,
          fileType: uploaded.fileType,
          fileUrl: uploaded.fileUrl,
          fileSize: uploaded.fileSize,
          isPublished: true,
        });
      }

      if (markModuleTaughtOnSend && !activeModule.facultyCompleted) {
        await onSaveModule(
          {
            programId: activeModule.programId,
            weekNumber: activeModule.weekNumber,
            title: activeModule.title,
            description: activeModule.description,
            objectives: activeModule.objectives,
            practicalExercise: activeModule.practicalExercise,
            orderIndex: activeModule.orderIndex,
            isPublished: activeModule.isPublished,
            facultyCompleted: true,
            facultyCompletedAt: new Date().toISOString(),
          },
          activeModule.id
        );
      }

      setAssignModalOpen(false);
      setNotice(
        `Sent "${asgnTitle.trim()}" directly to ${
          asgnAssignedToAll ? 'all enrolled students' : `${asgnSelectedStudents.length} selected students`
        }.`
      );
    } finally {
      setSendingAsgn(false);
    }
  };

  if (modules.length === 0) {
    return (
      <EmptyState
        icon={BookOpen}
        title="No Study Modules Found"
        description="Initialize curriculum tracks in Settings or create your first syllabus module."
        action={
          onOpenManageSyllabus && (
            <button
              type="button"
              onClick={onOpenManageSyllabus}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg cursor-pointer"
            >
              <Layers className="w-4 h-4" />
              Open Modules
            </button>
          )
        }
      />
    );
  }

  return (
    <div className="space-y-5">
      {/* Top Track Filter & Utility Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="inline-flex flex-wrap p-1 bg-slate-100 border border-slate-200 rounded-xl">
          {(
            [
              { id: 'all', label: `All (${modules.length})` },
              { id: 'excel', label: `Excel (${modules.filter(isExcelModule).length})` },
              { id: 'sql', label: `SQL (${modules.filter(isSqlModule).length})` },
              { id: 'stats', label: `Statistics (${modules.filter(isStatsModule).length})` },
              { id: 'powerbi', label: `Power BI (${modules.filter(isPowerBIModule).length})` },
              { id: 'tableau', label: `Tableau (${modules.filter(isTableauModule).length})` },
              { id: 'python', label: `Python (${modules.filter(isPythonModule).length})` },
              { id: 'core', label: `Core (${modules.filter(isCoreModule).length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTrackFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                trackFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenManageSyllabus && (
            <button
              type="button"
              onClick={onOpenManageSyllabus}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Layers className="w-3.5 h-3.5 text-indigo-600" />
              Manage Modules
            </button>
          )}
          {onOpenLessonEditor && (
            <button
              type="button"
              onClick={onOpenLessonEditor}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Edit3 className="w-3.5 h-3.5 text-indigo-600" />
              Edit Study Materials
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs sm:text-sm text-emerald-900 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{notice}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice('')}
            className="text-xs font-semibold text-emerald-800 hover:text-emerald-950 cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Mobile Compact Module Switcher */}
      <div className="lg:hidden bg-white border border-slate-200 rounded-xl p-3 space-y-2.5">
        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
          Select Module to Teach / Read
        </label>
        <select
          value={activeModule?.id || ''}
          onChange={(e) => setSelectedModuleId(e.target.value)}
          className="w-full px-3 py-2.5 text-sm font-medium bg-slate-50 border border-slate-300 rounded-lg"
        >
          {visibleModules.map((m) => (
            <option key={m.id} value={m.id}>
              [{getTrackLabel(m)} M{m.weekNumber}] {m.title}
              {m.facultyCompleted ? ' (Taught ✓)' : ''}
            </option>
          ))}
        </select>
      </div>

      {/* Main Split Workspace: Left Module Directory + Right Teaching Canvas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Module Navigation Rail */}
        <aside className="hidden lg:block lg:col-span-4 xl:col-span-3 bg-white border border-slate-200 rounded-2xl overflow-hidden sticky top-20 max-h-[calc(100vh-6.5rem)] flex flex-col">
          <div className="px-4 py-3.5 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Curriculum Modules ({visibleModules.length})
            </span>
          </div>
          <div className="divide-y divide-slate-100 overflow-y-auto flex-1">
            {visibleModules.map((m) => {
              const isSelected = activeModule?.id === m.id;
              const modLesCount = lessons.filter((l) => l.moduleId === m.id).length;
              const modAsgns = assignments.filter((a) => a.moduleId === m.id);
              const sentCount = modAsgns.filter((a) => a.isPublished && a.submissionsEnabled).length;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedModuleId(m.id)}
                  className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-indigo-50/90 border-r-2 border-indigo-600'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-500">
                    <span className={isSelected ? 'font-bold text-indigo-700' : 'font-semibold'}>
                      {getTrackLabel(m)} · M{String(m.weekNumber).padStart(2, '0')}
                    </span>
                    {m.facultyCompleted && (
                      <span className="inline-flex items-center gap-1 font-sans font-semibold text-emerald-700">
                        <CheckCircle2 className="w-3 h-3" />
                        Taught
                      </span>
                    )}
                  </div>
                  <div
                    className={`text-sm font-semibold mt-0.5 line-clamp-2 ${
                      isSelected ? 'text-indigo-950' : 'text-slate-900'
                    }`}
                  >
                    {m.title}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
                    {modLesCount} chapters · {sentCount}/{modAsgns.length} tasks live
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right Study Material Reader & Module Assignment Dispatch */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-6">
          {activeModule && (
            <>
              {/* Module Header Card */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-500">
                      <span className="font-bold text-indigo-700">
                        {getTrackLabel(activeModule)} Track · Module {activeModule.weekNumber}
                      </span>
                      <span>·</span>
                      <span>{moduleLessons.length} chapters</span>
                      <span>·</span>
                      <span
                        className={
                          activeModule.facultyCompleted
                            ? 'text-emerald-700 font-semibold font-sans'
                            : 'text-slate-600 font-sans'
                        }
                      >
                        {activeModule.facultyCompleted
                          ? `Completed in Class${
                              activeModule.facultyCompletedAt
                                ? ` (${formatPortalDateTime(activeModule.facultyCompletedAt)})`
                                : ''
                            }`
                          : 'Teaching In Progress'}
                      </span>
                    </div>
                    <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
                      {activeModule.title}
                    </h2>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {activeModule.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={togglingModuleId === activeModule.id}
                      onClick={() => handleToggleModuleCompleted(activeModule)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                        activeModule.facultyCompleted
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                          : 'bg-slate-900 text-white border-slate-900 hover:bg-slate-800'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {togglingModuleId === activeModule.id
                        ? 'Saving...'
                        : activeModule.facultyCompleted
                          ? 'Module Taught ✓'
                          : 'Mark Module Completed'}
                    </button>

                    <button
                      type="button"
                      onClick={() => openQuickDispatchModal('module')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Send Module Assignment
                    </button>
                  </div>
                </div>

                {(activeModule.objectives.length > 0 || activeModule.practicalExercise) && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-100">
                    {activeModule.objectives.length > 0 && (
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                        <div className="text-xs font-bold uppercase tracking-wider text-slate-600">
                          Teaching Objectives
                        </div>
                        <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700">
                          {activeModule.objectives.map((obj, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-1" />
                              <span>{obj}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {activeModule.practicalExercise && (
                      <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-200 space-y-2">
                        <div className="text-xs font-bold uppercase tracking-wider text-blue-900">
                          Class Lab &amp; Practical Exercise
                        </div>
                        <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">
                          {activeModule.practicalExercise}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Chapters Strip + Study Material Reader */}
              {moduleLessons.length === 0 ? (
                <EmptyState
                  icon={BookOpen}
                  title="No Chapters in This Module Yet"
                  description="Add formatted study lessons or attach datasets via Edit Study Materials."
                  action={
                    onOpenLessonEditor && (
                      <button
                        type="button"
                        onClick={onOpenLessonEditor}
                        className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        Add Lesson Content
                      </button>
                    )
                  }
                />
              ) : (
                <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                  {/* Chapter Tabs Bar */}
                  <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center gap-2">
                    {moduleLessons.map((les, idx) => {
                      const active = activeLesson?.id === les.id;
                      return (
                        <button
                          key={les.id}
                          type="button"
                          onClick={() => setSelectedLessonId(les.id)}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer text-left ${
                            active
                              ? 'bg-indigo-600 text-white border-indigo-600'
                              : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300'
                          }`}
                        >
                          Ch {idx + 1}: {les.title}
                        </button>
                      );
                    })}
                  </div>

                  {/* Active Chapter Content */}
                  {activeLesson && (
                    <div className="p-5 sm:p-8 space-y-6">
                      <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-200">
                        <div className="space-y-1 max-w-2xl">
                          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-500">
                            <span className="font-semibold text-indigo-700">
                              Chapter {activeLessonIndex + 1} of {moduleLessons.length}
                            </span>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <Clock className="w-3.5 h-3.5" />
                              {activeLesson.durationMinutes} mins study guide
                            </span>
                            <span>·</span>
                            <span>
                              {activeLesson.isPublished ? 'Visible to Students' : 'Faculty Draft'}
                            </span>
                          </div>
                          <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900">
                            {activeLesson.title}
                          </h3>
                          {activeLesson.summary && (
                            <p className="text-sm text-slate-600">{activeLesson.summary}</p>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => openQuickDispatchModal('chapter', activeLesson)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-violet-700 bg-violet-50 hover:bg-violet-100 border border-violet-200 rounded-lg cursor-pointer whitespace-nowrap"
                        >
                          <ClipboardList className="w-3.5 h-3.5" />
                          Send Chapter Task
                        </button>
                      </div>

                      {/* Formatted Study Notes / Walkthrough */}
                      <LessonMarkdownRenderer content={activeLesson.content} />

                      {/* Attached Study Resources (PDFs, Datasets, Guides) */}
                      {moduleResources.length > 0 && (
                        <div className="pt-5 border-t border-slate-200 space-y-3">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                            Reference Materials &amp; Datasets ({moduleResources.length})
                          </h4>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {moduleResources.map((res) => (
                              <div
                                key={res.id}
                                className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <FileText className="w-4 h-4 text-indigo-600 shrink-0" />
                                  <div className="min-w-0">
                                    <div className="text-xs font-semibold text-slate-900 truncate">
                                      {res.title}
                                    </div>
                                    <div className="text-[11px] text-slate-500 truncate">
                                      {res.resourceType} · {res.fileName}
                                    </div>
                                  </div>
                                </div>
                                {res.fileUrl && res.fileUrl.startsWith('/api/') ? (
                                  <button
                                    type="button"
                                    onClick={() => downloadPortalFile(res.fileUrl, res.fileName)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 bg-white border border-indigo-200 hover:bg-indigo-50 rounded-lg shrink-0 cursor-pointer"
                                  >
                                    <Download className="w-3.5 h-3.5" />
                                    Open
                                  </button>
                                ) : res.fileUrl ? (
                                  <a
                                    href={res.fileUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 bg-white border border-indigo-200 hover:bg-indigo-50 rounded-lg shrink-0"
                                  >
                                    <ExternalLink className="w-3.5 h-3.5" />
                                    Link
                                  </a>
                                ) : null}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Prev / Next Chapter Bar */}
                      <div className="pt-5 border-t border-slate-200 flex items-center justify-between gap-3">
                        <button
                          type="button"
                          disabled={activeLessonIndex <= 0}
                          onClick={() =>
                            activeLessonIndex > 0 &&
                            setSelectedLessonId(moduleLessons[activeLessonIndex - 1].id)
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 rounded-lg cursor-pointer"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                          Previous Chapter
                        </button>
                        <button
                          type="button"
                          disabled={
                            activeLessonIndex < 0 ||
                            activeLessonIndex >= moduleLessons.length - 1
                          }
                          onClick={() =>
                            activeLessonIndex < moduleLessons.length - 1 &&
                            setSelectedLessonId(moduleLessons[activeLessonIndex + 1].id)
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 rounded-lg cursor-pointer"
                        >
                          Next Chapter
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* End-of-Module Completion & Module-wise Assignment Dispatch Box */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                      <FileSpreadsheet className="w-5 h-5 text-indigo-600" />
                      Module {activeModule.weekNumber} Assignments &amp; Student Dispatch
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Send or publish module-wise assignments directly from here after teaching Module{' '}
                      {activeModule.weekNumber} — no need to switch to the Assignments section.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {!activeModule.facultyCompleted && (
                      <button
                        type="button"
                        disabled={togglingModuleId === activeModule.id}
                        onClick={() => handleToggleModuleCompleted(activeModule)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg cursor-pointer whitespace-nowrap"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Mark Module Completed
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openQuickDispatchModal('module')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Send Module-wise Assignment
                    </button>
                  </div>
                </div>

                {moduleAssignments.length === 0 ? (
                  <div className="p-6 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 text-center space-y-2.5">
                    <p className="text-xs sm:text-sm text-slate-600">
                      No assignments attached to <strong>Module {activeModule.weekNumber}</strong> yet.
                    </p>
                    <button
                      type="button"
                      onClick={() => openQuickDispatchModal('module')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Complete Module &amp; Send First Assignment
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                    {moduleAssignments.map((asgn) => {
                      const isLive = asgn.isPublished && asgn.submissionsEnabled;
                      const isChapter =
                        asgn.assignmentScope === 'chapter' || Boolean(asgn.lessonId);
                      const attachedCount = assignmentFiles.filter(
                        (f) => f.assignmentId === asgn.id
                      ).length;

                      return (
                        <div
                          key={asgn.id}
                          className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white"
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-500">
                              <span
                                className={`font-sans font-semibold ${
                                  isChapter ? 'text-violet-700' : 'text-blue-700'
                                }`}
                              >
                                {isChapter
                                  ? `Chapter-wise: ${asgn.lessonTitle || 'Chapter'}`
                                  : 'Module-wise'}
                              </span>
                              <span>·</span>
                              <span>Due {asgn.dueDate}</span>
                              <span>·</span>
                              <span className="tabular-nums">{asgn.maxMarks} marks</span>
                              {attachedCount > 0 && (
                                <>
                                  <span>·</span>
                                  <span>
                                    {attachedCount} file{attachedCount === 1 ? '' : 's'}
                                  </span>
                                </>
                              )}
                              <span>·</span>
                              <span
                                className={
                                  isLive
                                    ? 'text-emerald-700 font-semibold font-sans'
                                    : 'text-amber-700 font-semibold font-sans'
                                }
                              >
                                {isLive ? 'Sent to Students' : 'Draft / Submissions Closed'}
                              </span>
                            </div>
                            <h4 className="text-sm font-bold text-slate-900">{asgn.title}</h4>
                            <p className="text-xs text-slate-600 line-clamp-2">
                              {asgn.instructions}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {!isLive ? (
                              <button
                                type="button"
                                disabled={dispatchingAsgnId === asgn.id}
                                onClick={() => handleOneClickSendExistingAssignment(asgn)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 rounded-lg cursor-pointer whitespace-nowrap"
                              >
                                <Send className="w-3.5 h-3.5" />
                                {dispatchingAsgnId === asgn.id
                                  ? 'Sending...'
                                  : 'Send to Students'}
                              </button>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg whitespace-nowrap">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Live for Cohort
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Quick Module-wise / Chapter-wise Assignment Dispatch Modal */}
      <ResponsiveModal
        open={assignModalOpen}
        onClose={() => setAssignModalOpen(false)}
        title={
          activeModule
            ? `Send Assignment · Module ${activeModule.weekNumber}: ${activeModule.title}`
            : 'Send Module Assignment'
        }
        subtitle="Publishes immediately to selected students with submissions enabled."
      >
        <form onSubmit={handleDispatchNewAssignment} className="space-y-4">
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setAsgnScope('module')}
              className={`py-2 px-3 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                asgnScope === 'module'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Module-wise Assignment
            </button>
            <button
              type="button"
              onClick={() => {
                setAsgnScope('chapter');
                if (!asgnLessonId && moduleLessons[0]) {
                  setAsgnLessonId(moduleLessons[0].id);
                }
              }}
              className={`py-2 px-3 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                asgnScope === 'chapter'
                  ? 'bg-white text-violet-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Chapter-wise Assignment
            </button>
          </div>

          {asgnScope === 'chapter' && moduleLessons.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Chapter / Lesson
              </label>
              <select
                required
                value={asgnLessonId}
                onChange={(e) => setAsgnLessonId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {moduleLessons.map((l, idx) => (
                  <option key={l.id} value={l.id}>
                    Chapter {idx + 1}: {l.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Assignment Title
            </label>
            <input
              type="text"
              required
              value={asgnTitle}
              onChange={(e) => setAsgnTitle(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Due Date</label>
              <input
                type="date"
                required
                value={asgnDueDate}
                onChange={(e) => setAsgnDueDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Max Marks</label>
              <input
                type="number"
                min={1}
                max={1000}
                required
                value={asgnMaxMarks}
                onChange={(e) => setAsgnMaxMarks(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Instructions</label>
            <textarea
              rows={3}
              required
              value={asgnInstructions}
              onChange={(e) => setAsgnInstructions(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Deliverable Checklist (one per line)
            </label>
            <textarea
              rows={3}
              value={asgnTasksText}
              onChange={(e) => setAsgnTasksText(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Optional Dataset / Reference File
            </label>
            <label className="flex items-center gap-2 p-2.5 border border-dashed border-slate-300 rounded-lg text-xs text-slate-700 cursor-pointer hover:border-indigo-500">
              <FileUp className="w-4 h-4 text-indigo-600" />
              <span>{asgnDatasetFile ? asgnDatasetFile.name : 'Choose CSV / XLSX / SQL / PDF'}</span>
              <input
                type="file"
                accept=".csv,.xlsx,.xls,.sql,.py,.pdf,.ipynb,.twb,.twbx,.json,.txt"
                className="hidden"
                onChange={(e) => setAsgnDatasetFile(e.target.files?.[0] || null)}
              />
            </label>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-100">
            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={asgnAssignedToAll}
                onChange={(e) => setAsgnAssignedToAll(e.target.checked)}
              />
              Send to all enrolled students
            </label>
            {!asgnAssignedToAll && students.length > 0 && (
              <div className="max-h-28 overflow-y-auto border border-slate-200 rounded-lg p-2 space-y-1">
                {students.map((s) => (
                  <label key={s.uid} className="flex items-center gap-2 text-xs text-slate-700">
                    <input
                      type="checkbox"
                      checked={asgnSelectedStudents.includes(s.uid)}
                      onChange={() =>
                        setAsgnSelectedStudents((prev) =>
                          prev.includes(s.uid)
                            ? prev.filter((id) => id !== s.uid)
                            : [...prev, s.uid]
                        )
                      }
                    />
                    {s.fullName} ({s.email})
                  </label>
                ))}
              </div>
            )}
            {activeModule && !activeModule.facultyCompleted && (
              <label className="flex items-center gap-2 text-sm text-emerald-800 font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={markModuleTaughtOnSend}
                  onChange={(e) => setMarkModuleTaughtOnSend(e.target.checked)}
                />
                Also mark Module {activeModule.weekNumber} completed (taught)
              </label>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setAssignModalOpen(false)}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={sendingAsgn}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-lg cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              {sendingAsgn ? 'Sending...' : 'Send Assignment Now'}
            </button>
          </div>
        </form>
      </ResponsiveModal>
    </div>
  );
}
