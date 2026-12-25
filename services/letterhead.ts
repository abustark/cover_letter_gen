import { LetterheadConfig } from '../types';

export const LETTERHEAD_STORAGE_KEY = 'covercraft_letterhead_v1';

export const EMPTY_LETTERHEAD: LetterheadConfig = {
  fullName: '',
  email: '',
  phone: '',
  location: '',
  linkedinUrl: '',
};

let memoryLetterhead: LetterheadConfig | null = null;

export function loadLetterhead(): LetterheadConfig {
  if (memoryLetterhead) return memoryLetterhead;
  if (typeof window === 'undefined') return { ...EMPTY_LETTERHEAD };
  try {
    const raw = localStorage.getItem(LETTERHEAD_STORAGE_KEY);
    if (!raw) return { ...EMPTY_LETTERHEAD };
    const parsed = JSON.parse(raw) as Partial<LetterheadConfig>;
    const cfg: LetterheadConfig = {
      fullName: typeof parsed.fullName === 'string' ? parsed.fullName.trim() : '',
      email: typeof parsed.email === 'string' ? parsed.email.trim() : '',
      phone: typeof parsed.phone === 'string' ? parsed.phone.trim() : '',
      location: typeof parsed.location === 'string' ? parsed.location.trim() : '',
      linkedinUrl: typeof parsed.linkedinUrl === 'string' ? parsed.linkedinUrl.trim() : '',
    };
    memoryLetterhead = cfg;
    return cfg;
  } catch {
    return { ...EMPTY_LETTERHEAD };
  }
}

export function saveLetterhead(config: LetterheadConfig): void {
  const clean: LetterheadConfig = {
    fullName: config.fullName.trim(),
    email: config.email.trim(),
    phone: config.phone.trim(),
    location: config.location.trim(),
    linkedinUrl: config.linkedinUrl.trim(),
  };
  memoryLetterhead = clean;
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LETTERHEAD_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // Memory fallback active
  }
}

export function hasLetterheadContent(config?: LetterheadConfig | null): boolean {
  if (!config) return false;
  return Boolean(
    config.fullName?.trim() ||
      config.email?.trim() ||
      config.phone?.trim() ||
      config.location?.trim() ||
      config.linkedinUrl?.trim()
  );
}

/**
 * Formats contact fields into clean letterhead lines for PDF/DOCX export headers.
 */
export function formatLetterheadLines(config?: LetterheadConfig | null): {
  nameLine: string;
  metaLine: string;
} | null {
  if (!hasLetterheadContent(config) || !config) return null;
  const parts = [config.email, config.phone, config.location, config.linkedinUrl]
    .map((v) => v.trim())
    .filter(Boolean);
  return {
    nameLine: config.fullName.trim(),
    metaLine: parts.join('  ·  '),
  };
}
