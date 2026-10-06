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

/** Three practice-only questions, held out of the drill bank. */
const PRACTICE: Question[] = Array.from({ length: 3 }, (_, i): Question => ({
  ...BANK[0]!,
  id: `practice-${i}`,
  prompt: `A practice-test question numbered ${i}`,
}))

vi.mock('../../content', () => ({ BANK: [...BANK, ...PRACTICE] }))
vi.mock('../../content/practice', () => ({
  PRACTICE_TESTS: [{ id: 'a', label: 'Practice test A', qids: PRACTICE.map((q) => q.id) }],
  PRACTICE_QIDS: new Set(PRACTICE.map((q) => q.id)),
}))
vi.mock('../../state/db', () => ({
  loadState: async () => (await import('../../lib/merge')).emptyState('2026-10-07'),
  saveState: async () => undefined,
}))

const { StoreProvider } = await import('../../state/store')
const { default: Exam } = await import('../Exam')

afterEach(cleanup)

async function startASitting(user: ReturnType<typeof userEvent.setup>) {
  render(<StoreProvider><Exam /></StoreProvider>)
  await user.click(await screen.findByRole('button', { name: 'Start Mixed mock' }))
  await screen.findByRole('group', { name: /answer options/i })
}

async function submit(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'Submit' }))
  const dialog = screen.getByRole('dialog', { name: /submit this sitting/i })
  await user.click(within(dialog).getByRole('button', { name: 'Submit' }))
  await screen.findByText(/to review/)
}

/** The question on screen, found by its prompt. */
function promptOnScreen(bank: Question[]): Question {
  const q = bank.find((x) => screen.queryByText(x.prompt))
  if (!q) throw new Error('no known prompt on screen')
  return q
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
    await startASitting(user)
    await submit(user)

    // NFA is in the glossary, so every review card should offer it.
    expect(screen.getAllByRole('button', { name: 'NFA' }).length).toBeGreaterThan(0)
    expect(screen.getAllByText('Exchange rules').length).toBeGreaterThan(0)
  })
})

describe('Flagging', () => {
  it('lists a flagged question in the review even when it was answered right', async () => {
    const user = userEvent.setup()
    await startASitting(user)

    const q = promptOnScreen(BANK)
    await user.click(screen.getByRole('button', { name: 'Flag for review' }))
    expect(screen.getByRole('button', { name: 'Flag for review' }).getAttribute('aria-pressed')).toBe('true')
    // Answer it correctly. The card shuffles options, so pick by text.
    await user.click(screen.getByRole('button', { name: new RegExp(q.options[q.answer]!) }))
    await submit(user)

    // Every other question was left blank, so the review holds all six, and
    // the flagged one is marked as right.
    expect(screen.getByText(/you got it right/i)).toBeTruthy()
    await user.click(screen.getByRole('button', { name: /^Flagged/ }))
    expect(screen.getByText(q.prompt)).toBeTruthy()
    expect(screen.getAllByText(/A (market|regulations) question numbered/)).toHaveLength(1)
  })

  it('unflags on a second tap', async () => {
    const user = userEvent.setup()
    await startASitting(user)

    const flag = screen.getByRole('button', { name: 'Flag for review' })
    await user.click(flag)
    await user.click(flag)
    expect(flag.getAttribute('aria-pressed')).toBe('false')
    await submit(user)
    expect(screen.queryByText(/you got it right/i)).toBeNull()
    expect(screen.queryByRole('button', { name: /^Flagged/ })).toBeNull()
  })

  it('offers a way back to the flagged questions before submitting', async () => {
    const user = userEvent.setup()
    await startASitting(user)

    const first = promptOnScreen(BANK)
    await user.click(screen.getByRole('button', { name: 'Flag for review' }))
    await user.click(screen.getByRole('button', { name: 'Skip' }))
    expect(screen.queryByText(first.prompt)).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Submit' }))
    await user.click(screen.getByRole('button', { name: /Go to flagged/ }))
    expect(screen.getByText(first.prompt)).toBeTruthy()
  })
})

describe('Practice tests', () => {
  it('serves the practice test its own questions, not the drill bank', async () => {
    const user = userEvent.setup()
    render(<StoreProvider><Exam /></StoreProvider>)
    await user.click(await screen.findByRole('button', { name: 'Start Practice test A' }))
    await screen.findByRole('group', { name: /answer options/i })

    expect(screen.getByText(/1\/3/)).toBeTruthy()
    expect(promptOnScreen(PRACTICE).id).toMatch(/^practice-/)
  })

  it('never puts a practice question in the mixed mock', async () => {
    const user = userEvent.setup()
    await startASitting(user)
    await submit(user)
    expect(screen.queryByText(/A practice-test question/)).toBeNull()
    expect(screen.getAllByText(/A (market|regulations) question numbered/)).toHaveLength(6)
  })

  it('asks before a new paper abandons an open sitting', async () => {
    const user = userEvent.setup()
    render(<StoreProvider><Exam /></StoreProvider>)
    await user.click(await screen.findByRole('button', { name: 'Start Mixed mock' }))
    await screen.findByRole('group', { name: /answer options/i })
    // Leave the sitting open and return to the intro, as the back gesture does.
    window.history.back()
    await screen.findByRole('button', { name: /Resume Mixed mock/ })

    await user.click(screen.getByRole('button', { name: 'Start Practice test A' }))
    expect(screen.getByText(/abandons the open Mixed mock/)).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Keep it' }))
    expect(screen.queryByText(/abandons the open/)).toBeNull()
  })
})
