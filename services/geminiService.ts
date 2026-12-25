import {
  BulletAngleSuggestion,
  CoverLetterLength,
  GenerationMode,
  JobDescriptionInputType,
  OutreachFormat,
  RewriteAction,
  Tone,
} from '../types';
import { buildByokHeaders } from './byok';
import type { InterviewQuestion } from './interviewPrepService';

export interface GenerationResult {
  text: string;
  provider?: string;
  model?: string;
  durationMs?: number;
}

interface OpenRouterApiResponse {
  text?: string;
  provider?: string;
  model?: string;
  durationMs?: number;
  error?: string;
}

interface FetchUrlApiResponse {
  text?: string;
  url?: string;
  error?: string;
}

/**
 * Fetch and extract readable job description from a URL via the secure server proxy.
 * The server handles SSRF prevention, redirect validation, and CORS bypassing.
 */
export const fetchJobDescriptionFromUrl = async (
  url: string,
  token: string
): Promise<string> => {
  if (!token) {
    throw new Error('Please sign in with Google to read job postings from URLs.');
  }

  try {
    const res = await fetch('/api/fetch-url', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ url }),
    });

    const data = (await res.json().catch(() => null)) as FetchUrlApiResponse | null;

    if (!res.ok) {
      if (res.status === 401) {
        throw new Error('Your session has expired. Please sign in again with Google.');
      }
      if (res.status === 429) {
        throw new Error(data?.error || 'URL fetch rate limit reached. Please wait a few minutes.');
      }
      throw new Error(data?.error || `Could not read the job description from that URL (${res.status}).`);
    }

    if (!data?.text) {
      throw new Error('No readable text content found at the provided URL.');
    }

    return data.text;
  } catch (err) {
    if (err instanceof Error) {
      throw err;
    }
    throw new Error('Could not read the job description from that URL. Please paste the text directly.');
  }
};

/**
 * Generate a tailored cover letter via the server-controlled AI proxy.
 * Prompts, model allowlists, and factuality constraints are enforced server-side.
 */
export const generateCoverLetter = async (
  resume: string,
  jobInput: { type: JobDescriptionInputType; value: string },
  mode: GenerationMode,
  tone: Tone,
  token: string,
  companyName?: string,
  customInstructions?: string,
  onChunk?: (partialText: string) => void,
  length: CoverLetterLength = 'standard'
): Promise<GenerationResult> => {
  if (!token) {
    throw new Error('Please sign in with Google to generate your cover letter.');
  }

  let finalJobDescription = jobInput.value;
  let jobUrl: string | undefined;

  if (jobInput.type === JobDescriptionInputType.Url) {
    jobUrl = jobInput.value;
    finalJobDescription = await fetchJobDescriptionFromUrl(jobInput.value, token);
  }

  const wantsStream = typeof onChunk === 'function';
  const response = await fetch('/api/openrouter', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...buildByokHeaders(),
    },
    body: JSON.stringify({
      type: 'generate',
      resume,
      jobDescription: finalJobDescription,
      mode,
      tone,
      length,
      companyName: companyName?.trim() || undefined,
      jobUrl,
      customInstructions: customInstructions?.trim() || undefined,
      stream: wantsStream,
    }),
  });

  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as OpenRouterApiResponse | null;
    if (response.status === 401) {
      throw new Error('Your session has expired. Please sign in again with Google.');
    }
    if (response.status === 429) {
      throw new Error(data?.error || 'Generation rate limit reached. Please wait a few moments.');
    }
    throw new Error(data?.error || `Cover letter generation failed (${response.status}).`);
  }

  const contentType = response.headers.get('content-type') || '';
  if (wantsStream && contentType.includes('text/event-stream') && response.body) {
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let accumulated = '';
    let provider: string | undefined;
    let model: string | undefined;
    let durationMs: number | undefined;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line.startsWith('data:')) continue;
        const payloadStr = line.slice(5).trim();
        if (!payloadStr || payloadStr === '[DONE]') continue;
        try {
          const parsed = JSON.parse(payloadStr) as {
            meta?: { provider?: string; model?: string };
            delta?: string;
            done?: boolean;
            provider?: string;
            model?: string;
            durationMs?: number;
            error?: string;
          };
          if (parsed.error) {
            throw new Error(parsed.error);
          }
          if (parsed.meta) {
            provider = parsed.meta.provider;
            model = parsed.meta.model;
          }
          if (typeof parsed.delta === 'string' && parsed.delta.length > 0) {
            accumulated += parsed.delta;
            onChunk(accumulated);
          }
          if (parsed.done) {
            provider = parsed.provider ?? provider;
            model = parsed.model ?? model;
            durationMs = parsed.durationMs;
          }
        } catch (parseErr) {
          if (parseErr instanceof Error && parseErr.message && !parseErr.message.includes('JSON')) {
            throw parseErr;
          }
        }
      }
    }

    const finalText = accumulated.trim();
    if (!finalText) {
      throw new Error('The AI service returned an empty stream. Please try again.');
    }

    return { text: finalText, provider, model, durationMs };
  }

  const data = (await response.json().catch(() => null)) as OpenRouterApiResponse | null;
  const content = data?.text;
  if (!content) {
    throw new Error('The AI service returned an empty response. Please try again.');
  }

  return {
    text: content,
    provider: data?.provider,
    model: data?.model,
    durationMs: data?.durationMs,
  };
};

/**
 * Reformat raw resume text into structured sections via the server proxy.
 */
export const formatResumeText = async (rawText: string, token: string): Promise<string> => {
  if (!rawText.trim()) {
    return '';
  }

  if (!token) {
    throw new Error('Please sign in with Google to use AI Auto-Format.');
  }

  const response = await fetch('/api/openrouter', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...buildByokHeaders(),
    },
    body: JSON.stringify({
      type: 'format',
      rawText,
    }),
  });

  const data = (await response.json().catch(() => null)) as OpenRouterApiResponse | null;

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Your session has expired. Please sign in again with Google.');
    }
    if (response.status === 429) {
      throw new Error(data?.error || 'Rate limit reached. Please wait a moment.');
    }
    throw new Error(data?.error || `Resume formatting failed (${response.status}).`);
  }

  const content = data?.text?.trim();
  if (!content) {
    throw new Error('The AI formatting service returned an empty response.');
  }

  return content;
};

/**
 * Synthesize one tailored, factually grounded resume bullet for a missing ATS keyword.
 */
export const suggestKeywordBullet = async (
  keyword: string,
  resume: string,
  jobDescription: string,
  token: string
): Promise<string> => {
  if (!keyword.trim() || !resume.trim()) {
    throw new Error('Keyword and resume text are required.');
  }
  if (!token) {
    throw new Error('Please sign in with Google to use AI bullet synthesis.');
  }

  const response = await fetch('/api/openrouter', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...buildByokHeaders(),
    },
    body: JSON.stringify({
      type: 'suggest-bullet',
      keyword: keyword.trim(),
      resume,
      jobDescription,
    }),
  });

  const data = (await response.json().catch(() => null)) as OpenRouterApiResponse | null;
  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Session expired. Please sign in again.');
    }
    if (response.status === 429) {
      throw new Error(data?.error || 'Rate limit reached. Try cycling local styles.');
    }
    throw new Error(data?.error || `AI suggestion failed (${response.status}).`);
  }

  const raw = (data?.text || '').trim().replace(/^[-•*]\s+/, '').replace(/^["']|["']$/g, '').trim();
  if (!raw) {
    throw new Error('Empty AI suggestion returned.');
  }
  return raw.endsWith('.') ? raw : `${raw}.`;
};

function stripJsonFence(raw: string): string {
  return raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/```$/i, '').trim();
}

/**
 * Generate 3 distinct resume bullet angles (Impact & Metrics, Technical Depth, Leadership)
 * in a single fast request for a missing ATS keyword.
 */
export const suggestKeywordBullets3Angles = async (
  keyword: string,
  resume: string,
  jobDescription: string,
  token: string
): Promise<BulletAngleSuggestion[]> => {
  if (!keyword.trim() || !resume.trim()) {
    throw new Error('Keyword and resume text are required.');
  }
  if (!token) {
    throw new Error('Please sign in with Google to use AI bullet synthesis.');
  }

  const response = await fetch('/api/openrouter', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...buildByokHeaders(),
    },
    body: JSON.stringify({
      type: 'suggest-bullet',
      keyword: keyword.trim(),
      resume,
      jobDescription,
      multi: true,
    }),
  });

  const data = (await response.json().catch(() => null)) as OpenRouterApiResponse | null;
  if (!response.ok || !data?.text) {
    throw new Error(data?.error || `AI multi-angle suggestion failed (${response.status}).`);
  }

  const parsed = JSON.parse(stripJsonFence(data.text)) as Array<{ angle?: string; text?: string }>;
  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error('Invalid multi-angle response format.');
  }
  const allowed: BulletAngleSuggestion['angle'][] = [
    'Impact & Metrics',
    'Technical Depth',
    'Leadership & Ownership',
  ];
  return parsed.slice(0, 3).map((item, idx) => {
    const clean = (item.text || '').trim().replace(/^[-•*]\s+/, '').replace(/^["']|["']$/g, '').trim();
    return {
      angle: (allowed.includes(item.angle as any) ? item.angle : allowed[idx]) as BulletAngleSuggestion['angle'],
      text: clean.endsWith('.') ? clean : `${clean}.`,
    };
  });
};

/**
 * Rewrite a highlighted passage in-place (shorten, punchier, quantify, formal, warm).
 */
export const rewriteSelectedText = async (
  selection: string,
  action: RewriteAction,
  resume: string,
  token: string
): Promise<string> => {
  if (!selection.trim()) throw new Error('Select text to rewrite.');
  if (!token) throw new Error('Please sign in with Google to use AI rewrite.');

  const response = await fetch('/api/openrouter', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...buildByokHeaders(),
    },
    body: JSON.stringify({ type: 'rewrite', selection: selection.trim(), action, resume }),
  });

  const data = (await response.json().catch(() => null)) as OpenRouterApiResponse | null;
  if (!response.ok || !data?.text?.trim()) {
    throw new Error(data?.error || `Rewrite failed (${response.status}).`);
  }
  return data.text.trim();
};

/**
 * Generate 5 AI-powered interview questions with STAR talking points grounded in resume & JD.
 */
export const generateAiInterviewQuestions = async (
  resume: string,
  jobDescription: string,
  companyName: string,
  token: string
): Promise<InterviewQuestion[]> => {
  if (!token) throw new Error('Please sign in with Google to run AI Interview Coach.');

  const response = await fetch('/api/openrouter', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...buildByokHeaders(),
    },
    body: JSON.stringify({
      type: 'interview-prep',
      resume,
      jobDescription,
      companyName: companyName?.trim() || undefined,
    }),
  });

  const data = (await response.json().catch(() => null)) as OpenRouterApiResponse | null;
  if (!response.ok || !data?.text) {
    throw new Error(data?.error || `AI Interview Coach failed (${response.status}).`);
  }

  const parsed = JSON.parse(stripJsonFence(data.text)) as InterviewQuestion[];
  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error('Could not parse AI interview questions.');
  }
  return parsed.slice(0, 5);
};

/**
 * Generate companion outreach formats (LinkedIn DM, Cold Email, Short Answer, Thank-You Email).
 */
export const generateOutreachDraft = async (
  format: Exclude<OutreachFormat, 'cover-letter'>,
  resume: string,
  jobDescription: string,
  companyName: string,
  tone: Tone,
  token: string
): Promise<string> => {
  if (!token) throw new Error('Please sign in with Google to generate outreach copy.');

  const response = await fetch('/api/openrouter', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...buildByokHeaders(),
    },
    body: JSON.stringify({
      type: 'outreach',
      format,
      resume,
      jobDescription,
      companyName: companyName?.trim() || undefined,
      tone,
    }),
  });

  const data = (await response.json().catch(() => null)) as OpenRouterApiResponse | null;
  if (!response.ok || !data?.text?.trim()) {
    throw new Error(data?.error || `Outreach generation failed (${response.status}).`);
  }
  return data.text.trim();
};
