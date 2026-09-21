import { useStore } from '../state/store'
import { equity, streakTier, daysUntil, dayStreak, STARTING_EQUITY } from '../lib/game'

/**
 * The account header: equity, the session streak, and days to the exam.
 *
 * Equity is derived from the answer record rather than stored, so it is always
 * consistent with what has actually been answered — including after a sync
 * merges in another device's work.
 */
export default function Header({ onOpenSettings }: { onOpenSettings: () => void }) {
  const { state, session, bank } = useStore()
  const total = equity(state, bank)
  const pnl = total - STARTING_EQUITY
  const tier = streakTier(session.streak)
  const left = daysUntil(state.examDate)
  const days = dayStreak(state)

  return (
    <header className="shrink-0 border-b border-black/40 bg-[var(--floor)] px-4 pt-3 pb-2.5">
      <div className="flex items-end justify-between gap-3">
        <div>
          <div className="num text-[10px] uppercase tracking-[0.18em] text-[var(--chrome)]/45">
            Account equity
          </div>
          <div className="flex items-baseline gap-2">
            <span className="num text-[30px] font-semibold leading-none text-[var(--chrome)]">
              {total.toLocaleString()}
            </span>
            <span
              className="num text-[13px] font-medium leading-none"
              style={{ color: pnl >= 0 ? 'var(--up)' : 'var(--down)' }}
            >
              {pnl >= 0 ? '▲' : '▼'} {Math.abs(pnl).toLocaleString()}
            </span>
          </div>
        </div>

        <div className="flex items-end gap-3">
          <div className="text-right">
            <div className="num text-[10px] uppercase tracking-[0.18em] text-[var(--chrome)]/45">
              To the bell
            </div>
            <div className="board text-[30px] leading-none text-[var(--brass)]">
              {left >= 0 ? `${left}d` : 'past'}
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Settings"
            className="board mb-0.5 shrink-0 px-2 py-0.5 text-[15px]"
            style={{
              border: '1.5px solid color-mix(in srgb, var(--chrome) 34%, transparent)',
              color: 'var(--chrome)',
            }}
          >
            Set
          </button>
        </div>
      </div>

      <div className="mt-2 flex items-center gap-2">
        {tier ? (
          <span
            className="board limit-flash px-2 py-0.5 text-[13px] leading-tight"
            style={{ background: 'var(--brass)', color: 'var(--floor)' }}
          >
            {tier.label} ×{tier.multiplier}
          </span>
        ) : null}
        {session.best > 0 ? (
          <span className="num text-[11px] text-[var(--chrome)]/55">
            run {session.streak} · best {session.best}
          </span>
        ) : (
          <span className="num text-[11px] text-[var(--chrome)]/40">
            Three in a row starts a run.
          </span>
        )}
        {days > 1 ? (
          <span className="num text-[11px] text-[var(--chrome)]/55">· {days} days straight</span>
        ) : null}
      </div>
    </header>
  )
}
