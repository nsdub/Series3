import { useStore } from '../state/store'
import { ticker } from '../lib/game'

/**
 * The tape: a continuously scrolling record of recent answers, the way a
 * ticker printed fills. Each print shows the topic's symbol and the points
 * gained or lost.
 *
 * The strip is duplicated so the CSS translate can loop seamlessly at -50%.
 * The duplicate is hidden from assistive technology; a screen reader should
 * hear the results once, not twice.
 */
export default function Tape() {
  const { session } = useStore()
  const prints = session.prints

  if (prints.length === 0) {
    return (
      <div className="h-[var(--tape-h)] shrink-0 overflow-hidden bg-[var(--floor-2)] border-b border-black/40">
        <div className="num flex h-full items-center px-3 text-[11px] tracking-wide text-[var(--chrome)]/45">
          Tape is quiet. Answer a card to start printing.
        </div>
      </div>
    )
  }

  const strip = (
    <div className="flex h-full shrink-0 items-center">
      {prints.map((p) => (
        <span key={p.id} className="num flex items-center gap-1.5 px-3 text-[11px] font-medium">
          <span className="text-[var(--chrome)]/60">{ticker(p.ticker)}</span>
          <span style={{ color: p.correct ? 'var(--up)' : 'var(--down)' }}>
            {p.delta > 0 ? '+' : ''}{p.delta}
          </span>
        </span>
      ))}
    </div>
  )

  return (
    <div className="h-[var(--tape-h)] shrink-0 overflow-hidden bg-[var(--floor-2)] border-b border-black/40">
      <div className="tape-run flex h-full w-max">
        {strip}
        <div aria-hidden="true" className="contents">{strip}</div>
      </div>
    </div>
  )
}
