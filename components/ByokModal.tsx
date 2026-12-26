import React, { useEffect, useState } from 'react';
import { ByokProvider } from '../types';
import { loadByokConfig, saveByokConfig } from '../services/byok';
import { CheckIcon } from './icons';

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
      setSavedMsg('Key cleared — using the default free option.');
      return;
    }
    saveByokConfig({
      provider,
      apiKey: apiKey.trim(),
      model: model.trim() || undefined,
      persist,
    });
    onChange?.(true);
    setSavedMsg('Saved! Your requests will use this key.');
    setTimeout(() => onClose(), 800);
  };

  const handleClear = () => {
    saveByokConfig(null);
    setApiKey('');
    setModel('');
    onChange?.(false);
    setSavedMsg('Key cleared.');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Custom API Key"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 bg-black/45"
      />
      <div
        data-scrolled="true"
        className="relative z-10 w-full max-w-md max-h-[88vh] overflow-y-auto rounded-3xl liquid-glass p-5 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative z-10 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-amber-700 dark:text-amber-400 font-bold mb-0.5">
              Optional · BYOK
            </div>
            <h3 className="text-base font-bold text-stone-900 dark:text-stone-100">
              Use Your Own API Key
            </h3>
            <p className="text-xs text-stone-600 dark:text-stone-300 mt-1 leading-relaxed">
              Add your own Groq or OpenRouter key to skip shared limits. Your key is sent securely with each request and never saved on our server.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close API key popup"
            className="text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100 px-1.5 py-0.5 rounded-lg"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-semibold text-stone-700 dark:text-stone-200 mb-1.5">
              Provider
            </label>
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-white/40 dark:bg-white/8 border border-black/8 dark:border-white/10">
              {(['groq', 'openrouter'] as ByokProvider[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setProvider(p)}
                  className={`py-1.5 rounded-lg font-semibold transition-colors ${
                    provider === p
                      ? 'bg-white/90 dark:bg-stone-900/90 text-stone-900 dark:text-stone-100 shadow-xs'
                      : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
                  }`}
                >
                  {p === 'groq' ? 'Groq' : 'OpenRouter'}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block font-semibold text-stone-700 dark:text-stone-200 mb-1.5">
              API Key
            </label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={provider === 'groq' ? 'gsk_...' : 'sk-or-v1-...'}
              autoComplete="off"
              className="w-full px-3 py-2 rounded-xl bg-white/70 dark:bg-stone-950/70 border border-stone-300/80 dark:border-white/12 text-stone-900 dark:text-stone-100 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-amber-500/40"
            />
          </div>

          <div>
            <label className="block font-semibold text-stone-700 dark:text-stone-200 mb-1.5">
              Model (optional)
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
              className="w-full px-3 py-2 rounded-xl bg-white/70 dark:bg-stone-950/70 border border-stone-300/80 dark:border-white/12 text-stone-900 dark:text-stone-100 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-amber-500/40"
            />
          </div>

          <label className="flex items-center gap-2 text-stone-600 dark:text-stone-300 cursor-pointer select-none">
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
              className="px-3 py-1.5 rounded-xl text-xs font-semibold text-stone-600 dark:text-stone-300 hover:text-red-600 dark:hover:text-red-400 transition-colors"
            >
              Clear Key
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-white/45 dark:hover:bg-white/10"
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
    </div>
  );
};
