import React from 'react';
import { GenerationMode } from '../types';
import { Segmented } from './UI';
import { SparklesIcon } from './icons';

interface ModeSelectorProps {
  currentMode: GenerationMode;
  setMode: (mode: GenerationMode) => void;
  disabled?: boolean;
}

const MODE_OPTIONS: GenerationMode[] = [
  GenerationMode.Standard,
  GenerationMode.Thinking,
  GenerationMode.LowLatency,
  GenerationMode.SearchGrounding,
];

const MODE_META: Record<
  GenerationMode,
  { shortLabel: string; label: string; badge: string; description: string }
> = {
  [GenerationMode.Standard]: {
    shortLabel: 'Balanced',
    label: 'Balanced',
    badge: 'Recommended',
    description: 'Polished, focused cover letters balanced for speed and clarity across most roles.',
  },
  [GenerationMode.Thinking]: {
    shortLabel: 'Thorough',
    label: 'Thorough',
    badge: 'Deep Fit',
    description: 'More careful narrative matching for senior, lead, and cross-functional roles.',
  },
  [GenerationMode.LowLatency]: {
    shortLabel: 'Fast',
    label: 'Fast',
    badge: 'Fastest',
    description: 'Quick drafts in seconds for fast iterations and starting points.',
  },
  [GenerationMode.SearchGrounding]: {
    shortLabel: 'From URL',
    label: 'From URL',
    badge: 'Link Reader',
    description: 'Reads job postings straight from a link — no copy-pasting needed.',
  },
};

export const ModeSelector: React.FC<ModeSelectorProps> = ({ currentMode, setMode, disabled = false }) => {
  const meta = MODE_META[currentMode];
  return (
    <div className="relative z-10 w-full space-y-3.5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-sm sm:text-base font-bold tracking-tight text-stone-900 dark:text-stone-100 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-600 dark:bg-amber-400" />
              Writing Mode
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wide bg-amber-500/14 text-amber-800 dark:text-amber-300 border border-amber-500/25 font-semibold">
              {meta.badge}
            </span>
          </div>
          <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
            Choose model speed, depth, or link reading — facts stay grounded in your resume.
          </p>
        </div>
        <Segmented
          options={MODE_OPTIONS}
          value={currentMode}
          onChange={setMode}
          formatLabel={(m) => MODE_META[m].shortLabel}
          disabled={disabled}
          gridOnMobile={true}
        />
      </div>

      <div
        className={`rounded-xl border p-3.5 flex items-start justify-between gap-3 transition-all duration-200 ${
          disabled
            ? 'border-amber-400/50 dark:border-amber-500/35 bg-amber-500/10'
            : 'border-stone-200/60 dark:border-white/10 bg-white/38 dark:bg-white/6 shadow-2xs'
        }`}
      >
        <div className="flex items-start gap-2.5">
          <span
            className={`mt-1.5 w-2 h-2 rounded-full flex-shrink-0 ${
              disabled ? 'bg-amber-500' : 'bg-stone-700 dark:bg-stone-300'
            }`}
          />
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold text-stone-900 dark:text-stone-100">
                {disabled ? 'Reading from link' : meta.label}
              </span>
            </div>
            <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
              {disabled
                ? 'Switch Job Description to “Text” to pick another writing mode.'
                : meta.description}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
