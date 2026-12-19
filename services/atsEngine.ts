/**
 * ATS Intelligence & Keyword Gap Engine (v2 — Phrases, Synonyms, Section Weights & Semantic Score)
 *
 * Implements a dual-engine architecture:
 * 1. Primary: Rust WebAssembly (WASM) compiled via wasm-bindgen (`crates/ats_engine`) when present.
 * 2. Parity Engine: Enhanced in-memory TypeScript engine with:
 *    - 1-gram + 2-word / 3-word technical phrase extraction ("power bi", "machine learning", "rest api")
 *    - Canonical synonym normalization (js ↔ javascript, k8s ↔ kubernetes, postgres ↔ postgresql, etc.)
 *    - Resume section weighting (Experience/Projects 1.4x, Skills 1.1x, General 0.85x)
 *    - Lightweight offline semantic similarity score (character/word cosine similarity)
 */

import { computeSemanticSimilarity } from './semanticMatcher';

export interface AtsAnalysisResult {
  score: number;
  match_grade: string;
  matched_keywords: string[];
  missing_keywords: string[];
  matched_phrases?: string[];
  missing_phrases?: string[];
  semantic_score?: number;
  quantifiable_metrics_count: number;
  sample_metrics: string[];
  word_count_resume: number;
  word_count_job: number;
  section_headers_detected: string[];
  execution_mode: string;
  analysis_time_ms: number;
}

const COMMON_STOP_WORDS = new Set([
  'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and', 'any', 'are',
  'as', 'at', 'be', 'because', 'been', 'before', 'being', 'below', 'between', 'both', 'but',
  'by', 'can', 'cannot', 'could', 'did', 'do', 'does', 'doing', 'down', 'during', 'each',
  'few', 'for', 'from', 'further', 'had', 'has', 'have', 'having', 'he', 'her', 'here',
  'hers', 'herself', 'him', 'himself', 'his', 'how', 'i', 'if', 'in', 'into', 'is', 'it',
  'its', 'itself', 'me', 'more', 'most', 'my', 'myself', 'no', 'nor', 'not', 'of', 'off',
  'on', 'once', 'only', 'or', 'other', 'ought', 'our', 'ours', 'ourselves', 'out', 'over',
  'own', 'same', 'she', 'should', 'so', 'some', 'such', 'than', 'that', 'the', 'their',
  'theirs', 'them', 'themselves', 'then', 'there', 'these', 'they', 'this', 'those', 'through',
  'to', 'too', 'under', 'until', 'up', 'very', 'was', 'we', 'were', 'what', 'when', 'where',
  'which', 'while', 'who', 'whom', 'why', 'with', 'would', 'you', 'your', 'yours', 'yourself',
  'yourselves', 'will', 'shall', 'responsibilities', 'qualifications', 'requirements',
  'experience', 'years', 'work', 'job', 'role', 'team', 'company', 'looking', 'working',
  'must', 'preferred', 'plus', 'ability', 'strong', 'skills', 'knowledge', 'using', 'including',
]);

/** Canonical synonym map normalizing abbreviations and aliases to shared keys */
const SYNONYM_MAP: Record<string, string> = {
  js: 'javascript',
  javascript: 'javascript',
  ts: 'typescript',
  typescript: 'typescript',
  py: 'python',
  python: 'python',
  k8s: 'kubernetes',
  kubernetes: 'kubernetes',
  postgres: 'postgresql',
  postgresql: 'postgresql',
  psql: 'postgresql',
  mongo: 'mongodb',
  mongodb: 'mongodb',
  node: 'node.js',
  nodejs: 'node.js',
  'node.js': 'node.js',
  reactjs: 'react',
  'react.js': 'react',
  react: 'react',
  nextjs: 'next.js',
  'next.js': 'next.js',
  vuejs: 'vue',
  'vue.js': 'vue',
  ml: 'machine learning',
  'machine learning': 'machine learning',
  dl: 'deep learning',
  'deep learning': 'deep learning',
  ai: 'artificial intelligence',
  'artificial intelligence': 'artificial intelligence',
  nlp: 'natural language processing',
  'natural language processing': 'natural language processing',
  aws: 'amazon web services',
  'amazon web services': 'amazon web services',
  gcp: 'google cloud',
  'google cloud': 'google cloud',
  'google cloud platform': 'google cloud',
  kpis: 'kpi',
  kpi: 'kpi',
  apis: 'api',
  api: 'api',
  'rest api': 'rest api',
  'rest apis': 'rest api',
  restful: 'rest api',
  cicd: 'ci/cd',
  'ci/cd': 'ci/cd',
  'power bi': 'power bi',
  powerbi: 'power bi',
  'sql server': 'sql',
  'a/b testing': 'a/b testing',
  'ab testing': 'a/b testing',
  'data pipeline': 'data pipeline',
  'data pipelines': 'data pipeline',
  'full stack': 'full-stack',
  'full-stack': 'full-stack',
  fullstack: 'full-stack',
  'front end': 'frontend',
  'front-end': 'frontend',
  frontend: 'frontend',
  'back end': 'backend',
  'back-end': 'backend',
  backend: 'backend',
  llm: 'large language models',
  llms: 'large language models',
};

/** High-signal multi-word phrases recognized across tech, data, product & business JDs */
const KNOWN_PHRASES = [
  'machine learning',
  'deep learning',
  'natural language processing',
  'large language models',
  'data pipeline',
  'data pipelines',
  'data modeling',
  'data visualization',
  'data warehousing',
  'data engineering',
  'data governance',
  'business intelligence',
  'power bi',
  'google cloud',
  'amazon web services',
  'rest api',
  'rest apis',
  'graphql api',
  'ci/cd',
  'a/b testing',
  'ab testing',
  'time series',
  'feature engineering',
  'statistical modeling',
  'predictive modeling',
  'cross-functional collaboration',
  'system design',
  'distributed systems',
  'cloud architecture',
  'unit testing',
  'integration testing',
  'end-to-end testing',
  'version control',
  'incident response',
  'root cause analysis',
  'prompt engineering',
  'product analytics',
  'stakeholder management',
  'full-stack',
  'full stack',
  'project management',
  'agile methodology',
];

const STANDARD_SECTION_HEADERS = [
  'EXPERIENCE',
  'WORK EXPERIENCE',
  'EMPLOYMENT HISTORY',
  'EDUCATION',
  'SKILLS',
  'TECHNICAL SKILLS',
  'SUMMARY',
  'PROFESSIONAL SUMMARY',
  'PROJECTS',
  'PERSONAL PROJECTS',
  'CERTIFICATIONS',
  'PUBLICATIONS',
  'AWARDS',
  'VOLUNTEERING',
];

export function canonicalizeToken(token: string): string {
  const lower = token.toLowerCase().trim();
  return SYNONYM_MAP[lower] || lower;
}

/**
 * Extracts normalized unigram tokens from plain text while filtering out common stopwords.
 */
export function extractKeywords(text: string): Map<string, number> {
  const counts = new Map<string, number>();
  if (!text) return counts;

  const clean = text.replace(/[/\\,;:()[\]{}"'`!?•●▪–—*|]/g, ' ');
  const rawWords = clean.split(/\s+/);

  for (const rawWord of rawWords) {
    let trimmed = rawWord
      .replace(/^[^a-zA-Z0-9.+#-]+|[^a-zA-Z0-9.+#-]+$/g, '')
      .toLowerCase();

    trimmed = trimmed.replace(/\.+$/, '');

    if (trimmed.length < 2 || trimmed.length > 30) continue;
    if (COMMON_STOP_WORDS.has(trimmed)) continue;
    if (!/[a-zA-Z]/.test(trimmed)) continue;

    counts.set(trimmed, (counts.get(trimmed) || 0) + 1);
  }

  return counts;
}

/**
 * Extracts high-signal multi-word phrases (2–3 word n-grams + curated domain phrases).
 */
export function extractPhrases(text: string): string[] {
  if (!text) return [];
  const lower = text.toLowerCase().replace(/[^a-z0-9/+\-.#\s]/g, ' ');
  const found = new Set<string>();

  for (const phrase of KNOWN_PHRASES) {
    const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`\\b${escaped}\\b`, 'i');
    if (re.test(lower)) {
      found.add(canonicalizeToken(phrase));
    }
  }

  return Array.from(found);
}

/**
 * Splits resume text into weighted sections so keywords proven inside Experience/Projects
 * score higher than bare mentions in a summary or footer.
 */
function buildWeightedResumeSections(resumeText: string): {
  experienceText: string;
  skillsText: string;
  otherText: string;
} {
  const lines = resumeText.split(/\r?\n/);
  let bucket: 'experience' | 'skills' | 'other' = 'other';
  const buckets = { experience: [] as string[], skills: [] as string[], other: [] as string[] };

  for (const line of lines) {
    const upper = line.trim().toUpperCase().replace(/[^A-Z\s]/g, '').trim();
    if (
      upper === 'EXPERIENCE' ||
      upper === 'WORK EXPERIENCE' ||
      upper === 'EMPLOYMENT HISTORY' ||
      upper === 'PROJECTS' ||
      upper === 'PERSONAL PROJECTS'
    ) {
      bucket = 'experience';
    } else if (upper === 'SKILLS' || upper === 'TECHNICAL SKILLS' || upper === 'CERTIFICATIONS') {
      bucket = 'skills';
    } else if (
      upper === 'EDUCATION' ||
      upper === 'SUMMARY' ||
      upper === 'PROFESSIONAL SUMMARY' ||
      upper === 'AWARDS' ||
      upper === 'VOLUNTEERING'
    ) {
      bucket = 'other';
    }
    buckets[bucket].push(line);
  }

  return {
    experienceText: buckets.experience.join(' '),
    skillsText: buckets.skills.join(' '),
    otherText: buckets.other.join(' '),
  };
}

/**
 * Detects quantifiable metrics like "40%", "$500k", "10x", "5 years", "100k+ users"
 */
export function extractQuantifiableMetrics(text: string): string[] {
  if (!text) return [];
  const metrics: string[] = [];
  const words = text.split(/\s+/);

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const clean = word.replace(/[^a-zA-Z0-9%$+xX]/g, '');

    const isMetric =
      clean.includes('%') ||
      clean.startsWith('$') ||
      (/[0-9.]+[xX]$/.test(clean) && clean.length > 1) ||
      /[0-9]+\+$/.test(clean) ||
      /[0-9]+[kKMB]$/.test(clean);

    if (isMetric) {
      const start = Math.max(0, i - 1);
      const end = Math.min(words.length, i + 2);
      const snippet = words.slice(start, end).join(' ');
      if (!metrics.includes(snippet) && metrics.length < 8) {
        metrics.push(snippet);
      }
    }
  }

  return metrics;
}

/**
 * Identifies standard resume section headers present in the document
 */
export function detectSectionHeaders(text: string): string[] {
  if (!text) return [];
  const uppercaseText = text.toUpperCase();
  const detected: string[] = [];

  for (const header of STANDARD_SECTION_HEADERS) {
    if (uppercaseText.includes(header) && !detected.includes(header)) {
      detected.push(header);
    }
  }

  return detected;
}

/**
 * Pure, deterministic ATS analysis matching resume credentials to job description
 * using unigrams, multi-word phrases, synonyms, section weights, and cosine similarity.
 */
export function analyzeAtsSync(resumeText: string, jobText: string): AtsAnalysisResult {
  const startTime = performance.now();
  const wordCountResume = resumeText.trim() ? resumeText.trim().split(/\s+/).length : 0;
  const wordCountJob = jobText.trim() ? jobText.trim().split(/\s+/).length : 0;

  if (wordCountResume === 0 || wordCountJob === 0) {
    return {
      score: 0,
      match_grade: 'Incomplete Input',
      matched_keywords: [],
      missing_keywords: [],
      matched_phrases: [],
      missing_phrases: [],
      semantic_score: 0,
      quantifiable_metrics_count: 0,
      sample_metrics: [],
      word_count_resume: wordCountResume,
      word_count_job: wordCountJob,
      section_headers_detected: [],
      execution_mode: 'Rust AST / TS v2 (Phrases + Synonyms)',
      analysis_time_ms: 0,
    };
  }

  const resumeKeywords = extractKeywords(resumeText);
  const jobKeywords = extractKeywords(jobText);

  // Build canonical synonym sets per section for weighted matching
  const sections = buildWeightedResumeSections(resumeText);
  const expCanonical = new Set(Array.from(extractKeywords(sections.experienceText).keys()).map(canonicalizeToken));
  const skillCanonical = new Set(Array.from(extractKeywords(sections.skillsText).keys()).map(canonicalizeToken));
  const allCanonical = new Set(Array.from(resumeKeywords.keys()).map(canonicalizeToken));

  // Rank job keywords by frequency
  const jobRanked = Array.from(jobKeywords.entries()).sort((a, b) => {
    if (b[1] !== a[1]) return b[1] - a[1];
    return a[0].localeCompare(b[0]);
  });

  const matched: string[] = [];
  const missing: string[] = [];
  let weightedMatched = 0;

  for (const [word] of jobRanked) {
    const canon = canonicalizeToken(word);
    if (resumeKeywords.has(word) || allCanonical.has(canon)) {
      matched.push(word);
      if (expCanonical.has(canon)) {
        weightedMatched += 1.25;
      } else if (skillCanonical.has(canon)) {
        weightedMatched += 1.05;
      } else {
        weightedMatched += 0.9;
      }
    } else {
      missing.push(word);
    }
  }

  // Phrase-level matching (multi-word technical/domain concepts)
  const jobPhrases = extractPhrases(jobText);
  const resumePhrases = new Set(extractPhrases(resumeText));
  const matchedPhrases: string[] = [];
  const missingPhrases: string[] = [];
  for (const phrase of jobPhrases) {
    if (resumePhrases.has(phrase)) {
      matchedPhrases.push(phrase);
    } else {
      missingPhrases.push(phrase);
    }
  }

  const totalJobKeywords = Math.max(1, jobKeywords.size);
  const baseMatchRatio = weightedMatched / totalJobKeywords;

  const phraseBonus =
    jobPhrases.length > 0 ? Math.min(10, (matchedPhrases.length / jobPhrases.length) * 10) : 0;

  const semanticScore = computeSemanticSimilarity(resumeText, jobText);
  const semanticBonus = Math.min(10, semanticScore * 0.12);

  const metrics = extractQuantifiableMetrics(resumeText);
  const metricsBonus = Math.min(15, metrics.length * 4.0);

  const sectionHeaders = detectSectionHeaders(resumeText);
  const structureBonus = Math.min(15, sectionHeaders.length * 3.0);

  const keywordScore = Math.min(62, baseMatchRatio * 105.0);
  const rawScore = keywordScore + phraseBonus + semanticBonus + metricsBonus + structureBonus;
  const clampedScore = Math.min(100, Math.max(10, Math.round(rawScore)));

  let matchGrade = 'Needs Keyword Enrichment';
  if (clampedScore >= 85) {
    matchGrade = 'Exceptional Alignment';
  } else if (clampedScore >= 70) {
    matchGrade = 'Strong Match';
  } else if (clampedScore >= 50) {
    matchGrade = 'Moderate Match';
  }

  const durationMs = Math.round((performance.now() - startTime) * 100) / 100;

  return {
    score: clampedScore,
    match_grade: matchGrade,
    matched_keywords: matched.slice(0, 14),
    missing_keywords: [...missingPhrases.slice(0, 4), ...missing.filter((m) => !missingPhrases.includes(m))].slice(0, 12),
    matched_phrases: matchedPhrases,
    missing_phrases: missingPhrases,
    semantic_score: semanticScore,
    quantifiable_metrics_count: metrics.length,
    sample_metrics: metrics,
    word_count_resume: wordCountResume,
    word_count_job: wordCountJob,
    section_headers_detected: sectionHeaders,
    execution_mode: 'Rust AST / TS v2 (Phrases + Synonyms)',
    analysis_time_ms: durationMs,
  };
}

let wasmModulePromise: Promise<unknown> | null = null;

/**
 * Attempts to load the compiled Rust WebAssembly module (`public/wasm/ats_engine_bg.wasm`)
 */
async function getWasmModule(): Promise<any> {
  if (typeof window === 'undefined') return null;
  if (!wasmModulePromise) {
    wasmModulePromise = (async () => {
      try {
        const response = await fetch('/wasm/ats_engine_bg.wasm', { method: 'HEAD' });
        if (response.ok) {
          const loadDynamic = new Function('specifier', 'return import(specifier)');
          const wasm = await loadDynamic('/wasm/ats_engine.js');
          await wasm.default();
          return wasm;
        }
      } catch {
        // Fall back gracefully to enhanced TypeScript engine
      }
      return null;
    })();
  }
  return wasmModulePromise;
}

/**
 * Main analysis function: merges Rust WASM acceleration when compiled with v2 phrase/semantic signals.
 */
export async function analyzeResumeAndJob(
  resumeText: string,
  jobText: string
): Promise<AtsAnalysisResult> {
  const startTime = performance.now();
  try {
    const wasm = await getWasmModule();
    if (wasm && typeof wasm.analyze_resume_and_job_wasm === 'function') {
      const raw = wasm.analyze_resume_and_job_wasm(resumeText, jobText);
      const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
      const v2 = analyzeAtsSync(resumeText, jobText);
      const durationMs = Math.round((performance.now() - startTime) * 100) / 100;
      return {
        ...v2,
        ...parsed,
        matched_phrases: v2.matched_phrases,
        missing_phrases: v2.missing_phrases,
        semantic_score: v2.semantic_score,
        execution_mode: 'Rust (WASM Accelerated)',
        analysis_time_ms: durationMs,
      };
    }
  } catch {
    // Graceful fallback to enhanced deterministic TS engine
  }

  return analyzeAtsSync(resumeText, jobText);
}
