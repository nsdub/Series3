import type { AppState, Part, Question, TopicId } from './types.js'
import { BLUEPRINT, TOPICS, TOPICS_BY_PART } from './blueprint.js'
import { ENOUGH_TO_JUDGE } from './mastery.js'

/**
 * The estimated exam score: what a reader would most likely score on each part
 * if they sat the exam today, how sure that is, and the chance of passing.
 *
 * This replaces a projection that averaged each topic's Wilson lower bound.
 * A lower bound is the right thing for ranking topics to drill, but an average
 * of lower bounds is far below the lower bound of the average, so the number
 * read low by a wide margin: a reader answering 80% correctly on every topic,
 * forty answers a topic, was shown 65% in red, under the 70% line, and could
 * not see a pass until they had answered 880 Regulations questions. The
 * estimate below is the expected score, with the uncertainty reported beside
 * it rather than subtracted from it.
 *
 * Evidence, per question, is the latest answer given to it, from the drill,
 * a section quiz, a mock or a practice test, whichever came last. One question
 * counts once however often it is repeated, so drilling the same card does not
 * manufacture confidence, and a question once missed and now known counts as
 * known.
 *
 * Each topic's accuracy is shrunk towards the reader's accuracy across the
 * whole part (a beta prior worth PRIOR_STRENGTH answers), so a topic with two
 * answers borrows from the rest instead of swinging to 0% or 100%. A topic
 * with no answers takes the part's accuracy and the full width of its
 * uncertainty. Topics are combined with the blueprint weights, and the spread
 * adds the luck of the draw: the real paper asks only 85 and 35 questions.
 */

/** How many answers' worth of weight the part-wide prior carries in a topic. */
export const PRIOR_STRENGTH = 4

/** The likely range is the central 80% interval. */
const RANGE_Z = 1.2816

export interface PartEstimate {
  part: Part
  /** Most likely score on this part, 0..100. */
  pct: number
  /** Central 80% range, 0..100. */
  low: number
  high: number
  /** Probability of scoring at least the pass mark on this part, 0..1. */
  passChance: number
  /** Distinct questions in this part with an answer on record. */
  answered: number
  /**
   * Whether enough of the part has been tried for the estimate to describe the
   * reader rather than the prior: half of its topics with ENOUGH_TO_JUDGE
   * answers or more.
   */
  ready: boolean
}

export interface ExamEstimate {
  parts: Record<Part, PartEstimate>
  /** Probability of passing both parts, which is what passing means. */
  passChance: number
  /** Both parts ready. */
  ready: boolean
}

interface Tally { correct: number; seen: number }

/**
 * The latest verdict on every question that has one, keyed by question id.
 * `bank` must hold every question an attempt can contain, practice tests
 * included, or those answers are dropped.
 */
function latestVerdicts(state: AppState, bank: Question[]): Map<string, { at: number; correct: boolean }> {
  const byId = new Map(bank.map((q) => [q.id, q]))
  const latest = new Map<string, { at: number; correct: boolean }>()
  const offer = (qid: string, at: number, correct: boolean) => {
    const prev = latest.get(qid)
    if (!prev || at >= prev.at) latest.set(qid, { at, correct })
  }

  for (const rec of Object.values(state.questions)) {
    const last = rec.recent[rec.recent.length - 1]
    if (last === undefined || !byId.has(rec.qid)) continue
    offer(rec.qid, rec.lastAt, last)
  }

  for (const attempt of Object.values(state.attempts)) {
    if (attempt.finishedAt === null) continue
    attempt.qids.forEach((qid, i) => {
      const q = byId.get(qid)
      const chosen = attempt.answers[i]
      // A blank says nothing about what the reader knows.
      if (!q || chosen === null || chosen === undefined) return
      offer(qid, attempt.finishedAt as number, chosen === q.answer)
    })
  }
  return latest
}

/** Standard normal CDF (Abramowitz and Stegun 7.1.26; error under 1.5e-7). */
export function normalCdf(z: number): number {
  const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2)
  const poly = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))))
  const erf = 1 - poly * Math.exp(-(z * z) / 2)
  return z >= 0 ? (1 + erf) / 2 : (1 - erf) / 2
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x))

export function estimateExam(state: AppState, bank: Question[]): ExamEstimate {
  const topicOf = new Map(bank.map((q) => [q.id, q.topic]))
  const tallies = new Map<TopicId, Tally>(TOPICS.map((t) => [t.id, { correct: 0, seen: 0 }]))
  for (const [qid, verdict] of latestVerdicts(state, bank)) {
    const tally = tallies.get(topicOf.get(qid) as TopicId)
    if (!tally) continue
    tally.seen += 1
    if (verdict.correct) tally.correct += 1
  }

  const estimatePart = (part: Part): PartEstimate => {
    const topics = TOPICS_BY_PART[part]
    let correct = 0
    let seen = 0
    for (const t of topics) {
      const tally = tallies.get(t.id) as Tally
      correct += tally.correct
      seen += tally.seen
    }
    // The part-wide accuracy, itself pulled gently towards a coin flip so a
    // part with three answers does not set a 100% prior for every topic.
    const prior = (correct + 1) / (seen + 2)

    let mean = 0
    let variance = 0
    let judged = 0
    for (const t of topics) {
      const tally = tallies.get(t.id) as Tally
      if (tally.seen >= ENOUGH_TO_JUDGE) judged += 1
      const n = tally.seen + PRIOR_STRENGTH
      const mu = (tally.correct + PRIOR_STRENGTH * prior) / n
      mean += t.weight * mu
      variance += t.weight * t.weight * (mu * (1 - mu)) / (n + 1)
    }

    // The paper is a sample too: even a reader who knows exactly 75% of the
    // material scores above or below that on 35 questions.
    const questions = BLUEPRINT.partCounts[part]
    variance += (mean * (1 - mean)) / questions
    const sd = Math.sqrt(variance)

    const need = Math.ceil((BLUEPRINT.passPct / 100) * questions)
    const passChance = sd > 0
      ? 1 - normalCdf((need - 0.5 - questions * mean) / (questions * sd))
      : mean * questions >= need ? 1 : 0

    return {
      part,
      pct: mean * 100,
      low: clamp01(mean - RANGE_Z * sd) * 100,
      high: clamp01(mean + RANGE_Z * sd) * 100,
      passChance: clamp01(passChance),
      answered: seen,
      ready: judged * 2 >= topics.length,
    }
  }

  const parts = { market: estimatePart('market'), regulations: estimatePart('regulations') }
  return {
    parts,
    passChance: parts.market.passChance * parts.regulations.passChance,
    ready: parts.market.ready && parts.regulations.ready,
  }
}
