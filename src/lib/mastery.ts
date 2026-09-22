import type { AppState, Part, Question, QuestionRecord, TopicId } from './types.js'
import { TOPICS, TOPICS_BY_PART } from './blueprint.js'

/** Confidence level for the Wilson interval. 1.96 ≈ 95%. */
const Z = 1.96

/**
 * Lower bound of the Wilson score interval for a binomial proportion.
 *
 * Used instead of raw accuracy so that a small sample cannot read as mastery:
 * 3 correct out of 3 returns ≈0.44, not 1.0, because three answers is not
 * evidence of competence. The bound rises towards true accuracy as `seen` grows.
 * Returns 0 for an unseen topic, which makes unseen material maximally urgent.
 */
export function wilsonLowerBound(correct: number, seen: number): number {
  if (seen <= 0) return 0
  const p = correct / seen
  const z2 = Z * Z
  const denominator = 1 + z2 / seen
  const centre = p + z2 / (2 * seen)
  const margin = Z * Math.sqrt((p * (1 - p)) / seen + z2 / (4 * seen * seen))
  return Math.max(0, (centre - margin) / denominator)
}

export interface TopicMastery {
  topic: TopicId
  part: Part
  seen: number
  correct: number
  /** Raw observed accuracy, 0..1. NaN-free: 0 when unseen. */
  accuracy: number
  /** Wilson lower bound, 0..1. The number the engine trusts. */
  mastery: number
  /** Epoch ms of the most recent answer in this topic, or null. */
  lastAt: number | null
  /** Distinct questions in this topic the user has never been served. */
  unseen: number
}

/** Aggregate per-question records up to per-topic mastery. */
export function topicMastery(state: AppState, bank: Question[]): Map<TopicId, TopicMastery> {
  const byTopic = new Map<TopicId, TopicMastery>()
  for (const t of TOPICS) {
    byTopic.set(t.id, {
      topic: t.id, part: t.part, seen: 0, correct: 0,
      accuracy: 0, mastery: 0, lastAt: null, unseen: 0,
    })
  }

  for (const q of bank) {
    const agg = byTopic.get(q.topic)
    if (!agg) continue
    const rec = state.questions[q.id]
    if (!rec || rec.seen === 0) {
      agg.unseen += 1
      continue
    }
    agg.seen += rec.seen
    agg.correct += rec.correct
    agg.lastAt = agg.lastAt === null ? rec.lastAt : Math.max(agg.lastAt, rec.lastAt)
  }

  for (const agg of byTopic.values()) {
    agg.accuracy = agg.seen > 0 ? agg.correct / agg.seen : 0
    agg.mastery = wilsonLowerBound(agg.correct, agg.seen)
  }
  return byTopic
}

/**
 * Projected percentage for one part, as a blueprint-weighted average of topic
 * mastery. Topics with no data contribute 0, so the projection starts
 * pessimistic and climbs as evidence arrives — the right direction to be wrong
 * in when the cost of overconfidence is failing the exam.
 */
export function projectedPartScore(mastery: Map<TopicId, TopicMastery>, part: Part): number {
  let total = 0
  for (const t of TOPICS_BY_PART[part]) {
    total += t.weight * (mastery.get(t.id)?.mastery ?? 0)
  }
  return total * 100
}

/** How a topic's standing should read to a person, as opposed to the engine. */
export interface TopicSignal {
  /** What to show: a plain record of what happened, not a statistic. */
  label: string
  /** 'good' | 'bad' | 'quiet' — quiet means there is not yet enough to judge. */
  tone: 'good' | 'bad' | 'quiet'
}

/** Below this many answers, a topic's accuracy is not worth colouring. */
export const ENOUGH_TO_JUDGE = 3

/**
 * Whether a part's projection has enough behind it to be coloured.
 *
 * The projection averages Wilson bounds across every topic in the part, and a
 * topic with no data contributes zero. So after one answer the number is
 * almost entirely absence of evidence — and it was being painted red, which
 * reads as failure rather than as "ask me later". The topic rows below it
 * already withhold colour until three answers exist; this is the same rule
 * one level up. Half the topics having real data is the point at which the
 * average is measuring the reader rather than the empty bank.
 */
export function partWorthColouring(
  mastery: Map<TopicId, TopicMastery>,
  part: Part,
): boolean {
  const topics = TOPICS_BY_PART[part]
  const judged = topics.filter((t) => (mastery.get(t.id)?.seen ?? 0) >= ENOUGH_TO_JUDGE).length
  return judged * 2 >= topics.length
}

/**
 * What to show a person about a topic.
 *
 * The engine ranks topics by the Wilson lower bound, which is correct: five
 * correct answers out of five is not evidence of mastery, and the bound says
 * so by returning about 0.57. Showing that number to someone who has just
 * scored 5/5 is indefensible — they read it as their score, it is not their
 * score, and it was rendered in red.
 *
 * So the display shows the record itself. The colour is withheld until there
 * are enough answers to mean anything, and red is reserved for genuinely poor
 * accuracy rather than for thin evidence.
 */
export function topicSignal(record: { seen: number; correct: number } | undefined): TopicSignal {
  if (!record || record.seen === 0) return { label: '—', tone: 'quiet' }
  const label = `${record.correct}/${record.seen}`
  if (record.seen < ENOUGH_TO_JUDGE) return { label, tone: 'quiet' }
  const accuracy = record.correct / record.seen
  if (accuracy >= 0.8) return { label, tone: 'good' }
  if (accuracy < 0.6) return { label, tone: 'bad' }
  return { label, tone: 'quiet' }
}

export const SIGNAL_COLOUR: Record<TopicSignal['tone'], string> = {
  good: 'var(--good)',
  bad: 'var(--bad)',
  quiet: 'var(--text-2)',
}

/** Per-question accuracy over the recent window, or null if never seen. */
export function recentAccuracy(rec: QuestionRecord | undefined): number | null {
  if (!rec || rec.recent.length === 0) return null
  return rec.recent.filter(Boolean).length / rec.recent.length
}
