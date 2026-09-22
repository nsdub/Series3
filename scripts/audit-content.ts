/**
 * Adversarial audit of the question bank.
 *
 * The structural validator proves a question is well-formed. This checks
 * whether it is internally consistent — whether the explanation actually
 * supports the option marked correct. It cannot prove a question is right, but
 * it reliably catches the failure that matters: an explanation that argues for
 * a different answer than the one the data marks.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { QuestionFile } from '../src/content/schema'

const here = dirname(fileURLToPath(import.meta.url))
const dir = join(here, '..', 'content', 'questions')

interface Flag { id: string; kind: string; detail: string }
const flags: Flag[] = []

/** Numbers that carry meaning: money, percentages, counts, rule numbers. */
function figures(text: string): string[] {
  const matches = text.match(/\$?\d[\d,]*(?:\.\d+)?%?/g) ?? []
  return matches
    .map((m) => m.replace(/[$,%]/g, '').replace(/,/g, '').replace(/\.0+$/, ''))
    .filter((m) => m.length > 0 && m !== '0' && m !== '1')
}

for (const name of readdirSync(dir).filter((f) => f.endsWith('.json'))) {
  const file = JSON.parse(readFileSync(join(dir, name), 'utf8')) as QuestionFile

  for (const q of file.questions) {
    const options = q.options ?? ['True', 'False']
    const correct = options[q.answer]!
    const explanation = q.explanation

    // A true/false explanation that opens by asserting the opposite verdict is
    // unambiguously wrong: one of the two is a typo, and the candidate is
    // taught the wrong rule either way.
    if (q.format === 'tf') {
      const opensTrue = /^\s*True[.,]/i.test(explanation)
      const opensFalse = /^\s*False[.,]/i.test(explanation)
      if (opensTrue && q.answer !== 0) {
        flags.push({ id: q.id, kind: 'TF-MISMATCH', detail: 'explanation opens "True" but answer is False' })
      }
      if (opensFalse && q.answer !== 1) {
        flags.push({ id: q.id, kind: 'TF-MISMATCH', detail: 'explanation opens "False" but answer is True' })
      }
      if (!opensTrue && !opensFalse) {
        flags.push({ id: q.id, kind: 'TF-UNANCHORED', detail: 'true/false explanation does not open with the verdict' })
      }
      continue
    }

    // For a numeric answer, at least one of its figures should appear in the
    // explanation. If none do, the explanation is arguing about something else.
    const answerFigures = figures(correct)
    if (answerFigures.length > 0) {
      const explanationFigures = new Set(figures(explanation))
      const corroborated = answerFigures.some((f) => explanationFigures.has(f))
      if (!corroborated) {
        flags.push({
          id: q.id,
          kind: 'UNCORROBORATED',
          detail: `answer "${correct.slice(0, 60)}" has figures ${answerFigures.join(', ')}, none in the explanation`,
        })
      }
    }

    // A distractor whose figures the explanation endorses is a sign the answer
    // index points at the wrong option.
    for (let i = 0; i < options.length; i++) {
      if (i === q.answer) continue
      const distractor = options[i]!
      if (/^(all|none) of/i.test(distractor)) continue
      const shared = figures(distractor).filter((f) => !answerFigures.includes(f))
      if (shared.length > 0 && shared.every((f) => figures(explanation).includes(f))) {
        flags.push({
          id: q.id,
          kind: 'ENDORSES-DISTRACTOR',
          detail: `explanation cites ${shared.join(', ')} which appear only in distractor "${distractor.slice(0, 50)}"`,
        })
      }
    }
  }
}

const byKind = new Map<string, Flag[]>()
for (const f of flags) byKind.set(f.kind, [...(byKind.get(f.kind) ?? []), f])

for (const [kind, list] of [...byKind].sort()) {
  console.log(`\n${kind}: ${list.length}`)
  for (const f of list.slice(0, 40)) console.log(`  ${f.id}: ${f.detail}`)
  if (list.length > 40) console.log(`  … and ${list.length - 40} more`)
}
console.log(`\nTotal flags: ${flags.length}`)
