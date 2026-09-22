// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import type { Question } from '../../lib/types'

const BANK: Question[] = Array.from({ length: 4 }, (_, i) => ({
  id: `reg-${i}`,
  part: 'regulations',
  topic: 'reg.registration',
  format: 'mc',
  prompt: `A registration question numbered ${i}`,
  options: ['First option', 'Second option'],
  answer: 0,
  explanation: 'An explanation long enough to be substantive for the reader.',
  citation: 'CFTC Regulation 3.10',
  difficulty: 2,
}))

vi.mock('../../content', () => ({ BANK }))

/**
 * Loads with one question already answered wrong, which is the state that
 * produced "1 questions you got wrong last time".
 */
vi.mock('../../state/db', () => ({
  loadState: async () => {
    const { emptyState, recordAnswer } = await import('../../lib/merge')
    return recordAnswer(emptyState('2026-10-07'), 'reg-0', false)
  },
  saveState: async () => undefined,
}))

const { StoreProvider } = await import('../../state/store')
const { default: Progress } = await import('../Progress')

afterEach(cleanup)

describe('Progress', () => {
  // Regression: ISSUE-005 — "1 questions you got wrong last time"
  // Found by /qa on 2026-09-22
  // Report: .gstack/qa-reports/qa-report-series3-2026-09-22.md
  it('counts one miss in the singular', async () => {
    render(<StoreProvider><Progress /></StoreProvider>)

    const card = await screen.findByText(/you got wrong last time/)
    expect(card.textContent).toMatch(/^question you got wrong last time\. Drill it from the/)
    expect(card.textContent).not.toMatch(/questions you got wrong/)
  })

  // Regression: ISSUE-023 — a part card went red on the first answer, which
  // is a projection over an almost entirely unanswered bank.
  it('withholds the verdict until the projection means something', async () => {
    render(<StoreProvider><Progress /></StoreProvider>)

    expect(await screen.findByText('too early to call')).toBeTruthy()
    expect(screen.queryByText(/projected · need/)).toBeNull()
  })
})
