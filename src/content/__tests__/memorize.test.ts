import { describe, expect, it } from 'vitest'
import { MEMORIZE_CARDS, MEMORIZE_GROUPS } from '../memorize'
import { STUDY_BY_SLUG } from '../study'
import { resolveCitation, resolves } from '../sources'

/**
 * The memory sheet is held to the question bank's standard: a card that
 * states a rule must cite one that resolves to the fetched rule text, and
 * every card must point at the guide section that teaches it.
 */
describe('memorisation cards', () => {
  it('has unique IDs', () => {
    const ids = MEMORIZE_CARDS.map((c) => c.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('puts every card in a declared group, and leaves no group empty', () => {
    const groups = new Set(MEMORIZE_GROUPS.map((g) => g.id))
    expect(MEMORIZE_CARDS.filter((c) => !groups.has(c.group)).map((c) => c.id)).toEqual([])
    for (const g of MEMORIZE_GROUPS) {
      expect(MEMORIZE_CARDS.some((c) => c.group === g.id), g.id).toBe(true)
    }
  })

  it('has a front and a back on every card', () => {
    const blank = MEMORIZE_CARDS.filter((c) => !c.front.trim() || !c.back.trim())
    expect(blank.map((c) => c.id)).toEqual([])
  })

  it('points every card at a study section that exists', () => {
    const missing = MEMORIZE_CARDS.filter((c) => !STUDY_BY_SLUG.has(c.section))
    expect(missing.map((c) => `${c.id}: ${c.section}`)).toEqual([])
  })

  it('cites only rules that resolve to fetched primary sources', () => {
    const broken: string[] = []
    for (const card of MEMORIZE_CARDS) {
      if (!card.citation) continue
      const { refs, unrecognised } = resolveCitation(card.citation)
      for (const u of unrecognised) broken.push(`${card.id}: unrecognised ${u}`)
      for (const ref of refs) if (!resolves(ref)) broken.push(`${card.id}: ${ref.heading} not in ${ref.file}`)
    }
    expect(broken).toEqual([])
  })

  it('cites a rule on every regulatory-number card', () => {
    const uncited = MEMORIZE_CARDS.filter((c) => c.group === 'numbers' && !c.citation)
    expect(uncited.map((c) => c.id)).toEqual([])
  })
})
