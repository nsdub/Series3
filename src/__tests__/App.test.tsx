// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

// IndexedDB is absent in jsdom, and these tests are about navigation rather
// than persistence.
vi.mock('../state/db', () => ({
  loadState: async () => (await import('../lib/merge')).emptyState('2026-10-07'),
  saveState: async () => undefined,
}))

// The real bank is 755 questions; one is enough to render a drill card.
vi.mock('../content', () => ({
  BANK: [{
    id: 'probe-1',
    part: 'market' as const,
    topic: 'mk.margin',
    format: 'mc' as const,
    prompt: 'A probe question about margin mechanics',
    options: ['First option', 'Second option'],
    answer: 0,
    explanation: 'An explanation long enough to be substantive for the reader.',
    citation: 'Exchange margin rules',
    difficulty: 2 as const,
  }],
}))

// jsdom has no IntersectionObserver. The reader uses one to notice the end of
// a section; these tests never scroll, so a stub that never fires is right.
class NeverIntersects {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
  takeRecords(): [] { return [] }
  readonly root = null
  readonly rootMargin = ''
  readonly thresholds: readonly number[] = []
}
vi.stubGlobal('IntersectionObserver', NeverIntersects)

const { StoreProvider } = await import('../state/store')
const { default: App } = await import('../App')

afterEach(cleanup)

function renderApp() {
  return render(<StoreProvider><App /></StoreProvider>)
}

/**
 * Opens the reader on one study section, which is the state that used to break
 * the Settings gear.
 */
async function openAStudySection(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole('button', { name: /^Learn$/ }))
  const section = await screen.findByRole('button', { name: /Segregation of Customer Funds/ })
  await user.click(section)
  await screen.findByRole('button', { name: /Start the quiz/ })
}

describe('Settings', () => {
  it('opens from the drill screen', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(await screen.findByRole('button', { name: /settings/i }))
    expect(await screen.findByRole('heading', { name: 'Settings' })).toBeTruthy()
  })

  /**
   * A smoke check, not the regression guard.
   *
   * In a real browser the pre-fix code failed here: unmounting Learn fired a
   * back-guard cleanup whose popstate dismissed Settings before it was seen.
   * jsdom sequences history.back() against the following pushState
   * differently, so this assertion passes against the broken code too. The
   * test below is the one that catches it.
   */
  it('opens from inside an open study section', async () => {
    const user = userEvent.setup()
    renderApp()
    await openAStudySection(user)

    await user.click(screen.getByRole('button', { name: /settings/i }))

    // Settings used to be swapped in for the whole tree. Unmounting Learn fired
    // its back-guard cleanup, and the resulting popstate dismissed Settings
    // before the reader ever saw it.
    expect(await screen.findByRole('heading', { name: 'Settings' })).toBeTruthy()
  })

  // Regression: ISSUE-020 — Settings replaced the whole tree, so opening it
  // from a study section unmounted the reader; the gear opened nothing and
  // closing Settings landed on the section list.
  // Found by /qa on 2026-09-22
  // Report: .gstack/qa-reports/qa-report-series3-2026-09-22.md
  it('returns to the section that was open, not to the section list', async () => {
    const user = userEvent.setup()
    renderApp()
    await openAStudySection(user)

    await user.click(screen.getByRole('button', { name: /settings/i }))
    await screen.findByRole('heading', { name: 'Settings' })
    await user.click(screen.getByRole('button', { name: 'Done' }))

    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Settings' })).toBeNull())
    expect(screen.getByRole('button', { name: /Start the quiz/ })).toBeTruthy()
  })
})
