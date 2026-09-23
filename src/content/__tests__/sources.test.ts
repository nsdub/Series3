import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { QuestionFile } from '../schema'
import { resolveCitation, resolves } from '../sources'

const dir = join(process.cwd(), 'content', 'questions')
const bank = readdirSync(dir)
  .filter((f) => f.endsWith('.json'))
  .flatMap((name) => (JSON.parse(readFileSync(join(dir, name), 'utf8')) as QuestionFile).questions)

/**
 * Every citation that names a rule must resolve to the rule's text as
 * fetched into content/sources. This is what makes a citation checkable
 * rather than decorative: a subsection that does not exist, a renumbered
 * regulation, or a rule that moved is caught here, not by a candidate.
 */
describe('citations resolve to fetched primary sources', () => {
  it('finds a heading in a fetched file for every rule cited', () => {
    const broken: string[] = []
    for (const q of bank) {
      const { refs } = resolveCitation(q.citation)
      for (const ref of refs) if (!resolves(ref)) broken.push(`${q.id}: ${ref.heading} not in ${ref.file}`)
    }
    expect(broken).toEqual([])
  })

  it('recognises every citation as either a rule or a conventional label', () => {
    const odd: string[] = []
    for (const q of bank) {
      const { unrecognised } = resolveCitation(q.citation)
      for (const u of unrecognised) odd.push(`${q.id}: ${u}`)
    }
    expect(odd).toEqual([])
  })

  it('resolves the forms the bank actually uses', () => {
    expect(resolveCitation('CFTC Regulation 4.13(a)(3), 4.13(b)').refs.map((r) => r.heading)).toEqual(['§ 4.13 ', '§ 4.13 '])
    expect(resolveCitation('NFA Compliance Rule 2-29(e)').refs[0]).toEqual({ file: 'nfa/compliance-rules.txt', heading: 'RULE 2-29.' })
    expect(resolveCitation('CEA Section 4m(1); CFTC Regulation 4.14(a)(10)').refs.map((r) => r.file)).toEqual(['cea/7-usc-6m.txt', 'cfr/17-part-4.txt'])
    expect(resolveCitation('Exchange margin rules').labels).toEqual(['Exchange margin rules'])
    expect(resolveCitation('CFTC Parts 15-19').refs).toHaveLength(5)
  })
})
