import { useEffect, useRef, useState } from 'react'
import { useStore } from '../state/store'
import { daysUntil, streakTier, totalScore } from '../lib/game'
import Icon from './Icon'

/**
 * Score, streak and countdown in one fixed-height band.
 *
 * Laid out as a single flex row including the settings control. The previous
 * version positioned that control absolutely on top of the row, where it
 * collided with the countdown.
 */
export default function ScoreBar({ onOpenSettings }: { onOpenSettings: () => void }) {
  const { state, session, bank } = useStore()
  const score = totalScore(state, bank)
  const tier = streakTier(session.streak)
  const left = daysUntil(state.examDate)

  const [ticking, setTicking] = useState(false)
  const previous = useRef(score)
  useEffect(() => {
    if (score !== previous.current) {
      previous.current = score
      setTicking(true)
      const id = window.setTimeout(() => setTicking(false), 340)
      return () => window.clearTimeout(id)
    }
  }, [score])

  return (
    <header className="flex shrink-0 items-center gap-4 px-4 pt-[max(14px,env(safe-area-inset-top))] pb-4">
      <div>
        <div className="label">Score</div>
        <div className={`num display text-[28px] ${ticking ? 'tick' : ''}`}>
          {score.toLocaleString()}
        </div>
      </div>

      {session.streak > 1 ? (
        <div
          className="enter flex items-center gap-1.5 rounded-full px-2.5 py-1"
          style={{
            background: tier ? 'rgba(255,180,77,.14)' : 'var(--surface-2)',
            color: tier ? 'var(--warm)' : 'var(--text-2)',
          }}
          title={tier ? `${tier.label} — ${tier.multiplier}× points` : `${session.streak} in a row`}
        >
          <Icon name="flame" size={13} />
          <span className="num text-[13px] font-semibold">{session.streak}</span>
        </div>
      ) : null}

      {left === null ? (
        // No date yet. The countdown is the one place a new reader looks for
        // it, so the prompt to set one lives here rather than behind the gear.
        <button type="button" onClick={onOpenSettings} className="ml-auto text-right">
          <div className="label">Exam date</div>
          <div className="text-[15px] font-semibold" style={{ color: 'var(--accent)' }}>
            Set date
          </div>
        </button>
      ) : (
        <div className="ml-auto text-right">
          <div className="label">Days left</div>
          <div className="num display text-[28px]">{left >= 0 ? left : 0}</div>
        </div>
      )}

      <button
        type="button"
        onClick={onOpenSettings}
        aria-label="Settings"
        className="tap grid h-9 w-9 shrink-0 place-items-center rounded-full text-[var(--text-3)] transition-colors hover:text-[var(--text)]"
        style={{ background: 'var(--surface-1)' }}
      >
        <Icon name="settings" size={17} />
      </button>
    </header>
  )
}
