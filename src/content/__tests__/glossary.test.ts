import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  GLOSSARY, GLOSSARY_KEYS, NOT_ACRONYMS, acronymsIn, annotateHtml, splitOnAcronyms,
} from '../glossary'
import type { QuestionFile } from '../schema'

const questionsDir = join(process.cwd(), 'content', 'questions')
const studyDir = join(process.cwd(), 'content', 'study')

const questionText = readdirSync(questionsDir)
  .filter((f) => f.endsWith('.json'))
  .flatMap((name) => {
    const file = JSON.parse(readFileSync(join(questionsDir, name), 'utf8')) as QuestionFile
    return file.questions.map((q) => ({
      id: q.id,
      text: [q.prompt, ...(q.options ?? []), q.explanation, q.citation].join(' '),
    }))
  })

const studyText = readdirSync(studyDir)
  .filter((f) => f.endsWith('.md'))
  .map((name) => ({ id: name, text: readFileSync(join(studyDir, name), 'utf8') }))

describe('glossary coverage', () => {
  /**
   * The gap this exists to close: NFA appeared 176 times and CFTC 123 times
   * across the bank, and neither was expanded anywhere. A reader met them
   * hundreds of times without ever being told what they stand for.
   */
  it('defines every acronym used in the question bank', () => {
    const missing = new Map<string, string>()
    for (const { id, text } of questionText) {
      for (const token of acronymsIn(text)) {
        if (!GLOSSARY[token] && !missing.has(token)) missing.set(token, id)
      }
    }
    expect([...missing].map(([t, id]) => `${t} (first in ${id})`)).toEqual([])
  })

  it('defines every acronym used in the study guide', () => {
    const missing = new Map<string, string>()
    for (const { id, text } of studyText) {
      for (const token of acronymsIn(text)) {
        if (!GLOSSARY[token] && !missing.has(token)) missing.set(token, id)
      }
    }
    expect([...missing].map(([t, id]) => `${t} (first in ${id})`)).toEqual([])
  })

  it('gives every entry an expansion and a plain-language meaning', () => {
    const thin = GLOSSARY_KEYS.filter((k) => {
      const e = GLOSSARY[k]!
      return e.term.trim().length < 4 || e.meaning.trim().length < 25
    })
    expect(thin).toEqual([])
  })

  it('does not define anything the allowlist also claims is not an acronym', () => {
    expect(GLOSSARY_KEYS.filter((k) => NOT_ACRONYMS.has(k))).toEqual([])
  })
})

describe('splitOnAcronyms', () => {
  it('marks known acronyms and leaves the rest of the text intact', () => {
    const runs = splitOnAcronyms('The NFA audits each FCM every year.')
    expect(runs.map((r) => r.text).join('')).toBe('The NFA audits each FCM every year.')
    expect(runs.filter((r) => r.acronym).map((r) => r.acronym)).toEqual(['NFA', 'FCM'])
  })

  it('leaves text with no acronyms as a single run', () => {
    expect(splitOnAcronyms('A basis is cash minus futures.')).toEqual([
      { text: 'A basis is cash minus futures.' },
    ])
  })

  it('does not match an acronym inside a longer word', () => {
    const runs = splitOnAcronyms('CAPITAL and IBEX are not acronyms here')
    expect(runs.filter((r) => r.acronym)).toEqual([])
  })
})

describe('annotateHtml', () => {
  it('spells out the first use in a section and abbreviates the rest', () => {
    const out = annotateHtml('<p>The NFA audits. The NFA also arbitrates.</p>')
    expect(out).toContain('NFA</abbr> (National Futures Association)')
    expect(out.match(/\(National Futures Association\)/g)).toHaveLength(1)
    expect(out.match(/<abbr/g)).toHaveLength(2)
  })

  it('leaves the spelled-out first use untappable, so it cannot print twice', () => {
    const out = annotateHtml('<p>The NFA audits. The NFA also arbitrates.</p>')
    // Exactly one interactive occurrence: the second.
    expect(out.match(/data-acronym="NFA"/g)).toHaveLength(1)
    const firstUse = out.slice(0, out.indexOf('(National Futures Association)'))
    expect(firstUse).not.toContain('data-acronym')
  })

  it('carries the meaning in the title so it is available on hover', () => {
    expect(annotateHtml('<p>CFTC</p>')).toContain('title="Commodity Futures Trading Commission —')
  })

  it('does not touch markup or attributes', () => {
    const out = annotateHtml('<a href="/CFTC-guide">read</a>')
    expect(out).toContain('href="/CFTC-guide"')
  })

  it('leaves unknown capitalised tokens alone', () => {
    expect(annotateHtml('<p>ZZZZ</p>')).toBe('<p>ZZZZ</p>')
  })
})

describe('annotateHtml and expansions already in the text', () => {
  /** The rendered text, tags (and so title attributes) removed. */
  const text = (html: string) => html.replace(/<[^>]+>/g, '')

  it('does not append the expansion when the prose put it before the acronym', () => {
    const out = annotateHtml('<p><strong>Commodity Trading Advisor (CTA).</strong> Advises. A CTA advises.</p>')
    expect(text(out)).toBe('Commodity Trading Advisor (CTA). Advises. A CTA advises.')
    // The later use is the tappable one; the spelled-out use is not.
    expect(out.match(/data-acronym="CTA"/g)).toHaveLength(1)
  })

  it('does not append the expansion when the prose put it after the acronym', () => {
    const out = annotateHtml('<p>The CTA (Commodity Trading Advisor) advises.</p>')
    expect(text(out)).toBe('The CTA (Commodity Trading Advisor) advises.')
    expect(out).not.toContain('data-acronym')
  })

  it('sees an expansion that sits in a different text node', () => {
    const out = annotateHtml('<p>A <strong>Commodity Pool Operator</strong> (CPO) runs a pool.</p>')
    expect(text(out)).toBe('A Commodity Pool Operator (CPO) runs a pool.')
  })

  it('uses a dash instead of nesting parentheses inside the author\'s own', () => {
    const out = annotateHtml('<p>Part 22 (LSOC) governs cleared swaps.</p>')
    expect(text(out)).toBe('Part 22 (LSOC — Legally Segregated, Operationally Commingled) governs cleared swaps.')
  })

  it('matches the expansion regardless of case', () => {
    const out = annotateHtml('<p>An exchange for physical (EFP) is an ex-pit trade.</p>')
    expect(out).not.toContain('(EFP (Exchange for Physical))')
  })
})

describe('annotateHtml and headings', () => {
  it('leaves headings untouched', () => {
    const out = annotateHtml('<h2>NFA Compliance Rule 2-9</h2><p>The NFA supervises.</p>')
    expect(out).toContain('<h2>NFA Compliance Rule 2-9</h2>')
    expect(out).not.toContain('<h2><abbr')
  })

  it('still spells out the first body use even when a heading used it first', () => {
    const out = annotateHtml('<h2>NFA rules</h2><p>The NFA audits. The NFA arbitrates.</p>')
    expect(out).toContain('(National Futures Association)')
    expect(out.match(/\(National Futures Association\)/g)).toHaveLength(1)
  })

  it('carries the first-use state across body blocks in one section', () => {
    const out = annotateHtml('<p>The CFTC acts.</p><p>The CFTC also acts.</p>')
    expect(out.match(/\(Commodity Futures Trading Commission\)/g)).toHaveLength(1)
  })
})
