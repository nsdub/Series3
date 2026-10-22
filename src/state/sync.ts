import type { AppState } from '../lib/types'

/**
 * The sync endpoint. A release build runs from the app's own bundle on the
 * phone, not from the server, so its address is absolute. Development and
 * tests use a relative one; VITE_API_ORIGIN overrides both.
 */
const API_ORIGIN = import.meta.env.VITE_API_ORIGIN
  ?? (import.meta.env.PROD ? 'https://series3.vercel.app' : '')
export const SYNC_URL = `${API_ORIGIN}/api/sync`

export type SyncStatus = 'idle' | 'syncing' | 'ok' | 'error' | 'offline'

export interface SyncOutcome {
  status: SyncStatus
  /**
   * The server's document after its own merge, or null when the sync did not
   * succeed. The caller must merge this into whatever the live state is *now*
   * rather than into the snapshot that was posted — otherwise answers recorded
   * while the request was in flight are discarded.
   */
  serverState: AppState | null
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
    return { status: 'error', serverState: null, message: 'No sync code set.' }
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      status: 'offline',
      serverState: null,
      message: 'Offline — progress is saved on this device.',
    }
  }

  try {
    const response = await fetch(SYNC_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ syncCode: state.syncCode, state }),
    })

    if (!response.ok) {
      // The endpoint reports its own reason — most usefully a 503 when the
      // deployment has no Blob store attached yet, which is a setup step
      // rather than a fault and should read that way.
      const detail = await response
        .json()
        .then((body: { error?: string }) => body.error)
        .catch(() => undefined)
      return {
        status: 'error',
        serverState: null,
        message: detail ?? `Sync failed (${response.status}).`,
      }
    }

    const body = (await response.json()) as { state: AppState }
    return { status: 'ok', serverState: body.state }
  } catch {
    // Usually a connection the device reports as up that carries nothing, on a
    // train or behind a captive portal, so `onLine` above did not catch it.
    return {
      status: 'error',
      serverState: null,
      message: 'Could not reach the sync service. Progress is saved on this device.',
    }
  }
}

/**
 * Remove the server's copy of a code's progress.
 *
 * Only the server copy: this device's progress is untouched, and any other
 * device still holding the code recreates the document on its next sync.
 */
export async function deleteRemote(syncCode: string): Promise<{ ok: boolean; message?: string }> {
  try {
    const response = await fetch(SYNC_URL, {
      method: 'DELETE',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ syncCode }),
    })
    if (response.ok) return { ok: true }
    const detail = await response
      .json()
      .then((body: { error?: string }) => body.error)
      .catch(() => undefined)
    return { ok: false, message: detail ?? `Delete failed (${response.status}).` }
  } catch {
    return { ok: false, message: 'Could not reach the sync service.' }
  }
}
