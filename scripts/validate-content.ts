/**
 * Validates the authored question bank outside the bundler, so content errors
 * surface in CI and in `npm run validate:content` rather than at runtime in
 * front of someone who is trying to study.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { validateFiles, type RetiredIds } from '../src/content/schema'
import { TOPICS } from '../src/lib/blueprint'

const here = dirname(fileURLToPath(import.meta.url))
const dir = join(here, '..', 'content', 'questions')

const files = readdirSync(dir)
  .filter((f) => f.endsWith('.json'))
  .map((name) => ({ name, data: JSON.parse(readFileSync(join(dir, name), 'utf8')) }))

const retired = JSON.parse(
  readFileSync(join(here, '..', 'content', 'retired-ids.json'), 'utf8'),
) as RetiredIds

const issues = validateFiles(files, new Set(TOPICS.map((t) => t.id)), new Set(retired.ids))

const total = files.reduce((n, f) => n + (f.data as { questions: unknown[] }).questions.length, 0)

if (issues.length > 0) {
  console.error(`\n${issues.length} content problem(s):\n`)
  for (const i of issues) console.error(`  ${i.file}${i.id ? ` [${i.id}]` : ''}: ${i.problem}`)
  process.exit(1)
}

console.log(`Content OK — ${total} questions across ${files.length} files.`)
