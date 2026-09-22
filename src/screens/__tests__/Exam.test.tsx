// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Question } from '../../lib/types'

/**
 * Six questions, three per part, so `composeMockExam` has something to draw
 * from for both halves of the blueprint.
 */
const BANK: Question[] = ['regulations', 'market'].flatMap((part) =>
  Array.from({ length: 3 }, (_, i): Question => ({
    id: `${part}-${i}`,
    part: part as Question['part'],
    topic: part === 'regulations' ? 'reg.registration' : 'mk.margin',
    format: 'mc',
    prompt: `A ${part} question numbered ${i}`,
    options: ['First option', 'Second option', 'Third option', 'Fourth option'],
    answer: 0,
    explanation: 'An explanation naming the NFA, long enough to be substantive.',
    citation: 'Exchange rules',
    difficulty: 2,
  })),
)

vi.mock('../../content', () => ({ BANK }))
vi.mock('../../state/db', () => ({
  loadState: async () => (await import('../../lib/merge')).emptyState('2026-10-07'),
  saveState: async () => undefined,
}))

const { StoreProvider } = await import('../../state/store')
const { default: Exam } = await import('../Exam')

afterEach(cleanup)

async function startASitting(user: ReturnType<typeof userEvent.setup>) {
  render(<StoreProvider><Exam /></StoreProvider>)
  await user.click(await screen.findByRole('button', { name: 'Start' }))
  await screen.findByRole('group', { name: /answer options/i })
}

describe('Exam', () => {
  // Regression: ISSUE-010 — Submit ended a 120-question sitting on one tap,
  // from a control in the header, with no confirmation and no undo.
  // Found by /qa on 2026-09-22
  // Report: .gstack/qa-reports/qa-report-series3-2026-09-22.md
  it('asks before ending the sitting', async () => {
    const user = userEvent.setup()
    await startASitting(user)

    await user.click(screen.getByRole('button', { name: 'Submit' }))

    // Still in the sitting: the question is there and no result has appeared.
    expect(screen.getByRole('group', { name: /answer options/i })).toBeTruthy()
    expect(screen.queryByText(/to review/)).toBeNull()
    expect(screen.getByRole('dialog', { name: /submit this sitting/i })).toBeTruthy()
  })

  it('says how much is still blank before you commit', async () => {
    const user = userEvent.setup()
    await startASitting(user)

    await user.click(screen.getByRole('button', { name: 'Submit' }))
    const dialog = screen.getByRole('dialog', { name: /submit this sitting/i })

    expect(dialog.textContent).toMatch(/still blank/)
    expect(dialog.textContent).toMatch(/blank counts as wrong/)
  })

  it('returns to the sitting on Keep going', async () => {
    const user = userEvent.setup()
    await startASitting(user)

    await user.click(screen.getByRole('button', { name: 'Submit' }))
    await user.click(screen.getByRole('button', { name: 'Keep going' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(screen.getByRole('group', { name: /answer options/i })).toBeTruthy()
    expect(screen.queryByText(/to review/)).toBeNull()
  })

  it('scores the sitting once the submit is confirmed', async () => {
    const user = userEvent.setup()
    await startASitting(user)

    await user.click(screen.getByRole('button', { name: 'Submit' }))
    const dialog = screen.getByRole('dialog', { name: /submit this sitting/i })
    await user.click(within(dialog).getByRole('button', { name: 'Submit' }))

    expect(await screen.findByText(/to review/)).toBeTruthy()
  })
})

describe('Exam review', () => {
  // Regression: ISSUE-011 — the review screen rendered explanations as plain
  // text, so the screen someone studies hardest after a failed mock was the
  // one place acronyms were never defined. It dropped the citation too.
  // Found by /qa on 2026-09-22
  // Report: .gstack/qa-reports/qa-report-series3-2026-09-22.md
  it('makes acronyms askable and shows the citation', async () => {
    const user = userEvent.setup()
    render(<StoreProvider><Exam /></StoreProvider>)
    await user.click(await screen.findByRole('button', { name: 'Start' }))
    await screen.findByRole('group', { name: /answer options/i })

    await user.click(screen.getByRole('button', { name: 'Submit' }))
    const dialog = screen.getByRole('dialog', { name: /submit this sitting/i })
    await user.click(within(dialog).getByRole('button', { name: 'Submit' }))
    await screen.findByText(/to review/)

    // NFA is in the glossary, so every review card should offer it.
    expect(screen.getAllByRole('button', { name: 'NFA' }).length).toBeGreaterThan(0)
    expect(screen.getAllByText('Exchange rules').length).toBeGreaterThan(0)
  })
})
