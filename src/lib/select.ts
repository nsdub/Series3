import type { AppState, Part, Question, TopicId } from './types.js'
import { TOPICS } from './blueprint.js'
import { recentAccuracy, topicMastery } from './mastery.js'

const DAY_MS = 86_400_000
/** How many consecutive questions may share a topic before it is blocked. */
const MAX_RUN = 2

export interface SelectOptions {
  /** Restrict to one part, or both when omitted. */
  part?: Part
  /** Restrict to specific topics. */
  topics?: TopicId[]
  /** Restrict to an explicit set of question ids, e.g. drilling your misses. */
  only?: Set<string>
  /** Topic IDs of the questions just served, newest last. */
  history?: TopicId[]
  /** Injectable for deterministic tests. */
  rng?: () => number
  now?: number
}

/**
 * Priority of a topic: how much attention it deserves right now.
 *
 *   weight  — how much the exam cares. A weak topic worth 4% of the exam is
 *             less urgent than an equally weak topic worth 13%.
 *   1-mastery — how weak it is, using the Wilson bound so thin evidence reads
 *             as weakness rather than strength.
 *   staleness — up to +50% for material untouched for a week, so a topic that
 *             was mastered on day 1 resurfaces before the exam instead of
 *             being permanently retired.
 */
export function topicPriority(
  mastery: { mastery: number; lastAt: number | null },
  weight: number,
  now: number,
): number {
  const gap = 1 - mastery.mastery
  const days = mastery.lastAt === null ? 7 : Math.min(7, (now - mastery.lastAt) / DAY_MS)
  const staleness = 1 + (days / 7) * 0.5
  return weight * gap * staleness
}

/** Weighted sample without replacement bias. Returns null for an empty pool. */
function sampleWeighted<T>(items: { item: T; weight: number }[], rng: () => number): T | null {
  const total = items.reduce((sum, i) => sum + i.weight, 0)
  if (items.length === 0) return null
  if (total <= 0) return items[Math.floor(rng() * items.length)]?.item ?? null
  let r = rng() * total
  for (const i of items) {
    r -= i.weight
    if (r <= 0) return i.item
  }
  return items[items.length - 1]?.item ?? null
}

/**
 * Choose the next question to serve.
 *
 * Two stages: pick a topic by priority, then pick the question within it that
 * teaches the most. Within a topic, never-seen questions come first, then the
 * ones most recently got wrong, then the least recently seen. A topic that has
 * supplied the last MAX_RUN questions is excluded so that a weak area does not
 * turn into a block of near-identical questions, which degrades into pattern
 * matching rather than recall.
 */
export function selectNextQuestion(
  state: AppState,
  bank: Question[],
  opts: SelectOptions = {},
): Question | null {
  const rng = opts.rng ?? Math.random
  const now = opts.now ?? Date.now()
  const history = opts.history ?? []

  let pool = bank
  if (opts.part) pool = pool.filter((q) => q.part === opts.part)
  if (opts.topics?.length) {
    const allowed = new Set(opts.topics)
    pool = pool.filter((q) => allowed.has(q.topic))
  }
  if (opts.only) pool = pool.filter((q) => opts.only!.has(q.id))
  if (pool.length === 0) return null

  const mastery = topicMastery(state, pool)
  const present = new Set(pool.map((q) => q.topic))

  // A topic is blocked if it supplied the whole tail of recent history.
  const tail = history.slice(-MAX_RUN)
  const blocked =
    tail.length === MAX_RUN && tail.every((t) => t === tail[0]) ? tail[0] : null

  let candidates = TOPICS.filter((t) => present.has(t.id) && t.id !== blocked)
  if (candidates.length === 0) candidates = TOPICS.filter((t) => present.has(t.id))

  const weighted = candidates.map((t) => ({
    item: t.id,
    weight: topicPriority(
      mastery.get(t.id) ?? { mastery: 0, lastAt: null },
      t.weight,
      now,
    ),
  }))

  const topic = sampleWeighted(weighted, rng)
  if (topic === null) return null

  const inTopic = pool.filter((q) => q.topic === topic)
  return pickWithinTopic(inTopic, state, rng)
}

function pickWithinTopic(
  questions: Question[],
  state: AppState,
  rng: () => number,
): Question | null {
  if (questions.length === 0) return null

  const unseen = questions.filter((q) => !state.questions[q.id])
  if (unseen.length > 0) return unseen[Math.floor(rng() * unseen.length)] ?? null

  // All seen: prefer weak recent performance, break ties by staleness.
  const scored = questions.map((q) => {
    const rec = state.questions[q.id]!
    const acc = recentAccuracy(rec) ?? 0
    return { q, weakness: 1 - acc, lastAt: rec.lastAt }
  })
  const maxWeakness = Math.max(...scored.map((s) => s.weakness))
  if (maxWeakness > 0) {
    const weighted = scored.map((s) => ({ item: s.q, weight: s.weakness }))
    return sampleWeighted(weighted, rng)
  }
  // Everything in this topic is answered correctly: serve the stalest.
  scored.sort((a, b) => a.lastAt - b.lastAt)
  return scored[0]?.q ?? null
}

/**
 * Compose a full-length mock exam: 120 questions allocated across parts and
 * topics in blueprint proportion, sampled without replacement.
 *
 * Allocation uses largest-remainder so the parts total exactly the blueprint
 * counts rather than drifting by a question or two from repeated rounding.
 */
export function composeMockExam(
  bank: Question[],
  counts: Record<Part, number>,
  rng: () => number = Math.random,
): Question[] {
  const picked: Question[] = []

  for (const part of ['market', 'regulations'] as Part[]) {
    const target = counts[part]
    const topics = TOPICS.filter((t) => t.part === part)
    const exact = topics.map((t) => ({ topic: t.id, raw: t.weight * target }))
    const alloc = new Map<TopicId, number>(exact.map((e) => [e.topic, Math.floor(e.raw)]))
    let remaining = target - [...alloc.values()].reduce((a, b) => a + b, 0)
    const byRemainder = [...exact].sort(
      (a, b) => (b.raw - Math.floor(b.raw)) - (a.raw - Math.floor(a.raw)),
    )
    for (const e of byRemainder) {
      if (remaining <= 0) break
      alloc.set(e.topic, (alloc.get(e.topic) ?? 0) + 1)
      remaining -= 1
    }

    const shortfall: number[] = []
    for (const [topic, n] of alloc) {
      const available = shuffle(bank.filter((q) => q.topic === topic), rng)
      picked.push(...available.slice(0, n))
      if (available.length < n) shortfall.push(n - available.length)
    }

    // If a topic is short on questions, backfill from the rest of the part so
    // the exam is still full length rather than quietly serving fewer.
    const deficit = shortfall.reduce((a, b) => a + b, 0)
    if (deficit > 0) {
      const used = new Set(picked.map((q) => q.id))
      const spare = shuffle(
        bank.filter((q) => q.part === part && !used.has(q.id)),
        rng,
      )
      picked.push(...spare.slice(0, deficit))
    }
  }

  return shuffle(picked, rng)
}

/**
 * A short quiz on one study section.
 *
 * Draws from the section's own topics, weighted the way the drill is — unseen
 * first, then whatever has been going wrong — but returns a whole set at once
 * rather than one question at a time.
 *
 * A pool of candidates is scored and the best few are shuffled before being
 * cut to size, so the quiz targets weakness without handing back the identical
 * five questions every time the section is opened.
 */
export function sectionQuiz(
  topics: TopicId[],
  bank: Question[],
  state: AppState,
  count = 5,
  rng: () => number = Math.random,
): Question[] {
  const allowed = new Set(topics)
  const pool = bank.filter((q) => allowed.has(q.topic))
  if (pool.length === 0) return []

  /**
   * Weight, not rank. Sorting and slicing the top few would serve the same
   * questions every time; shuffling a wide pool dilutes the targeting until it
   * barely beats chance. Sampling by weight keeps the weak material clearly
   * more likely while leaving every question reachable, so the quiz varies
   * between sittings.
   */
  const BASELINE = 0.15
  const remaining = pool.map((q) => {
    const rec = state.questions[q.id]
    const priority = rec ? 1 - (recentAccuracy(rec) ?? 0) : 2
    return { q, weight: priority + BASELINE }
  })

  const picked: Question[] = []
  const wanted = Math.min(count, remaining.length)
  while (picked.length < wanted) {
    const total = remaining.reduce((sum, item) => sum + item.weight, 0)
    let r = rng() * total
    let index = remaining.length - 1
    for (let i = 0; i < remaining.length; i++) {
      r -= remaining[i]!.weight
      if (r <= 0) { index = i; break }
    }
    picked.push(remaining[index]!.q)
    remaining.splice(index, 1)
  }
  return picked
}

/** Fisher-Yates. Returns a new array; does not mutate the input. */
export function shuffle<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[out[i], out[j]] = [out[j]!, out[i]!]
  }
  return out
}

