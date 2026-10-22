/** Exam part. The Series 3 is scored on each part independently. */
export type Part = 'market' | 'regulations'

/** Question format. The real exam uses both. */
export type QuestionFormat = 'mc' | 'tf'

export type Difficulty = 1 | 2 | 3

export interface Question {
  /** Stable identifier. Never reuse or renumber — progress records key off this. */
  id: string
  part: Part
  topic: TopicId
  format: QuestionFormat
  /** The question stem. */
  prompt: string
  /**
   * Answer options in canonical order. For `tf` this is exactly ['True', 'False'].
   * Presentation order is shuffled per sitting; `answer` always indexes this array.
   */
  options: string[]
  /** Index into `options`. */
  answer: number
  /** Shown after answering. Explains why the answer is right and the distractors wrong. */
  explanation: string
  /** Primary source this derives from, e.g. 'NFA Compliance Rule 2-29(b)'. */
  citation: string
  difficulty: Difficulty
}

export type TopicId = string

export interface Topic {
  id: TopicId
  part: Part
  label: string
  /**
   * Share of that part's questions this topic is expected to carry, 0..1.
   * Weights within a part sum to 1. NFA does not publish per-section weights;
   * these are estimates and are the single place to adjust if that changes.
   */
  weight: number
  /** Slug of the study-guide section that teaches this topic. */
  study: string
}

/** Per-question progress. One record per question the user has seen. */
export interface QuestionRecord {
  qid: string
  seen: number
  correct: number
  /** Most recent results, newest last, capped. Drives recency-sensitive scoring. */
  recent: boolean[]
  /** Epoch ms of the last answer. Sole basis for last-write-wins merge. */
  lastAt: number
  /**
   * Points earned on this question, streak multipliers included, so the score
   * is the sum of the "+N" the reader saw. Absent on records written before
   * points were stored; those count base points per correct answer.
   */
  points?: number
}

/**
 * Per-flashcard progress. One record per card the user has reviewed.
 *
 * Only the latest verdict is kept: a flashcard is either one you can recall
 * right now or one you cannot, and the history of how you got there does not
 * change which cards need another pass.
 */
export interface CardRecord {
  cid: string
  seen: number
  /** The most recent review: true for "Got it", false for "Again". */
  known: boolean
  /** Epoch ms of the last review. Sole basis for last-write-wins merge. */
  lastAt: number
}

export type AttemptMode = 'mock'

export interface ExamAttempt {
  id: string
  mode: AttemptMode
  startedAt: number
  /** Null while the attempt is still in progress. */
  finishedAt: number | null
  /** Question IDs in the order served. */
  qids: string[]
  /** answers[i] is the chosen index for qids[i], or null if unanswered. */
  answers: (number | null)[]
  /** Seconds remaining when submitted. */
  secondsLeft: number
  /**
   * The fixed practice test this sitting is, by id in content/practice-tests.json.
   * Absent for a mock drawn at random from the drill bank, which is every
   * attempt stored before practice tests existed.
   */
  paper?: string
  /**
   * Indices into `qids` the reader flagged during the sitting. A flagged
   * question is listed in the review whether or not it was answered right,
   * because a lucky guess is a question still to learn.
   */
  flagged?: number[]
}

export interface AppState {
  version: 1
  /** Null until the user generates or enters one. */
  syncCode: string | null
  questions: Record<string, QuestionRecord>
  attempts: Record<string, ExamAttempt>
  /**
   * Study sections read, by slug, with when they were finished.
   *
   * Reading was previously invisible: the Learn list showed drill mastery of a
   * section's topics, so a section read twice looked the same as one never
   * opened. With a fixed exam date, knowing what you have actually covered is
   * half of knowing what to do next.
   */
  readSections: Record<string, number>
  /** Memorisation flashcards reviewed, by card ID. */
  cards: Record<string, CardRecord>
  /** YYYY-MM-DD, or '' until the reader sets one. */
  examDate: string
  /**
   * When `examDate` was last set. The merge needs this to tell which device
   * edited more recently: without it, moving the exam earlier looks
   * indistinguishable from a stale document and gets reverted.
   */
  examDateAt: number
  lastSyncedAt: number | null
}

export interface PartScore {
  part: Part
  correct: number
  total: number
  pct: number
  passed: boolean
}

export interface MockResult {
  attemptId: string
  parts: PartScore[]
  passed: boolean
  durationSeconds: number
}
