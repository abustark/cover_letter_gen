import React, { useMemo } from 'react';
import { ApplicationRecord, ApplicationStatus } from '../types';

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
  const stats = useMemo(() => {
    const statusCounts: Record<ApplicationStatus, number> = {
      Saved: 0,
      Applied: 0,
      Interview: 0,
      Offer: 0,
      Rejected: 0,
    };
    const keywordFreq = new Map<string, number>();
    let scoreSum = 0;
    let scoreCount = 0;

    for (const app of applications) {
      statusCounts[app.status] = (statusCounts[app.status] || 0) + 1;
      const score = app.atsScoreAfter ?? app.atsScoreBefore;
      if (typeof score === 'number' && score > 0) {
        scoreSum += score;
        scoreCount++;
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

    return {
      total: applications.length,
      avgScore: scoreCount > 0 ? Math.round(scoreSum / scoreCount) : 0,
      responseRate,
      statusCounts,
      topMissing,
    };
  }, [applications]);

  if (applications.length === 0) return null;

  return (
    <div className="p-4 rounded-2xl bg-stone-50/90 dark:bg-stone-900/70 border border-stone-200/80 dark:border-stone-800 space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
        <div className="p-3 rounded-xl bg-white dark:bg-stone-950/60 border border-stone-200/60 dark:border-stone-800">
          <div className="text-[10px] font-mono uppercase tracking-wider text-stone-400">Tracked</div>
          <div className="text-xl font-bold text-stone-900 dark:text-stone-50 mt-0.5">{stats.total}</div>
        </div>
        <div className="p-3 rounded-xl bg-white dark:bg-stone-950/60 border border-stone-200/60 dark:border-stone-800">
          <div className="text-[10px] font-mono uppercase tracking-wider text-stone-400">Avg ATS</div>
          <div className="text-xl font-bold text-amber-700 dark:text-amber-400 mt-0.5">
            {stats.avgScore > 0 ? `${stats.avgScore}%` : '—'}
          </div>
        </div>
        <div className="p-3 rounded-xl bg-white dark:bg-stone-950/60 border border-stone-200/60 dark:border-stone-800">
          <div className="text-[10px] font-mono uppercase tracking-wider text-stone-400">Interviews</div>
          <div className="text-xl font-bold text-sky-600 dark:text-sky-400 mt-0.5">
            {stats.statusCounts.Interview}
          </div>
        </div>
        <div className="p-3 rounded-xl bg-white dark:bg-stone-950/60 border border-stone-200/60 dark:border-stone-800">
          <div className="text-[10px] font-mono uppercase tracking-wider text-stone-400">Response Rate</div>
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
            Top Missing Skills Across Targeted Jobs (What to Learn Next)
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
    </div>
  );
};
