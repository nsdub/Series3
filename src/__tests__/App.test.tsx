// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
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
async function openAStudySection(
  user: ReturnType<typeof userEvent.setup>,
  name: RegExp = /Segregation of Customer Funds/,
) {
  await user.click(await screen.findByRole('button', { name: /^Learn$/ }))
  await user.click(await screen.findByRole('button', { name }))
  await screen.findByRole('button', { name: /Start the quiz/ })
}

// The mocked bank is one mk.margin question, so this is the only section
// whose quiz has anything to serve.
const QUIZZABLE = /Margin, Settlement, Delivery & Exercise/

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

describe('scroll containers', () => {
  // Regression: ISSUE-014 — the list, the reader and the glossary shared one
  // scroll container, so opening a section from halfway down the list dropped
  // the reader into the middle of the article.
  // Found by /qa on 2026-09-22
  // Report: .gstack/qa-reports/qa-report-series3-2026-09-22.md
  //
  // jsdom has no layout, so scrollTop cannot be exercised directly. The
  // mechanism can: a view must get its own DOM node rather than inherit the
  // previous view's, because scrollTop lives on the node.
  it('gives the reader a different scroll node from the section list', async () => {
    const user = userEvent.setup()
    renderApp()

    await user.click(await screen.findByRole('button', { name: /^Learn$/ }))
    await screen.findByRole('button', { name: /Segregation of Customer Funds/ })
    const listNode = document.querySelector('.scroll')
    expect(listNode).toBeTruthy()

    await user.click(screen.getByRole('button', { name: /Segregation of Customer Funds/ }))
    await screen.findByRole('button', { name: /Start the quiz/ })
    const readerNode = document.querySelector('.scroll')

    expect(readerNode).toBeTruthy()
    expect(readerNode).not.toBe(listNode)
  })

  it('gives the glossary a different scroll node from the section list', async () => {
    const user = userEvent.setup()
    renderApp()

    await user.click(await screen.findByRole('button', { name: /^Learn$/ }))
    await screen.findByRole('button', { name: /Glossary/ })
    const listNode = document.querySelector('.scroll')

    await user.click(screen.getByRole('button', { name: /Glossary/ }))
    await screen.findByRole('heading', { name: 'Glossary' })

    expect(document.querySelector('.scroll')).not.toBe(listNode)
  })

  it('gives each section its own scroll node', async () => {
    const user = userEvent.setup()
    renderApp()

    await user.click(await screen.findByRole('button', { name: /^Learn$/ }))
    await user.click(await screen.findByRole('button', { name: /Segregation of Customer Funds/ }))
    await screen.findByRole('button', { name: /Start the quiz/ })
    const first = document.querySelector('.scroll')

    await user.click(screen.getByRole('button', { name: /Sections/ }))
    await user.click(await screen.findByRole('button', { name: /Arbitration, Reparations & Complaints/ }))
    await screen.findByRole('button', { name: /Start the quiz/ })

    expect(document.querySelector('.scroll')).not.toBe(first)
  })
})

/**
 * jsdom's scrollTop setter is a no-op, since nothing has a layout box. A real
 * accessor makes the positions the reader saves and restores observable.
 */
function stubScrollTop() {
  const scrolled = new WeakMap<Element, number>()
  Object.defineProperty(Element.prototype, 'scrollTop', {
    configurable: true,
    get(this: Element) { return scrolled.get(this) ?? 0 },
    set(this: Element, value: number) { scrolled.set(this, value) },
  })
}

describe('the study reader', () => {
  // Regression: keying each view fixed a section opening mid-article
  // (ISSUE-014) but cost the reader its place across the section quiz — and
  // the quiz button is at the very bottom, so that is always where you leave
  // from. Measured on one section: returning put you at 0 of 4796.
  // Found by /qa on 2026-09-22
  // Report: .gstack/qa-reports/qa-report-series3-2026-09-22.md
  it('keeps its place across the section quiz', async () => {
    stubScrollTop()
    const user = userEvent.setup()
    renderApp()
    await openAStudySection(user, QUIZZABLE)

    document.querySelector('.scroll')!.scrollTop = 4796

    await user.click(screen.getByRole('button', { name: /Start the quiz/ }))
    await screen.findByText(/Question 1 of/)
    await user.click(screen.getByRole('button', { name: QUIZZABLE }))
    await screen.findByRole('button', { name: /Start the quiz/ })

    expect(document.querySelector('.scroll')!.scrollTop).toBe(4796)
  })

  it('starts at the title when the section is closed and opened again', async () => {
    stubScrollTop()
    const user = userEvent.setup()
    renderApp()
    await openAStudySection(user)

    document.querySelector('.scroll')!.scrollTop = 4796

    await user.click(screen.getByRole('button', { name: /Sections/ }))
    await screen.findByRole('button', { name: /Segregation of Customer Funds/ })
    await user.click(screen.getByRole('button', { name: /Segregation of Customer Funds/ }))
    await screen.findByRole('button', { name: /Start the quiz/ })

    expect(document.querySelector('.scroll')!.scrollTop).toBe(0)
  })
})

describe('returning to the Learn list', () => {
  const onTheList = () => screen.findByRole('button', { name: /Segregation of Customer Funds/ })

  it('goes back to the list when a section quiz is finished', async () => {
    const user = userEvent.setup()
    renderApp()
    await openAStudySection(user, QUIZZABLE)

    await user.click(screen.getByRole('button', { name: /Start the quiz/ }))
    await user.click(await screen.findByRole('button', { name: /First option/ }))
    await user.click(await screen.findByRole('button', { name: /See how you did/ }))
    await user.click(await screen.findByRole('button', { name: 'Back to Learn' }))

    await onTheList()
    expect(screen.queryByRole('button', { name: /Start the quiz/ })).toBeNull()
  })

  it('goes back to the list when the Learn tab is tapped inside a section', async () => {
    const user = userEvent.setup()
    renderApp()
    await openAStudySection(user)

    await user.click(screen.getByRole('button', { name: /^Learn$/ }))

    await onTheList()
    expect(screen.queryByRole('button', { name: /Start the quiz/ })).toBeNull()
  })

  it('goes back to the list when the Learn tab is tapped mid-quiz', async () => {
    const user = userEvent.setup()
    renderApp()
    await openAStudySection(user, QUIZZABLE)
    await user.click(screen.getByRole('button', { name: /Start the quiz/ }))
    await screen.findByText(/Question 1 of/)

    await user.click(screen.getByRole('button', { name: /^Learn$/ }))

    await onTheList()
    expect(screen.queryByText(/Question 1 of/)).toBeNull()
  })
})

describe('the score band on the Exam tab', () => {
  async function openTheExamTab(user: ReturnType<typeof userEvent.setup>) {
    renderApp()
    await user.click(await screen.findByRole('button', { name: /^Exam$/ }))
    await screen.findByRole('heading', { name: 'The real thing' })
  }

  // Regression: the band was hidden for the whole tab, and the settings
  // control lives in it — so the exam intro and the result screen had no way
  // into Settings, which is the only route to the sync code, the exam date
  // and the reset.
  // Found by /qa on 2026-09-22
  // Report: .gstack/qa-reports/qa-report-series3-2026-09-22.md
  it('keeps the settings control on the intro screen', async () => {
    const user = userEvent.setup()
    await openTheExamTab(user)

    expect(screen.getByRole('button', { name: /settings/i })).toBeTruthy()
  })

  it('opens Settings from the exam intro screen', async () => {
    const user = userEvent.setup()
    await openTheExamTab(user)

    await user.click(screen.getByRole('button', { name: /settings/i }))

    expect(await screen.findByRole('heading', { name: 'Settings' })).toBeTruthy()
  })

  it('hides it while a sitting is under way', async () => {
    const user = userEvent.setup()
    await openTheExamTab(user)

    await user.click(screen.getByRole('button', { name: 'Start Mixed mock' }))
    await screen.findByRole('group', { name: /answer options/i })

    // A sitting should read like the test centre, not like a game with a
    // running total beside it.
    expect(screen.queryByRole('button', { name: /settings/i })).toBeNull()
    expect(screen.queryByText('Score')).toBeNull()
  })

  it('brings it back on the result screen', async () => {
    const user = userEvent.setup()
    await openTheExamTab(user)

    await user.click(screen.getByRole('button', { name: 'Start Mixed mock' }))
    await screen.findByRole('group', { name: /answer options/i })
    await user.click(screen.getByRole('button', { name: 'Submit' }))
    const dialog = screen.getByRole('dialog', { name: /submit this sitting/i })
    await user.click(within(dialog).getByRole('button', { name: 'Submit' }))
    await screen.findByText(/to review/)

    expect(screen.getByRole('button', { name: /settings/i })).toBeTruthy()
  })

  it('brings it back on the other tabs when a sitting is left behind', async () => {
    const user = userEvent.setup()
    await openTheExamTab(user)

    await user.click(screen.getByRole('button', { name: 'Start Mixed mock' }))
    await screen.findByRole('group', { name: /answer options/i })
    expect(screen.queryByRole('button', { name: /settings/i })).toBeNull()

    await user.click(screen.getByRole('button', { name: /^Drill$/ }))

    expect(await screen.findByRole('button', { name: /settings/i })).toBeTruthy()
  })
})
