#!/usr/bin/env node
/**
 * Scheduled & local health check verifying all active Groq and OpenRouter models
 * configured in CoverCraft are still live, accessible, and free/responding cleanly.
 *
 * Usage:
 *   GROQ_API_KEY=... OPENROUTER_API_KEY=... node scripts/check-models.mjs
 */

const GROQ_MODELS = ['openai/gpt-oss-120b', 'qwen/qwen3.8-27b'];
const OPENROUTER_MODELS = [
  'nvidia/nemotron-3.5-lightning:free',
  'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free',
  'openrouter/free',
  'google/gemma-4-26b-a4b-it:free',
  'google/gemma-4-31b-it:free',
];

const TIMEOUT_MS = 15000;

async function probeModel(provider, url, apiKey, model) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const startedAt = Date.now();

  try {
    const payload = {
      model,
      messages: [{ role: 'user', content: 'Reply OK.' }],
      max_tokens: 64,
      stream: false,
    };
    if (provider === 'openrouter' && model.includes('nemotron')) {
      payload.reasoning = { effort: 'none' };
    }

    const headers = {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    };
    if (provider === 'openrouter') {
      headers['HTTP-Referer'] = 'https://coverltr.vercel.app';
      headers['X-Title'] = 'CoverCraft-HealthProbe';
    }

    const res = await fetch(url, {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify(payload),
    });
    const latencyMs = Date.now() - startedAt;

    if (res.status === 429) {
      return { provider, model, ok: true, status: 429, latencyMs, note: 'rate-limited (exists)' };
    }
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      return { provider, model, ok: false, status: res.status, latencyMs, note: body.slice(0, 180) };
    }

    const data = await res.json();
    const text = (data?.choices?.[0]?.message?.content ?? '').trim();
    return { provider, model, ok: true, status: res.status, latencyMs, note: text ? 'ok' : 'empty-content' };
  } catch (err) {
    return {
      provider,
      model,
      ok: false,
      status: 0,
      latencyMs: Date.now() - startedAt,
      note: err instanceof Error ? err.message : String(err),
    };
  } finally {
    clearTimeout(timer);
  }
}

async function main() {
  const groqKey = process.env.GROQ_API_KEY?.trim();
  const orKey = process.env.OPENROUTER_API_KEY?.trim();

  if (!groqKey && !orKey) {
    console.log('No GROQ_API_KEY or OPENROUTER_API_KEY set — skipping live probe.');
    process.exit(0);
  }

  const results = [];
  if (groqKey) {
    for (const m of GROQ_MODELS) {
      results.push(await probeModel('groq', 'https://api.groq.com/openai/v1/chat/completions', groqKey, m));
    }
  }
  if (orKey) {
    for (const m of OPENROUTER_MODELS) {
      results.push(await probeModel('openrouter', 'https://openrouter.ai/api/v1/chat/completions', orKey, m));
    }
  }

  console.table(results);

  const primaryBroken = results.filter((r) => !r.ok && (r.provider === 'groq' || r.model.includes('nemotron-3.5')));
  if (primaryBroken.length > 0) {
    console.error('Primary AI model(s) failed health probe:', primaryBroken);
    process.exit(1);
  }
}

main();
