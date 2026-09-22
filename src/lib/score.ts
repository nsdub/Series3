import type { ExamAttempt, MockResult, Part, PartScore, Question } from './types.js'
import { BLUEPRINT } from './blueprint.js'

/**
 * Score a mock attempt under the real Series 3 rule: 70% on EACH part
 * independently. A candidate can be well above 70% overall and still fail, so
 * the overall percentage is deliberately not what `passed` is computed from.
 *
 * Unanswered questions count as wrong, which matches the real exam — there is
 * no penalty for guessing, so leaving a question blank is strictly worse.
 */
export function scoreAttempt(attempt: ExamAttempt, bank: Question[]): MockResult {
  const byId = new Map(bank.map((q) => [q.id, q]))
  const tally: Record<Part, { correct: number; total: number }> = {
    market: { correct: 0, total: 0 },
    regulations: { correct: 0, total: 0 },
  }

  attempt.qids.forEach((qid, i) => {
    const q = byId.get(qid)
    if (!q) return
    const bucket = tally[q.part]
    bucket.total += 1
    if (attempt.answers[i] === q.answer) bucket.correct += 1
  })

  const parts: PartScore[] = (['market', 'regulations'] as Part[]).map((part) => {
    const { correct, total } = tally[part]
    const pct = total > 0 ? (correct / total) * 100 : 0
    return { part, correct, total, pct, passed: pct >= BLUEPRINT.passPct }
  })

  const finishedAt = attempt.finishedAt ?? Date.now()
  return {
    attemptId: attempt.id,
    parts,
    passed: parts.every((p) => p.passed),
    durationSeconds: Math.round((finishedAt - attempt.startedAt) / 1000),
  }
}

export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`
}
