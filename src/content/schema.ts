import type { Difficulty, Part, Question, QuestionFormat, TopicId } from '../lib/types'

/**
 * Authoring format for a question file. One file per topic, which keeps the
 * bank browsable and makes it obvious where a gap is.
 *
 * `part` and `topic` are declared once per file rather than repeated on every
 * question — repeating them is the kind of redundancy that eventually
 * disagrees with itself.
 */
export interface QuestionFile {
  topic: TopicId
  part: Part
  questions: AuthoredQuestion[]
}

export interface AuthoredQuestion {
  /** Stable and permanent. Progress records key off this, so it is never reused. */
  id: string
  format: QuestionFormat
  prompt: string
  /** Omitted for true/false, where the options are always ['True', 'False']. */
  options?: string[]
  answer: number
  explanation: string
  citation: string
  difficulty: Difficulty
}

export const TRUE_FALSE_OPTIONS = ['True', 'False'] as const

/** Expand an authored question into the runtime shape. */
export function expand(file: QuestionFile, q: AuthoredQuestion): Question {
  return {
    id: q.id,
    part: file.part,
    topic: file.topic,
    format: q.format,
    prompt: q.prompt,
    options: q.options ?? [...TRUE_FALSE_OPTIONS],
    answer: q.answer,
    explanation: q.explanation,
    citation: q.citation,
    difficulty: q.difficulty,
  }
}

export interface ValidationIssue {
  file: string
  id: string | null
  problem: string
}

/**
 * Validate authored content. Run both in the test suite and as a build step,
 * because a malformed question is not a crash — it is a question that quietly
 * teaches the wrong answer, which is worse.
 */
export function validateFiles(
  files: { name: string; data: unknown }[],
  knownTopics: Set<TopicId>,
  retiredIds: ReadonlySet<string> = new Set(),
): ValidationIssue[] {
  const issues: ValidationIssue[] = []
  const seenIds = new Map<string, string>()

  for (const { name, data } of files) {
    const file = data as QuestionFile
    const fail = (problem: string, id: string | null = null) =>
      issues.push({ file: name, id, problem })

    if (!file || typeof file !== 'object') { fail('file is not an object'); continue }
    if (!knownTopics.has(file.topic)) fail(`unknown topic "${file.topic}"`)
    if (file.part !== 'market' && file.part !== 'regulations') fail(`invalid part "${file.part}"`)
    if (!Array.isArray(file.questions)) { fail('questions is not an array'); continue }

    for (const q of file.questions) {
      const id = q?.id ?? null
      const bad = (problem: string) => fail(problem, id)

      if (typeof q?.id !== 'string' || q.id.length === 0) { bad('missing id'); continue }
      if (seenIds.has(q.id)) bad(`duplicate id, also in ${seenIds.get(q.id)}`)
      else seenIds.set(q.id, name)
      if (!new RegExp(`^${escapeRegExp(String(file.topic))}\\.\\d{3}$`).test(q.id)) {
        bad(`id must be "${file.topic}.NNN", the file's topic and a three-digit number`)
      }
      if (retiredIds.has(q.id)) {
        bad('id was retired (content/retired-ids.json); progress may still reference it, so take the next unused number')
      }

      if (q.format !== 'mc' && q.format !== 'tf') bad(`invalid format "${q.format}"`)
      if (typeof q.prompt !== 'string' || q.prompt.trim().length < 10) bad('prompt too short')
      if (typeof q.explanation !== 'string' || q.explanation.trim().length < 20) bad('explanation too short')
      if (typeof q.citation !== 'string' || q.citation.trim().length === 0) bad('missing citation')
      if (![1, 2, 3].includes(q.difficulty)) bad(`invalid difficulty "${q.difficulty}"`)

      const options = q.options ?? [...TRUE_FALSE_OPTIONS]
      if (q.format === 'tf') {
        if (q.options && (q.options.length !== 2 || q.options[0] !== 'True' || q.options[1] !== 'False')) {
          bad('true/false options must be exactly ["True", "False"] or omitted')
        }
      } else {
        if (!Array.isArray(q.options) || q.options.length < 3) bad('multiple choice needs at least 3 options')
        else if (new Set(q.options).size !== q.options.length) bad('duplicate options')
      }
      if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= options.length) {
        bad(`answer index ${q.answer} out of range for ${options.length} options`)
      }
    }
  }

  return issues
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** Shape of content/retired-ids.json. */
export interface RetiredIds {
  about?: string
  ids: string[]
}
