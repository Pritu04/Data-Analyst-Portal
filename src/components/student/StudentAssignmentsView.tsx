import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileUp,
  Lock,
  MessageSquare,
  Search,
} from 'lucide-react';
import {
  Assignment,
  AssignmentFile,
  AssignmentSubmission,
  Evaluation,
  Lesson,
} from '../../types/portal';
import { downloadPortalFile, uploadPortalFile } from '../../lib/fileUpload';
import {
  EmptyState,
  StatusTag,
  SubmissionHistoryTimeline,
  formatPortalDateTime,
} from '../ui/PortalPrimitives';
import { ExcelSimulator } from '../ExcelSimulator';

interface StudentAssignmentsViewProps {
  assignments: Assignment[];
  assignmentFiles: AssignmentFile[];
  submissions: AssignmentSubmission[];
  evaluations: Evaluation[];
  lessons?: Lesson[];
  onSubmitAssignment: (params: {
    assignmentId: string;
    status: 'In Progress' | 'Submitted';
    fileName: string;
    fileUrl: string;
    fileType: string;
    fileSize: number;
    notes: string;
  }) => Promise<void>;
}

export function StudentAssignmentsView({
  assignments,
  assignmentFiles,
  submissions,
  evaluations,
  lessons = [],
  onSubmitAssignment,
}: StudentAssignmentsViewProps) {
  const [selectedId, setSelectedId] = useState<string>(assignments[0]?.id || '');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [scopeFilter, setScopeFilter] = useState<'all' | 'module' | 'chapter'>('all');
  const [trackFilter, setTrackFilter] = useState<
    'all' | 'core' | 'excel' | 'sql' | 'python' | 'stats' | 'powerbi' | 'tableau'
  >('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [showSimulator, setShowSimulator] = useState(false);

  const lessonTitleMap = useMemo(
    () => new Map(lessons.map((l) => [l.id, l.title])),
    [lessons]
  );

  const resolveScope = (a: Assignment): 'module' | 'chapter' =>
    a.assignmentScope === 'chapter' || Boolean(a.lessonId) ? 'chapter' : 'module';

  const resolveLessonTitle = (a: Assignment): string =>
    a.lessonTitle || (a.lessonId ? lessonTitleMap.get(a.lessonId) || '' : '');

  const getTrackKey = (
    a: Assignment
  ): 'core' | 'excel' | 'sql' | 'python' | 'stats' | 'powerbi' | 'tableau' => {
    if (a.id.startsWith('excel_asgn_') || a.moduleId.startsWith('excel_mod_')) return 'excel';
    if (a.id.startsWith('sql_asgn_') || a.moduleId.startsWith('sql_mod_')) return 'sql';
    if (a.id.startsWith('py_asgn_') || a.moduleId.startsWith('py_mod_')) return 'python';
    if (a.id.startsWith('stats_asgn_') || a.moduleId.startsWith('stats_mod_')) return 'stats';
    if (a.id.startsWith('pbi_asgn_') || a.moduleId.startsWith('pbi_mod_')) return 'powerbi';
    if (a.id.startsWith('tab_asgn_') || a.moduleId.startsWith('tab_mod_')) return 'tableau';
    return 'core';
  };

  const submissionMap = useMemo(
    () => new Map(submissions.map((s) => [s.assignmentId, s])),
    [submissions]
  );

  const evalMap = useMemo(
    () => new Map(evaluations.filter((e) => e.targetType === 'assignment').map((e) => [e.targetId, e])),
    [evaluations]
  );

  const getEffectiveStatus = (a: Assignment): string => {
    const sub = submissionMap.get(a.id);
    if (sub) return sub.status;
    const today = new Date().toISOString().slice(0, 10);
    if (a.dueDate && a.dueDate < today) return 'Overdue';
    return 'Not Started';
  };

  const filteredAssignments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return assignments.filter((a) => {
      if (filterStatus !== 'all' && getEffectiveStatus(a) !== filterStatus) return false;
      if (scopeFilter !== 'all' && resolveScope(a) !== scopeFilter) return false;
      if (trackFilter !== 'all' && getTrackKey(a) !== trackFilter) return false;
      if (
        q &&
        !a.title.toLowerCase().includes(q) &&
        !a.instructions.toLowerCase().includes(q) &&
        !resolveLessonTitle(a).toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [assignments, filterStatus, scopeFilter, trackFilter, searchQuery, submissionMap, lessonTitleMap]);

  const activeAssignment =
    filteredAssignments.find((a) => a.id === selectedId) ||
    filteredAssignments[0] ||
    assignments.find((a) => a.id === selectedId) ||
    assignments[0];

  const activeSub = activeAssignment ? submissionMap.get(activeAssignment.id) : undefined;
  const activeEval = activeAssignment ? evalMap.get(activeAssignment.id) : undefined;
  const activeFiles = activeAssignment
    ? assignmentFiles.filter((f) => f.assignmentId === activeAssignment.id)
    : [];

  const canStudentSubmit = Boolean(
    activeAssignment?.submissionsEnabled &&
      (!activeSub ||
        activeSub.status === 'Not Started' ||
        activeSub.status === 'In Progress' ||
        activeSub.status === 'Resubmission Required')
  );

  const handleUploadAndSubmit = async (targetStatus: 'In Progress' | 'Submitted') => {
    if (!activeAssignment) return;
    setErrorMsg('');
    setSuccessMsg('');

    if (!selectedFile && !activeSub?.fileUrl) {
      setErrorMsg('Please choose an Excel, CSV, SQL, IPYNB, or PDF file to upload.');
      return;
    }

    setSubmitting(true);
    try {
      let fileName = activeSub?.fileName || '';
      let fileUrl = activeSub?.fileUrl || '';
      let fileType = activeSub?.fileType || '';
      let fileSize = activeSub?.fileSize || 0;

      if (selectedFile) {
        const uploaded = await uploadPortalFile(selectedFile);
        fileName = uploaded.fileName;
        fileUrl = uploaded.fileUrl;
        fileType = uploaded.fileType;
        fileSize = uploaded.fileSize;
      }

      await onSubmitAssignment({
        assignmentId: activeAssignment.id,
        status: targetStatus,
        fileName,
        fileUrl,
        fileType,
        fileSize,
        notes: notes || activeSub?.notes || '',
      });

      setSelectedFile(null);
      setSuccessMsg(
        targetStatus === 'Submitted'
          ? 'Assignment submitted successfully for mentor evaluation.'
          : 'Draft saved as In Progress.'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  if (assignments.length === 0) {
    return (
      <EmptyState
        icon={FileSpreadsheet}
        title="No Assignments Published Yet"
        description="Practical assignments for Excel, SQL, Python, Statistics, and Power BI will appear here once assigned."
      />
    );
  }

  return (
    <div className="space-y-5">
      {/* Track & Search Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: `All Tracks (${assignments.length})` },
            { id: 'core', label: 'Core Program' },
            { id: 'excel', label: 'Excel' },
            { id: 'sql', label: 'SQL' },
            { id: 'python', label: 'Python' },
            { id: 'stats', label: 'Statistics' },
            { id: 'powerbi', label: 'Power BI' },
            { id: 'tableau', label: 'Tableau' },
          ].map((track) => (
            <button
              key={track.id}
              type="button"
              onClick={() =>
                setTrackFilter(
                  track.id as
                    | 'all'
                    | 'core'
                    | 'excel'
                    | 'sql'
                    | 'python'
                    | 'stats'
                    | 'powerbi'
                    | 'tableau'
                )
              }
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                trackFilter === track.id
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:text-slate-900'
              }`}
            >
              {track.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search assignments..."
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>

      {/* Status & Scope Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
          {['all', 'Not Started', 'In Progress', 'Submitted', 'Evaluated', 'Resubmission Required'].map(
            (st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFilterStatus(st)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  filterStatus === st
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st === 'all' ? 'All Statuses' : st}
              </button>
            )
          )}
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
          {[
            { id: 'all', label: 'All Scopes' },
            { id: 'module', label: 'Module-wise' },
            { id: 'chapter', label: 'Chapter-wise' },
          ].map((sc) => (
            <button
              key={sc.id}
              type="button"
              onClick={() => setScopeFilter(sc.id as 'all' | 'module' | 'chapter')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                scopeFilter === sc.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {sc.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Assignment List */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-[780px] overflow-y-auto">
          {filteredAssignments.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No assignments match this filter.
            </div>
          ) : (
            filteredAssignments.map((a) => {
              const effStatus = getEffectiveStatus(a);
              const sub = submissionMap.get(a.id);
              const isSelected = activeAssignment?.id === a.id;
              const isChapter = resolveScope(a) === 'chapter';
              const chapterTitle = resolveLessonTitle(a);
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(a.id);
                    setErrorMsg('');
                    setSuccessMsg('');
                    setSelectedFile(null);
                    setNotes(sub?.notes || '');
                  }}
                  className={`w-full text-left p-5 transition-colors ${
                    isSelected ? 'bg-blue-50/60' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-mono text-slate-500 truncate">
                      Module {a.weekNumber} · {isChapter ? 'Chapter-wise' : 'Module-wise'} · {a.maxMarks} marks
                    </span>
                    <StatusTag status={effStatus} />
                  </div>
                  <div className="text-sm font-semibold text-slate-900 mb-1">{a.title}</div>
                  {isChapter && chapterTitle && (
                    <div className="text-xs text-blue-700 font-medium mb-1 truncate">
                      Chapter: {chapterTitle}
                    </div>
                  )}
                  <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      Due {a.dueDate}
                    </span>
                    {Boolean(sub?.completedAt || sub?.submittedAt) && (
                      <span className="text-emerald-700">
                        Submitted {formatPortalDateTime(sub?.completedAt || sub?.submittedAt)}
                      </span>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Assignment Detail & Submission Workbench */}
        {activeAssignment && (
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-3 pb-5 border-b border-slate-200">
              <div>
                <div className="text-xs font-mono text-slate-500 mb-1">
                  Module {activeAssignment.weekNumber} ·{' '}
                  {resolveScope(activeAssignment) === 'chapter'
                    ? `Chapter-wise${resolveLessonTitle(activeAssignment) ? `: ${resolveLessonTitle(activeAssignment)}` : ''}`
                    : 'Module-wise'}{' '}
                  · Max Marks: {activeAssignment.maxMarks} · Due {activeAssignment.dueDate}
                </div>
                <h2 className="text-xl font-bold text-slate-900">{activeAssignment.title}</h2>
              </div>
              <StatusTag status={getEffectiveStatus(activeAssignment)} />
            </div>

            <div>
              <h3 className="text-sm font-semibold text-slate-900 mb-2">Instructions</h3>
              <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                {activeAssignment.instructions}
              </p>
            </div>

            {activeAssignment.tasks.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-slate-900 mb-2.5">Required Tasks</h3>
                <ul className="space-y-2">
                  {activeAssignment.tasks.map((task, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                      <span className="font-mono text-xs text-blue-600 mt-1">
                        {String(idx + 1).padStart(2, '0')}.
                      </span>
                      <span>{task}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Downloadable Datasets */}
            <div>
              <h3 className="text-sm font-semibold text-slate-900 mb-2.5">
                Datasets & Reference Files
              </h3>
              {activeFiles.length === 0 ? (
                <p className="text-xs text-slate-500">No dataset attachments.</p>
              ) : (
                <div className="space-y-2">
                  {activeFiles.map((f) => (
                    <div
                      key={f.id}
                      className="flex items-center justify-between gap-3 p-3 border border-slate-200 rounded-lg bg-slate-50/70"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 truncate">{f.title}</div>
                        <div className="text-xs text-slate-500 font-mono">
                          {f.fileName} ({f.fileType})
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => downloadPortalFile(f.fileUrl, f.fileName)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-white border border-blue-200 hover:bg-blue-50 rounded-md shrink-0"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download Dataset
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Interactive Excel Simulator Scratchpad */}
            <div className="pt-2 border-t border-slate-100">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Formula Practice Scratchpad
                  </h3>
                  <p className="text-xs text-slate-500">
                    Test VLOOKUP, SUM, AVERAGE, or SUMIFS calculations before submitting your file.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSimulator((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  {showSimulator ? 'Hide Excel Simulator' : 'Open Excel Simulator'}
                </button>
              </div>
              {showSimulator && (
                <ExcelSimulator
                  id={`assignment-excel-sim-${activeAssignment.id}`}
                  title="Assignment Excel Simulator"
                  subtitle="Enter sample values or test formulas like =VLOOKUP(...), =SUM(...), and =AVERAGE(...)."
                />
              )}
            </div>

            {/* Evaluation Feedback (if any) */}
            {activeEval && (
              <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-emerald-900 flex items-center gap-1.5">
                    <MessageSquare className="w-4 h-4" />
                    Mentor Evaluation
                  </span>
                  <span className="text-sm font-bold font-mono tabular-nums text-emerald-900">
                    {activeEval.marks} / {activeEval.maxMarks}
                  </span>
                </div>
                <p className="text-sm text-emerald-900">{activeEval.feedback}</p>
              </div>
            )}

            {/* Submission Form */}
            <div className="pt-5 border-t border-slate-200 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">Your Submission</h3>
                {Boolean(activeSub?.completedAt || activeSub?.submittedAt) && (
                  <span className="text-xs text-slate-500 tabular-nums">
                    Completed: {formatPortalDateTime(activeSub?.completedAt || activeSub?.submittedAt)}
                  </span>
                )}
              </div>

              {activeSub && activeSub.fileName && (
                <div className="flex items-center justify-between gap-3 p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="min-w-0">
                    <div className="text-xs text-slate-500">Uploaded File</div>
                    <div className="text-sm font-medium text-slate-900 truncate">
                      {activeSub.fileName}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadPortalFile(activeSub.fileUrl, activeSub.fileName)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-md"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download
                  </button>
                </div>
              )}

              {activeSub && <SubmissionHistoryTimeline submission={activeSub} />}

              {!activeAssignment.submissionsEnabled ? (
                <div className="p-3.5 rounded-lg bg-slate-100 text-xs text-slate-600 flex items-center gap-2">
                  <Lock className="w-4 h-4" />
                  Submissions are currently closed by the administrator.
                </div>
              ) : canStudentSubmit ? (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Upload Deliverable (.xlsx, .xls, .csv, .sql, .py, .ipynb, .pdf, .pbix, .twb, .twbx — Max 15MB)
                    </label>
                    <label className="flex items-center justify-center gap-2 p-5 border border-dashed border-slate-300 hover:border-blue-500 rounded-lg bg-slate-50 cursor-pointer transition-colors">
                      <FileUp className="w-5 h-5 text-blue-600" />
                      <span className="text-sm text-slate-700">
                        {selectedFile ? selectedFile.name : 'Select file from your device'}
                      </span>
                      <input
                        type="file"
                        accept=".xlsx,.xls,.csv,.sql,.py,.ipynb,.pdf,.pbix,.twb,.twbx,.json,.txt"
                        className="hidden"
                        onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                      />
                    </label>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Submission Notes / Summary of Insights
                    </label>
                    <textarea
                      rows={3}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Summarize your approach, SQL queries, or key findings..."
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>

                  {errorMsg && (
                    <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
                      {errorMsg}
                    </div>
                  )}
                  {successMsg && (
                    <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      {successMsg}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleUploadAndSubmit('Submitted')}
                      className="px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors"
                    >
                      {submitting
                        ? 'Uploading...'
                        : activeSub?.status === 'Resubmission Required'
                        ? 'Resubmit Assignment'
                        : 'Submit Assignment'}
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleUploadAndSubmit('In Progress')}
                      className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-60 rounded-lg transition-colors"
                    >
                      Save Draft
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  Your submission is currently locked while status is <strong>{activeSub?.status}</strong>.
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
