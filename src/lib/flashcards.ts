import type { CardRecord } from './types.js'

/**
 * Order a deck for a flashcard run: cards never reviewed first, then cards
 * last marked "Again", then cards you knew, the longest-unseen first.
 *
 * The point of the order is that a short session spends itself on what you
 * do not know yet. Ties keep the authored order, which groups related facts.
 */
export function orderDeck<T extends { id: string }>(
  cards: T[],
  records: Record<string, CardRecord>,
): T[] {
  const rank = (card: T): [number, number] => {
    const r = records[card.id]
    if (!r) return [0, 0]
    return r.known ? [2, r.lastAt] : [1, r.lastAt]
  }
  return cards
    .map((card, index) => ({ card, index, rank: rank(card) }))
    .sort((a, b) => a.rank[0] - b.rank[0] || a.rank[1] - b.rank[1] || a.index - b.index)
    .map((x) => x.card)
}

/** How far back in the queue a missed card goes: soon, but not immediately. */
export const REQUEUE_GAP = 3

/**
 * The queue after answering its first card.
 *
 * "Got it" retires the card from this run. "Again" puts it back a few places
 * behind, so it returns while the answer is still fresh but not before you
 * have looked at something else.
 */
export function advance<T>(queue: T[], known: boolean): T[] {
  const [current, ...rest] = queue
  if (current === undefined) return []
  if (known) return rest
  const at = Math.min(REQUEUE_GAP, rest.length)
  return [...rest.slice(0, at), current, ...rest.slice(at)]
}
