import type { AppState } from './types.js'
import { emptyState } from './merge.js'

/**
 * The progress document's version, and the one place that upgrades an older
 * document to it.
 *
 * Old clients outlive deploys: the service worker keeps serving the build a
 * reader installed until they accept an update, so a phone can go on posting
 * a document shaped for last month's code. Anything that reads a document it
 * did not just create — IndexedDB on load, the sync endpoint on every request
 * — passes it through `migrateState` first.
 *
 * Changing the shape of `AppState` means: bump `STATE_VERSION`, add a step to
 * `MIGRATIONS` that turns a document of the previous version into the new
 * one, and add a test that feeds it a real document of the old shape. Never
 * bump the version without a step; a document that cannot be upgraded is
 * refused rather than guessed at, and refusing is how progress gets lost.
 */
export const STATE_VERSION = 1

type Doc = Record<string, unknown>

/**
 * `MIGRATIONS[n]` upgrades a version-n document to version n + 1. Empty while
 * there has only ever been one version.
 */
const MIGRATIONS: Record<number, (doc: Doc) => Doc> = {}

/**
 * Bring a stored or posted document up to `STATE_VERSION`.
 *
 * Returns null for anything that is not a progress document at all, and for a
 * document from a newer version than this code knows — the caller must not
 * overwrite that, because it was written by a newer build and holds fields
 * this one would drop.
 */
export function migrateState(raw: unknown): AppState | null {
  if (!isObject(raw)) return null
  let doc: Doc = raw
  let version = doc.version
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) return null
  if (version > STATE_VERSION) return null
  while (version < STATE_VERSION) {
    const step = MIGRATIONS[version]
    if (!step) return null
    doc = step(doc)
    version += 1
  }
  // Fields added within version 1 without a bump. Documents stored before
  // they existed lack them, and every reader expects them present.
  const base = emptyState()
  return {
    ...base,
    ...doc,
    readSections: (doc.readSections as AppState['readSections'] | undefined) ?? {},
    cards: (doc.cards as AppState['cards'] | undefined) ?? {},
    examDate: typeof doc.examDate === 'string' ? doc.examDate : base.examDate,
    examDateAt: typeof doc.examDateAt === 'number' ? doc.examDateAt : 0,
    lastSyncedAt: typeof doc.lastSyncedAt === 'number' ? doc.lastSyncedAt : null,
    version: STATE_VERSION,
  } as AppState
}

/**
 * Upper bounds on a document the sync endpoint will store.
 *
 * The endpoint is public, so these bound what one request can make it write.
 * Each is several times what a real reader produces: the bank is under a
 * thousand questions, a mock is 120, and nobody sits a thousand mocks.
 */
export const LIMITS = {
  questions: 10_000,
  cards: 5_000,
  attempts: 1_000,
  readSections: 500,
  attemptLength: 200,
  recent: 32,
  keyLength: 128,
} as const

/**
 * Full shape check of a current-version document.
 *
 * The endpoint used to check only the top-level fields, which let any caller
 * store arbitrary JSON under `questions` or `attempts`. Every record is now
 * checked, and every collection is capped.
 */
export function isAppState(value: unknown): value is AppState {
  if (!isObject(value)) return false
  const v = value
  if (v.version !== STATE_VERSION) return false
  if (!(v.syncCode === null || v.syncCode === undefined || shortString(v.syncCode))) return false
  if (typeof v.examDate !== 'string' || v.examDate.length > 10) return false
  if (!isTime(v.examDateAt)) return false
  if (!(v.lastSyncedAt === null || isTime(v.lastSyncedAt))) return false

  return (
    everyEntry(v.questions, LIMITS.questions, (key, r) =>
      isObject(r) && r.qid === key && isCount(r.seen) && isCount(r.correct) && isTime(r.lastAt) &&
      (r.points === undefined || (isCount(r.points) && r.points <= 1_000_000)) &&
      Array.isArray(r.recent) && r.recent.length <= LIMITS.recent &&
      r.recent.every((x) => typeof x === 'boolean')) &&
    everyEntry(v.cards, LIMITS.cards, (key, r) =>
      isObject(r) && r.cid === key && isCount(r.seen) && typeof r.known === 'boolean' &&
      isTime(r.lastAt)) &&
    everyEntry(v.readSections, LIMITS.readSections, (_key, at) => isTime(at)) &&
    everyEntry(v.attempts, LIMITS.attempts, (key, a) =>
      isObject(a) && a.id === key && a.mode === 'mock' && isTime(a.startedAt) &&
      (a.finishedAt === null || isTime(a.finishedAt)) && isCount(a.secondsLeft) &&
      Array.isArray(a.qids) && a.qids.length <= LIMITS.attemptLength &&
      a.qids.every(shortString) &&
      Array.isArray(a.answers) && a.answers.length <= LIMITS.attemptLength &&
      a.answers.every((x) => x === null || isCount(x)) &&
      (a.paper === undefined || shortString(a.paper)) &&
      (a.flagged === undefined || (Array.isArray(a.flagged) &&
        a.flagged.length <= LIMITS.attemptLength && a.flagged.every(isCount))))
  )
}

/** Migrate, then check. What the sync endpoint accepts. */
export function parseState(raw: unknown): AppState | null {
  const migrated = migrateState(raw)
  return migrated && isAppState(migrated) ? migrated : null
}

function isObject(value: unknown): value is Doc {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function shortString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= LIMITS.keyLength
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

function isTime(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

function everyEntry(
  value: unknown,
  max: number,
  check: (key: string, entry: unknown) => boolean,
): boolean {
  if (!isObject(value)) return false
  const entries = Object.entries(value)
  if (entries.length > max) return false
  return entries.every(([key, entry]) => key.length <= LIMITS.keyLength && check(key, entry))
}
