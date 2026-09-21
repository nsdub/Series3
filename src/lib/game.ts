import type { AppState, Difficulty, Question } from './types'
import { BLUEPRINT } from './blueprint'

/**
 * The game layer. Answering a question is framed as a trade: a correct answer
 * prints a gain on the tape, a wrong one draws the account down.
 *
 * This exists because a 15-day cram is a motivation problem as much as a
 * knowledge problem. The numbers are scored, not simulated — none of this is a
 * claim about real trading, and nothing here affects which question the
 * adaptive engine serves next.
 */

export const STARTING_EQUITY = 10_000

/** Base tick gain for a correct answer, before the streak multiplier. */
const BASE_TICK: Record<Difficulty, number> = { 1: 25, 2: 50, 3: 100 }
/** A wrong answer costs less than a right one earns, so the account grows. */
const DRAWDOWN: Record<Difficulty, number> = { 1: 15, 2: 30, 3: 60 }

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

/** Points earned or lost for one answer. */
export function tradeResult(q: Question, correct: boolean, streak: number): number {
  if (!correct) return -DRAWDOWN[q.difficulty]
  return Math.round(BASE_TICK[q.difficulty] * streakMultiplier(streak))
}

/**
 * Account equity, derived from history rather than stored.
 *
 * Deriving it means equity cannot drift out of step with the answer record,
 * and it survives the per-question merge without needing its own conflict
 * rule — two devices that answered different questions produce the right total
 * once their records are merged.
 */
export function equity(state: AppState, bank: Question[]): number {
  const byId = new Map(bank.map((q) => [q.id, q]))
  let total = STARTING_EQUITY
  for (const rec of Object.values(state.questions)) {
    const q = byId.get(rec.qid)
    if (!q) continue
    const wrong = rec.seen - rec.correct
    total += rec.correct * BASE_TICK[q.difficulty]
    total -= wrong * DRAWDOWN[q.difficulty]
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

export interface Pit {
  id: string
  name: string
  /** What the pit trades — shown on the lock plate. */
  blurb: string
  /** null means available from the start. */
  unlock: null | { test: (ctx: UnlockContext) => boolean; describe: string }
}

export interface UnlockContext {
  answered: number
  topicsMastered: number
  mocksPassed: number
}

export const PITS: Pit[] = [
  { id: 'outcry', name: 'Open Outcry', blurb: 'Chicago, paper cards and a chalk board', unlock: null },
  {
    id: 'terminal', name: 'The Terminal', blurb: 'Amber phosphor, after the floor closed',
    unlock: { test: (c) => c.answered >= 250, describe: 'Answer 250 questions' },
  },
  {
    id: 'elevator', name: 'The Elevator', blurb: 'Grain, dust and a barn-red board',
    unlock: { test: (c) => c.topicsMastered >= 3, describe: 'Master 3 topics' },
  },
  {
    id: 'vault', name: 'The Vault', blurb: 'Metals, brass and bone',
    unlock: { test: (c) => c.mocksPassed >= 1, describe: 'Pass a full mock exam' },
  },
  {
    id: 'crude', name: 'Crude', blurb: 'Energy, run at night',
    unlock: { test: (c) => c.answered >= 1000, describe: 'Answer 1,000 questions' },
  },
]

export function isPitUnlocked(pit: Pit, ctx: UnlockContext): boolean {
  return pit.unlock === null || pit.unlock.test(ctx)
}

/** A topic counts as mastered once its Wilson lower bound clears this. */
export const MASTERY_THRESHOLD = 0.7

/** Days remaining until the exam, counting the exam day itself as 0. */
export function daysUntil(examDate: string, now: Date = new Date()): number {
  const exam = new Date(`${examDate}T00:00:00`)
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.round((exam.getTime() - today.getTime()) / 86_400_000)
}

/**
 * How many questions a day are needed to see the whole bank before the exam,
 * with a floor so the target never reads as trivially small.
 */
export function dailyTarget(bankSize: number, daysLeft: number): number {
  if (daysLeft <= 0) return 0
  return Math.max(20, Math.ceil(bankSize / Math.max(1, daysLeft)))
}

/** Local calendar date as YYYY-MM-DD, for counting distinct study days. */
export function dayKey(at: number): string {
  const d = new Date(at)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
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

/** Short ticker symbol for a topic, for the tape and the Big Board. */
export function ticker(topicId: string): string {
  const tail = topicId.split('.')[1] ?? topicId
  return tail.replace(/-/g, '').slice(0, 4).toUpperCase()
}

export { BLUEPRINT }
