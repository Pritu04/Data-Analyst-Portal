import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  FileUp,
  FolderKanban,
  MessageSquare,
} from 'lucide-react';
import { Evaluation, Project, ProjectSubmission } from '../../types/portal';
import { downloadPortalFile, uploadPortalFile } from '../../lib/fileUpload';
import { EmptyState, StatusTag } from '../ui/PortalPrimitives';

interface StudentProjectsViewProps {
  projects: Project[];
  submissions: ProjectSubmission[];
  evaluations: Evaluation[];
  onSubmitProject: (params: {
    projectId: string;
    fileName: string;
    fileUrl: string;
    fileType: string;
    repoOrDashboardUrl: string;
    notes: string;
  }) => Promise<void>;
}

export function StudentProjectsView({
  projects,
  submissions,
  evaluations,
  onSubmitProject,
}: StudentProjectsViewProps) {
  const [selectedId, setSelectedId] = useState<string>(projects[0]?.id || '');
  const [file, setFile] = useState<File | null>(null);
  const [repoUrl, setRepoUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const subMap = useMemo(() => new Map(submissions.map((s) => [s.projectId, s])), [submissions]);
  const evalMap = useMemo(
    () => new Map(evaluations.filter((e) => e.targetType === 'project').map((e) => [e.targetId, e])),
    [evaluations]
  );

  const activeProject = projects.find((p) => p.id === selectedId) || projects[0];
  const activeSub = activeProject ? subMap.get(activeProject.id) : undefined;
  const activeEval = activeProject ? evalMap.get(activeProject.id) : undefined;

  const canSubmit =
    !activeSub || activeSub.status === 'In Progress' || activeSub.status === 'Resubmission Required';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject) return;
    setErrorMsg('');
    setSuccessMsg('');

    if (!file && !activeSub?.fileUrl && !repoUrl.trim()) {
      setErrorMsg('Upload a project archive/report file or provide a dashboard/repository URL.');
      return;
    }

    setSubmitting(true);
    try {
      let fileName = activeSub?.fileName || 'external_link_deliverable.txt';
      let fileUrl = activeSub?.fileUrl || repoUrl.trim();
      let fileType = activeSub?.fileType || 'URL';

      if (file) {
        const uploaded = await uploadPortalFile(file);
        fileName = uploaded.fileName;
        fileUrl = uploaded.fileUrl;
        fileType = uploaded.fileType;
      }

      await onSubmitProject({
        projectId: activeProject.id,
        fileName,
        fileUrl,
        fileType,
        repoOrDashboardUrl: repoUrl.trim(),
        notes: notes.trim(),
      });
      setFile(null);
      setSuccessMsg('Project deliverables submitted for evaluation.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to submit project.');
    } finally {
      setSubmitting(false);
    }
  };

  if (projects.length === 0) {
    return (
      <EmptyState
        icon={FolderKanban}
        title="No Industry Projects Published"
        description="Capstone projects for Sales Data Analysis, HR Analytics, and E-Commerce Analytics will appear here."
      />
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-5 space-y-3">
        {projects.map((p) => {
          const sub = subMap.get(p.id);
          const isSelected = activeProject?.id === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setSelectedId(p.id);
                setErrorMsg('');
                setSuccessMsg('');
                setFile(null);
                setRepoUrl(subMap.get(p.id)?.repoOrDashboardUrl || '');
                setNotes(subMap.get(p.id)?.notes || '');
              }}
              className={`w-full text-left p-5 bg-white border rounded-xl transition-colors ${
                isSelected ? 'border-indigo-500 ring-1 ring-indigo-500' : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-mono text-slate-500">
                  {p.tools.join(' · ')}
                </span>
                <StatusTag status={sub?.status || 'Not Started'} />
              </div>
              <h3 className="text-base font-semibold text-slate-900 mb-1">{p.title}</h3>
              <p className="text-xs text-slate-500 line-clamp-2">{p.description}</p>
            </button>
          );
        })}
      </div>

      {activeProject && (
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-5 border-b border-slate-200">
            <div>
              <div className="text-xs font-mono text-indigo-700 mb-1">
                Tools: {activeProject.tools.join(' · ')} · Max Marks: {activeProject.maxMarks}
              </div>
              <h2 className="text-xl font-bold text-slate-900">{activeProject.title}</h2>
            </div>
            <StatusTag status={activeSub?.status || 'Not Started'} />
          </div>

          <p className="text-sm text-slate-600 leading-relaxed">{activeProject.description}</p>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-2">Required Deliverables</h3>
            <ul className="space-y-1.5 text-sm text-slate-700">
              {activeProject.deliverables.map((d, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-indigo-600 font-mono text-xs mt-1">
                    {String(idx + 1).padStart(2, '0')}.
                  </span>
                  <span>{d}</span>
                </li>
              ))}
            </ul>
          </div>

          {activeProject.datasetUrl && (
            <div className="flex items-center justify-between gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
              <div className="min-w-0">
                <div className="text-xs text-slate-500">Capstone Dataset</div>
                <div className="text-sm font-medium text-slate-900 truncate">
                  {activeProject.datasetName}
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  downloadPortalFile(activeProject.datasetUrl, activeProject.datasetName || 'dataset.csv')
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-700 bg-white border border-indigo-200 hover:bg-indigo-50 rounded-md shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                Download Dataset
              </button>
            </div>
          )}

          {activeEval && (
            <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-emerald-900 flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4" />
                  Capstone Evaluation
                </span>
                <span className="text-sm font-bold font-mono tabular-nums text-emerald-900">
                  {activeEval.marks} / {activeEval.maxMarks}
                </span>
              </div>
              <p className="text-sm text-emerald-900">{activeEval.feedback}</p>
            </div>
          )}

          <div className="pt-5 border-t border-slate-200">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">
              Submit Capstone Deliverables
            </h3>

            {activeSub && (
              <div className="mb-4 p-3.5 bg-slate-50 border border-slate-200 rounded-lg flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs text-slate-500">Last Uploaded Deliverable</div>
                  <div className="text-sm font-medium text-slate-900 truncate">
                    {activeSub.fileName}
                  </div>
                  {activeSub.repoOrDashboardUrl && (
                    <a
                      href={activeSub.repoOrDashboardUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-blue-600 hover:underline inline-flex items-center gap-1 mt-1"
                    >
                      View Dashboard / Repo Link <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
                {activeSub.fileUrl.startsWith('/api/files/') && (
                  <button
                    type="button"
                    onClick={() => downloadPortalFile(activeSub.fileUrl, activeSub.fileName)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download
                  </button>
                )}
              </div>
            )}

            {canSubmit ? (
              <form onSubmit={handleSubmit} className="space-y-4">
                <label className="flex items-center justify-center gap-2 p-4 border border-dashed border-slate-300 hover:border-indigo-500 rounded-lg bg-slate-50 cursor-pointer">
                  <FileUp className="w-5 h-5 text-indigo-600" />
                  <span className="text-sm text-slate-700">
                    {file ? file.name : 'Upload Report / Notebook / PBIX / TWBX / SQL / PY / CSV'}
                  </span>
                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv,.sql,.py,.ipynb,.pdf,.pbix,.twb,.twbx,.json,.txt"
                    className="hidden"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                  />
                </label>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Power BI / GitHub / Portfolio Link (Optional)
                  </label>
                  <input
                    type="url"
                    value={repoUrl}
                    onChange={(e) => setRepoUrl(e.target.value)}
                    placeholder="https://app.powerbi.com/... or https://github.com/..."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Executive Summary & Methodology Notes
                  </label>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Summarize business insights and recommendations..."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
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

                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-lg transition-colors"
                >
                  {submitting ? 'Submitting...' : 'Submit Capstone Deliverables'}
                </button>
              </form>
            ) : (
              <p className="text-xs text-slate-500">
                Project submission status is <strong>{activeSub?.status}</strong>.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
