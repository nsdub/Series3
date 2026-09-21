import { useMemo } from 'react'
import { useStore } from '../state/store'
import { dailyTarget, dayKey, daysUntil, studyDays, volume } from '../lib/game'
import { projectedPartScore, topicMastery } from '../lib/mastery'
import { BLUEPRINT, PART_LABEL, TOPICS_BY_PART } from '../lib/blueprint'
import type { Part } from '../lib/types'

/**
 * The plan: what to do between now and the exam.
 *
 * Regulations is front-loaded deliberately. It is 29% of the questions but it
 * is the part a finance professional is most likely to fail, because it is
 * rote rule text rather than anything intuition transfers to — and the
 * dual-70% rule means failing it alone fails the whole exam.
 */
export default function Plan() {
  const { state, bank } = useStore()
  const left = daysUntil(state.examDate)
  const mastery = useMemo(() => topicMastery(state, bank), [state, bank])
  const { answered } = volume(state)
  const target = dailyTarget(bank.length, left)
  const days = studyDays(state)
  const studiedToday = days.has(dayKey(Date.now()))

  const weakest = useMemo(() => {
    const rows = [...mastery.values()]
      .filter((m) => m.seen > 0 || m.unseen > 0)
      .sort((a, b) => a.mastery - b.mastery)
      .slice(0, 5)
    return rows
  }, [mastery])

  const schedule = useMemo(() => buildSchedule(left), [left])

  return (
    <div className="scroll flex-1 px-3 py-3">
      <div className="mx-auto max-w-[640px]">
        <div className="paper px-4 py-4">
          <div className="flex items-baseline justify-between">
            <h1 className="board text-[32px] leading-none text-[var(--ink)]">
              {left > 0 ? `${left} days out` : left === 0 ? 'Exam today' : 'Exam passed'}
            </h1>
            <span className="num text-[12px] text-[var(--ink-2)]">
              {new Date(`${state.examDate}T00:00:00`).toLocaleDateString(undefined, {
                weekday: 'short', month: 'short', day: 'numeric',
              })}
            </span>
          </div>
          {left > 0 ? (
            <p className="mt-2 text-[14px] leading-relaxed text-[var(--ink)]">
              {target} cards a day clears the {bank.length}-card deck before the bell. You have
              answered {answered}.{' '}
              {studiedToday ? 'Today is logged.' : 'Today is not logged yet.'}
            </p>
          ) : null}
        </div>

        <section className="mt-4">
          <h2 className="board mb-1.5 text-[22px] text-[var(--brass)]">Where you stand</h2>
          <div className="paper px-3 py-2.5">
            {(['regulations', 'market'] as Part[]).map((part) => {
              const projected = projectedPartScore(mastery, part)
              const gap = BLUEPRINT.passPct - projected
              return (
                <p key={part} className="mb-1.5 text-[13.5px] leading-snug text-[var(--ink)] last:mb-0">
                  <span className="font-semibold">{PART_LABEL[part]}</span>{' '}
                  projects to {projected.toFixed(0)}%.{' '}
                  {gap > 0
                    ? <span style={{ color: 'var(--down)' }}>{gap.toFixed(0)} points short of passing.</span>
                    : <span style={{ color: 'var(--up)' }}>Clear of the threshold.</span>}
                </p>
              )
            })}
          </div>
        </section>

        {weakest.length > 0 ? (
          <section className="mt-4">
            <h2 className="board mb-1.5 text-[22px] text-[var(--brass)]">Drill these first</h2>
            <div className="paper">
              {weakest.map((m) => {
                const topic = [...TOPICS_BY_PART.market, ...TOPICS_BY_PART.regulations]
                  .find((t) => t.id === m.topic)
                return (
                  <div
                    key={m.topic}
                    className="flex items-center gap-2 border-b px-3 py-2 last:border-b-0 rule"
                    style={{ borderBottomWidth: 1 }}
                  >
                    <span className="flex-1 text-[13.5px] leading-tight text-[var(--ink)]">
                      {topic?.label ?? m.topic}
                    </span>
                    <span className="num text-[12px] text-[var(--ink-2)]">
                      {m.seen === 0 ? 'untouched' : `${(m.mastery * 100).toFixed(0)}%`}
                    </span>
                  </div>
                )
              })}
            </div>
          </section>
        ) : null}

        <section className="mt-4 mb-4">
          <h2 className="board mb-1.5 text-[22px] text-[var(--brass)]">The run-in</h2>
          <div className="paper">
            {schedule.map((row) => (
              <div
                key={row.label}
                className="border-b px-3 py-2.5 last:border-b-0 rule"
                style={{ borderBottomWidth: 1 }}
              >
                <div className="num text-[11px] uppercase tracking-wider text-[var(--ink-2)]">
                  {row.label}
                </div>
                <div className="text-[13.5px] leading-snug text-[var(--ink)]">{row.work}</div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}

interface ScheduleRow { label: string; work: string }

/**
 * A fixed run-in shaped by how the exam actually fails people, compressed or
 * expanded to fit whatever time is left.
 */
function buildSchedule(daysLeft: number): ScheduleRow[] {
  if (daysLeft <= 0) {
    return [{ label: 'Today', work: 'Nothing left to schedule. Go and sit it.' }]
  }
  const rows: ScheduleRow[] = []
  const third = Math.max(1, Math.floor(daysLeft / 3))

  rows.push({
    label: `Days 1–${third}`,
    work: 'Regulations only. Read each section, then drill it. This is rule text — it rewards repetition, not reasoning, and it is where the exam fails people who already know finance.',
  })
  rows.push({
    label: `Days ${third + 1}–${third * 2}`,
    work: 'Market Knowledge, weighted to margin, basis and spreads. Work every calculation twice — once by formula, once leg by leg — until the two always agree.',
  })
  rows.push({
    label: `Days ${third * 2 + 1}–${Math.max(third * 2 + 1, daysLeft - 2)}`,
    work: 'Mixed drilling on whatever the Board still shows red. Sit your first full Session here, with enough time left to act on the result.',
  })
  rows.push({
    label: 'Final two days',
    work: 'A second Session, then review only what you missed. No new material — nothing learned in the last 48 hours survives the test centre.',
  })
  rows.push({
    label: 'Exam day',
    work: 'Read every question twice. Answer everything: an unanswered question scores the same as a wrong one, so a guess is free.',
  })
  return rows
}
