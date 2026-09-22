// Relative imports carry an explicit .js extension because Vercel transpiles
// this function per-file rather than bundling it: an extensionless specifier
// is emitted unchanged and Node's ESM resolver cannot find it at runtime. The
// bundler resolution used by Vite and Vitest maps the .js specifier back to the
// .ts source, so the same path works in all three.
import { get, put } from '@vercel/blob'
import { mergeState } from '../src/lib/merge.js'
import { normaliseSyncCode } from '../src/lib/sync-code.js'
import type { AppState } from '../src/lib/types.js'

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
 * Storage is a private Vercel Blob store. Private means the blobs are not
 * addressable without credentials at all, so the only way to reach a progress
 * document is through this endpoint, which requires the sync code. The store's
 * token is read from the environment and never leaves the function.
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
  BLOB_READ_WRITE_TOKEN?: string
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

/** Where a sync code's document lives in the store. */
function pathFor(code: string): string {
  return `progress/${code}.json`
}

function blobStore(env: Env): StoreAdapter {
  const token = env.BLOB_READ_WRITE_TOKEN
  if (!token) throw new Error('BLOB_NOT_CONFIGURED')

  return {
    async read(code) {
      // useCache: false is not optional here. Reads go through a CDN by
      // default, and a cached copy would hand one device a stale document
      // moments after the other device wrote a newer one — the merge would
      // then be computed against the wrong base and progress would appear to
      // travel backwards.
      const result = await get(pathFor(code), { access: 'private', useCache: false, token })
      if (!result?.stream) return null
      const text = await new Response(result.stream).text()
      return JSON.parse(text) as AppState
    },
    async write(code, state) {
      await put(pathFor(code), JSON.stringify(state), {
        access: 'private',
        contentType: 'application/json',
        allowOverwrite: true,
        token,
      })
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
    const store = blobStore(process.env as Env)
    const { status, body } = await handleSync((req.body ?? {}) as SyncRequestBody, store)
    res.status(status).json(body)
  } catch (error) {
    if (error instanceof Error && error.message === 'BLOB_NOT_CONFIGURED') {
      res.status(503).json({
        error: 'Sync is not configured. This deployment has no Blob store attached.',
      })
      return
    }
    res.status(502).json({ error: 'Sync storage is unavailable.' })
  }
}
