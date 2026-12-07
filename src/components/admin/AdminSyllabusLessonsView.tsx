import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Edit3,
  Eye,
  EyeOff,
  FileUp,
  Layers,
  Plus,
  Trash2,
} from 'lucide-react';
import { Lesson, LessonResource, SyllabusModule } from '../../types/portal';
import { V2_PROGRAM_ID } from '../../lib/seedData';
import { uploadPortalFile } from '../../lib/fileUpload';
import { EmptyState } from '../ui/PortalPrimitives';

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
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [weekNumber, setWeekNumber] = useState('1');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [objectivesText, setObjectivesText] = useState('');
  const [practicalExercise, setPracticalExercise] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadEdit = (m: SyllabusModule) => {
    setEditingId(m.id);
    setWeekNumber(String(m.weekNumber));
    setTitle(m.title);
    setDescription(m.description);
    setObjectivesText(m.objectives.join('\n'));
    setPracticalExercise(m.practicalExercise);
    setIsPublished(m.isPublished);
  };

  const resetForm = () => {
    setEditingId(undefined);
    setWeekNumber(String(modules.length + 1));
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
          programId: existing?.programId || V2_PROGRAM_ID,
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
    if (targetIdx < 0 || targetIdx >= modules.length) return;
    const current = modules[index];
    const swap = modules[targetIdx];
    await Promise.all([
      onSaveModule({ ...current, orderIndex: swap.orderIndex }, current.id),
      onSaveModule({ ...swap, orderIndex: current.orderIndex }, swap.id),
    ]);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-7 space-y-3">
        {modules.length === 0 ? (
          <EmptyState
            icon={Layers}
            title="No Syllabus Modules"
            description="Create weekly modules using the form or initialize default curriculum in Settings."
          />
        ) : (
          modules.map((m, idx) => (
            <div key={m.id} className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                    <span className="font-mono font-semibold text-indigo-700">
                      Module {m.weekNumber}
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
                    disabled={idx === modules.length - 1}
                    className="p-1.5 text-slate-500 hover:text-slate-900 disabled:opacity-30 rounded-md hover:bg-slate-100"
                    title="Move down"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onSaveModule({ ...m, isPublished: !m.isPublished }, m.id)
                    }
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
              placeholder="e.g., Advanced SQL"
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
  const [filterModuleId, setFilterModuleId] = useState<string>(modules[0]?.id || 'all');
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [moduleId, setModuleId] = useState<string>(modules[0]?.id || '');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [content, setContent] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('40');
  const [isPublished, setIsPublished] = useState(true);
  const [saving, setSaving] = useState(false);

  // Resource attachment state
  const [resTitle, setResTitle] = useState('');
  const [resType, setResType] = useState<'PDF' | 'Video' | 'Dataset' | 'Guide'>('PDF');
  const [resFile, setResFile] = useState<File | null>(null);
  const [uploadingRes, setUploadingRes] = useState(false);

  const visibleLessons =
    filterModuleId === 'all' ? lessons : lessons.filter((l) => l.moduleId === filterModuleId);
  const visibleResources =
    filterModuleId === 'all' ? resources : resources.filter((r) => r.moduleId === filterModuleId);

  const loadEdit = (l: Lesson) => {
    setEditingId(l.id);
    setModuleId(l.moduleId);
    setTitle(l.title);
    setSummary(l.summary);
    setContent(l.content);
    setVideoUrl(l.videoUrl);
    setDurationMinutes(String(l.durationMinutes));
    setIsPublished(l.isPublished);
  };

  const resetForm = () => {
    setEditingId(undefined);
    setTitle('');
    setSummary('');
    setContent('');
    setVideoUrl('');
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
          videoUrl,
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
    const targetModId = filterModuleId === 'all' ? modules[0]?.id : filterModuleId;
    if (!targetModId || !resFile) return;
    setUploadingRes(true);
    try {
      const uploaded = await uploadPortalFile(resFile);
      await onAddResource({
        lessonId: visibleLessons[0]?.id || '',
        moduleId: targetModId,
        title: resTitle || uploaded.fileName,
        resourceType: resType,
        fileUrl: uploaded.fileUrl,
        fileName: uploaded.fileName,
        isPublished: true,
      });
      setResTitle('');
      setResFile(null);
    } finally {
      setUploadingRes(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <label className="text-xs font-medium text-slate-600">Filter by Module:</label>
        <select
          value={filterModuleId}
          onChange={(e) => {
            setFilterModuleId(e.target.value);
            if (e.target.value !== 'all') setModuleId(e.target.value);
          }}
          className="text-sm bg-white border border-slate-300 rounded-lg px-3 py-2"
        >
          <option value="all">All Modules</option>
          {modules.map((m) => (
            <option key={m.id} value={m.id}>
              {m.title}
            </option>
          ))}
        </select>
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
              visibleLessons.map((l) => (
                <div key={l.id} className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs font-mono text-slate-500 mb-1">
                        Module {l.weekNumber} · {l.durationMinutes} mins ·{' '}
                        {l.isPublished ? 'Published' : 'Draft'}
                      </div>
                      <h3 className="text-sm font-bold text-slate-900">{l.title}</h3>
                      <p className="text-xs text-slate-600 mt-1">{l.summary}</p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => loadEdit(l)}
                        className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-md"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteLesson(l.id)}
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

          {/* Learning Materials Section */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">
              Attached Learning Materials (PDFs & Datasets)
            </h3>
            {visibleResources.length > 0 && (
              <div className="divide-y divide-slate-100">
                {visibleResources.map((r) => (
                  <div key={r.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-medium text-slate-900">{r.title}</div>
                      <div className="text-xs text-slate-500">
                        {r.resourceType} · {r.fileName}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteResource(r.id)}
                      className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md"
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
                  placeholder="Resource Title (e.g. SQL Cheat Sheet PDF)"
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <select
                  value={resType}
                  onChange={(e) => setResType(e.target.value as 'PDF' | 'Video' | 'Dataset' | 'Guide')}
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  <option value="PDF">PDF Resource</option>
                  <option value="Dataset">Dataset</option>
                  <option value="Guide">Study Guide</option>
                </select>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer">
                  <FileUp className="w-4 h-4" />
                  {resFile ? resFile.name : 'Choose PDF / CSV / SQL File'}
                  <input
                    type="file"
                    accept=".pdf,.csv,.xlsx,.sql,.ipynb,.txt,.json"
                    className="hidden"
                    onChange={(e) => setResFile(e.target.files?.[0] || null)}
                  />
                </label>
                <button
                  type="submit"
                  disabled={uploadingRes || !resFile}
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg"
                >
                  {uploadingRes ? 'Uploading...' : 'Attach Material'}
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
                  {m.title}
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
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Lesson Content & Code Examples
            </label>
            <textarea
              rows={5}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Video Link</label>
              <input
                type="url"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://www.youtube.com/..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Mins</label>
              <input
                type="number"
                min={1}
                max={600}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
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
