import { describe, expect, it } from 'vitest'
import handler, { handleDelete, handleSync, isAppState, type StoreAdapter } from '../sync'
import { createRateLimiter, clientKey } from '../_rate-limit'
import { recordCard } from '../../src/lib/merge'
import { emptyState, recordAnswer } from '../../src/lib/merge'
import type { AppState } from '../../src/lib/types'

function memoryStore(initial: Record<string, AppState> = {}): StoreAdapter & { rows: Record<string, AppState> } {
  const rows = { ...initial }
  return {
    rows,
    read: async (code) => rows[code] ?? null,
    write: async (code, state) => { rows[code] = state },
    remove: async (code) => { delete rows[code] },
  }
}

const CODE = 'ABCDE-12345-FGHJK'

describe('isAppState', () => {
  it('accepts a real document', () => {
    expect(isAppState(emptyState('2026-10-07'))).toBe(true)
  })

  it('rejects anything else', () => {
    expect(isAppState(null)).toBe(false)
    expect(isAppState({})).toBe(false)
    expect(isAppState('nope')).toBe(false)
    expect(isAppState({ version: 2, questions: {}, attempts: {}, examDate: 'x' })).toBe(false)
    expect(isAppState({ version: 1, questions: {}, attempts: {} })).toBe(false)
  })
})

describe('handleSync', () => {
  it('rejects a malformed sync code', async () => {
    const result = await handleSync({ syncCode: 'nope', state: emptyState('2026-10-07') }, memoryStore())
    expect(result.status).toBe(400)
  })

  it('rejects a malformed progress document', async () => {
    const result = await handleSync({ syncCode: CODE, state: { hacked: true } }, memoryStore())
    expect(result.status).toBe(400)
  })

  it('stores a first upload verbatim', async () => {
    const store = memoryStore()
    const state = recordAnswer(emptyState('2026-10-07'), 'q1', true, 1000)
    const result = await handleSync({ syncCode: CODE, state }, store)
    expect(result.status).toBe(200)
    expect(store.rows[CODE]!.questions.q1!.lastAt).toBe(1000)
  })

  it('merges a second device rather than overwriting the first', async () => {
    const store = memoryStore()
    const phone = recordAnswer(emptyState('2026-10-07'), 'q1', true, 1000)
    const laptop = recordAnswer(emptyState('2026-10-07'), 'q2', true, 1100)

    await handleSync({ syncCode: CODE, state: phone }, store)
    const result = await handleSync({ syncCode: CODE, state: laptop }, store)

    const merged = (result.body as { state: AppState }).state
    expect(Object.keys(merged.questions).sort()).toEqual(['q1', 'q2'])
    expect(store.rows[CODE]!.questions.q1).toBeDefined()
    expect(store.rows[CODE]!.questions.q2).toBeDefined()
  })

  it('is idempotent — re-posting the same state changes nothing', async () => {
    const store = memoryStore()
    const state = recordAnswer(emptyState('2026-10-07'), 'q1', true, 1000)
    await handleSync({ syncCode: CODE, state }, store)
    const first = { ...store.rows[CODE]! }
    await handleSync({ syncCode: CODE, state }, store)
    expect(store.rows[CODE]).toEqual(first)
  })

  it('keeps the later record when both devices answered the same question', async () => {
    const store = memoryStore()
    await handleSync({ syncCode: CODE, state: recordAnswer(emptyState('2026-10-07'), 'q1', false, 1000) }, store)
    const result = await handleSync(
      { syncCode: CODE, state: recordAnswer(emptyState('2026-10-07'), 'q1', true, 5000) },
      store,
    )
    const merged = (result.body as { state: AppState }).state
    expect(merged.questions.q1!.lastAt).toBe(5000)
    expect(merged.questions.q1!.correct).toBe(1)
  })

  it('normalises a sloppily typed code to the same row', async () => {
    const store = memoryStore()
    const state = recordAnswer(emptyState('2026-10-07'), 'q1', true, 1000)
    await handleSync({ syncCode: CODE, state }, store)
    await handleSync({ syncCode: 'abcde 12345 fghjk', state }, store)
    expect(Object.keys(store.rows)).toEqual([CODE])
  })

  it('keeps separate codes separate', async () => {
    const store = memoryStore()
    await handleSync({ syncCode: CODE, state: recordAnswer(emptyState('2026-10-07'), 'q1', true, 1) }, store)
    await handleSync({ syncCode: 'ZZZZZ-99999-YYYYY', state: recordAnswer(emptyState('2026-10-07'), 'q2', true, 2) }, store)
    expect(Object.keys(store.rows).sort()).toEqual([CODE, 'ZZZZZ-99999-YYYYY'])
    expect(store.rows[CODE]!.questions.q2).toBeUndefined()
  })
})

describe('isAppState, record by record', () => {
  const valid = () => recordCard(recordAnswer(emptyState('2026-10-07'), 'q1', true, 1000), 'c1', true, 1000)

  it('accepts what the app itself produces', () => {
    expect(isAppState(valid())).toBe(true)
  })

  it('rejects junk stored inside an otherwise valid document', () => {
    expect(isAppState({ ...valid(), questions: { q1: 'x'.repeat(1000) } })).toBe(false)
    expect(isAppState({ ...valid(), questions: { q1: { qid: 'other', seen: 1, correct: 1, recent: [], lastAt: 1 } } })).toBe(false)
    expect(isAppState({ ...valid(), cards: { c1: { cid: 'c1', seen: 1, known: 'yes', lastAt: 1 } } })).toBe(false)
    expect(isAppState({ ...valid(), readSections: { margin: 'today' } })).toBe(false)
    expect(isAppState({ ...valid(), attempts: { a: { id: 'a', mode: 'mock', startedAt: 1, finishedAt: null, qids: [1], answers: [], secondsLeft: 0 } } })).toBe(false)
  })

  it('caps how many records one document may carry', () => {
    const questions: Record<string, unknown> = {}
    for (let i = 0; i < 10_001; i++) {
      questions[`q${i}`] = { qid: `q${i}`, seen: 1, correct: 1, recent: [true], lastAt: 1 }
    }
    expect(isAppState({ ...valid(), questions })).toBe(false)
  })
})

describe('handleSync, document versions', () => {
  it('upgrades a stored document that predates flashcards and reading marks', async () => {
    const { cards: _c, readSections: _r, examDateAt: _e, ...legacy } = recordAnswer(emptyState('2026-10-07'), 'q1', true, 1000)
    const store = memoryStore({ [CODE]: legacy as never })
    const result = await handleSync({ syncCode: CODE, state: recordAnswer(emptyState(), 'q2', true, 2000) }, store)
    expect(result.status).toBe(200)
    expect(Object.keys(store.rows[CODE]!.questions).sort()).toEqual(['q1', 'q2'])
    expect(store.rows[CODE]!.cards).toEqual({})
  })

  it('refuses to overwrite a document written by a newer version', async () => {
    const newer = { ...emptyState('2026-10-07'), version: 99 }
    const store = memoryStore({ [CODE]: newer as never })
    const result = await handleSync({ syncCode: CODE, state: emptyState() }, store)
    expect(result.status).toBe(409)
    expect(store.rows[CODE]).toBe(newer)
  })
})

describe('handleDelete', () => {
  it('removes the document for that code and nothing else', async () => {
    const store = memoryStore()
    await handleSync({ syncCode: CODE, state: recordAnswer(emptyState(), 'q1', true, 1) }, store)
    await handleSync({ syncCode: 'ZZZZZ-99999-YYYYY', state: recordAnswer(emptyState(), 'q2', true, 2) }, store)
    const result = await handleDelete({ syncCode: CODE.toLowerCase() }, store)
    expect(result.status).toBe(200)
    expect(Object.keys(store.rows)).toEqual(['ZZZZZ-99999-YYYYY'])
  })

  it('rejects an invalid code', async () => {
    expect((await handleDelete({ syncCode: 'nope' }, memoryStore())).status).toBe(400)
  })
})

describe('rate limiter', () => {
  it('allows up to the limit per window, per client', () => {
    const limiter = createRateLimiter({ limit: 2, windowMs: 1000 })
    expect([limiter.allow('a', 0), limiter.allow('a', 1), limiter.allow('a', 2)]).toEqual([true, true, false])
    expect(limiter.allow('b', 2)).toBe(true)
    expect(limiter.allow('a', 1000)).toBe(true)
  })

  it('reads the client address from the platform headers', () => {
    expect(clientKey({ 'x-real-ip': '1.2.3.4' })).toBe('1.2.3.4')
    expect(clientKey({ 'x-forwarded-for': '5.6.7.8, 10.0.0.1' })).toBe('5.6.7.8')
    expect(clientKey({})).toBe('unknown')
  })
})

describe('CORS for the native apps', () => {
  function fakeRes() {
    const headers: Record<string, string> = {}
    const res = {
      statusCode: 0,
      headers,
      status(code: number) { res.statusCode = code; return res },
      json() {},
      setHeader(name: string, value: string) { headers[name] = value },
      end() {},
    }
    return res
  }

  it('answers a preflight from the iOS and Android web views', async () => {
    for (const origin of ['capacitor://localhost', 'https://localhost']) {
      const res = fakeRes()
      await handler({ method: 'OPTIONS', headers: { origin } }, res)
      expect(res.statusCode).toBe(204)
      expect(res.headers['access-control-allow-origin']).toBe(origin)
      expect(res.headers['access-control-allow-methods']).toContain('POST')
    }
  })

  it('gives any other origin no CORS headers', async () => {
    const res = fakeRes()
    await handler({ method: 'OPTIONS', headers: { origin: 'https://example.com' } }, res)
    expect(res.headers['access-control-allow-origin']).toBeUndefined()
  })
})
