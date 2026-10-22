import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { validateFiles, expand, type QuestionFile } from '../schema'
import { BLUEPRINT, STUDY_SLUGS, TOPICS, TOPICS_BY_PART } from '../../lib/blueprint'
import { composeMockExam } from '../../lib/select'
import type { Part } from '../../lib/types'

const dir = join(process.cwd(), 'content', 'questions')
const files = readdirSync(dir)
  .filter((f) => f.endsWith('.json'))
  .map((name) => ({ name, data: JSON.parse(readFileSync(join(dir, name), 'utf8')) as QuestionFile }))

const retired = JSON.parse(
  readFileSync(join(process.cwd(), 'content', 'retired-ids.json'), 'utf8'),
) as { ids: string[] }

const bank = files.flatMap((f) => f.data.questions.map((q) => expand(f.data, q)))

describe('question bank integrity', () => {
  it('has no structural problems', () => {
    expect(validateFiles(files, new Set(TOPICS.map((t) => t.id)), new Set(retired.ids))).toEqual([])
  })

  it('refuses a retired id and an id outside its topic', () => {
    const file = { topic: 'mk.margin', part: 'market', questions: [
      { id: 'mk.margin.900', format: 'tf', prompt: 'x'.repeat(20), answer: 0, explanation: 'y'.repeat(30), citation: 'z', difficulty: 1 },
      { id: 'mk.basis.901', format: 'tf', prompt: 'x'.repeat(20), answer: 0, explanation: 'y'.repeat(30), citation: 'z', difficulty: 1 },
    ] }
    const problems = validateFiles([{ name: 'f.json', data: file }], new Set(['mk.margin']), new Set(['mk.margin.900']))
      .map((i) => `${i.id}: ${i.problem}`)
    expect(problems).toHaveLength(2)
    expect(problems[0]).toMatch(/^mk\.margin\.900: id was retired/)
    expect(problems[1]).toMatch(/^mk\.basis\.901: id must be/)
  })

  it('covers every topic in the blueprint', () => {
    const covered = new Set(bank.map((q) => q.topic))
    expect(TOPICS.filter((t) => !covered.has(t.id)).map((t) => t.id)).toEqual([])
  })

  it('has enough questions in every topic to fill that topic on a mock exam', () => {
    const short: string[] = []
    for (const t of TOPICS) {
      const need = Math.ceil(t.weight * BLUEPRINT.partCounts[t.part])
      const have = bank.filter((q) => q.topic === t.id).length
      if (have < need) short.push(`${t.id}: need ${need}, have ${have}`)
    }
    expect(short).toEqual([])
  })

  it('has enough questions per part to build a full mock exam', () => {
    for (const part of ['market', 'regulations'] as Part[]) {
      expect(bank.filter((q) => q.part === part).length).toBeGreaterThanOrEqual(
        BLUEPRINT.partCounts[part],
      )
    }
  })

  it('assigns every question a topic belonging to its declared part', () => {
    const mismatched = bank.filter((q) => {
      const topic = TOPICS.find((t) => t.id === q.topic)
      return topic && topic.part !== q.part
    })
    expect(mismatched.map((q) => q.id)).toEqual([])
  })

  it('has topic weights summing to 1 within each part', () => {
    for (const part of ['market', 'regulations'] as Part[]) {
      const sum = TOPICS_BY_PART[part].reduce((n, t) => n + t.weight, 0)
      expect(sum).toBeCloseTo(1, 6)
    }
  })

  it('builds a full-length mock exam from the real bank', () => {
    const exam = composeMockExam(bank, BLUEPRINT.partCounts)
    expect(exam).toHaveLength(BLUEPRINT.totalQuestions)
    expect(new Set(exam.map((q) => q.id)).size).toBe(BLUEPRINT.totalQuestions)
  })

  it('includes both question formats in a realistic proportion', () => {
    const share = bank.filter((q) => q.format === 'tf').length / bank.length
    expect(share).toBeGreaterThan(0.05)
    expect(share).toBeLessThan(0.4)
  })

  it('gives every question a citation and a substantive explanation', () => {
    const thin = bank.filter(
      (q) => q.citation.trim().length === 0 || q.explanation.trim().length < 40,
    )
    expect(thin.map((q) => q.id)).toEqual([])
  })

  it('has unique question prompts', () => {
    const seen = new Map<string, string>()
    const dupes: string[] = []
    for (const q of bank) {
      const key = q.prompt.trim().toLowerCase()
      if (seen.has(key)) dupes.push(`${q.id} duplicates ${seen.get(key)}`)
      else seen.set(key, q.id)
    }
    expect(dupes).toEqual([])
  })

  /**
   * The decisive internal-consistency check. Every true/false explanation is
   * written to open with its verdict, so an explanation that opens "False"
   * against an answer of True is unambiguously a defect — one of the two is
   * wrong, and either way the question teaches the wrong rule.
   */
  it('has every true/false explanation open with the verdict it marks correct', () => {
    const contradictions: string[] = []
    const unanchored: string[] = []
    for (const q of bank.filter((x) => x.format === 'tf')) {
      const opensTrue = /^\s*True[.,]/i.test(q.explanation)
      const opensFalse = /^\s*False[.,]/i.test(q.explanation)
      if (!opensTrue && !opensFalse) unanchored.push(q.id)
      else if (opensTrue && q.answer !== 0) contradictions.push(`${q.id}: opens True, marked False`)
      else if (opensFalse && q.answer !== 1) contradictions.push(`${q.id}: opens False, marked True`)
    }
    expect(contradictions).toEqual([])
    expect(unanchored).toEqual([])
  })

  it('offers exactly True and False, in that order, for every true/false question', () => {
    const wrong = bank
      .filter((q) => q.format === 'tf')
      .filter((q) => q.options.length !== 2 || q.options[0] !== 'True' || q.options[1] !== 'False')
    expect(wrong.map((q) => q.id)).toEqual([])
  })

  /** The whole corpus, questions and guide together. */
  function corpus(): string {
    return [
      ...bank.map((q) => `${q.prompt} ${q.options.join(' ')} ${q.explanation} ${q.citation}`),
      ...readdirSync(join(process.cwd(), 'content', 'study'))
        .filter((f) => f.endsWith('.md'))
        .map((f) => readFileSync(join(process.cwd(), 'content', 'study', f), 'utf8')),
    ].join('\n')
  }

  /**
   * The compliance rules the app must teach.
   *
   * The test is the NFA outline's subject areas, not the rule numbers it
   * happens to name: it is "a general listing of the major subject areas
   * covered by the examination and does not represent an exhaustive list of
   * the actual test questions", and it names only four rules in Regulations.
   * So a rule that sits inside a listed subject area stays even when the
   * outline does not number it (2-2, 2-8, 2-9 and 3-14 among them).
   *
   * A rule that belongs to no listed subject area is not on the exam and is
   * not in the app (decided 2026-10-22): 2-7 (branch office managers, the
   * Series 30), 2-11, 2-27 (account transfers), 2-31 (foreign futures), 2-36
   * (retail forex) and 2-38 (business continuity) were removed, along with the
   * AML and ethics-training topic. Remove a rule from this list only on that
   * test.
   */
  const COMPLIANCE_RULES = [
    '2-2', '2-3', '2-4', '2-5', '2-6', '2-8', '2-9', '2-10',
    '2-13', '2-22', '2-23', '2-24', '2-29', '2-30', '2-34', '2-35',
    '2-45', '3-14',
  ]

  it('covers every compliance rule in scope', () => {
    const text = corpus()
    expect(COMPLIANCE_RULES.filter((r) => !new RegExp(`Rule ${r}\\b`).test(text))).toEqual([])
  })

  /**
   * Subjects the outline names in prose rather than by rule number, taken
   * verbatim from the published outline. Every one of these was missing until
   * the outline was read directly rather than through a summary.
   */
  it('covers the outline subjects that carry no rule number', () => {
    // Whitespace is collapsed because the source wraps mid-phrase.
    const text = corpus().toLowerCase().replace(/\s+/g, ' ')
    const subjects = [
      // Disciplinary procedures
      'warning letter', 'member responsibility action', 'offer to settle', 'cease and desist',
      // Price limits and settlement
      'circuit breaker', 'exchange for physical', 'basis grade', 'non-clearing',
      // Orders and analysis
      'electronic market', 'congestion', 'crop year', 'elastic', 'yield curve',
      'monetary policy', 'tax policy',
      // Options terminology
      'grantor', 'conversion', 'arbitrage spread',
      // CPO/CTA disclosure
      'upfront fee', 'conflicts of interest', 'business background',
      // Account documentation
      'transfer of funds agreement', 'time-stamp', 'bunched order',
      // Position reporting
      'speculative position limit',
    ]
    expect(subjects.filter((subject) => !text.includes(subject))).toEqual([])
  })

  it('keeps the derived slug list in step with the markdown files on disk', () => {
    const onDisk = readdirSync(join(process.cwd(), 'content', 'study'))
      .filter((f) => f.endsWith('.md'))
      .map((f) => f.replace(/\.md$/, ''))
      .sort()
    expect([...STUDY_SLUGS].sort()).toEqual(onDisk)
  })

  it('puts the exam-strategy section first, outside both parts', () => {
    expect(STUDY_SLUGS[0]).toBe('exam-strategy')
    expect(TOPICS.some((t) => t.study === 'exam-strategy')).toBe(false)
  })

  it('lists the study guide in reading order, not alphabetically', () => {
    const market = STUDY_SLUGS.filter((s) => TOPICS.find((t) => t.study === s)?.part === 'market')
    expect(market.slice(0, 3)).toEqual(['futures-markets', 'the-futures-contract', 'futures-terminology'])
    expect(market.indexOf('hedging-theory')).toBeLessThan(market.indexOf('basis-and-hedging'))
    expect(market.indexOf('margin-and-settlement')).toBeLessThan(market.indexOf('speculating'))
    expect(market.indexOf('options-terminology')).toBe(market.indexOf('options-strategies') - 1)
    const regs = STUDY_SLUGS.filter((s) => TOPICS.find((t) => t.study === s)?.part === 'regulations')
    expect(regs[0]).toBe('registration')
    expect(regs.indexOf('disclosure')).toBeLessThan(regs.indexOf('cpo-cta'))
  })

  it('has a study section for every topic', () => {
    const slugs = new Set(
      readdirSync(join(process.cwd(), 'content', 'study'))
        .filter((f) => f.endsWith('.md'))
        .map((f) => f.replace(/\.md$/, '')),
    )
    expect(TOPICS.filter((t) => !slugs.has(t.study)).map((t) => t.id)).toEqual([])
  })
})

describe('practice tests', () => {
  const practice = JSON.parse(
    readFileSync(join(process.cwd(), 'content', 'practice-tests.json'), 'utf8'),
  ) as { tests: { id: string; label: string; qids: string[] }[] }
  const byId = new Map(bank.map((q) => [q.id, q]))

  it('has two papers with distinct ids and labels', () => {
    expect(practice.tests).toHaveLength(2)
    expect(new Set(practice.tests.map((t) => t.id)).size).toBe(2)
    expect(new Set(practice.tests.map((t) => t.label)).size).toBe(2)
  })

  it('builds every paper from questions that exist, with no question on two papers', () => {
    const all = practice.tests.flatMap((t) => t.qids)
    expect(all.filter((id) => !byId.has(id))).toEqual([])
    expect(new Set(all).size).toBe(all.length)
  })

  it('makes every paper full length, to blueprint by part and by topic', () => {
    // The same largest-remainder allocation the mixed mock uses.
    const expected = new Map(
      composeMockExam(bank, BLUEPRINT.partCounts, () => 0.5)
        .reduce((m, q) => m.set(q.topic, (m.get(q.topic) ?? 0) + 1), new Map<string, number>()),
    )
    for (const t of practice.tests) {
      expect(t.qids).toHaveLength(BLUEPRINT.totalQuestions)
      const qs = t.qids.map((id) => byId.get(id)!)
      for (const part of ['market', 'regulations'] as Part[]) {
        expect(qs.filter((q) => q.part === part)).toHaveLength(BLUEPRINT.partCounts[part])
      }
      const topics = qs.reduce((m, q) => m.set(q.topic, (m.get(q.topic) ?? 0) + 1), new Map<string, number>())
      expect(Object.fromEntries(topics)).toEqual(Object.fromEntries(expected))
    }
  })

  it('leaves the drill bank able to fill a mixed mock on its own', () => {
    const held = new Set(practice.tests.flatMap((t) => t.qids))
    const drill = bank.filter((q) => !held.has(q.id))
    const exam = composeMockExam(drill, BLUEPRINT.partCounts)
    expect(exam).toHaveLength(BLUEPRINT.totalQuestions)
  })
})
