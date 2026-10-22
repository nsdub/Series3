import type { AppState, Difficulty, Question } from './types.js'
import { BLUEPRINT } from './blueprint.js'

/**
 * The game layer. Answering a question is framed as a trade: a correct answer
 * prints a gain on the tape, a wrong one draws the account down.
 *
 * This exists because a 15-day cram is a motivation problem as much as a
 * knowledge problem. The numbers are scored, not simulated — none of this is a
 * claim about real trading, and nothing here affects which question the
 * adaptive engine serves next.
 */

/** Points a correct answer earns, before the streak multiplier. */
export const BASE_POINTS: Record<Difficulty, number> = { 1: 25, 2: 50, 3: 100 }

/** Streak thresholds. Names come from the exchange, not from nowhere. */
export const STREAK_TIERS = [
  { at: 3, label: 'BID UP', multiplier: 1.25 },
  { at: 6, label: 'RUNNING', multiplier: 1.5 },
  { at: 10, label: 'LIMIT UP', multiplier: 2 },
  { at: 20, label: 'LOCKED LIMIT', multiplier: 3 },
] as const

export interface StreakTier {
  label: string
  multiplier: number
}

/** The tier a streak has reached. A streak below the first threshold is flat. */
export function streakTier(streak: number): StreakTier | null {
  let current: StreakTier | null = null
  for (const tier of STREAK_TIERS) {
    if (streak >= tier.at) current = { label: tier.label, multiplier: tier.multiplier }
  }
  return current
}

export function streakMultiplier(streak: number): number {
  return streakTier(streak)?.multiplier ?? 1
}

/**
 * Points for one answer.
 *
 * A wrong answer earns nothing; it never subtracts. Losing the streak — and
 * with it a multiplier worth up to 3× — is already the cost of being wrong,
 * and a score that runs negative on the first miss reads as a punishment on a
 * screen whose whole job is getting someone to keep going.
 */
export function scoreFor(q: Question, correct: boolean, streak: number): number {
  if (!correct) return 0
  return Math.round(BASE_POINTS[q.difficulty] * streakMultiplier(streak))
}

/**
 * Points a question's record has earned so far: the stored total, or for a
 * record written before totals were stored, base points per correct answer.
 */
export function recordPoints(rec: { correct: number; points?: number }, q: Question): number {
  return rec.points ?? rec.correct * BASE_POINTS[q.difficulty]
}

/**
 * Total score: the sum of every question's earned points.
 *
 * Each record carries the points it earned, streak multipliers included, so
 * the total is exactly the sum of the "+N" the reader saw after each answer.
 * It used to count base points only, which made the total rise by less than
 * the "+N" on any streak. Kept per record, it survives the per-question merge
 * with no conflict rule of its own.
 */
export function totalScore(state: AppState, bank: Question[]): number {
  const byId = new Map(bank.map((q) => [q.id, q]))
  let total = 0
  for (const rec of Object.values(state.questions)) {
    const q = byId.get(rec.qid)
    if (!q) continue
    total += recordPoints(rec, q)
  }
  return total
}

/** Questions answered, and how many were right. */
export function volume(state: AppState): { answered: number; correct: number } {
  let answered = 0
  let correct = 0
  for (const rec of Object.values(state.questions)) {
    answered += rec.seen
    correct += rec.correct
  }
  return { answered, correct }
}

/** A topic counts as mastered once its Wilson lower bound clears this. */
export const MASTERY_THRESHOLD = 0.7

/**
 * Days remaining until the exam, counting the exam day itself as 0.
 *
 * Null when no exam date is set. A new reader has not told the app when they
 * sit, and inventing a date for them makes every countdown and daily target
 * describe somebody else's schedule.
 */
export function daysUntil(examDate: string, now: Date = new Date()): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(examDate)) return null
  const exam = new Date(`${examDate}T00:00:00`)
  if (Number.isNaN(exam.getTime())) return null
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.round((exam.getTime() - today.getTime()) / 86_400_000)
}

/** Questions a day when there is no exam date to divide the bank by. */
export const UNDATED_DAILY_TARGET = 20

/**
 * How many questions a day are needed to see the whole bank before the exam,
 * with a floor so the target never reads as trivially small.
 */
export function dailyTarget(bankSize: number, daysLeft: number | null): number {
  if (daysLeft === null) return UNDATED_DAILY_TARGET
  if (daysLeft <= 0) return 0
  return Math.max(UNDATED_DAILY_TARGET, Math.ceil(bankSize / Math.max(1, daysLeft)))
}

/** Local calendar date as YYYY-MM-DD, for counting distinct study days. */
export function dayKey(at: number): string {
  const d = new Date(at)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/**
 * Questions you got wrong the last time you saw them.
 *
 * Self-clearing by design: answering one correctly removes it from the list,
 * so the set is always "what I currently owe" rather than a permanent record
 * of every mistake ever made. With a fixed exam date that is the list worth
 * working from.
 */
export function missedQuestionIds(state: AppState): Set<string> {
  const missed = new Set<string>()
  for (const rec of Object.values(state.questions)) {
    const last = rec.recent[rec.recent.length - 1]
    if (last === false) missed.add(rec.qid)
  }
  return missed
}

export function missedCount(state: AppState, bank: Question[]): number {
  const missed = missedQuestionIds(state)
  return bank.reduce((n, q) => n + (missed.has(q.id) ? 1 : 0), 0)
}

/** Questions answered today, for the daily target. */
export function answeredToday(state: AppState, now: number = Date.now()): number {
  const today = dayKey(now)
  let n = 0
  for (const rec of Object.values(state.questions)) {
    if (dayKey(rec.lastAt) === today) n += 1
  }
  return n
}

/** Distinct days on which at least one question was answered. */
export function studyDays(state: AppState): Set<string> {
  const days = new Set<string>()
  for (const rec of Object.values(state.questions)) days.add(dayKey(rec.lastAt))
  return days
}

/**
 * Consecutive days studied, counting back from today. A gap ends the run.
 * Today not yet studied does not break the streak — yesterday still counts,
 * because the day is not over.
 */
export function dayStreak(state: AppState, now: Date = new Date()): number {
  const days = studyDays(state)
  let streak = 0
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  if (!days.has(dayKey(cursor.getTime()))) cursor.setDate(cursor.getDate() - 1)
  while (days.has(dayKey(cursor.getTime()))) {
    streak += 1
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}

export { BLUEPRINT }
