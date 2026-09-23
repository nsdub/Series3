import type { Part, Topic, TopicId } from './types.js'

/**
 * Exam shape, verified 2026-09-22 against finra.org and nfa.futures.org.
 *
 * 120 scored questions (plus 5 unscored experimental, which candidates cannot
 * identify and which are ignored here), 150 minutes, 70% required on EACH part.
 *
 * NFA publishes a 13-section topic outline but no per-section question weights,
 * and FINRA does not publish the split between the two parts. The 85/35 split
 * below is the widely cited figure, not an official one. If it turns out to be
 * wrong, this object is the only thing that needs changing.
 */
export const BLUEPRINT = {
  totalQuestions: 120,
  durationSeconds: 150 * 60,
  passPct: 70,
  partCounts: { market: 85, regulations: 35 } satisfies Record<Part, number>,
} as const

export const PART_LABEL: Record<Part, string> = {
  market: 'Market Knowledge',
  regulations: 'Regulations',
}

/**
 * Topic taxonomy, mapped to the NFA study outline. `weight` is that topic's
 * estimated share of its own part (weights sum to 1 within each part), and it
 * drives both mock-exam composition and adaptive selection priority.
 *
 * The order is the reading order. It follows the outline, which builds each
 * idea on the one before it (contract, then margin, then hedging, then basis
 * arithmetic), with one change: options terminology sits directly before the
 * options strategies that use it, rather than among the futures vocabulary.
 * The study guide is listed in this order, not alphabetically.
 */
export const TOPICS: Topic[] = [
  // ---- Part 1: Market Knowledge -------------------------------------------
  { id: 'mk.theory', part: 'market', weight: 0.08, study: 'futures-markets', label: 'Market structure & general theory' },
  { id: 'mk.contract', part: 'market', weight: 0.08, study: 'the-futures-contract', label: 'The futures contract & specifications' },
  { id: 'mk.terms', part: 'market', weight: 0.07, study: 'futures-terminology', label: 'Futures terminology' },
  { id: 'mk.margin', part: 'market', weight: 0.13, study: 'margin-and-settlement', label: 'Margin, settlement, delivery, exercise' },
  { id: 'mk.orders', part: 'market', weight: 0.10, study: 'orders-and-accounts', label: 'Order types & price analysis' },
  { id: 'mk.hedge-theory', part: 'market', weight: 0.06, study: 'hedging-theory', label: 'Hedging theory' },
  { id: 'mk.basis', part: 'market', weight: 0.12, study: 'basis-and-hedging', label: 'Basis & hedging calculations' },
  { id: 'mk.spec-theory', part: 'market', weight: 0.05, study: 'speculative-theory', label: 'Speculative theory' },
  { id: 'mk.speculating', part: 'market', weight: 0.07, study: 'speculating', label: 'Speculating in futures' },
  { id: 'mk.spreads', part: 'market', weight: 0.09, study: 'spreads', label: 'Spreading' },
  { id: 'mk.opt-terms', part: 'market', weight: 0.06, study: 'options-terminology', label: 'Options terminology' },
  { id: 'mk.options', part: 'market', weight: 0.09, study: 'options-strategies', label: 'Options: hedging, speculating, spreading' },

  // ---- Part 2: Regulations -------------------------------------------------
  { id: 'reg.registration', part: 'regulations', weight: 0.14, study: 'registration', label: 'Registration categories & NFA membership' },
  { id: 'reg.disclosure', part: 'regulations', weight: 0.12, study: 'disclosure', label: 'Risk disclosure & disclosure documents' },
  { id: 'reg.promo', part: 'regulations', weight: 0.12, study: 'promotional-material', label: 'Promotional material' },
  { id: 'reg.accounts', part: 'regulations', weight: 0.11, study: 'customer-accounts', label: 'Customer accounts & suitability' },
  { id: 'reg.conduct', part: 'regulations', weight: 0.12, study: 'conduct-and-supervision', label: 'Conduct, fraud & supervision' },
  { id: 'reg.records', part: 'regulations', weight: 0.08, study: 'recordkeeping', label: 'Recordkeeping & reporting' },
  { id: 'reg.segregation', part: 'regulations', weight: 0.07, study: 'segregation', label: 'Segregation of customer funds' },
  { id: 'reg.arbitration', part: 'regulations', weight: 0.08, study: 'arbitration', label: 'Arbitration & complaints' },
  { id: 'reg.aml', part: 'regulations', weight: 0.05, study: 'aml-and-ethics', label: 'AML & ethics training' },
  { id: 'reg.cpo-cta', part: 'regulations', weight: 0.07, study: 'cpo-cta', label: 'CPO & CTA obligations' },
  { id: 'reg.position-limits', part: 'regulations', weight: 0.04, study: 'position-limits', label: 'Position limits & large-trader reporting' },
]

export const TOPIC_BY_ID: Map<TopicId, Topic> = new Map(TOPICS.map((t) => [t.id, t]))

export const TOPICS_BY_PART: Record<Part, Topic[]> = {
  market: TOPICS.filter((t) => t.part === 'market'),
  regulations: TOPICS.filter((t) => t.part === 'regulations'),
}

/**
 * Sections that belong to no topic: how to study and how to sit the exam.
 * They come first in the guide and carry no section quiz.
 */
export const GENERAL_STUDY_SLUGS: string[] = ['exam-strategy']

/**
 * The study sections, by slug, in reading order, derived from the topic taxonomy.
 *
 * Deliberately not read from the markdown: importing the sections to count
 * them would pull all 23 of them into whatever bundle did the counting, which
 * is exactly how the Learn chunk's content leaked into the main bundle and
 * added 125 KB to the path to the first question.
 */
export const STUDY_SLUGS: string[] = [
  ...GENERAL_STUDY_SLUGS,
  ...new Set(TOPICS.map((t) => t.study)),
]

export function topicLabel(id: TopicId): string {
  return TOPIC_BY_ID.get(id)?.label ?? id
}
