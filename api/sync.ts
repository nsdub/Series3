// Relative imports carry an explicit .js extension because Vercel transpiles
// this function per-file rather than bundling it: an extensionless specifier
// is emitted unchanged and Node's ESM resolver cannot find it at runtime. The
// bundler resolution used by Vite and Vitest maps the .js specifier back to the
// .ts source, so the same path works in all three.
import { del, get, put } from '@vercel/blob'
import { mergeState } from '../src/lib/merge.js'
import { normaliseSyncCode } from '../src/lib/sync-code.js'
import { isAppState, parseState, migrateState } from '../src/lib/state-schema.js'
import { createRateLimiter, clientKey } from './_rate-limit.js'
import type { AppState } from '../src/lib/types.js'

/**
 * Progress sync.
 *
 * POST { syncCode, state } → merges the posted state with whatever is stored
 * under that code, saves the result, and returns it.
 *
 * DELETE { syncCode } → removes the document stored under that code. Any
 * device still using the code will recreate it on its next sync.
 *
 * The merge runs here as well as on the client, using the same per-question
 * last-write-wins function, so the operation is commutative and idempotent:
 * two devices can post at the same time in either order and neither loses work.
 *
 * Storage is a private Vercel Blob store. Private means the blobs are not
 * addressable without credentials at all, so the only way to reach a progress
 * document is through this endpoint, which requires the sync code. The store's
 * token is read from the environment and never leaves the function.
 *
 * The endpoint is public and unauthenticated beyond the code, so it bounds
 * what one caller can make it store: every posted document is checked record
 * by record and capped in size (see `LIMITS` in state-schema.ts), and requests
 * are rate-limited per client address.
 */

/**
 * A real reader's document is around 100 KB after a full pass of the bank and
 * a dozen mocks. This leaves several times that in headroom.
 */
export const MAX_BODY_BYTES = 512_000

export { isAppState }

export interface SyncRequestBody {
  syncCode?: unknown
  state?: unknown
}

export interface Env {
  BLOB_READ_WRITE_TOKEN?: string
}

export interface StoreAdapter {
  /** The raw stored document, or null if there is none. Not yet migrated. */
  read: (code: string) => Promise<unknown>
  write: (code: string, state: AppState) => Promise<void>
  remove: (code: string) => Promise<void>
}

type Result = { status: number; body: unknown }

/**
 * The handler's logic, independent of both the HTTP framework and the storage
 * backend, so it can be tested without either.
 */
export async function handleSync(body: SyncRequestBody, store: StoreAdapter): Promise<Result> {
  const code = typeof body.syncCode === 'string' ? normaliseSyncCode(body.syncCode) : null
  if (!code) {
    return { status: 400, body: { error: 'Invalid sync code.' } }
  }
  const incoming = parseState(body.state)
  if (!incoming) {
    return { status: 400, body: { error: 'Invalid progress document.' } }
  }
  // The beacon path cannot send a content-length the handler sees before
  // parsing, so the size is checked on the parsed document as well.
  if (JSON.stringify(incoming).length > MAX_BODY_BYTES) {
    return { status: 413, body: { error: 'Progress document too large.' } }
  }

  const raw = await store.read(code)
  let stored: AppState | null = null
  if (raw !== null && raw !== undefined) {
    stored = migrateState(raw)
    if (!stored) {
      // Written by a newer build than this one. Overwriting it would drop
      // whatever that build added, so refuse and let the client update.
      return {
        status: 409,
        body: { error: 'Your progress was saved by a newer version of the app. Update and try again.' },
      }
    }
  }

  const merged = stored ? mergeState(stored, incoming) : incoming
  await store.write(code, merged)
  return { status: 200, body: { state: merged } }
}

/** Removes a code's document. Deleting one that does not exist succeeds. */
export async function handleDelete(body: SyncRequestBody, store: StoreAdapter): Promise<Result> {
  const code = typeof body.syncCode === 'string' ? normaliseSyncCode(body.syncCode) : null
  if (!code) {
    return { status: 400, body: { error: 'Invalid sync code.' } }
  }
  await store.remove(code)
  return { status: 200, body: { deleted: true } }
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
      return JSON.parse(text) as unknown
    },
    async write(code, state) {
      await put(pathFor(code), JSON.stringify(state), {
        access: 'private',
        contentType: 'application/json',
        allowOverwrite: true,
        token,
      })
    },
    async remove(code) {
      await del(pathFor(code), { token })
    },
  }
}

/**
 * Per-instance limit. Serverless instances do not share memory, so this only
 * stops a single client hammering a warm instance; the deployment-wide limit
 * belongs in the platform's firewall (see "Deploying" in the README).
 */
const limiter = createRateLimiter({ limit: 60, windowMs: 60_000 })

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

/**
 * The origins the native apps' web views report. The app's bundle is served
 * from inside the app, so every request to this endpoint is cross-origin and
 * needs CORS. Only these origins are allowed; a web page elsewhere gets no
 * CORS headers and its browser refuses it the response.
 */
export const APP_ORIGINS = new Set(['capacitor://localhost', 'https://localhost', 'http://localhost'])

function allowCors(req: VercelRequest, res: VercelResponse): void {
  const origin = req.headers.origin
  if (typeof origin === 'string' && APP_ORIGINS.has(origin)) {
    res.setHeader('access-control-allow-origin', origin)
    res.setHeader('access-control-allow-methods', 'POST, DELETE, OPTIONS')
    res.setHeader('access-control-allow-headers', 'content-type')
    res.setHeader('access-control-max-age', '86400')
    res.setHeader('vary', 'origin')
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  allowCors(req, res)
  if (req.method === 'OPTIONS') {
    res.status(204).end()
    return
  }

  if (req.method !== 'POST' && req.method !== 'DELETE') {
    res.setHeader('allow', 'POST, DELETE, OPTIONS')
    res.status(405).json({ error: 'Use POST or DELETE.' })
    return
  }

  if (!limiter.allow(clientKey(req.headers))) {
    res.setHeader('retry-after', '60')
    res.status(429).json({ error: 'Too many sync requests. Try again in a minute.' })
    return
  }

  const declared = Number(req.headers['content-length'] ?? 0)
  if (declared > MAX_BODY_BYTES) {
    res.status(413).json({ error: 'Progress document too large.' })
    return
  }

  try {
    const store = blobStore(process.env as Env)
    const requestBody = parseBody(req.body)
    const { status, body } = req.method === 'DELETE'
      ? await handleDelete(requestBody, store)
      : await handleSync(requestBody, store)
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

/**
 * The runtime parses JSON bodies sent as application/json, which is what both
 * `fetch` and the beacon send. A body that arrives unparsed — a string or a
 * Buffer — is parsed here rather than rejected, and anything unparseable
 * becomes an empty body that fails validation.
 */
function parseBody(body: unknown): SyncRequestBody {
  if (typeof body === 'string' || body instanceof Uint8Array) {
    try {
      return JSON.parse(typeof body === 'string' ? body : new TextDecoder().decode(body)) as SyncRequestBody
    } catch {
      return {}
    }
  }
  return (body ?? {}) as SyncRequestBody
}
