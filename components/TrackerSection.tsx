import React, { useMemo, useState } from 'react';
import { ApplicationRecord, ApplicationStatus, ResumePersona } from '../types';
import { exportApplicationsCsv } from '../services/appDb';
import { isCloudSyncConfigured, pullFromCloudSync, pushToCloudSync } from '../services/cloudSync';
import { AnalyticsPanel } from './AnalyticsPanel';
import { useSlidingIndicator } from './UI';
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

function getFollowUpUrgency(
  followUpDate: string | undefined,
  status: ApplicationStatus
): { label: string; className: string } | null {
  if (!followUpDate || status === 'Offer' || status === 'Rejected') return null;
  const target = new Date(`${followUpDate}T00:00:00`);
  if (isNaN(target.getTime())) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) {
    return {
      label: `Overdue ${Math.abs(diffDays)}d`,
      className: 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200/80 dark:border-rose-800/70',
    };
  }
  if (diffDays === 0) {
    return {
      label: 'Due Today',
      className: 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-300/80 dark:border-amber-700/70',
    };
  }
  if (diffDays <= 3) {
    return {
      label: `Due in ${diffDays}d`,
      className: 'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border-sky-200/80 dark:border-sky-800/70',
    };
  }
  return null;
}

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
  const [viewLayout, setViewLayout] = useState<'list' | 'board'>('list');
  const layoutTabs = useSlidingIndicator(viewLayout);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editCompany, setEditCompany] = useState('');
  const [editRole, setEditRole] = useState('');
  const [editFollowUp, setEditFollowUp] = useState('');
  const [editNotes, setEditNotes] = useState('');

  const startEdit = (app: ApplicationRecord) => {
    setEditingId(app.id);
    setEditCompany(app.companyName);
    setEditRole(app.roleTitle);
    setEditFollowUp(app.followUpDate || '');
    setEditNotes(app.notes || '');
  };

  const handleSaveEdit = async (app: ApplicationRecord, e: React.FormEvent) => {
    e.preventDefault();
    await onSave({
      ...app,
      companyName: editCompany.trim() || app.companyName,
      roleTitle: editRole.trim() || app.roleTitle,
      followUpDate: editFollowUp || undefined,
      notes: editNotes.trim() || undefined,
      updatedAt: new Date().toISOString(),
    });
    setEditingId(null);
  };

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
      companyName: currentContext.companyName.trim() || 'Untitled Company',
      roleTitle: newRole.trim() || 'Role not set',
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
      setSyncMessage('Sign in with Google to back up online.');
      return;
    }
    const res = await pushToCloudSync(userSub, { applications, personas });
    setSyncMessage(res.message);
  };

  const handleCloudPull = async () => {
    if (!userSub) {
      setSyncMessage('Sign in with Google to restore your online backup.');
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 pb-3.5 border-b border-stone-200/70 dark:border-white/10">
        <div className="space-y-0.5">
          <h2 className="text-sm sm:text-base font-bold tracking-tight text-stone-900 dark:text-stone-100 flex items-center gap-2 flex-wrap">
            <span className="w-2 h-2 rounded-full bg-sky-500" />
            <span>Job Tracker</span>
            <span className="ml-1 px-2.5 py-1 rounded-full text-[10px] font-mono uppercase tracking-[0.12em] leading-none bg-sky-500/10 text-sky-700 dark:text-sky-300 border border-sky-500/25 font-semibold">
              IndexedDB
            </span>
          </h2>
          <p className="text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
            Save jobs you apply to, update interview stages, set follow-up dates, and view stats — all stored on this device.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-start sm:justify-end gap-2 w-full sm:w-auto flex-shrink-0">
          <button
            type="button"
            onClick={() => setIsAdding((v) => !v)}
            className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3.5 py-2 rounded-xl text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-stone-950 shadow-2xs transition-colors active:scale-[0.98] flex-1 sm:flex-none whitespace-nowrap cursor-pointer"
          >
            <SparklesIcon className="w-3.5 h-3.5 flex-shrink-0" />
            <span>{isAdding ? 'Close Form' : 'Add Current Job'}</span>
          </button>

          {applications.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => setShowAnalytics((v) => !v)}
                className="inline-flex items-center justify-center min-h-[38px] px-3 py-2 rounded-xl text-xs font-semibold text-stone-700 dark:text-stone-200 bg-white/55 dark:bg-white/[0.07] border border-black/8 dark:border-white/12 hover:bg-white/75 dark:hover:bg-white/[0.12] transition-colors active:scale-[0.98] whitespace-nowrap cursor-pointer"
              >
                {showAnalytics ? 'Hide Stats' : 'Show Stats'}
              </button>
              <button
                type="button"
                onClick={() => exportApplicationsCsv(applications)}
                className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 py-2 rounded-xl text-xs font-semibold text-stone-700 dark:text-stone-200 bg-white/55 dark:bg-white/[0.07] border border-black/8 dark:border-white/12 hover:bg-white/75 dark:hover:bg-white/[0.12] transition-colors active:scale-[0.98] whitespace-nowrap cursor-pointer"
              >
                <DownloadIcon className="w-3.5 h-3.5 flex-shrink-0" />
                <span>Export CSV</span>
              </button>
            </>
          )}

          {cloudReady && (
            <>
              <button
                type="button"
                onClick={handleCloudPush}
                className="inline-flex items-center justify-center min-h-[38px] px-3 py-2 rounded-xl text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 hover:bg-emerald-500/18 transition-colors whitespace-nowrap cursor-pointer"
              >
                Back up
              </button>
              <button
                type="button"
                onClick={handleCloudPull}
                className="inline-flex items-center justify-center min-h-[38px] px-3 py-2 rounded-xl text-xs font-semibold text-sky-700 dark:text-sky-300 bg-sky-500/10 border border-sky-500/25 hover:bg-sky-500/18 transition-colors whitespace-nowrap cursor-pointer"
              >
                Restore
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
          className="p-4 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-800/60 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs items-end"
        >
          <label className="space-y-1">
            <span className="block text-[11px] font-semibold text-stone-600 dark:text-stone-300">
              Job title
            </span>
            <input
              type="text"
              value={newRole}
              onChange={(e) => setNewRole(e.target.value)}
              placeholder="e.g. Data Analyst"
              className="w-full px-3 py-2 rounded-lg bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-700 text-stone-900 dark:text-stone-100"
            />
          </label>
          <label className="space-y-1">
            <span className="block text-[11px] font-semibold text-stone-600 dark:text-stone-300">
              Follow-up date
            </span>
            <input
              type="date"
              value={newFollowUp}
              onChange={(e) => setNewFollowUp(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-700 text-stone-900 dark:text-stone-100"
            />
          </label>
          <label className="space-y-1">
            <span className="block text-[11px] font-semibold text-stone-600 dark:text-stone-300">
              Notes
            </span>
            <input
              type="text"
              value={newNotes}
              onChange={(e) => setNewNotes(e.target.value)}
              placeholder="Contact name or reminder"
              className="w-full px-3 py-2 rounded-lg bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-700 text-stone-900 dark:text-stone-100"
            />
          </label>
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
              Add Job{currentContext.companyName.trim() ? ` (${currentContext.companyName.trim()})` : ''}
            </button>
          </div>
        </form>
      )}

      {showAnalytics && applications.length > 0 && <AnalyticsPanel applications={applications} />}

      {applications.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search company, role, or notes…"
              className="flex-1 px-3 py-2 rounded-xl text-xs bg-white/80 dark:bg-stone-900/70 border border-stone-200/80 dark:border-stone-800 text-stone-900 dark:text-stone-100"
            />
            <div
              ref={layoutTabs.containerRef}
              className="relative inline-flex items-center p-1 rounded-xl bg-stone-100/90 dark:bg-zinc-900/80 border border-stone-200/80 dark:border-white/10 self-start sm:self-auto flex-shrink-0"
            >
              <span
                aria-hidden="true"
                style={{
                  transform: `translate3d(${layoutTabs.indicator.left}px, ${layoutTabs.indicator.top}px, 0)`,
                  width: `${layoutTabs.indicator.width}px`,
                  height: `${layoutTabs.indicator.height}px`,
                  opacity: layoutTabs.indicator.ready ? 1 : 0,
                }}
                className={`pointer-events-none absolute top-0 left-0 rounded-lg bg-white dark:bg-zinc-800 shadow-2xs will-change-transform motion-reduce:transition-none ${
                  layoutTabs.indicator.ready
                    ? 'transition-[transform,width,height,opacity] duration-300 ease-[cubic-bezier(0.32,1.12,0.4,1)]'
                    : ''
                }`}
              />
              {(['list', 'board'] as const).map((mode) => (
                <button
                  key={mode}
                  ref={layoutTabs.registerItem(mode)}
                  type="button"
                  onClick={() => setViewLayout(mode)}
                  className={`relative z-10 px-3 py-1 rounded-lg text-[11px] font-semibold capitalize transition-colors duration-200 cursor-pointer ${
                    viewLayout === mode
                      ? 'text-stone-900 dark:text-stone-100'
                      : 'text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200'
                  }`}
                >
                  {mode === 'board' ? 'Board' : 'List'}
                </button>
              ))}
            </div>
          </div>

          {viewLayout === 'list' && (
            <div className="flex flex-wrap items-center gap-1.5">
              {(['All', ...ALL_STATUSES] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`min-h-[34px] px-3 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors ${
                    statusFilter === st
                      ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 shadow-2xs'
                      : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 border border-stone-200/70 dark:border-stone-700/70'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {applications.length > 0 && viewLayout === 'board' ? (
        <div className="flex overflow-x-auto gap-3 pb-3 -mx-1 px-1">
          {ALL_STATUSES.map((colStatus, colIdx) => {
            const q = search.trim().toLowerCase();
            const colItems = applications.filter((a) => {
              if (a.status !== colStatus) return false;
              if (!q) return true;
              return (
                a.companyName.toLowerCase().includes(q) ||
                a.roleTitle.toLowerCase().includes(q) ||
                (a.notes || '').toLowerCase().includes(q)
              );
            });
            return (
              <div
                key={colStatus}
                onDragOver={(e) => e.preventDefault()}
                onDrop={async () => {
                  if (!draggedId) return;
                  const targetApp = applications.find((a) => a.id === draggedId);
                  setDraggedId(null);
                  if (targetApp && targetApp.status !== colStatus) {
                    await onSave({
                      ...targetApp,
                      status: colStatus,
                      updatedAt: new Date().toISOString(),
                    });
                  }
                }}
                className="w-[240px] flex-shrink-0 rounded-2xl liquid-glass-subtle p-3 min-h-[180px]"
              >
                <div className="relative z-10 space-y-2.5">
                <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-stone-200/60 dark:border-white/10">
                  <span className="text-[11px] font-bold uppercase tracking-wider font-mono text-stone-700 dark:text-stone-200">
                    {colStatus}
                  </span>
                  <span className="text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded-full bg-stone-200/80 dark:bg-zinc-800 text-stone-700 dark:text-stone-300">
                    {colItems.length}
                  </span>
                </div>

                {colItems.length === 0 ? (
                  <p className="text-[11px] text-stone-400 text-center py-6 border border-dashed border-stone-300/70 dark:border-zinc-700/70 rounded-xl">
                    No jobs here
                  </p>
                ) : (
                  colItems.map((app) => {
                    const urgency = getFollowUpUrgency(app.followUpDate, app.status);
                    return (
                      <div
                        key={app.id}
                        draggable
                        onDragStart={() => setDraggedId(app.id)}
                        className="p-3 rounded-xl bg-white/90 dark:bg-zinc-900/90 border border-stone-200/80 dark:border-white/10 shadow-2xs space-y-1.5 cursor-grab active:cursor-grabbing"
                      >
                        <div className="flex items-start justify-between gap-1.5">
                          <h4 className="text-xs font-bold text-stone-900 dark:text-stone-100 truncate">
                            {app.companyName}
                          </h4>
                          {typeof app.atsScoreAfter === 'number' && (
                            <span className="text-[9.5px] font-mono tabular-nums px-1.5 py-0.2 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 flex-shrink-0">
                              {app.atsScoreAfter}% match
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-stone-500 dark:text-stone-400 truncate">
                          {app.roleTitle}
                        </p>
                        {urgency && (
                          <span className={`inline-block text-[9.5px] font-mono font-semibold px-1.5 py-0.5 rounded border tabular-nums ${urgency.className}`}>
                            {urgency.label}
                          </span>
                        )}
                        <div className="flex items-center justify-between pt-1 border-t border-stone-100 dark:border-zinc-800">
                          <button
                            type="button"
                            disabled={colIdx === 0}
                            onClick={() =>
                              onSave({
                                ...app,
                                status: ALL_STATUSES[colIdx - 1],
                                updatedAt: new Date().toISOString(),
                              })
                            }
                            aria-label="Move to previous stage"
                            className="text-[11px] font-mono px-1.5 py-0.5 rounded hover:bg-stone-100 dark:hover:bg-zinc-800 disabled:opacity-25"
                          >
                            ←
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(app.id)}
                            aria-label="Delete application"
                            className="text-[10px] text-stone-400 hover:text-red-500 px-1"
                          >
                            ✕
                          </button>
                          <button
                            type="button"
                            disabled={colIdx === ALL_STATUSES.length - 1}
                            onClick={() =>
                              onSave({
                                ...app,
                                status: ALL_STATUSES[colIdx + 1],
                                updatedAt: new Date().toISOString(),
                              })
                            }
                            aria-label="Move to next stage"
                            className="text-[11px] font-mono px-1.5 py-0.5 rounded hover:bg-stone-100 dark:hover:bg-zinc-800 disabled:opacity-25"
                          >
                            →
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
                </div>
              </div>
            );
          })}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-8 px-4 rounded-2xl border border-dashed border-stone-300 dark:border-stone-800 text-xs text-stone-500 dark:text-stone-400">
          {applications.length === 0
            ? 'No jobs saved yet. Click “Add Current Job” to track status, keyword match, and follow-up dates.'
            : 'No jobs match your search or filter.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.map((app) => {
            const urgency = getFollowUpUrgency(app.followUpDate, app.status);
            const isEditing = editingId === app.id;
            return (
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
                      <span className="text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60">
                        {app.atsScoreAfter}% match
                      </span>
                    )}
                    {urgency && (
                      <span className={`text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded border tabular-nums ${urgency.className}`}>
                        {urgency.label}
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
                    onClick={() => (isEditing ? setEditingId(null) : startEdit(app))}
                    className="px-2 py-1 rounded-lg text-[11px] font-semibold text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 border border-stone-200/80 dark:border-stone-700/80"
                  >
                    {isEditing ? 'Close' : 'Edit'}
                  </button>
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

              {isEditing ? (
                <form
                  onSubmit={(e) => handleSaveEdit(app, e)}
                  className="pt-2 border-t border-stone-200/70 dark:border-stone-800 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs"
                >
                  <label className="space-y-1">
                    <span className="block text-[10.5px] font-semibold text-stone-500 dark:text-stone-400">
                      Company
                    </span>
                    <input
                      type="text"
                      value={editCompany}
                      onChange={(e) => setEditCompany(e.target.value)}
                      placeholder="Company name"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-stone-50 dark:bg-stone-950 border border-stone-300 dark:border-stone-700 text-stone-900 dark:text-stone-100"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="block text-[10.5px] font-semibold text-stone-500 dark:text-stone-400">
                      Job title
                    </span>
                    <input
                      type="text"
                      value={editRole}
                      onChange={(e) => setEditRole(e.target.value)}
                      placeholder="e.g. Data Analyst"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-stone-50 dark:bg-stone-950 border border-stone-300 dark:border-stone-700 text-stone-900 dark:text-stone-100"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="block text-[10.5px] font-semibold text-stone-500 dark:text-stone-400">
                      Follow-up date
                    </span>
                    <input
                      type="date"
                      value={editFollowUp}
                      onChange={(e) => setEditFollowUp(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-stone-50 dark:bg-stone-950 border border-stone-300 dark:border-stone-700 text-stone-900 dark:text-stone-100"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="block text-[10.5px] font-semibold text-stone-500 dark:text-stone-400">
                      Notes
                    </span>
                    <input
                      type="text"
                      value={editNotes}
                      onChange={(e) => setEditNotes(e.target.value)}
                      placeholder="Contact name or reminder"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-stone-50 dark:bg-stone-950 border border-stone-300 dark:border-stone-700 text-stone-900 dark:text-stone-100"
                    />
                  </label>
                  <div className="sm:col-span-2 flex justify-end gap-1.5 pt-0.5">
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="px-2.5 py-1 rounded-lg text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-3 py-1 rounded-lg font-semibold bg-amber-500 hover:bg-amber-400 text-stone-950"
                    >
                      Save
                    </button>
                  </div>
                </form>
              ) : (
                <>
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
                </>
              )}
            </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
