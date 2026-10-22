import { useMemo } from 'react'
import { useStore } from '../state/store'
import { SIGNAL_COLOUR, topicMastery, topicSignal } from '../lib/mastery'
import { estimateExam } from '../lib/estimate'
import { BANK } from '../content'
import { BLUEPRINT, PART_LABEL, STUDY_SLUGS, TOPICS_BY_PART } from '../lib/blueprint'
import { dailyTarget, dayStreak, daysUntil, missedCount, volume } from '../lib/game'
import type { Part } from '../lib/types'

/**
 * Everything about where you stand, on one screen.
 *
 * This replaces two separate screens that each opened with a paragraph of
 * explanation. The numbers carry the message now.
 */
export default function Progress() {
  const { state, bank } = useStore()
  const mastery = useMemo(() => topicMastery(state, bank), [state, bank])
  // Every question, practice tests included: their answers are evidence too.
  const estimate = useMemo(() => estimateExam(state, BANK), [state])
  const { answered, correct } = volume(state)
  const left = daysUntil(state.examDate)
  const target = dailyTarget(bank.length, left)
  const days = dayStreak(state)
  const readCount = STUDY_SLUGS.filter((slug) => state.readSections[slug]).length
  const missed = missedCount(state, bank)

  const weakest = useMemo(
    () => TOPICS_BY_PART.regulations
      .concat(TOPICS_BY_PART.market)
      .map((t) => ({ topic: t, agg: mastery.get(t.id) }))
      .sort((a, b) => (a.agg?.mastery ?? 0) - (b.agg?.mastery ?? 0)),
    [mastery],
  )

  return (
    <div className="scroll flex-1 px-4 pb-8">
      <div className="mx-auto w-full max-w-[560px]">
        <div className="grid grid-cols-2 gap-3">
          {(['regulations', 'market'] as Part[]).map((part) => {
            const e = estimate.parts[part]
            // Quiet until the estimate is measuring the reader rather than
            // the part of the bank they have not reached yet.
            const tone = !e.ready
              ? 'var(--text-3)'
              : e.pct >= BLUEPRINT.passPct ? 'var(--good)' : 'var(--bad)'
            return (
              <div key={part} className="card p-4">
                <div className="text-[13px] font-bold text-[var(--text-2)]">
                  {PART_LABEL[part]}
                </div>
                <div className="num display text-[38px]" style={{ color: tone }}>
                  {e.answered === 0 ? '—' : `${e.pct.toFixed(0)}%`}
                </div>
                <div className="relative mt-1 h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
                  {e.answered > 0 ? (
                    <>
                      <div
                        className="absolute inset-y-0 rounded-full opacity-35 transition-all duration-500"
                        style={{ left: `${e.low}%`, width: `${e.high - e.low}%`, background: tone }}
                      />
                      <div
                        className="absolute inset-y-0 w-2.5 -translate-x-1/2 rounded-full transition-all duration-500"
                        style={{ left: `${e.pct}%`, background: tone }}
                      />
                    </>
                  ) : null}
                  <div
                    className="absolute inset-y-0 w-[2px] bg-[var(--text)]"
                    style={{ left: `${BLUEPRINT.passPct}%` }}
                  />
                </div>
                <div className="mt-1.5 text-[12px] font-semibold text-[var(--text-2)]">
                  {e.answered === 0
                    ? 'not started'
                    : e.ready
                      ? `likely ${e.low.toFixed(0)}–${e.high.toFixed(0)}% · need ${BLUEPRINT.passPct}%`
                      : 'too early to call'}
                </div>
              </div>
            )
          })}
        </div>

        {estimate.ready ? (
          <div className="card mt-3 flex items-center gap-3 px-4 py-3.5">
            <span
              className="num display text-[26px]"
              style={{ color: estimate.passChance >= 0.5 ? 'var(--good)' : 'var(--bad)' }}
            >
              {passChanceLabel(estimate.passChance)}
            </span>
            <span className="flex-1 text-[14px] leading-snug text-[var(--text-2)]">
              chance of passing if you sat the exam today. Passing takes {BLUEPRINT.passPct}% on
              both parts.
            </span>
          </div>
        ) : null}

        {answered > 0 ? (
          <p className="mt-3 text-[13px] leading-snug text-[var(--text-2)]">
            Estimated exam scores, from the latest answer you gave to each question, including mocks
            and practice tests. The dot is the estimate and the shaded band the likely range, which
            narrows as you answer more. The line marks the {BLUEPRINT.passPct}% pass mark.
          </p>
        ) : null}

        <div className="card mt-3 grid grid-cols-2 gap-y-4 p-4 text-center">
          <Stat value={answered} label="questions answered" />
          <Stat
            value={answered > 0 ? `${Math.round((correct / answered) * 100)}%` : '—'}
            label="answered correctly"
          />
          <Stat value={`${readCount}/${STUDY_SLUGS.length}`} label="sections read" />
          <Stat
            value={left === null || left > 0 ? target : '—'}
            label={left === null
              ? 'a day · set an exam date in Settings'
              : left > 0 ? 'a day to finish the bank' : 'exam day'}
          />
        </div>
        {days > 1 ? (
          <p className="mt-3 text-center text-[14px] text-[var(--text-2)]">
            {days} days in a row.
          </p>
        ) : null}

        {missed > 0 ? (
          <div className="card mt-3 flex items-center gap-3 px-4 py-3.5">
            <span className="num display text-[26px]" style={{ color: 'var(--bad)' }}>
              {missed}
            </span>
            <span className="flex-1 text-[14px] leading-snug text-[var(--text-2)]">
              {missed === 1 ? 'question' : 'questions'} you got wrong last time. Drill{' '}
              {missed === 1 ? 'it' : 'them'} from the{' '}
              <strong className="text-[var(--text)]">My misses</strong> filter.
            </span>
          </div>
        ) : null}

        <h2 className="display mb-3 mt-8 text-[21px]">
          {answered === 0 ? 'Every topic' : 'Weakest first'}
        </h2>
        {answered === 0 ? (
          <p className="mb-3 text-[15px] leading-snug text-[var(--text-2)]">
            Answer some questions and this reorders itself, weakest first.
          </p>
        ) : null}
        <div className="grid gap-2">
          {weakest.map(({ topic, agg }) => {
            const signal = topicSignal(agg)
            return (
              <div key={topic.id} className="card flex items-center gap-3 px-4 py-3">
                <span className="flex-1 text-[15px] font-semibold leading-tight">
                  {topic.label}
                </span>
                <span
                  className="num text-[16px] font-bold"
                  style={{ color: SIGNAL_COLOUR[signal.tone] }}
                  title="Questions answered correctly on this topic"
                >
                  {signal.label}
                </span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

/** Never prints 0% or 100%: neither is a thing the estimate can know. */
function passChanceLabel(p: number): string {
  if (p < 0.01) return '<1%'
  if (p > 0.99) return '>99%'
  return `${Math.round(p * 100)}%`
}

function Stat({ value, label }: { value: string | number; label: string }) {
  return (
    <div>
      <div className="num display text-[24px]">{value}</div>
      <div className="text-[12px] font-semibold text-[var(--text-2)]">{label}</div>
    </div>
  )
}
