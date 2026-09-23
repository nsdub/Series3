import raw from '../../content/glossary.json'

export interface GlossaryEntry {
  /** What the letters stand for. */
  term: string
  /** One line on what it actually is, for a reader who has never met it. */
  meaning: string
}

export const GLOSSARY: Record<string, GlossaryEntry> = raw

export const GLOSSARY_KEYS = Object.keys(GLOSSARY).sort()

/**
 * Capitalised tokens that appear in the bank but are not acronyms needing a
 * definition: fragments of a longer name, or words set in capitals for
 * emphasis. Listed explicitly so the coverage test stays honest — anything
 * not here and not in the glossary is a genuine gap.
 */
export const NOT_ACRONYMS = new Set([
  'FR',      // part of "Form 1-FR"
  'IV',      // roman numeral, as in Bankruptcy Code Subchapter IV
  'USA',     // part of "USA PATRIOT Act"
  'NOT', 'EXCEPT', 'LEAST', 'ALWAYS', 'LAST', 'AND', 'OR', 'US',
  'TRUE', 'FALSE',
  'UK',      // a place, not an abbreviation the reader needs defined
  // Call-out markers in the study markdown, see content/callouts.ts.
  'GOTCHA', 'TESTED',
  // The prescribed hypothetical-performance disclaimer is quoted in capitals.
  'HYPOTHETICAL', 'PERFORMANCE', 'RESULTS', 'HAVE', 'MANY', 'INHERENT',
  'LIMITATIONS', 'REPRESENTATION', 'BEING', 'MADE', 'THAT', 'ANY', 'ACCOUNT',
  'WILL', 'LIKELY', 'ACHIEVE', 'PROFITS', 'LOSSES', 'SIMILAR', 'THOSE', 'SHOWN',
  'IS', 'TO', 'OF', 'BE', 'IN', 'ON', 'AT', 'IT', 'NO', 'IF', 'PASS', 'FAIL',
])

/** Matches acronym-shaped tokens, so content can be audited for coverage. */
export const ACRONYM_PATTERN = /\b[A-Z]{2,6}\b/g

/** Every acronym-shaped token in a string that is not in the allowlist. */
export function acronymsIn(text: string): string[] {
  return [...new Set(text.match(ACRONYM_PATTERN) ?? [])].filter((t) => !NOT_ACRONYMS.has(t))
}

/**
 * Splits text into runs of plain text and known acronyms, so a component can
 * render the acronyms as something the reader can ask about.
 *
 * Only exact whole-token matches for acronyms that are actually in the
 * glossary, which keeps ordinary prose untouched.
 */
export type Run = { text: string; acronym?: string }

const KNOWN = new RegExp(
  `\\b(${GLOSSARY_KEYS.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\b`,
  'g',
)

export function splitOnAcronyms(text: string): Run[] {
  const runs: Run[] = []
  let last = 0
  for (const match of text.matchAll(KNOWN)) {
    const index = match.index ?? 0
    if (index > last) runs.push({ text: text.slice(last, index) })
    runs.push({ text: match[0], acronym: match[0] })
    last = index + match[0].length
  }
  if (last < text.length) runs.push({ text: text.slice(last) })
  return runs
}

/**
 * Wraps known acronyms in rendered study HTML with <abbr>, and spells out the
 * first use in each section in parentheses.
 *
 * Doing it here rather than editing 23 markdown files means a reader who opens
 * any section cold is told what NFA and CFTC stand for, without the source
 * text repeating the expansion on every page.
 */
export function annotateHtml(html: string): string {
  const seen = new Set<string>()

  // Headings are left alone. A dotted underline inside a display-face title
  // reads as damage, and a first use landing in a heading would inject the
  // spelled-out term into the title itself.
  const parts = html.split(/(<h[1-6][^>]*>[\s\S]*?<\/h[1-6]>)/g)
  return parts
    .map((part) => (/^<h[1-6]/.test(part) ? part : annotateBody(part, seen)))
    .join('')
}

function annotateBody(html: string, seen: Set<string>): string {
  // The text seen so far, tags stripped, so that an expansion written just
  // before the acronym is found even when a tag sits between them, as in
  // "<strong>Commodity Pool Operator</strong> (CPO)".
  let tail = ''

  // Skips anything inside a tag, so attributes and existing markup are safe.
  return html.replace(/>([^<]+)</g, (_match, inner: string) => {
    const replaced = inner.replace(KNOWN, (token: string, _group: string, offset: number) => {
      const entry = GLOSSARY[token]
      if (!entry) return token
      const title = escapeAttribute(`${entry.term} — ${entry.meaning}`)

      // The author already spelled it out beside the acronym, in either
      // order: "Commodity Trading Advisor (CTA)" or "CTA (Commodity Trading
      // Advisor)". Appending the expansion again produced
      // "Commodity Trading Advisor (CTA (Commodity Trading Advisor))".
      const before = tail + inner.slice(0, offset)
      const after = inner.slice(offset + token.length)
      if (spelledOutBefore(before, entry.term) || spelledOutAfter(after, entry.term)) {
        seen.add(token)
        return `<abbr title="${title}">${token}</abbr>`
      }

      // The first use in a section is spelled out in the text, so it needs no
      // affordance and must not be tappable: revealing the expansion again
      // would print it twice in the same breath.
      if (!seen.has(token)) {
        seen.add(token)
        // Inside the author's own parentheses, "(LSOC)", a parenthesised
        // expansion would nest; a dash reads cleanly there.
        const parenthesised = /\(\s*$/.test(before) && /^\s*\)/.test(after)
        const expansion = parenthesised ? ` — ${escapeText(entry.term)}` : ` (${escapeText(entry.term)})`
        return `<abbr title="${title}">${token}</abbr>${expansion}`
      }

      // Later uses carry data-term, which a delegated handler reveals on tap.
      // `title` alone is hover-only, so on a phone every acronym after the
      // first was underlined text that did nothing when touched.
      return (
        `<abbr data-acronym="${escapeAttribute(token)}"` +
        ` data-term="${escapeAttribute(entry.term)}"` +
        ` title="${title}"` +
        ` tabindex="0" role="button" aria-label="${escapeAttribute(`${token}: ${entry.term}`)}"` +
        `>${token}</abbr>`
      )
    })
    tail = (tail + inner).slice(-120)
    return `>${replaced}<`
  })
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** "…Commodity Trading Advisor (" immediately precedes the token. */
function spelledOutBefore(before: string, term: string): boolean {
  return new RegExp(`${escapeRegExp(term)}\\s*\\(\\s*$`, 'i').test(before)
}

/** " (Commodity Trading Advisor)" immediately follows the token. */
function spelledOutAfter(after: string, term: string): boolean {
  return new RegExp(`^\\s*\\(\\s*${escapeRegExp(term)}\\s*\\)`, 'i').test(after)
}

function escapeAttribute(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
}

function escapeText(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}
