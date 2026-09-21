import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { validateFiles, expand, type QuestionFile } from '../schema'
import { BLUEPRINT, TOPICS, TOPICS_BY_PART } from '../../lib/blueprint'
import { composeMockExam } from '../../lib/select'
import type { Part } from '../../lib/types'

const dir = join(process.cwd(), 'content', 'questions')
const files = readdirSync(dir)
  .filter((f) => f.endsWith('.json'))
  .map((name) => ({ name, data: JSON.parse(readFileSync(join(dir, name), 'utf8')) as QuestionFile }))

const bank = files.flatMap((f) => f.data.questions.map((q) => expand(f.data, q)))

describe('question bank integrity', () => {
  it('has no structural problems', () => {
    expect(validateFiles(files, new Set(TOPICS.map((t) => t.id)))).toEqual([])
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

  it('has a study section for every topic', () => {
    const slugs = new Set(
      readdirSync(join(process.cwd(), 'content', 'study'))
        .filter((f) => f.endsWith('.md'))
        .map((f) => f.replace(/\.md$/, '')),
    )
    expect(TOPICS.filter((t) => !slugs.has(t.study)).map((t) => t.id)).toEqual([])
  })
})
