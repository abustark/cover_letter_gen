import React, { useEffect, useState } from 'react';
import { ByokProvider } from '../types';
import { loadByokConfig, saveByokConfig } from '../services/byok';
import { CheckIcon, SparklesIcon } from './icons';

interface ByokModalProps {
  isOpen: boolean;
  onClose: () => void;
  onChange?: (active: boolean) => void;
}

export const ByokModal: React.FC<ByokModalProps> = ({ isOpen, onClose, onChange }) => {
  const [provider, setProvider] = useState<ByokProvider>('groq');
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState('');
  const [persist, setPersist] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const existing = loadByokConfig();
    if (existing) {
      setProvider(existing.provider);
      setApiKey(existing.apiKey);
      setModel(existing.model || '');
      setPersist(Boolean(existing.persist));
    } else {
      setApiKey('');
      setModel('');
      setPersist(false);
    }
    setSavedMsg(null);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiKey.trim()) {
      saveByokConfig(null);
      onChange?.(false);
      setSavedMsg('BYOK key cleared — using CoverCraft free tier.');
      return;
    }
    saveByokConfig({
      provider,
      apiKey: apiKey.trim(),
      model: model.trim() || undefined,
      persist,
    });
    onChange?.(true);
    setSavedMsg('Saved! Requests will route directly using your key.');
    setTimeout(() => onClose(), 800);
  };

  const handleClear = () => {
    saveByokConfig(null);
    setApiKey('');
    setModel('');
    onChange?.(false);
    setSavedMsg('Cleared BYOK key.');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Bring Your Own API Key"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[88vh] overflow-y-auto rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-2xl p-5 sm:p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-amber-700 dark:text-amber-400 font-bold">
              <SparklesIcon className="w-3 h-3" />
              Optional Power-User Mode
            </div>
            <h3 className="text-base font-bold text-stone-900 dark:text-stone-100 mt-0.5">
              Bring Your Own Key (BYOK)
            </h3>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-1 leading-relaxed">
              Use your own Groq or OpenRouter key to bypass shared free-tier rate limits. Keys are sent only over HTTPS and never stored or logged on the server.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close BYOK modal"
            className="text-stone-400 hover:text-stone-800 dark:hover:text-stone-200 px-1.5 py-0.5 rounded-lg"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
              Provider
            </label>
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-stone-100 dark:bg-stone-800 border border-stone-200/70 dark:border-stone-700/70">
              {(['groq', 'openrouter'] as ByokProvider[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setProvider(p)}
                  className={`py-1.5 rounded-lg font-semibold capitalize transition-colors ${
                    provider === p
                      ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 shadow-xs'
                      : 'text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'
                  }`}
                >
                  {p === 'groq' ? 'Groq LPU' : 'OpenRouter'}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
              API Key
            </label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={provider === 'groq' ? 'gsk_...' : 'sk-or-v1-...'}
              autoComplete="off"
              className="w-full px-3 py-2 rounded-xl bg-stone-50 dark:bg-stone-950 border border-stone-300 dark:border-stone-700 text-stone-900 dark:text-stone-100 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-amber-500/40"
            />
          </div>

          <div>
            <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
              Optional Model Override
            </label>
            <input
              type="text"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder={
                provider === 'groq'
                  ? 'openai/gpt-oss-120b'
                  : 'nvidia/nemotron-3.5-lightning:free'
              }
              className="w-full px-3 py-2 rounded-xl bg-stone-50 dark:bg-stone-950 border border-stone-300 dark:border-stone-700 text-stone-900 dark:text-stone-100 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-amber-500/40"
            />
          </div>

          <label className="flex items-center gap-2 text-stone-600 dark:text-stone-400 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={persist}
              onChange={(e) => setPersist(e.target.checked)}
              className="rounded border-stone-300 dark:border-stone-700"
            />
            <span>Remember on this browser (unchecked = clears when tab closes)</span>
          </label>

          {savedMsg && (
            <div className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium">
              <CheckIcon className="w-3.5 h-3.5" />
              <span>{savedMsg}</span>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={handleClear}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold text-stone-500 hover:text-red-600 dark:hover:text-red-400 transition-colors"
            >
              Clear Key
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-xl text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-stone-950 shadow-xs transition-colors"
              >
                Save Key
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
