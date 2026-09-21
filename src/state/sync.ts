import type { AppState } from '../lib/types'
import { mergeState } from '../lib/merge'

export type SyncStatus = 'idle' | 'syncing' | 'ok' | 'error' | 'offline'

export interface SyncOutcome {
  status: SyncStatus
  state: AppState
  message?: string
}

/**
 * Push local progress and pull whatever the server holds, then merge.
 *
 * The merge runs on the result rather than trusting either side, because the
 * other device may have answered questions this one has never seen. The server
 * performs the same merge, so the operation is safe to repeat and safe to run
 * from both devices at once.
 */
export async function syncNow(state: AppState): Promise<SyncOutcome> {
  if (!state.syncCode) {
    return { status: 'error', state, message: 'No sync code set.' }
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { status: 'offline', state, message: 'Offline — progress is saved on this device.' }
  }

  try {
    const response = await fetch('/api/sync', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ syncCode: state.syncCode, state }),
    })

    if (!response.ok) {
      // The endpoint reports its own reason — most usefully a 503 when the
      // deployment has no Supabase credentials yet, which is a setup step
      // rather than a fault and should read that way.
      const detail = await response
        .json()
        .then((body: { error?: string }) => body.error)
        .catch(() => undefined)
      return {
        status: 'error',
        state,
        message: detail ?? `Sync failed (${response.status}).`,
      }
    }

    const body = (await response.json()) as { state: AppState }
    const merged = mergeState(state, body.state)
    return { status: 'ok', state: { ...merged, lastSyncedAt: Date.now() } }
  } catch {
    return { status: 'error', state, message: 'Could not reach the sync service.' }
  }
}
