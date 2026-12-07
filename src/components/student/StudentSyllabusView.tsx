import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Circle,
  Download,
  ExternalLink,
  FileText,
  PlayCircle,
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
import { EmptyState } from '../ui/PortalPrimitives';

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
  modules,
  lessons,
  resources,
  lessonProgress,
  assignments,
  initialModuleId,
  onToggleLesson,
  onOpenAssignment,
}: StudentSyllabusViewProps) {
  const [selectedModuleId, setSelectedModuleId] = useState<string>(
    initialModuleId || modules[0]?.id || ''
  );
  const [selectedLessonId, setSelectedLessonId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const completedIds = useMemo(
    () => new Set(lessonProgress.filter((p) => p.completed).map((p) => p.lessonId)),
    [lessonProgress]
  );

  const filteredModules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return modules;
    return modules.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q) ||
        `module ${m.weekNumber}`.includes(q) ||
        `week ${m.weekNumber}`.includes(q)
    );
  }, [modules, searchQuery]);

  const activeModule =
    modules.find((m) => m.id === selectedModuleId) || filteredModules[0] || modules[0];

  const moduleLessons = useMemo(
    () =>
      lessons
        .filter((l) => l.moduleId === activeModule?.id)
        .sort((a, b) => a.orderIndex - b.orderIndex),
    [lessons, activeModule]
  );

  const activeLesson =
    moduleLessons.find((l) => l.id === selectedLessonId) || moduleLessons[0];

  const moduleResources = useMemo(
    () => resources.filter((r) => r.moduleId === activeModule?.id),
    [resources, activeModule]
  );

  const relatedAssignments = useMemo(
    () => assignments.filter((a) => a.moduleId === activeModule?.id),
    [assignments, activeModule]
  );

  const handleToggle = async (lesson: Lesson) => {
    setErrorMsg('');
    setTogglingId(lesson.id);
    try {
      const nextCompleted = !completedIds.has(lesson.id);
      await onToggleLesson(lesson, nextCompleted);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update lesson completion.');
    } finally {
      setTogglingId(null);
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

  const activeModDoneCount = moduleLessons.filter((l) => completedIds.has(l.id)).length;
  const activeModComplete =
    moduleLessons.length > 0 && activeModDoneCount === moduleLessons.length;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left 12-Week Module Navigator */}
      <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search modules or topics..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>

        <div className="divide-y divide-slate-100 max-h-[680px] overflow-y-auto">
          {filteredModules.map((mod) => {
            const modLessons = lessons.filter((l) => l.moduleId === mod.id);
            const done = modLessons.filter((l) => completedIds.has(l.id)).length;
            const isSelected = activeModule?.id === mod.id;
            const allDone = modLessons.length > 0 && done === modLessons.length;

            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => {
                  setSelectedModuleId(mod.id);
                  setSelectedLessonId('');
                }}
                className={`w-full text-left p-4 transition-colors ${
                  isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className={`font-mono font-medium ${isSelected ? 'text-blue-700' : 'text-slate-500'}`}>
                    MODULE {mod.weekNumber}
                  </span>
                  <span className="text-slate-500 tabular-nums">
                    {done}/{modLessons.length} lessons
                  </span>
                </div>
                <div className="flex items-start justify-between gap-2">
                  <span className={`text-sm font-semibold ${isSelected ? 'text-blue-950' : 'text-slate-900'}`}>
                    {mod.title.replace(/^Module \d+:\s*/i, '')}
                  </span>
                  {allDone && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right Module & Lesson Detail Workspace */}
      {activeModule && (
        <div className="lg:col-span-8 space-y-6">
          {/* Module Overview Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <span className="text-xs font-mono font-medium text-blue-700">
                Module {activeModule.weekNumber} Curriculum
              </span>
              <span className="text-xs font-medium text-slate-600 tabular-nums">
                {activeModComplete
                  ? 'Module Completed (100%)'
                  : `${activeModDoneCount} of ${moduleLessons.length} lessons completed`}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-2">
              {activeModule.title}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed mb-5">
              {activeModule.description}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-5 border-t border-slate-100">
              <div>
                <h3 className="text-xs font-semibold text-slate-900 flex items-center gap-1.5 mb-2.5">
                  <Target className="w-4 h-4 text-blue-600" />
                  Learning Objectives
                </h3>
                <ul className="space-y-1.5 text-xs text-slate-600">
                  {activeModule.objectives.map((obj, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-blue-600 font-mono mt-0.5">·</span>
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-slate-900 flex items-center gap-1.5 mb-2.5">
                  <Wrench className="w-4 h-4 text-indigo-600" />
                  Practical Exercise
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {activeModule.practicalExercise}
                </p>
              </div>
            </div>
          </div>

          {/* Lesson Selector Strip */}
          {moduleLessons.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h3 className="text-base font-semibold text-slate-900">Module Lessons</h3>
                <span className="text-xs text-slate-500">
                  Mark lessons complete after studying the material
                </span>
              </div>

              {errorMsg && (
                <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
                  {errorMsg}
                </div>
              )}

              <div className="space-y-2 mb-6">
                {moduleLessons.map((les, idx) => {
                  const isDone = completedIds.has(les.id);
                  const isActive = activeLesson?.id === les.id;
                  return (
                    <div
                      key={les.id}
                      className={`flex items-center justify-between gap-3 p-3 rounded-lg border transition-colors ${
                        isActive
                          ? 'border-blue-500 bg-blue-50/40'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedLessonId(les.id)}
                        className="flex-1 text-left min-w-0"
                      >
                        <div className="text-sm font-medium text-slate-900 truncate">
                          {idx + 1}. {les.title}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                          {les.durationMinutes} mins · {les.summary}
                        </div>
                      </button>
                      <button
                        type="button"
                        disabled={togglingId === les.id}
                        onClick={() => handleToggle(les)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                          isDone
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                            : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {isDone ? (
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
                  );
                })}
              </div>

              {/* Active Lesson Content */}
              {activeLesson && (
                <div className="pt-6 border-t border-slate-200">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                    <h4 className="text-lg font-bold text-slate-900">{activeLesson.title}</h4>
                    {activeLesson.videoUrl && (
                      <a
                        href={activeLesson.videoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors"
                      >
                        <PlayCircle className="w-4 h-4" />
                        Watch Video Lecture
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-5 text-sm text-slate-700 whitespace-pre-line leading-relaxed font-sans">
                    {activeLesson.content}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Learning Materials & Related Assignments */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h3 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
                <FileText className="w-4 h-4 text-blue-600" />
                Learning Materials & Datasets
              </h3>
              {moduleResources.length === 0 ? (
                <p className="text-xs text-slate-500">No downloadable files attached to this module.</p>
              ) : (
                <div className="space-y-2.5">
                  {moduleResources.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between gap-3 p-3 border border-slate-200 rounded-lg"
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
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h3 className="text-sm font-semibold text-slate-900 mb-3">
                Related Assignments
              </h3>
              {relatedAssignments.length === 0 ? (
                <p className="text-xs text-slate-500">No assignments mapped directly to this module.</p>
              ) : (
                <div className="space-y-2.5">
                  {relatedAssignments.map((a) => (
                    <div
                      key={a.id}
                      className="p-3 border border-slate-200 rounded-lg flex items-center justify-between gap-3"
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
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
