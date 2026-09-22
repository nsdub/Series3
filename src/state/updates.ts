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

  waiting.postMessage({ type: 'SKIP_WAITING' })

  window.setTimeout(() => {
    if (registration?.waiting) window.location.reload()
  }, HANDOVER_GRACE_MS)
}

export function startUpdateWatch(): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return

  /**
   * Whether a worker was already in charge when the page loaded.
   *
   * On a first visit there is none, and clientsClaim makes the fresh worker
   * take over straight away — which fires controllerchange for a page that is
   * already running the newest assets. Reloading there would bounce every
   * first-time visitor for nothing. Only an update is worth a reload.
   */
  const hadController = Boolean(navigator.serviceWorker.controller)

  let reloading = false
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return
    reloading = true
    window.location.reload()
  })

  void navigator.serviceWorker.register(SW_URL).then((reg) => {
    registration = reg
    watchForInstall(reg)
    noteWaiting(reg)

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
