import { describe, expect, it } from 'vitest'
import { wilsonLowerBound, topicMastery, projectedPartScore } from '../mastery'
import { mergeState, emptyState, recordAnswer } from '../merge'
import { scoreAttempt } from '../score'
import { composeMockExam, selectNextQuestion, shuffle } from '../select'
import { generateSyncCode, normaliseSyncCode, isValidSyncCode } from '../sync-code'
import { BLUEPRINT, TOPICS } from '../blueprint'
import type { AppState, ExamAttempt, Question } from '../types'

/** Deterministic RNG so selection and shuffling are reproducible in tests. */
function seeded(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

/** Synthetic bank covering every topic, so blueprint maths has data to work on. */
function makeBank(perTopic = 12): Question[] {
  return TOPICS.flatMap((t) =>
    Array.from({ length: perTopic }, (_, i) => ({
      id: `${t.id}#${i}`,
      part: t.part,
      topic: t.id,
      format: 'mc' as const,
      prompt: `Q${i} for ${t.id}`,
      options: ['a', 'b', 'c', 'd'],
      answer: 0,
      explanation: 'because',
      citation: 'test',
      difficulty: 2 as const,
    })),
  )
}

describe('wilsonLowerBound', () => {
  it('returns 0 with no evidence', () => {
    expect(wilsonLowerBound(0, 0)).toBe(0)
  })

  it('does not treat a small perfect sample as mastery', () => {
    const three = wilsonLowerBound(3, 3)
    expect(three).toBeGreaterThan(0)
    expect(three).toBeLessThan(0.5)
  })

  it('rises towards true accuracy as evidence accumulates', () => {
    expect(wilsonLowerBound(30, 30)).toBeGreaterThan(wilsonLowerBound(3, 3))
    expect(wilsonLowerBound(300, 300)).toBeGreaterThan(wilsonLowerBound(30, 30))
    expect(wilsonLowerBound(300, 300)).toBeLessThan(1)
  })

  it('ranks a weak topic below a strong one at equal sample size', () => {
    expect(wilsonLowerBound(5, 20)).toBeLessThan(wilsonLowerBound(18, 20))
  })
})

describe('mergeState', () => {
  const bank = makeBank(3)

  function stateWith(answers: [string, boolean, number][]): AppState {
    let s = emptyState('2026-10-07')
    for (const [qid, correct, at] of answers) s = recordAnswer(s, qid, correct, at)
    return s
  }

  it('is commutative', () => {
    const a = stateWith([[bank[0]!.id, true, 1000], [bank[1]!.id, false, 2000]])
    const b = stateWith([[bank[1]!.id, true, 3000], [bank[2]!.id, true, 1500]])
    expect(mergeState(a, b)).toEqual(mergeState(b, a))
  })

  it('is idempotent', () => {
    const a = stateWith([[bank[0]!.id, true, 1000], [bank[1]!.id, false, 2000]])
    expect(mergeState(a, a)).toEqual(a)
    expect(mergeState(mergeState(a, a), a)).toEqual(a)
  })

  it('keeps work done independently on two devices', () => {
    const phone = stateWith([[bank[0]!.id, true, 1000]])
    const laptop = stateWith([[bank[1]!.id, true, 1100]])
    const merged = mergeState(phone, laptop)
    expect(Object.keys(merged.questions).sort()).toEqual([bank[0]!.id, bank[1]!.id].sort())
  })

  it('takes the later record for the same question', () => {
    const older = stateWith([[bank[0]!.id, false, 1000]])
    const newer = stateWith([[bank[0]!.id, true, 5000]])
    expect(mergeState(older, newer).questions[bank[0]!.id]!.lastAt).toBe(5000)
    expect(mergeState(newer, older).questions[bank[0]!.id]!.lastAt).toBe(5000)
  })

  it('prefers a finished attempt over an unfinished one regardless of order', () => {
    const base = emptyState('2026-10-07')
    const attempt = (finishedAt: number | null): ExamAttempt => ({
      id: 'x', mode: 'mock', startedAt: 0, finishedAt,
      qids: [bank[0]!.id], answers: [0], secondsLeft: 10,
    })
    const unfinished: AppState = { ...base, attempts: { x: attempt(null) } }
    const finished: AppState = { ...base, attempts: { x: attempt(9000) } }
    expect(mergeState(unfinished, finished).attempts.x!.finishedAt).toBe(9000)
    expect(mergeState(finished, unfinished).attempts.x!.finishedAt).toBe(9000)
  })
})

describe('scoreAttempt', () => {
  const bank = makeBank(60)
  const market = bank.filter((q) => q.part === 'market')
  const regs = bank.filter((q) => q.part === 'regulations')

  function attemptFrom(qs: Question[], answers: (number | null)[]): ExamAttempt {
    return {
      id: 'a', mode: 'mock', startedAt: 0, finishedAt: 60_000,
      qids: qs.map((q) => q.id), answers, secondsLeft: 0,
    }
  }

  it('applies the 70% threshold to each part independently', () => {
    const qs = [...market.slice(0, 100), ...regs.slice(0, 100)]
    // Market: 100% correct. Regulations: 50% correct.
    const answers = [
      ...Array(100).fill(0),
      ...Array(50).fill(0),
      ...Array(50).fill(1),
    ]
    const result = scoreAttempt(attemptFrom(qs, answers), bank)
    const marketScore = result.parts.find((p) => p.part === 'market')!
    const regScore = result.parts.find((p) => p.part === 'regulations')!
    expect(marketScore.pct).toBe(100)
    expect(marketScore.passed).toBe(true)
    expect(regScore.pct).toBe(50)
    expect(regScore.passed).toBe(false)
    // Overall is 75%, comfortably above 70 — and it is still a fail.
    expect(result.passed).toBe(false)
  })

  it('passes only when both parts clear the threshold', () => {
    const qs = [...market.slice(0, 10), ...regs.slice(0, 10)]
    const answers = [
      ...Array(8).fill(0), ...Array(2).fill(1),
      ...Array(8).fill(0), ...Array(2).fill(1),
    ]
    const result = scoreAttempt(attemptFrom(qs, answers), bank)
    expect(result.parts.every((p) => p.pct === 80)).toBe(true)
    expect(result.passed).toBe(true)
  })

  it('counts an unanswered question as wrong', () => {
    const qs = market.slice(0, 10)
    const answers = [...Array(9).fill(0), null]
    const result = scoreAttempt(attemptFrom(qs, answers), bank)
    expect(result.parts.find((p) => p.part === 'market')!.correct).toBe(9)
  })

  it('treats exactly 70% as a pass', () => {
    const qs = market.slice(0, 10)
    const answers = [...Array(7).fill(0), ...Array(3).fill(1)]
    const result = scoreAttempt(attemptFrom(qs, answers), bank)
    expect(result.parts.find((p) => p.part === 'market')!.passed).toBe(true)
  })
})

describe('composeMockExam', () => {
  it('produces a full-length exam with the blueprint part split', () => {
    const bank = makeBank(30)
    const exam = composeMockExam(bank, BLUEPRINT.partCounts, seeded(7))
    expect(exam).toHaveLength(BLUEPRINT.totalQuestions)
    expect(exam.filter((q) => q.part === 'market')).toHaveLength(BLUEPRINT.partCounts.market)
    expect(exam.filter((q) => q.part === 'regulations')).toHaveLength(BLUEPRINT.partCounts.regulations)
  })

  it('never repeats a question within one exam', () => {
    const bank = makeBank(30)
    const exam = composeMockExam(bank, BLUEPRINT.partCounts, seeded(11))
    expect(new Set(exam.map((q) => q.id)).size).toBe(exam.length)
  })

  it('stays full length when a topic is short of questions', () => {
    const thin = makeBank(30).filter((q) => q.topic !== 'mk.margin' || q.id.endsWith('#0'))
    const exam = composeMockExam(thin, BLUEPRINT.partCounts, seeded(13))
    expect(exam).toHaveLength(BLUEPRINT.totalQuestions)
  })
})

describe('selectNextQuestion', () => {
  const bank = makeBank(12)

  it('returns null for an empty pool', () => {
    expect(selectNextQuestion(emptyState('2026-10-07'), [])).toBeNull()
  })

  it('never serves three consecutive questions from one topic', () => {
    const state = emptyState('2026-10-07')
    const history = ['mk.margin', 'mk.margin']
    for (let seed = 0; seed < 50; seed++) {
      const q = selectNextQuestion(state, bank, { history, rng: seeded(seed) })
      expect(q?.topic).not.toBe('mk.margin')
    }
  })

  it('concentrates on the topic being answered wrong', () => {
    let state = emptyState('2026-10-07')
    const now = Date.now()
    // Answer every topic correctly except one, which is answered wrong.
    for (const q of bank) {
      const wrong = q.topic === 'reg.promo'
      state = recordAnswer(state, q.id, !wrong, now)
    }
    let hits = 0
    const trials = 400
    for (let seed = 0; seed < trials; seed++) {
      const q = selectNextQuestion(state, bank, { part: 'regulations', rng: seeded(seed), now })
      if (q?.topic === 'reg.promo') hits++
    }
    // reg.promo is 12% of the part by weight; being the only weak topic should
    // push it far above its baseline share.
    expect(hits / trials).toBeGreaterThan(0.3)
  })

  it('prefers questions it has never served', () => {
    let state = emptyState('2026-10-07')
    const topicQs = bank.filter((q) => q.topic === 'mk.spreads')
    for (const q of topicQs.slice(0, 11)) state = recordAnswer(state, q.id, true, Date.now())
    const untouched = topicQs[11]!
    const picked = selectNextQuestion(state, topicQs, { rng: seeded(3) })
    expect(picked?.id).toBe(untouched.id)
  })
})

describe('projectedPartScore', () => {
  it('starts at zero and rises with demonstrated mastery', () => {
    const bank = makeBank(12)
    const fresh = emptyState('2026-10-07')
    expect(projectedPartScore(topicMastery(fresh, bank), 'regulations')).toBe(0)

    let studied = fresh
    const now = Date.now()
    for (const q of bank) for (let i = 0; i < 6; i++) studied = recordAnswer(studied, q.id, true, now)
    const after = projectedPartScore(topicMastery(studied, bank), 'regulations')
    expect(after).toBeGreaterThan(50)
    expect(after).toBeLessThanOrEqual(100)
  })
})

describe('sync codes', () => {
  it('generates codes in the documented shape', () => {
    for (let i = 0; i < 20; i++) {
      expect(generateSyncCode()).toMatch(/^[0-9A-HJKMNP-TV-Z]{5}-[0-9A-HJKMNP-TV-Z]{5}-[0-9A-HJKMNP-TV-Z]{5}$/)
    }
  })

  it('round-trips its own output', () => {
    const code = generateSyncCode()
    expect(normaliseSyncCode(code)).toBe(code)
    expect(isValidSyncCode(code)).toBe(true)
  })

  it('accepts sloppy transcription', () => {
    const code = generateSyncCode()
    expect(normaliseSyncCode(code.toLowerCase().replace(/-/g, ' '))).toBe(code)
  })

  it('maps ambiguous letters onto their digits', () => {
    expect(normaliseSyncCode('OOOOO-IIIII-00000')).toBe('00000-11111-00000')
  })

  it('rejects wrong-length input', () => {
    expect(normaliseSyncCode('ABC')).toBeNull()
    expect(isValidSyncCode('')).toBe(false)
  })
})

describe('shuffle', () => {
  it('preserves the multiset and leaves the input untouched', () => {
    const input = [1, 2, 3, 4, 5]
    const out = shuffle(input, seeded(5))
    expect(out.sort()).toEqual(input)
    expect(input).toEqual([1, 2, 3, 4, 5])
  })
})
