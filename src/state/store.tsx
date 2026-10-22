import {
  createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef,
  type ReactNode,
} from 'react'
import type { AppState, ExamAttempt, Question } from '../lib/types'
import { emptyState, mergeState, recordAnswer, recordCard } from '../lib/merge'
import { recordPoints } from '../lib/game'
import { loadState, saveState } from './db'
import { SYNC_URL, deleteRemote, syncNow, type SyncStatus } from './sync'
import { BANK } from '../content'
import { PRACTICE_QIDS } from '../content/practice'
import { generateSyncCode } from '../lib/sync-code'

/** One entry on the scrolling tape. */
export interface TapePrint {
  id: number
  ticker: string
  delta: number
  correct: boolean
}

export interface Session {
  /** Consecutive correct answers in this sitting. Resets on a miss, not on reload. */
  streak: number
  best: number
  prints: TapePrint[]
  /** Topics of the last few questions served, so the engine can avoid runs. */
  history: string[]
}

export interface Store {
  /**
   * Increments on every change to synced user data.
   *
   * The automatic sync needs to distinguish a change the reader made from the
   * state update that a completed sync produces. Without it, scheduling a sync
   * whenever state changes syncs forever in a loop.
   */
  revision: number
  state: AppState
  session: Session
  ready: boolean
  sync: { status: SyncStatus; message?: string }
  pit: string
}

export type Action =
  | { type: 'loaded'; state: AppState; pit: string }
  | { type: 'answer'; question: Question; correct: boolean; delta: number; at: number }
  | { type: 'served'; topic: string }
  | { type: 'attempt'; attempt: ExamAttempt }
  | { type: 'setSyncCode'; code: string | null }
  | { type: 'setExamDate'; date: string }
  | { type: 'markRead'; slug: string }
  | { type: 'reviewCard'; cid: string; known: boolean; at: number }
  | { type: 'markUnread'; slug: string }
  | { type: 'syncStatus'; status: SyncStatus; message?: string }
  | { type: 'merged'; serverState: AppState }
  | { type: 'setPit'; pit: string }
  | { type: 'reset' }

const MAX_PRINTS = 24
let printId = 0

export function reducer(store: Store, action: Action): Store {
  switch (action.type) {
    case 'loaded':
      return { ...store, state: action.state, pit: action.pit, ready: true }

    case 'answer': {
      const prevRecord = store.state.questions[action.question.id]
      const streak = action.correct ? store.session.streak + 1 : 0
      const print: TapePrint = {
        id: ++printId,
        ticker: action.question.topic,
        delta: action.delta,
        correct: action.correct,
      }
      return {
        ...store,
        revision: store.revision + 1,
        state: recordAnswer(
          store.state, action.question.id, action.correct, action.at,
          (prevRecord ? recordPoints(prevRecord, action.question) : 0) + action.delta,
        ),
        session: {
          ...store.session,
          streak,
          best: Math.max(store.session.best, streak),
          prints: [print, ...store.session.prints].slice(0, MAX_PRINTS),
        },
      }
    }

    case 'served':
      return {
        ...store,
        session: { ...store.session, history: [...store.session.history, action.topic].slice(-6) },
      }

    case 'attempt':
      return {
        ...store,
        revision: store.revision + 1,
        state: {
          ...store.state,
          attempts: { ...store.state.attempts, [action.attempt.id]: action.attempt },
        },
      }

    case 'markRead':
      return {
        ...store,
        revision: store.revision + 1,
        state: {
          ...store.state,
          readSections: { ...store.state.readSections, [action.slug]: Date.now() },
        },
      }

    case 'reviewCard':
      return {
        ...store,
        revision: store.revision + 1,
        state: recordCard(store.state, action.cid, action.known, action.at),
      }

    case 'markUnread': {
      const readSections = { ...store.state.readSections }
      delete readSections[action.slug]
      return { ...store, revision: store.revision + 1, state: { ...store.state, readSections } }
    }

    case 'setSyncCode':
      return { ...store, state: { ...store.state, syncCode: action.code } }

    case 'setExamDate':
      return {
        ...store,
        revision: store.revision + 1,
        state: { ...store.state, examDate: action.date, examDateAt: Date.now() },
      }

    case 'syncStatus':
      return { ...store, sync: { status: action.status, message: action.message } }

    case 'merged':
      // Merge into the live state, not into whatever snapshot was posted. The
      // request may have been in flight while more questions were answered,
      // and those answers must survive the round trip.
      return {
        ...store,
        state: { ...mergeState(store.state, action.serverState), lastSyncedAt: Date.now() },
        sync: { status: 'ok' },
      }

    case 'setPit':
      return { ...store, pit: action.pit }

    case 'reset':
      return {
        ...store,
        revision: store.revision + 1,
        state: emptyState(store.state.examDate),
        session: { streak: 0, best: 0, prints: [], history: [] },
      }
  }
}

interface StoreValue extends Store {
  /** The drill bank: every question except those held for the practice tests. */
  bank: Question[]
  /** Always-current state, for callbacks that must not be rebuilt each render. */
  stateRef: { readonly current: AppState }
  answer: (question: Question, correct: boolean, delta: number) => void
  noteServed: (topic: string) => void
  saveAttempt: (attempt: ExamAttempt) => void
  setExamDate: (date: string) => void
  markRead: (slug: string) => void
  markUnread: (slug: string) => void
  reviewCard: (cid: string, known: boolean) => void
  setPit: (pit: string) => void
  createSyncCode: () => string
  joinSyncCode: (code: string) => Promise<void>
  runSync: () => Promise<void>
  /**
   * Delete the server's copy of this code's progress and stop syncing on this
   * device. Local progress stays. Resolves to an error message, or null.
   */
  deleteSyncedCopy: () => Promise<string | null>
  resetProgress: () => void
}

const StoreContext = createContext<StoreValue | null>(null)

/**
 * What the drill, the section quizzes, the mixed mock and every progress
 * figure draw from: the bank less the practice-test questions, which are kept
 * unseen until the practice test itself.
 */
const DRILL_BANK = BANK.filter((q) => !PRACTICE_QIDS.has(q.id))

const PIT_KEY = 'pit.floor'

export function StoreProvider({ children }: { children: ReactNode }) {
  const [store, dispatch] = useReducer(reducer, {
    state: emptyState(),
    revision: 0,
    session: { streak: 0, best: 0, prints: [], history: [] },
    ready: false,
    sync: { status: 'idle' as SyncStatus },
    pit: 'outcry',
  })

  // Load once on mount. The chosen pit lives in localStorage rather than in
  // synced state: it is a per-device preference, and a phone in a dark room
  // and a desktop in daylight can reasonably want different floors.
  useEffect(() => {
    let cancelled = false
    void (async () => {
      const loaded = await loadState()
      let pit = 'outcry'
      try {
        pit = localStorage.getItem(PIT_KEY) ?? 'outcry'
      } catch {
        // Storage blocked; the default pit is fine.
      }
      if (!cancelled) dispatch({ type: 'loaded', state: loaded, pit })
    })()
    return () => { cancelled = true }
  }, [])

  // Persist on every state change once loaded. Skipping the pre-load writes
  // matters: otherwise the empty initial state overwrites real progress.
  const ready = store.ready
  const state = store.state
  useEffect(() => {
    if (!ready) return
    void saveState(state)
  }, [ready, state])

  useEffect(() => {
    document.documentElement.dataset.pit = store.pit
  }, [store.pit])

  // The latest state, readable from callbacks that must not be rebuilt on every
  // change. Reading through the ref is what keeps `runSync` and the drill's
  // question selection from operating on a stale snapshot.
  const stateRef = useRef(state)
  stateRef.current = state

  const answer = useCallback(
    (question: Question, correct: boolean, delta: number) =>
      dispatch({ type: 'answer', question, correct, delta, at: Date.now() }), [])
  const noteServed = useCallback((topic: string) => dispatch({ type: 'served', topic }), [])
  const saveAttempt = useCallback((attempt: ExamAttempt) => dispatch({ type: 'attempt', attempt }), [])
  const setExamDate = useCallback((date: string) => dispatch({ type: 'setExamDate', date }), [])
  const markRead = useCallback((slug: string) => dispatch({ type: 'markRead', slug }), [])
  const markUnread = useCallback((slug: string) => dispatch({ type: 'markUnread', slug }), [])
  const reviewCard = useCallback(
    (cid: string, known: boolean) => dispatch({ type: 'reviewCard', cid, known, at: Date.now() }), [])
  const resetProgress = useCallback(() => dispatch({ type: 'reset' }), [])
  const setPit = useCallback((next: string) => {
    try { localStorage.setItem(PIT_KEY, next) } catch { /* preference not persisted */ }
    dispatch({ type: 'setPit', pit: next })
  }, [])

  // The revision that has been successfully pushed. Anything above it is work
  // the server has not seen.
  const syncedRevision = useRef(0)
  const revisionRef = useRef(store.revision)
  revisionRef.current = store.revision

  const syncing = useRef(false)
  const resyncWanted = useRef(false)

  const runSync = useCallback(async (): Promise<void> => {
    // A request arriving mid-flight is remembered rather than dropped: it
    // represents answers given while the previous request was in the air, and
    // dropping it is how work goes unsynced.
    if (syncing.current) {
      resyncWanted.current = true
      return
    }
    syncing.current = true
    const attempted = revisionRef.current
    dispatch({ type: 'syncStatus', status: 'syncing' })
    const outcome = await syncNow(stateRef.current)
    if (outcome.status === 'ok' && outcome.serverState) {
      syncedRevision.current = attempted
      dispatch({ type: 'merged', serverState: outcome.serverState })
    } else {
      dispatch({ type: 'syncStatus', status: outcome.status, message: outcome.message })
    }
    syncing.current = false
    if (resyncWanted.current) {
      resyncWanted.current = false
      void runSync()
    }
  }, [])

  const hasCode = Boolean(state.syncCode)

  /**
   * Push shortly after the reader stops working.
   *
   * Sync used to fire only on mount, focus and reconnect, and nothing pushed
   * after an answer was recorded. Answering fifty questions on a phone and
   * then opening a laptop sent nothing: the phone had pulled on mount and
   * never pushed again. This is the fix — a short idle delay after the last
   * change, so a run of answers produces one request rather than fifty.
   */
  const revision = store.revision
  useEffect(() => {
    if (!ready || !hasCode) return
    if (revision === syncedRevision.current) return
    const timer = window.setTimeout(() => void runSync(), 4000)
    return () => window.clearTimeout(timer)
  }, [ready, hasCode, revision, runSync])

  useEffect(() => {
    if (!ready || !hasCode) return
    void runSync()

    /**
     * `visibilitychange` rather than `focus`: an installed app switched away
     * from on a phone frequently never fires a window focus event, which is
     * exactly the moment the work needs pushing.
     */
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        // Leaving. Push what is outstanding, with a beacon as the fallback for
        // the case where the page is torn down before a fetch can finish.
        if (revisionRef.current !== syncedRevision.current) {
          const code = stateRef.current.syncCode
          if (code && 'sendBeacon' in navigator) {
            // text/plain, because the endpoint is on another origin and a
            // beacon cannot make the preflight a JSON body would need. The
            // endpoint parses a string body as JSON.
            const body = new Blob(
              [JSON.stringify({ syncCode: code, state: stateRef.current })],
              { type: 'text/plain' },
            )
            if (navigator.sendBeacon(SYNC_URL, body)) {
              syncedRevision.current = revisionRef.current
              return
            }
          }
          void runSync()
        }
        return
      }
      // Returning. Pull whatever the other device did.
      void runSync()
    }

    const onOnline = () => void runSync()

    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('online', onOnline)
    window.addEventListener('pagehide', onVisibility)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('online', onOnline)
      window.removeEventListener('pagehide', onVisibility)
    }
  }, [ready, hasCode, runSync])

  const createSyncCode = useCallback(() => {
    const code = generateSyncCode()
    dispatch({ type: 'setSyncCode', code })
    return code
  }, [])

  const joinSyncCode = useCallback(async (code: string) => {
    dispatch({ type: 'setSyncCode', code })
    dispatch({ type: 'syncStatus', status: 'syncing' })
    const outcome = await syncNow({ ...stateRef.current, syncCode: code })
    if (outcome.status === 'ok' && outcome.serverState) {
      dispatch({ type: 'merged', serverState: outcome.serverState })
    } else {
      dispatch({ type: 'syncStatus', status: outcome.status, message: outcome.message })
    }
  }, [])

  const deleteSyncedCopy = useCallback(async (): Promise<string | null> => {
    const code = stateRef.current.syncCode
    if (!code) return null
    const outcome = await deleteRemote(code)
    if (!outcome.ok) return outcome.message ?? 'Delete failed.'
    dispatch({ type: 'setSyncCode', code: null })
    dispatch({ type: 'syncStatus', status: 'idle' })
    return null
  }, [])

  const value = useMemo<StoreValue>(() => ({
    ...store,
    bank: DRILL_BANK,
    stateRef,
    answer,
    noteServed,
    saveAttempt,
    setExamDate,
    markRead,
    markUnread,
    reviewCard,
    setPit,
    createSyncCode,
    joinSyncCode,
    runSync,
    deleteSyncedCopy,
    resetProgress,
  }), [
    store, answer, noteServed, saveAttempt, setExamDate, markRead, markUnread, reviewCard, setPit,
    createSyncCode, joinSyncCode, runSync, deleteSyncedCopy, resetProgress,
  ])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore(): StoreValue {
  const value = useContext(StoreContext)
  if (!value) throw new Error('useStore must be used inside StoreProvider')
  return value
}
