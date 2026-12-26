import React, { useEffect, useMemo, useState } from 'react';
import { ResumePersona } from '../types';
import { rankBestPersona } from '../services/semanticMatcher';
import { TrashIcon, CheckIcon, SparklesIcon } from './icons';

interface ResumeVaultModalProps {
  isOpen: boolean;
  onClose: () => void;
  personas: ResumePersona[];
  currentResume: string;
  jobText: string;
  onSavePersona: (persona: ResumePersona) => Promise<void>;
  onDeletePersona: (id: string) => Promise<void>;
  onLoadPersona: (persona: ResumePersona) => void;
}

export const ResumeVaultModal: React.FC<ResumeVaultModalProps> = ({
  isOpen,
  onClose,
  personas,
  currentResume,
  jobText,
  onSavePersona,
  onDeletePersona,
  onLoadPersona,
}) => {
  const [name, setName] = useState('');
  const [roleFocus, setRoleFocus] = useState('');
  const [saving, setSaving] = useState(false);

  const ranked = useMemo(() => {
    if (!jobText.trim()) return personas.map((persona) => ({ persona, similarity: 0 }));
    return rankBestPersona(personas, jobText);
  }, [personas, jobText]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSaveCurrent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentResume.trim() || !name.trim()) return;
    setSaving(true);
    try {
      const id =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `persona-${Date.now()}`;
      await onSavePersona({
        id,
        name: name.trim(),
        roleFocus: roleFocus.trim() || 'General',
        content: currentResume,
        updatedAt: new Date().toISOString(),
      });
      setName('');
      setRoleFocus('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Resume Vault"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 bg-black/45"
      />
      <div
        data-scrolled="true"
        className="relative z-10 w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-3xl liquid-glass p-5 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative z-10 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-amber-700 dark:text-amber-400 font-bold">
              <SparklesIcon className="w-3 h-3" />
              IndexedDB · On This Device
            </div>
            <h3 className="text-base font-bold text-stone-900 dark:text-stone-100 mt-0.5">
              Saved Resumes
            </h3>
            <p className="text-xs text-stone-600 dark:text-stone-300 mt-1">
              Keep versions of your resume (like Data Analyst or Full-Stack). When you add a job description, we highlight the best match.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close resume vault"
            className="text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100 px-1.5 py-0.5 rounded-lg"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSaveCurrent} className="p-3.5 rounded-xl bg-white/45 dark:bg-white/6 border border-black/8 dark:border-white/10 space-y-2.5 text-xs">
          <div className="font-semibold text-stone-800 dark:text-stone-200">
            Save Current Resume
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Label (e.g. Data Analyst)"
              className="px-3 py-2 rounded-lg bg-white/75 dark:bg-stone-950/70 border border-stone-300/80 dark:border-white/12 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
            />
            <input
              type="text"
              value={roleFocus}
              onChange={(e) => setRoleFocus(e.target.value)}
              placeholder="Key skills (e.g. SQL, Python)"
              className="px-3 py-2 rounded-lg bg-white/75 dark:bg-stone-950/70 border border-stone-300/80 dark:border-white/12 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
            />
          </div>
          <button
            type="submit"
            disabled={saving || !currentResume.trim() || !name.trim()}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-stone-950 disabled:opacity-50 transition-colors"
          >
            <CheckIcon className="w-3.5 h-3.5" />
            <span>{currentResume.trim() ? 'Save Resume' : 'Add a resume first'}</span>
          </button>
        </form>

        <div className="space-y-2.5">
          <div className="text-[11px] font-mono uppercase tracking-wider text-stone-500 dark:text-stone-400 font-semibold">
            Saved Resumes ({personas.length})
          </div>
          {ranked.length === 0 ? (
            <p className="text-xs text-stone-600 dark:text-stone-300 py-4 text-center border border-dashed border-stone-300/80 dark:border-white/15 rounded-xl">
              No saved resumes yet. Save the current one above to switch easily between roles.
            </p>
          ) : (
            ranked.map(({ persona, similarity }, idx) => (
              <div
                key={persona.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-xl border border-black/8 dark:border-white/10 bg-white/48 dark:bg-white/6 hover:border-amber-400/70 transition-colors overflow-hidden"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-stone-900 dark:text-stone-100 truncate">
                      {persona.name}
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/6 dark:bg-white/10 text-stone-700 dark:text-stone-200">
                      {persona.roleFocus}
                    </span>
                    {jobText.trim() && (
                      <span
                        className={`text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded ${
                          idx === 0
                            ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/25'
                            : 'bg-black/6 dark:bg-white/10 text-stone-600 dark:text-stone-300'
                        }`}
                      >
                        {idx === 0 ? `Best fit · ${similarity}%` : `${similarity}% match`}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5 truncate">
                    {persona.content.slice(0, 80)}…
                  </p>
                </div>
                <div className="flex items-center justify-end gap-1.5 flex-shrink-0 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => {
                      onLoadPersona(persona);
                      onClose();
                    }}
                    className="flex-1 sm:flex-none px-3 py-1.5 sm:py-1 rounded-lg text-[11px] font-semibold bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 hover:opacity-90"
                  >
                    Use
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeletePersona(persona.id)}
                    aria-label="Delete saved resume"
                    className="p-1.5 rounded-lg text-stone-500 hover:text-red-500 hover:bg-red-500/10"
                  >
                    <TrashIcon className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
        </div>
      </div>
    </div>
  );
};
