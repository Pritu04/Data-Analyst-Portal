import React, { useEffect } from 'react';
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  RotateCcw,
  FileSearch,
  CircleDashed,
  ShieldCheck,
  XCircle,
  X,
  Download,
  History,
} from 'lucide-react';
import type { AssignmentSubmission, AssignmentSubmissionEvent } from '../../types/portal';
import { downloadPortalFile } from '../../lib/fileUpload';

interface StatusTagProps {
  status: string;
}

export function StatusTag({ status }: StatusTagProps) {
  const map: Record<
    string,
    { label: string; textClass: string; bgClass: string; borderClass: string; Icon: React.ElementType }
  > = {
    Evaluated: {
      label: 'Evaluated',
      textClass: 'text-emerald-700',
      bgClass: 'bg-emerald-50',
      borderClass: 'border-emerald-200',
      Icon: CheckCircle2,
    },
    Completed: {
      label: 'Completed',
      textClass: 'text-emerald-700',
      bgClass: 'bg-emerald-50',
      borderClass: 'border-emerald-200',
      Icon: CheckCircle2,
    },
    Issued: {
      label: 'Issued',
      textClass: 'text-emerald-700',
      bgClass: 'bg-emerald-50',
      borderClass: 'border-emerald-200',
      Icon: ShieldCheck,
    },
    Passed: {
      label: 'Passed',
      textClass: 'text-emerald-700',
      bgClass: 'bg-emerald-50',
      borderClass: 'border-emerald-200',
      Icon: CheckCircle2,
    },
    Active: {
      label: 'Active',
      textClass: 'text-blue-700',
      bgClass: 'bg-blue-50',
      borderClass: 'border-blue-200',
      Icon: CheckCircle2,
    },
    Submitted: {
      label: 'Submitted',
      textClass: 'text-blue-700',
      bgClass: 'bg-blue-50',
      borderClass: 'border-blue-200',
      Icon: Clock,
    },
    'Under Review': {
      label: 'Under Review',
      textClass: 'text-indigo-700',
      bgClass: 'bg-indigo-50',
      borderClass: 'border-indigo-200',
      Icon: FileSearch,
    },
    'In Progress': {
      label: 'In Progress',
      textClass: 'text-amber-700',
      bgClass: 'bg-amber-50',
      borderClass: 'border-amber-200',
      Icon: Clock,
    },
    'Resubmission Required': {
      label: 'Resubmission Required',
      textClass: 'text-amber-800',
      bgClass: 'bg-amber-50',
      borderClass: 'border-amber-200',
      Icon: RotateCcw,
    },
    Overdue: {
      label: 'Overdue',
      textClass: 'text-rose-700',
      bgClass: 'bg-rose-50',
      borderClass: 'border-rose-200',
      Icon: AlertCircle,
    },
    Revoked: {
      label: 'Revoked',
      textClass: 'text-rose-700',
      bgClass: 'bg-rose-50',
      borderClass: 'border-rose-200',
      Icon: XCircle,
    },
    Suspended: {
      label: 'Suspended',
      textClass: 'text-rose-700',
      bgClass: 'bg-rose-50',
      borderClass: 'border-rose-200',
      Icon: XCircle,
    },
    'Not Started': {
      label: 'Not Started',
      textClass: 'text-slate-600',
      bgClass: 'bg-slate-100',
      borderClass: 'border-slate-200',
      Icon: CircleDashed,
    },
  };

  const config = map[status] || {
    label: status,
    textClass: 'text-slate-700',
    bgClass: 'bg-slate-100',
    borderClass: 'border-slate-200',
    Icon: CircleDashed,
  };

  const { Icon } = config;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 ${config.bgClass} ${config.textClass} ${config.borderClass}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      {config.label}
    </span>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
      <div className="w-11 h-11 rounded-lg bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-4">
        <Icon className="w-5 h-5" />
      </div>
      <h3 className="text-base font-semibold text-slate-900 mb-1.5">{title}</h3>
      <p className="text-sm text-slate-500 max-w-md mx-auto mb-5">{description}</p>
      {action}
    </div>
  );
}

export function ResponsiveModal({
  open,
  onClose,
  title,
  subtitle,
  maxWidthClass = 'sm:max-w-2xl',
  zIndexClass = 'z-[60]',
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
  zIndexClass?: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className={`fixed inset-0 ${zIndexClass} flex items-end sm:items-center justify-center bg-slate-900/55 backdrop-blur-[2px] p-0 sm:p-4`}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${maxWidthClass} bg-white rounded-t-2xl sm:rounded-2xl border border-slate-200 shadow-2xl flex flex-col max-h-[92vh] overflow-hidden`}
      >
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
          <div className="w-10 h-1 rounded-full bg-slate-300" />
        </div>
        <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3 shrink-0 bg-white">
          <div className="min-w-0">
            <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 truncate">
              {title}
            </h3>
            {subtitle && (
              <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="w-10 h-10 -mr-2 -mt-1 inline-flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto overscroll-contain flex-1">{children}</div>
      </div>
    </div>
  );
}

export function formatPortalDateTime(value: unknown): string {
  if (!value) return '—';
  const raw = String(value);
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  return parsed.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function buildSubmissionEvents(submission?: AssignmentSubmission): AssignmentSubmissionEvent[] {
  if (!submission) return [];
  if (Array.isArray(submission.submissionHistory) && submission.submissionHistory.length > 0) {
    return [...submission.submissionHistory].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  }
  const fallbackTs = String(submission.updatedAt || submission.submittedAt || '');
  if (!fallbackTs) return [];
  return [
    {
      id: `fallback_${submission.id}`,
      status: submission.status,
      fileName: submission.fileName || '',
      fileUrl: submission.fileUrl || '',
      fileType: submission.fileType || '',
      fileSize: Number(submission.fileSize) || 0,
      notes: submission.notes || '',
      timestamp: fallbackTs,
      eventType:
        submission.status === 'Evaluated'
          ? 'evaluated'
          : submission.status === 'Resubmission Required'
            ? 'resubmission_requested'
            : submission.status === 'In Progress'
              ? 'draft'
              : 'submitted',
    },
  ];
}

export function SubmissionHistoryTimeline({
  submission,
  emptyLabel = 'No prior submission activity recorded yet.',
}: {
  submission?: AssignmentSubmission;
  emptyLabel?: string;
}) {
  const events = buildSubmissionEvents(submission);

  if (events.length === 0) {
    return (
      <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-500">
        {emptyLabel}
      </div>
    );
  }

  const labelMap: Record<AssignmentSubmissionEvent['eventType'], string> = {
    draft: 'Saved Draft',
    submitted: 'Submitted Work',
    evaluated: 'Mentor Evaluated',
    resubmission_requested: 'Resubmission Requested',
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
        <span className="inline-flex items-center gap-1.5">
          <History className="w-3.5 h-3.5 text-indigo-600" />
          Submission &amp; Review History ({events.length})
        </span>
        {submission?.completedAt && (
          <span className="text-[11px] font-mono text-emerald-700 tabular-nums">
            Completed {formatPortalDateTime(submission.completedAt)}
          </span>
        )}
      </div>
      <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
        {events.map((ev) => (
          <div
            key={ev.id}
            className="p-3 rounded-lg border border-slate-200 bg-slate-50/70 text-xs space-y-1.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-900">
                  {labelMap[ev.eventType] || ev.status}
                </span>
                {typeof ev.marks === 'number' && typeof ev.maxMarks === 'number' && (
                  <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                    {ev.marks}/{ev.maxMarks}
                  </span>
                )}
              </div>
              <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                {formatPortalDateTime(ev.timestamp)}
              </span>
            </div>

            {ev.fileName && (
              <div className="flex items-center justify-between gap-2 text-slate-700">
                <span className="truncate font-mono text-[11px]">{ev.fileName}</span>
                {ev.fileUrl && ev.fileUrl.startsWith('/api/') && (
                  <button
                    type="button"
                    onClick={() => downloadPortalFile(ev.fileUrl, ev.fileName)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-700 hover:text-indigo-900 shrink-0 cursor-pointer"
                  >
                    <Download className="w-3 h-3" />
                    Download
                  </button>
                )}
              </div>
            )}

            {ev.notes && (
              <p className="text-slate-600 line-clamp-2">Note: {ev.notes}</p>
            )}
            {ev.feedback && (
              <p className="text-emerald-800 bg-emerald-50 border border-emerald-200 rounded px-2 py-1">
                Feedback: {ev.feedback}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

