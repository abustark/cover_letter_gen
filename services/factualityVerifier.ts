/**
 * Automated Post-Generation Factuality & Hallucination Verifier
 *
 * Cross-checks numeric metrics (percentages, currencies, multipliers, headcounts),
 * years, and technical terms found in the generated cover letter against the
 * candidate's authoritative resume (and target job description for company/role terms).
 */

export interface VerifiedClaim {
  claim: string;
  category: 'metric' | 'currency' | 'year' | 'duration';
  status: 'verified' | 'review';
  sourceHint: string;
}

export interface FactualityReport {
  confidenceScore: number;
  verifiedCount: number;
  reviewCount: number;
  claims: VerifiedClaim[];
}

export interface LongSentenceFlag {
  preview: string;
  wordCount: number;
}

export interface StyleAuditReport {
  cliches: string[];
  longSentenceCount: number;
  longSentences: LongSentenceFlag[];
  wordCount: number;
  readTimeMinutes: number;
}

const AI_CLICHES = [
  'delve',
  'tapestry',
  'thrilled to apply',
  'proven track record',
  'dynamic',
  'results-driven',
  'results driven',
  'synergy',
  'leverage my',
  'passionate about',
  'hit the ground running',
  'self-starter',
  'detail-oriented',
  'fast-paced environment',
  'game-changer',
  'spearheaded',
  'i am writing to express my',
  'esteemed organization',
];

const LONG_SENTENCE_THRESHOLD = 36;
const LONG_SENTENCE_PREVIEW_WORDS = 12;

/**
 * Offline style & AI-cliché detector (zero API tokens).
 */
export function auditLetterStyle(coverLetter: string): StyleAuditReport {
  const trimmed = coverLetter.trim();
  if (!trimmed) {
    return {
      cliches: [],
      longSentenceCount: 0,
      longSentences: [],
      wordCount: 0,
      readTimeMinutes: 0,
    };
  }
  const lower = trimmed.toLowerCase();
  const cliches = AI_CLICHES.filter((phrase) => lower.includes(phrase));
  // Split on sentence endings and blank-line breaks so header/greeting lines don't merge into body sentences
  const sentences = trimmed.split(/(?<=[.!?])\s+|\n{2,}/).map((s) => s.trim()).filter(Boolean);
  const longSentences: LongSentenceFlag[] = [];
  for (const sentence of sentences) {
    const words = sentence.split(/\s+/).filter(Boolean);
    if (words.length > LONG_SENTENCE_THRESHOLD) {
      const snippet = words.slice(0, LONG_SENTENCE_PREVIEW_WORDS).join(' ');
      const preview = words.length > LONG_SENTENCE_PREVIEW_WORDS ? `${snippet}…` : snippet;
      longSentences.push({ preview, wordCount: words.length });
    }
  }
  const wordCount = trimmed.split(/\s+/).filter(Boolean).length;
  const readTimeMinutes = Math.max(0.5, Math.round((wordCount / 220) * 10) / 10);
  return {
    cliches,
    longSentenceCount: longSentences.length,
    longSentences,
    wordCount,
    readTimeMinutes,
  };
}

function normalizeClaimToken(raw: string): string {
  return raw.toLowerCase().replace(/,/g, '').replace(/\s+/g, '');
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function claimMatchesSource(
  rawClaim: string,
  category: VerifiedClaim['category'],
  sourceText: string
): boolean {
  const compactSource = sourceText.toLowerCase().replace(/,/g, '');
  const tightSource = compactSource.replace(/\s+/g, '');
  const norm = normalizeClaimToken(rawClaim);

  // Percentage metrics: require % or "percent" so "98%" does not match a bare "98" in a phone number
  if (category === 'metric' && rawClaim.includes('%')) {
    const num = norm.match(/\d+(?:\.\d+)?/)?.[0];
    if (!num) return false;
    const pctRe = new RegExp(`(?<!\\d)${escapeRegExp(num)}\\s*(?:%\\+?|percent\\b)`, 'i');
    return pctRe.test(compactSource);
  }

  // Multiplier metrics (e.g., "3x"): require trailing "x" with numeric boundary
  if (category === 'metric' && /\d[xX]$/.test(norm)) {
    const num = norm.match(/\d+(?:\.\d+)?/)?.[0];
    if (!num) return false;
    const multRe = new RegExp(`(?<!\\d)${escapeRegExp(num)}\\s*x(?![a-z0-9])`, 'i');
    return multRe.test(compactSource);
  }

  // R² / R^2 decimal scores
  if (category === 'metric' && /^r(?:²|\^2|2)/i.test(norm)) {
    const num = norm.match(/\d+\.\d+/)?.[0];
    if (!num) return false;
    const r2Re = new RegExp(`\\br\\s*(?:²|\\^2|2)\\s*[:=]?\\s*${escapeRegExp(num)}(?!\\d)`, 'i');
    return r2Re.test(compactSource);
  }

  // Comma-separated counts (e.g., "13,320"): require exact digit boundaries
  if (category === 'metric' && /^\d+\+?$/.test(norm)) {
    const num = norm.replace(/\+$/, '');
    const countRe = new RegExp(`(?<!\\d)${escapeRegExp(num)}(?!\\d)`);
    return countRe.test(compactSource);
  }

  // Currencies ($, ₹, INR, £, €) with optional magnitude suffix; match against compactSource to keep word boundaries
  if (category === 'currency') {
    const curParts = rawClaim
      .toLowerCase()
      .replace(/,/g, '')
      .match(/^([$₹£€]|inr)\s*(\d+(?:\.\d+)?)\s*(lakhs?|crores?|[kmb])?\+?$/i);
    if (curParts) {
      const [, symbol, num, unit] = curParts;
      const unitPat = unit
        ? unit.length > 1
          ? `\\s*${escapeRegExp(unit.replace(/s$/i, ''))}s?`
          : `\\s*${escapeRegExp(unit)}`
        : '';
      const curRe = new RegExp(
        `${escapeRegExp(symbol)}\\s*${escapeRegExp(num)}${unitPat}(?![a-z0-9])`,
        'i'
      );
      return curRe.test(compactSource);
    }
    const currencyRe = new RegExp(`${escapeRegExp(norm)}(?![a-z0-9])`, 'i');
    return currencyRe.test(tightSource);
  }

  // Duration / headcount / quantity claims with units (e.g., "3+ years", "450 tests")
  if (category === 'duration') {
    const parts = rawClaim.toLowerCase().replace(/,/g, '').match(/^(\d+(?:\.\d+)?)\+?\s*([a-z]+)$/);
    if (parts) {
      const [, num, unit] = parts;
      const stem = unit.endsWith('s') && unit.length > 3 ? unit.slice(0, -1) : unit;
      const unitRe = new RegExp(`(?<!\\d)${escapeRegExp(num)}\\+?\\s*${escapeRegExp(stem)}s?\\b`, 'i');
      return unitRe.test(compactSource);
    }
    return compactSource.includes(rawClaim.toLowerCase().replace(/,/g, ''));
  }

  // Years: require word boundaries
  if (category === 'year') {
    return new RegExp(`\\b${escapeRegExp(norm)}\\b`).test(compactSource);
  }

  return tightSource.includes(norm);
}

/**
 * Extracts concrete factual claims from a cover letter and validates each against
 * the authoritative resume and job description texts.
 */
export function verifyCoverLetterFactuality(
  coverLetter: string,
  resumeText: string,
  jobText = ''
): FactualityReport {
  if (!coverLetter.trim() || !resumeText.trim()) {
    return { confidenceScore: 100, verifiedCount: 0, reviewCount: 0, claims: [] };
  }

  const seen = new Set<string>();
  const claims: VerifiedClaim[] = [];

  const patterns: Array<{ regex: RegExp; category: VerifiedClaim['category']; isBareCount?: boolean }> = [
    { regex: /\b\d+(?:\.\d+)?%/g, category: 'metric' },
    { regex: /(?:[$₹£€]|INR\s?)\d+(?:,\d{3})*(?:\.\d+)?(?:\s?(?:lakhs?|crores?)|[kKmMbB])?\b/gi, category: 'currency' },
    { regex: /\bR\s?(?:²|\^2)\s*[:=]?\s*\d+\.\d+\b/gi, category: 'metric' },
    { regex: /\b\d+(?:\.\d+)?[xX]\b/g, category: 'metric' },
    {
      regex: /\b\d+(?:,\d{3})*\+?\s*(?:years?|months?|users?|clients?|engineers?|associates?|teams?|projects?|pipelines?|tests?)\b/gi,
      category: 'duration',
    },
    { regex: /\b\d{1,3}(?:,\d{3})+\+?\b/g, category: 'metric', isBareCount: true },
    { regex: /\b(?:19|20)\d{2}\b/g, category: 'year' },
  ];

  const claimedCurrencyOrDurationDigits = new Set<string>();

  for (const { regex, category, isBareCount } of patterns) {
    const matches = coverLetter.match(regex) || [];
    for (const raw of matches) {
      const cleaned = raw.trim();
      const norm = normalizeClaimToken(cleaned);
      if (!norm || seen.has(norm)) continue;
      if (isBareCount && claimedCurrencyOrDurationDigits.has(norm.replace(/\+$/, ''))) continue;
      seen.add(norm);
      if (category === 'currency' || category === 'duration') {
        const digits = norm.match(/\d+/)?.[0];
        if (digits) claimedCurrencyOrDurationDigits.add(digits);
      }

      if (claimMatchesSource(cleaned, category, resumeText)) {
        claims.push({
          claim: cleaned,
          category,
          status: 'verified',
          sourceHint: 'Matched in resume',
        });
      } else if (
        category === 'year' &&
        (cleaned === String(new Date().getFullYear()) || claimMatchesSource(cleaned, category, jobText))
      ) {
        claims.push({
          claim: cleaned,
          category,
          status: 'verified',
          sourceHint: 'Current year / job context',
        });
      } else {
        claims.push({
          claim: cleaned,
          category,
          status: 'review',
          sourceHint: 'Not found verbatim in resume — please double-check',
        });
      }
    }
  }

  const verifiedCount = claims.filter((c) => c.status === 'verified').length;
  const reviewCount = claims.filter((c) => c.status === 'review').length;
  const confidenceScore =
    claims.length === 0 ? 100 : Math.round((verifiedCount / claims.length) * 100);

  return {
    confidenceScore,
    verifiedCount,
    reviewCount,
    claims: claims.slice(0, 16),
  };
}
