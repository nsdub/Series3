import type { Part, Question, TopicId } from '../lib/types'
import { TOPICS } from '../lib/blueprint'
import { expand, type QuestionFile } from './schema'

const questionModules = import.meta.glob<QuestionFile>('../../content/questions/*.json', {
  eager: true,
  import: 'default',
})

const studyModules = import.meta.glob<string>('../../content/study/*.md', {
  eager: true,
  query: '?raw',
  import: 'default',
})

/** Every question in the bank, flattened and expanded to runtime shape. */
export const BANK: Question[] = Object.values(questionModules).flatMap((file) =>
  file.questions.map((q) => expand(file, q)),
)

export const BANK_BY_ID = new Map(BANK.map((q) => [q.id, q]))

export function bankCount(part?: Part): number {
  return part ? BANK.filter((q) => q.part === part).length : BANK.length
}

export function countByTopic(): Map<TopicId, number> {
  const counts = new Map<TopicId, number>(TOPICS.map((t) => [t.id, 0]))
  for (const q of BANK) counts.set(q.topic, (counts.get(q.topic) ?? 0) + 1)
  return counts
}

export interface StudySection {
  slug: string
  title: string
  part: Part
  topics: TopicId[]
  body: string
}

/** Minimal front-matter reader. The study files are ours, so the format is fixed. */
function parseSection(path: string, raw: string): StudySection {
  const match = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(raw)
  const slugFromPath = path.split('/').pop()!.replace(/\.md$/, '')
  if (!match) return { slug: slugFromPath, title: slugFromPath, part: 'market', topics: [], body: raw }

  const [, frontMatter, body] = match
  const field = (key: string): string => {
    const m = new RegExp(`^${key}:\\s*(.*)$`, 'm').exec(frontMatter!)
    return m?.[1]?.trim() ?? ''
  }
  const topicsRaw = field('topics').replace(/^\[|\]$/g, '')
  return {
    slug: field('slug') || slugFromPath,
    title: field('title') || slugFromPath,
    part: (field('part') === 'regulations' ? 'regulations' : 'market') as Part,
    topics: topicsRaw ? topicsRaw.split(',').map((t) => t.trim()).filter(Boolean) : [],
    body: (body ?? '').trim(),
  }
}

export const STUDY: StudySection[] = Object.entries(studyModules)
  .map(([path, raw]) => parseSection(path, raw))
  .sort((a, b) => a.title.localeCompare(b.title))

export const STUDY_BY_SLUG = new Map(STUDY.map((s) => [s.slug, s]))

/** The study section that teaches a topic, if one exists. */
export function studyForTopic(topic: TopicId): StudySection | null {
  const slug = TOPICS.find((t) => t.id === topic)?.study
  return slug ? STUDY_BY_SLUG.get(slug) ?? null : null
}
