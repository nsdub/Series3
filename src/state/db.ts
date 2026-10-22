import { openDB, type IDBPDatabase } from 'idb'
import type { AppState } from '../lib/types'
import { emptyState, mergeState } from '../lib/merge'
import { backupState, readBackup } from './native-backup'
import { migrateState } from '../lib/state-schema'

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
export async function loadState(): Promise<AppState> {
  try {
    const stored = migrateState(await (await db()).get(STORE, KEY))
    // The file copy survives iOS clearing the web view's storage. Merging is
    // per record and last-write-wins, so whichever copy is newer wins each
    // record and nothing is lost when both are present.
    const backup = migrateState(await readBackup())
    if (stored && backup) return mergeState(stored, backup)
    return stored ?? backup ?? emptyState()
  } catch {
    return migrateState(await readBackup()) ?? emptyState()
  }
}

export async function saveState(state: AppState): Promise<void> {
  try {
    await (await db()).put(STORE, state, KEY)
  } catch {
    // Storage unavailable. The session still works from memory.
  }
  await backupState(state)
}
