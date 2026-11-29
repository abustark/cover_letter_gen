import { GenerationMode, JobDescriptionInputType, Tone } from '../types';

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
  onChunk?: (partialText: string) => void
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
    },
    body: JSON.stringify({
      type: 'generate',
      resume,
      jobDescription: finalJobDescription,
      mode,
      tone,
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
