import { Suspense, lazy, useState } from 'react'
import Nav, { type Screen } from './components/Nav'
import ScoreBar from './components/ScoreBar'
import Drill from './screens/Drill'
import Progress from './screens/Progress'
import Exam from './screens/Exam'
import Settings from './screens/Settings'
import { useStore } from './state/store'
import { useBackDismiss, useTabHistory } from './lib/history'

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
  const goToScreen = useTabHistory(screen, setScreen)
  useBackDismiss(settingsOpen, () => setSettingsOpen(false))

  if (!ready) return <div className="grid h-full place-items-center"><Loading /></div>

  // A timed sitting hides the score band: it should feel like the test centre,
  // not like a game with a running total.
  const inExam = screen === 'exam' && !settingsOpen

  if (settingsOpen) {
    return (
      <div className="flex h-full flex-col overflow-hidden">
        <Settings onClose={() => setSettingsOpen(false)} />
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {inExam ? null : (
        <ScoreBar onOpenSettings={() => setSettingsOpen(true)} />
      )}

      {screen === 'drill' ? <Drill /> : null}
      {screen === 'progress' ? <Progress /> : null}
      {screen === 'exam' ? <Exam /> : null}
      {screen === 'learn' ? (
        <Suspense fallback={<Loading />}><Learn /></Suspense>
      ) : null}

      <Nav current={screen} onChange={goToScreen} />
    </div>
  )
}
