import { describe, expect, it } from 'vitest'
import {
  ENOUGH_TO_JUDGE, topicSignal, wilsonLowerBound,
} from '../mastery'
import { estimateExam } from '../estimate'
import { recordPoints, totalScore } from '../game'
import { parseState } from '../state-schema'
import { mergeState, emptyState, recordAnswer, recordCard } from '../merge'
import { scoreAttempt } from '../score'
import { composeMockExam, sectionQuiz, selectNextQuestion, shuffle } from '../select'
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

  it('merges flashcard reviews per card, commutatively', () => {
    const phone = recordCard(recordCard(emptyState('2026-10-07'), 'c1', true, 1000), 'c2', false, 2000)
    const laptop = recordCard(emptyState('2026-10-07'), 'c2', true, 3000)
    const merged = mergeState(phone, laptop)
    expect(merged).toEqual(mergeState(laptop, phone))
    expect(merged.cards.c1!.known).toBe(true)
    expect(merged.cards.c2).toMatchObject({ known: true, lastAt: 3000 })
  })

  it('merges a document stored before flashcards existed', () => {
    const withCards = recordCard(emptyState('2026-10-07'), 'c1', true, 1000)
    const { cards: _dropped, ...legacy } = emptyState('2026-10-07')
    const merged = mergeState(legacy as ReturnType<typeof emptyState>, withCards)
    expect(merged.cards.c1!.known).toBe(true)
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

describe('exam date merging', () => {
  const base = emptyState('2026-10-07')

  it('keeps the more recently edited date, even when it is earlier', () => {
    // The exam is moved forward. Comparing the dates themselves would treat the
    // stale later date as the winner and silently undo the correction.
    const server: AppState = { ...base, examDate: '2026-10-07', examDateAt: 1000 }
    const corrected: AppState = { ...base, examDate: '2026-10-01', examDateAt: 5000 }
    expect(mergeState(server, corrected).examDate).toBe('2026-10-01')
    expect(mergeState(corrected, server).examDate).toBe('2026-10-01')
  })

  it('keeps a later date when that is the more recent edit', () => {
    const older: AppState = { ...base, examDate: '2026-10-01', examDateAt: 1000 }
    const newer: AppState = { ...base, examDate: '2026-11-15', examDateAt: 5000 }
    expect(mergeState(older, newer).examDate).toBe('2026-11-15')
    expect(mergeState(newer, older).examDate).toBe('2026-11-15')
  })

  it('stays commutative when neither side has a timestamp', () => {
    const a: AppState = { ...base, examDate: '2026-10-07', examDateAt: 0 }
    const b: AppState = { ...base, examDate: '2026-10-01', examDateAt: 0 }
    expect(mergeState(a, b)).toEqual(mergeState(b, a))
  })

  it('keeps a set date over a device that has never had one', () => {
    const dated: AppState = { ...base, examDate: '2026-10-07', examDateAt: 0 }
    const fresh: AppState = { ...base, examDate: '', examDateAt: 0 }
    expect(mergeState(dated, fresh).examDate).toBe('2026-10-07')
    expect(mergeState(fresh, dated).examDate).toBe('2026-10-07')
  })

  it('does not disturb the rest of the merge', () => {
    const a = { ...recordAnswer(base, 'q1', true, 1000), examDateAt: 1 }
    const b = { ...recordAnswer(base, 'q2', true, 1100), examDateAt: 2 }
    expect(mergeState(a, b)).toEqual(mergeState(b, a))
  })
})

describe('reading progress merging', () => {
  const base = emptyState('2026-10-07')

  it('unions sections read on either device', () => {
    const phone: AppState = { ...base, readSections: { registration: 1000 } }
    const laptop: AppState = { ...base, readSections: { segregation: 2000 } }
    const merged = mergeState(phone, laptop)
    expect(Object.keys(merged.readSections).sort()).toEqual(['registration', 'segregation'])
    expect(mergeState(laptop, phone)).toEqual(merged)
  })

  it('keeps the later timestamp for a section read on both', () => {
    const a: AppState = { ...base, readSections: { registration: 1000 } }
    const b: AppState = { ...base, readSections: { registration: 9000 } }
    expect(mergeState(a, b).readSections.registration).toBe(9000)
    expect(mergeState(b, a).readSections.registration).toBe(9000)
  })

  it('tolerates a document saved before reading was tracked', () => {
    const old = { ...base } as AppState
    delete (old as Partial<AppState>).readSections
    expect(mergeState(old, { ...base, readSections: { x: 1 } }).readSections).toEqual({ x: 1 })
  })
})

describe('sectionQuiz', () => {
  const bank = makeBank(12)

  it('draws only from the section\'s own topics', () => {
    const quiz = sectionQuiz(['mk.margin'], bank, emptyState('2026-10-07'), 5, seeded(1))
    expect(quiz).toHaveLength(5)
    expect(quiz.every((q) => q.topic === 'mk.margin')).toBe(true)
  })

  it('returns distinct questions', () => {
    const quiz = sectionQuiz(['mk.margin'], bank, emptyState('2026-10-07'), 5, seeded(2))
    expect(new Set(quiz.map((q) => q.id)).size).toBe(quiz.length)
  })

  it('covers a section spanning several topics', () => {
    const quiz = sectionQuiz(['mk.margin', 'mk.spreads'], bank, emptyState('2026-10-07'), 6, seeded(3))
    expect(quiz).toHaveLength(6)
    expect(quiz.every((q) => ['mk.margin', 'mk.spreads'].includes(q.topic))).toBe(true)
  })

  it('favours questions that have been going wrong', () => {
    const topicQs = bank.filter((q) => q.topic === 'mk.margin')
    let state = emptyState('2026-10-07')
    // Everything answered correctly except two.
    for (const q of topicQs) state = recordAnswer(state, q.id, true, 1000)
    const weak = [topicQs[3]!.id, topicQs[7]!.id]
    for (const id of weak) state = recordAnswer(state, id, false, 2000)

    let hits = 0
    for (let seed = 0; seed < 40; seed++) {
      const quiz = sectionQuiz(['mk.margin'], bank, state, 3, seeded(seed))
      hits += quiz.filter((q) => weak.includes(q.id)).length
    }
    // Two weak questions out of twelve would appear about 20 times in 120 draws
    // by chance; prioritisation should beat that comfortably.
    expect(hits).toBeGreaterThan(30)
  })

  it('returns fewer than asked when the section is small, rather than repeating', () => {
    const thin = bank.filter((q) => q.topic === 'mk.margin').slice(0, 3)
    const quiz = sectionQuiz(['mk.margin'], thin, emptyState('2026-10-07'), 5, seeded(4))
    expect(quiz).toHaveLength(3)
    expect(new Set(quiz.map((q) => q.id)).size).toBe(3)
  })

  it('returns nothing for a section with no questions', () => {
    expect(sectionQuiz(['does.not.exist'], bank, emptyState('2026-10-07'))).toEqual([])
  })
})

describe('topicSignal', () => {
  it('reports the record rather than the statistic', () => {
    // The bug this replaced: five correct out of five produced a Wilson lower
    // bound of about 0.57, which was shown as "57%" in red to someone who had
    // just answered every question correctly.
    expect(topicSignal({ seen: 5, correct: 5 })).toEqual({ label: '5/5', tone: 'good' })
  })

  it('withholds a verdict until there is enough to judge', () => {
    expect(topicSignal({ seen: 1, correct: 1 }).tone).toBe('quiet')
    expect(topicSignal({ seen: 2, correct: 0 }).tone).toBe('quiet')
  })

  it('reserves the warning colour for genuinely poor accuracy', () => {
    expect(topicSignal({ seen: 10, correct: 3 }).tone).toBe('bad')
    expect(topicSignal({ seen: 10, correct: 7 }).tone).toBe('quiet')
    expect(topicSignal({ seen: 10, correct: 9 }).tone).toBe('good')
  })

  it('shows nothing for an untouched topic', () => {
    expect(topicSignal(undefined)).toEqual({ label: '—', tone: 'quiet' })
    expect(topicSignal({ seen: 0, correct: 0 })).toEqual({ label: '—', tone: 'quiet' })
  })

  it('never colours a perfect record as a failure', () => {
    for (let n = 1; n <= 30; n++) {
      expect(topicSignal({ seen: n, correct: n }).tone).not.toBe('bad')
    }
  })
})


describe('estimateExam', () => {
  const BANK = makeBank()
  const REG_TOPICS = TOPICS.filter((t) => t.part === 'regulations')

  /** Answer `perTopic` distinct questions in each of the first `topicCount` topics. */
  function stateWithAnswersIn(topicCount: number, perTopic: number, accuracy = 1): AppState {
    let state = emptyState('2026-10-07')
    for (const topic of REG_TOPICS.slice(0, topicCount)) {
      BANK.filter((b) => b.topic === topic.id).slice(0, perTopic).forEach((q, i) => {
        state = recordAnswer(state, q.id, i < Math.round(accuracy * perTopic), 1)
      })
    }
    return state
  }

  it('reports nothing answered on an untouched part', () => {
    const e = estimateExam(emptyState('2026-10-07'), BANK)
    expect(e.parts.regulations.answered).toBe(0)
    expect(e.ready).toBe(false)
  })

  // Regression: the previous projection averaged Wilson lower bounds, so a
  // reader answering 80% correctly on every topic was shown 65% and failing
  // after forty answers a topic. The estimate must track true accuracy.
  it('estimates close to the accuracy actually shown, without a low bias', () => {
    const bank = makeBank(40)
    let state = emptyState('2026-10-07')
    for (const q of bank) {
      const i = Number(q.id.split('#')[1])
      state = recordAnswer(state, q.id, i % 5 !== 0, 1) // 80% correct everywhere
    }
    const e = estimateExam(state, bank)
    expect(e.parts.regulations.pct).toBeGreaterThan(78)
    expect(e.parts.regulations.pct).toBeLessThan(82)
    expect(e.parts.regulations.low).toBeLessThan(e.parts.regulations.pct)
    expect(e.parts.regulations.high).toBeGreaterThan(e.parts.regulations.pct)
    expect(e.parts.regulations.passChance).toBeGreaterThan(0.8)
    expect(e.passChance).toBeLessThanOrEqual(e.parts.regulations.passChance)
  })

  it('counts a question once, by its latest answer, however often it is drilled', () => {
    let state = emptyState('2026-10-07')
    const q = BANK.find((b) => b.part === 'regulations') as Question
    for (let i = 0; i < 20; i++) state = recordAnswer(state, q.id, false, i)
    state = recordAnswer(state, q.id, true, 21)
    const e = estimateExam(state, BANK)
    expect(e.parts.regulations.answered).toBe(1)
  })

  it('takes finished mock answers as evidence and ignores blanks and unfinished sittings', () => {
    const qs = BANK.filter((b) => b.part === 'regulations').slice(0, 3)
    const finished: ExamAttempt = {
      id: 'a', mode: 'mock', startedAt: 0, finishedAt: 10, secondsLeft: 0,
      qids: qs.map((q) => q.id), answers: [0, 1, null],
    }
    const open: ExamAttempt = { ...finished, id: 'b', finishedAt: null, answers: [0, 0, 0] }
    const state = { ...emptyState('2026-10-07'), attempts: { a: finished, b: open } }
    expect(estimateExam(state, BANK).parts.regulations.answered).toBe(2)
  })

  it('stays not ready while fewer than half the topics have been judged', () => {
    const half = Math.floor(REG_TOPICS.length / 2)
    expect(estimateExam(stateWithAnswersIn(half - 1, ENOUGH_TO_JUDGE), BANK).parts.regulations.ready).toBe(false)
  })

  it('is ready once half the topics have enough behind them', () => {
    const needed = Math.ceil(REG_TOPICS.length / 2)
    expect(estimateExam(stateWithAnswersIn(needed, ENOUGH_TO_JUDGE), BANK).parts.regulations.ready).toBe(true)
  })

  it('does not let a strong reader fail on thin topics, nor a weak one pass', () => {
    const strong = estimateExam(stateWithAnswersIn(REG_TOPICS.length, 10, 0.9), BANK).parts.regulations
    const weak = estimateExam(stateWithAnswersIn(REG_TOPICS.length, 10, 0.5), BANK).parts.regulations
    expect(strong.pct).toBeGreaterThan(80)
    expect(strong.passChance).toBeGreaterThan(0.9)
    expect(weak.pct).toBeLessThan(60)
    expect(weak.passChance).toBeLessThan(0.1)
  })
})

describe('score', () => {
  const bank = makeBank(2)
  const q = bank[0] as Question // difficulty 2: 50 base points

  // Regression: the "+N" after an answer included the streak multiplier, but
  // the total counted base points only, so on a streak the total rose by less
  // than the reader was shown.
  it('adds exactly the points shown after each answer, multipliers included', () => {
    let state = emptyState('2026-10-07')
    state = recordAnswer(state, q.id, true, 1, 63)
    expect(totalScore(state, bank)).toBe(63)
    state = recordAnswer(state, q.id, true, 2, 63 + 100)
    expect(totalScore(state, bank)).toBe(163)
  })

  it('keeps the total when an answer earns nothing', () => {
    let state = recordAnswer(emptyState('2026-10-07'), q.id, true, 1, 50)
    state = recordAnswer(state, q.id, false, 2, 50)
    expect(totalScore(state, bank)).toBe(50)
  })

  it('counts base points for records written before points were stored', () => {
    let state = recordAnswer(emptyState('2026-10-07'), q.id, true, 1)
    state = recordAnswer(state, q.id, true, 2)
    expect(state.questions[q.id]?.points).toBeUndefined()
    expect(totalScore(state, bank)).toBe(100)
    expect(recordPoints(state.questions[q.id]!, q)).toBe(100)
  })

  it('accepts stored points in a synced document and refuses nonsense', () => {
    const state = recordAnswer(emptyState('2026-10-07'), q.id, true, 1, 63)
    expect(parseState(state)).not.toBeNull()
    const bad = { ...state, questions: { [q.id]: { ...state.questions[q.id]!, points: -5 } } }
    expect(parseState(bad)).toBeNull()
  })
})
