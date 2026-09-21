import type { AppState, Part, Question, QuestionRecord, TopicId } from './types'
import { TOPICS, TOPICS_BY_PART } from './blueprint'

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

/** Per-question accuracy over the recent window, or null if never seen. */
export function recentAccuracy(rec: QuestionRecord | undefined): number | null {
  if (!rec || rec.recent.length === 0) return null
  return rec.recent.filter(Boolean).length / rec.recent.length
}
