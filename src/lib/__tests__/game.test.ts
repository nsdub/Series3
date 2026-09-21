import { describe, expect, it } from 'vitest'
import {
  STARTING_EQUITY, dailyTarget, dayStreak, daysUntil, equity, isPitUnlocked,
  PITS, streakMultiplier, streakTier, ticker, tradeResult, volume,
} from '../game'
import { emptyState, recordAnswer } from '../merge'
import type { Question } from '../types'

const q = (id: string, difficulty: 1 | 2 | 3): Question => ({
  id, part: 'market', topic: 'mk.margin', format: 'mc',
  prompt: 'x'.repeat(20), options: ['a', 'b', 'c'], answer: 0,
  explanation: 'y'.repeat(50), citation: 'test', difficulty,
})

describe('streaks', () => {
  it('is flat below the first threshold', () => {
    expect(streakTier(0)).toBeNull()
    expect(streakTier(2)).toBeNull()
    expect(streakMultiplier(2)).toBe(1)
  })

  it('escalates through the tiers', () => {
    expect(streakTier(3)?.label).toBe('BID UP')
    expect(streakTier(6)?.label).toBe('RUNNING')
    expect(streakTier(10)?.label).toBe('LIMIT UP')
    expect(streakTier(20)?.label).toBe('LOCKED LIMIT')
    expect(streakMultiplier(25)).toBe(3)
  })

  it('never decreases as the streak grows', () => {
    let last = 0
    for (let s = 0; s <= 30; s++) {
      const m = streakMultiplier(s)
      expect(m).toBeGreaterThanOrEqual(last)
      last = m
    }
  })
})

describe('tradeResult', () => {
  it('pays more for harder questions', () => {
    expect(tradeResult(q('a', 3), true, 0)).toBeGreaterThan(tradeResult(q('a', 1), true, 0))
  })

  it('applies the streak multiplier to gains', () => {
    expect(tradeResult(q('a', 2), true, 10)).toBe(tradeResult(q('a', 2), true, 0) * 2)
  })

  it('costs less to be wrong than it pays to be right, so the account can grow', () => {
    expect(Math.abs(tradeResult(q('a', 2), false, 0))).toBeLessThan(tradeResult(q('a', 2), true, 0))
  })

  it('ignores the streak when the answer is wrong', () => {
    expect(tradeResult(q('a', 2), false, 15)).toBe(tradeResult(q('a', 2), false, 0))
  })
})

describe('equity', () => {
  const bank = [q('a', 1), q('b', 2), q('c', 3)]

  it('starts at the opening balance', () => {
    expect(equity(emptyState('2026-10-07'), bank)).toBe(STARTING_EQUITY)
  })

  it('rises on correct answers and falls on wrong ones', () => {
    let s = recordAnswer(emptyState('2026-10-07'), 'a', true, 1)
    expect(equity(s, bank)).toBeGreaterThan(STARTING_EQUITY)
    s = recordAnswer(s, 'b', false, 2)
    expect(equity(s, bank)).toBeLessThan(equity(recordAnswer(emptyState('2026-10-07'), 'a', true, 1), bank) + 1)
  })

  it('ignores records for questions no longer in the bank', () => {
    const s = recordAnswer(emptyState('2026-10-07'), 'deleted-question', true, 1)
    expect(equity(s, bank)).toBe(STARTING_EQUITY)
  })

  it('is derived, so merging two devices produces one consistent total', () => {
    const phone = recordAnswer(emptyState('2026-10-07'), 'a', true, 1)
    const laptop = recordAnswer(emptyState('2026-10-07'), 'b', true, 2)
    const combined = { ...phone, questions: { ...phone.questions, ...laptop.questions } }
    expect(equity(combined, bank)).toBe(
      equity(phone, bank) + equity(laptop, bank) - STARTING_EQUITY,
    )
  })
})

describe('volume', () => {
  it('counts every answer, including repeats of the same question', () => {
    let s = emptyState('2026-10-07')
    s = recordAnswer(s, 'a', true, 1)
    s = recordAnswer(s, 'a', false, 2)
    s = recordAnswer(s, 'b', true, 3)
    expect(volume(s)).toEqual({ answered: 3, correct: 2 })
  })
})

describe('pits', () => {
  it('leaves the first pit always available', () => {
    expect(isPitUnlocked(PITS[0]!, { answered: 0, topicsMastered: 0, mocksPassed: 0 })).toBe(true)
  })

  it('locks the rest until their condition is met', () => {
    const fresh = { answered: 0, topicsMastered: 0, mocksPassed: 0 }
    expect(PITS.filter((p) => isPitUnlocked(p, fresh))).toHaveLength(1)
    const veteran = { answered: 1000, topicsMastered: 5, mocksPassed: 2 }
    expect(PITS.filter((p) => isPitUnlocked(p, veteran))).toHaveLength(PITS.length)
  })

  it('gives every locked pit a description of how to unlock it', () => {
    for (const p of PITS.filter((x) => x.unlock !== null)) {
      expect(p.unlock!.describe.length).toBeGreaterThan(0)
    }
  })
})

describe('countdown', () => {
  it('counts whole days to the exam', () => {
    expect(daysUntil('2026-10-07', new Date('2026-09-22T09:00:00'))).toBe(15)
    expect(daysUntil('2026-10-07', new Date('2026-10-06T23:00:00'))).toBe(1)
    expect(daysUntil('2026-10-07', new Date('2026-10-07T08:00:00'))).toBe(0)
  })

  it('goes negative after the exam', () => {
    expect(daysUntil('2026-10-07', new Date('2026-10-09T08:00:00'))).toBe(-2)
  })

  it('sets a daily target that covers the bank, with a floor', () => {
    expect(dailyTarget(700, 14)).toBe(50)
    expect(dailyTarget(700, 0)).toBe(0)
    expect(dailyTarget(40, 14)).toBe(20)
  })
})

describe('dayStreak', () => {
  const DAY = 86_400_000
  const now = new Date('2026-09-22T20:00:00')

  it('is zero with no history', () => {
    expect(dayStreak(emptyState('2026-10-07'), now)).toBe(0)
  })

  it('counts consecutive days back from today', () => {
    let s = emptyState('2026-10-07')
    for (let i = 0; i < 3; i++) {
      s = recordAnswer(s, `q${i}`, true, now.getTime() - i * DAY)
    }
    expect(dayStreak(s, now)).toBe(3)
  })

  it('does not break when today has not been studied yet', () => {
    let s = emptyState('2026-10-07')
    s = recordAnswer(s, 'q1', true, now.getTime() - DAY)
    s = recordAnswer(s, 'q2', true, now.getTime() - 2 * DAY)
    expect(dayStreak(s, now)).toBe(2)
  })

  it('ends the run at a gap', () => {
    let s = emptyState('2026-10-07')
    s = recordAnswer(s, 'q1', true, now.getTime())
    s = recordAnswer(s, 'q2', true, now.getTime() - 3 * DAY)
    expect(dayStreak(s, now)).toBe(1)
  })
})

describe('ticker', () => {
  it('produces a short uppercase symbol from a topic id', () => {
    expect(ticker('mk.margin')).toBe('MARG')
    expect(ticker('reg.cpo-cta')).toBe('CPOC')
    expect(ticker('reg.aml')).toBe('AML')
  })
})
