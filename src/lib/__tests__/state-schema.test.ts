import { describe, expect, it } from 'vitest'
import { emptyState, recordAnswer } from '../merge'
import { STATE_VERSION, migrateState, parseState } from '../state-schema'

describe('migrateState', () => {
  it('passes a current document through unchanged', () => {
    const state = recordAnswer(emptyState('2026-10-07'), 'q1', true, 1000)
    expect(migrateState(state)).toEqual(state)
  })

  it('fills fields a version-1 document stored before they existed', () => {
    const { cards: _c, readSections: _r, examDateAt: _e, ...legacy } = emptyState('2026-10-07')
    const migrated = migrateState(legacy)
    expect(migrated?.cards).toEqual({})
    expect(migrated?.readSections).toEqual({})
    expect(migrated?.examDateAt).toBe(0)
    expect(migrated?.examDate).toBe('2026-10-07')
  })

  it('refuses a document from a newer version rather than guessing', () => {
    expect(migrateState({ ...emptyState(), version: STATE_VERSION + 1 })).toBeNull()
  })

  it('refuses things that are not progress documents', () => {
    for (const junk of [null, 'x', [], {}, { version: '1' }, { version: 0 }]) {
      expect(migrateState(junk)).toBeNull()
    }
  })
})

describe('parseState', () => {
  it('accepts a legacy document once migrated', () => {
    const { cards: _c, ...legacy } = emptyState()
    expect(parseState(legacy)).not.toBeNull()
  })
})

describe('attempt fields added within version 1', () => {
  const attempt = {
    id: 'mock-1', mode: 'mock', startedAt: 1000, finishedAt: 2000, secondsLeft: 0,
    qids: ['a', 'b'], answers: [0, null],
  }
  const withAttempt = (extra: Record<string, unknown>) =>
    ({ ...emptyState(), attempts: { 'mock-1': { ...attempt, ...extra } } })

  it('accepts an attempt stored before papers and flags existed', () => {
    expect(parseState(withAttempt({}))).not.toBeNull()
  })

  it('accepts a practice-test sitting with flags', () => {
    const parsed = parseState(withAttempt({ paper: 'a', flagged: [0, 1] }))
    expect(parsed?.attempts['mock-1']?.flagged).toEqual([0, 1])
    expect(parsed?.attempts['mock-1']?.paper).toBe('a')
  })

  it('refuses malformed flags and papers', () => {
    expect(parseState(withAttempt({ flagged: ['x'] }))).toBeNull()
    expect(parseState(withAttempt({ flagged: 3 }))).toBeNull()
    expect(parseState(withAttempt({ flagged: Array.from({ length: 500 }, (_, i) => i) }))).toBeNull()
    expect(parseState(withAttempt({ paper: '' }))).toBeNull()
  })
})
