import { useEffect, useState } from 'react'

/**
 * Keeps a running app up to date without making the reader close it.
 *
 * The service worker only looked for a new version at page load, so an app
 * left open on a phone never noticed one had shipped. This polls while the app
 * runs, and again whenever it returns to the foreground.
 *
 * When an update is ready it is applied on the next hidden-to-visible
 * transition rather than the moment it lands: reloading someone mid-question
 * is worse than a few minutes on the previous build, and coming back to the
 * app is the one point at which a reload costs nothing. A control is offered
 * for taking it sooner.
 *
 * The waiting worker is detected directly rather than through a registration
 * helper's callback. An earlier version relied on that callback, it silently
 * never fired, and the update sat waiting forever with nothing to say so.
 */

const POLL_MS = 60_000
const SW_URL = '/sw.js'

let registration: ServiceWorkerRegistration | null = null
let updateReady = false
const listeners = new Set<(ready: boolean) => void>()

function announce(ready: boolean): void {
  if (updateReady === ready) return
  updateReady = ready
  for (const listener of listeners) listener(ready)
}

/**
 * A worker in `waiting` is a build that has downloaded and installed but has
 * not taken over. That state is the whole signal — no callback needed.
 */
function noteWaiting(reg: ServiceWorkerRegistration): void {
  if (reg.waiting && navigator.serviceWorker.controller) announce(true)
}

function watchForInstall(reg: ServiceWorkerRegistration): void {
  reg.addEventListener('updatefound', () => {
    const installing = reg.installing
    if (!installing) return
    installing.addEventListener('statechange', () => {
      if (installing.state === 'installed') noteWaiting(reg)
    })
  })
}

const HANDOVER_GRACE_MS = 2500

/**
 * Take the waiting build.
 *
 * The normal path is to ask the waiting worker to skip waiting and let
 * `controllerchange` trigger the reload. That message is not guaranteed to be
 * honoured — some environments leave the worker in `installed` regardless —
 * so if the handover has not happened shortly afterwards the page reloads on
 * its own. A reload releases this client, which lets the waiting worker
 * activate, so the update lands either way.
 */
export function applyUpdate(): void {
  const waiting = registration?.waiting
  if (!waiting) return

  const controllerAtApply = navigator.serviceWorker.controller
  waiting.postMessage({ type: 'SKIP_WAITING' })

  window.setTimeout(() => {
    // Reload unless the handover already did it for us. Checking the
    // controller rather than the waiting worker matters: the worker can
    // activate while the page is left running the assets it started with.
    if (navigator.serviceWorker.controller === controllerAtApply) {
      window.location.reload()
    }
  }, HANDOVER_GRACE_MS)
}

export function startUpdateWatch(): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return

  /**
   * Whether a worker is in charge of this page.
   *
   * On a first visit there is none, and clientsClaim makes the fresh worker
   * take over straight away — a controllerchange for a page already running
   * the newest assets. Reloading there would bounce every first-time visitor
   * for nothing.
   *
   * This has to be a running flag rather than a snapshot taken at startup. An
   * earlier version captured it once, so a page that began uncontrolled stayed
   * marked uncontrolled forever and swallowed every later update's
   * controllerchange as though it were the first claim. The update installed,
   * the worker activated, and the page never reloaded.
   */
  let controlled = Boolean(navigator.serviceWorker.controller)

  let reloading = false
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!controlled) {
      // First claim on a fresh install: already current, nothing to reload for.
      controlled = true
      return
    }
    if (reloading) return
    reloading = true
    window.location.reload()
  })

  void navigator.serviceWorker.register(SW_URL).then((reg) => {
    registration = reg
    watchForInstall(reg)
    noteWaiting(reg)

    // Builds before 1.8.2 cached Google Fonts at runtime under these names.
    // The fonts are now precached with the app, and the worker removes only
    // its own outdated precaches, so these would otherwise stay on every
    // device that ran an older build.
    for (const name of ['google-fonts-stylesheets', 'google-fonts-webfonts']) {
      void caches.delete(name).catch(() => undefined)
    }

    const check = () => {
      // A failed check is not worth surfacing: the app works, it is simply not
      // the newest build yet, and the next poll will try again.
      void reg.update().then(() => noteWaiting(reg)).catch(() => undefined)
    }

    window.setInterval(check, POLL_MS)

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return
      if (updateReady) applyUpdate()
      else check()
    })
  }).catch(() => undefined)
}

/** True once a new version is installed and waiting to be taken. */
export function useUpdateReady(): { ready: boolean; apply: () => void } {
  const [ready, setReady] = useState(updateReady)

  useEffect(() => {
    listeners.add(setReady)
    setReady(updateReady)
    return () => { listeners.delete(setReady) }
  }, [])

  return { ready, apply: applyUpdate }
}
