// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { useBackDismiss, useTabHistory } from '../history'

afterEach(cleanup)

/**
 * Fires a back navigation the way a device back button does.
 *
 * jsdom queues the navigation and dispatches popstate on a later task, so the
 * caller waits on the resulting state rather than on a fixed tick.
 */
/**
 * jsdom keeps one history stack for the whole file, so a test that presses
 * back can land on an entry a previous test left behind. Pushing a spacer
 * first makes the current entry this test's own.
 */
function freshEntry() {
  window.history.pushState({}, '')
  window.history.replaceState({}, '')
}

async function pressBack() {
  await act(async () => {
    window.history.back()
    await new Promise((resolve) => setTimeout(resolve, 20))
  })
}

function Overlay() {
  const [open, setOpen] = useState(false)
  useBackDismiss(open, () => setOpen(false))
  return (
    <div>
      <button type="button" onClick={() => setOpen(true)}>open</button>
      {open ? <button type="button" onClick={() => setOpen(false)}>close</button> : null}
      <span data-testid="state">{open ? 'open' : 'shut'}</span>
    </div>
  )
}

describe('useBackDismiss', () => {
  it('closes the view on back instead of leaving the app', async () => {
    freshEntry()
    const user = userEvent.setup()
    render(<Overlay />)

    await user.click(screen.getByText('open'))
    expect(screen.getByTestId('state').textContent).toBe('open')

    await pressBack()
    await waitFor(() => expect(screen.getByTestId('state').textContent).toBe('shut'))
  })

  it('does not grow the history stack when closed by a button', async () => {
    const user = userEvent.setup()
    render(<Overlay />)
    const before = window.history.length

    for (let i = 0; i < 3; i++) {
      await user.click(screen.getByText('open'))
      await act(async () => {
        await user.click(screen.getByText('close'))
        await new Promise((resolve) => setTimeout(resolve, 0))
      })
    }

    // Opening and closing three times should leave the depth where it started,
    // give or take the entry in flight — not three entries deeper.
    expect(window.history.length - before).toBeLessThanOrEqual(1)
  })

  it('pushes nothing while the view is closed', () => {
    const before = window.history.length
    render(<Overlay />)
    expect(window.history.length).toBe(before)
  })

  it('preserves other history state on the entry it pushes', async () => {
    freshEntry()
    window.history.replaceState({ marker: 'kept' }, '')
    const user = userEvent.setup()
    render(<Overlay />)
    await user.click(screen.getByText('open'))
    expect((window.history.state as { marker?: string }).marker).toBe('kept')
  })
})

function Nested() {
  const [outer, setOuter] = useState(false)
  const [inner, setInner] = useState(false)
  useBackDismiss(outer, () => setOuter(false))
  useBackDismiss(inner, () => setInner(false))
  return (
    <div>
      <button type="button" onClick={() => setOuter(true)}>outer</button>
      <button type="button" onClick={() => setInner(true)}>inner</button>
      <button type="button" onClick={() => { setInner(false); setOuter(false) }}>both</button>
      <span data-testid="nested">{`${outer}/${inner}`}</span>
    </div>
  )
}

describe('useBackDismiss, nested views closed together', () => {
  // Finishing a section quiz closes the quiz and the section in one commit.
  // The section's entry sat under the quiz's, so only the quiz's was unwound,
  // leaving a dead entry that swallowed the next back press.
  it('unwinds both entries', async () => {
    freshEntry()
    const user = userEvent.setup()
    render(<Nested />)
    const start = window.history.length

    await user.click(screen.getByText('outer'))
    await user.click(screen.getByText('inner'))
    expect(window.history.length).toBe(start + 2)

    await act(async () => {
      await user.click(screen.getByText('both'))
      await new Promise((resolve) => setTimeout(resolve, 50))
    })

    expect(screen.getByTestId('nested').textContent).toBe('false/false')
    expect((window.history.state as { overlay?: string } | null)?.overlay).toBeUndefined()
  })
})

function Tabs() {
  const [tab, setTab] = useState<'a' | 'b'>('a')
  const go = useTabHistory(tab, setTab)
  return (
    <div>
      <button type="button" onClick={() => go('a')}>to a</button>
      <button type="button" onClick={() => go('b')}>to b</button>
      <span data-testid="tab">{tab}</span>
    </div>
  )
}

describe('useTabHistory', () => {
  it('returns to the previous tab on back', async () => {
    freshEntry()
    const user = userEvent.setup()
    render(<Tabs />)

    await user.click(screen.getByText('to b'))
    expect(screen.getByTestId('tab').textContent).toBe('b')

    await pressBack()
    await waitFor(() => expect(screen.getByTestId('tab').textContent).toBe('a'))
  })

  it('ignores a repeat selection of the current tab', async () => {
    freshEntry()
    const user = userEvent.setup()
    render(<Tabs />)
    const before = window.history.length
    await user.click(screen.getByText('to a'))
    expect(window.history.length).toBe(before)
  })
})

describe('regression', () => {
  it('leaves the app when back is pressed with nothing open', async () => {
    // Nothing to assert beyond not throwing: with no pushed entry the browser
    // handles back itself, which is what should happen from the root view.
    const spy = vi.spyOn(window.history, 'back')
    render(<Overlay />)
    await pressBack()
    expect(spy).toHaveBeenCalled()
    spy.mockRestore()
  })
})

/**
 * Two overlays stacked the way a study section and its quiz are: the quiz
 * lives inside the open section, so closing the quiz must leave the section
 * open behind it.
 */
function NestedOverlays() {
  const [outer, setOuter] = useState(false)
  const [inner, setInner] = useState(false)
  useBackDismiss(outer, () => setOuter(false))
  useBackDismiss(inner, () => setInner(false))
  return (
    <div>
      <button type="button" onClick={() => setOuter(true)}>open outer</button>
      {outer ? <button type="button" onClick={() => setInner(true)}>open inner</button> : null}
      {inner ? <button type="button" onClick={() => setInner(false)}>close inner</button> : null}
      <span data-testid="outer">{outer ? 'outer-open' : 'outer-shut'}</span>
      <span data-testid="inner">{inner ? 'inner-open' : 'inner-shut'}</span>
    </div>
  )
}

describe('nested overlays', () => {
  // Regression: ISSUE-025 — closing the section quiz also closed the section
  // Found by /qa on 2026-09-22
  // Report: .gstack/qa-reports/qa-report-series3-2026-09-22.md
  it('keeps the outer view open when the inner one is closed by a button', async () => {
    freshEntry()
    const user = userEvent.setup()
    render(<NestedOverlays />)

    await user.click(screen.getByText('open outer'))
    await user.click(screen.getByText('open inner'))
    expect(screen.getByTestId('outer').textContent).toBe('outer-open')
    expect(screen.getByTestId('inner').textContent).toBe('inner-open')

    // The inner guard unwinds its own entry, which fires a popstate. The outer
    // guard must ignore it: its entry is still the current one.
    await act(async () => {
      await user.click(screen.getByText('close inner'))
      await new Promise((resolve) => setTimeout(resolve, 30))
    })

    expect(screen.getByTestId('inner').textContent).toBe('inner-shut')
    expect(screen.getByTestId('outer').textContent).toBe('outer-open')
  })

  it('unwinds one layer per back press', async () => {
    freshEntry()
    const user = userEvent.setup()
    render(<NestedOverlays />)

    await user.click(screen.getByText('open outer'))
    await user.click(screen.getByText('open inner'))

    await pressBack()
    await waitFor(() => expect(screen.getByTestId('inner').textContent).toBe('inner-shut'))
    expect(screen.getByTestId('outer').textContent).toBe('outer-open')

    await pressBack()
    await waitFor(() => expect(screen.getByTestId('outer').textContent).toBe('outer-shut'))
  })
})
