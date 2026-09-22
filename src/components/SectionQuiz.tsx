import { useMemo, useState } from 'react'
import { useStore } from '../state/store'
import { sectionQuiz } from '../lib/select'
import { scoreFor } from '../lib/game'
import QuestionCard from './QuestionCard'
import Icon from './Icon'
import type { TopicId } from '../lib/types'

const QUIZ_LENGTH = 5

/**
 * A short quiz at the end of a study section.
 *
 * Reading and testing are the same loop, so they belong on the same screen:
 * finish the section, answer five questions drawn from its own topics, find
 * out immediately whether any of it stuck.
 *
 * Answers go into the ordinary record, so the score, the topic mastery and the
 * misses list all move — this is not a separate scoreboard. Finishing also
 * marks the section read, which is a far better signal than time on page.
 */
export default function SectionQuiz({
  slug, topics, onDone,
}: { slug: string; topics: TopicId[]; onDone: () => void }) {
  const { state, bank, session, answer, markRead } = useStore()
  const [index, setIndex] = useState(0)
  const [correctCount, setCorrectCount] = useState(0)
  const [delta, setDelta] = useState<number | null>(null)

  // Drawn once per mounting, so the set does not reshuffle mid-quiz as the
  // answer record changes underneath it.
  const questions = useMemo(
    () => sectionQuiz(topics, bank, state, QUIZ_LENGTH),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [slug],
  )

  if (questions.length === 0) {
    return (
      <div className="grid flex-1 place-items-center px-8 text-center text-[15px] text-[var(--text-2)]">
        No questions for this section yet.
      </div>
    )
  }

  const finished = index >= questions.length

  if (finished) {
    const all = correctCount === questions.length
    return (
      <div className="grid flex-1 place-items-center px-6 text-center">
        <div>
        <div
          className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full"
          style={{
            background: all ? 'var(--good)' : 'var(--surface-3)',
            color: all ? '#05291b' : 'var(--text-2)',
          }}
        >
          <Icon name={all ? 'check' : 'progress'} size={24} strokeWidth={2.4} />
        </div>
        <p className="display mb-1 text-[26px]">
          {correctCount} of {questions.length}
        </p>
        <p className="mb-5 text-[15px] text-[var(--text-2)]">
          {all
            ? 'That section has stuck.'
            : 'The ones you missed are in your misses list.'}
        </p>
        <button type="button" onClick={onDone} className="btn btn-accent">
          Back to the section
        </button>
        </div>
      </div>
    )
  }

  const current = questions[index]!

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="mb-4 flex shrink-0 items-center gap-3 px-4">
        <span className="text-[13px] font-semibold text-[var(--text-3)]">
          Question {index + 1} of {questions.length}
        </span>
        <div className="h-1 flex-1 overflow-hidden rounded-full bg-[var(--surface-3)]">
          <div
            className="h-full rounded-full transition-[width] duration-300"
            style={{ width: `${(index / questions.length) * 100}%`, background: 'var(--accent)' }}
          />
        </div>
      </div>

      <QuestionCard
        question={current}
        delta={delta}
        nextLabel={index === questions.length - 1 ? 'See how you did' : 'Continue'}
        onAnswer={({ correct }) => {
          const points = scoreFor(current, correct, session.streak)
          setDelta(points)
          if (correct) setCorrectCount((n) => n + 1)
          answer(current, correct, points)
        }}
        onNext={() => {
          setDelta(null)
          const next = index + 1
          setIndex(next)
          if (next >= questions.length) markRead(slug)
        }}
      />
    </div>
  )
}
