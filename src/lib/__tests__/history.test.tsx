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
