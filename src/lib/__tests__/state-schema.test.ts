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
