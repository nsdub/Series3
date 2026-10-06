import raw from '../../content/practice-tests.json'

/**
 * A fixed full-length paper: 120 questions to blueprint, written for it and
 * held out of everything else.
 *
 * The mixed mock draws from the drill bank, so by the week of the exam most
 * of what it serves has been seen before and its score measures recall of
 * those questions as much as the syllabus. A practice test is the cold read.
 */
export interface PracticeTest {
  id: string
  label: string
  qids: string[]
}

export const PRACTICE_TESTS: PracticeTest[] = (raw as { tests: PracticeTest[] }).tests

/** Every question that belongs to a practice test, and so is kept out of the drill. */
export const PRACTICE_QIDS: ReadonlySet<string> = new Set(PRACTICE_TESTS.flatMap((t) => t.qids))
