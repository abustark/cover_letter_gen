/**
 * Lightweight Structured Telemetry Logger (Privacy-Safe)
 *
 * Logs provider routing, latency, failover attempts, and HTTP status codes as structured JSON.
 * NEVER logs candidate resumes, job descriptions, cover letters, API keys, or OAuth tokens.
 */

export interface AiTelemetryEvent {
  event: 'ai_request' | 'ai_failover' | 'ai_error' | 'url_fetch';
  requestType?: string;
  provider?: string;
  model?: string;
  status?: number;
  durationMs?: number;
  attempts?: number;
  byok?: boolean;
  errorCode?: string;
}

export function logTelemetry(event: AiTelemetryEvent): void {
  const payload = {
    ts: new Date().toISOString(),
    service: 'covercraft-api',
    ...event,
  };

  if (event.event === 'ai_error') {
    console.error(JSON.stringify(payload));
  } else {
    console.info(JSON.stringify(payload));
  }

  // Optional Axiom log ingest when configured in Vercel environment
  const axiomToken = process.env.AXIOM_TOKEN?.trim();
  const axiomDataset = process.env.AXIOM_DATASET?.trim();
  if (axiomToken && axiomDataset) {
    fetch(`https://api.axiom.co/v1/datasets/${encodeURIComponent(axiomDataset)}/ingest`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${axiomToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify([payload]),
    }).catch(() => {
      // Never block or fail user requests on telemetry delivery
    });
  }
}
