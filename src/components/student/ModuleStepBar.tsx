import React from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { SyllabusModule } from '../../types/portal';

export type ModuleAccentColor =
  | 'emerald'
  | 'amber'
  | 'blue'
  | 'indigo'
  | 'violet'
  | 'sky';

interface ModuleStepBarProps {
  modules: SyllabusModule[];
  activeModuleId: string;
  accentColor: ModuleAccentColor;
  onSelectModule: (moduleId: string) => void;
  onBackToDashboard?: () => void;
  onOpenProjects?: () => void;
}

const NEXT_BUTTON_STYLES: Record<ModuleAccentColor, string> = {
  emerald: 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600',
  amber: 'bg-amber-600 hover:bg-amber-700 text-white border-amber-600',
  blue: 'bg-blue-600 hover:bg-blue-700 text-white border-blue-600',
  indigo: 'bg-indigo-600 hover:bg-indigo-700 text-white border-indigo-600',
  violet: 'bg-violet-600 hover:bg-violet-700 text-white border-violet-600',
  sky: 'bg-sky-600 hover:bg-sky-700 text-white border-sky-600',
};

function stripModulePrefix(title: string): string {
  return title.replace(/^Module\s+\d+\s*[:—-]\s*/i, '').trim();
}

export function ModuleStepBar({
  modules,
  activeModuleId,
  accentColor,
  onSelectModule,
  onBackToDashboard,
  onOpenProjects,
}: ModuleStepBarProps) {
  if (modules.length === 0) return null;

  const currentIndex = modules.findIndex((m) => m.id === activeModuleId);
  const resolvedIndex = currentIndex >= 0 ? currentIndex : 0;
  const activeModule = modules[resolvedIndex];
  const previousModule = resolvedIndex > 0 ? modules[resolvedIndex - 1] : undefined;
  const nextModule =
    resolvedIndex < modules.length - 1 ? modules[resolvedIndex + 1] : undefined;

  return (
    <nav
      aria-label="Module navigation"
      className="bg-white border border-slate-200 rounded-xl p-4 sm:px-5 sm:py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
    >
      {/* Backward Navigation */}
      <div className="flex-1 min-w-0 flex justify-start">
        {previousModule ? (
          <button
            type="button"
            onClick={() => onSelectModule(previousModule.id)}
            className="w-full sm:w-auto max-w-full inline-flex items-center gap-3 px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 hover:border-slate-300 text-left transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-slate-600 shrink-0" />
            <div className="min-w-0">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Previous Module
              </div>
              <div className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                Module {previousModule.weekNumber}: {stripModulePrefix(previousModule.title)}
              </div>
            </div>
          </button>
        ) : onBackToDashboard ? (
          <button
            type="button"
            onClick={onBackToDashboard}
            className="w-full sm:w-auto inline-flex items-center gap-3 px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 hover:border-slate-300 text-left transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-slate-600 shrink-0" />
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Track Start
              </div>
              <div className="text-xs sm:text-sm font-semibold text-slate-900">
                Back to Dashboard
              </div>
            </div>
          </button>
        ) : (
          <span className="text-xs font-medium text-slate-400 px-2 py-1">
            First Module
          </span>
        )}
      </div>

      {/* Center Position Indicator */}
      <div className="flex flex-col items-center justify-center shrink-0 px-2">
        <span className="text-xs font-mono font-semibold text-slate-500 tabular-nums">
          Module {activeModule.weekNumber} of {modules.length}
        </span>
        {previousModule && onBackToDashboard && (
          <button
            type="button"
            onClick={onBackToDashboard}
            className="mt-0.5 text-[11px] font-medium text-slate-500 hover:text-slate-800 hover:underline underline-offset-2 transition-colors"
          >
            Back to Dashboard
          </button>
        )}
      </div>

      {/* Forward Navigation */}
      <div className="flex-1 min-w-0 flex justify-end">
        {nextModule ? (
          <button
            type="button"
            onClick={() => onSelectModule(nextModule.id)}
            className={`w-full sm:w-auto max-w-full inline-flex items-center justify-between sm:justify-end gap-3 px-4 py-2.5 rounded-lg border text-right transition-colors ${NEXT_BUTTON_STYLES[accentColor]}`}
          >
            <div className="min-w-0">
              <div className="text-[11px] font-semibold uppercase tracking-wide opacity-90">
                Next Module
              </div>
              <div className="text-xs sm:text-sm font-semibold truncate">
                Module {nextModule.weekNumber}: {stripModulePrefix(nextModule.title)}
              </div>
            </div>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        ) : onOpenProjects ? (
          <button
            type="button"
            onClick={onOpenProjects}
            className={`w-full sm:w-auto inline-flex items-center justify-between sm:justify-end gap-3 px-4 py-2.5 rounded-lg border text-right transition-colors ${NEXT_BUTTON_STYLES[accentColor]}`}
          >
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wide opacity-90">
                Final Module Reached
              </div>
              <div className="text-xs sm:text-sm font-semibold">
                Go to Portfolio Projects
              </div>
            </div>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        ) : null}
      </div>
    </nav>
  );
}
