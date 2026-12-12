import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Clock,
  Edit3,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FileUp,
  Layers,
  Link as LinkIcon,
  Plus,
  Send,
  Trash2,
  UserCheck,
} from 'lucide-react';
import {
  Assignment,
  AssignmentFile,
  Lesson,
  LessonResource,
  StaffProfileSummary,
  SyllabusModule,
  UserProfile,
} from '../../types/portal';
import { V2_PROGRAM_ID } from '../../lib/seedData';
import { EXCEL_COURSE_PROGRAM_ID } from '../../lib/excelCourseData';
import { SQL_COURSE_PROGRAM_ID } from '../../lib/sqlCourseData';
import { STATISTICS_COURSE_PROGRAM_ID } from '../../lib/statisticsCourseData';
import { POWERBI_COURSE_PROGRAM_ID } from '../../lib/powerBICourseData';
import { TABLEAU_COURSE_PROGRAM_ID } from '../../lib/tableauCourseData';
import { PYTHON_COURSE_PROGRAM_ID } from '../../lib/pythonCourseData';
import { downloadPortalFile, uploadPortalFile } from '../../lib/fileUpload';
import { EmptyState, ResponsiveModal } from '../ui/PortalPrimitives';
import { LessonMarkdownRenderer } from '../ui/LessonMarkdownRenderer';

type CourseTrackFilter = 'all' | 'excel' | 'sql' | 'stats' | 'powerbi' | 'tableau' | 'python' | 'core';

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

function getTrackMeta(m: SyllabusModule): {
  label: string;
  barClass: string;
  labelClass: string;
  softBgClass: string;
} {
  if (isExcelModule(m)) {
    return {
      label: 'Excel',
      barClass: 'bg-emerald-500',
      labelClass: 'text-emerald-700',
      softBgClass: 'bg-emerald-50 text-emerald-700',
    };
  }
  if (isSqlModule(m)) {
    return {
      label: 'SQL',
      barClass: 'bg-indigo-600',
      labelClass: 'text-indigo-700',
      softBgClass: 'bg-indigo-50 text-indigo-700',
    };
  }
  if (isStatsModule(m)) {
    return {
      label: 'Statistics',
      barClass: 'bg-violet-600',
      labelClass: 'text-violet-700',
      softBgClass: 'bg-violet-50 text-violet-700',
    };
  }
  if (isPowerBIModule(m)) {
    return {
      label: 'Power BI',
      barClass: 'bg-amber-500',
      labelClass: 'text-amber-700',
      softBgClass: 'bg-amber-50 text-amber-700',
    };
  }
  if (isTableauModule(m)) {
    return {
      label: 'Tableau',
      barClass: 'bg-teal-500',
      labelClass: 'text-teal-700',
      softBgClass: 'bg-teal-50 text-teal-700',
    };
  }
  if (isPythonModule(m)) {
    return {
      label: 'Python',
      barClass: 'bg-sky-500',
      labelClass: 'text-sky-700',
      softBgClass: 'bg-sky-50 text-sky-700',
    };
  }
  return {
    label: 'Core',
    barClass: 'bg-blue-600',
    labelClass: 'text-blue-700',
    softBgClass: 'bg-blue-50 text-blue-700',
  };
}

function getTrackShortLabel(m: SyllabusModule): string {
  return getTrackMeta(m).label;
}

function getProgramIdForFilter(filter: CourseTrackFilter): string {
  if (filter === 'excel') return EXCEL_COURSE_PROGRAM_ID;
  if (filter === 'sql') return SQL_COURSE_PROGRAM_ID;
  if (filter === 'stats') return STATISTICS_COURSE_PROGRAM_ID;
  if (filter === 'powerbi') return POWERBI_COURSE_PROGRAM_ID;
  if (filter === 'tableau') return TABLEAU_COURSE_PROGRAM_ID;
  if (filter === 'python') return PYTHON_COURSE_PROGRAM_ID;
  return V2_PROGRAM_ID;
}

export function AdminSyllabusView({
  modules,
  lessons = [],
  assignments = [],
  students = [],
  staffProfiles = [],
  isSuperAdmin = false,
  onSaveModule,
  onDeleteModule,
  onAssignModuleFaculty,
  onSaveLesson,
  onDeleteLesson,
  onSaveAssignment,
  onDeleteAssignment,
  onAttachAssignmentFile,
  onOpenTeachingMode,
}: {
  modules: SyllabusModule[];
  lessons?: Lesson[];
  assignments?: Assignment[];
  students?: UserProfile[];
  staffProfiles?: StaffProfileSummary[];
  isSuperAdmin?: boolean;
  onSaveModule: (
    mod: Omit<SyllabusModule, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<void>;
  onDeleteModule: (id: string) => Promise<void>;
  onAssignModuleFaculty?: (moduleId: string, facultyUid: string) => Promise<void>;
  onSaveLesson?: (
    les: Omit<Lesson, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<void>;
  onDeleteLesson?: (id: string) => Promise<void>;
  onSaveAssignment?: (
    asgn: Omit<Assignment, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<string>;
  onDeleteAssignment?: (id: string) => Promise<void>;
  onAttachAssignmentFile?: (file: Omit<AssignmentFile, 'id' | 'createdAt'>) => Promise<void>;
  onOpenTeachingMode?: (moduleId: string, lessonId?: string) => void;
}) {
  const [trackFilter, setTrackFilter] = useState<CourseTrackFilter>('all');
  const [facultyFilter, setFacultyFilter] = useState<string>('all');
  const [assigningFacultyId, setAssigningFacultyId] = useState<string | null>(null);

  // Module Action Popup state
  const [selectedModuleId, setSelectedModuleId] = useState<string | null>(null);
  const [confirmDeleteModuleId, setConfirmDeleteModuleId] = useState<string | null>(null);

  // Module Create/Edit Modal state
  const [moduleModalOpen, setModuleModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [programId, setProgramId] = useState<string>(V2_PROGRAM_ID);
  const [weekNumber, setWeekNumber] = useState('1');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [objectivesText, setObjectivesText] = useState('');
  const [practicalExercise, setPracticalExercise] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [modAssignedFacultyUid, setModAssignedFacultyUid] = useState('');
  const [savingModule, setSavingModule] = useState(false);

  // Quick Lesson Modal state (triggered from Module Action Popup)
  const [lessonModalOpen, setLessonModalOpen] = useState(false);
  const [editingLessonId, setEditingLessonId] = useState<string | undefined>(undefined);
  const [lessonModuleId, setLessonModuleId] = useState('');
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonSummary, setLessonSummary] = useState('');
  const [lessonContent, setLessonContent] = useState('');
  const [lessonDuration, setLessonDuration] = useState('40');
  const [lessonPublished, setLessonPublished] = useState(true);
  const [savingLesson, setSavingLesson] = useState(false);

  // Quick Assignment Modal state (Module-wise & Chapter-wise)
  const [assignmentModalOpen, setAssignmentModalOpen] = useState(false);
  const [editingAsgnId, setEditingAsgnId] = useState<string | undefined>(undefined);
  const [asgnModuleId, setAsgnModuleId] = useState('');
  const [asgnScope, setAsgnScope] = useState<'module' | 'chapter'>('module');
  const [asgnLessonId, setAsgnLessonId] = useState('');
  const [asgnTitle, setAsgnTitle] = useState('');
  const [asgnInstructions, setAsgnInstructions] = useState('');
  const [asgnDueDate, setAsgnDueDate] = useState('2027-02-28');
  const [asgnMaxMarks, setAsgnMaxMarks] = useState('100');
  const [asgnTasksText, setAsgnTasksText] = useState('');
  const [asgnSubmissionsEnabled, setAsgnSubmissionsEnabled] = useState(true);
  const [asgnAssignedToAll, setAsgnAssignedToAll] = useState(true);
  const [asgnSelectedStudents, setAsgnSelectedStudents] = useState<string[]>([]);
  const [asgnPublished, setAsgnPublished] = useState(true);
  const [asgnAssignedFacultyUid, setAsgnAssignedFacultyUid] = useState('');
  const [asgnDatasetFile, setAsgnDatasetFile] = useState<File | null>(null);
  const [savingAsgn, setSavingAsgn] = useState(false);

  const staffNameByUid = useMemo(() => {
    const map = new Map<string, string>();
    staffProfiles.forEach((s) => map.set(s.uid, s.fullName));
    return map;
  }, [staffProfiles]);

  const visibleModules = useMemo(() => {
    const byTrack =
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
    if (facultyFilter === 'all') return byTrack;
    if (facultyFilter === 'unassigned') return byTrack.filter((m) => !m.assignedFacultyUid);
    return byTrack.filter((m) => m.assignedFacultyUid === facultyFilter);
  }, [modules, trackFilter, facultyFilter]);

  const activePopupModule = useMemo(
    () => (selectedModuleId ? modules.find((m) => m.id === selectedModuleId) || null : null),
    [modules, selectedModuleId]
  );

  const activePopupLessons = useMemo(
    () =>
      activePopupModule
        ? lessons
            .filter((l) => l.moduleId === activePopupModule.id)
            .sort((a, b) => a.orderIndex - b.orderIndex)
        : [],
    [activePopupModule, lessons]
  );

  const activePopupAssignments = useMemo(
    () =>
      activePopupModule
        ? assignments.filter((a) => a.moduleId === activePopupModule.id)
        : [],
    [activePopupModule, assignments]
  );

  const asgnTargetLessons = useMemo(
    () =>
      lessons
        .filter((l) => l.moduleId === asgnModuleId)
        .sort((a, b) => a.orderIndex - b.orderIndex),
    [lessons, asgnModuleId]
  );

  const openCreateModule = () => {
    setEditingId(undefined);
    setProgramId(getProgramIdForFilter(trackFilter));
    setWeekNumber(String(visibleModules.length + 1));
    setTitle('');
    setDescription('');
    setObjectivesText('');
    setPracticalExercise('');
    setIsPublished(true);
    setModAssignedFacultyUid(
      facultyFilter !== 'all' && facultyFilter !== 'unassigned' ? facultyFilter : ''
    );
    setModuleModalOpen(true);
  };

  const openEditModule = (m: SyllabusModule) => {
    setEditingId(m.id);
    setProgramId(m.programId || V2_PROGRAM_ID);
    setWeekNumber(String(m.weekNumber));
    setTitle(m.title);
    setDescription(m.description);
    setObjectivesText(m.objectives.join('\n'));
    setPracticalExercise(m.practicalExercise);
    setIsPublished(m.isPublished);
    setModAssignedFacultyUid(m.assignedFacultyUid || '');
    setModuleModalOpen(true);
  };

  const handleModuleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingModule(true);
    try {
      const existing = modules.find((m) => m.id === editingId);
      const selectedFaculty = modAssignedFacultyUid
        ? staffProfiles.find((s) => s.uid === modAssignedFacultyUid)
        : undefined;
      await onSaveModule(
        {
          programId: existing?.programId || programId || V2_PROGRAM_ID,
          weekNumber: Number(weekNumber) || 1,
          title,
          description,
          objectives: objectivesText
            .split('\n')
            .map((line) => line.trim())
            .filter(Boolean),
          practicalExercise,
          orderIndex: existing ? existing.orderIndex : modules.length + 1,
          isPublished,
          ...(isSuperAdmin
            ? {
                assignedFacultyUid: modAssignedFacultyUid || '',
                assignedFacultyName: selectedFaculty?.fullName || '',
              }
            : {}),
        },
        editingId
      );
      setModuleModalOpen(false);
    } finally {
      setSavingModule(false);
    }
  };

  const openCreateLesson = (modId: string) => {
    setEditingLessonId(undefined);
    setLessonModuleId(modId);
    setLessonTitle('');
    setLessonSummary('');
    setLessonContent('');
    setLessonDuration('40');
    setLessonPublished(true);
    setLessonModalOpen(true);
  };

  const openEditLesson = (l: Lesson) => {
    setEditingLessonId(l.id);
    setLessonModuleId(l.moduleId);
    setLessonTitle(l.title);
    setLessonSummary(l.summary);
    setLessonContent(l.content);
    setLessonDuration(String(l.durationMinutes));
    setLessonPublished(l.isPublished);
    setLessonModalOpen(true);
  };

  const handleQuickLessonSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveLesson) return;
    const targetMod = modules.find((m) => m.id === lessonModuleId);
    if (!targetMod) return;
    setSavingLesson(true);
    try {
      const existing = lessons.find((l) => l.id === editingLessonId);
      await onSaveLesson(
        {
          moduleId: targetMod.id,
          weekNumber: targetMod.weekNumber,
          title: lessonTitle,
          summary: lessonSummary,
          content: lessonContent,
          videoUrl: '',
          durationMinutes: Number(lessonDuration) || 30,
          orderIndex: existing
            ? existing.orderIndex
            : lessons.filter((l) => l.moduleId === targetMod.id).length + 1,
          isPublished: lessonPublished,
        },
        editingLessonId
      );
      setLessonModalOpen(false);
    } finally {
      setSavingLesson(false);
    }
  };

  const openCreateAssignment = (modId: string, presetLessonId?: string) => {
    setEditingAsgnId(undefined);
    setAsgnModuleId(modId);
    const targetMod = modules.find((m) => m.id === modId);
    const modLessons = lessons.filter((l) => l.moduleId === modId);
    const defaultDue = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
    if (presetLessonId) {
      const ch = modLessons.find((l) => l.id === presetLessonId);
      setAsgnScope('chapter');
      setAsgnLessonId(presetLessonId);
      setAsgnTitle(
        targetMod && ch ? `M${targetMod.weekNumber} Chapter Task: ${ch.title}` : ''
      );
      setAsgnInstructions(
        ch
          ? `Complete the practical exercise for chapter "${ch.title}" and submit your solution file.`
          : ''
      );
    } else {
      setAsgnScope('module');
      setAsgnLessonId(modLessons[0]?.id || '');
      setAsgnTitle(
        targetMod ? `Module ${targetMod.weekNumber} Assignment: ${targetMod.title}` : ''
      );
      setAsgnInstructions(targetMod?.practicalExercise || '');
    }
    setAsgnDueDate(defaultDue);
    setAsgnMaxMarks('100');
    setAsgnTasksText(
      targetMod?.objectives?.length ? targetMod.objectives.slice(0, 3).join('\n') : ''
    );
    setAsgnSubmissionsEnabled(true);
    setAsgnAssignedToAll(true);
    setAsgnSelectedStudents([]);
    setAsgnPublished(true);
    setAsgnAssignedFacultyUid(targetMod?.assignedFacultyUid || '');
    setAsgnDatasetFile(null);
    setAssignmentModalOpen(true);
  };

  const openEditAssignment = (a: Assignment) => {
    setEditingAsgnId(a.id);
    setAsgnModuleId(a.moduleId);
    const scope = a.lessonId || a.assignmentScope === 'chapter' ? 'chapter' : 'module';
    setAsgnScope(scope);
    setAsgnLessonId(a.lessonId || '');
    setAsgnTitle(a.title);
    setAsgnInstructions(a.instructions);
    setAsgnDueDate(a.dueDate);
    setAsgnMaxMarks(String(a.maxMarks));
    setAsgnTasksText(a.tasks.join('\n'));
    setAsgnSubmissionsEnabled(a.submissionsEnabled);
    setAsgnAssignedToAll(a.assignedToAll);
    setAsgnSelectedStudents(a.assignedStudentUids);
    setAsgnPublished(a.isPublished);
    setAsgnAssignedFacultyUid(a.assignedFacultyUid || a.createdByUid || '');
    setAsgnDatasetFile(null);
    setAssignmentModalOpen(true);
  };

  const handleQuickAssignmentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveAssignment) return;
    const targetMod = modules.find((m) => m.id === asgnModuleId);
    if (!targetMod) return;
    setSavingAsgn(true);
    try {
      const effectiveLessonId = asgnScope === 'chapter' ? asgnLessonId : '';
      const matchedLesson = effectiveLessonId
        ? lessons.find((l) => l.id === effectiveLessonId)
        : undefined;
      const selectedFaculty = asgnAssignedFacultyUid
        ? staffProfiles.find((s) => s.uid === asgnAssignedFacultyUid)
        : undefined;
      const savedId = await onSaveAssignment(
        {
          title: asgnTitle,
          instructions: asgnInstructions,
          moduleId: targetMod.id,
          weekNumber: targetMod.weekNumber,
          assignmentScope: asgnScope,
          lessonId: effectiveLessonId || undefined,
          lessonTitle: matchedLesson?.title,
          dueDate: asgnDueDate,
          maxMarks: Number(asgnMaxMarks) || 100,
          tasks: asgnTasksText
            .split('\n')
            .map((t) => t.trim())
            .filter(Boolean),
          submissionsEnabled: asgnSubmissionsEnabled,
          assignedToAll: asgnAssignedToAll,
          assignedStudentUids: asgnAssignedToAll ? [] : asgnSelectedStudents,
          isPublished: asgnPublished,
          ...(isSuperAdmin
            ? {
                assignedFacultyUid: asgnAssignedFacultyUid || '',
                assignedFacultyName: selectedFaculty?.fullName || '',
              }
            : {}),
        },
        editingAsgnId
      );
      if (asgnDatasetFile && onAttachAssignmentFile) {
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
      setAssignmentModalOpen(false);
    } finally {
      setSavingAsgn(false);
    }
  };

  const moveModuleById = async (moduleId: string, direction: -1 | 1) => {
    const index = visibleModules.findIndex((m) => m.id === moduleId);
    const targetIdx = index + direction;
    if (index < 0 || targetIdx < 0 || targetIdx >= visibleModules.length) return;
    const current = visibleModules[index];
    const swap = visibleModules[targetIdx];
    await Promise.all([
      onSaveModule({ ...current, orderIndex: swap.orderIndex }, current.id),
      onSaveModule({ ...swap, orderIndex: current.orderIndex }, swap.id),
    ]);
  };

  const activeModuleIndex = activePopupModule
    ? visibleModules.findIndex((m) => m.id === activePopupModule.id)
    : -1;

  return (
    <div className="space-y-5">
      {/* Header Bar: Track Filters + Add Module CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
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

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {staffProfiles.length > 0 && (
            <select
              value={facultyFilter}
              onChange={(e) => setFacultyFilter(e.target.value)}
              aria-label="Filter modules by assigned faculty"
              className="px-3 py-2.5 min-h-[44px] text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="all">All Faculty Owners</option>
              <option value="unassigned">Unassigned Modules</option>
              {staffProfiles.map((st) => (
                <option key={st.uid} value={st.uid}>
                  {st.fullName} ({st.role === 'super_admin' ? 'Super Admin' : 'Faculty'})
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={openCreateModule}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition-colors shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Module
          </button>
        </div>
      </div>

      {/* Helper note */}
      <p className="text-xs text-slate-500">
        Tap any module card to open quick actions: edit details, add chapters, create module-wise
        or chapter-wise assignments, publish, reorder, or remove.
      </p>

      {/* Redesigned Module Cards Grid */}
      {visibleModules.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="No Syllabus Modules"
          description="Create your first module or initialize the curriculum in Settings."
          action={
            <button
              type="button"
              onClick={openCreateModule}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add First Module
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {visibleModules.map((m) => {
            const meta = getTrackMeta(m);
            const modLessons = lessons.filter((l) => l.moduleId === m.id);
            const modAssignments = assignments.filter((a) => a.moduleId === m.id);
            const chapterAsgnCount = modAssignments.filter(
              (a) => a.assignmentScope === 'chapter' || Boolean(a.lessonId)
            ).length;
            const totalMinutes = modLessons.reduce((sum, l) => sum + (l.durationMinutes || 0), 0);

            return (
              <div
                key={m.id}
                role="button"
                tabIndex={0}
                onClick={() => {
                  setConfirmDeleteModuleId(null);
                  setSelectedModuleId(m.id);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setConfirmDeleteModuleId(null);
                    setSelectedModuleId(m.id);
                  }
                }}
                className="group bg-white border border-slate-200 hover:border-indigo-300 rounded-2xl overflow-hidden shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:shadow-[0_10px_24px_rgba(37,99,235,0.09)] transition-all cursor-pointer flex flex-col justify-between text-left focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {/* Top Track Accent Rule */}
                <div>
                  <div className={`h-1 w-full ${meta.barClass}`} />

                  <div className="p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs text-slate-500 min-w-0">
                        <span className={`font-mono font-bold ${meta.labelClass} tabular-nums`}>
                          M{String(m.weekNumber).padStart(2, '0')}
                        </span>
                        <span>·</span>
                        <span className="font-medium text-slate-700 truncate">
                          {meta.label} Track
                        </span>
                        <span>·</span>
                        <span
                          className={
                            m.isPublished ? 'text-emerald-700 font-medium' : 'text-amber-700 font-medium'
                          }
                        >
                          {m.isPublished ? 'Published' : 'Draft'}
                        </span>
                        {m.facultyCompleted && (
                          <>
                            <span>·</span>
                            <span className="text-indigo-700 font-semibold">Taught ✓</span>
                          </>
                        )}
                      </div>

                      <span className="w-8 h-8 rounded-lg bg-slate-50 group-hover:bg-indigo-50 text-slate-400 group-hover:text-indigo-600 flex items-center justify-center transition-colors shrink-0">
                        <Edit3 className="w-3.5 h-3.5" />
                      </span>
                    </div>

                    <div>
                      <h3 className="font-display text-base font-bold text-slate-900 group-hover:text-indigo-700 transition-colors line-clamp-2">
                        {m.title}
                      </h3>
                      <p className="text-xs text-slate-600 mt-1.5 line-clamp-2 leading-relaxed">
                        {m.description || 'No description added yet.'}
                      </p>
                    </div>

                    {m.objectives.length > 0 && (
                      <ul className="space-y-1 pt-1">
                        {m.objectives.slice(0, 2).map((obj, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-1.5 text-[11px] text-slate-600 line-clamp-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                            <span className="truncate">{obj}</span>
                          </li>
                        ))}
                        {m.objectives.length > 2 && (
                          <li className="text-[11px] text-slate-400 pl-5">
                            +{m.objectives.length - 2} more objectives
                          </li>
                        )}
                      </ul>
                    )}

                    <div className="pt-1 flex items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border ${
                          m.assignedFacultyUid
                            ? 'bg-indigo-50 text-indigo-800 border-indigo-200'
                            : 'bg-slate-50 text-slate-500 border-slate-200'
                        }`}
                      >
                        <UserCheck className="w-3 h-3 shrink-0" />
                        <span className="truncate max-w-[200px]">
                          Faculty:{' '}
                          {m.assignedFacultyName ||
                            (m.assignedFacultyUid
                              ? staffNameByUid.get(m.assignedFacultyUid) || 'Assigned'
                              : 'Unassigned')}
                        </span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card Metrics Footer */}
                <div className="px-5 py-3 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between gap-2 text-xs text-slate-600 tabular-nums">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                      <BookOpen className="w-3.5 h-3.5 text-indigo-500" />
                      {modLessons.length} {modLessons.length === 1 ? 'chapter' : 'chapters'}
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                      <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                      {modAssignments.length} {modAssignments.length === 1 ? 'task' : 'tasks'}
                      {chapterAsgnCount > 0 ? ` (${chapterAsgnCount} ch)` : ''}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-500 shrink-0">
                    <Clock className="w-3 h-3" />
                    {totalMinutes}m
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Module Action Popup (Clicking a Module Card) */}
      <ResponsiveModal
        open={Boolean(activePopupModule)}
        onClose={() => {
          setSelectedModuleId(null);
          setConfirmDeleteModuleId(null);
        }}
        title={
          activePopupModule
            ? `Module ${activePopupModule.weekNumber}: ${activePopupModule.title}`
            : 'Module Actions'
        }
        subtitle={
          activePopupModule
            ? `${getTrackShortLabel(activePopupModule)} Track · ${
                activePopupModule.isPublished ? 'Published to Students' : 'Draft'
              } · ${activePopupLessons.length} chapters · ${activePopupAssignments.length} assignments`
            : undefined
        }
        maxWidthClass="sm:max-w-3xl"
      >
        {activePopupModule && (
          <div className="space-y-5">
            {/* Quick Action Buttons */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {onOpenTeachingMode && (
                <button
                  type="button"
                  onClick={() => {
                    const targetId = activePopupModule.id;
                    setSelectedModuleId(null);
                    onOpenTeachingMode(targetId);
                  }}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors cursor-pointer"
                >
                  <BookOpen className="w-4 h-4" />
                  Teach &amp; Read Study Material
                </button>
              )}

              <button
                type="button"
                onClick={() => openEditModule(activePopupModule)}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-xl transition-colors cursor-pointer"
              >
                <Edit3 className="w-4 h-4" />
                Edit Module
              </button>

              {onSaveLesson && (
                <button
                  type="button"
                  onClick={() => openCreateLesson(activePopupModule.id)}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Add Chapter / Lesson
                </button>
              )}

              {onSaveAssignment && (
                <button
                  type="button"
                  onClick={() => openCreateAssignment(activePopupModule.id)}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl transition-colors cursor-pointer"
                >
                  <ClipboardList className="w-4 h-4" />
                  Send Module Assignment
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  const nextDone = !activePopupModule.facultyCompleted;
                  onSaveModule(
                    {
                      ...activePopupModule,
                      facultyCompleted: nextDone,
                      facultyCompletedAt: nextDone ? new Date().toISOString() : undefined,
                    },
                    activePopupModule.id
                  );
                }}
                className={`min-h-[44px] inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                  activePopupModule.facultyCompleted
                    ? 'text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border-emerald-200'
                    : 'text-slate-700 bg-slate-100 hover:bg-slate-200 border-slate-200'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                {activePopupModule.facultyCompleted ? 'Taught ✓' : 'Mark Taught'}
              </button>

              <button
                type="button"
                onClick={() =>
                  onSaveModule(
                    { ...activePopupModule, isPublished: !activePopupModule.isPublished },
                    activePopupModule.id
                  )
                }
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
              >
                {activePopupModule.isPublished ? (
                  <>
                    <EyeOff className="w-4 h-4" />
                    Unpublish
                  </>
                ) : (
                  <>
                    <Eye className="w-4 h-4" />
                    Publish
                  </>
                )}
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={activeModuleIndex <= 0}
                  onClick={() => moveModuleById(activePopupModule.id, -1)}
                  className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1 px-2.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 rounded-xl cursor-pointer"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                  Up
                </button>
                <button
                  type="button"
                  disabled={
                    activeModuleIndex < 0 || activeModuleIndex >= visibleModules.length - 1
                  }
                  onClick={() => moveModuleById(activePopupModule.id, 1)}
                  className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1 px-2.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 rounded-xl cursor-pointer"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                  Down
                </button>
              </div>

              {confirmDeleteModuleId === activePopupModule.id ? (
                <button
                  type="button"
                  onClick={async () => {
                    await onDeleteModule(activePopupModule.id);
                    setConfirmDeleteModuleId(null);
                    setSelectedModuleId(null);
                  }}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  Confirm Delete
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteModuleId(activePopupModule.id)}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete Module
                </button>
              )}
            </div>

            {/* Faculty Assignment & Module Overview */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-slate-200">
                <div className="flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span>
                    <strong className="text-slate-900">Assigned Faculty:</strong>{' '}
                    {activePopupModule.assignedFacultyName ||
                      (activePopupModule.assignedFacultyUid
                        ? staffNameByUid.get(activePopupModule.assignedFacultyUid) || 'Assigned'
                        : 'Unassigned')}
                  </span>
                </div>
                {isSuperAdmin && onAssignModuleFaculty && staffProfiles.length > 0 && (
                  <select
                    value={activePopupModule.assignedFacultyUid || ''}
                    disabled={assigningFacultyId === activePopupModule.id}
                    onChange={async (e) => {
                      setAssigningFacultyId(activePopupModule.id);
                      try {
                        await onAssignModuleFaculty(activePopupModule.id, e.target.value);
                      } finally {
                        setAssigningFacultyId(null);
                      }
                    }}
                    aria-label="Reassign module faculty"
                    className="px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">Unassigned</option>
                    {staffProfiles.map((st) => (
                      <option key={st.uid} value={st.uid}>
                        {st.fullName} ({st.role === 'super_admin' ? 'Super Admin' : 'Faculty'})
                      </option>
                    ))}
                  </select>
                )}
              </div>
              {activePopupModule.description && <p>{activePopupModule.description}</p>}
              {activePopupModule.practicalExercise && (
                <p className="pt-2 border-t border-slate-200 text-slate-600">
                  <strong className="text-slate-800">Practical Exercise:</strong>{' '}
                  {activePopupModule.practicalExercise}
                </p>
              )}
            </div>

            {/* Chapters / Lessons in this Module */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Chapters &amp; Lessons ({activePopupLessons.length})
                </h4>
              </div>

              {activePopupLessons.length === 0 ? (
                <div className="p-4 rounded-xl border border-dashed border-slate-300 text-xs text-slate-500 text-center">
                  No chapters yet. Tap &ldquo;Add Chapter / Lesson&rdquo; above to create one.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden bg-white">
                  {activePopupLessons.map((les, idx) => {
                    const chAssignments = activePopupAssignments.filter(
                      (a) => a.lessonId === les.id
                    );
                    return (
                      <div
                        key={les.id}
                        className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-500">
                            <span className="font-semibold text-indigo-700">
                              Ch {idx + 1}
                            </span>
                            <span>·</span>
                            <span>{les.durationMinutes} min</span>
                            <span>·</span>
                            <span>{les.isPublished ? 'Published' : 'Draft'}</span>
                            {chAssignments.length > 0 && (
                              <>
                                <span>·</span>
                                <span className="text-emerald-700 font-sans font-semibold">
                                  {chAssignments.length} chapter task
                                  {chAssignments.length === 1 ? '' : 's'}
                                </span>
                              </>
                            )}
                          </div>
                          <div className="text-sm font-semibold text-slate-900 mt-0.5 truncate">
                            {les.title}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          {onOpenTeachingMode && (
                            <button
                              type="button"
                              onClick={() => {
                                const modId = activePopupModule.id;
                                setSelectedModuleId(null);
                                onOpenTeachingMode(modId, les.id);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg cursor-pointer"
                              title="Read & teach this chapter"
                            >
                              <BookOpen className="w-3.5 h-3.5" />
                              Read
                            </button>
                          )}
                          {onSaveAssignment && (
                            <button
                              type="button"
                              onClick={() => openCreateAssignment(activePopupModule.id, les.id)}
                              className="px-2.5 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer"
                            >
                              + Chapter Task
                            </button>
                          )}
                          {onSaveLesson && (
                            <button
                              type="button"
                              onClick={() => openEditLesson(les)}
                              className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg cursor-pointer"
                              title="Edit chapter"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                          )}
                          {onDeleteLesson && (
                            <button
                              type="button"
                              onClick={() => onDeleteLesson(les.id)}
                              className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                              title="Delete chapter"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Module & Chapter Assignments in this Module */}
            <div className="space-y-2.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Module &amp; Chapter Assignments ({activePopupAssignments.length})
              </h4>

              {activePopupAssignments.length === 0 ? (
                <div className="p-4 rounded-xl border border-dashed border-slate-300 text-xs text-slate-500 text-center">
                  No assignments added to this module yet.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden bg-white">
                  {activePopupAssignments.map((asgn) => {
                    const isChapter = asgn.assignmentScope === 'chapter' || Boolean(asgn.lessonId);
                    const chLesson = asgn.lessonId
                      ? lessons.find((l) => l.id === asgn.lessonId)
                      : undefined;
                    return (
                      <div
                        key={asgn.id}
                        className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-500">
                            <span
                              className={`font-sans font-semibold ${
                                isChapter ? 'text-violet-700' : 'text-blue-700'
                              }`}
                            >
                              {isChapter
                                ? `Chapter-wise: ${chLesson?.title || asgn.lessonTitle || 'Chapter'}`
                                : 'Module-wise'}
                            </span>
                            <span>·</span>
                            <span>Due {asgn.dueDate}</span>
                            <span>·</span>
                            <span>{asgn.maxMarks} marks</span>
                          </div>
                          <div className="text-sm font-semibold text-slate-900 mt-0.5 truncate">
                            {asgn.title}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            Given by:{' '}
                            <span className="font-medium text-slate-700">
                              {asgn.assignedFacultyName ||
                                asgn.createdByName ||
                                (asgn.assignedFacultyUid
                                  ? staffNameByUid.get(asgn.assignedFacultyUid)
                                  : undefined) ||
                                'Unassigned / Curriculum'}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {onSaveAssignment && (!asgn.isPublished || !asgn.submissionsEnabled) && (
                            <button
                              type="button"
                              onClick={() =>
                                onSaveAssignment(
                                  {
                                    ...asgn,
                                    isPublished: true,
                                    submissionsEnabled: true,
                                    assignedToAll:
                                      asgn.assignedToAll ||
                                      asgn.assignedStudentUids.length === 0,
                                  },
                                  asgn.id
                                )
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer whitespace-nowrap"
                              title="Publish and open for student submissions"
                            >
                              <Send className="w-3 h-3" />
                              Send
                            </button>
                          )}
                          {onSaveAssignment && (
                            <button
                              type="button"
                              onClick={() => openEditAssignment(asgn)}
                              className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg cursor-pointer"
                              title="Edit assignment"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                          )}
                          {onDeleteAssignment && (
                            <button
                              type="button"
                              onClick={() => onDeleteAssignment(asgn.id)}
                              className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                              title="Delete assignment"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </ResponsiveModal>

      {/* Add / Edit Module Modal */}
      <ResponsiveModal
        open={moduleModalOpen}
        onClose={() => setModuleModalOpen(false)}
        title={editingId ? 'Edit Module' : 'Add Syllabus Module'}
        subtitle="Changes save immediately across student course workspaces."
      >
        <form onSubmit={handleModuleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Course Track</label>
            <select
              value={programId}
              onChange={(e) => setProgramId(e.target.value)}
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value={EXCEL_COURSE_PROGRAM_ID}>Excel 8-Module Course</option>
              <option value={SQL_COURSE_PROGRAM_ID}>SQL 8-Module Track</option>
              <option value={STATISTICS_COURSE_PROGRAM_ID}>Statistics 8-Module Track</option>
              <option value={POWERBI_COURSE_PROGRAM_ID}>Power BI 8-Module Course</option>
              <option value={TABLEAU_COURSE_PROGRAM_ID}>Tableau 8-Module Track</option>
              <option value={PYTHON_COURSE_PROGRAM_ID}>Python 8-Module Course</option>
              <option value={V2_PROGRAM_ID}>Core 10-Module Data Analyst Track</option>
            </select>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Module #</label>
              <input
                type="number"
                min={1}
                max={52}
                required
                value={weekNumber}
                onChange={(e) => setWeekNumber(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Module Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Lookup Functions"
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
            <textarea
              rows={2}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Learning Objectives (one per line)
            </label>
            <textarea
              rows={3}
              value={objectivesText}
              onChange={(e) => setObjectivesText(e.target.value)}
              placeholder="Write CTEs and Window Functions&#10;Optimize multi-table SQL joins"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Practical Exercise
            </label>
            <textarea
              rows={2}
              value={practicalExercise}
              onChange={(e) => setPracticalExercise(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          {isSuperAdmin && staffProfiles.length > 0 && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Assigned Faculty Owner
              </label>
              <select
                value={modAssignedFacultyUid}
                onChange={(e) => setModAssignedFacultyUid(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="">Unassigned</option>
                {staffProfiles.map((st) => (
                  <option key={st.uid} value={st.uid}>
                    {st.fullName} ({st.role === 'super_admin' ? 'Super Admin' : 'Faculty'})
                  </option>
                ))}
              </select>
            </div>
          )}

          <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
            />
            Published to students
          </label>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setModuleModalOpen(false)}
              className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingModule}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-lg cursor-pointer"
            >
              {savingModule ? 'Saving...' : editingId ? 'Update Module' : 'Create Module'}
            </button>
          </div>
        </form>
      </ResponsiveModal>

      {/* Quick Add / Edit Lesson Modal (from Module Card Popup) */}
      <ResponsiveModal
        open={lessonModalOpen}
        onClose={() => setLessonModalOpen(false)}
        title={editingLessonId ? 'Edit Chapter / Lesson' : 'Add Chapter / Lesson'}
        subtitle={modules.find((m) => m.id === lessonModuleId)?.title}
      >
        <form onSubmit={handleQuickLessonSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Chapter Title</label>
            <input
              type="text"
              required
              value={lessonTitle}
              onChange={(e) => setLessonTitle(e.target.value)}
              placeholder="e.g., XLOOKUP with Dynamic Fallbacks"
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Short Summary</label>
            <input
              type="text"
              required
              value={lessonSummary}
              onChange={(e) => setLessonSummary(e.target.value)}
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Detailed Study Content
            </label>
            <textarea
              rows={7}
              required
              value={lessonContent}
              onChange={(e) => setLessonContent(e.target.value)}
              placeholder="## Core Concept&#10;Write clear explanations, examples, and formulas..."
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="w-40">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Study Duration (mins)
              </label>
              <input
                type="number"
                min={1}
                max={600}
                value={lessonDuration}
                onChange={(e) => setLessonDuration(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer pt-4">
              <input
                type="checkbox"
                checked={lessonPublished}
                onChange={(e) => setLessonPublished(e.target.checked)}
              />
              Published
            </label>
          </div>
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setLessonModalOpen(false)}
              className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingLesson}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-lg cursor-pointer"
            >
              {savingLesson ? 'Saving...' : editingLessonId ? 'Update Chapter' : 'Create Chapter'}
            </button>
          </div>
        </form>
      </ResponsiveModal>

      {/* Quick Add / Edit Module-wise or Chapter-wise Assignment Modal */}
      <ResponsiveModal
        open={assignmentModalOpen}
        onClose={() => setAssignmentModalOpen(false)}
        title={editingAsgnId ? 'Edit Assignment' : 'Add Module / Chapter Assignment'}
        subtitle={modules.find((m) => m.id === asgnModuleId)?.title}
      >
        <form onSubmit={handleQuickAssignmentSubmit} className="space-y-4">
          {/* Assignment Scope Toggle */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Assignment Scope
            </label>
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
                Module-wise (Whole Module)
              </button>
              <button
                type="button"
                onClick={() => {
                  setAsgnScope('chapter');
                  if (!asgnLessonId && asgnTargetLessons[0]) {
                    setAsgnLessonId(asgnTargetLessons[0].id);
                  }
                }}
                className={`py-2 px-3 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  asgnScope === 'chapter'
                    ? 'bg-white text-violet-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Chapter-wise (Specific Lesson)
              </button>
            </div>
          </div>

          {asgnScope === 'chapter' && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Target Chapter / Lesson
              </label>
              {asgnTargetLessons.length === 0 ? (
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800">
                  Add a chapter/lesson to this module first, or switch to Module-wise scope.
                </div>
              ) : (
                <select
                  required
                  value={asgnLessonId}
                  onChange={(e) => setAsgnLessonId(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {asgnTargetLessons.map((les, idx) => (
                    <option key={les.id} value={les.id}>
                      Chapter {idx + 1}: {les.title}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Assignment Title</label>
            <input
              type="text"
              required
              value={asgnTitle}
              onChange={(e) => setAsgnTitle(e.target.value)}
              placeholder="e.g., Chapter 2 Practice: Dynamic Sales Summary"
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Due Date</label>
              <input
                type="date"
                required
                value={asgnDueDate}
                onChange={(e) => setAsgnDueDate(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Max Marks</label>
              <input
                type="number"
                min={1}
                max={1000}
                required
                value={asgnMaxMarks}
                onChange={(e) => setAsgnMaxMarks(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Instructions</label>
            <textarea
              rows={3}
              required
              value={asgnInstructions}
              onChange={(e) => setAsgnInstructions(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Task Checklist (one per line)
            </label>
            <textarea
              rows={3}
              value={asgnTasksText}
              onChange={(e) => setAsgnTasksText(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Attach Dataset / Reference File (Optional)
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
              Assign to all enrolled students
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
            {isSuperAdmin && staffProfiles.length > 0 && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Faculty Owner (Given By)
                </label>
                <select
                  value={asgnAssignedFacultyUid}
                  onChange={(e) => setAsgnAssignedFacultyUid(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="">Unassigned / Curriculum</option>
                  {staffProfiles.map((st) => (
                    <option key={st.uid} value={st.uid}>
                      {st.fullName} ({st.role === 'super_admin' ? 'Super Admin' : 'Faculty'})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={asgnSubmissionsEnabled}
                  onChange={(e) => setAsgnSubmissionsEnabled(e.target.checked)}
                />
                Submissions Enabled
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={asgnPublished}
                  onChange={(e) => setAsgnPublished(e.target.checked)}
                />
                Published
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setAssignmentModalOpen(false)}
              className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingAsgn || (asgnScope === 'chapter' && asgnTargetLessons.length === 0)}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-lg cursor-pointer"
            >
              {savingAsgn ? 'Saving...' : editingAsgnId ? 'Update Assignment' : 'Create Assignment'}
            </button>
          </div>
        </form>
      </ResponsiveModal>
    </div>
  );
}

export function AdminLessonsView({
  modules,
  lessons,
  resources,
  onSaveLesson,
  onDeleteLesson,
  onAddResource,
  onDeleteResource,
  onOpenTeachingMode,
}: {
  modules: SyllabusModule[];
  lessons: Lesson[];
  resources: LessonResource[];
  onSaveLesson: (
    les: Omit<Lesson, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<void>;
  onDeleteLesson: (id: string) => Promise<void>;
  onAddResource: (res: Omit<LessonResource, 'id' | 'createdAt'>) => Promise<void>;
  onDeleteResource: (id: string) => Promise<void>;
  onOpenTeachingMode?: (moduleId: string, lessonId?: string) => void;
}) {
  const [trackFilter, setTrackFilter] = useState<CourseTrackFilter>('all');
  const [filterModuleId, setFilterModuleId] = useState<string>('all');
  const [readingLesson, setReadingLesson] = useState<Lesson | null>(null);
  const [lessonModalOpen, setLessonModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [moduleId, setModuleId] = useState<string>(modules[0]?.id || '');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [content, setContent] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('40');
  const [isPublished, setIsPublished] = useState(true);
  const [saving, setSaving] = useState(false);

  // Resource attachment modal/section state
  const [resTitle, setResTitle] = useState('');
  const [resType, setResType] = useState<'PDF' | 'Dataset' | 'Guide'>('PDF');
  const [resLessonId, setResLessonId] = useState<string>('');
  const [resExternalUrl, setResExternalUrl] = useState<string>('');
  const [resFile, setResFile] = useState<File | null>(null);
  const [uploadingRes, setUploadingRes] = useState(false);

  const trackModules = useMemo(() => {
    if (trackFilter === 'excel') return modules.filter(isExcelModule);
    if (trackFilter === 'sql') return modules.filter(isSqlModule);
    if (trackFilter === 'stats') return modules.filter(isStatsModule);
    if (trackFilter === 'powerbi') return modules.filter(isPowerBIModule);
    if (trackFilter === 'tableau') return modules.filter(isTableauModule);
    if (trackFilter === 'python') return modules.filter(isPythonModule);
    if (trackFilter === 'core') return modules.filter(isCoreModule);
    return modules;
  }, [modules, trackFilter]);

  const trackModuleIds = useMemo(
    () => new Set(trackModules.map((m) => m.id)),
    [trackModules]
  );

  const visibleLessons = useMemo(() => {
    if (filterModuleId !== 'all') {
      return lessons.filter((l) => l.moduleId === filterModuleId);
    }
    return lessons.filter((l) => trackModuleIds.has(l.moduleId));
  }, [lessons, filterModuleId, trackModuleIds]);

  const visibleResources = useMemo(() => {
    if (filterModuleId !== 'all') {
      return resources.filter((r) => r.moduleId === filterModuleId);
    }
    return resources.filter((r) => trackModuleIds.has(r.moduleId));
  }, [resources, filterModuleId, trackModuleIds]);

  const targetResModuleId =
    filterModuleId !== 'all' ? filterModuleId : trackModules[0]?.id || modules[0]?.id || '';
  const targetResLessons = lessons.filter((l) => l.moduleId === targetResModuleId);

  const openEditLesson = (l: Lesson) => {
    setEditingId(l.id);
    setModuleId(l.moduleId);
    setTitle(l.title);
    setSummary(l.summary);
    setContent(l.content);
    setDurationMinutes(String(l.durationMinutes));
    setIsPublished(l.isPublished);
    setLessonModalOpen(true);
  };

  const openAddLesson = () => {
    setEditingId(undefined);
    setModuleId(
      filterModuleId !== 'all'
        ? filterModuleId
        : trackModules[0]?.id || modules[0]?.id || ''
    );
    setTitle('');
    setSummary('');
    setContent('');
    setDurationMinutes('40');
    setIsPublished(true);
    setLessonModalOpen(true);
  };

  const handleSaveLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetMod = modules.find((m) => m.id === (moduleId || modules[0]?.id));
    if (!targetMod) return;
    setSaving(true);
    try {
      const existing = lessons.find((l) => l.id === editingId);
      await onSaveLesson(
        {
          moduleId: targetMod.id,
          weekNumber: targetMod.weekNumber,
          title,
          summary,
          content,
          videoUrl: '',
          durationMinutes: Number(durationMinutes) || 30,
          orderIndex: existing ? existing.orderIndex : lessons.length + 1,
          isPublished,
        },
        editingId
      );
      setLessonModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleUploadResource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetResModuleId) return;
    if (!resFile && !resExternalUrl.trim()) return;
    setUploadingRes(true);
    try {
      if (resFile) {
        const uploaded = await uploadPortalFile(resFile);
        await onAddResource({
          lessonId: resLessonId || '',
          moduleId: targetResModuleId,
          title: resTitle || uploaded.fileName,
          resourceType: resType,
          fileUrl: uploaded.fileUrl,
          fileName: uploaded.fileName,
          isPublished: true,
        });
      } else {
        const cleanUrl = resExternalUrl.trim();
        const inferredName = cleanUrl.split('/').pop()?.split('?')[0] || 'external_resource';
        await onAddResource({
          lessonId: resLessonId || '',
          moduleId: targetResModuleId,
          title: resTitle || inferredName,
          resourceType: resType,
          fileUrl: cleanUrl,
          fileName: inferredName.slice(0, 200),
          isPublished: true,
        });
      }
      setResTitle('');
      setResExternalUrl('');
      setResFile(null);
      setResLessonId('');
    } finally {
      setUploadingRes(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="inline-flex flex-wrap p-1 bg-slate-100 border border-slate-200 rounded-xl">
          {(
            [
              { id: 'all', label: 'All Tracks' },
              { id: 'excel', label: 'Excel' },
              { id: 'sql', label: 'SQL' },
              { id: 'stats', label: 'Statistics' },
              { id: 'powerbi', label: 'Power BI' },
              { id: 'tableau', label: 'Tableau' },
              { id: 'python', label: 'Python' },
              { id: 'core', label: 'Core' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setTrackFilter(tab.id);
                setFilterModuleId('all');
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                trackFilter === tab.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter by module"
            value={filterModuleId}
            onChange={(e) => {
              setFilterModuleId(e.target.value);
              if (e.target.value !== 'all') setModuleId(e.target.value);
            }}
            className="text-sm bg-white border border-slate-300 rounded-xl px-3 py-2.5 min-h-[44px] flex-1 sm:flex-initial"
          >
            <option value="all">All Filtered Modules ({trackModules.length})</option>
            {trackModules.map((m) => (
              <option key={m.id} value={m.id}>
                [{getTrackShortLabel(m)} M{m.weekNumber}] {m.title}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={openAddLesson}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition-colors shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Lesson
          </button>
        </div>
      </div>

      {/* Lessons List */}
      {visibleLessons.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No Lessons Found"
          description="Tap Add Lesson above to create chapters for this module."
          action={
            <button
              type="button"
              onClick={openAddLesson}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Lesson
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {visibleLessons.map((l) => {
            const mod = modules.find((m) => m.id === l.moduleId);
            return (
              <div
                key={l.id}
                className="bg-white border border-slate-200 hover:border-indigo-300 rounded-xl p-5 flex items-start justify-between gap-3 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-500 mb-1">
                    <span className="font-semibold text-indigo-700">
                      {mod ? getTrackShortLabel(mod) : 'Core'} M{l.weekNumber}
                    </span>
                    <span>·</span>
                    <span>{l.durationMinutes} mins</span>
                    <span>·</span>
                    <span>{l.isPublished ? 'Published' : 'Draft'}</span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">{l.title}</h3>
                  <p className="text-xs text-slate-600 mt-1 line-clamp-2">{l.summary}</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenTeachingMode
                        ? onOpenTeachingMode(l.moduleId, l.id)
                        : setReadingLesson(l)
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg cursor-pointer"
                    title="Read study material"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    Read
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditLesson(l)}
                    className="p-2.5 text-indigo-600 hover:bg-indigo-50 rounded-lg cursor-pointer"
                    title="Edit lesson"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteLesson(l.id)}
                    className="p-2.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                    title="Delete lesson"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Learning Materials Section */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900">
            Attached Learning Materials (PDFs, Datasets &amp; Written Guides)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Attaches to:{' '}
            <strong className="text-slate-700">
              {modules.find((m) => m.id === targetResModuleId)?.title || 'Select a module'}
            </strong>
          </p>
        </div>

        {visibleResources.length > 0 && (
          <div className="divide-y divide-slate-100">
            {visibleResources.map((r) => (
              <div key={r.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-slate-900 truncate">{r.title}</div>
                  <div className="text-xs text-slate-500 truncate">
                    {r.resourceType} · {r.fileName}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteResource(r.id)}
                  className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handleUploadResource} className="pt-4 border-t border-slate-100 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={resTitle}
              onChange={(e) => setResTitle(e.target.value)}
              placeholder="Resource Title (e.g. XLOOKUP Cheat Sheet PDF)"
              className="px-3 py-2.5 text-sm border border-slate-300 rounded-lg"
            />
            <select
              value={resType}
              onChange={(e) =>
                setResType(e.target.value as 'PDF' | 'Dataset' | 'Guide')
              }
              className="px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="PDF">PDF Resource</option>
              <option value="Dataset">CSV / Excel Dataset</option>
              <option value="Guide">Study Guide</option>
            </select>
          </div>

          {targetResLessons.length > 0 && (
            <select
              value={resLessonId}
              onChange={(e) => setResLessonId(e.target.value)}
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="">Attach to entire module</option>
              {targetResLessons.map((les) => (
                <option key={les.id} value={les.id}>
                  Lesson: {les.title}
                </option>
              ))}
            </select>
          )}

          <div>
            <div className="relative">
              <LinkIcon className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="url"
                value={resExternalUrl}
                onChange={(e) => setResExternalUrl(e.target.value)}
                placeholder="Optional external URL (Drive PDF, documentation, etc.) if not uploading file"
                className="w-full pl-8 pr-3 py-2.5 text-xs sm:text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer">
              <FileUp className="w-4 h-4" />
              {resFile ? resFile.name : 'Upload PDF / CSV / XLSX'}
              <input
                type="file"
                accept=".pdf,.csv,.xlsx,.sql,.py,.ipynb,.twb,.twbx,.txt,.json"
                className="hidden"
                onChange={(e) => setResFile(e.target.files?.[0] || null)}
              />
            </label>
            <button
              type="submit"
              disabled={uploadingRes || (!resFile && !resExternalUrl.trim())}
              className="px-4 py-2.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg cursor-pointer"
            >
              {uploadingRes ? 'Saving...' : 'Attach Material'}
            </button>
          </div>
        </form>
      </div>

      {/* Add / Edit Lesson Modal (Zero Scroll on Mobile) */}
      <ResponsiveModal
        open={lessonModalOpen}
        onClose={() => setLessonModalOpen(false)}
        title={editingId ? 'Edit Lesson' : 'Add New Lesson'}
        subtitle="Lessons appear inside the selected module for all enrolled students."
      >
        <form onSubmit={handleSaveLesson} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Module</label>
            <select
              required
              value={moduleId || modules[0]?.id || ''}
              onChange={(e) => setModuleId(e.target.value)}
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {modules.map((m) => (
                <option key={m.id} value={m.id}>
                  [{getTrackShortLabel(m)} M{m.weekNumber}] {m.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Lesson Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Short Summary</label>
            <input
              type="text"
              required
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-medium text-slate-700">
                Detailed Study Content &amp; Formula Examples
              </label>
              <span className="text-[11px] text-slate-400">
                Supports ## headings, tables, ```excel```
              </span>
            </div>
            <textarea
              rows={8}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="## 1. Core Concept&#10;Write detailed explanations, worked examples, and ```excel``` snippets..."
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="w-40">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Estimated Study Mins
              </label>
              <input
                type="number"
                min={1}
                max={600}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer pt-4">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
              />
              Published
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setLessonModalOpen(false)}
              className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-lg cursor-pointer"
            >
              {saving ? 'Saving...' : editingId ? 'Update Lesson' : 'Create Lesson'}
            </button>
          </div>
        </form>
      </ResponsiveModal>

      {/* Fallback Study Material Reader Modal */}
      <ResponsiveModal
        open={Boolean(readingLesson)}
        onClose={() => setReadingLesson(null)}
        title={readingLesson?.title || 'Study Material'}
        subtitle={readingLesson?.summary}
        maxWidthClass="sm:max-w-3xl"
      >
        {readingLesson && (
          <div className="space-y-4">
            <LessonMarkdownRenderer content={readingLesson.content} />
            {resources.filter(
              (r) =>
                r.moduleId === readingLesson.moduleId &&
                (!r.lessonId || r.lessonId === readingLesson.id)
            ).length > 0 && (
              <div className="pt-4 border-t border-slate-200 space-y-2">
                <div className="text-xs font-bold uppercase text-slate-500">Resources</div>
                {resources
                  .filter(
                    (r) =>
                      r.moduleId === readingLesson.moduleId &&
                      (!r.lessonId || r.lessonId === readingLesson.id)
                  )
                  .map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs"
                    >
                      <span className="font-medium text-slate-800">{r.title}</span>
                      {r.fileUrl && r.fileUrl.startsWith('/api/') && (
                        <button
                          type="button"
                          onClick={() => downloadPortalFile(r.fileUrl, r.fileName)}
                          className="text-indigo-700 font-semibold cursor-pointer"
                        >
                          Download
                        </button>
                      )}
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}
      </ResponsiveModal>
    </div>
  );
}
