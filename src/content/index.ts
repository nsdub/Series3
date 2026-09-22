import type { Question } from '../lib/types'
import { expand, type QuestionFile } from './schema'

const questionModules = import.meta.glob<QuestionFile>('../../content/questions/*.json', {
  eager: true,
  import: 'default',
})

/** Every question in the bank, flattened and expanded to runtime shape. */
export const BANK: Question[] = Object.values(questionModules).flatMap((file) =>
  file.questions.map((q) => expand(file, q)),
)
