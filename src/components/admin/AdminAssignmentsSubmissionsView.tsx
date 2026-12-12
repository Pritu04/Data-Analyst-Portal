import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  Clock,
  Download,
  Edit3,
  FileSpreadsheet,
  FileUp,
  History,
  Lock,
  Plus,
  Trash2,
  Unlock,
  UserCheck,
} from 'lucide-react';
import {
  Assignment,
  AssignmentFile,
  AssignmentSubmission,
  Evaluation,
  Lesson,
  Project,
  ProjectSubmission,
  StaffProfileSummary,
  SyllabusModule,
  UserProfile,
} from '../../types/portal';
import { downloadPortalFile, uploadPortalFile } from '../../lib/fileUpload';
import {
  EmptyState,
  ResponsiveModal,
  StatusTag,
  SubmissionHistoryTimeline,
  formatPortalDateTime,
} from '../ui/PortalPrimitives';

export function AdminAssignmentsView({
  assignments,
  assignmentFiles,
  modules,
  lessons = [],
  students,
  staffProfiles = [],
  isSuperAdmin = false,
  onSaveAssignment,
  onDeleteAssignment,
  onAttachFile,
  onAssignAssignmentFaculty,
}: {
  assignments: Assignment[];
  assignmentFiles: AssignmentFile[];
  modules: SyllabusModule[];
  lessons?: Lesson[];
  students: UserProfile[];
  staffProfiles?: StaffProfileSummary[];
  isSuperAdmin?: boolean;
  onSaveAssignment: (
    asgn: Omit<Assignment, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<string>;
  onDeleteAssignment: (id: string) => Promise<void>;
  onAttachFile: (file: Omit<AssignmentFile, 'id' | 'createdAt'>) => Promise<void>;
  onAssignAssignmentFaculty?: (assignmentId: string, facultyUid: string) => Promise<void>;
}) {
  const [trackFilter, setTrackFilter] = useState<
    'all' | 'excel' | 'sql' | 'stats' | 'powerbi' | 'tableau' | 'python' | 'core'
  >('all');
  const [scopeFilter, setScopeFilter] = useState<'all' | 'module' | 'chapter'>('all');
  const [facultyFilter, setFacultyFilter] = useState<string>('all');
  const [assigningFacultyId, setAssigningFacultyId] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [title, setTitle] = useState('');
  const [instructions, setInstructions] = useState('');
  const [moduleId, setModuleId] = useState(modules[0]?.id || '');
  const [assignmentScope, setAssignmentScope] = useState<'module' | 'chapter'>('module');
  const [lessonId, setLessonId] = useState('');
  const [dueDate, setDueDate] = useState('2027-02-28');
  const [maxMarks, setMaxMarks] = useState('100');
  const [tasksText, setTasksText] = useState('');
  const [submissionsEnabled, setSubmissionsEnabled] = useState(true);
  const [assignedToAll, setAssignedToAll] = useState(true);
  const [selectedStudentUids, setSelectedStudentUids] = useState<string[]>([]);
  const [isPublished, setIsPublished] = useState(true);
  const [assignedFacultyUid, setAssignedFacultyUid] = useState('');
  const [datasetFile, setDatasetFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const staffNameByUid = useMemo(() => {
    const map = new Map<string, string>();
    staffProfiles.forEach((s) => map.set(s.uid, s.fullName));
    return map;
  }, [staffProfiles]);

  const isExcelAsgn = (a: Assignment) =>
    a.id.startsWith('excel_asgn_') || a.moduleId.startsWith('excel_mod_');
  const isSqlAsgn = (a: Assignment) =>
    a.id.startsWith('sql_asgn_') || a.moduleId.startsWith('sql_mod_');
  const isStatsAsgn = (a: Assignment) =>
    a.id.startsWith('stats_asgn_') || a.moduleId.startsWith('stats_mod_');
  const isPbiAsgn = (a: Assignment) =>
    a.id.startsWith('pbi_asgn_') || a.moduleId.startsWith('pbi_mod_');
  const isTabAsgn = (a: Assignment) =>
    a.id.startsWith('tab_asgn_') || a.moduleId.startsWith('tab_mod_');
  const isPyAsgn = (a: Assignment) =>
    a.id.startsWith('py_asgn_') || a.moduleId.startsWith('py_mod_');

  const visibleAssignments = assignments.filter((a) => {
    const matchesTrack =
      trackFilter === 'all'
        ? true
        : trackFilter === 'excel'
          ? isExcelAsgn(a)
          : trackFilter === 'sql'
            ? isSqlAsgn(a)
            : trackFilter === 'stats'
              ? isStatsAsgn(a)
              : trackFilter === 'powerbi'
                ? isPbiAsgn(a)
                : trackFilter === 'tableau'
                  ? isTabAsgn(a)
                  : trackFilter === 'python'
                    ? isPyAsgn(a)
                    : !isExcelAsgn(a) &&
                      !isSqlAsgn(a) &&
                      !isStatsAsgn(a) &&
                      !isPbiAsgn(a) &&
                      !isTabAsgn(a) &&
                      !isPyAsgn(a);

    if (!matchesTrack) return false;

    const ownerUid = a.assignedFacultyUid || a.createdByUid || '';
    if (facultyFilter === 'unassigned' && ownerUid) return false;
    if (facultyFilter !== 'all' && facultyFilter !== 'unassigned' && ownerUid !== facultyFilter) {
      return false;
    }

    const isChapter = a.assignmentScope === 'chapter' || Boolean(a.lessonId);
    if (scopeFilter === 'chapter') return isChapter;
    if (scopeFilter === 'module') return !isChapter;
    return true;
  });

  const moduleLessons = useMemo(
    () =>
      lessons
        .filter((l) => l.moduleId === (moduleId || modules[0]?.id))
        .sort((a, b) => a.orderIndex - b.orderIndex),
    [lessons, moduleId, modules]
  );

  const openCreateModal = () => {
    setEditingId(undefined);
    const defaultModId = modules[0]?.id || '';
    setTitle('');
    setInstructions('');
    setModuleId(defaultModId);
    setAssignmentScope('module');
    setLessonId('');
    setDueDate('2027-02-28');
    setMaxMarks('100');
    setTasksText('');
    setSubmissionsEnabled(true);
    setAssignedToAll(true);
    setSelectedStudentUids([]);
    setIsPublished(true);
    setAssignedFacultyUid(
      facultyFilter !== 'all' && facultyFilter !== 'unassigned'
        ? facultyFilter
        : modules.find((m) => m.id === defaultModId)?.assignedFacultyUid || ''
    );
    setDatasetFile(null);
    setModalOpen(true);
  };

  const openEditModal = (a: Assignment) => {
    setEditingId(a.id);
    setTitle(a.title);
    setInstructions(a.instructions);
    setModuleId(a.moduleId);
    const scope = a.assignmentScope === 'chapter' || Boolean(a.lessonId) ? 'chapter' : 'module';
    setAssignmentScope(scope);
    setLessonId(a.lessonId || '');
    setDueDate(a.dueDate);
    setMaxMarks(String(a.maxMarks));
    setTasksText(a.tasks.join('\n'));
    setSubmissionsEnabled(a.submissionsEnabled);
    setAssignedToAll(a.assignedToAll);
    setSelectedStudentUids(a.assignedStudentUids);
    setIsPublished(a.isPublished);
    setAssignedFacultyUid(a.assignedFacultyUid || a.createdByUid || '');
    setDatasetFile(null);
    setModalOpen(true);
  };

  const toggleStudentTarget = (uid: string) => {
    setSelectedStudentUids((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetMod = modules.find((m) => m.id === (moduleId || modules[0]?.id));
    if (!targetMod) return;
    setSaving(true);
    try {
      const effectiveLessonId = assignmentScope === 'chapter' ? lessonId : '';
      const matchedLesson = effectiveLessonId
        ? lessons.find((l) => l.id === effectiveLessonId)
        : undefined;
      const selectedFaculty = assignedFacultyUid
        ? staffProfiles.find((s) => s.uid === assignedFacultyUid)
        : undefined;

      const savedId = await onSaveAssignment(
        {
          title,
          instructions,
          moduleId: targetMod.id,
          weekNumber: targetMod.weekNumber,
          assignmentScope,
          lessonId: effectiveLessonId || undefined,
          lessonTitle: matchedLesson?.title,
          dueDate,
          maxMarks: Number(maxMarks) || 100,
          tasks: tasksText
            .split('\n')
            .map((t) => t.trim())
            .filter(Boolean),
          submissionsEnabled,
          assignedToAll,
          assignedStudentUids: assignedToAll ? [] : selectedStudentUids,
          isPublished,
          ...(isSuperAdmin
            ? {
                assignedFacultyUid: assignedFacultyUid || '',
                assignedFacultyName: selectedFaculty?.fullName || '',
              }
            : {}),
        },
        editingId
      );

      if (datasetFile) {
        const uploaded = await uploadPortalFile(datasetFile);
        await onAttachFile({
          assignmentId: savedId,
          title: uploaded.fileName,
          fileName: uploaded.fileName,
          fileType: uploaded.fileType,
          fileUrl: uploaded.fileUrl,
          fileSize: uploaded.fileSize,
          isPublished: true,
        });
      }
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="inline-flex flex-wrap p-1 bg-slate-100 border border-slate-200 rounded-xl">
          {(
            [
              { id: 'all', label: `All (${assignments.length})` },
              {
                id: 'excel',
                label: `Excel (${assignments.filter(isExcelAsgn).length})`,
              },
              {
                id: 'sql',
                label: `SQL (${assignments.filter(isSqlAsgn).length})`,
              },
              {
                id: 'stats',
                label: `Statistics (${assignments.filter(isStatsAsgn).length})`,
              },
              {
                id: 'powerbi',
                label: `Power BI (${assignments.filter(isPbiAsgn).length})`,
              },
              {
                id: 'tableau',
                label: `Tableau (${assignments.filter(isTabAsgn).length})`,
              },
              {
                id: 'python',
                label: `Python (${assignments.filter(isPyAsgn).length})`,
              },
              {
                id: 'core',
                label: `Core (${assignments.filter((a) => !isExcelAsgn(a) && !isSqlAsgn(a) && !isStatsAsgn(a) && !isPbiAsgn(a) && !isTabAsgn(a) && !isPyAsgn(a)).length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTrackFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                trackFilter === tab.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex p-1 bg-slate-100 border border-slate-200 rounded-xl">
            {(
              [
                { id: 'all', label: 'All Scopes' },
                { id: 'module', label: 'Module-wise' },
                { id: 'chapter', label: 'Chapter-wise' },
              ] as const
            ).map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => setScopeFilter(sc.id)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                  scopeFilter === sc.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                {sc.label}
              </button>
            ))}
          </div>

          {staffProfiles.length > 0 && (
            <select
              value={facultyFilter}
              onChange={(e) => setFacultyFilter(e.target.value)}
              aria-label="Filter assignments by faculty owner"
              className="px-3 py-2 min-h-[44px] text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="all">All Faculty</option>
              <option value="unassigned">Unassigned / Curriculum</option>
              {staffProfiles.map((st) => (
                <option key={st.uid} value={st.uid}>
                  {st.fullName}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition-colors shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Create Assignment
          </button>
        </div>
      </div>

      {visibleAssignments.length === 0 ? (
        <EmptyState
          icon={FileSpreadsheet}
          title="No Assignments Found"
          description="Create module-wise or chapter-wise assignments for your interns."
          action={
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Create Assignment
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleAssignments.map((a) => {
            const files = assignmentFiles.filter((f) => f.assignmentId === a.id);
            const isChapter = a.assignmentScope === 'chapter' || Boolean(a.lessonId);
            const chLesson = a.lessonId ? lessons.find((l) => l.id === a.lessonId) : undefined;
            const mod = modules.find((m) => m.id === a.moduleId);
            const trackName = isExcelAsgn(a)
              ? 'Excel'
              : isSqlAsgn(a)
                ? 'SQL'
                : isStatsAsgn(a)
                  ? 'Statistics'
                  : isPbiAsgn(a)
                    ? 'Power BI'
                    : isTabAsgn(a)
                      ? 'Tableau'
                      : isPyAsgn(a)
                        ? 'Python'
                        : 'Core';

            return (
              <div
                key={a.id}
                className="bg-white border border-slate-200 hover:border-indigo-300 rounded-xl p-5 flex flex-col justify-between gap-4 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono text-slate-500 mb-1.5">
                      <span className="font-semibold text-indigo-700">
                        {trackName} M{a.weekNumber}
                      </span>
                      <span>·</span>
                      <span
                        className={`font-sans font-semibold ${
                          isChapter ? 'text-violet-700' : 'text-blue-700'
                        }`}
                      >
                        {isChapter
                          ? `Chapter: ${chLesson?.title || a.lessonTitle || 'Specific Lesson'}`
                          : 'Module-wise'}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900">{a.title}</h3>
                    {mod && (
                      <div className="text-[11px] text-slate-500 mt-0.5 truncate">{mod.title}</div>
                    )}
                    <p className="text-xs text-slate-600 mt-2 line-clamp-2">{a.instructions}</p>
                    {files.length > 0 && (
                      <div className="text-xs text-blue-700 mt-2">
                        Datasets: {files.map((f) => f.fileName).join(', ')}
                      </div>
                    )}
                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border ${
                          a.assignedFacultyUid || a.createdByUid
                            ? 'bg-indigo-50 text-indigo-800 border-indigo-200'
                            : 'bg-slate-50 text-slate-500 border-slate-200'
                        }`}
                      >
                        <UserCheck className="w-3 h-3 shrink-0" />
                        Given by:{' '}
                        {a.assignedFacultyName ||
                          a.createdByName ||
                          (a.assignedFacultyUid
                            ? staffNameByUid.get(a.assignedFacultyUid)
                            : undefined) ||
                          'Unassigned / Curriculum'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onSaveAssignment(
                          { ...a, submissionsEnabled: !a.submissionsEnabled },
                          a.id
                        )
                      }
                      className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                      title={a.submissionsEnabled ? 'Disable submissions' : 'Enable submissions'}
                    >
                      {a.submissionsEnabled ? (
                        <Unlock className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Lock className="w-4 h-4 text-rose-600" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(a)}
                      className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg cursor-pointer"
                      title="Edit assignment"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteAssignment(a.id)}
                      className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                      title="Delete assignment"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 font-mono tabular-nums">
                  <span>
                    Due {a.dueDate} · {a.maxMarks} marks
                  </span>
                  <div className="flex items-center gap-2">
                    {isSuperAdmin && onAssignAssignmentFaculty && staffProfiles.length > 0 && (
                      <select
                        value={a.assignedFacultyUid || ''}
                        disabled={assigningFacultyId === a.id}
                        onChange={async (e) => {
                          setAssigningFacultyId(a.id);
                          try {
                            await onAssignAssignmentFaculty(a.id, e.target.value);
                          } finally {
                            setAssigningFacultyId(null);
                          }
                        }}
                        aria-label={`Assign faculty owner for ${a.title}`}
                        className="font-sans px-2 py-1 text-[11px] font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value="">Unassigned</option>
                        {staffProfiles.map((st) => (
                          <option key={st.uid} value={st.uid}>
                            {st.fullName}
                          </option>
                        ))}
                      </select>
                    )}
                    <span>
                      {a.assignedToAll
                        ? 'All Students'
                        : `${a.assignedStudentUids.length} Selected`}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Assignment Responsive Modal */}
      <ResponsiveModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Assignment' : 'Create Assignment'}
        subtitle="Assign work to an entire module or a specific chapter/lesson."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Assignment Scope
            </label>
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => setAssignmentScope('module')}
                className={`py-2 px-3 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  assignmentScope === 'module'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Module-wise
              </button>
              <button
                type="button"
                onClick={() => {
                  setAssignmentScope('chapter');
                  if (!lessonId && moduleLessons[0]) {
                    setLessonId(moduleLessons[0].id);
                  }
                }}
                className={`py-2 px-3 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  assignmentScope === 'chapter'
                    ? 'bg-white text-violet-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Chapter-wise
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Related Module</label>
            <select
              required
              value={moduleId || modules[0]?.id || ''}
              onChange={(e) => {
                const nextModId = e.target.value;
                setModuleId(nextModId);
                const nextLessons = lessons.filter((l) => l.moduleId === nextModId);
                setLessonId(nextLessons[0]?.id || '');
              }}
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {modules.map((m) => (
                <option key={m.id} value={m.id}>
                  M{m.weekNumber}: {m.title}
                </option>
              ))}
            </select>
          </div>

          {assignmentScope === 'chapter' && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Target Chapter / Lesson
              </label>
              {moduleLessons.length === 0 ? (
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800">
                  No chapters exist in this module yet. Add a lesson first or choose Module-wise.
                </div>
              ) : (
                <select
                  required
                  value={lessonId || moduleLessons[0]?.id || ''}
                  onChange={(e) => setLessonId(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {moduleLessons.map((les, idx) => (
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
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Due Date</label>
              <input
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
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
                value={maxMarks}
                onChange={(e) => setMaxMarks(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Instructions</label>
            <textarea
              rows={3}
              required
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Task Checklist (one per line)
            </label>
            <textarea
              rows={3}
              value={tasksText}
              onChange={(e) => setTasksText(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Attach Dataset or Reference File (Optional)
            </label>
            <label className="flex items-center gap-2 p-2.5 border border-dashed border-slate-300 rounded-lg text-xs text-slate-700 cursor-pointer hover:border-indigo-500">
              <FileUp className="w-4 h-4 text-indigo-600" />
              <span>{datasetFile ? datasetFile.name : 'Choose CSV / XLSX / SQL / PDF'}</span>
              <input
                type="file"
                accept=".csv,.xlsx,.xls,.sql,.py,.pdf,.ipynb,.twb,.twbx,.json,.txt"
                className="hidden"
                onChange={(e) => setDatasetFile(e.target.files?.[0] || null)}
              />
            </label>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-100">
            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={assignedToAll}
                onChange={(e) => setAssignedToAll(e.target.checked)}
              />
              Assign to all enrolled students
            </label>
            {!assignedToAll && (
              <div className="max-h-32 overflow-y-auto border border-slate-200 rounded-lg p-2 space-y-1">
                {students.map((s) => (
                  <label key={s.uid} className="flex items-center gap-2 text-xs text-slate-700">
                    <input
                      type="checkbox"
                      checked={selectedStudentUids.includes(s.uid)}
                      onChange={() => toggleStudentTarget(s.uid)}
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
                  value={assignedFacultyUid}
                  onChange={(e) => setAssignedFacultyUid(e.target.value)}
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
                  checked={submissionsEnabled}
                  onChange={(e) => setSubmissionsEnabled(e.target.checked)}
                />
                Submissions Enabled
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                />
                Published
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || (assignmentScope === 'chapter' && moduleLessons.length === 0)}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-lg cursor-pointer"
            >
              {saving ? 'Saving...' : editingId ? 'Update Assignment' : 'Create Assignment'}
            </button>
          </div>
        </form>
      </ResponsiveModal>
    </div>
  );
}

export function AdminSubmissionsView({
  assignments,
  projects,
  assignmentSubmissions,
  projectSubmissions,
  evaluations,
  staffProfiles = [],
  onEvaluate,
}: {
  assignments: Assignment[];
  projects: Project[];
  assignmentSubmissions: AssignmentSubmission[];
  projectSubmissions: ProjectSubmission[];
  evaluations: Evaluation[];
  staffProfiles?: StaffProfileSummary[];
  onEvaluate: (params: {
    targetType: 'assignment' | 'project';
    targetId: string;
    submissionId: string;
    studentUid: string;
    marks: number;
    maxMarks: number;
    feedback: string;
    decision: 'Evaluated' | 'Resubmission Required';
  }) => Promise<void>;
}) {
  const [filterType, setFilterType] = useState<'all' | 'assignment' | 'project'>('all');
  const [selectedKey, setSelectedKey] = useState<string>('');
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const [marks, setMarks] = useState('85');
  const [feedback, setFeedback] = useState('');
  const [saving, setSaving] = useState(false);

  const staffNameByUid = useMemo(() => {
    const map = new Map<string, string>();
    staffProfiles.forEach((s) => map.set(s.uid, s.fullName));
    return map;
  }, [staffProfiles]);

  const combined = [
    ...assignmentSubmissions.map((s) => {
      const asgn = assignments.find((a) => a.id === s.assignmentId);
      const historyCount = Array.isArray(s.submissionHistory) ? s.submissionHistory.length : 0;
      const givenByName =
        asgn?.assignedFacultyName ||
        asgn?.createdByName ||
        (asgn?.assignedFacultyUid ? staffNameByUid.get(asgn.assignedFacultyUid) : undefined) ||
        '';
      return {
        key: `assignment:${s.id}`,
        targetType: 'assignment' as const,
        targetId: s.assignmentId,
        submissionId: s.id,
        title: asgn?.title || 'Assignment',
        givenByName,
        scopeLabel:
          asgn?.assignmentScope === 'chapter' || asgn?.lessonId
            ? `Chapter: ${asgn.lessonTitle || 'Lesson'}`
            : 'Module-wise',
        maxMarks: asgn?.maxMarks || 100,
        studentUid: s.studentUid,
        studentName: s.studentName,
        status: s.status,
        fileName: s.fileName,
        fileUrl: s.fileUrl,
        notes: s.notes,
        extraUrl: '',
        submittedAt: s.submittedAt,
        completedAt: s.completedAt,
        updatedAt: s.updatedAt,
        historyCount,
        rawAssignmentSubmission: s,
      };
    }),
    ...projectSubmissions.map((s) => {
      const proj = projects.find((p) => p.id === s.projectId);
      return {
        key: `project:${s.id}`,
        targetType: 'project' as const,
        targetId: s.projectId,
        submissionId: s.id,
        title: proj?.title || 'Project',
        givenByName: '',
        scopeLabel: 'Capstone Project',
        maxMarks: proj?.maxMarks || 150,
        studentUid: s.studentUid,
        studentName: s.studentName,
        status: s.status,
        fileName: s.fileName,
        fileUrl: s.fileUrl,
        notes: s.notes,
        extraUrl: s.repoOrDashboardUrl,
        submittedAt: s.submittedAt,
        completedAt: undefined,
        updatedAt: s.updatedAt,
        historyCount: 0,
        rawAssignmentSubmission: undefined,
      };
    }),
  ]
    .filter((item) => filterType === 'all' || item.targetType === filterType)
    .sort(
      (a, b) =>
        new Date(String(b.updatedAt || b.submittedAt || 0)).getTime() -
        new Date(String(a.updatedAt || a.submittedAt || 0)).getTime()
    );

  const activeItem = combined.find((c) => c.key === selectedKey) || combined[0];
  const existingEval = activeItem
    ? evaluations.find((e) => e.submissionId === activeItem.submissionId)
    : undefined;

  const handleDecision = async (decision: 'Evaluated' | 'Resubmission Required') => {
    if (!activeItem) return;
    setSaving(true);
    try {
      await onEvaluate({
        targetType: activeItem.targetType,
        targetId: activeItem.targetId,
        submissionId: activeItem.submissionId,
        studentUid: activeItem.studentUid,
        marks: Math.min(activeItem.maxMarks, Math.max(0, Number(marks) || 0)),
        maxMarks: activeItem.maxMarks,
        feedback,
        decision,
      });
    } finally {
      setSaving(false);
    }
  };

  const renderEvaluationDetail = (item: NonNullable<typeof activeItem>) => (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-200">
        <div>
          <span className="text-xs font-mono text-slate-500 capitalize">
            {item.targetType} Submission · {item.scopeLabel}
          </span>
          <h3 className="text-lg font-bold text-slate-900">{item.title}</h3>
          <p className="text-xs text-slate-600 mt-0.5">
            Submitted by <strong>{item.studentName}</strong>
            {item.givenByName ? ` · Given by ${item.givenByName}` : ''}
          </p>
          <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-slate-500 mt-1.5 tabular-nums">
            <span>Submitted: {formatPortalDateTime(item.submittedAt)}</span>
            {item.completedAt && (
              <span className="text-emerald-700 font-semibold">
                Completed: {formatPortalDateTime(item.completedAt)}
              </span>
            )}
          </div>
        </div>
        <StatusTag status={item.status} />
      </div>

      <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-medium text-slate-900 truncate">
            {item.fileName || 'No file attached'}
          </span>
          {item.fileUrl.startsWith('/api/') && (
            <button
              type="button"
              onClick={() => downloadPortalFile(item.fileUrl, item.fileName)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-700 bg-white border border-indigo-200 hover:bg-indigo-50 rounded-md shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download File
            </button>
          )}
        </div>
        {item.extraUrl && (
          <a
            href={item.extraUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-blue-600 hover:underline block"
          >
            External Link: {item.extraUrl}
          </a>
        )}
        {item.notes && (
          <p className="text-xs text-slate-600 pt-2 border-t border-slate-200">
            <strong>Student Notes:</strong> {item.notes}
          </p>
        )}
      </div>

      {item.rawAssignmentSubmission && (
        <SubmissionHistoryTimeline submission={item.rawAssignmentSubmission} />
      )}

      {existingEval && (
        <div className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg p-3">
          Previously graded:{' '}
          <strong>
            {existingEval.marks} / {existingEval.maxMarks}
          </strong>
          {existingEval.evaluatorUid
            ? ` by ${staffNameByUid.get(existingEval.evaluatorUid) || existingEval.evaluatorUid}`
            : ''}
          {existingEval.evaluatedAt
            ? ` on ${formatPortalDateTime(existingEval.evaluatedAt)}`
            : ''}
        </div>
      )}

      <div className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Marks (out of {item.maxMarks})
          </label>
          <input
            type="number"
            min={0}
            max={item.maxMarks}
            value={marks}
            onChange={(e) => setMarks(e.target.value)}
            className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg font-mono tabular-nums"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Mentor Feedback</label>
          <textarea
            rows={3}
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="Provide actionable feedback on analysis accuracy, SQL/Python quality, and insights..."
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={saving}
            onClick={() => handleDecision('Evaluated')}
            className="px-4 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-lg cursor-pointer"
          >
            {saving ? 'Saving...' : 'Approve & Save Marks'}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleDecision('Resubmission Required')}
            className="px-4 py-2.5 text-sm font-medium text-amber-800 bg-amber-50 border border-amber-300 hover:bg-amber-100 disabled:opacity-60 rounded-lg cursor-pointer"
          >
            Request Resubmission
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
        {(['all', 'assignment', 'project'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setFilterType(t)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize cursor-pointer ${
              filterType === t ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            {t === 'all' ? 'All Submissions' : `${t}s`}
          </button>
        ))}
      </div>

      {combined.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="No Student Submissions Yet"
          description="Uploaded assignments and project deliverables from students will appear here for evaluation."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {combined.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setSelectedKey(item.key);
                  const ev = evaluations.find((e) => e.submissionId === item.submissionId);
                  setMarks(ev ? String(ev.marks) : String(Math.round(item.maxMarks * 0.85)));
                  setFeedback(ev?.feedback || '');
                  if (window.innerWidth < 1024) {
                    setMobileDetailOpen(true);
                  }
                }}
                className={`w-full text-left p-4 transition-colors cursor-pointer ${
                  activeItem?.key === item.key ? 'bg-indigo-50/60' : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-xs font-mono text-slate-500 capitalize">
                    {item.targetType} · {item.scopeLabel}
                  </span>
                  <StatusTag status={item.status} />
                </div>
                <div className="text-sm font-semibold text-slate-900">{item.studentName}</div>
                <div className="text-xs text-slate-500 truncate mt-0.5">
                  {item.title} {item.fileName ? `· ${item.fileName}` : ''}
                </div>
                <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-slate-400 mt-1.5 tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {formatPortalDateTime(item.completedAt || item.updatedAt || item.submittedAt)}
                  </span>
                  {item.historyCount > 0 && (
                    <span className="inline-flex items-center gap-1 text-indigo-600 font-semibold">
                      <History className="w-3 h-3" />
                      {item.historyCount} record{item.historyCount === 1 ? '' : 's'}
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>

          {activeItem && (
            <div className="hidden lg:block lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6">
              {renderEvaluationDetail(activeItem)}
            </div>
          )}
        </div>
      )}

      {/* Mobile Grading & Submission History Bottom Sheet */}
      {activeItem && (
        <ResponsiveModal
          open={mobileDetailOpen}
          onClose={() => setMobileDetailOpen(false)}
          title={`${activeItem.studentName} · Review`}
          subtitle={activeItem.title}
        >
          {renderEvaluationDetail(activeItem)}
        </ResponsiveModal>
      )}
    </div>
  );
}
