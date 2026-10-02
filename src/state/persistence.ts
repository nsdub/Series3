/**
 * Asks the browser not to evict this origin's storage.
 *
 * A browser short of space may clear an origin's IndexedDB and Cache Storage
 * together. That takes the study progress and the offline copy of the app at
 * once, and the reader finds out the next time they open it with no
 * connection. A persisted origin is exempt.
 *
 * Only an installed copy asks. Chrome and Safari decide without prompting and
 * grant it to installed apps; Firefox shows a permission prompt, which someone
 * trying the app in a browser tab should not meet. An installed copy is also
 * the one that is expected to work offline.
 */
export async function requestPersistentStorage(): Promise<boolean> {
  try {
    const storage = typeof navigator === 'undefined' ? undefined : navigator.storage
    if (!storage?.persist || !storage.persisted) return false
    if (await storage.persisted()) return true
    if (!isInstalled()) return false
    return await storage.persist()
  } catch {
    return false
  }
}

/** Running from the home screen or as an installed app rather than in a tab. */
function isInstalled(): boolean {
  if (typeof window === 'undefined') return false
  if (window.matchMedia?.('(display-mode: standalone)').matches) return true
  // iOS Safari before display-mode support reports a home-screen launch here.
  return (navigator as Navigator & { standalone?: boolean }).standalone === true
}
