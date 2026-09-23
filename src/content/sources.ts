/**
 * Resolves a question's citation to the primary-source text fetched into
 * content/sources by scripts/fetch-sources.ts.
 *
 * A citation is either a reference to a rule the repository holds a copy of
 * — a CFTC regulation, an NFA rule, a section of the Commodity Exchange Act,
 * a FinCEN regulation — or a conventional label such as "Exchange margin
 * rules" for material that no single rule states. The first kind must
 * resolve to a heading in a fetched file; the second kind is listed here so
 * that a typo in a rule number cannot hide behind the label category.
 *
 * Used by the content tests only. Nothing here ships in the bundle.
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

export interface SourceRef {
  /** File under content/sources. */
  file: string
  /** Heading the file must contain, verbatim, for the citation to resolve. */
  heading: string
}

/** CEA section → 7 U.S.C. section, for the sections the bank cites. */
const CEA_TO_USC: Record<string, string> = {
  '1a': '1a', '2': '2', '3': '5', '4': '6', '4a': '6a', '4b': '6b', '4c': '6c', '4d': '6d',
  '4k': '6k', '4m': '6m', '4o': '6o', '5': '7', '5b': '7a-1', '5d': '7b', '6': '9', '6c': '13a-1',
  '8a': '12a', '9': '13', '14': '18', '17': '21',
}

/** Labels that name a body of convention rather than a rule. */
export const CONVENTIONAL_LABELS = [
  /^(market structure|market participant|hedging|risk management|technical analysis|fundamental analysis|interest rate analysis|analysis|options? (pricing|strategy|arbitrage)|standard futures|fixed income|trading|industry (commission|account documentation)|account (agreement|documentation)|customer agreement|agency law|clearing organisation|exchange)\b/i,
  /^(cme|cbot|comex|nymex|ice) (contract specifications|rule \d+)$/i,
  /^31 CFR Chapter V$/i,
  /^(options terminology|standard futures calculations|usda reporting|eia reporting|regulation t|federal arbitration act|bank secrecy act|usa patriot act|ofac regulations|fincen guidance|bankruptcy code|nfa (bylaws|registration rules|interpretive notices?|disciplinary procedures|complaint handling requirements|guaranteed ib requirements|exemption system|aml interpretive notice|interpretive notice on)|31 usc|cea$|contrast )/i,
]

/** Every rule reference a citation string contains, resolved to files and headings. */
export function resolveCitation(citation: string): { refs: SourceRef[]; labels: string[]; unrecognised: string[] } {
  const refs: SourceRef[] = []
  const labels: string[] = []
  const unrecognised: string[] = []

  for (const raw of citation.split(/;\s*/)) {
    const part = raw.trim()
    if (!part) continue
    let matched = false

    // CFTC Regulation(s) 1.55, 4.13(a)(3), "1.20, 30.7, and Part 22", "Parts 15-19"
    const cftc = /^CFTC (Regulations?|Parts?)\b(.*)$/i.exec(part)
    if (cftc) {
      matched = true
      const body = cftc[2]!
      for (const m of body.matchAll(/(\d+)\.(\d+)/g)) refs.push(cfrRef(17, `${m[1]}.${m[2]}`))
      for (const m of part.matchAll(/Parts? (\d+)(?:-(\d+))?/gi)) {
        const from = Number(m[1]); const to = Number(m[2] ?? m[1])
        for (let p = from; p <= to; p++) refs.push(partRef(p))
      }
      if (/^CFTC Parts?/i.test(part)) {
        for (const m of body.matchAll(/(?:^|[\s,])(\d{1,3})(?=[\s,]|$)/g)) {
          const p = m[1]!
          if (!refs.some((r) => r.file.startsWith(`cfr/17-part-${p}`) || r.file.startsWith(`cfr/17-${p}.`))) refs.push(partRef(Number(p)))
        }
      }
    }

    const fincen = /^31 CFR (?:Part )?(\d{4})(?:\.(\d{3}))?/i.exec(part)
    if (fincen) {
      matched = true
      if (fincen[2]) refs.push(cfrRef(31, `${fincen[1]}.${fincen[2]}`))
      else labels.push(part)
    }

    const nfaRule = /^NFA Compliance Rules? (.*)$/i.exec(part)
    if (nfaRule) {
      matched = true
      for (const m of nfaRule[1]!.matchAll(/(\d-\d{1,2})/g)) refs.push({ file: 'nfa/compliance-rules.txt', heading: `RULE ${m[1]}.` })
      if (/Part 3/i.test(nfaRule[1]!)) refs.push({ file: 'nfa/compliance-rules.txt', heading: 'RULE 3-1.' })
    }
    const bylaw = /^NFA Bylaws? (\d+)(?: and (\d+))?/i.exec(part)
    if (bylaw) {
      matched = true
      refs.push({ file: 'nfa/bylaws.txt', heading: `BYLAW ${bylaw[1]}.` })
      if (bylaw[2]) refs.push({ file: 'nfa/bylaws.txt', heading: `BYLAW ${bylaw[2]}.` })
    }
    const regRule = /^NFA Registration Rule (\d+)/i.exec(part)
    if (regRule) { matched = true; refs.push({ file: 'nfa/registration-rules.txt', heading: `RULE ${regRule[1]}.` }) }
    const arb = /^NFA Code of Arbitration(?: Section (\d+))?/i.exec(part)
    if (arb) { matched = true; refs.push({ file: 'nfa/code-of-arbitration.txt', heading: arb[1] ? `SECTION ${arb[1]}.` : 'Code of Arbitration' }) }
    const marb = /^NFA Member Arbitration Rules(?: Section (\d+))?/i.exec(part)
    if (marb) { matched = true; refs.push({ file: 'nfa/member-arbitration-rules.txt', heading: marb[1] ? `SECTION ${marb[1]}.` : 'Member Arbitration Rules' }) }
    const fin = /^NFA Financial Requirements Section (\d+)/i.exec(part)
    if (fin) { matched = true; refs.push({ file: 'nfa/financial-requirements.txt', heading: `SECTION ${fin[1]}.` }) }
    const notice = /^NFA Interpretive Notice (\d{4})/i.exec(part)
    if (notice) { matched = true; refs.push({ file: 'nfa/interpretive-notices.txt', heading: `${notice[1]} -` }) }

    const cea = /^CEA Sections? (.*)$/i.exec(part)
    if (cea) {
      matched = true
      for (const m of cea[1]!.matchAll(/(\d+[a-z]?)(?:\([^)\s]+\))*/g)) {
        const usc = CEA_TO_USC[m[1]!]
        if (usc) refs.push({ file: `cea/7-usc-${usc}.txt`, heading: `§ ${usc}` })
        else unrecognised.push(part)
      }
    }

    if (!matched) {
      if (CONVENTIONAL_LABELS.some((re) => re.test(part))) labels.push(part)
      else unrecognised.push(part)
    }
  }
  return { refs, labels, unrecognised }
}

/** Parts 1 and 3 are fetched a section at a time; any section of them stands for the part. */
function partRef(part: number): SourceRef {
  const whole = `cfr/17-part-${part}.txt`
  if (existsSync(join(process.cwd(), 'content', 'sources', whole))) return { file: whole, heading: `PART ${part}` }
  const first = part === 1 ? '1.3' : part === 3 ? '3.1' : `${part}.1`
  return { file: `cfr/17-${first}.txt`, heading: `§ ${first} ` }
}

function cfrRef(title: 17 | 31, section: string): SourceRef {
  const part = section.split('.')[0]!
  const direct = `cfr/${title}-${section}.txt`
  const file = existsSync(join(process.cwd(), 'content', 'sources', direct)) ? direct : `cfr/${title}-part-${part}.txt`
  return { file, heading: `§ ${section} ` }
}

const cache = new Map<string, string>()
export function sourceText(file: string): string | null {
  if (cache.has(file)) return cache.get(file)!
  const path = join(process.cwd(), 'content', 'sources', file)
  if (!existsSync(path)) return null
  const text = readFileSync(path, 'utf8')
  cache.set(file, text)
  return text
}

/** True when the fetched file exists and carries the heading. */
export function resolves(ref: SourceRef): boolean {
  const text = sourceText(ref.file)
  return text !== null && text.includes(ref.heading)
}
