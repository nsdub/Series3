import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useStore } from '../state/store'
import { composeMockExam } from '../lib/select'
import { formatClock, scoreAttempt } from '../lib/score'
import { BLUEPRINT, PART_LABEL } from '../lib/blueprint'
import QuestionCard from '../components/QuestionCard'
import type { ExamAttempt } from '../lib/types'

type Phase = 'idle' | 'running' | 'review'

/**
 * The Session: a full-length timed mock exam.
 *
 * 120 questions drawn to blueprint, a 150-minute clock, and scoring that
 * applies the real dual-70% rule per part. This is the only screen that can
 * answer "would I pass", which is a different question from "am I improving"
 * and is the one that matters on 7 October.
 *
 * The attempt is written to state on every answer rather than only at
 * submission, so closing the tab 90 minutes in does not destroy the sitting.
 */
export default function Session() {
  const { state, bank, saveAttempt } = useStore()
  const [phase, setPhase] = useState<Phase>('idle')
  const [attemptId, setAttemptId] = useState<string | null>(null)
  const [cursor, setCursor] = useState(0)
  const [secondsLeft, setSecondsLeft] = useState(BLUEPRINT.durationSeconds)

  const attempt = attemptId ? state.attempts[attemptId] ?? null : null
  const byId = useMemo(() => new Map(bank.map((q) => [q.id, q])), [bank])

  // Derived, never assigned during render. Setting state mid-render would turn
  // a single frame with a missing attempt into a permanently lost sitting.
  const effectivePhase: Phase = attempt ? phase : 'idle'

  const past = useMemo(
    () => Object.values(state.attempts)
      .filter((a) => a.finishedAt !== null)
      .sort((a, b) => (b.finishedAt ?? 0) - (a.finishedAt ?? 0)),
    [state.attempts],
  )

  /**
   * An unfinished sitting with time left on it. Closing the tab 90 minutes into
   * a mock should not strand the attempt: the clock runs from `startedAt`, so
   * resuming gives back exactly the time that remains and no more.
   */
  const resumable = useMemo(() => {
    const open = Object.values(state.attempts)
      .filter((a) => a.finishedAt === null)
      .sort((a, b) => b.startedAt - a.startedAt)[0]
    if (!open) return null
    const elapsed = Math.floor((Date.now() - open.startedAt) / 1000)
    return elapsed < BLUEPRINT.durationSeconds ? open : null
  }, [state.attempts])

  function resume(open: ExamAttempt) {
    const elapsed = Math.floor((Date.now() - open.startedAt) / 1000)
    setAttemptId(open.id)
    setSecondsLeft(BLUEPRINT.durationSeconds - elapsed)
    const firstUnanswered = open.answers.findIndex((a) => a === null)
    setCursor(firstUnanswered === -1 ? 0 : firstUnanswered)
    setPhase('running')
  }

  const finish = useCallback((current: ExamAttempt, remaining: number) => {
    saveAttempt({ ...current, finishedAt: Date.now(), secondsLeft: remaining })
    setPhase('review')
  }, [saveAttempt])

  // The clock. It reads from the attempt's own start time rather than counting
  // ticks, so a backgrounded tab that stops firing timers does not gain time.
  const attemptRef = useRef<ExamAttempt | null>(null)
  attemptRef.current = attempt
  useEffect(() => {
    if (phase !== 'running' || !attempt) return
    const id = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - attempt.startedAt) / 1000)
      const remaining = BLUEPRINT.durationSeconds - elapsed
      setSecondsLeft(remaining)
      if (remaining <= 0 && attemptRef.current) {
        window.clearInterval(id)
        finish(attemptRef.current, 0)
      }
    }, 1000)
    return () => window.clearInterval(id)
  }, [phase, attempt, finish])

  function start() {
    const questions = composeMockExam(bank, BLUEPRINT.partCounts)
    const fresh: ExamAttempt = {
      id: `mock-${Date.now()}`,
      mode: 'mock',
      startedAt: Date.now(),
      finishedAt: null,
      qids: questions.map((q) => q.id),
      answers: questions.map(() => null),
      secondsLeft: BLUEPRINT.durationSeconds,
    }
    saveAttempt(fresh)
    setAttemptId(fresh.id)
    setCursor(0)
    setSecondsLeft(BLUEPRINT.durationSeconds)
    setPhase('running')
  }

  function record(chosen: number) {
    if (!attempt) return
    const answers = [...attempt.answers]
    answers[cursor] = chosen
    saveAttempt({ ...attempt, answers })
  }

  if (effectivePhase === 'idle') {
    return (
      <div className="scroll flex-1 px-3 py-4">
        <div className="mx-auto max-w-[640px]">
          <div className="paper px-4 py-5">
            <h1 className="board text-[34px] leading-none text-[var(--ink)]">The Session</h1>
            <p className="mt-2.5 text-[15px] leading-relaxed text-[var(--ink)]">
              {BLUEPRINT.totalQuestions} questions drawn to the exam blueprint, on a{' '}
              {BLUEPRINT.durationSeconds / 60}-minute clock. Scored per part, with the real rule
              applied: {BLUEPRINT.passPct}% on Market Knowledge <em>and</em> {BLUEPRINT.passPct}% on
              Regulations. Clearing one and missing the other is a fail.
            </p>
            <p className="mt-2.5 text-[14px] leading-relaxed text-[var(--ink-2)]">
              No explanations until you submit. Unanswered counts as wrong, exactly as it does at
              the test centre.
            </p>
            {resumable ? (
              <div className="mt-4">
                <button
                  type="button"
                  onClick={() => resume(resumable)}
                  className="board w-full py-3 text-[24px]"
                  style={{ background: 'var(--ink)', color: 'var(--card)' }}
                >
                  Resume sitting
                </button>
                <p className="num mt-1.5 text-center text-[11px] text-[var(--ink-2)]">
                  {resumable.answers.filter((a) => a !== null).length}/{resumable.qids.length}{' '}
                  answered ·{' '}
                  {formatClock(
                    BLUEPRINT.durationSeconds -
                      Math.floor((Date.now() - resumable.startedAt) / 1000),
                  )}{' '}
                  left
                </p>
              </div>
            ) : null}
            <button
              type="button"
              onClick={start}
              className="board mt-3 w-full py-3 text-[24px]"
              style={
                resumable
                  ? { border: '2px solid var(--ink)', color: 'var(--ink)' }
                  : { background: 'var(--ink)', color: 'var(--card)' }
              }
            >
              {resumable ? 'Start a new one instead' : 'Ring the bell'}
            </button>
          </div>

          {past.length > 0 ? (
            <section className="mt-5">
              <h2 className="board mb-1.5 text-[22px] text-[var(--brass)]">Past sittings</h2>
              <div className="paper">
                {past.map((a) => {
                  const result = scoreAttempt(a, bank)
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => { setAttemptId(a.id); setPhase('review') }}
                      className="flex w-full items-center gap-3 border-b px-3 py-2.5 text-left last:border-b-0 rule"
                      style={{ borderBottomWidth: 1 }}
                    >
                      <span
                        className="board px-2 py-0.5 text-[15px]"
                        style={{
                          background: result.passed ? 'var(--up)' : 'var(--down)',
                          color: 'var(--card)',
                        }}
                      >
                        {result.passed ? 'PASS' : 'FAIL'}
                      </span>
                      <span className="num flex-1 text-[12px] text-[var(--ink)]">
                        {result.parts.map((p) => `${PART_LABEL[p.part].split(' ')[0]} ${p.pct.toFixed(0)}%`).join('  ')}
                      </span>
                      <span className="num text-[11px] text-[var(--ink-2)]">
                        {new Date(a.finishedAt ?? 0).toLocaleDateString()}
                      </span>
                    </button>
                  )
                })}
              </div>
            </section>
          ) : null}
        </div>
      </div>
    )
  }

  // effectivePhase is only non-idle when an attempt exists; this narrows it
  // for the review and running branches below.
  if (!attempt) return null

  if (effectivePhase === 'review') {
    const result = scoreAttempt(attempt, bank)
    const wrong = attempt.qids
      .map((qid, i) => ({ qid, i }))
      .filter(({ qid, i }) => attempt.answers[i] !== byId.get(qid)?.answer)

    return (
      <div className="scroll flex-1 px-3 py-4">
        <div className="mx-auto max-w-[640px]">
          <div
            className="paper px-4 py-5 text-center"
            style={{ borderTop: `6px solid ${result.passed ? 'var(--up)' : 'var(--down)'}` }}
          >
            <div
              className="board text-[52px] leading-none"
              style={{ color: result.passed ? 'var(--up)' : 'var(--down)' }}
            >
              {result.passed ? 'PASS' : 'FAIL'}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {result.parts.map((p) => (
                <div key={p.part}>
                  <div className="num text-[10px] uppercase tracking-[0.14em] text-[var(--ink-2)]">
                    {PART_LABEL[p.part]}
                  </div>
                  <div
                    className="num text-[28px] font-semibold leading-tight"
                    style={{ color: p.passed ? 'var(--up)' : 'var(--down)' }}
                  >
                    {p.pct.toFixed(0)}%
                  </div>
                  <div className="num text-[11px] text-[var(--ink-2)]">
                    {p.correct}/{p.total}
                  </div>
                </div>
              ))}
            </div>
            <p className="num mt-3 text-[11px] text-[var(--ink-2)]">
              {formatClock(result.durationSeconds)} used · {formatClock(attempt.secondsLeft)} left
            </p>
            <button
              type="button"
              onClick={() => { setPhase('idle'); setAttemptId(null) }}
              className="board mt-4 w-full py-2.5 text-[19px]"
              style={{ background: 'var(--ink)', color: 'var(--card)' }}
            >
              Back to the floor
            </button>
          </div>

          <h2 className="board mt-5 mb-2 text-[22px] text-[var(--brass)]">
            {wrong.length} to review
          </h2>
          <div className="space-y-4">
            {wrong.map(({ qid, i }) => {
              const q = byId.get(qid)
              if (!q) return null
              return (
                <QuestionCard
                  key={qid}
                  question={q}
                  index={i + 1}
                  selected={attempt.answers[i]}
                  disabled
                  onAnswer={() => undefined}
                />
              )
            })}
          </div>
        </div>
      </div>
    )
  }

  // Running.
  const question = byId.get(attempt.qids[cursor]!)
  const answeredCount = attempt.answers.filter((a) => a !== null).length
  const low = secondsLeft <= 600

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div className="flex shrink-0 items-center gap-3 border-b border-black/40 bg-[var(--floor-2)] px-3 py-2">
        <span
          className="num text-[20px] font-semibold"
          style={{ color: low ? 'var(--down)' : 'var(--chrome)' }}
        >
          {formatClock(secondsLeft)}
        </span>
        <span className="num text-[12px] text-[var(--chrome)]/60">
          {cursor + 1}/{attempt.qids.length} · {answeredCount} answered
        </span>
        <button
          type="button"
          onClick={() => finish(attempt, secondsLeft)}
          className="board ml-auto px-2.5 py-1 text-[15px]"
          style={{ border: '1.5px solid var(--brass)', color: 'var(--brass)' }}
        >
          Submit
        </button>
      </div>

      <div className="scroll flex-1 px-3 py-3">
        {question ? (
          <QuestionCard
            question={question}
            index={cursor + 1}
            showResult={false}
            selected={attempt.answers[cursor]}
            onAnswer={({ chosen }) => {
              record(chosen)
              if (cursor < attempt.qids.length - 1) {
                window.setTimeout(() => setCursor((c) => c + 1), 140)
              }
            }}
          />
        ) : null}
      </div>

      <div className="flex shrink-0 gap-2 border-t border-black/40 bg-[var(--floor-2)] px-3 py-2">
        <button
          type="button"
          onClick={() => setCursor((c) => Math.max(0, c - 1))}
          disabled={cursor === 0}
          className="board flex-1 py-2 text-[17px] disabled:opacity-35"
          style={{ border: '1.5px solid color-mix(in srgb, var(--chrome) 34%, transparent)' }}
        >
          Back
        </button>
        <button
          type="button"
          onClick={() => setCursor((c) => Math.min(attempt.qids.length - 1, c + 1))}
          disabled={cursor >= attempt.qids.length - 1}
          className="board flex-1 py-2 text-[17px] disabled:opacity-35"
          style={{ border: '1.5px solid color-mix(in srgb, var(--chrome) 34%, transparent)' }}
        >
          Skip
        </button>
      </div>
    </div>
  )
}
