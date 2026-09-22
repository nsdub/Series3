import { describe, expect, it } from 'vitest'
import { reducer, type Store } from '../store'
import { emptyState, recordAnswer } from '../../lib/merge'
import type { AppState, Question } from '../../lib/types'

const question: Question = {
  id: 'q-local', part: 'market', topic: 'mk.margin', format: 'mc',
  prompt: 'x'.repeat(20), options: ['a', 'b', 'c'], answer: 0,
  explanation: 'y'.repeat(50), citation: 'test', difficulty: 2,
}

function store(state: AppState): Store {
  return {
    state,
    revision: 0,
    session: { streak: 0, best: 0, prints: [], history: [] },
    ready: true,
    sync: { status: 'idle' },
    pit: 'outcry',
  }
}

describe("the 'merged' action", () => {
  it('merges the server document into the CURRENT state, not a posted snapshot', () => {
    // This is the regression guard for a real data-loss bug: the sync handler
    // used to apply a merge computed against the state as it was when the
    // request was built, discarding everything answered while it was in flight.
    const live = recordAnswer(emptyState('2026-10-07'), 'answered-during-sync', true, 9000)
    const fromServer = recordAnswer(emptyState('2026-10-07'), 'answered-on-phone', true, 1000)

    const next = reducer(store(live), { type: 'merged', serverState: fromServer })

    expect(Object.keys(next.state.questions).sort()).toEqual([
      'answered-during-sync',
      'answered-on-phone',
    ])
    expect(next.sync.status).toBe('ok')
    expect(next.state.lastSyncedAt).not.toBeNull()
  })

  it('does not lose local answers when the server knows nothing about them', () => {
    const live = recordAnswer(emptyState('2026-10-07'), 'only-here', false, 5000)
    const next = reducer(store(live), { type: 'merged', serverState: emptyState('2026-10-07') })
    expect(next.state.questions['only-here']).toBeDefined()
  })

  it('takes the server record when it is the later one for the same question', () => {
    const live = recordAnswer(emptyState('2026-10-07'), 'q1', false, 1000)
    const fromServer = recordAnswer(emptyState('2026-10-07'), 'q1', true, 8000)
    const next = reducer(store(live), { type: 'merged', serverState: fromServer })
    expect(next.state.questions.q1!.lastAt).toBe(8000)
    expect(next.state.questions.q1!.correct).toBe(1)
  })
})

describe("the 'setExamDate' action", () => {
  it('stamps the edit so a merge can tell which device changed it last', () => {
    const before = Date.now()
    const next = reducer(store(emptyState('2026-10-07')), {
      type: 'setExamDate', date: '2026-10-01',
    })
    expect(next.state.examDate).toBe('2026-10-01')
    expect(next.state.examDateAt).toBeGreaterThanOrEqual(before)
  })
})

describe("the 'answer' action", () => {
  it('builds a run on correct answers and breaks it on a miss', () => {
    let s = store(emptyState('2026-10-07'))
    for (let i = 0; i < 3; i++) {
      s = reducer(s, { type: 'answer', question, correct: true, delta: 50, at: 1000 + i })
    }
    expect(s.session.streak).toBe(3)
    expect(s.session.best).toBe(3)

    s = reducer(s, { type: 'answer', question, correct: false, delta: -30, at: 2000 })
    expect(s.session.streak).toBe(0)
    expect(s.session.best).toBe(3)
  })

  it('prints to the tape newest first', () => {
    let s = store(emptyState('2026-10-07'))
    s = reducer(s, { type: 'answer', question, correct: true, delta: 50, at: 1 })
    s = reducer(s, { type: 'answer', question, correct: false, delta: -30, at: 2 })
    expect(s.session.prints[0]!.delta).toBe(-30)
    expect(s.session.prints).toHaveLength(2)
  })
})

describe('the sync revision counter', () => {
  const base = store(emptyState('2026-10-07'))

  it('rises when the reader records work', () => {
    const answered = reducer(base, { type: 'answer', question, correct: true, delta: 50, at: 1 })
    expect(answered.revision).toBe(base.revision + 1)

    const read = reducer(answered, { type: 'markRead', slug: 'segregation' })
    expect(read.revision).toBe(answered.revision + 1)

    const unread = reducer(read, { type: 'markUnread', slug: 'segregation' })
    expect(unread.revision).toBe(read.revision + 1)

    const dated = reducer(unread, { type: 'setExamDate', date: '2026-10-01' })
    expect(dated.revision).toBe(unread.revision + 1)
  })

  it('rises when an exam attempt is written', () => {
    const next = reducer(base, {
      type: 'attempt',
      attempt: {
        id: 'a', mode: 'mock', startedAt: 0, finishedAt: null,
        qids: ['q'], answers: [null], secondsLeft: 100,
      },
    })
    expect(next.revision).toBe(base.revision + 1)
  })

  /**
   * The invariant the automatic sync depends on. A completed sync replaces
   * state; if that counted as a change, the app would schedule another sync,
   * forever.
   */
  it('does not rise when a sync merges the server document in', () => {
    const dirty = reducer(base, { type: 'answer', question, correct: true, delta: 50, at: 1 })
    const merged = reducer(dirty, { type: 'merged', serverState: emptyState('2026-10-07') })
    expect(merged.revision).toBe(dirty.revision)
  })

  it('does not rise for things the server does not store', () => {
    const status = reducer(base, { type: 'syncStatus', status: 'syncing' })
    expect(status.revision).toBe(base.revision)

    const served = reducer(base, { type: 'served', topic: 'mk.margin' })
    expect(served.revision).toBe(base.revision)
  })

  it('rises once per answer, so a run of answers is one pending change each', () => {
    let s = base
    for (let i = 0; i < 5; i++) {
      s = reducer(s, { type: 'answer', question, correct: true, delta: 50, at: i })
    }
    expect(s.revision).toBe(base.revision + 5)
  })
})
