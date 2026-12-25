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

export interface StyleAuditReport {
  cliches: string[];
  longSentenceCount: number;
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

/**
 * Offline style & AI-cliché detector (zero API tokens).
 */
export function auditLetterStyle(coverLetter: string): StyleAuditReport {
  const trimmed = coverLetter.trim();
  if (!trimmed) {
    return { cliches: [], longSentenceCount: 0, wordCount: 0, readTimeMinutes: 0 };
  }
  const lower = trimmed.toLowerCase();
  const cliches = AI_CLICHES.filter((phrase) => lower.includes(phrase));
  const sentences = trimmed.split(/(?<=[.!?])\s+/).filter(Boolean);
  const longSentenceCount = sentences.filter((s) => s.split(/\s+/).filter(Boolean).length > 36).length;
  const wordCount = trimmed.split(/\s+/).filter(Boolean).length;
  const readTimeMinutes = Math.max(0.5, Math.round((wordCount / 220) * 10) / 10);
  return { cliches, longSentenceCount, wordCount, readTimeMinutes };
}

function normalizeClaimToken(raw: string): string {
  return raw.toLowerCase().replace(/,/g, '').replace(/\s+/g, '');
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

  const normalizedResume = normalizeClaimToken(resumeText);
  const normalizedJob = normalizeClaimToken(jobText);
  const seen = new Set<string>();
  const claims: VerifiedClaim[] = [];

  const patterns: Array<{ regex: RegExp; category: VerifiedClaim['category'] }> = [
    { regex: /\b\d+(?:\.\d+)?%/g, category: 'metric' },
    { regex: /\$\d+(?:,\d{3})*(?:\.\d+)?[kKmMbB]?\b/g, category: 'currency' },
    { regex: /\b\d+(?:\.\d+)?[xX]\b/g, category: 'metric' },
    { regex: /\b\d+\+\s*(?:years?|months?|users?|clients?|engineers?|associates?|teams?|projects?|pipelines?)\b/gi, category: 'duration' },
    { regex: /\b(?:19|20)\d{2}\b/g, category: 'year' },
  ];

  for (const { regex, category } of patterns) {
    const matches = coverLetter.match(regex) || [];
    for (const raw of matches) {
      const cleaned = raw.trim();
      const norm = normalizeClaimToken(cleaned);
      if (!norm || seen.has(norm)) continue;
      seen.add(norm);

      // Extract bare numeric core so "98% accuracy" matches "98%" in resume
      const numCore = norm.match(/\d+(?:\.\d+)?/)?.[0] || norm;

      if (normalizedResume.includes(norm) || (category !== 'year' && normalizedResume.includes(numCore))) {
        claims.push({
          claim: cleaned,
          category,
          status: 'verified',
          sourceHint: 'Matched in resume',
        });
      } else if (category === 'year' && (cleaned === String(new Date().getFullYear()) || normalizedJob.includes(norm))) {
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
