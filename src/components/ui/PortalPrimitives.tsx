import React from 'react';
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  RotateCcw,
  FileSearch,
  CircleDashed,
  ShieldCheck,
  XCircle,
} from 'lucide-react';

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
