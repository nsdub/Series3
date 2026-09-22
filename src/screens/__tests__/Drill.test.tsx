// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Question } from '../../lib/types'

/**
 * A deliberately tiny deck, all in one topic.
 *
 * Size is the whole point. Against the real 701-question bank, a broken
 * selector that treats every question as unseen still almost never repeats
 * within ten draws, so a test against the full bank passes whether the wiring
 * is correct or not — which is exactly what happened to the first version of
 * this test. With a ten-card deck, correct unseen-first selection deals all ten
 * distinct cards with certainty, while uniform random selection does so with
 * probability 10!/10^10, about one run in 2,800.
 */
const DECK_SIZE = 10
const DECK: Question[] = Array.from({ length: DECK_SIZE }, (_, i) => ({
  id: `deck-${i}`,
  part: 'market' as const,
  topic: 'mk.margin',
  format: 'mc' as const,
  prompt: `Deck question number ${i} about margin mechanics`,
  options: ['First option', 'Second option', 'Third option'],
  answer: 0,
  explanation: 'An explanation long enough to be substantive for the reader.',
  citation: 'Exchange margin rules',
  difficulty: 2 as const,
}))

vi.mock('../../content', () => ({ BANK: DECK }))

// IndexedDB is absent in jsdom. The store already tolerates storage being
// unavailable; these tests exercise question selection, not persistence.
vi.mock('../../state/db', () => ({
  loadState: async () => (await import('../../lib/merge')).emptyState('2026-10-07'),
  saveState: async () => undefined,
}))

const { StoreProvider } = await import('../../state/store')
const { default: Drill } = await import('../Drill')

afterEach(cleanup)

async function pickFirstOption(user: ReturnType<typeof userEvent.setup>) {
  // Scoped to the answer group on purpose: querying all buttons by leading
  // letter also matched the "All" part filter, which silently made an earlier
  // version of this test click the wrong control.
  const group = await screen.findByRole('group', { name: /answer options/i })
  const options = within(group).getAllByRole('button')
  await user.click(options[0]!)
}

async function advance(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole('button', { name: /continue/i }))
  await waitFor(() => expect(screen.queryByRole('button', { name: /continue/i })).toBeNull())
}

describe('Drill', () => {
  it('serves a card and reveals the explanation once answered', async () => {
    const user = userEvent.setup()
    render(<StoreProvider><Drill /></StoreProvider>)

    await screen.findByRole('group', { name: /which part to drill/i })
    await pickFirstOption(user)

    expect(await screen.findByRole('button', { name: /continue/i })).toBeTruthy()
    expect(screen.getByText(/An explanation long enough/)).toBeTruthy()
  })

  /**
   * Regression guard for a stale-closure bug that froze adaptive selection at
   * the empty state it was built with: every question looked unseen on every
   * deal, so the engine could hand back a card answered seconds earlier and
   * never targeted measured weakness at all.
   */
  it('works through the whole deck before repeating a card', async () => {
    const user = userEvent.setup()
    render(<StoreProvider><Drill /></StoreProvider>)

    const seen: string[] = []
    for (let i = 0; i < DECK_SIZE; i++) {
      const stem = await screen.findByRole('heading', { level: 2 })
      seen.push(stem.textContent ?? '')
      await pickFirstOption(user)
      if (i < DECK_SIZE - 1) await advance(user)
    }

    expect(new Set(seen).size).toBe(DECK_SIZE)
  })
})
