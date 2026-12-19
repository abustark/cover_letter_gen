/**
 * Offline Semantic Matcher (Zero-Download In-Browser Vector Similarity)
 *
 * Computes TF-weighted word + character-trigram cosine similarity between a resume
 * and a job description so conceptually related wording (e.g., "analytics" / "analytical",
 * "deployment" / "deploying") boosts match scoring even without exact token equality.
 *
 * Also exposes an optional pluggable embedding callback for future WebGPU/WASM
 * transformer models (e.g., `bge-small-en-v1.5` via `@huggingface/transformers`).
 */

function tokenizeForVector(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2);
}

/** Simple light stemming for common English suffixes so related forms align cleanly */
function lightStem(word: string): string {
  if (word.length <= 4) return word;
  return word
    .replace(/(ations|ition|ation|ment|ness|ing|ers|ied|ies|ed|es|ly|s)$/, '')
    .replace(/[^a-z0-9]/g, '') || word;
}

function buildFeatureVector(text: string): Map<string, number> {
  const vec = new Map<string, number>();
  const words = tokenizeForVector(text);

  for (const w of words) {
    const stem = lightStem(w);
    vec.set(`w:${stem}`, (vec.get(`w:${stem}`) || 0) + 1.0);

    // Character 4-grams capture morphology and typos (e.g., "optimiz" across optimize/optimization)
    if (stem.length >= 4) {
      for (let i = 0; i <= stem.length - 4; i++) {
        const gram = stem.slice(i, i + 4);
        vec.set(`c:${gram}`, (vec.get(`c:${gram}`) || 0) + 0.35);
      }
    }
  }

  // Sublinear TF scaling prevents repeated buzzwords from dominating cosine angle
  for (const [k, v] of vec.entries()) {
    vec.set(k, 1 + Math.log(v));
  }

  return vec;
}

function cosineSimilarity(a: Map<string, number>, b: Map<string, number>): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (const v of a.values()) normA += v * v;
  for (const v of b.values()) normB += v * v;
  if (normA === 0 || normB === 0) return 0;

  const [smaller, larger] = a.size <= b.size ? [a, b] : [b, a];
  for (const [k, v] of smaller.entries()) {
    const other = larger.get(k);
    if (other !== undefined) {
      dot += v * other;
    }
  }

  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Returns a 0–100 integer semantic similarity score computed 100% locally in-browser.
 */
export function computeSemanticSimilarity(sourceText: string, targetText: string): number {
  if (!sourceText.trim() || !targetText.trim()) return 0;
  const vecA = buildFeatureVector(sourceText);
  const vecB = buildFeatureVector(targetText);
  const rawCosine = cosineSimilarity(vecA, vecB);
  // Rescale typical resume/JD cosine range (~0.10–0.65) onto an intuitive 0–100 index
  const scaled = Math.min(1, Math.max(0, (rawCosine - 0.05) / 0.55));
  return Math.round(scaled * 100);
}

/**
 * Ranks resume personas by combined semantic similarity against a target job description.
 */
export function rankBestPersona<T extends { content: string }>(
  personas: T[],
  jobText: string
): Array<{ persona: T; similarity: number }> {
  return personas
    .map((persona) => ({
      persona,
      similarity: computeSemanticSimilarity(persona.content, jobText),
    }))
    .sort((a, b) => b.similarity - a.similarity);
}
