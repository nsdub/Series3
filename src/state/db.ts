import { openDB, type IDBPDatabase } from 'idb'
import type { AppState } from '../lib/types'
import { emptyState } from '../lib/merge'

const DB_NAME = 'pit-series3'
const STORE = 'state'
const KEY = 'app'

let dbPromise: Promise<IDBPDatabase> | null = null

function db(): Promise<IDBPDatabase> {
  dbPromise ??= openDB(DB_NAME, 1, {
    upgrade(database) {
      if (!database.objectStoreNames.contains(STORE)) database.createObjectStore(STORE)
    },
  })
  return dbPromise
}

/**
 * Progress lives in IndexedDB rather than localStorage because a full mock
 * attempt plus several hundred question records is more than localStorage is
 * comfortable with, and because IndexedDB writes do not block the main thread
 * while a 150-minute clock is running.
 *
 * Every access is wrapped: private browsing and blocked site data both make
 * these throw, and losing storage should degrade the app to a working
 * in-memory session rather than a blank screen.
 */
export async function loadState(examDate: string): Promise<AppState> {
  try {
    const stored = (await (await db()).get(STORE, KEY)) as AppState | undefined
    if (!stored || stored.version !== 1) return emptyState(examDate)
    return { ...emptyState(examDate), ...stored }
  } catch {
    return emptyState(examDate)
  }
}

export async function saveState(state: AppState): Promise<void> {
  try {
    await (await db()).put(STORE, state, KEY)
  } catch {
    // Storage unavailable. The session still works from memory.
  }
}
