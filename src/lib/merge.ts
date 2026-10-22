import type { AppState, CardRecord, ExamAttempt, QuestionRecord } from './types.js'

/**
 * Merge two app states into one.
 *
 * The merge is per-question last-write-wins, never per-blob. Each question
 * record carries its own `lastAt`, so two devices used offline over the same
 * period each keep the questions they actually answered, instead of the later
 * upload silently erasing the other device's session.
 *
 * The function is commutative (merge(a,b) equals merge(b,a)) and idempotent
 * (merge(a,a) equals a), which is what makes it safe to run on every sync
 * without tracking which direction the data came from. Both properties are
 * covered by tests, because a regression here destroys study history silently.
 *
 * Ties on `lastAt` are broken by `seen`, then by question ID, so that the
 * result does not depend on argument order even when clocks collide.
 */
export function mergeState(a: AppState, b: AppState): AppState {
  const questions: Record<string, QuestionRecord> = {}
  for (const qid of new Set([...Object.keys(a.questions), ...Object.keys(b.questions)])) {
    const left = a.questions[qid]
    const right = b.questions[qid]
    if (!left) { questions[qid] = right!; continue }
    if (!right) { questions[qid] = left; continue }
    questions[qid] = pickRecord(left, right)
  }

  const attempts: Record<string, ExamAttempt> = {}
  for (const id of new Set([...Object.keys(a.attempts), ...Object.keys(b.attempts)])) {
    const left = a.attempts[id]
    const right = b.attempts[id]
    if (!left) { attempts[id] = right!; continue }
    if (!right) { attempts[id] = left; continue }
    // A finished attempt always beats an unfinished one; otherwise the one
    // with more answers recorded, which is the later state of the same sitting.
    attempts[id] = pickAttempt(left, right)
  }

  // Reading is a union: a section read on either device is read. Ties take the
  // later timestamp so the merge stays order-independent.
  const readSections: Record<string, number> = { ...a.readSections }
  for (const [slug, at] of Object.entries(b.readSections ?? {})) {
    readSections[slug] = Math.max(readSections[slug] ?? 0, at)
  }

  // Flashcards are last-write-wins per card, like questions. A document
  // stored before flashcards existed has no `cards` at all.
  const cards: Record<string, CardRecord> = {}
  const aCards = a.cards ?? {}
  const bCards = b.cards ?? {}
  for (const cid of new Set([...Object.keys(aCards), ...Object.keys(bCards)])) {
    const left = aCards[cid]
    const right = bCards[cid]
    if (!left) { cards[cid] = right!; continue }
    if (!right) { cards[cid] = left; continue }
    cards[cid] = pickCard(left, right)
  }

  return {
    version: 1,
    syncCode: a.syncCode ?? b.syncCode,
    questions,
    attempts,
    readSections,
    cards,
    ...pickExamDate(a, b),
    lastSyncedAt: maxNullable(a.lastSyncedAt, b.lastSyncedAt),
  }
}

/**
 * The exam date is last-write-wins on its own timestamp, not on which date is
 * later. Rescheduling an exam earlier is a normal correction, and comparing the
 * dates themselves would silently undo it.
 */
function pickExamDate(a: AppState, b: AppState): Pick<AppState, 'examDate' | 'examDateAt'> {
  const aAt = a.examDateAt ?? 0
  const bAt = b.examDateAt ?? 0
  if (aAt !== bAt) {
    return aAt > bAt
      ? { examDate: a.examDate, examDateAt: aAt }
      : { examDate: b.examDate, examDateAt: bAt }
  }
  // Same timestamp (or neither set): fall back to a deterministic choice so the
  // merge stays commutative. A set date beats an empty one, so a fresh device
  // that has never been given a date cannot blank the date another device has.
  const examDate = !a.examDate || !b.examDate
    ? a.examDate || b.examDate
    : a.examDate <= b.examDate ? a.examDate : b.examDate
  return { examDate, examDateAt: aAt }
}

function pickRecord(left: QuestionRecord, right: QuestionRecord): QuestionRecord {
  if (left.lastAt !== right.lastAt) return left.lastAt > right.lastAt ? left : right
  if (left.seen !== right.seen) return left.seen > right.seen ? left : right
  return left.qid <= right.qid ? left : right
}

function pickCard(left: CardRecord, right: CardRecord): CardRecord {
  if (left.lastAt !== right.lastAt) return left.lastAt > right.lastAt ? left : right
  if (left.seen !== right.seen) return left.seen > right.seen ? left : right
  // Same moment, same count: prefer "not known", the verdict that keeps the
  // card in rotation, so a collision never hides a card you missed.
  return left.known ? right : left
}

function pickAttempt(left: ExamAttempt, right: ExamAttempt): ExamAttempt {
  const leftDone = left.finishedAt !== null
  const rightDone = right.finishedAt !== null
  if (leftDone !== rightDone) return leftDone ? left : right
  const leftAnswered = left.answers.filter((x) => x !== null).length
  const rightAnswered = right.answers.filter((x) => x !== null).length
  if (leftAnswered !== rightAnswered) return leftAnswered > rightAnswered ? left : right
  return (left.finishedAt ?? left.startedAt) >= (right.finishedAt ?? right.startedAt) ? left : right
}

function maxNullable(a: number | null, b: number | null): number | null {
  if (a === null) return b
  if (b === null) return a
  return Math.max(a, b)
}

/** A new reader's state. The exam date is empty until they set one. */
export function emptyState(examDate = ''): AppState {
  return {
    version: 1, syncCode: null, questions: {}, attempts: {}, readSections: {}, cards: {},
    examDate, examDateAt: 0, lastSyncedAt: null,
  }
}

/** Record an answer, returning a new state. Caps the recent window at 8. */
export function recordAnswer(
  state: AppState,
  qid: string,
  correct: boolean,
  now: number = Date.now(),
  points?: number,
): AppState {
  const prev = state.questions[qid]
  const recent = [...(prev?.recent ?? []), correct].slice(-8)
  const next: QuestionRecord = {
    qid,
    seen: (prev?.seen ?? 0) + 1,
    correct: (prev?.correct ?? 0) + (correct ? 1 : 0),
    recent,
    lastAt: now,
  }
  // The caller passes the record's new running total; without one, whatever
  // the record already carried is kept.
  const total = points ?? prev?.points
  if (total !== undefined) next.points = total
  return { ...state, questions: { ...state.questions, [qid]: next } }
}

/** Record a flashcard review, returning a new state. */
export function recordCard(
  state: AppState,
  cid: string,
  known: boolean,
  now: number = Date.now(),
): AppState {
  const prev = state.cards[cid]
  const next: CardRecord = { cid, seen: (prev?.seen ?? 0) + 1, known, lastAt: now }
  return { ...state, cards: { ...state.cards, [cid]: next } }
}
