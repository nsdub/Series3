import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useStore } from '../state/store'
import { composeMockExam, shuffle } from '../lib/select'
import { formatClock, scoreAttempt } from '../lib/score'
import { BLUEPRINT, PART_LABEL } from '../lib/blueprint'
import QuestionCard from '../components/QuestionCard'
import Glossed from '../components/Glossed'
import Icon from '../components/Icon'
import type { ExamAttempt } from '../lib/types'
import { useBackDismiss } from '../lib/history'
import { BANK } from '../content'
import { PRACTICE_TESTS } from '../content/practice'

type Phase = 'idle' | 'running' | 'review'

/** Which paper a sitting is: the mixed mock, or a fixed practice test by id. */
const MIXED = 'mixed'

function paperLabel(paper: string | undefined): string {
  if (!paper) return 'Mixed mock'
  return PRACTICE_TESTS.find((t) => t.id === paper)?.label ?? 'Practice test'
}

/** What the review lists: everything worth a second look, or one half of it. */
type ReviewFilter = 'all' | 'missed' | 'flagged'

/**
 * The full-length timed mock — the only screen that answers "would I pass",
 * which is a different question from "am I improving".
 *
 * The attempt is written to state on every answer rather than at submission,
 * and the clock runs from the attempt's own start time, so closing the tab
 * ninety minutes in loses nothing and gains no time.
 */
interface Props {
  /**
   * Told whenever a sitting starts or stops, so the shell can hide the score
   * band for the duration and show it on the intro and the result.
   */
  onRunningChange?: (running: boolean) => void
}

export default function Exam({ onRunningChange }: Props = {}) {
  // `bank` is the drill bank, which the mixed mock draws from. Scoring and
  // review look questions up in the whole bank, because a practice test's
  // questions are deliberately not in the drill bank.
  const { state, bank, saveAttempt } = useStore()
  const [phase, setPhase] = useState<Phase>('idle')
  const [attemptId, setAttemptId] = useState<string | null>(null)
  const [cursor, setCursor] = useState(0)
  const [secondsLeft, setSecondsLeft] = useState(BLUEPRINT.durationSeconds)
  // Submitting and starting over are both one-way, and both used to be one
  // tap. Submit sits in the header where a thumb lands.
  const [confirming, setConfirming] = useState<'submit' | null>(null)
  // The paper the reader asked to start while another sitting is still open.
  // Starting abandons that sitting, so it asks first.
  const [pendingStart, setPendingStart] = useState<string | null>(null)
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('all')

  const attempt = attemptId ? state.attempts[attemptId] ?? null : null
  const byId = useMemo(() => new Map(BANK.map((q) => [q.id, q])), [])
  // Derived, never assigned during render: setting state mid-render would turn
  // one frame with a missing attempt into a permanently lost sitting.
  const effectivePhase: Phase = attempt ? phase : 'idle'

  const past = useMemo(
    () => Object.values(state.attempts)
      .filter((a) => a.finishedAt !== null)
      .sort((a, b) => (b.finishedAt ?? 0) - (a.finishedAt ?? 0)),
    [state.attempts],
  )

  const resumable = useMemo(() => {
    const open = Object.values(state.attempts)
      .filter((a) => a.finishedAt === null)
      .sort((a, b) => b.startedAt - a.startedAt)[0]
    if (!open) return null
    return Math.floor((Date.now() - open.startedAt) / 1000) < BLUEPRINT.durationSeconds ? open : null
  }, [state.attempts])

  useBackDismiss(effectivePhase !== 'idle', () => {
    setPhase('idle')
    setAttemptId(null)
  })
  useBackDismiss(confirming !== null, () => setConfirming(null))
  useBackDismiss(pendingStart !== null, () => setPendingStart(null))

  const finish = useCallback((current: ExamAttempt, remaining: number) => {
    saveAttempt({ ...current, finishedAt: Date.now(), secondsLeft: remaining })
    setPhase('review')
  }, [saveAttempt])

  const attemptRef = useRef<ExamAttempt | null>(null)
  attemptRef.current = attempt
  const startedAt = attempt?.startedAt ?? 0
  const running = effectivePhase === 'running'
  // Depends on identity, not the object: `attempt` is replaced on every answer,
  // and rebuilding the interval each time stopped the clock ticking while
  // answering quickly — including past the auto-submit at zero.
  useEffect(() => {
    if (!running || startedAt === 0) return
    const tick = () => {
      const remaining = BLUEPRINT.durationSeconds - Math.floor((Date.now() - startedAt) / 1000)
      setSecondsLeft(remaining)
      if (remaining <= 0 && attemptRef.current) {
        window.clearInterval(id)
        finish(attemptRef.current, 0)
      }
    }
    const id = window.setInterval(tick, 1000)
    tick()
    return () => window.clearInterval(id)
  }, [running, startedAt, finish])

  useEffect(() => { onRunningChange?.(running) }, [running, onRunningChange])
  // Leaving the tab unmounts this screen, and a sitting left behind must not
  // keep the score band hidden on Drill, Progress and Learn.
  useEffect(() => () => onRunningChange?.(false), [onRunningChange])

  function start(paper: string) {
    setConfirming(null)
    setPendingStart(null)
    const test = PRACTICE_TESTS.find((t) => t.id === paper)
    // A practice test is a fixed set of questions, served in a fresh order
    // each sitting so a resit is not a recital of the first one.
    const qids = test
      ? shuffle(test.qids.filter((id) => byId.has(id)))
      : composeMockExam(bank, BLUEPRINT.partCounts).map((q) => q.id)
    const fresh: ExamAttempt = {
      id: `mock-${Date.now()}`,
      mode: 'mock',
      startedAt: Date.now(),
      finishedAt: null,
      qids,
      answers: qids.map(() => null),
      secondsLeft: BLUEPRINT.durationSeconds,
      ...(test ? { paper: test.id } : {}),
    }
    saveAttempt(fresh)
    setAttemptId(fresh.id)
    setCursor(0)
    setSecondsLeft(BLUEPRINT.durationSeconds)
    setPhase('running')
  }

  function requestStart(paper: string) {
    if (resumable) setPendingStart(paper)
    else start(paper)
  }

  function openReview(id: string) {
    setAttemptId(id)
    setReviewFilter('all')
    setPhase('review')
  }

  function resume(open: ExamAttempt) {
    setConfirming(null)
    setPendingStart(null)
    setAttemptId(open.id)
    setSecondsLeft(BLUEPRINT.durationSeconds - Math.floor((Date.now() - open.startedAt) / 1000))
    const firstUnanswered = open.answers.findIndex((a) => a === null)
    setCursor(firstUnanswered === -1 ? 0 : firstUnanswered)
    setPhase('running')
  }

  const papers = [
    { id: MIXED, label: 'Mixed mock', blurb: 'Drawn fresh from the drill bank every time.' },
    ...PRACTICE_TESTS.map((t) => {
      const sat = past.filter((a) => a.paper === t.id).length
      return {
        id: t.id,
        label: t.label,
        blurb: sat === 0
          ? `${t.qids.length} questions you have not seen. Kept out of the drill.`
          : `Sat ${sat === 1 ? 'once' : `${sat} times`}. Same questions, new order.`,
      }
    }),
  ]

  if (effectivePhase === 'idle') {
    return (
      <div key="idle" className="scroll flex-1 px-4 pb-8">
        <div className="mx-auto w-full max-w-[560px]">
          <div className="card p-5">
            <h1 className="display text-[34px]">The real thing</h1>
            <div className="my-4 grid grid-cols-3 gap-2 text-center">
              <Fact value={BLUEPRINT.totalQuestions} label="questions" />
              <Fact value="2h 30m" label="on the clock" />
              <Fact value="70%" label="on each part" />
            </div>
            <p className="mb-4 text-[15px] leading-snug text-[var(--text-2)]">
              Both parts must clear 70% on their own. No explanations until you submit.
            </p>
            {resumable ? (
              <>
                <button type="button" onClick={() => resume(resumable)} className="btn btn-accent">
                  Resume {paperLabel(resumable.paper)}
                </button>
                <p className="num mt-2 text-center text-[13px] font-semibold text-[var(--text-2)]">
                  {resumable.answers.filter((a) => a !== null).length}/{resumable.qids.length} done ·{' '}
                  {formatClock(BLUEPRINT.durationSeconds - Math.floor((Date.now() - resumable.startedAt) / 1000))} left
                </p>
              </>
            ) : null}
          </div>

          <h2 className="display mb-3 mt-8 text-[21px]">Papers</h2>
          <div className="grid gap-2">
            {papers.map((p) => (
              <div key={p.id}>
                <button
                  type="button"
                  aria-label={`Start ${p.label}`}
                  onClick={() => requestStart(p.id)}
                  className="card flex w-full items-center gap-3 px-4 py-3 text-left"
                >
                  <span className="flex-1">
                    <span className="block text-[16px] font-semibold">{p.label}</span>
                    <span className="block text-[13px] leading-snug text-[var(--text-2)]">{p.blurb}</span>
                  </span>
                  <span className="pill" style={{ color: 'var(--text)' }}>Start</span>
                </button>
                {pendingStart === p.id ? (
                  <div className="mt-2 rounded-2xl bg-[var(--surface-2)] p-4">
                    <p className="mb-3 text-[14px] leading-snug text-[var(--text-2)]">
                      Starting {p.label} abandons the open {paperLabel(resumable?.paper)}. It is
                      never scored and you cannot come back to it.
                    </p>
                    <div className="flex gap-3">
                      <button type="button" onClick={() => start(p.id)} className="btn btn-bad">
                        Start over
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingStart(null)}
                        className="btn btn-quiet"
                      >
                        Keep it
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            ))}
          </div>

          {past.length > 0 ? (
            <>
              <h2 className="display mb-3 mt-8 text-[21px]">Past attempts</h2>
              <div className="grid gap-2">
                {past.map((a) => {
                  const result = scoreAttempt(a, BANK)
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => openReview(a.id)}
                      className="card flex items-center gap-3 px-4 py-3 text-left"
                    >
                      <span
                        className="pill"
                        style={{
                          background: result.passed ? 'var(--good)' : 'var(--bad)',
                          // Dark ink, not white: white reads 1.77:1 on --good
                          // and 2.97:1 on --bad, so the headline result of a
                          // two-and-a-half-hour mock was barely legible.
                          color: 'var(--bg)',
                        }}
                      >
                        {result.passed ? 'PASS' : 'FAIL'}
                      </span>
                      <span className="flex-1">
                        <span className="num block text-[14px] font-semibold">
                          {result.parts.map((p) => `${p.pct.toFixed(0)}%`).join(' / ')}
                        </span>
                        <span className="block text-[12px] text-[var(--text-2)]">
                          {paperLabel(a.paper)}
                          {a.flagged?.length ? ` · ${a.flagged.length} flagged` : ''}
                        </span>
                      </span>
                      <span className="text-[12px] font-semibold text-[var(--text-2)]">
                        {new Date(a.finishedAt ?? 0).toLocaleDateString()}
                      </span>
                    </button>
                  )
                })}
              </div>
            </>
          ) : null}
        </div>
      </div>
    )
  }

  if (!attempt) return null

  if (effectivePhase === 'review') {
    const result = scoreAttempt(attempt, BANK)
    const flaggedSet = new Set(attempt.flagged ?? [])
    const items = attempt.qids
      .map((qid, i) => {
        const question = byId.get(qid)
        return {
          qid, i, question,
          missed: Boolean(question) && attempt.answers[i] !== question!.answer,
          flagged: flaggedSet.has(i),
        }
      })
      .filter((x) => x.question && (x.missed || x.flagged))
    const missedCount = items.filter((x) => x.missed).length
    const flaggedCount = items.filter((x) => x.flagged).length
    const shown = items.filter((x) =>
      reviewFilter === 'all' ? true : reviewFilter === 'missed' ? x.missed : x.flagged)
    const filters: { id: ReviewFilter; label: string; count: number }[] = [
      { id: 'all', label: 'All', count: items.length },
      { id: 'missed', label: 'Missed', count: missedCount },
      { id: 'flagged', label: 'Flagged', count: flaggedCount },
    ]

    // Keyed for the same reason as the Learn views: without it the review
    // inherits the idle screen's scroll position and opens partway down.
    return (
      <div key={`review-${attempt.id}`} className="scroll flex-1 px-4 pb-8">
        <div className="mx-auto w-full max-w-[560px]">
          <div className="card p-6 text-center">
            <div className="text-[13px] font-semibold text-[var(--text-2)]">
              {paperLabel(attempt.paper)}
            </div>
            <div
              className="display pop text-[56px]"
              style={{ color: result.passed ? 'var(--good)' : 'var(--bad)' }}
            >
              {result.passed ? 'PASS' : 'FAIL'}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {result.parts.map((p) => (
                <div key={p.part}>
                  <div className="text-[12px] font-bold text-[var(--text-2)]">
                    {PART_LABEL[p.part]}
                  </div>
                  <div
                    className="num display text-[30px]"
                    style={{ color: p.passed ? 'var(--good)' : 'var(--bad)' }}
                  >
                    {p.pct.toFixed(0)}%
                  </div>
                  <div className="num text-[12px] font-semibold text-[var(--text-2)]">
                    {p.correct}/{p.total}
                  </div>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => { setPhase('idle'); setAttemptId(null) }}
              className="btn btn-accent mt-5"
            >
              Done
            </button>
          </div>

          <h2 className="display mb-3 mt-8 text-[21px]">
            {items.length} to review
          </h2>
          {/* Flagged questions are listed even when answered right: the flag
              is the reader saying the answer was a guess, or worth a reread. */}
          {flaggedCount > 0 ? (
            <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Show">
              {filters.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className="pill"
                  aria-pressed={reviewFilter === f.id}
                  onClick={() => setReviewFilter(f.id)}
                >
                  {f.label} <span className="num">{f.count}</span>
                </button>
              ))}
            </div>
          ) : null}
          <div className="grid gap-5">
            {shown.map(({ qid, i, question, missed, flagged }) => (
              <div key={qid} className="card p-4">
                {flagged ? (
                  <p
                    className="mb-2 flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wide"
                    style={{ color: 'var(--warm)' }}
                  >
                    <Icon name="flag" size={14} strokeWidth={2} />
                    Flagged{missed ? '' : ' · you got it right'}
                  </p>
                ) : null}
                <p className="mb-3 text-[17px] font-semibold leading-snug">{question!.prompt}</p>
                <p className="mb-2 text-[14px]" style={{ color: 'var(--good)' }}>
                  <strong>{question!.options[question!.answer]}</strong>
                </p>
                {!missed ? null : attempt.answers[i] !== null ? (
                  <p className="mb-2 text-[14px]" style={{ color: 'var(--bad)' }}>
                    You chose: {question!.options[attempt.answers[i]!]}
                  </p>
                ) : (
                  <p className="mb-2 text-[14px] text-[var(--text-2)]">Left blank</p>
                )}
                {/* Glossed, like the drill and the section quiz. The screen
                    someone studies hardest after a failed mock was the one
                    that left FCM, IB, NFA and CFTC undefined. */}
                <p className="text-[14px] leading-snug text-[var(--text-2)]">
                  <Glossed text={question!.explanation} />
                </p>
                <p className="label mt-2">{question!.citation}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  const question = byId.get(attempt.qids[cursor]!)
  const answeredCount = attempt.answers.filter((a) => a !== null).length
  const low = secondsLeft <= 600

  const unanswered = attempt.qids.length - answeredCount
  const flagged = attempt.flagged ?? []
  const isFlagged = flagged.includes(cursor)

  function toggleFlag() {
    if (!attempt) return
    const next = isFlagged
      ? flagged.filter((i) => i !== cursor)
      : [...flagged, cursor].sort((a, b) => a - b)
    saveAttempt({ ...attempt, flagged: next })
  }

  /** The next flagged question after this one, wrapping round to the first. */
  const nextFlagged = flagged.find((i) => i > cursor) ?? flagged[0]

  return (
    <div key="running" className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="flex shrink-0 items-center gap-3 px-4 pt-[max(12px,env(safe-area-inset-top))] pb-3">
        <span
          className="num display text-[26px]"
          style={{ color: low ? 'var(--warm)' : '#fff' }}
        >
          {formatClock(secondsLeft)}
        </span>
        {/* `font-semibold/75` was here. Tailwind has no opacity modifier for
            font-weight, so the class compiled to nothing and the counter
            rendered at weight 400, undimmed. */}
        <span className="num text-[14px] font-semibold text-[var(--text-2)]">
          {cursor + 1}/{attempt.qids.length} · {answeredCount} done
          {flagged.length > 0 ? ` · ${flagged.length} flagged` : ''}
        </span>
        <button
          type="button"
          onClick={() => setConfirming('submit')}
          className="pill ml-auto"
          style={{ background: 'var(--warm)', color: 'var(--bg)' }}
        >
          Submit
        </button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {question ? (
          <QuestionCard
            question={question}
            showResult={false}
            selected={attempt.answers[cursor]}
            onAnswer={({ chosen }) => {
              const firstAnswer = attempt.answers[cursor] === null
              const answers = [...attempt.answers]
              answers[cursor] = chosen
              saveAttempt({ ...attempt, answers })
              if (firstAnswer && cursor < attempt.qids.length - 1) {
                window.setTimeout(() => setCursor((c) => c + 1), 150)
              }
            }}
          />
        ) : null}
      </div>

      {confirming === 'submit' ? (
        <div className="sheet" role="dialog" aria-label="Submit this sitting">
          <div className="mx-auto w-full max-w-[560px]">
            <p className="display mb-1 text-[21px]">Submit and score it?</p>
            <p className="mb-4 text-[15px] leading-snug text-[var(--text-2)]">
              {unanswered > 0
                ? `${unanswered} of ${attempt.qids.length} are still blank, and blank counts as wrong.`
                : `All ${attempt.qids.length} answered.`}
              {' '}This sitting ends here.
              {flagged.length > 0
                ? ` The ${flagged.length} you flagged will be listed in the review, right or wrong.`
                : ''}
            </p>
            {flagged.length > 0 && nextFlagged !== undefined ? (
              <button
                type="button"
                onClick={() => { setConfirming(null); setCursor(nextFlagged) }}
                className="btn btn-quiet mb-3"
              >
                <Icon name="flag" size={18} />
                Go to flagged
              </button>
            ) : null}
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => { setConfirming(null); finish(attempt, secondsLeft) }}
                className="btn btn-bad"
              >
                Submit
              </button>
              <button
                type="button"
                onClick={() => setConfirming(null)}
                className="btn btn-quiet"
              >
                Keep going
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <div className="flex shrink-0 gap-3 px-4 pb-3">
        <button
          type="button"
          onClick={() => setCursor((c) => Math.max(0, c - 1))}
          disabled={cursor === 0}
          className="btn btn-quiet"
        >
          Back
        </button>
        <button
          type="button"
          onClick={toggleFlag}
          aria-label="Flag for review"
          aria-pressed={isFlagged}
          className="btn btn-quiet"
          style={isFlagged ? { color: 'var(--warm)', borderColor: 'var(--warm)' } : undefined}
        >
          <Icon name="flag" size={18} strokeWidth={isFlagged ? 2.2 : 1.6} />
          {isFlagged ? 'Flagged' : 'Flag'}
        </button>
        <button
          type="button"
          onClick={() => setCursor((c) => Math.min(attempt.qids.length - 1, c + 1))}
          disabled={cursor >= attempt.qids.length - 1}
          className="btn btn-quiet"
        >
          Skip
        </button>
      </div>
    </div>
  )
}

function Fact({ value, label }: { value: string | number; label: string }) {
  return (
    <div className="rounded-2xl bg-[var(--surface-2)] px-2 py-3">
      <div className="num display text-[21px]">{value}</div>
      <div className="text-[11px] font-semibold text-[var(--text-2)]">{label}</div>
    </div>
  )
}
