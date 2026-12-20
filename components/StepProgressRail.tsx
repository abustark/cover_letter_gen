import React from 'react';

export interface StepItem {
  id: string;
  number: string;
  label: string;
  shortLabel: string;
  completed: boolean;
  onSelect: () => void;
}

interface StepProgressRailProps {
  hasResume: boolean;
  hasJob: boolean;
  hasManuscript: boolean;
  hasTracked: boolean;
  onJumpToResume: () => void;
  onJumpToJob: () => void;
  onJumpToManuscript: () => void;
  onJumpToTrack: () => void;
}

export const StepProgressRail: React.FC<StepProgressRailProps> = ({
  hasResume,
  hasJob,
  hasManuscript,
  hasTracked,
  onJumpToResume,
  onJumpToJob,
  onJumpToManuscript,
  onJumpToTrack,
}) => {
  const steps: StepItem[] = [
    {
      id: 'resume',
      number: '01',
      label: 'Resume',
      shortLabel: 'Resume',
      completed: hasResume,
      onSelect: onJumpToResume,
    },
    {
      id: 'job',
      number: '02',
      label: 'Target Job',
      shortLabel: 'Job',
      completed: hasJob,
      onSelect: onJumpToJob,
    },
    {
      id: 'manuscript',
      number: '03',
      label: 'Manuscript',
      shortLabel: 'Draft',
      completed: hasManuscript,
      onSelect: onJumpToManuscript,
    },
    {
      id: 'track',
      number: '04',
      label: 'Track',
      shortLabel: 'Track',
      completed: hasTracked,
      onSelect: onJumpToTrack,
    },
  ];

  const firstIncompleteIndex = steps.findIndex((s) => !s.completed);
  const completedCount = steps.filter((s) => s.completed).length;
  const progressPercent = (completedCount / steps.length) * 100;

  return (
    <nav
      aria-label="Editorial workflow progress"
      className="mb-6 relative overflow-hidden rounded-2xl bg-white/80 dark:bg-zinc-900/80 border border-stone-200/85 dark:border-zinc-800/85 backdrop-blur-sm shadow-2xs"
    >
      <div className="px-2 py-2.5 sm:px-4 sm:py-2.5 grid grid-cols-4 items-center gap-1 sm:flex sm:items-center sm:gap-2">
        {steps.map((step, idx) => {
          const isActive = idx === firstIncompleteIndex;
          return (
            <React.Fragment key={step.id}>
              <button
                type="button"
                onClick={step.onSelect}
                aria-label={`${step.number} ${step.label}${step.completed ? ' (completed)' : ''}`}
                className={`group flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 min-w-0 py-1 px-1 sm:px-3 sm:py-1.5 rounded-xl transition-all cursor-pointer active:scale-[0.97] ${
                  step.completed
                    ? 'sm:bg-emerald-50/90 sm:dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 sm:border sm:border-emerald-200/80 sm:dark:border-emerald-800/60 hover:bg-emerald-50/70 dark:hover:bg-emerald-950/30'
                    : isActive
                    ? 'sm:bg-amber-50/90 sm:dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 sm:border sm:border-amber-300/80 sm:dark:border-amber-700/60 hover:bg-amber-50/70 dark:hover:bg-amber-950/30'
                    : 'text-stone-500 dark:text-stone-400 sm:border sm:border-transparent hover:bg-stone-100/80 dark:hover:bg-zinc-800/60 hover:text-stone-800 dark:hover:text-stone-200'
                }`}
              >
                <span
                  className={`inline-flex items-center justify-center w-6 h-6 sm:w-5 sm:h-5 rounded-full font-mono text-[9.5px] font-bold tabular-nums flex-shrink-0 transition-transform group-hover:scale-105 ${
                    step.completed
                      ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-stone-950 shadow-2xs'
                      : isActive
                      ? 'bg-amber-600 text-white dark:bg-amber-400 dark:text-stone-950 ring-2 ring-amber-500/20 dark:ring-amber-400/20'
                      : 'bg-stone-100 dark:bg-zinc-800 text-stone-500 dark:text-stone-400 border border-stone-200/90 dark:border-zinc-700'
                  }`}
                >
                  {step.completed ? '✓' : step.number}
                </span>
                <span className="text-[10.5px] sm:text-xs font-semibold leading-none tracking-tight whitespace-nowrap truncate max-w-full">
                  <span className="sm:hidden">{step.shortLabel}</span>
                  <span className="hidden sm:inline">{step.label}</span>
                </span>
              </button>

              {idx < steps.length - 1 && (
                <div
                  className={`hidden sm:block h-px flex-1 min-w-[12px] max-w-[48px] transition-colors ${
                    step.completed
                      ? 'bg-emerald-400/75 dark:bg-emerald-700/75'
                      : 'bg-stone-200 dark:bg-zinc-800'
                  }`}
                  aria-hidden="true"
                />
              )}
            </React.Fragment>
          );
        })}

        <span className="hidden lg:inline-flex items-center ml-auto pl-2 font-mono text-[10px] tabular-nums text-stone-400 dark:text-stone-500 whitespace-nowrap">
          {completedCount}/{steps.length} ready
        </span>
      </div>

      {/* Subtle bottom progress track */}
      <div className="h-[2px] w-full bg-stone-100 dark:bg-zinc-800/80" aria-hidden="true">
        <div
          className="h-full bg-gradient-to-r from-amber-500 to-emerald-500 transition-all duration-500 ease-out"
          style={{ width: `${progressPercent}%` }}
        />
      </div>
    </nav>
  );
};
