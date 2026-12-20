import React from 'react';

export interface StepItem {
  id: string;
  number: string;
  label: string;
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
      completed: hasResume,
      onSelect: onJumpToResume,
    },
    {
      id: 'job',
      number: '02',
      label: 'Target Job',
      completed: hasJob,
      onSelect: onJumpToJob,
    },
    {
      id: 'manuscript',
      number: '03',
      label: 'Manuscript',
      completed: hasManuscript,
      onSelect: onJumpToManuscript,
    },
    {
      id: 'track',
      number: '04',
      label: 'Track',
      completed: hasTracked,
      onSelect: onJumpToTrack,
    },
  ];

  const firstIncompleteIndex = steps.findIndex((s) => !s.completed);
  const completedCount = steps.filter((s) => s.completed).length;

  return (
    <nav
      aria-label="Editorial workflow progress"
      className="mb-6 rounded-2xl bg-white/70 dark:bg-zinc-900/70 border border-stone-200/80 dark:border-zinc-800/80 backdrop-blur-sm shadow-2xs px-2 py-2 sm:px-3"
    >
      <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto no-scrollbar scroll-fade-x">
        {steps.map((step, idx) => {
          const isActive = idx === firstIncompleteIndex;
          return (
            <React.Fragment key={step.id}>
              <button
                type="button"
                onClick={step.onSelect}
                className={`inline-flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] font-semibold whitespace-nowrap flex-shrink-0 transition-all cursor-pointer ${
                  step.completed
                    ? 'bg-emerald-50/90 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60 hover:bg-emerald-100/80 dark:hover:bg-emerald-950/60'
                    : isActive
                    ? 'bg-amber-50/90 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 border border-amber-300/80 dark:border-amber-700/60 shadow-2xs'
                    : 'text-stone-500 dark:text-stone-400 border border-transparent hover:bg-stone-100/80 dark:hover:bg-zinc-800/70 hover:text-stone-800 dark:hover:text-stone-200'
                }`}
              >
                <span
                  className={`inline-flex items-center justify-center w-4.5 h-4.5 rounded-full font-mono text-[9px] font-bold tabular-nums ${
                    step.completed
                      ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-stone-950'
                      : isActive
                      ? 'bg-amber-600 text-white dark:bg-amber-400 dark:text-stone-950'
                      : 'bg-stone-200/80 dark:bg-zinc-800 text-stone-500 dark:text-stone-400'
                  }`}
                >
                  {step.completed ? '✓' : step.number}
                </span>
                <span>{step.label}</span>
              </button>

              {idx < steps.length - 1 && (
                <div
                  className={`h-px w-3 sm:w-5 flex-1 min-w-[10px] max-w-[40px] transition-colors ${
                    step.completed
                      ? 'bg-emerald-400/70 dark:bg-emerald-700/70'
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
    </nav>
  );
};
