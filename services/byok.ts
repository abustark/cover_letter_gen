/**
 * Optional BYOK (Bring Your Own Key) Storage Helper
 *
 * Lets power users supply their own Groq or OpenRouter API key to bypass shared
 * free-tier rate limits. By default keys live in sessionStorage (cleared when the
 * tab closes) or memory; localStorage is strictly opt-in.
 */

import { ByokConfig } from '../types';

const BYOK_SESSION_KEY = 'covercraft_byok_session';
const BYOK_LOCAL_KEY = 'covercraft_byok_local';

let memoryConfig: ByokConfig | null = null;

export function loadByokConfig(): ByokConfig | null {
  if (memoryConfig?.apiKey) return memoryConfig;
  if (typeof window === 'undefined') return null;

  try {
    const raw =
      sessionStorage.getItem(BYOK_SESSION_KEY) || localStorage.getItem(BYOK_LOCAL_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ByokConfig;
    if (
      parsed &&
      (parsed.provider === 'groq' || parsed.provider === 'openrouter') &&
      typeof parsed.apiKey === 'string' &&
      parsed.apiKey.trim().length > 10
    ) {
      memoryConfig = parsed;
      return parsed;
    }
  } catch {
    // Ignore corrupted storage
  }
  return null;
}

export function saveByokConfig(config: ByokConfig | null): void {
  memoryConfig = config && config.apiKey.trim() ? { ...config, apiKey: config.apiKey.trim() } : null;
  if (typeof window === 'undefined') return;

  try {
    sessionStorage.removeItem(BYOK_SESSION_KEY);
    localStorage.removeItem(BYOK_LOCAL_KEY);
    if (memoryConfig) {
      const target = memoryConfig.persist ? localStorage : sessionStorage;
      const key = memoryConfig.persist ? BYOK_LOCAL_KEY : BYOK_SESSION_KEY;
      target.setItem(key, JSON.stringify(memoryConfig));
    }
  } catch {
    // Memory fallback active
  }
}

export function buildByokHeaders(): Record<string, string> {
  const cfg = loadByokConfig();
  if (!cfg?.apiKey) return {};
  const headers: Record<string, string> = {
    'X-BYOK-Provider': cfg.provider,
    'X-BYOK-Key': cfg.apiKey,
  };
  if (cfg.model?.trim()) {
    headers['X-BYOK-Model'] = cfg.model.trim();
  }
  return headers;
}
