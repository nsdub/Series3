import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { TERMS, TERM_KEYS, annotateTerms, boldedTermsIn, termKey } from '../terms'

const studyDir = join(process.cwd(), 'content', 'study')
const sections = readdirSync(studyDir)
  .filter((f) => f.endsWith('.md'))
  .map((name) => ({ name, text: readFileSync(join(studyDir, name), 'utf8') }))

describe('terms of art', () => {
  it('gives every term a substantive meaning', () => {
    const thin = TERM_KEYS.filter((k) => TERMS[k]!.trim().length < 40)
    expect(thin).toEqual([])
  })

  it('keys every term the way the annotator will look it up', () => {
    expect(TERM_KEYS.filter((k) => termKey(k) !== k)).toEqual([])
  })

  /**
   * A definition nobody can reach is dead weight, and a term that stops
   * being bolded in the guide silently loses its definition. Both directions
   * are checked: every defined term is bolded somewhere in the guide.
   */
  it('has every defined term bolded in at least one section', () => {
    const bolded = new Set<string>()
    for (const s of sections) for (const t of boldedTermsIn(s.text)) bolded.add(t)
    expect(TERM_KEYS.filter((k) => !bolded.has(k))).toEqual([])
  })

  /**
   * The terms Nathaniel found used without definition, plus the ones the
   * same sweep turned up. A term leaves this list only when the material
   * that used it is removed as off the exam ('secured amount' went with foreign
   * futures on 2026-10-22).
   */
  it('defines the terms the guide is known to use cold', () => {
    const required = [
      'performance bond', 'cross hedge', 'pre-dispute arbitration agreement',
      'break-even analysis', 'corporate resolution', 'qualified eligible person',
      'complaint file', 'debit balance', 'hearing panel', 'appeals committee',
      'seller\'s option', 'residual interest', 'reportable level',
      'exercise by exception', 'locked limit', 'bunched order', 'squeeze', 'corner',
    ]
    expect(required.filter((t) => !TERMS[t])).toEqual([])
  })
})

describe('annotateTerms', () => {
  it('makes a bolded term tappable with its definition attached', () => {
    const out = annotateTerms('<p>Futures margin is a <strong>performance bond</strong>.</p>')
    expect(out).toContain('<strong class="term" data-term-key="performance bond"')
    expect(out).toContain('data-def="The deposit a futures trader posts')
    expect(out).toContain('role="button"')
    expect(out).toContain('>performance bond</strong>')
  })

  it('matches regardless of case and trailing punctuation', () => {
    const out = annotateTerms('<p><strong>Performance bond.</strong> Not a loan.</p>')
    expect(out).toContain('data-term-key="performance bond"')
  })

  it('leaves bold emphasis that is not a term alone', () => {
    const html = '<p>Deposit to the <strong>full initial level</strong>.</p>'
    expect(annotateTerms(html)).toBe(html)
  })

  it('leaves a headword that opens its own definition alone', () => {
    const html = '<li><strong>Open interest</strong> — contracts outstanding, not yet offset.</li>'
    expect(annotateTerms(html)).toBe(html)
    const colon = '<p><strong>Convergence</strong>: cash and futures meet at delivery.</p>'
    expect(annotateTerms(colon)).toBe(colon)
  })

  it('still annotates the same term used in running prose', () => {
    const out = annotateTerms('<p>Rising <strong>open interest</strong> confirms the trend.</p>')
    expect(out).toContain('data-term-key="open interest"')
  })

  it('escapes quotes in the definition attribute', () => {
    const out = annotateTerms('<p><strong>seller\'s option</strong></p>')
    expect(out).toContain('data-term-key="seller\'s option"')
    expect(out).not.toMatch(/data-def="[^"]*"[^ >]/)
  })
})
