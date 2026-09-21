import { useEffect, useMemo, useRef, useState } from 'react'
import type { Question } from '../lib/types'
import { ticker } from '../lib/game'
import { topicLabel } from '../lib/blueprint'
import { shuffle } from '../lib/select'

export interface CardOutcome {
  correct: boolean
  chosen: number
}

interface Props {
  question: Question
  /** Card number printed in the corner, purely for the pit-card conceit. */
  index: number
  /** When false, the card takes the answer and moves on without grading. */
  showResult?: boolean
  /** Pre-selected option, for reviewing a completed exam. */
  selected?: number | null
  disabled?: boolean
  onAnswer: (outcome: CardOutcome) => void
  onNext?: () => void
  nextLabel?: string
}

const KEYS = ['A', 'B', 'C', 'D', 'E', 'F']

/**
 * A pit card. Open-outcry traders wrote each fill on a paper card and threw it
 * to the clerk — one card, one decision, gone. That is the shape of a question,
 * so the question is literally presented as one.
 *
 * Option order is shuffled per sitting. Without that, a bank authored with the
 * correct answer first would be trivially gameable, and the shuffle means the
 * authored `answer` index stays meaningful in the data while the presented
 * order does not leak it.
 */
export default function QuestionCard({
  question, index, showResult = true, selected = null, disabled = false,
  onAnswer, onNext, nextLabel = 'Next card',
}: Props) {
  const [chosen, setChosen] = useState<number | null>(selected)
  const nextRef = useRef<HTMLButtonElement>(null)

  // Shuffle once per question. `order[i]` is the original index shown at slot i.
  const order = useMemo(
    () => (question.format === 'tf'
      ? question.options.map((_, i) => i)
      : shuffle(question.options.map((_, i) => i))),
    [question],
  )

  useEffect(() => { setChosen(selected) }, [question.id, selected])

  const answered = chosen !== null
  const correct = answered && chosen === question.answer

  useEffect(() => {
    // Focus without scrolling: the keyboard handler is global, so focus here is
    // only an affordance, and scrolling the button into view would drag the
    // question stem off the top of the screen just as it is being explained.
    if (answered && showResult) nextRef.current?.focus({ preventScroll: true })
  }, [answered, showResult])

  function pick(originalIndex: number) {
    if (answered || disabled) return
    setChosen(originalIndex)
    onAnswer({ correct: originalIndex === question.answer, chosen: originalIndex })
  }

  // Keyboard: letter or number selects an option, Enter advances.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (disabled) return
      const target = event.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return

      if (!answered) {
        const key = event.key.toUpperCase()
        const byLetter = KEYS.indexOf(key)
        const byNumber = Number(event.key) - 1
        const slot = byLetter >= 0 ? byLetter : byNumber
        if (slot >= 0 && slot < order.length) {
          event.preventDefault()
          pick(order[slot]!)
        }
        return
      }
      if ((event.key === 'Enter' || event.key === ' ') && onNext) {
        event.preventDefault()
        onNext()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <article
      key={question.id}
      className="card-deal paper scanlines relative mx-auto w-full max-w-[640px]"
      style={{ transform: `rotate(var(--card-skew))` }}
    >
      {answered && showResult ? (
        <div
          aria-hidden="true"
          className="stamp board pointer-events-none absolute right-2 top-1 z-10 px-2 py-0.5 text-[clamp(17px,4.6vw,23px)] leading-none"
          style={{
            color: correct ? 'var(--up)' : 'var(--down)',
            border: `3px solid ${correct ? 'var(--up)' : 'var(--down)'}`,
            opacity: 0.92,
          }}
        >
          {correct ? 'FILLED' : 'BUSTED'}
        </div>
      ) : null}

      <div className="flex items-center gap-2 border-b px-3.5 py-2 rule"
           style={{ borderBottomWidth: 1 }}>
        <span className="num shrink-0 text-[11px] font-semibold tracking-wider text-[var(--ink)]">
          {ticker(question.topic)}
        </span>
        <span className="num min-w-0 flex-1 truncate text-[11px] text-[var(--ink-2)]">
          {topicLabel(question.topic)}
        </span>
        {/* The stamp lands over this corner, so the card's own code steps aside. */}
        {answered && showResult ? null : (
          <span className="num shrink-0 text-[11px] text-[var(--ink-2)]">
            {question.format === 'tf' ? 'T/F' : 'MC'} {String(index).padStart(3, '0')}
          </span>
        )}
      </div>

      <h2 className="px-3.5 py-4 text-[17px] leading-snug text-[var(--ink)]">
        {question.prompt}
      </h2>

      <div>
        {order.map((original, slot) => {
          const isChosen = chosen === original
          const isAnswer = original === question.answer
          const reveal = answered && showResult
          let tone: string | undefined
          if (reveal && isAnswer) tone = 'var(--up)'
          else if (reveal && isChosen) tone = 'var(--down)'

          return (
            <button
              key={original}
              type="button"
              disabled={answered || disabled}
              onClick={() => pick(original)}
              className="pick items-start"
              style={{
                background: tone ? `color-mix(in srgb, ${tone} 14%, transparent)` : undefined,
                color: 'var(--ink)',
              }}
            >
              <span
                className="pick-key mt-0.5"
                style={tone ? { borderColor: tone, color: tone } : undefined}
              >
                {KEYS[slot]}
              </span>
              <span className="text-[15px] leading-snug">{question.options[original]}</span>
              {reveal && isAnswer ? (
                <span className="num ml-auto shrink-0 text-[11px]" style={{ color: 'var(--up)' }}>
                  correct
                </span>
              ) : null}
            </button>
          )
        })}
      </div>

      {answered && showResult ? (
        <div className="px-3.5 py-3.5">
          <p className="text-[14px] leading-relaxed text-[var(--ink)]">{question.explanation}</p>
          <p className="num mt-2.5 text-[11px] text-[var(--ink-2)]">{question.citation}</p>
          {onNext ? (
            <button
              ref={nextRef}
              type="button"
              onClick={onNext}
              className="board mt-3.5 w-full py-2.5 text-[19px]"
              style={{ background: 'var(--ink)', color: 'var(--card)' }}
            >
              {nextLabel}
            </button>
          ) : null}
        </div>
      ) : null}
    </article>
  )
}
