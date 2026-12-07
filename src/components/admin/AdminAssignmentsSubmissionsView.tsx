import React, { useState } from 'react';
import {
  CheckSquare,
  Download,
  Edit3,
  FileSpreadsheet,
  FileUp,
  Lock,
  Plus,
  Trash2,
  Unlock,
} from 'lucide-react';
import {
  Assignment,
  AssignmentFile,
  AssignmentSubmission,
  Evaluation,
  Project,
  ProjectSubmission,
  SyllabusModule,
  UserProfile,
} from '../../types/portal';
import { downloadPortalFile, uploadPortalFile } from '../../lib/fileUpload';
import { EmptyState, StatusTag } from '../ui/PortalPrimitives';

export function AdminAssignmentsView({
  assignments,
  assignmentFiles,
  modules,
  students,
  onSaveAssignment,
  onDeleteAssignment,
  onAttachFile,
}: {
  assignments: Assignment[];
  assignmentFiles: AssignmentFile[];
  modules: SyllabusModule[];
  students: UserProfile[];
  onSaveAssignment: (
    asgn: Omit<Assignment, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<string>;
  onDeleteAssignment: (id: string) => Promise<void>;
  onAttachFile: (file: Omit<AssignmentFile, 'id' | 'createdAt'>) => Promise<void>;
}) {
  const [trackFilter, setTrackFilter] = useState<'all' | 'excel' | 'sql' | 'stats' | 'powerbi' | 'tableau' | 'python' | 'core'>('all');
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [title, setTitle] = useState('');
  const [instructions, setInstructions] = useState('');
  const [moduleId, setModuleId] = useState(modules[0]?.id || '');
  const [dueDate, setDueDate] = useState('2027-02-28');
  const [maxMarks, setMaxMarks] = useState('100');
  const [tasksText, setTasksText] = useState('');
  const [submissionsEnabled, setSubmissionsEnabled] = useState(true);
  const [assignedToAll, setAssignedToAll] = useState(true);
  const [selectedStudentUids, setSelectedStudentUids] = useState<string[]>([]);
  const [isPublished, setIsPublished] = useState(true);
  const [datasetFile, setDatasetFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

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
    if (trackFilter === 'excel') return isExcelAsgn(a);
    if (trackFilter === 'sql') return isSqlAsgn(a);
    if (trackFilter === 'stats') return isStatsAsgn(a);
    if (trackFilter === 'powerbi') return isPbiAsgn(a);
    if (trackFilter === 'tableau') return isTabAsgn(a);
    if (trackFilter === 'python') return isPyAsgn(a);
    if (trackFilter === 'core')
      return !isExcelAsgn(a) && !isSqlAsgn(a) && !isStatsAsgn(a) && !isPbiAsgn(a) && !isTabAsgn(a) && !isPyAsgn(a);
    return true;
  });

  const loadEdit = (a: Assignment) => {
    setEditingId(a.id);
    setTitle(a.title);
    setInstructions(a.instructions);
    setModuleId(a.moduleId);
    setDueDate(a.dueDate);
    setMaxMarks(String(a.maxMarks));
    setTasksText(a.tasks.join('\n'));
    setSubmissionsEnabled(a.submissionsEnabled);
    setAssignedToAll(a.assignedToAll);
    setSelectedStudentUids(a.assignedStudentUids);
    setIsPublished(a.isPublished);
  };

  const resetForm = () => {
    setEditingId(undefined);
    setTitle('');
    setInstructions('');
    setModuleId(modules[0]?.id || '');
    setDueDate('2027-02-28');
    setMaxMarks('100');
    setTasksText('');
    setSubmissionsEnabled(true);
    setAssignedToAll(true);
    setSelectedStudentUids([]);
    setIsPublished(true);
    setDatasetFile(null);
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
      const savedId = await onSaveAssignment(
        {
          title,
          instructions,
          moduleId: targetMod.id,
          weekNumber: targetMod.weekNumber,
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
      resetForm();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="inline-flex flex-wrap p-1 bg-slate-100 border border-slate-200 rounded-lg">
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
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              trackFilter === tab.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-7 space-y-3">
        {visibleAssignments.length === 0 ? (
          <EmptyState
            icon={FileSpreadsheet}
            title="No Assignments Created"
            description="Create practical assignments for your interns using the panel on the right."
          />
        ) : (
          visibleAssignments.map((a) => {
            const files = assignmentFiles.filter((f) => f.assignmentId === a.id);
            return (
              <div key={a.id} className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-mono text-slate-500 mb-1">
                      {isExcelAsgn(a)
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
                                  : 'Core'}{' '}
                      Module {a.weekNumber} · Due {a.dueDate} · {a.maxMarks} marks ·{' '}
                      {a.assignedToAll
                        ? 'All Students'
                        : `${a.assignedStudentUids.length} Selected`}
                    </div>
                    <h3 className="text-base font-bold text-slate-900">{a.title}</h3>
                    <p className="text-xs text-slate-600 mt-1 line-clamp-2">{a.instructions}</p>
                    {files.length > 0 && (
                      <div className="text-xs text-blue-700 mt-2">
                        Datasets: {files.map((f) => f.fileName).join(', ')}
                      </div>
                    )}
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
                      className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-md"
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
                      onClick={() => loadEdit(a)}
                      className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-md"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteAssignment(a.id)}
                      className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md"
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

      <form
        onSubmit={handleSubmit}
        className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Plus className="w-4 h-4 text-indigo-600" />
            {editingId ? 'Edit Assignment' : 'Create Assignment'}
          </h3>
          {editingId && (
            <button type="button" onClick={resetForm} className="text-xs text-slate-500">
              Cancel
            </button>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Assignment Title</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Related Module</label>
          <select
            required
            value={moduleId || modules[0]?.id || ''}
            onChange={(e) => setModuleId(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          >
            {modules.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Due Date</label>
            <input
              type="date"
              required
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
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
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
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

        <button
          type="submit"
          disabled={saving}
          className="w-full py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-lg transition-colors"
        >
          {saving ? 'Saving...' : editingId ? 'Update Assignment' : 'Create Assignment'}
        </button>
      </form>
      </div>
    </div>
  );
}

export function AdminSubmissionsView({
  assignments,
  projects,
  assignmentSubmissions,
  projectSubmissions,
  evaluations,
  onEvaluate,
}: {
  assignments: Assignment[];
  projects: Project[];
  assignmentSubmissions: AssignmentSubmission[];
  projectSubmissions: ProjectSubmission[];
  evaluations: Evaluation[];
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
  const [marks, setMarks] = useState('85');
  const [feedback, setFeedback] = useState('');
  const [saving, setSaving] = useState(false);

  const combined = [
    ...assignmentSubmissions.map((s) => {
      const asgn = assignments.find((a) => a.id === s.assignmentId);
      return {
        key: `assignment:${s.id}`,
        targetType: 'assignment' as const,
        targetId: s.assignmentId,
        submissionId: s.id,
        title: asgn?.title || 'Assignment',
        maxMarks: asgn?.maxMarks || 100,
        studentUid: s.studentUid,
        studentName: s.studentName,
        status: s.status,
        fileName: s.fileName,
        fileUrl: s.fileUrl,
        notes: s.notes,
        extraUrl: '',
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
        maxMarks: proj?.maxMarks || 150,
        studentUid: s.studentUid,
        studentName: s.studentName,
        status: s.status,
        fileName: s.fileName,
        fileUrl: s.fileUrl,
        notes: s.notes,
        extraUrl: s.repoOrDashboardUrl,
      };
    }),
  ].filter((item) => filterType === 'all' || item.targetType === filterType);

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

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
        {(['all', 'assignment', 'project'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setFilterType(t)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize ${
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
                }}
                className={`w-full text-left p-4 transition-colors ${
                  activeItem?.key === item.key ? 'bg-indigo-50/60' : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-xs font-mono text-slate-500 capitalize">
                    {item.targetType}
                  </span>
                  <StatusTag status={item.status} />
                </div>
                <div className="text-sm font-semibold text-slate-900">{item.studentName}</div>
                <div className="text-xs text-slate-500 truncate">
                  {item.title} · {item.fileName}
                </div>
              </button>
            ))}
          </div>

          {activeItem && (
            <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-200">
                <div>
                  <span className="text-xs font-mono text-slate-500 capitalize">
                    {activeItem.targetType} Submission
                  </span>
                  <h3 className="text-lg font-bold text-slate-900">{activeItem.title}</h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Submitted by <strong>{activeItem.studentName}</strong>
                  </p>
                </div>
                <StatusTag status={activeItem.status} />
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-medium text-slate-900 truncate">
                    {activeItem.fileName}
                  </span>
                  {activeItem.fileUrl.startsWith('/api/') && (
                    <button
                      type="button"
                      onClick={() => downloadPortalFile(activeItem.fileUrl, activeItem.fileName)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-700 bg-white border border-indigo-200 hover:bg-indigo-50 rounded-md shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download File
                    </button>
                  )}
                </div>
                {activeItem.extraUrl && (
                  <a
                    href={activeItem.extraUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-blue-600 hover:underline block"
                  >
                    External Link: {activeItem.extraUrl}
                  </a>
                )}
                {activeItem.notes && (
                  <p className="text-xs text-slate-600 pt-2 border-t border-slate-200">
                    <strong>Student Notes:</strong> {activeItem.notes}
                  </p>
                )}
              </div>

              {existingEval && (
                <div className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg p-3">
                  Previously graded: <strong>{existingEval.marks} / {existingEval.maxMarks}</strong>
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Marks (out of {activeItem.maxMarks})
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={activeItem.maxMarks}
                    value={marks}
                    onChange={(e) => setMarks(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Mentor Feedback
                  </label>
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
                    className="px-4 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-lg"
                  >
                    {saving ? 'Saving...' : 'Approve & Save Marks'}
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleDecision('Resubmission Required')}
                    className="px-4 py-2.5 text-sm font-medium text-amber-800 bg-amber-50 border border-amber-300 hover:bg-amber-100 disabled:opacity-60 rounded-lg"
                  >
                    Request Resubmission
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
