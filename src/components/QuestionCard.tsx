import type React from 'react'
import { useEffect, useMemo, useState } from 'react'
import type { Question } from '../lib/types'
import { topicLabel } from '../lib/blueprint'
import { shuffle } from '../lib/select'
import Icon from './Icon'
import Glossed from './Glossed'

export interface CardOutcome { correct: boolean; chosen: number }

interface Props {
  question: Question
  /** When false, the card takes the answer without grading it — exam mode. */
  showResult?: boolean
  selected?: number | null
  disabled?: boolean
  /** Points the answer was worth, shown on the result sheet. */
  delta?: number | null
  onAnswer: (outcome: CardOutcome) => void
  onNext?: () => void
  nextLabel?: string
  /** Rendered below the options, inside the scrolling region. */
  footer?: React.ReactNode
}

const KEYS = ['A', 'B', 'C', 'D', 'E', 'F']

/**
 * One question, one screen.
 *
 * Two things drove this layout. The question and options are set large,
 * because the previous version was genuinely hard to read on a phone. And the
 * verdict arrives in a sheet pinned to the bottom of the screen rather than
 * growing inline — answering used to push the question upward as the
 * explanation appeared, so the text moved while it was being read.
 */
export default function QuestionCard({
  question, showResult = true, selected = null, disabled = false, delta = null,
  onAnswer, onNext, nextLabel = 'Continue', footer,
}: Props) {
  const [chosen, setChosen] = useState<number | null>(selected)

  // Shuffle once per question. Without it, a bank authored with the correct
  // answer first would be trivially gameable.
  const order = useMemo(
    () => (question.format === 'tf'
      ? question.options.map((_, i) => i)
      : shuffle(question.options.map((_, i) => i))),
    [question],
  )

  useEffect(() => { setChosen(selected) }, [question.id, selected])

  const answered = chosen !== null
  const correct = answered && chosen === question.answer
  const locked = disabled || (answered && showResult)

  function pick(originalIndex: number) {
    if (locked) return
    setChosen(originalIndex)
    onAnswer({ correct: originalIndex === question.answer, chosen: originalIndex })
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (disabled) return
      const target = event.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return

      if (!locked) {
        const key = event.key.toUpperCase()
        const slot = KEYS.indexOf(key) >= 0 ? KEYS.indexOf(key) : Number(event.key) - 1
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

  const reveal = answered && showResult

  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="scroll flex-1">
      <div
        className="mx-auto w-full max-w-[560px] px-4 pb-6"
        // Room for the sheet so the last option is never trapped behind it.
        style={{ paddingBottom: reveal ? '58vh' : undefined }}
      >
        <div className="mb-2.5 text-[13px] font-medium text-[var(--text-3)]">
          {topicLabel(question.topic)}
        </div>

        <h2 className="mb-6 text-[23px] font-[450] leading-[1.35] tracking-[-0.01em]">
          {question.prompt}
        </h2>

        <div role="group" aria-label="Answer options" className="grid gap-2.5">
          {order.map((original, slot) => {
            const isChosen = chosen === original
            const isAnswer = original === question.answer
            let dataState: string | undefined
            if (reveal && isAnswer) dataState = 'right'
            else if (reveal && isChosen) dataState = 'wrong'
            else if (!showResult && isChosen) dataState = 'picked'

            return (
              <button
                key={original}
                type="button"
                disabled={locked}
                data-state={dataState}
                onClick={() => pick(original)}
                className="option"
              >
                <span className="option-key" aria-hidden="true">{KEYS[slot]}</span>
                <span>{question.options[original]}</span>
              </button>
            )
          })}
        </div>

        {footer ? <div className="mt-6">{footer}</div> : null}
      </div>
      </div>

      {reveal ? (
        <div
          className="sheet"
          role="status"
          style={{ ['--verdict' as string]: correct ? 'var(--good)' : 'var(--bad)' }}
        >
          <div className="mx-auto w-full max-w-[560px]">
            <div className="mb-3 flex items-center gap-2.5">
              <span
                className="grid h-6 w-6 place-items-center rounded-full"
                style={{
                  background: correct ? 'var(--good)' : 'var(--bad)',
                  color: correct ? '#05291b' : '#350713',
                }}
              >
                <Icon name={correct ? 'check' : 'cross'} size={14} strokeWidth={2.6} />
              </span>
              <span
                className="display text-[22px]"
                style={{ color: correct ? 'var(--good)' : 'var(--bad)' }}
              >
                {correct ? 'Correct' : 'Not quite'}
              </span>
              {delta !== null && delta !== 0 ? (
                <span
                  className="num ml-auto text-[15px] font-semibold"
                  style={{ color: correct ? 'var(--good)' : 'var(--bad)' }}
                >
                  {delta > 0 ? `+${delta}` : delta}
                </span>
              ) : null}
            </div>

            <p className="mb-3 text-[16px] leading-[1.55] text-[var(--text-2)]">
              <Glossed text={question.explanation} />
            </p>
            <p className="label mb-4">{question.citation}</p>

            {onNext ? (
              <button type="button" onClick={onNext} className="btn btn-accent">
                {nextLabel}
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  )
}
