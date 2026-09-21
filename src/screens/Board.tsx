import { useMemo } from 'react'
import { useStore } from '../state/store'
import { projectedPartScore, topicMastery } from '../lib/mastery'
import { BLUEPRINT, PART_LABEL, TOPICS_BY_PART } from '../lib/blueprint'
import { MASTERY_THRESHOLD, ticker, volume } from '../lib/game'
import type { Part } from '../lib/types'

/**
 * The Big Board: every topic quoted like a contract, with mastery as the price
 * and the blueprint weight as the size. The two part totals carry the number
 * that actually decides the exam — 70% on each, independently.
 */
export default function Board() {
  const { state, bank } = useStore()
  const mastery = useMemo(() => topicMastery(state, bank), [state, bank])
  const { answered, correct } = volume(state)

  return (
    <div className="scroll flex-1 px-3 py-3">
      <div className="mx-auto max-w-[640px]">
        <div className="mb-3 grid grid-cols-2 gap-2">
          {(['market', 'regulations'] as Part[]).map((part) => {
            const projected = projectedPartScore(mastery, part)
            const passing = projected >= BLUEPRINT.passPct
            return (
              <div key={part} className="paper px-3 py-2.5">
                <div className="num text-[10px] uppercase tracking-[0.14em] text-[var(--ink-2)]">
                  {PART_LABEL[part]}
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span
                    className="num text-[26px] font-semibold leading-tight"
                    style={{ color: passing ? 'var(--up)' : 'var(--down)' }}
                  >
                    {projected.toFixed(0)}%
                  </span>
                  <span className="num text-[11px] text-[var(--ink-2)]">
                    need {BLUEPRINT.passPct}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full bg-[var(--card-2)]">
                  <div
                    className="h-full"
                    style={{
                      width: `${Math.min(100, projected)}%`,
                      background: passing ? 'var(--up)' : 'var(--down)',
                    }}
                  />
                </div>
              </div>
            )
          })}
        </div>

        <p className="mb-4 px-0.5 text-[13px] leading-snug text-[var(--chrome)]/60">
          Both parts must clear {BLUEPRINT.passPct}% independently. A strong Market Knowledge score
          does not carry a weak Regulations score.
        </p>

        {(['regulations', 'market'] as Part[]).map((part) => (
          <section key={part} className="mb-5">
            <h2 className="board mb-1.5 text-[22px] text-[var(--brass)]">{PART_LABEL[part]}</h2>
            <div className="paper">
              <div className="num flex items-center gap-2 border-b px-3 py-1.5 text-[10px] uppercase tracking-wider text-[var(--ink-2)] rule"
                   style={{ borderBottomWidth: 1 }}>
                <span className="w-[52px]">Sym</span>
                <span className="flex-1">Contract</span>
                <span className="w-[54px] text-right">Mastery</span>
                <span className="w-[46px] text-right">Seen</span>
              </div>
              {TOPICS_BY_PART[part].map((topic) => {
                const agg = mastery.get(topic.id)
                const pct = (agg?.mastery ?? 0) * 100
                const mastered = (agg?.mastery ?? 0) >= MASTERY_THRESHOLD
                const untouched = (agg?.seen ?? 0) === 0
                return (
                  <div
                    key={topic.id}
                    className="flex items-center gap-2 border-b px-3 py-2 last:border-b-0 rule"
                    style={{ borderBottomWidth: 1 }}
                  >
                    <span className="num w-[52px] text-[12px] font-semibold text-[var(--ink)]">
                      {ticker(topic.id)}
                    </span>
                    <span className="flex-1 text-[13px] leading-tight text-[var(--ink)]">
                      {topic.label}
                      <span className="num ml-1.5 text-[10px] text-[var(--ink-2)]">
                        {(topic.weight * 100).toFixed(0)}%
                      </span>
                    </span>
                    <span
                      className="num w-[54px] text-right text-[13px] font-semibold"
                      style={{
                        color: untouched
                          ? 'var(--ink-2)'
                          : mastered ? 'var(--up)' : 'var(--down)',
                      }}
                    >
                      {untouched ? '—' : `${pct.toFixed(0)}%`}
                    </span>
                    <span className="num w-[46px] text-right text-[12px] text-[var(--ink-2)]">
                      {agg?.seen ?? 0}
                    </span>
                  </div>
                )
              })}
            </div>
          </section>
        ))}

        <div className="num flex justify-between px-1 pb-4 text-[12px] text-[var(--chrome)]/55">
          <span>{answered} answered</span>
          <span>{answered > 0 ? `${((correct / answered) * 100).toFixed(0)}% correct` : ''}</span>
          <span>{bank.length} in the deck</span>
        </div>
      </div>
    </div>
  )
}
