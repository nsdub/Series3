import type React from 'react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { Question } from '../lib/types'
import { topicLabel } from '../lib/blueprint'
import { shuffle } from '../lib/select'
import Icon from './Icon'
import Glossed from './Glossed'
import { feelVerdict } from '../lib/haptics'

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
    // Never during a mock: a buzz would give the answer away.
    if (showResult) feelVerdict(originalIndex === question.answer)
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

  const wrapRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const innerRef = useRef<HTMLDivElement>(null)
  const answerRef = useRef<HTMLButtonElement>(null)
  const [sheetNode, setSheetNode] = useState<HTMLDivElement | null>(null)

  /**
   * Bring the right answer out from behind the verdict.
   *
   * The sheet is pinned to the bottom of the screen, and on a phone it covers
   * the lower half of a four-option question. Measured at 390x844: the sheet
   * started at y=491, so the correct option at 417-497 was clipped and the one
   * below it, 507-588, was hidden outright. An earlier attempt padded the
   * scroll region by a fixed 58vh, which made the options reachable but never
   * scrolled them — so the answer the sheet is explaining stayed the one thing
   * you could not see.
   *
   * Padding and scrolling happen together in one layout pass. Setting the
   * padding forces the reflow that makes the new scrollHeight readable on the
   * next line, so there is no second pass to converge on and no height left
   * over from the previous question.
   *
   * The sheet's resting position is computed rather than read off it. It
   * enters with a `rise` keyframe from translateY(101%), and this runs on the
   * commit that mounts it, so its own rect is still a full sheet-height below
   * the screen — measuring that made the overhang negative every time and the
   * scroll never fired at all. offsetHeight ignores transforms, and the sheet
   * is pinned to the bottom of this wrapper, so where it will come to rest is
   * simple subtraction.
   *
   * The scroll is instant rather than smooth: a smooth scroll runs on
   * animation frames, and those are throttled wherever the page is not
   * actively painting, which leaves the animation stalled partway and the
   * answer still half-covered.
   */
  useLayoutEffect(() => {
    const scroller = scrollRef.current
    const inner = innerRef.current
    const wrap = wrapRef.current
    if (!scroller || !inner || !wrap) return

    if (!reveal || !sheetNode) {
      inner.style.paddingBottom = ''
      return
    }

    const sheetHeight = sheetNode.offsetHeight
    inner.style.paddingBottom = `${sheetHeight + 24}px`

    const target = answerRef.current
    if (!target) return
    const gap = 12
    const sheetTop = wrap.getBoundingClientRect().bottom - sheetHeight
    const overhang = target.getBoundingClientRect().bottom - (sheetTop - gap)
    if (overhang <= 0) return

    const room = scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop
    if (room <= 0) return
    scroller.scrollTop += Math.min(overhang, room)
  }, [reveal, sheetNode, question.id])

  return (
    <div ref={wrapRef} className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
      <div ref={scrollRef} className="scroll flex-1">
      {/* The padding below is set from the rendered sheet, in the effect above. */}
      <div ref={innerRef} className="mx-auto w-full max-w-[560px] px-4 pb-6">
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
                ref={isAnswer ? answerRef : undefined}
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
          ref={setSheetNode}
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
            <p className="label mb-4 flex justify-between gap-3">
              <span>{question.citation}</span>
              {/* The id is what a dispute needs to name the question. */}
              <span className="num shrink-0 text-[var(--text-3)]">{question.id}</span>
            </p>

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
