/**
 * Optional Cloud Sync Adapter (Supabase Postgres + RLS)
 *
 * CoverCraft remains 100% local-first by default. When a user/owner sets
 * `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, this adapter enables opt-in
 * push/pull backup of application tracker records and resume personas.
 * See `docs/supabase-schema.sql` for the exact table + RLS policy DDL.
 */

import { ApplicationRecord, ResumePersona } from '../types';

const SUPABASE_URL = (import.meta.env?.VITE_SUPABASE_URL as string | undefined)?.trim();
const SUPABASE_ANON_KEY = (import.meta.env?.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();

export function isCloudSyncConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

export interface SyncPayload {
  applications: ApplicationRecord[];
  personas: ResumePersona[];
}

export async function pushToCloudSync(
  userSub: string,
  payload: SyncPayload,
  authJwt?: string
): Promise<{ ok: boolean; message: string }> {
  if (!isCloudSyncConfigured()) {
    return {
      ok: false,
      message:
        'Cloud sync is optional and not configured yet (set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY).',
    };
  }

  try {
    // Prefer a verified Supabase JWT when provided so Postgres RLS evaluates auth.uid() / JWT sub
    const bearer = authJwt?.trim() || SUPABASE_ANON_KEY!;
    const res = await fetch(`${SUPABASE_URL}/rest/v1/covercraft_sync_snapshots`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_ANON_KEY!,
        Authorization: `Bearer ${bearer}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates',
      },
      body: JSON.stringify({
        user_sub: userSub,
        applications_json: payload.applications,
        personas_json: payload.personas,
        updated_at: new Date().toISOString(),
      }),
    });

    if (!res.ok) {
      return { ok: false, message: `Cloud sync failed (${res.status}). Check Supabase RLS policies.` };
    }
    return { ok: true, message: 'Synced applications and resume vault to cloud.' };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : 'Cloud sync network error.' };
  }
}

export async function pullFromCloudSync(
  userSub: string,
  authJwt?: string
): Promise<{ ok: boolean; data?: SyncPayload; message: string }> {
  if (!isCloudSyncConfigured()) {
    return {
      ok: false,
      message: 'Cloud sync is not configured (set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY).',
    };
  }

  try {
    const bearer = authJwt?.trim() || SUPABASE_ANON_KEY!;
    const url = `${SUPABASE_URL}/rest/v1/covercraft_sync_snapshots?user_sub=eq.${encodeURIComponent(
      userSub
    )}&select=applications_json,personas_json`;
    const res = await fetch(url, {
      headers: {
        apikey: SUPABASE_ANON_KEY!,
        Authorization: `Bearer ${bearer}`,
      },
    });
    if (!res.ok) {
      return { ok: false, message: `Could not fetch cloud snapshot (${res.status}).` };
    }
    const rows = (await res.json()) as Array<{
      applications_json?: ApplicationRecord[];
      personas_json?: ResumePersona[];
    }>;
    if (!rows.length) {
      return { ok: false, message: 'No cloud backup found for this account yet.' };
    }
    return {
      ok: true,
      data: {
        applications: rows[0].applications_json || [],
        personas: rows[0].personas_json || [],
      },
      message: 'Restored latest cloud backup.',
    };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : 'Cloud restore failed.' };
  }
}
