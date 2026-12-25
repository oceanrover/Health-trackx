import { Preferences } from '@capacitor/preferences';
import type { PersistedHealthData } from '../../types/health';

const PREFS_KEY = 'aether_health_v4';
const IDB_NAME = 'aether_health_db';
const IDB_STORE = 'state';
const IDB_KEY = 'persisted_health_v4';

function openIndexedDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(IDB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function writeIndexedDb(payload: string): Promise<void> {
  const db = await openIndexedDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(payload, IDB_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

async function readIndexedDb(): Promise<string | null> {
  const db = await openIndexedDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
      req.onsuccess = () => {
        const val = typeof req.result === 'string' ? req.result : null;
        db.close();
        resolve(val);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

export async function loadPersistedHealth(): Promise<Partial<PersistedHealthData> | null> {
  try {
    const prefRes = await Preferences.get({ key: PREFS_KEY });
    if (prefRes.value) {
      return JSON.parse(prefRes.value) as Partial<PersistedHealthData>;
    }
  } catch {
    // Fallback to IndexedDB / localStorage
  }

  try {
    const idbRaw = await readIndexedDb();
    if (idbRaw) {
      return JSON.parse(idbRaw) as Partial<PersistedHealthData>;
    }
  } catch {
    // Fallback to localStorage
  }

  try {
    const lsRaw = window.localStorage.getItem(PREFS_KEY);
    if (lsRaw) {
      return JSON.parse(lsRaw) as Partial<PersistedHealthData>;
    }
  } catch {
    // Ignore storage read failure
  }

  return null;
}

export async function savePersistedHealth(data: PersistedHealthData): Promise<void> {
  const json = JSON.stringify(data);
  try {
    window.localStorage.setItem(PREFS_KEY, json);
  } catch {
    // Ignore
  }
  await Promise.allSettled([
    Preferences.set({ key: PREFS_KEY, value: json }),
    writeIndexedDb(json),
  ]);
}

const GUEST_MODE_KEY = 'aether_guest_accepted_v1';

export function readGuestModeAcceptedSync(): boolean {
  try {
    return typeof window !== 'undefined' && window.localStorage.getItem(GUEST_MODE_KEY) === '1';
  } catch {
    return false;
  }
}

export async function loadGuestModeAccepted(): Promise<boolean> {
  try {
    const prefRes = await Preferences.get({ key: GUEST_MODE_KEY });
    if (prefRes.value === '1') {
      try {
        window.localStorage.setItem(GUEST_MODE_KEY, '1');
      } catch {
        // Ignore
      }
      return true;
    }
  } catch {
    // Fallback to localStorage
  }
  return readGuestModeAcceptedSync();
}

export async function saveGuestModeAccepted(accepted: boolean): Promise<void> {
  try {
    if (accepted) {
      window.localStorage.setItem(GUEST_MODE_KEY, '1');
    } else {
      window.localStorage.removeItem(GUEST_MODE_KEY);
    }
  } catch {
    // Ignore
  }
  await Promise.allSettled([
    accepted
      ? Preferences.set({ key: GUEST_MODE_KEY, value: '1' })
      : Preferences.remove({ key: GUEST_MODE_KEY }),
  ]);
}

export async function clearAllPersistedHealth(): Promise<void> {
  try {
    window.localStorage.removeItem(PREFS_KEY);
    window.localStorage.removeItem(GUEST_MODE_KEY);
  } catch {
    // Ignore
  }
  await Promise.allSettled([
    Preferences.remove({ key: PREFS_KEY }),
    Preferences.remove({ key: GUEST_MODE_KEY }),
    writeIndexedDb(''),
  ]);
}

