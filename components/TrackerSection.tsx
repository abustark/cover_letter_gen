import React, { useMemo, useState } from 'react';
import { ApplicationRecord, ApplicationStatus, ResumePersona } from '../types';
import { exportApplicationsCsv } from '../services/appDb';
import { isCloudSyncConfigured, pullFromCloudSync, pushToCloudSync } from '../services/cloudSync';
import { AnalyticsPanel } from './AnalyticsPanel';
import { DownloadIcon, TrashIcon, SparklesIcon } from './icons';

interface TrackerSectionProps {
  applications: ApplicationRecord[];
  personas: ResumePersona[];
  userSub?: string;
  onSave: (record: ApplicationRecord) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onRestoreCloud?: (data: { applications: ApplicationRecord[]; personas: ResumePersona[] }) => Promise<void>;
  currentContext: {
    companyName: string;
    jobUrl: string;
    coverLetter: string;
    atsScore?: number;
    missingKeywords?: string[];
  };
  embedded?: boolean;
}

const ALL_STATUSES: ApplicationStatus[] = ['Saved', 'Applied', 'Interview', 'Offer', 'Rejected'];

export const TrackerSection: React.FC<TrackerSectionProps> = ({
  applications,
  personas,
  userSub,
  onSave,
  onDelete,
  onRestoreCloud,
  currentContext,
  embedded = false,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | ApplicationStatus>('All');
  const [showAnalytics, setShowAnalytics] = useState(true);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [newRole, setNewRole] = useState('');
  const [newFollowUp, setNewFollowUp] = useState('');
  const [newNotes, setNewNotes] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return applications.filter((a) => {
      if (statusFilter !== 'All' && a.status !== statusFilter) return false;
      if (!q) return true;
      return (
        a.companyName.toLowerCase().includes(q) ||
        a.roleTitle.toLowerCase().includes(q) ||
        (a.notes || '').toLowerCase().includes(q)
      );
    });
  }, [applications, search, statusFilter]);

  const handleTrackCurrent = async (e: React.FormEvent) => {
    e.preventDefault();
    const id =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `app-${Date.now()}`;
    const now = new Date().toISOString();
    await onSave({
      id,
      companyName: currentContext.companyName.trim() || 'Target Company',
      roleTitle: newRole.trim() || 'Target Role',
      jobUrl: currentContext.jobUrl.trim() || undefined,
      status: 'Applied',
      atsScoreAfter: currentContext.atsScore,
      missingKeywords: currentContext.missingKeywords,
      coverLetter: currentContext.coverLetter || undefined,
      followUpDate: newFollowUp || undefined,
      notes: newNotes.trim() || undefined,
      createdAt: now,
      updatedAt: now,
    });
    setNewRole('');
    setNewFollowUp('');
    setNewNotes('');
    setIsAdding(false);
  };

  const handleCloudPush = async () => {
    if (!userSub) {
      setSyncMessage('Sign in with Google to use optional cloud sync.');
      return;
    }
    const res = await pushToCloudSync(userSub, { applications, personas });
    setSyncMessage(res.message);
  };

  const handleCloudPull = async () => {
    if (!userSub) {
      setSyncMessage('Sign in with Google to restore cloud backup.');
      return;
    }
    const res = await pullFromCloudSync(userSub);
    if (res.ok && res.data && onRestoreCloud) {
      await onRestoreCloud(res.data);
    }
    setSyncMessage(res.message);
  };

  const cloudReady = isCloudSyncConfigured();

  return (
    <section className={embedded ? 'space-y-4' : 'mt-14 space-y-4'}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-200/80 dark:border-stone-800/80">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="font-mono text-[10px] tracking-widest uppercase text-sky-700 dark:text-sky-400 font-bold">
              CRM 05 · Application Pipeline
            </span>
            <span className="px-1.5 py-0.5 rounded-full text-[9px] font-mono uppercase bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border border-sky-200/60 dark:border-sky-800/60 font-semibold">
              IndexedDB
            </span>
          </div>
          <h2 className="text-sm sm:text-base font-bold tracking-tight text-stone-900 dark:text-stone-100 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-sky-500" />
            Job Application Tracker & Analytics
          </h2>
        </div>

        <div className="flex flex-wrap items-center justify-start sm:justify-end gap-1.5 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setIsAdding((v) => !v)}
            className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-stone-950 shadow-2xs transition-colors flex-1 sm:flex-none whitespace-nowrap"
          >
            <SparklesIcon className="w-3.5 h-3.5" />
            <span>{isAdding ? 'Close Form' : '+ Track Current Job'}</span>
          </button>

          {applications.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => setShowAnalytics((v) => !v)}
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-stone-700 dark:text-stone-200 bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 hover:bg-stone-200/80 dark:hover:bg-stone-700"
              >
                {showAnalytics ? 'Hide Stats' : 'Analytics'}
              </button>
              <button
                type="button"
                onClick={() => exportApplicationsCsv(applications)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-stone-700 dark:text-stone-200 bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 hover:bg-stone-200/80 dark:hover:bg-stone-700"
              >
                <DownloadIcon className="w-3 h-3" />
                <span>CSV</span>
              </button>
            </>
          )}

          {cloudReady && (
            <>
              <button
                type="button"
                onClick={handleCloudPush}
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-800/60"
              >
                Sync ↑
              </button>
              <button
                type="button"
                onClick={handleCloudPull}
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/40 border border-sky-200/70 dark:border-sky-800/60"
              >
                Restore ↓
              </button>
            </>
          )}
        </div>
      </div>

      {syncMessage && (
        <div className="p-2.5 rounded-xl text-xs bg-stone-100 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300">
          {syncMessage}
        </div>
      )}

      {isAdding && (
        <form
          onSubmit={handleTrackCurrent}
          className="p-4 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-800/60 grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs"
        >
          <input
            type="text"
            value={newRole}
            onChange={(e) => setNewRole(e.target.value)}
            placeholder="Role title (e.g., Data Analyst)"
            className="px-3 py-2 rounded-lg bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-700 text-stone-900 dark:text-stone-100"
          />
          <input
            type="date"
            value={newFollowUp}
            onChange={(e) => setNewFollowUp(e.target.value)}
            className="px-3 py-2 rounded-lg bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-700 text-stone-900 dark:text-stone-100"
          />
          <input
            type="text"
            value={newNotes}
            onChange={(e) => setNewNotes(e.target.value)}
            placeholder="Notes / recruiter name"
            className="px-3 py-2 rounded-lg bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-700 text-stone-900 dark:text-stone-100"
          />
          <div className="sm:col-span-3 flex flex-col-reverse sm:flex-row justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="px-3 py-2 sm:py-1.5 rounded-lg text-stone-500 hover:bg-stone-200/60 dark:hover:bg-stone-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 sm:py-1.5 rounded-lg font-semibold bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 truncate"
            >
              Save to Tracker ({currentContext.companyName || 'Target Company'})
            </button>
          </div>
        </form>
      )}

      {showAnalytics && applications.length > 0 && <AnalyticsPanel applications={applications} />}

      {applications.length > 0 && (
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search company, role, or notes…"
            className="flex-1 px-3 py-2 rounded-xl text-xs bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-stone-900 dark:text-stone-100"
          />
          <div className="flex flex-nowrap overflow-x-auto no-scrollbar scroll-fade-x sm:flex-wrap sm:overflow-visible gap-1 pb-0.5 sm:pb-0 px-1 sm:px-0">
            {(['All', ...ALL_STATUSES] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap flex-shrink-0 transition-colors ${
                  statusFilter === st
                    ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900'
                    : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="text-center py-8 px-4 rounded-2xl border border-dashed border-stone-300 dark:border-stone-800 text-xs text-stone-500 dark:text-stone-400">
          {applications.length === 0
            ? 'No applications tracked yet. Click "+ Track Current Job" after tailoring a letter to log status, ATS scores, and follow-up dates.'
            : 'No applications match your current filter.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.map((app) => (
            <div
              key={app.id}
              className="p-4 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200/90 dark:border-stone-800 space-y-2.5 overflow-hidden"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-xs font-bold text-stone-900 dark:text-stone-100 truncate">
                      {app.companyName}
                    </h3>
                    {typeof app.atsScoreAfter === 'number' && (
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60">
                        {app.atsScoreAfter}% ATS
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
                    {app.roleTitle}
                    {app.followUpDate ? ` · Follow up ${app.followUpDate}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <select
                    value={app.status}
                    onChange={(e) =>
                      onSave({ ...app, status: e.target.value as ApplicationStatus })
                    }
                    className="text-[11px] font-semibold px-2 py-1 rounded-lg bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-200"
                    aria-label="Application status"
                  >
                    {ALL_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => onDelete(app.id)}
                    aria-label="Delete application"
                    className="p-1.5 rounded-lg text-stone-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30"
                  >
                    <TrashIcon className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {app.notes && (
                <p className="text-[11px] text-stone-600 dark:text-stone-400 line-clamp-2">
                  {app.notes}
                </p>
              )}
              {app.jobUrl && (
                <a
                  href={app.jobUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block text-[10.5px] text-amber-700 dark:text-amber-400 hover:underline truncate max-w-full"
                >
                  {app.jobUrl}
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
