import {
  createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef,
  type ReactNode,
} from 'react'
import type { AppState, ExamAttempt, Question } from '../lib/types'
import { emptyState, mergeState, recordAnswer } from '../lib/merge'
import { loadState, saveState } from './db'
import { syncNow, type SyncStatus } from './sync'
import { BANK } from '../content'
import { generateSyncCode } from '../lib/sync-code'

export const EXAM_DATE = '2026-10-07'

/** One entry on the scrolling tape. */
export interface TapePrint {
  id: number
  ticker: string
  delta: number
  correct: boolean
}

interface Session {
  /** Consecutive correct answers in this sitting. Resets on a miss, not on reload. */
  streak: number
  best: number
  prints: TapePrint[]
  /** Topics of the last few questions served, so the engine can avoid runs. */
  history: string[]
}

interface Store {
  state: AppState
  session: Session
  ready: boolean
  sync: { status: SyncStatus; message?: string }
  pit: string
}

type Action =
  | { type: 'loaded'; state: AppState; pit: string }
  | { type: 'answer'; question: Question; correct: boolean; delta: number; at: number }
  | { type: 'served'; topic: string }
  | { type: 'attempt'; attempt: ExamAttempt }
  | { type: 'setSyncCode'; code: string | null }
  | { type: 'setExamDate'; date: string }
  | { type: 'syncStatus'; status: SyncStatus; message?: string }
  | { type: 'merged'; state: AppState }
  | { type: 'setPit'; pit: string }
  | { type: 'reset' }

const MAX_PRINTS = 24
let printId = 0

function reducer(store: Store, action: Action): Store {
  switch (action.type) {
    case 'loaded':
      return { ...store, state: action.state, pit: action.pit, ready: true }

    case 'answer': {
      const streak = action.correct ? store.session.streak + 1 : 0
      const print: TapePrint = {
        id: ++printId,
        ticker: action.question.topic,
        delta: action.delta,
        correct: action.correct,
      }
      return {
        ...store,
        state: recordAnswer(store.state, action.question.id, action.correct, action.at),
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
        state: {
          ...store.state,
          attempts: { ...store.state.attempts, [action.attempt.id]: action.attempt },
        },
      }

    case 'setSyncCode':
      return { ...store, state: { ...store.state, syncCode: action.code } }

    case 'setExamDate':
      return { ...store, state: { ...store.state, examDate: action.date } }

    case 'syncStatus':
      return { ...store, sync: { status: action.status, message: action.message } }

    case 'merged':
      return { ...store, state: action.state, sync: { status: 'ok' } }

    case 'setPit':
      return { ...store, pit: action.pit }

    case 'reset':
      return {
        ...store,
        state: emptyState(store.state.examDate),
        session: { streak: 0, best: 0, prints: [], history: [] },
      }
  }
}

interface StoreValue extends Store {
  bank: Question[]
  answer: (question: Question, correct: boolean, delta: number) => void
  noteServed: (topic: string) => void
  saveAttempt: (attempt: ExamAttempt) => void
  setExamDate: (date: string) => void
  setPit: (pit: string) => void
  createSyncCode: () => string
  useSyncCode: (code: string) => Promise<void>
  runSync: () => Promise<void>
  resetProgress: () => void
}

const StoreContext = createContext<StoreValue | null>(null)

const PIT_KEY = 'pit.floor'

export function StoreProvider({ children }: { children: ReactNode }) {
  const [store, dispatch] = useReducer(reducer, {
    state: emptyState(EXAM_DATE),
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
      const loaded = await loadState(EXAM_DATE)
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

  const syncing = useRef(false)
  const runSync = useCallback(async () => {
    if (syncing.current) return
    syncing.current = true
    dispatch({ type: 'syncStatus', status: 'syncing' })
    const outcome = await syncNow(state)
    if (outcome.status === 'ok') dispatch({ type: 'merged', state: outcome.state })
    else dispatch({ type: 'syncStatus', status: outcome.status, message: outcome.message })
    syncing.current = false
  }, [state])

  // Sync when a code exists and the app regains focus or connectivity, which
  // covers the realistic case: study on the phone, open the laptop later.
  const hasCode = Boolean(state.syncCode)
  useEffect(() => {
    if (!ready || !hasCode) return
    void runSync()
    const onFocus = () => void runSync()
    window.addEventListener('focus', onFocus)
    window.addEventListener('online', onFocus)
    return () => {
      window.removeEventListener('focus', onFocus)
      window.removeEventListener('online', onFocus)
    }
    // runSync changes on every state change; depending on it would sync in a
    // loop. The effect only needs to re-arm when readiness or the code changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, hasCode])

  const value = useMemo<StoreValue>(() => ({
    ...store,
    bank: BANK,
    answer: (question, correct, delta) =>
      dispatch({ type: 'answer', question, correct, delta, at: Date.now() }),
    noteServed: (topic) => dispatch({ type: 'served', topic }),
    saveAttempt: (attempt) => dispatch({ type: 'attempt', attempt }),
    setExamDate: (date) => dispatch({ type: 'setExamDate', date }),
    setPit: (pit) => {
      try { localStorage.setItem(PIT_KEY, pit) } catch { /* preference not persisted */ }
      dispatch({ type: 'setPit', pit })
    },
    createSyncCode: () => {
      const code = generateSyncCode()
      dispatch({ type: 'setSyncCode', code })
      return code
    },
    useSyncCode: async (code) => {
      dispatch({ type: 'setSyncCode', code })
      dispatch({ type: 'syncStatus', status: 'syncing' })
      const outcome = await syncNow({ ...state, syncCode: code })
      if (outcome.status === 'ok') {
        dispatch({ type: 'merged', state: mergeState(outcome.state, { ...state, syncCode: code }) })
      } else {
        dispatch({ type: 'syncStatus', status: outcome.status, message: outcome.message })
      }
    },
    runSync,
    resetProgress: () => dispatch({ type: 'reset' }),
  }), [store, runSync, state])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore(): StoreValue {
  const value = useContext(StoreContext)
  if (!value) throw new Error('useStore must be used inside StoreProvider')
  return value
}
