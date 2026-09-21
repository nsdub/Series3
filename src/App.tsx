import { useState } from 'react'
import Nav, { type Screen } from './components/Nav'
import Header from './components/Header'
import Tape from './components/Tape'
import Drill from './screens/Drill'
import Board from './screens/Board'
import Session from './screens/Session'
import Learn from './screens/Learn'
import Plan from './screens/Plan'
import Settings from './screens/Settings'
import { useStore } from './state/store'

export default function App() {
  const { ready } = useStore()
  const [screen, setScreen] = useState<Screen>('drill')
  const [settingsOpen, setSettingsOpen] = useState(false)

  if (!ready) {
    return (
      <div className="grid h-full place-items-center">
        <span className="board text-[26px] text-[var(--brass)]">Opening the pit…</span>
      </div>
    )
  }

  // The mock exam hides the tape and account header. A timed sitting should
  // look like the test centre, not like a game with a running score.
  const inSession = screen === 'session' && !settingsOpen

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {settingsOpen ? (
        <Settings onClose={() => setSettingsOpen(false)} />
      ) : (
        <>
          {inSession ? null : (
            <>
              <Tape />
              <Header onOpenSettings={() => setSettingsOpen(true)} />
            </>
          )}

          {screen === 'drill' ? <Drill /> : null}
          {screen === 'board' ? <Board /> : null}
          {screen === 'session' ? <Session /> : null}
          {screen === 'learn' ? <Learn /> : null}
          {screen === 'plan' ? <Plan /> : null}
        </>
      )}

      {settingsOpen ? null : <Nav current={screen} onChange={setScreen} />}
    </div>
  )
}
