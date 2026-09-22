import { useEffect, useState } from 'react'
import { registerSW } from 'virtual:pwa-register'

/**
 * Keeps a running app up to date without making the reader close it.
 *
 * The service worker only looked for a new version at page load, so an app
 * left open on a phone never noticed one had shipped. This polls while the app
 * runs, and again whenever it comes back to the foreground.
 *
 * When an update is ready it is applied on the next hidden-to-visible
 * transition rather than immediately: reloading someone mid-question is worse
 * than a few minutes on the previous build, and coming back to the app is the
 * one moment a reload costs nothing. A control is offered for taking it sooner.
 */

const POLL_MS = 60_000

let applyUpdate: ((reload?: boolean) => Promise<void>) | null = null
let updateReady = false
const listeners = new Set<(ready: boolean) => void>()

function announce(ready: boolean) {
  updateReady = ready
  for (const listener of listeners) listener(ready)
}

export function startUpdateWatch(): void {
  if (typeof window === 'undefined') return

  applyUpdate = registerSW({
    immediate: true,
    onNeedRefresh() {
      announce(true)
    },
    onRegisteredSW(_url, registration) {
      if (!registration) return

      const check = () => {
        // A failed check is not worth surfacing: the app works, it is just not
        // the newest build yet, and the next poll will try again.
        void registration.update().catch(() => undefined)
      }

      window.setInterval(check, POLL_MS)

      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState !== 'visible') return
        // Back in the foreground: take a waiting update now, since a reload
        // here interrupts nothing, and otherwise look for a new one.
        if (updateReady) void applyUpdate?.(true)
        else check()
      })
    },
  })
}

/** True once a new version is installed and waiting to be taken. */
export function useUpdateReady(): { ready: boolean; apply: () => void } {
  const [ready, setReady] = useState(updateReady)

  useEffect(() => {
    listeners.add(setReady)
    return () => { listeners.delete(setReady) }
  }, [])

  return { ready, apply: () => { void applyUpdate?.(true) } }
}
