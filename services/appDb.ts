/**
 * Local-First IndexedDB Persistence Layer (with seamless localStorage fallback)
 *
 * Powers two rich client-side stores without adding heavy ORM dependencies:
 * 1. `applications` — Full Job Application Tracker CRM
 * 2. `personas`     — Multi-Persona Resume Vault
 */

import { ApplicationRecord, ResumePersona } from '../types';

const DB_NAME = 'covercraft_studio_db';
const DB_VERSION = 1;
const STORE_APPLICATIONS = 'applications';
const STORE_PERSONAS = 'personas';

const LS_APPLICATIONS_KEY = 'covercraft_applications_fallback_v1';
const LS_PERSONAS_KEY = 'covercraft_personas_fallback_v1';

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  if (!dbPromise) {
    dbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE_APPLICATIONS)) {
            const appStore = db.createObjectStore(STORE_APPLICATIONS, { keyPath: 'id' });
            appStore.createIndex('updatedAt', 'updatedAt', { unique: false });
            appStore.createIndex('status', 'status', { unique: false });
          }
          if (!db.objectStoreNames.contains(STORE_PERSONAS)) {
            db.createObjectStore(STORE_PERSONAS, { keyPath: 'id' });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }
  return dbPromise;
}

async function idbGetAll<T>(storeName: string, lsKey: string): Promise<T[]> {
  const db = await openDb();
  if (db) {
    try {
      return await new Promise<T[]>((resolve, reject) => {
        const tx = db.transaction(storeName, 'readonly');
        const req = tx.objectStore(storeName).getAll();
        req.onsuccess = () => resolve((req.result || []) as T[]);
        req.onerror = () => reject(req.error);
      });
    } catch {
      // Fall through to localStorage fallback
    }
  }
  try {
    const raw = localStorage.getItem(lsKey);
    return raw ? (JSON.parse(raw) as T[]) : [];
  } catch {
    return [];
  }
}

async function idbPut<T extends { id: string }>(storeName: string, lsKey: string, item: T): Promise<void> {
  const db = await openDb();
  if (db) {
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(storeName, 'readwrite');
        tx.objectStore(storeName).put(item);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      return;
    } catch {
      // Fall through to localStorage fallback
    }
  }
  try {
    const existing = await idbGetAll<T>(storeName, lsKey);
    const updated = [item, ...existing.filter((x) => x.id !== item.id)];
    localStorage.setItem(lsKey, JSON.stringify(updated));
  } catch {
    // Ignore storage errors
  }
}

async function idbDelete(storeName: string, lsKey: string, id: string): Promise<void> {
  const db = await openDb();
  if (db) {
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(storeName, 'readwrite');
        tx.objectStore(storeName).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      return;
    } catch {
      // Fall through to localStorage fallback
    }
  }
  try {
    const raw = localStorage.getItem(lsKey);
    if (!raw) return;
    const list = JSON.parse(raw) as Array<{ id: string }>;
    localStorage.setItem(lsKey, JSON.stringify(list.filter((x) => x.id !== id)));
  } catch {
    // Ignore storage errors
  }
}

export async function listApplications(): Promise<ApplicationRecord[]> {
  const items = await idbGetAll<ApplicationRecord>(STORE_APPLICATIONS, LS_APPLICATIONS_KEY);
  return items.sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
}

export async function saveApplication(record: ApplicationRecord): Promise<ApplicationRecord[]> {
  await idbPut(STORE_APPLICATIONS, LS_APPLICATIONS_KEY, {
    ...record,
    updatedAt: new Date().toISOString(),
  });
  return listApplications();
}

export async function deleteApplication(id: string): Promise<ApplicationRecord[]> {
  await idbDelete(STORE_APPLICATIONS, LS_APPLICATIONS_KEY, id);
  return listApplications();
}

export async function listPersonas(): Promise<ResumePersona[]> {
  const items = await idbGetAll<ResumePersona>(STORE_PERSONAS, LS_PERSONAS_KEY);
  return items.sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
}

export async function savePersona(persona: ResumePersona): Promise<ResumePersona[]> {
  await idbPut(STORE_PERSONAS, LS_PERSONAS_KEY, {
    ...persona,
    updatedAt: new Date().toISOString(),
  });
  return listPersonas();
}

export async function deletePersona(id: string): Promise<ResumePersona[]> {
  await idbDelete(STORE_PERSONAS, LS_PERSONAS_KEY, id);
  return listPersonas();
}

function escapeCsvCell(value: string | number | undefined): string {
  const str = value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportApplicationsCsv(records: ApplicationRecord[]): void {
  const headers = [
    'Company',
    'Role',
    'Status',
    'ATS Score Before',
    'ATS Score After',
    'Persona',
    'Follow-Up Date',
    'Job URL',
    'Missing Keywords',
    'Notes',
    'Updated At',
  ];
  const rows = records.map((r) =>
    [
      r.companyName,
      r.roleTitle,
      r.status,
      r.atsScoreBefore,
      r.atsScoreAfter,
      r.personaName,
      r.followUpDate,
      r.jobUrl,
      (r.missingKeywords || []).join('; '),
      r.notes,
      r.updatedAt,
    ]
      .map(escapeCsvCell)
      .join(',')
  );
  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `CoverCraft_Applications_${new Date().toISOString().split('T')[0]}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
