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
      label: 'Cover Letter',
      shortLabel: 'Letter',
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
      aria-label="Cover letter steps"
      className="mb-6 relative rounded-2xl liquid-glass"
    >
      <div className="relative z-10 px-2 py-2.5 sm:px-4 sm:py-2.5 grid grid-cols-4 items-center gap-1 sm:flex sm:items-center sm:gap-2">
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
                    ? 'sm:bg-emerald-500/12 sm:dark:bg-emerald-400/12 text-emerald-800 dark:text-emerald-300 sm:border sm:border-emerald-500/25 sm:dark:border-emerald-400/25 hover:bg-emerald-500/15'
                    : isActive
                    ? 'sm:bg-amber-500/14 sm:dark:bg-amber-400/14 text-amber-900 dark:text-amber-200 sm:border sm:border-amber-500/30 sm:dark:border-amber-400/25 hover:bg-amber-500/18'
                    : 'text-stone-500 dark:text-stone-400 sm:border sm:border-transparent hover:bg-white/35 dark:hover:bg-white/8 hover:text-stone-800 dark:hover:text-stone-200'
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

        <span className="hidden lg:inline-flex items-center ml-auto pl-2 font-mono text-[10px] tabular-nums text-stone-500 dark:text-stone-400 whitespace-nowrap">
          {completedCount}/{steps.length} done
        </span>
      </div>

      {/* Subtle bottom progress track */}
      <div className="h-[2px] w-full overflow-hidden rounded-b-2xl bg-stone-200/60 dark:bg-white/10" aria-hidden="true">
        <div
          className="h-full bg-gradient-to-r from-amber-500 to-emerald-500 transition-all duration-500 ease-out"
          style={{ width: `${progressPercent}%` }}
        />
      </div>
    </nav>
  );
};
