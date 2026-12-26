import React, { useMemo, useState } from 'react';
import { ApplicationRecord, ApplicationStatus } from '../types';

const WEEKLY_GOAL_KEY = 'covercraft_weekly_goal_v1';

interface AnalyticsPanelProps {
  applications: ApplicationRecord[];
}

const STATUS_COLORS: Record<ApplicationStatus, string> = {
  Saved: 'bg-stone-400 dark:bg-stone-500',
  Applied: 'bg-amber-500',
  Interview: 'bg-sky-500',
  Offer: 'bg-emerald-500',
  Rejected: 'bg-rose-400',
};

export const AnalyticsPanel: React.FC<AnalyticsPanelProps> = ({ applications }) => {
  const [weeklyGoal, setWeeklyGoal] = useState<number>(() => {
    try {
      const saved = parseInt(localStorage.getItem(WEEKLY_GOAL_KEY) || '10', 10);
      return Number.isFinite(saved) && saved >= 1 && saved <= 100 ? saved : 10;
    } catch {
      return 10;
    }
  });

  const updateWeeklyGoal = (next: number) => {
    const clamped = Math.max(1, Math.min(100, next));
    setWeeklyGoal(clamped);
    try {
      localStorage.setItem(WEEKLY_GOAL_KEY, String(clamped));
    } catch {
      // Storage unavailable
    }
  };

  const stats = useMemo(() => {
    const statusCounts: Record<ApplicationStatus, number> = {
      Saved: 0,
      Applied: 0,
      Interview: 0,
      Offer: 0,
      Rejected: 0,
    };
    const keywordFreq = new Map<string, number>();
    const toneStats = new Map<string, { total: number; positive: number }>();
    let scoreSum = 0;
    let scoreCount = 0;
    let thisWeekCount = 0;
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

    for (const app of applications) {
      statusCounts[app.status] = (statusCounts[app.status] || 0) + 1;
      if (Date.parse(app.createdAt) >= sevenDaysAgo) thisWeekCount++;
      const score = app.atsScoreAfter ?? app.atsScoreBefore;
      if (typeof score === 'number' && score > 0) {
        scoreSum += score;
        scoreCount++;
      }
      if (app.tone) {
        const entry = toneStats.get(app.tone) || { total: 0, positive: 0 };
        entry.total++;
        if (app.status === 'Interview' || app.status === 'Offer') entry.positive++;
        toneStats.set(app.tone, entry);
      }
      for (const kw of app.missingKeywords || []) {
        const clean = kw.toLowerCase().trim();
        if (clean) keywordFreq.set(clean, (keywordFreq.get(clean) || 0) + 1);
      }
    }

    const topMissing = Array.from(keywordFreq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);

    const activePipeline = statusCounts.Applied + statusCounts.Interview + statusCounts.Offer;
    const responseRate =
      activePipeline > 0
        ? Math.round(((statusCounts.Interview + statusCounts.Offer) / activePipeline) * 100)
        : 0;

    const toneBreakdown = Array.from(toneStats.entries()).map(([tone, v]) => ({
      tone,
      total: v.total,
      rate: v.total > 0 ? Math.round((v.positive / v.total) * 100) : 0,
    }));

    return {
      total: applications.length,
      avgScore: scoreCount > 0 ? Math.round(scoreSum / scoreCount) : 0,
      responseRate,
      thisWeekCount,
      statusCounts,
      topMissing,
      toneBreakdown,
    };
  }, [applications]);

  if (applications.length === 0) return null;

  const ringRadius = 24;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const goalPct = Math.min(1, stats.thisWeekCount / Math.max(1, weeklyGoal));
  const ringOffset = ringCircumference * (1 - goalPct);

  return (
    <div className="p-4 sm:p-5 rounded-2xl liquid-glass-subtle">
      <div className="relative z-10 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-200/60 dark:border-white/10">
        <div className="flex items-center gap-3.5">
          <div className="relative w-14 h-14 flex-shrink-0">
            <svg className="w-14 h-14 -rotate-90" viewBox="0 0 60 60" aria-hidden="true">
              <circle
                cx="30"
                cy="30"
                r={ringRadius}
                fill="none"
                stroke="currentColor"
                strokeWidth="5"
                className="text-stone-200/80 dark:text-zinc-800"
              />
              <circle
                cx="30"
                cy="30"
                r={ringRadius}
                fill="none"
                stroke="currentColor"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                className={goalPct >= 1 ? 'text-emerald-500 transition-all duration-500' : 'text-amber-500 transition-all duration-500'}
              />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center font-mono text-[11px] font-bold tabular-nums text-stone-900 dark:text-stone-100">
              {Math.round(goalPct * 100)}%
            </span>
          </div>
          <div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-stone-500 dark:text-stone-400 font-bold">
              Weekly Goal
            </div>
            <div className="text-sm font-bold text-stone-900 dark:text-stone-50 tabular-nums mt-0.5">
              {stats.thisWeekCount} / {weeklyGoal} added this week
            </div>
            <p className="text-[11px] text-stone-500 dark:text-stone-400">
              {goalPct >= 1 ? 'Goal reached — keep the momentum!' : `${weeklyGoal - stats.thisWeekCount} more to hit your target`}
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-1.5 text-[11px] self-start sm:self-center ml-[70px] sm:ml-0 px-2 py-1 rounded-xl bg-white/45 dark:bg-white/[0.05] border border-black/6 dark:border-white/10">
          <span className="text-stone-500 dark:text-stone-400 font-mono uppercase text-[10px] pl-1">Target</span>
          <button
            type="button"
            onClick={() => updateWeeklyGoal(weeklyGoal - 1)}
            aria-label="Decrease weekly goal"
            className="w-7 h-7 rounded-lg bg-white/75 dark:bg-white/[0.08] border border-black/8 dark:border-white/12 font-bold text-stone-700 dark:text-stone-200 hover:bg-white dark:hover:bg-white/[0.14] transition-colors cursor-pointer"
          >
            −
          </button>
          <span className="w-6 text-center font-mono font-bold tabular-nums text-stone-900 dark:text-stone-100">
            {weeklyGoal}
          </span>
          <button
            type="button"
            onClick={() => updateWeeklyGoal(weeklyGoal + 1)}
            aria-label="Increase weekly goal"
            className="w-7 h-7 rounded-lg bg-white/75 dark:bg-white/[0.08] border border-black/8 dark:border-white/12 font-bold text-stone-700 dark:text-stone-200 hover:bg-white dark:hover:bg-white/[0.14] transition-colors cursor-pointer"
          >
            +
          </button>
        </div>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 tabular-nums">
        <div className="p-3.5 rounded-xl bg-white/55 dark:bg-white/[0.045] border border-black/6 dark:border-white/10">
          <div className="text-[10px] font-mono uppercase tracking-wider text-stone-500 dark:text-stone-400">Total</div>
          <div className="text-xl font-bold text-stone-900 dark:text-stone-50 mt-0.5">{stats.total}</div>
        </div>
        <div className="p-3.5 rounded-xl bg-white/55 dark:bg-white/[0.045] border border-black/6 dark:border-white/10">
          <div className="text-[10px] font-mono uppercase tracking-wider text-stone-500 dark:text-stone-400">Avg Match</div>
          <div className="text-xl font-bold text-amber-700 dark:text-amber-400 mt-0.5">
            {stats.avgScore > 0 ? `${stats.avgScore}%` : '—'}
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-white/55 dark:bg-white/[0.045] border border-black/6 dark:border-white/10">
          <div className="text-[10px] font-mono uppercase tracking-wider text-stone-500 dark:text-stone-400">Interviews</div>
          <div className="text-xl font-bold text-sky-600 dark:text-sky-400 mt-0.5">
            {stats.statusCounts.Interview}
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-white/55 dark:bg-white/[0.045] border border-black/6 dark:border-white/10">
          <div className="text-[10px] font-mono uppercase tracking-wider text-stone-500 dark:text-stone-400">Response Rate</div>
          <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
            {stats.responseRate}%
          </div>
        </div>
      </div>

      {/* Status distribution bar */}
      <div className="space-y-1.5">
        <div className="text-[10px] font-mono uppercase tracking-wider text-stone-500 dark:text-stone-400 font-semibold">
          Pipeline Breakdown
        </div>
        <div className="flex h-2.5 w-full rounded-full overflow-hidden bg-stone-200 dark:bg-stone-800">
          {(['Saved', 'Applied', 'Interview', 'Offer', 'Rejected'] as ApplicationStatus[]).map((st) => {
            const count = stats.statusCounts[st];
            if (!count) return null;
            const pct = (count / stats.total) * 100;
            return (
              <div
                key={st}
                className={`${STATUS_COLORS[st]} transition-all duration-300`}
                style={{ width: `${pct}%` }}
                title={`${st}: ${count}`}
              />
            );
          })}
        </div>
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-stone-500 dark:text-stone-400 tabular-nums">
          {(['Saved', 'Applied', 'Interview', 'Offer', 'Rejected'] as ApplicationStatus[]).map((st) => (
            <span key={st} className="inline-flex items-center gap-1">
              <span className={`w-2 h-2 rounded-full ${STATUS_COLORS[st]}`} />
              {st}: {stats.statusCounts[st]}
            </span>
          ))}
        </div>
      </div>

      {/* Recurring skill gaps */}
      {stats.topMissing.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-[10px] font-mono uppercase tracking-wider text-stone-500 dark:text-stone-400 font-semibold">
            Most Common Missing Keywords
          </div>
          <div className="flex flex-wrap gap-1.5">
            {stats.topMissing.map(([kw, count]) => (
              <span
                key={kw}
                className="px-2 py-0.5 rounded-md text-[11px] font-mono tabular-nums bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/60"
              >
                {kw} · {count}×
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Response Rate by Tone (when tracked with tone metadata) */}
      {stats.toneBreakdown.length > 0 && (
        <div className="space-y-2 pt-2 border-t border-stone-200/60 dark:border-white/10">
          <div className="text-[10px] font-mono uppercase tracking-wider text-stone-500 dark:text-stone-400 font-semibold">
            Response Rate by Tone
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {stats.toneBreakdown.map((item) => (
              <div key={item.tone} className="space-y-1 text-[11px]">
                <div className="flex items-center justify-between font-mono tabular-nums">
                  <span className="font-semibold text-stone-700 dark:text-stone-200 font-sans">
                    {item.tone} ({item.total})
                  </span>
                  <span className="text-emerald-700 dark:text-emerald-400">{item.rate}%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-stone-200/80 dark:bg-zinc-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                    style={{ width: `${item.rate}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      </div>
    </div>
  );
};
