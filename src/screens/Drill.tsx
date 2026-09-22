import { useCallback, useEffect, useRef, useState } from 'react'
import { useStore } from '../state/store'
import { selectNextQuestion } from '../lib/select'
import {
  answeredToday, dailyTarget, daysUntil, missedQuestionIds, scoreFor, streakTier, STREAK_TIERS,
} from '../lib/game'
import QuestionCard from '../components/QuestionCard'
import type { Part, Question } from '../lib/types'

type Filter = 'all' | 'missed' | Part

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'missed', label: 'My misses' },
  { id: 'regulations', label: 'Regs' },
  { id: 'market', label: 'Market' },
]

function Filters({
  filter, setFilter, missed,
}: { filter: Filter; setFilter: (f: Filter) => void; missed: number }) {
  return (
    <div className="mx-auto w-full max-w-[560px] px-4 pb-3 pt-1">
      <div role="group" aria-label="Which part to drill" className="flex flex-wrap gap-2">
        {FILTERS.map((option) => {
          if (option.id === 'missed' && missed === 0) return null
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={filter === option.id}
              onClick={() => setFilter(option.id)}
              className="pill"
            >
              {option.label}
              {option.id === 'missed' ? (
                <span className="num opacity-70">{missed}</span>
              ) : null}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default function Drill() {
  const { state, session, bank, answer, noteServed, stateRef } = useStore()
  const [filter, setFilter] = useState<Filter>('all')
  const [current, setCurrent] = useState<Question | null>(null)
  const [delta, setDelta] = useState<number | null>(null)

  // Read through refs so `deal` is not rebuilt on every answer — rebuilding it
  // would swap the card mid-read — while still seeing the answers already
  // given, without which the adaptive engine is frozen at the empty state.
  const historyRef = useRef(session.history)
  historyRef.current = session.history

  const deal = useCallback(() => {
    const live = stateRef.current
    const next = selectNextQuestion(live, bank, {
      part: filter === 'all' || filter === 'missed' ? undefined : filter,
      only: filter === 'missed' ? missedQuestionIds(live) : undefined,
      history: historyRef.current,
    })
    setDelta(null)
    setCurrent(next)
    if (next) noteServed(next.topic)
  }, [filter, bank, noteServed, stateRef])

  useEffect(() => { deal() }, [deal])

  const missed = missedQuestionIds(state).size
  const today = answeredToday(state)
  const target = dailyTarget(bank.length, daysUntil(state.examDate))
  const tier = streakTier(session.streak)
  const nextTier = STREAK_TIERS.find((t) => session.streak < t.at)

  /**
   * Fills the space below the options with something worth having: how far
   * through the day's target you are, and a way past a question you do not
   * want to answer. Previously this was several hundred pixels of nothing.
   */
  function DrillFooter({ onSkip }: { onSkip: () => void }) {
    return (
      <div>
        <div className="mb-3 flex items-center justify-between text-[13px] text-[var(--text-3)]">
          <span className="num">
            {today} of {target} today
          </span>
          <span className="num">
            {tier
              ? `${tier.label} · ${tier.multiplier}x`
              : nextTier
                ? `${nextTier.at - session.streak} more for ${nextTier.multiplier}x`
                : ''}
          </span>
        </div>
        <div className="h-1 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
          <div
            className="h-full rounded-full transition-[width] duration-500"
            style={{
              width: `${Math.min(100, target > 0 ? (today / target) * 100 : 0)}%`,
              background: today >= target ? 'var(--good)' : 'var(--accent)',
            }}
          />
        </div>
        <div className="mt-5 flex items-center justify-between">
          <button
            type="button"
            onClick={onSkip}
            className="tap text-[14px] font-medium text-[var(--text-3)] underline underline-offset-4"
          >
            Skip this one
          </button>
          <span className="hidden text-[13px] text-[var(--text-3)] [@media(hover:hover)]:inline">
            A–D to answer · Enter to continue
          </span>
        </div>
      </div>
    )
  }

  if (!current) {
    return (
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <Filters filter={filter} setFilter={setFilter} missed={missed} />
        <div className="grid flex-1 place-items-center px-8 text-center">
          <div>
            <p className="display mb-2 text-[24px]">
              {filter === 'missed' ? 'Nothing to review' : 'No questions here'}
            </p>
            <p className="text-[15px] text-[var(--text-2)]">
              {filter === 'missed'
                ? 'You have answered every question you previously got wrong. Drill the whole bank to find more.'
                : 'Try a different filter.'}
            </p>
            {filter === 'missed' ? (
              <button type="button" onClick={() => setFilter('all')} className="btn btn-quiet mt-5">
                Drill everything
              </button>
            ) : null}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <Filters filter={filter} setFilter={setFilter} missed={missed} />

      <QuestionCard
        question={current}
        delta={delta}
        footer={<DrillFooter onSkip={deal} />}
        onAnswer={({ correct }) => {
          const points = scoreFor(current, correct, session.streak)
          setDelta(points)
          answer(current, correct, points)
        }}
        onNext={deal}
      />
    </div>
  )
}
