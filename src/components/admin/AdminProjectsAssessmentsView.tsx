import React, { useState } from 'react';
import {
  ClipboardCheck,
  Edit3,
  FileUp,
  FolderKanban,
  Plus,
  Trash2,
} from 'lucide-react';
import { Project, Quiz, QuizQuestion, SyllabusModule } from '../../types/portal';
import { uploadPortalFile } from '../../lib/fileUpload';
import { EmptyState } from '../ui/PortalPrimitives';

export function AdminProjectsView({
  projects,
  onSaveProject,
  onDeleteProject,
}: {
  projects: Project[];
  onSaveProject: (
    proj: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<void>;
  onDeleteProject: (id: string) => Promise<void>;
}) {
  const [trackFilter, setTrackFilter] = useState<'all' | 'excel' | 'sql' | 'stats' | 'powerbi' | 'tableau' | 'python' | 'core'>('all');
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [toolsText, setToolsText] = useState('SQL, Python, Power BI');
  const [deliverablesText, setDeliverablesText] = useState('');
  const [dueDate, setDueDate] = useState('2027-03-10');
  const [maxMarks, setMaxMarks] = useState('150');
  const [datasetFile, setDatasetFile] = useState<File | null>(null);
  const [isPublished, setIsPublished] = useState(true);
  const [saving, setSaving] = useState(false);

  const visibleProjects = projects.filter((p) => {
    const isExcel = p.id.startsWith('proj_excel_');
    const isSql = p.id.startsWith('proj_sql_');
    const isStats = p.id.startsWith('proj_stats_');
    const isPbi = p.id.startsWith('proj_pbi_');
    const isTab = p.id.startsWith('proj_tab_');
    const isPy = p.id.startsWith('proj_py_');
    if (trackFilter === 'excel') return isExcel;
    if (trackFilter === 'sql') return isSql;
    if (trackFilter === 'stats') return isStats;
    if (trackFilter === 'powerbi') return isPbi;
    if (trackFilter === 'tableau') return isTab;
    if (trackFilter === 'python') return isPy;
    if (trackFilter === 'core') return !isExcel && !isSql && !isStats && !isPbi && !isTab && !isPy;
    return true;
  });

  const loadEdit = (p: Project) => {
    setEditingId(p.id);
    setTitle(p.title);
    setDescription(p.description);
    setToolsText(p.tools.join(', '));
    setDeliverablesText(p.deliverables.join('\n'));
    setDueDate(p.dueDate);
    setMaxMarks(String(p.maxMarks));
    setIsPublished(p.isPublished);
  };

  const resetForm = () => {
    setEditingId(undefined);
    setTitle('');
    setDescription('');
    setToolsText('SQL, Python, Power BI');
    setDeliverablesText('');
    setDueDate('2027-03-10');
    setMaxMarks('150');
    setDatasetFile(null);
    setIsPublished(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const existing = projects.find((p) => p.id === editingId);
      let datasetUrl = existing?.datasetUrl || '';
      let datasetName = existing?.datasetName || '';

      if (datasetFile) {
        const uploaded = await uploadPortalFile(datasetFile);
        datasetUrl = uploaded.fileUrl;
        datasetName = uploaded.fileName;
      }

      await onSaveProject(
        {
          title,
          description,
          tools: toolsText
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean),
          deliverables: deliverablesText
            .split('\n')
            .map((d) => d.trim())
            .filter(Boolean),
          datasetUrl,
          datasetName,
          dueDate,
          maxMarks: Number(maxMarks) || 150,
          isPublished,
        },
        editingId
      );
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
            { id: 'all', label: `All (${projects.length})` },
            {
              id: 'excel',
              label: `Excel (${projects.filter((p) => p.id.startsWith('proj_excel_')).length})`,
            },
            {
              id: 'sql',
              label: `SQL (${projects.filter((p) => p.id.startsWith('proj_sql_')).length})`,
            },
            {
              id: 'stats',
              label: `Statistics (${projects.filter((p) => p.id.startsWith('proj_stats_')).length})`,
            },
            {
              id: 'powerbi',
              label: `Power BI (${projects.filter((p) => p.id.startsWith('proj_pbi_')).length})`,
            },
            {
              id: 'tableau',
              label: `Tableau (${projects.filter((p) => p.id.startsWith('proj_tab_')).length})`,
            },
            {
              id: 'python',
              label: `Python (${projects.filter((p) => p.id.startsWith('proj_py_')).length})`,
            },
            {
              id: 'core',
              label: `Core (${projects.filter((p) => !p.id.startsWith('proj_excel_') && !p.id.startsWith('proj_sql_') && !p.id.startsWith('proj_stats_') && !p.id.startsWith('proj_pbi_') && !p.id.startsWith('proj_tab_') && !p.id.startsWith('proj_py_')).length})`,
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
        {visibleProjects.length === 0 ? (
          <EmptyState
            icon={FolderKanban}
            title="No Industry Projects"
            description="Create industry capstone projects on the right."
          />
        ) : (
          visibleProjects.map((p) => (
            <div key={p.id} className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-mono text-indigo-700 mb-1">
                    {p.tools.join(' · ')} · {p.maxMarks} marks · Due {p.dueDate}
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{p.title}</h3>
                  <p className="text-xs text-slate-600 mt-1 line-clamp-2">{p.description}</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => loadEdit(p)}
                    className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-md"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteProject(p.id)}
                    className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md"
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
        className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Plus className="w-4 h-4 text-indigo-600" />
            {editingId ? 'Edit Project' : 'Create Industry Project'}
          </h3>
          {editingId && (
            <button type="button" onClick={resetForm} className="text-xs text-slate-500">
              Cancel
            </button>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Project Title</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
          <textarea
            rows={3}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Tools (comma separated)
          </label>
          <input
            type="text"
            required
            value={toolsText}
            onChange={(e) => setToolsText(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Deliverables (one per line)
          </label>
          <textarea
            rows={3}
            value={deliverablesText}
            onChange={(e) => setDeliverablesText(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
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

        <label className="flex items-center gap-2 p-2.5 border border-dashed border-slate-300 rounded-lg text-xs text-slate-700 cursor-pointer">
          <FileUp className="w-4 h-4 text-indigo-600" />
          <span>{datasetFile ? datasetFile.name : 'Upload Project Dataset (Optional)'}</span>
          <input
            type="file"
            accept=".csv,.xlsx,.xls,.sql,.py,.pdf,.twb,.twbx,.json,.txt"
            className="hidden"
            onChange={(e) => setDatasetFile(e.target.files?.[0] || null)}
          />
        </label>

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
          {saving ? 'Saving...' : editingId ? 'Update Project' : 'Create Project'}
        </button>
      </form>
      </div>
    </div>
  );
}

export function AdminAssessmentsView({
  modules = [],
  quizzes,
  questions,
  onSaveQuiz,
  onDeleteQuiz,
  onSaveQuestion,
  onDeleteQuestion,
}: {
  modules?: SyllabusModule[];
  quizzes: Quiz[];
  questions: QuizQuestion[];
  onSaveQuiz: (
    quiz: Omit<Quiz, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<void>;
  onDeleteQuiz: (id: string) => Promise<void>;
  onSaveQuestion: (
    qq: Omit<QuizQuestion, 'id' | 'createdAt'>,
    existingId?: string
  ) => Promise<void>;
  onDeleteQuestion: (id: string) => Promise<void>;
}) {
  const [trackFilter, setTrackFilter] = useState<'all' | 'excel' | 'sql' | 'stats' | 'powerbi' | 'tableau' | 'python' | 'core'>('all');
  const [selectedQuizId, setSelectedQuizId] = useState<string>(quizzes[0]?.id || '');

  // Quiz form state
  const [quizTitle, setQuizTitle] = useState('');
  const [quizDesc, setQuizDesc] = useState('');
  const [weekNumber, setWeekNumber] = useState('1');
  const [quizModuleId, setQuizModuleId] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('15');
  const [passingPct, setPassingPct] = useState('70');
  const [savingQuiz, setSavingQuiz] = useState(false);

  // Question bank form state
  const [qType, setQType] = useState<'mcq' | 'true_false'>('mcq');
  const [prompt, setPrompt] = useState('');
  const [optionsText, setOptionsText] = useState('Option A\nOption B\nOption C\nOption D');
  const [correctIndex, setCorrectIndex] = useState('0');
  const [explanation, setExplanation] = useState('');
  const [points, setPoints] = useState('10');
  const [savingQuestion, setSavingQuestion] = useState(false);

  const isExcelQuiz = (qz: Quiz) =>
    qz.id.startsWith('excel_quiz_') || qz.moduleId.startsWith('excel_mod_');
  const isSqlQuiz = (qz: Quiz) =>
    qz.id.startsWith('sql_quiz_') || qz.moduleId.startsWith('sql_mod_');
  const isStatsQuiz = (qz: Quiz) =>
    qz.id.startsWith('stats_quiz_') || qz.moduleId.startsWith('stats_mod_');
  const isPbiQuiz = (qz: Quiz) =>
    qz.id.startsWith('pbi_quiz_') || qz.moduleId.startsWith('pbi_mod_');
  const isTabQuiz = (qz: Quiz) =>
    qz.id.startsWith('tab_quiz_') || qz.moduleId.startsWith('tab_mod_');
  const isPyQuiz = (qz: Quiz) =>
    qz.id.startsWith('py_quiz_') || qz.moduleId.startsWith('py_mod_');

  const visibleQuizzes = quizzes.filter((qz) => {
    if (trackFilter === 'excel') return isExcelQuiz(qz);
    if (trackFilter === 'sql') return isSqlQuiz(qz);
    if (trackFilter === 'stats') return isStatsQuiz(qz);
    if (trackFilter === 'powerbi') return isPbiQuiz(qz);
    if (trackFilter === 'tableau') return isTabQuiz(qz);
    if (trackFilter === 'python') return isPyQuiz(qz);
    if (trackFilter === 'core')
      return !isExcelQuiz(qz) && !isSqlQuiz(qz) && !isStatsQuiz(qz) && !isPbiQuiz(qz) && !isTabQuiz(qz) && !isPyQuiz(qz);
    return true;
  });

  const activeQuiz = visibleQuizzes.find((q) => q.id === selectedQuizId) || visibleQuizzes[0];
  const quizQuestions = activeQuiz
    ? questions.filter((qq) => qq.quizId === activeQuiz.id)
    : [];

  const handleCreateQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingQuiz(true);
    try {
      await onSaveQuiz({
        title: quizTitle,
        description: quizDesc,
        weekNumber: Number(weekNumber) || 1,
        moduleId: quizModuleId.trim(),
        durationMinutes: Number(durationMinutes) || 15,
        passingPercentage: Number(passingPct) || 70,
        isPublished: true,
      });
      setQuizTitle('');
      setQuizDesc('');
      setQuizModuleId('');
    } finally {
      setSavingQuiz(false);
    }
  };

  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeQuiz) return;
    setSavingQuestion(true);
    try {
      const opts =
        qType === 'true_false'
          ? ['True', 'False']
          : optionsText
              .split('\n')
              .map((o) => o.trim())
              .filter(Boolean)
              .slice(0, 6);

      await onSaveQuestion({
        quizId: activeQuiz.id,
        questionType: qType,
        prompt,
        options: opts,
        correctIndex: Math.min(opts.length - 1, Math.max(0, Number(correctIndex) || 0)),
        explanation,
        points: Number(points) || 10,
        orderIndex: quizQuestions.length + 1,
        isPublished: true,
      });
      setPrompt('');
      setExplanation('');
    } finally {
      setSavingQuestion(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="inline-flex flex-wrap p-1 bg-slate-100 border border-slate-200 rounded-lg">
        {(
          [
            { id: 'all', label: `All (${quizzes.length})` },
            {
              id: 'excel',
              label: `Excel (${quizzes.filter(isExcelQuiz).length})`,
            },
            {
              id: 'sql',
              label: `SQL (${quizzes.filter(isSqlQuiz).length})`,
            },
            {
              id: 'stats',
              label: `Statistics (${quizzes.filter(isStatsQuiz).length})`,
            },
            {
              id: 'powerbi',
              label: `Power BI (${quizzes.filter(isPbiQuiz).length})`,
            },
            {
              id: 'tableau',
              label: `Tableau (${quizzes.filter(isTabQuiz).length})`,
            },
            {
              id: 'python',
              label: `Python (${quizzes.filter(isPyQuiz).length})`,
            },
            {
              id: 'core',
              label: `Core (${quizzes.filter((q) => !isExcelQuiz(q) && !isSqlQuiz(q) && !isStatsQuiz(q) && !isPbiQuiz(q) && !isTabQuiz(q) && !isPyQuiz(q)).length})`,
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
      <div className="lg:col-span-5 space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">Assessments & Quizzes</h3>
          {visibleQuizzes.length === 0 ? (
            <p className="text-xs text-slate-500">No quizzes created yet.</p>
          ) : (
            visibleQuizzes.map((qz) => (
              <div
                key={qz.id}
                className={`p-3.5 rounded-lg border flex items-center justify-between gap-3 ${
                  activeQuiz?.id === qz.id
                    ? 'border-indigo-500 bg-indigo-50/50'
                    : 'border-slate-200'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedQuizId(qz.id)}
                  className="text-left flex-1 min-w-0"
                >
                  <div className="text-xs font-mono text-slate-500">
                    {isExcelQuiz(qz)
                      ? 'Excel'
                      : isSqlQuiz(qz)
                        ? 'SQL'
                        : isStatsQuiz(qz)
                          ? 'Statistics'
                          : isPbiQuiz(qz)
                            ? 'Power BI'
                            : isTabQuiz(qz)
                              ? 'Tableau'
                              : isPyQuiz(qz)
                                ? 'Python'
                                : 'Core'}{' '}
                    Module{' '}
                    {qz.weekNumber} · {qz.durationMinutes} mins · Pass {qz.passingPercentage}%
                  </div>
                  <div className="text-sm font-semibold text-slate-900 truncate">{qz.title}</div>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteQuiz(qz.id)}
                  className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>

        <form
          onSubmit={handleCreateQuiz}
          className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
        >
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Plus className="w-4 h-4 text-indigo-600" />
            Create Timed Assessment
          </h3>
          <input
            type="text"
            required
            value={quizTitle}
            onChange={(e) => setQuizTitle(e.target.value)}
            placeholder="Quiz Title"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
          <textarea
            rows={2}
            required
            value={quizDesc}
            onChange={(e) => setQuizDesc(e.target.value)}
            placeholder="Assessment scope..."
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
          {modules.length > 0 && (
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">
                Link to Module (Optional)
              </label>
              <select
                value={quizModuleId}
                onChange={(e) => {
                  const nextModId = e.target.value;
                  setQuizModuleId(nextModId);
                  const found = modules.find((m) => m.id === nextModId);
                  if (found) setWeekNumber(String(found.weekNumber));
                }}
                className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg"
              >
                <option value="">General / Unlinked</option>
                {modules.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.id.startsWith('excel_mod_')
                      ? '[Excel] '
                      : m.id.startsWith('sql_mod_')
                        ? '[SQL] '
                        : m.id.startsWith('stats_mod_')
                          ? '[Statistics] '
                          : m.id.startsWith('pbi_mod_')
                            ? '[Power BI] '
                            : m.id.startsWith('tab_mod_')
                              ? '[Tableau] '
                              : m.id.startsWith('py_mod_')
                                ? '[Python] '
                                : '[Core] '}
                    {m.title}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Module #</label>
              <input
                type="number"
                min={1}
                max={52}
                value={weekNumber}
                onChange={(e) => setWeekNumber(e.target.value)}
                className="w-full px-2.5 py-1.5 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Mins</label>
              <input
                type="number"
                min={1}
                max={180}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                className="w-full px-2.5 py-1.5 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Pass %</label>
              <input
                type="number"
                min={1}
                max={100}
                value={passingPct}
                onChange={(e) => setPassingPct(e.target.value)}
                className="w-full px-2.5 py-1.5 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={savingQuiz}
            className="w-full py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
          >
            {savingQuiz ? 'Creating...' : 'Create Quiz'}
          </button>
        </form>
      </div>

      <div className="lg:col-span-7 space-y-6">
        {!activeQuiz ? (
          <EmptyState
            icon={ClipboardCheck}
            title="Select or Create a Quiz"
            description="Choose an assessment on the left to manage its question bank."
          />
        ) : (
          <>
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h3 className="text-base font-bold text-slate-900">
                Question Bank: {activeQuiz.title} ({quizQuestions.length})
              </h3>
              {quizQuestions.length === 0 ? (
                <p className="text-xs text-slate-500">No questions added to this quiz yet.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {quizQuestions.map((qq, idx) => (
                    <div key={qq.id} className="py-3 flex items-start justify-between gap-3">
                      <div>
                        <div className="text-xs font-mono text-slate-500">
                          Q{idx + 1} · {qq.questionType === 'true_false' ? 'True/False' : 'MCQ'} ·{' '}
                          {qq.points} pts
                        </div>
                        <div className="text-sm font-medium text-slate-900 mt-0.5">{qq.prompt}</div>
                        <div className="text-xs text-emerald-700 mt-1">
                          Correct: {qq.options[qq.correctIndex]}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteQuestion(qq.id)}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <form
              onSubmit={handleAddQuestion}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
            >
              <h4 className="text-sm font-bold text-slate-900">Add Question to Bank</h4>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Question Type
                  </label>
                  <select
                    value={qType}
                    onChange={(e) => setQType(e.target.value as 'mcq' | 'true_false')}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    <option value="mcq">Multiple Choice</option>
                    <option value="true_false">True / False</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Points</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={points}
                    onChange={(e) => setPoints(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Question Prompt
                </label>
                <textarea
                  rows={2}
                  required
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              {qType === 'mcq' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Options (one per line, up to 6)
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={optionsText}
                    onChange={(e) => setOptionsText(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Correct Answer Index (0 = first option, 1 = second, etc.)
                </label>
                <input
                  type="number"
                  min={0}
                  max={qType === 'true_false' ? 1 : 5}
                  value={correctIndex}
                  onChange={(e) => setCorrectIndex(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Answer Explanation
                </label>
                <textarea
                  rows={2}
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <button
                type="submit"
                disabled={savingQuestion}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
              >
                {savingQuestion ? 'Adding...' : 'Add Question'}
              </button>
            </form>
          </>
        )}
      </div>
      </div>
    </div>
  );
}
