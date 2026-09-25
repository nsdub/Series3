import { useEffect, useRef } from 'react'

/**
 * Makes the device back button close a view instead of leaving the app.
 *
 * Every view in this app is React state rather than a route, so without this
 * Android's back button — and the browser's, and an iOS edge swipe — walks out
 * of the app entirely. Opening a study section and pressing back closed the
 * whole thing instead of returning to the list.
 *
 * While `active`, one history entry is pushed. Pressing back pops it and calls
 * `dismiss`. Closing the view by any other route (a Done button, say) removes
 * the entry again so the stack does not grow with every open and close.
 *
 * The pushed entry inherits whatever state was already there, so the tab a
 * view was opened from survives the round trip.
 */
export function useBackDismiss(active: boolean, dismiss: () => void): void {
  const dismissRef = useRef(dismiss)
  dismissRef.current = dismiss

  useEffect(() => {
    if (!active) return

    const token = `pit-${Date.now()}-${Math.random().toString(36).slice(2)}`
    const previous = (window.history.state ?? {}) as Record<string, unknown>
    window.history.pushState({ ...previous, overlay: token }, '')

    /**
     * Dismiss only when the entry that was popped was this guard's own.
     *
     * Overlays nest: a study section pushes one entry and the quiz inside it
     * pushes another. An unconditional handler meant that unwinding the inner
     * entry — which is what closing the quiz does — also fired every guard
     * beneath it, so leaving the quiz closed the section the reader was in
     * and returned them to the list. After a pop, `history.state` describes
     * the entry now current: if it still carries this token, this guard's
     * entry survived and there is nothing to dismiss.
     */
    const onPop = () => {
      const current = window.history.state as { overlay?: string } | null
      if (current?.overlay === token) return
      dismissRef.current()
    }
    window.addEventListener('popstate', onPop)

    return () => {
      window.removeEventListener('popstate', onPop)
      // Only unwind the entry if it is still the current one. After a real
      // back press it has already been popped, and calling back() again here
      // would skip an extra entry the user did not ask to leave.
      const current = window.history.state as { overlay?: string } | null
      if (current?.overlay === token) {
        window.history.back()
        return
      }
      // Not current, but possibly still on the stack: nested views closing in
      // one commit (finishing a quiz returns to the section list, closing the
      // quiz and the section together) leave this entry under the inner
      // guard's, which that guard is unwinding. Once its back() lands, this
      // entry is current and is unwound too. After a real back press the entry
      // is already gone, the check fails, and nothing happens.
      window.addEventListener('popstate', () => {
        const now = window.history.state as { overlay?: string } | null
        if (now?.overlay === token) window.history.back()
      }, { once: true })
    }
  }, [active])
}

/**
 * Keeps the selected tab in history, so back returns to the previous tab
 * rather than leaving the app. From the first tab of the session, back leaves,
 * which is what a browser and an Android launcher both expect.
 */
export function useTabHistory<T extends string>(
  tab: T,
  setTab: (next: T) => void,
): (next: T) => void {
  const setTabRef = useRef(setTab)
  setTabRef.current = setTab

  useEffect(() => {
    // Unconditional: the entry the app opened on has to carry the starting
    // tab, or the first back press finds no tab to return to and the handler
    // does nothing.
    const existing = (window.history.state ?? {}) as Record<string, unknown>
    window.history.replaceState({ ...existing, tab }, '')

    const onPop = (event: PopStateEvent) => {
      const next = (event.state as { tab?: T } | null)?.tab
      if (next) setTabRef.current(next)
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
    // Runs once: `tab` is only read to seed the first entry.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (next: T) => {
    if (next === tab) return
    const existing = (window.history.state ?? {}) as Record<string, unknown>
    window.history.pushState({ ...existing, tab: next }, '')
    setTabRef.current(next)
  }
}
