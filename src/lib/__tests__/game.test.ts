import { describe, expect, it } from 'vitest'
import {
  dailyTarget, dayStreak, daysUntil, missedCount, missedQuestionIds,
  scoreFor, streakMultiplier, streakTier, totalScore, volume,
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

describe('scoreFor', () => {
  it('pays more for harder questions', () => {
    expect(scoreFor(q('a', 3), true, 0)).toBeGreaterThan(scoreFor(q('a', 1), true, 0))
  })

  it('applies the streak multiplier', () => {
    expect(scoreFor(q('a', 2), true, 10)).toBe(scoreFor(q('a', 2), true, 0) * 2)
  })

  it('never subtracts for a wrong answer', () => {
    // Losing a multiplier worth up to 3x is the cost of being wrong. A score
    // that runs negative on the first miss punishes the reader on the screen
    // whose job is getting them to keep going.
    for (const difficulty of [1, 2, 3] as const) {
      for (const streak of [0, 5, 20]) {
        expect(scoreFor(q('a', difficulty), false, streak)).toBe(0)
      }
    }
  })
})

describe('totalScore', () => {
  const bank = [q('a', 1), q('b', 2), q('c', 3)]

  it('starts at zero', () => {
    expect(totalScore(emptyState('2026-10-07'), bank)).toBe(0)
  })

  it('rises on a correct answer and never falls on a wrong one', () => {
    let s = recordAnswer(emptyState('2026-10-07'), 'a', true, 1)
    const afterCorrect = totalScore(s, bank)
    expect(afterCorrect).toBeGreaterThan(0)
    s = recordAnswer(s, 'b', false, 2)
    expect(totalScore(s, bank)).toBe(afterCorrect)
  })

  it('never returns a negative total, however many answers are wrong', () => {
    let s = emptyState('2026-10-07')
    for (let i = 0; i < 20; i++) s = recordAnswer(s, 'a', false, i + 1)
    expect(totalScore(s, bank)).toBe(0)
  })

  it('ignores records for questions no longer in the bank', () => {
    const s = recordAnswer(emptyState('2026-10-07'), 'deleted-question', true, 1)
    expect(totalScore(s, bank)).toBe(0)
  })

  it('is derived, so merging two devices produces one consistent total', () => {
    const phone = recordAnswer(emptyState('2026-10-07'), 'a', true, 1)
    const laptop = recordAnswer(emptyState('2026-10-07'), 'b', true, 2)
    const combined = { ...phone, questions: { ...phone.questions, ...laptop.questions } }
    expect(totalScore(combined, bank)).toBe(totalScore(phone, bank) + totalScore(laptop, bank))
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


describe('countdown', () => {
  it('counts whole days to the exam', () => {
    expect(daysUntil('2026-10-07', new Date('2026-09-22T09:00:00'))).toBe(15)
    expect(daysUntil('2026-10-07', new Date('2026-10-06T23:00:00'))).toBe(1)
    expect(daysUntil('2026-10-07', new Date('2026-10-07T08:00:00'))).toBe(0)
  })

  it('goes negative after the exam', () => {
    expect(daysUntil('2026-10-07', new Date('2026-10-09T08:00:00'))).toBe(-2)
  })

  it('has no countdown until an exam date is set', () => {
    expect(daysUntil('')).toBeNull()
    expect(daysUntil('not-a-date')).toBeNull()
  })

  it('sets a daily target that covers the bank, with a floor', () => {
    expect(dailyTarget(700, 14)).toBe(50)
    expect(dailyTarget(700, 0)).toBe(0)
    expect(dailyTarget(40, 14)).toBe(20)
    expect(dailyTarget(700, null)).toBe(20)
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


describe('missed questions', () => {
  const bank = [q('a', 2), q('b', 2), q('c', 2)]

  it('lists the questions whose most recent answer was wrong', () => {
    let s = emptyState('2026-10-07')
    s = recordAnswer(s, 'a', false, 1)
    s = recordAnswer(s, 'b', true, 2)
    expect([...missedQuestionIds(s)]).toEqual(['a'])
    expect(missedCount(s, bank)).toBe(1)
  })

  it('clears a question once it is answered correctly', () => {
    let s = emptyState('2026-10-07')
    s = recordAnswer(s, 'a', false, 1)
    expect(missedQuestionIds(s).has('a')).toBe(true)
    s = recordAnswer(s, 'a', true, 2)
    expect(missedQuestionIds(s).has('a')).toBe(false)
  })

  it('returns a question to the list if it is got wrong again', () => {
    let s = emptyState('2026-10-07')
    s = recordAnswer(s, 'a', false, 1)
    s = recordAnswer(s, 'a', true, 2)
    s = recordAnswer(s, 'a', false, 3)
    expect(missedQuestionIds(s).has('a')).toBe(true)
  })

  it('ignores records for questions no longer in the bank', () => {
    const s = recordAnswer(emptyState('2026-10-07'), 'gone', false, 1)
    expect(missedCount(s, bank)).toBe(0)
  })

  it('is empty with no history', () => {
    expect(missedQuestionIds(emptyState('2026-10-07')).size).toBe(0)
  })
})
