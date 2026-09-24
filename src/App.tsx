import { Suspense, lazy, useState } from 'react'
import Nav, { type Screen } from './components/Nav'
import ScoreBar from './components/ScoreBar'
import Drill from './screens/Drill'
import Progress from './screens/Progress'
import Exam from './screens/Exam'
import Settings from './screens/Settings'
import { useStore } from './state/store'
import { useBackDismiss, useTabHistory } from './lib/history'
import { useUpdateReady } from './state/updates'

// 23 markdown sections plus a markdown renderer, fetched only when opened so
// they stay out of the path to the first question.
const Learn = lazy(() => import('./screens/Learn'))

const Loading = () => (
  <div className="grid flex-1 place-items-center">
    <span className="display text-[20px] text-[var(--text-3)]">Loading…</span>
  </div>
)

export default function App() {
  const { ready } = useStore()
  const [screen, setScreen] = useState<Screen>('drill')
  const [settingsOpen, setSettingsOpen] = useState(false)
  /**
   * Whether a timed sitting is actually under way, as opposed to the Exam tab
   * merely being selected.
   *
   * The score band was hidden for the whole tab, and the settings control
   * lives in that band — so the intro screen and the result screen had no way
   * into Settings at all, and Settings is the only route to the sync code,
   * the exam date and the reset. Exam reports the distinction rather than App
   * guessing it from the tab.
   */
  const [examRunning, setExamRunning] = useState(false)
  const goToTab = useTabHistory(screen, setScreen)
  /**
   * Bumped when the Learn tab is tapped while already on it. Learn is keyed on
   * it, so tapping the tab from inside a section, a quiz, the glossary or the
   * flashcards remounts it on the section list, the way a tab bar's current
   * tab returns to its root in most apps.
   */
  const [learnRoot, setLearnRoot] = useState(0)
  const goToScreen = (next: Screen) => {
    if (next === 'learn' && screen === 'learn') setLearnRoot((n) => n + 1)
    else goToTab(next)
  }
  const update = useUpdateReady()
  useBackDismiss(settingsOpen, () => setSettingsOpen(false))

  if (!ready) return <div className="grid h-full place-items-center"><Loading /></div>

  // A sitting under way hides the score band: it should feel like the test
  // centre, not like a game with a running total. The tab's other two screens
  // keep it.
  const inExam = screen === 'exam' && examRunning

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {inExam ? null : (
        <ScoreBar onOpenSettings={() => setSettingsOpen(true)} />
      )}

      {update.ready ? (
        <button
          type="button"
          onClick={update.apply}
          className="enter mx-4 mb-2 flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-left"
          style={{ background: 'var(--accent-wash)', border: '1px solid rgba(149, 129, 255, .4)' }}
        >
          <span className="text-[13px] font-semibold text-[var(--text)]">
            A new version is ready
          </span>
          <span className="ml-auto text-[13px] font-semibold" style={{ color: 'var(--accent)' }}>
            Update
          </span>
        </button>
      ) : null}

      {screen === 'drill' ? <Drill /> : null}
      {screen === 'progress' ? <Progress /> : null}
      {screen === 'exam' ? <Exam onRunningChange={setExamRunning} /> : null}
      {screen === 'learn' ? (
        <Suspense fallback={<Loading />}><Learn key={learnRoot} /></Suspense>
      ) : null}

      <Nav current={screen} onChange={goToScreen} />

      {/*
        Settings covers the app rather than replacing it.

        Swapping the tree unmounted whatever was open underneath, and the
        topmost of Learn's back-button guards unwound its history entry on the
        way out. The resulting popstate arrived after this screen had pushed
        its own entry, so it dismissed Settings the instant it opened: tapping
        the gear while reading a section closed the section and opened
        nothing.

        Keeping the tree mounted also means closing Settings returns the reader
        to the section they were in, rather than to the top of the list.
      */}
      {settingsOpen ? (
        <div
          className="fixed inset-0 z-50 flex flex-col overflow-hidden"
          style={{ background: 'var(--bg)' }}
        >
          <Settings onClose={() => setSettingsOpen(false)} />
        </div>
      ) : null}
    </div>
  )
}
