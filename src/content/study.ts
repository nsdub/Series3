import type { Part, TopicId } from '../lib/types'
import { STUDY_SLUGS } from '../lib/blueprint'

/**
 * The study guide, deliberately kept out of `content/index`.
 *
 * The question bank must be present the moment the app opens, because the drill
 * is the default screen. The guide need not be: it is 23 markdown sections, and
 * rendering it pulls in a markdown parser. The Learn screen is lazily imported,
 * so this module and `marked` land in a chunk that is fetched only when someone
 * actually opens the guide, rather than delaying the first card for everyone.
 */
const studyModules = import.meta.glob<string>('../../content/study/*.md', {
  eager: true,
  query: '?raw',
  import: 'default',
})

/** A section is either part of the exam's two scored parts, or general advice. */
export type StudyPart = Part | 'general'

export interface StudySection {
  slug: string
  title: string
  part: StudyPart
  topics: TopicId[]
  body: string
}

export const STUDY_PART_LABEL: Record<StudyPart, string> = {
  general: 'The exam',
  regulations: 'Regulations',
  market: 'Market Knowledge',
}

function parsePart(value: string): StudyPart {
  return value === 'regulations' || value === 'general' ? value : 'market'
}

/** Minimal front-matter reader. The study files are ours, so the format is fixed. */
function parseSection(path: string, raw: string): StudySection {
  const match = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(raw)
  const slugFromPath = path.split('/').pop()!.replace(/\.md$/, '')
  if (!match) {
    return { slug: slugFromPath, title: slugFromPath, part: 'market', topics: [], body: raw }
  }

  const [, frontMatter, body] = match
  const field = (key: string): string => {
    const m = new RegExp(`^${key}:\\s*(.*)$`, 'm').exec(frontMatter!)
    return m?.[1]?.trim() ?? ''
  }
  const topicsRaw = field('topics').replace(/^\[|\]$/g, '')
  return {
    slug: field('slug') || slugFromPath,
    title: field('title') || slugFromPath,
    part: parsePart(field('part')),
    topics: topicsRaw ? topicsRaw.split(',').map((t) => t.trim()).filter(Boolean) : [],
    body: (body ?? '').trim(),
  }
}

/**
 * In reading order, not alphabetical. An earlier version sorted by title,
 * which put Customer Accounts above Margin and Basis above Hedging Theory:
 * the reader met "performance bond" and "basis" before the sections that
 * teach them. The order is the outline's, held in one place in the blueprint.
 */
const ORDER = new Map(STUDY_SLUGS.map((slug, i) => [slug, i]))

export const STUDY: StudySection[] = Object.entries(studyModules)
  .map(([path, raw]) => parseSection(path, raw))
  .sort((a, b) => (ORDER.get(a.slug) ?? 99) - (ORDER.get(b.slug) ?? 99))

export const STUDY_BY_SLUG = new Map(STUDY.map((s) => [s.slug, s]))
