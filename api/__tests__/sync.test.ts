import { describe, expect, it } from 'vitest'
import { handleSync, isAppState, type StoreAdapter } from '../sync'
import { emptyState, recordAnswer } from '../../src/lib/merge'
import type { AppState } from '../../src/lib/types'

function memoryStore(initial: Record<string, AppState> = {}): StoreAdapter & { rows: Record<string, AppState> } {
  const rows = { ...initial }
  return {
    rows,
    read: async (code) => rows[code] ?? null,
    write: async (code, state) => { rows[code] = state },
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
