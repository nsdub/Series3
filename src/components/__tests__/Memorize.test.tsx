// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

const CARDS = ['alpha', 'bravo', 'charlie'].map((id) => ({
  id,
  group: 'g',
  front: `Front of ${id}`,
  back: `Back of ${id}`,
  section: 'speculating',
}))

vi.mock('../../content/memorize', () => ({
  MEMORIZE_GROUPS: [{ id: 'g', label: 'Group' }],
  MEMORIZE_CARDS: CARDS,
}))

vi.mock('../../state/db', () => ({
  loadState: async () => (await import('../../lib/merge')).emptyState('2026-10-07'),
  saveState: async () => undefined,
}))

const { StoreProvider } = await import('../../state/store')
const { default: Memorize } = await import('../Memorize')

afterEach(cleanup)

function front() {
  return screen.getByText(/^Front of /).textContent!.replace('Front of ', '')
}

async function review(user: ReturnType<typeof userEvent.setup>, known: boolean) {
  await user.click(screen.getByRole('button', { name: 'Show answer' }))
  await user.click(screen.getByRole('button', { name: known ? 'Got it' : 'Again' }))
}

describe('Memorize', () => {
  it('runs the flashcards, brings a missed card back, and marks the sheet', async () => {
    const user = userEvent.setup()
    render(<StoreProvider><Memorize onBack={() => {}} /></StoreProvider>)

    // Nothing is known yet, so there is one way in: all the cards.
    expect(screen.queryByRole('button', { name: /you don't know yet/ })).toBeNull()
    await user.click(await screen.findByRole('button', { name: /Start flashcards: all 3/ }))

    const first = front()
    expect(screen.queryByText(`Back of ${first}`)).toBeNull()
    await review(user, false)

    // With fewer cards left than the requeue gap, the missed card goes last.
    const seen: string[] = []
    while (screen.queryByRole('button', { name: 'Show answer' })) {
      seen.push(front())
      await review(user, true)
    }
    expect(seen).toHaveLength(3)
    expect(seen.at(-1)).toBe(first)

    expect(screen.getByText('Done')).toBeTruthy()
    expect(screen.getByText(/the first time/).textContent).toMatch(/You knew 2 of 3/)
    await user.click(screen.getByRole('button', { name: /Go again with the 1 you missed/ }))
    expect(front()).toBe(first)
    await review(user, true)
    await user.click(screen.getByRole('button', { name: 'Back to the list' }))

    // All three were answered "Got it" last, so the sheet counts them known.
    expect(screen.getByText('3 of 3 cards')).toBeTruthy()
    expect(screen.getAllByText('Known last time')).toHaveLength(3)
  })
})
