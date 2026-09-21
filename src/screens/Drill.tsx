import { useCallback, useEffect, useState } from 'react'
import { useStore } from '../state/store'
import { selectNextQuestion } from '../lib/select'
import { tradeResult } from '../lib/game'
import QuestionCard from '../components/QuestionCard'
import type { Part, Question } from '../lib/types'

type Filter = 'all' | Part

/** Short enough to stay on one line at phone width. */
const FILTER_LABEL: Record<Filter, string> = {
  all: 'Whole deck',
  market: 'Market',
  regulations: 'Regs',
}

/**
 * The drill: one card at a time, chosen adaptively. This is the screen the app
 * opens on, because it is the only one that makes anyone better at the exam.
 */
export default function Drill() {
  const { state, session, bank, answer, noteServed } = useStore()
  const [filter, setFilter] = useState<Filter>('all')
  const [current, setCurrent] = useState<Question | null>(null)
  const [served, setServed] = useState(0)

  const deal = useCallback(() => {
    const next = selectNextQuestion(state, bank, {
      part: filter === 'all' ? undefined : filter,
      history: session.history,
    })
    setCurrent(next)
    if (next) {
      noteServed(next.topic)
      setServed((n) => n + 1)
    }
    // The selection depends on state deliberately, but re-running it on every
    // state change would swap the card out from under the reader mid-answer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter])

  useEffect(() => { deal() }, [deal])

  if (!current) {
    return (
      <div className="scroll flex-1 px-4 py-10 text-center text-[var(--chrome)]/70">
        No cards in this part of the deck.
      </div>
    )
  }

  return (
    <div className="scroll flex flex-1 flex-col justify-center px-3 pt-3 pb-8">
      <div
        role="group"
        aria-label="Which part of the exam to drill"
        className="mx-auto mb-3 flex w-full max-w-[640px] gap-1.5"
      >
        {(['all', 'market', 'regulations'] as Filter[]).map((option) => {
          const active = filter === option
          return (
            <button
              key={option}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(option)}
              className="board flex-1 py-1.5 text-[15px] transition-colors"
              style={{
                background: active ? 'var(--brass)' : 'transparent',
                color: active ? 'var(--floor)' : 'var(--chrome)',
                border: `1.5px solid ${active ? 'var(--brass)' : 'color-mix(in srgb, var(--chrome) 30%, transparent)'}`,
              }}
            >
              {FILTER_LABEL[option]}
            </button>
          )
        })}
      </div>

      <QuestionCard
        question={current}
        index={served}
        onAnswer={({ correct }) => {
          answer(current, correct, tradeResult(current, correct, session.streak))
        }}
        onNext={deal}
      />
    </div>
  )
}
