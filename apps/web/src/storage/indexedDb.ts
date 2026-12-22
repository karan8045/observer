'use client';

import type { SaveDataV1 } from '@observer/simulation';

const DB_NAME = 'observer_universe_db';
const DB_VERSION = 1;
const STORE_NAME = 'saves';
const AUTOSAVE_KEY = 'autosave_latest';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveUniverseToDb(save: SaveDataV1, key = AUTOSAVE_KEY): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(save, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Fallback gracefully to localStorage if IndexedDB blocked
    try {
      localStorage.setItem(`observer_${key}`, JSON.stringify(save));
    } catch {
      // Ignore quota errors
    }
  }
}

export async function loadUniverseFromDb(key = AUTOSAVE_KEY): Promise<SaveDataV1 | null> {
  try {
    const db = await openDb();
    const res = await new Promise<SaveDataV1 | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => resolve((req.result as SaveDataV1) ?? null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (res) return res;
  } catch {
    // Try fallback
  }
  try {
    const raw = localStorage.getItem(`observer_${key}`);
    return raw ? (JSON.parse(raw) as SaveDataV1) : null;
  } catch {
    return null;
  }
}

export function downloadSaveJson(save: SaveDataV1): void {
  const blob = new Blob([JSON.stringify(save, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `observer-${save.universeId}-${save.activeTimelineId}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
