import { describe, expect, it } from 'vitest'
import { REQUEUE_GAP, advance, orderDeck } from '../flashcards'
import type { CardRecord } from '../types'

const card = (id: string) => ({ id })
const record = (cid: string, known: boolean, lastAt: number): CardRecord =>
  ({ cid, seen: 1, known, lastAt })

describe('orderDeck', () => {
  it('serves unseen cards, then missed cards, then known cards oldest first', () => {
    const cards = ['known-new', 'missed', 'unseen', 'known-old'].map(card)
    const records = {
      'known-new': record('known-new', true, 300),
      missed: record('missed', false, 200),
      'known-old': record('known-old', true, 100),
    }
    expect(orderDeck(cards, records).map((c) => c.id))
      .toEqual(['unseen', 'missed', 'known-old', 'known-new'])
  })

  it('keeps the authored order among cards never seen', () => {
    const cards = ['a', 'b', 'c'].map(card)
    expect(orderDeck(cards, {}).map((c) => c.id)).toEqual(['a', 'b', 'c'])
  })
})

describe('advance', () => {
  it('retires a card marked known', () => {
    expect(advance(['a', 'b', 'c'], true)).toEqual(['b', 'c'])
  })

  it('puts a missed card back a few places behind', () => {
    const queue = ['a', 'b', 'c', 'd', 'e', 'f']
    const next = advance(queue, false)
    expect(next.indexOf('a')).toBe(REQUEUE_GAP)
    expect(next).toHaveLength(queue.length)
  })

  it('puts a missed card last when fewer cards remain than the gap', () => {
    expect(advance(['a', 'b'], false)).toEqual(['b', 'a'])
    expect(advance(['a'], false)).toEqual(['a'])
  })

  it('returns an empty queue from an empty queue', () => {
    expect(advance([], true)).toEqual([])
  })
})
