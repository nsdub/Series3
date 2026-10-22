import { useEffect, useRef, useState } from 'react'
import { useStore } from '../state/store'
import { BASE_POINTS, STREAK_TIERS, daysUntil, streakTier, totalScore } from '../lib/game'
import Icon from './Icon'
import { useBackDismiss } from '../lib/history'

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
  const [explaining, setExplaining] = useState(false)
  useBackDismiss(explaining, () => setExplaining(false))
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
      <button
        type="button"
        onClick={() => setExplaining(true)}
        className="text-left"
        aria-label={`Score ${score.toLocaleString()}. How the score works`}
      >
        <div className="label">Score</div>
        <div className={`num display text-[28px] ${ticking ? 'tick' : ''}`}>
          {score.toLocaleString()}
        </div>
      </button>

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
      {explaining ? <ScoreExplainer onClose={() => setExplaining(false)} /> : null}
    </header>
  )
}

/** What the score counts, opened by tapping it. */
function ScoreExplainer({ onClose }: { onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 px-4 pt-[max(70px,calc(env(safe-area-inset-top)+56px))]"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-label="How the score works"
        className="card enter w-full max-w-[440px] p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="display text-[22px]">How the score works</h2>
        <p className="mt-3 text-[15px] leading-snug text-[var(--text-2)]">
          A right answer earns <strong className="text-[var(--text)]">{BASE_POINTS[1]}</strong>,{' '}
          <strong className="text-[var(--text)]">{BASE_POINTS[2]}</strong> or{' '}
          <strong className="text-[var(--text)]">{BASE_POINTS[3]}</strong> points, by how hard the
          question is. A wrong answer earns nothing and ends your streak.
        </p>
        <p className="mt-3 text-[15px] leading-snug text-[var(--text-2)]">
          Answers in a row multiply the points:
        </p>
        <ul className="mt-2 grid gap-1 text-[15px]">
          {STREAK_TIERS.map((t) => (
            <li key={t.at} className="flex justify-between">
              <span className="text-[var(--text-2)]">{t.at} in a row</span>
              <span className="num font-semibold" style={{ color: 'var(--warm)' }}>{t.multiplier}×</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[15px] leading-snug text-[var(--text-2)]">
          The score counts drilling and section quizzes. It is there to keep you going; how ready
          you are for the exam is on Progress.
        </p>
        <button type="button" onClick={onClose} className="btn btn-accent mt-4">
          Got it
        </button>
      </div>
    </div>
  )
}
