import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Edit3,
  Eye,
  EyeOff,
  FileUp,
  Layers,
  Link as LinkIcon,
  Plus,
  Trash2,
} from 'lucide-react';
import { Lesson, LessonResource, SyllabusModule } from '../../types/portal';
import { V2_PROGRAM_ID } from '../../lib/seedData';
import { EXCEL_COURSE_PROGRAM_ID } from '../../lib/excelCourseData';
import { SQL_COURSE_PROGRAM_ID } from '../../lib/sqlCourseData';
import { STATISTICS_COURSE_PROGRAM_ID } from '../../lib/statisticsCourseData';
import { POWERBI_COURSE_PROGRAM_ID } from '../../lib/powerBICourseData';
import { TABLEAU_COURSE_PROGRAM_ID } from '../../lib/tableauCourseData';
import { PYTHON_COURSE_PROGRAM_ID } from '../../lib/pythonCourseData';
import { uploadPortalFile } from '../../lib/fileUpload';
import { EmptyState } from '../ui/PortalPrimitives';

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

function getTrackShortLabel(m: SyllabusModule): string {
  if (isExcelModule(m)) return 'Excel';
  if (isSqlModule(m)) return 'SQL';
  if (isStatsModule(m)) return 'Statistics';
  if (isPowerBIModule(m)) return 'Power BI';
  if (isTableauModule(m)) return 'Tableau';
  if (isPythonModule(m)) return 'Python';
  return 'Core';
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
  onSaveModule,
  onDeleteModule,
}: {
  modules: SyllabusModule[];
  onSaveModule: (
    mod: Omit<SyllabusModule, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<void>;
  onDeleteModule: (id: string) => Promise<void>;
}) {
  const [trackFilter, setTrackFilter] = useState<CourseTrackFilter>('all');
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [programId, setProgramId] = useState<string>(V2_PROGRAM_ID);
  const [weekNumber, setWeekNumber] = useState('1');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [objectivesText, setObjectivesText] = useState('');
  const [practicalExercise, setPracticalExercise] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [saving, setSaving] = useState(false);

  const visibleModules = useMemo(() => {
    if (trackFilter === 'excel') return modules.filter(isExcelModule);
    if (trackFilter === 'sql') return modules.filter(isSqlModule);
    if (trackFilter === 'stats') return modules.filter(isStatsModule);
    if (trackFilter === 'powerbi') return modules.filter(isPowerBIModule);
    if (trackFilter === 'tableau') return modules.filter(isTableauModule);
    if (trackFilter === 'python') return modules.filter(isPythonModule);
    if (trackFilter === 'core') return modules.filter(isCoreModule);
    return modules;
  }, [modules, trackFilter]);

  const loadEdit = (m: SyllabusModule) => {
    setEditingId(m.id);
    setProgramId(m.programId || V2_PROGRAM_ID);
    setWeekNumber(String(m.weekNumber));
    setTitle(m.title);
    setDescription(m.description);
    setObjectivesText(m.objectives.join('\n'));
    setPracticalExercise(m.practicalExercise);
    setIsPublished(m.isPublished);
  };

  const resetForm = () => {
    setEditingId(undefined);
    setProgramId(getProgramIdForFilter(trackFilter));
    setWeekNumber(String(visibleModules.length + 1));
    setTitle('');
    setDescription('');
    setObjectivesText('');
    setPracticalExercise('');
    setIsPublished(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const existing = modules.find((m) => m.id === editingId);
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
        },
        editingId
      );
      resetForm();
    } finally {
      setSaving(false);
    }
  };

  const moveModule = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= visibleModules.length) return;
    const current = visibleModules[index];
    const swap = visibleModules[targetIdx];
    await Promise.all([
      onSaveModule({ ...current, orderIndex: swap.orderIndex }, current.id),
      onSaveModule({ ...swap, orderIndex: current.orderIndex }, swap.id),
    ]);
  };

  return (
    <div className="space-y-4">
      <div className="inline-flex flex-wrap p-1 bg-slate-100 border border-slate-200 rounded-lg">
        {(
          [
            { id: 'all', label: `All Modules (${modules.length})` },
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
            onClick={() => {
              setTrackFilter(tab.id);
              if (!editingId) {
                setProgramId(getProgramIdForFilter(tab.id));
              }
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              trackFilter === tab.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-3">
          {visibleModules.length === 0 ? (
            <EmptyState
              icon={Layers}
              title="No Syllabus Modules"
              description="Create modules using the form or initialize curriculum in Settings."
            />
          ) : (
            visibleModules.map((m, idx) => (
              <div key={m.id} className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
                      <span className="font-mono font-semibold text-indigo-700">
                        Module {m.weekNumber}
                      </span>
                      <span>·</span>
                      <span className="font-medium text-slate-600">
                        {getTrackShortLabel(m)} Track
                      </span>
                      <span>·</span>
                      <span>{m.isPublished ? 'Published' : 'Draft'}</span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900">{m.title}</h3>
                    <p className="text-xs text-slate-600 mt-1 line-clamp-2">{m.description}</p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => moveModule(idx, -1)}
                      disabled={idx === 0}
                      className="p-1.5 text-slate-500 hover:text-slate-900 disabled:opacity-30 rounded-md hover:bg-slate-100"
                      title="Move up"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveModule(idx, 1)}
                      disabled={idx === visibleModules.length - 1}
                      className="p-1.5 text-slate-500 hover:text-slate-900 disabled:opacity-30 rounded-md hover:bg-slate-100"
                      title="Move down"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onSaveModule({ ...m, isPublished: !m.isPublished }, m.id)}
                      className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100"
                      title={m.isPublished ? 'Unpublish' : 'Publish'}
                    >
                      {m.isPublished ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => loadEdit(m)}
                      className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-md"
                      title="Edit"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteModule(m.id)}
                      className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4 sticky top-24"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Plus className="w-4 h-4 text-indigo-600" />
              {editingId ? 'Edit Module' : 'Add Syllabus Module'}
            </h3>
            {editingId && (
              <button type="button" onClick={resetForm} className="text-xs text-slate-500">
                Cancel
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Course Track</label>
            <select
              value={programId}
              onChange={(e) => setProgramId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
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
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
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
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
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

          <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
            />
            Published to students
          </label>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-lg transition-colors"
          >
            {saving ? 'Saving...' : editingId ? 'Update Module' : 'Create Module'}
          </button>
        </form>
      </div>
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
}) {
  const [trackFilter, setTrackFilter] = useState<CourseTrackFilter>('all');
  const [filterModuleId, setFilterModuleId] = useState<string>('all');
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [moduleId, setModuleId] = useState<string>(modules[0]?.id || '');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [content, setContent] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('40');
  const [isPublished, setIsPublished] = useState(true);
  const [saving, setSaving] = useState(false);

  // Resource attachment state (PDF / Dataset / Guide)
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

  const loadEdit = (l: Lesson) => {
    setEditingId(l.id);
    setModuleId(l.moduleId);
    setTitle(l.title);
    setSummary(l.summary);
    setContent(l.content);
    setDurationMinutes(String(l.durationMinutes));
    setIsPublished(l.isPublished);
  };

  const resetForm = () => {
    setEditingId(undefined);
    setTitle('');
    setSummary('');
    setContent('');
    setDurationMinutes('40');
    setIsPublished(true);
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
      resetForm();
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap p-1 bg-slate-100 border border-slate-200 rounded-lg">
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
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                trackFilter === tab.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-slate-600">Module:</label>
          <select
            value={filterModuleId}
            onChange={(e) => {
              setFilterModuleId(e.target.value);
              if (e.target.value !== 'all') setModuleId(e.target.value);
            }}
            className="text-sm bg-white border border-slate-300 rounded-lg px-3 py-2"
          >
            <option value="all">All Filtered Modules ({trackModules.length})</option>
            {trackModules.map((m) => (
              <option key={m.id} value={m.id}>
                [{getTrackShortLabel(m)} M{m.weekNumber}] {m.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          <div className="space-y-3">
            {visibleLessons.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title="No Lessons Found"
                description="Add lessons to this module using the editor on the right."
              />
            ) : (
              visibleLessons.map((l) => {
                const mod = modules.find((m) => m.id === l.moduleId);
                return (
                  <div key={l.id} className="bg-white border border-slate-200 rounded-xl p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-500 mb-1">
                          <span>
                            {mod ? getTrackShortLabel(mod) : 'Core'} M{l.weekNumber}
                          </span>
                          <span>·</span>
                          <span>{l.durationMinutes} mins</span>
                          <span>·</span>
                          <span>{l.isPublished ? 'Published' : 'Draft'}</span>
                        </div>
                        <h3 className="text-sm font-bold text-slate-900">{l.title}</h3>
                        <p className="text-xs text-slate-600 mt-1">{l.summary}</p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => loadEdit(l)}
                          className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-md"
                          title="Edit lesson"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteLesson(l.id)}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md"
                          title="Delete lesson"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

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
                      className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md shrink-0"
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
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <select
                  value={resType}
                  onChange={(e) =>
                    setResType(e.target.value as 'PDF' | 'Dataset' | 'Guide')
                  }
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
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
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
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
                    className="w-full pl-8 pr-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer">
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
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg"
                >
                  {uploadingRes ? 'Saving...' : 'Attach Material'}
                </button>
              </div>
            </form>
          </div>
        </div>

        <form
          onSubmit={handleSaveLesson}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4 sticky top-24"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">
              {editingId ? 'Edit Lesson' : 'Add New Lesson'}
            </h3>
            {editingId && (
              <button type="button" onClick={resetForm} className="text-xs text-slate-500">
                Cancel
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Module</label>
            <select
              required
              value={moduleId || modules[0]?.id || ''}
              onChange={(e) => setModuleId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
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
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Short Summary</label>
            <input
              type="text"
              required
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-medium text-slate-700">
                Detailed Study Content & Formula Examples
              </label>
              <span className="text-[11px] text-slate-400">
                Supports ## headings, tables, ```excel```
              </span>
            </div>
            <textarea
              rows={9}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="## 1. Core Concept&#10;Write detailed explanations, worked examples, and ```excel``` snippets..."
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
            />
          </div>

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

          <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
            />
            Published
          </label>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-lg transition-colors"
          >
            {saving ? 'Saving...' : editingId ? 'Update Lesson' : 'Create Lesson'}
          </button>
        </form>
      </div>
    </div>
  );
}
