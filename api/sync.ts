import { mergeState } from '../src/lib/merge'
import { normaliseSyncCode } from '../src/lib/sync-code'
import type { AppState } from '../src/lib/types'

/**
 * Progress sync.
 *
 * POST { syncCode, state } → merges the posted state with whatever is stored
 * under that code, saves the result, and returns it.
 *
 * The merge runs here as well as on the client, using the same per-question
 * last-write-wins function, so the operation is commutative and idempotent:
 * two devices can post at the same time in either order and neither loses work.
 *
 * The service-role key is read from the environment and never leaves this
 * function. Row-level security on the table denies the anon key entirely, so
 * this endpoint is the only way in.
 */

const MAX_BODY_BYTES = 2_000_000

export interface SyncRequestBody {
  syncCode?: unknown
  state?: unknown
}

/** Shape check. The state is this app's own document, not arbitrary JSON. */
export function isAppState(value: unknown): value is AppState {
  if (!value || typeof value !== 'object') return false
  const v = value as Record<string, unknown>
  return (
    v.version === 1 &&
    typeof v.questions === 'object' && v.questions !== null &&
    typeof v.attempts === 'object' && v.attempts !== null &&
    typeof v.examDate === 'string'
  )
}

export interface Env {
  SUPABASE_URL?: string
  SUPABASE_SERVICE_ROLE_KEY?: string
}

export interface StoreAdapter {
  read: (code: string) => Promise<AppState | null>
  write: (code: string, state: AppState) => Promise<void>
}

/**
 * The handler's logic, independent of both the HTTP framework and Supabase, so
 * it can be tested without either.
 */
export async function handleSync(
  body: SyncRequestBody,
  store: StoreAdapter,
): Promise<{ status: number; body: unknown }> {
  const code = typeof body.syncCode === 'string' ? normaliseSyncCode(body.syncCode) : null
  if (!code) {
    return { status: 400, body: { error: 'Invalid sync code.' } }
  }
  if (!isAppState(body.state)) {
    return { status: 400, body: { error: 'Invalid progress document.' } }
  }

  const incoming = body.state
  const stored = await store.read(code)
  const merged = stored ? mergeState(stored, incoming) : incoming
  await store.write(code, merged)
  return { status: 200, body: { state: merged } }
}

function supabaseStore(env: Env): StoreAdapter {
  const url = env.SUPABASE_URL
  const key = env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new Error('SUPABASE_NOT_CONFIGURED')

  const headers = {
    apikey: key,
    authorization: `Bearer ${key}`,
    'content-type': 'application/json',
  }
  const endpoint = `${url.replace(/\/$/, '')}/rest/v1/progress`

  return {
    async read(code) {
      const response = await fetch(
        `${endpoint}?sync_code=eq.${encodeURIComponent(code)}&select=state`,
        { headers },
      )
      if (!response.ok) throw new Error(`Supabase read failed: ${response.status}`)
      const rows = (await response.json()) as { state: AppState }[]
      return rows[0]?.state ?? null
    },
    async write(code, state) {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { ...headers, prefer: 'resolution=merge-duplicates' },
        body: JSON.stringify({ sync_code: code, state, updated_at: new Date().toISOString() }),
      })
      if (!response.ok) throw new Error(`Supabase write failed: ${response.status}`)
    },
  }
}

interface VercelRequest {
  method?: string
  body?: unknown
  headers: Record<string, string | string[] | undefined>
}

interface VercelResponse {
  status: (code: number) => VercelResponse
  json: (body: unknown) => void
  setHeader: (name: string, value: string) => void
  end: () => void
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.setHeader('allow', 'POST')
    res.status(405).json({ error: 'Use POST.' })
    return
  }

  const declared = Number(req.headers['content-length'] ?? 0)
  if (declared > MAX_BODY_BYTES) {
    res.status(413).json({ error: 'Progress document too large.' })
    return
  }

  try {
    const store = supabaseStore(process.env as Env)
    const { status, body } = await handleSync((req.body ?? {}) as SyncRequestBody, store)
    res.status(status).json(body)
  } catch (error) {
    if (error instanceof Error && error.message === 'SUPABASE_NOT_CONFIGURED') {
      res.status(503).json({
        error: 'Sync is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.',
      })
      return
    }
    res.status(502).json({ error: 'Sync storage is unavailable.' })
  }
}
