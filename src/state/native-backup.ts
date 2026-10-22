import { Capacitor } from '@capacitor/core'
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem'

/**
 * A second copy of the progress document, in a file in the app's own data
 * directory.
 *
 * Progress lives in the web view's IndexedDB, and iOS may clear a web view's
 * storage when the phone runs short of space. A file in the app container is
 * kept with the app, so `loadState` merges it back in and a cleared IndexedDB
 * costs nothing. Outside the native apps (development, tests) both calls do
 * nothing.
 */
const PATH = 'progress.json'

export async function backupState(state: unknown): Promise<void> {
  if (!Capacitor.isNativePlatform()) return
  try {
    await Filesystem.writeFile({
      path: PATH,
      data: JSON.stringify(state),
      directory: Directory.Data,
      encoding: Encoding.UTF8,
    })
  } catch {
    // The IndexedDB copy is still there; the next save tries again.
  }
}

/** The backed-up document, unvalidated, or null when there is none. */
export async function readBackup(): Promise<unknown> {
  if (!Capacitor.isNativePlatform()) return null
  try {
    const { data } = await Filesystem.readFile({ path: PATH, directory: Directory.Data, encoding: Encoding.UTF8 })
    return typeof data === 'string' ? (JSON.parse(data) as unknown) : null
  } catch {
    return null
  }
}
