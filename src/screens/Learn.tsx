import { useMemo, useState } from 'react'
import { marked } from 'marked'
import { STUDY, type StudySection } from '../content'
import { PART_LABEL } from '../lib/blueprint'
import { topicMastery } from '../lib/mastery'
import { useStore } from '../state/store'
import { MASTERY_THRESHOLD } from '../lib/game'
import type { Part } from '../lib/types'

/**
 * The study guide. Questions test; this teaches.
 *
 * Sections are rendered from the same markdown files the bank is written
 * against, so a topic's reading and its questions cannot drift apart. The
 * markdown is authored in this repository and bundled at build time — it is
 * never user input — so it is rendered directly.
 */
export default function Learn() {
  const { state, bank } = useStore()
  const [open, setOpen] = useState<StudySection | null>(null)
  const mastery = useMemo(() => topicMastery(state, bank), [state, bank])

  const html = useMemo(
    () => (open ? (marked.parse(open.body, { async: false }) as string) : ''),
    [open],
  )

  if (open) {
    return (
      <div className="scroll flex-1 px-3 py-3">
        <div className="mx-auto max-w-[680px]">
          <button
            type="button"
            onClick={() => setOpen(null)}
            className="board mb-2.5 px-2.5 py-1 text-[16px]"
            style={{ border: '1.5px solid var(--brass)', color: 'var(--brass)' }}
          >
            All sections
          </button>
          <div className="paper px-4 py-4">
            <div
              className="prose-pit"
              // Content is repository-authored markdown bundled at build time.
              dangerouslySetInnerHTML={{ __html: html }}
            />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="scroll flex-1 px-3 py-3">
      <div className="mx-auto max-w-[640px]">
        {(['regulations', 'market'] as Part[]).map((part) => {
          const sections = STUDY.filter((s) => s.part === part)
          return (
            <section key={part} className="mb-5">
              <h2 className="board mb-1.5 text-[22px] text-[var(--brass)]">{PART_LABEL[part]}</h2>
              <div className="paper">
                {sections.map((section) => {
                  const strongest = section.topics
                    .map((t) => mastery.get(t)?.mastery ?? 0)
                    .reduce((a, b) => Math.max(a, b), 0)
                  const seen = section.topics
                    .map((t) => mastery.get(t)?.seen ?? 0)
                    .reduce((a, b) => a + b, 0)
                  return (
                    <button
                      key={section.slug}
                      type="button"
                      onClick={() => setOpen(section)}
                      className="flex w-full items-center gap-3 border-b px-3 py-2.5 text-left last:border-b-0 rule"
                      style={{ borderBottomWidth: 1 }}
                    >
                      <span className="flex-1 text-[14px] leading-tight text-[var(--ink)]">
                        {section.title}
                      </span>
                      <span
                        className="num text-[12px] font-semibold"
                        style={{
                          color: seen === 0
                            ? 'var(--ink-2)'
                            : strongest >= MASTERY_THRESHOLD ? 'var(--up)' : 'var(--down)',
                        }}
                      >
                        {seen === 0 ? 'not drilled' : `${(strongest * 100).toFixed(0)}%`}
                      </span>
                    </button>
                  )
                })}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}
