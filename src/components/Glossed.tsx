import { useState } from 'react'
import { GLOSSARY, splitOnAcronyms } from '../content/glossary'

/**
 * Renders text with known acronyms as something the reader can ask about.
 *
 * Tapping spells the acronym out inline rather than opening a popover: there
 * is no positioning to get wrong, it works the same on a phone and a desktop,
 * and it does not cover the sentence the reader is in the middle of.
 */
export default function Glossed({ text, className }: { text: string; className?: string }) {
  const [open, setOpen] = useState<string | null>(null)
  const runs = splitOnAcronyms(text)

  return (
    <span className={className}>
      {runs.map((run, i) => {
        if (!run.acronym) return <span key={i}>{run.text}</span>
        const entry = GLOSSARY[run.acronym]!
        const isOpen = open === run.acronym
        return (
          <span key={i}>
            <button
              type="button"
              onClick={() => setOpen(isOpen ? null : run.acronym!)}
              aria-expanded={isOpen}
              title={`${entry.term} — ${entry.meaning}`}
              className="underline decoration-dotted underline-offset-[3px]"
              style={{ color: 'var(--text)', textDecorationColor: 'var(--text-3)' }}
            >
              {run.text}
            </button>
            {isOpen ? (
              <span className="text-[var(--text-3)]"> ({entry.term})</span>
            ) : null}
          </span>
        )
      })}
    </span>
  )
}
