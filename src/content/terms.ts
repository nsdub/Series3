import raw from '../../content/terms.json'

/**
 * Terms of art in the study guide.
 *
 * The guide sets its vocabulary in bold, and for a long time defined it only
 * where the author happened to. "Performance bond" was used cold in the
 * account-opening section, which the alphabetical list puts above the margin
 * section that explains it. This is the mechanism the acronym glossary has
 * and terms did not: a curated map from term to meaning, and an annotation
 * pass that makes the bolded use tappable.
 *
 * Only bolded occurrences are matched. That is deliberate: it is the author's
 * own mark that a phrase is vocabulary rather than passing prose, so the
 * matcher cannot fire inside a longer phrase, inside an existing annotation,
 * or on an incidental use of the same words.
 */
export const TERMS: Record<string, string> = raw

export const TERM_KEYS = Object.keys(TERMS).sort()

/** The lookup key for a bolded phrase: lowercase, single-spaced, no trailing punctuation. */
export function termKey(text: string): string {
  return text
    .toLowerCase()
    .replace(/&amp;/g, '&')
    .replace(/[’]/g, "'")
    .replace(/\s+/g, ' ')
    .replace(/[.,:;!?]+$/, '')
    .trim()
}

/**
 * A bolded phrase and what immediately follows it. A headword that opens its
 * own definition, as in "**Open interest** — contracts outstanding", is not
 * annotated: tapping it would print a definition beside the definition.
 */
const STRONG = /<strong>([^<]+)<\/strong>(\s*(?:—|&mdash;|:)?)/g

/**
 * A crude stem so that "bunched orders" finds "bunched order" and "churn"
 * finds "churning". Applied to both sides, so it only needs to be consistent,
 * not linguistically right.
 */
function stem(word: string): string {
  return word.replace(/(ing|ed|s)$/, '').replace(/e$/, '')
}

function stemmed(text: string): string {
  return termKey(text)
    .replace(/[^a-z0-9' ]+/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map(stem)
    .join(' ')
}

const STEMMED_KEYS = TERM_KEYS
  .map((key) => ({ key, stemmed: stemmed(key) }))
  .sort((a, b) => b.stemmed.length - a.stemmed.length)

/**
 * The defined term a bolded phrase refers to, if any: the longest key that
 * matches the phrase as a whole, or appears in it as whole words. "Normal
 * market / contango" resolves to "contango"; "full initial level" to nothing.
 */
export function termFor(bolded: string): string | null {
  const text = ` ${stemmed(bolded)} `
  for (const { key, stemmed: s } of STEMMED_KEYS) {
    if (text.includes(` ${s} `)) return key
  }
  return null
}

/**
 * Wraps each bolded term that has a definition so a tap reveals it. Every
 * bolded occurrence is annotated, not only the first: unlike an acronym,
 * a term is never spelled out automatically, so there is nothing to print
 * twice, and a reader may want the definition wherever they meet the word.
 */
export function annotateTerms(html: string): string {
  return html.replace(STRONG, (whole, inner: string, after: string) => {
    if (/(?:—|&mdash;|:)$/.test(after)) return whole
    const key = termFor(inner)
    if (!key) return whole
    const meaning = TERMS[key]!
    return (
      `<strong class="term" data-term-key="${escapeAttribute(key)}"` +
      ` data-def="${escapeAttribute(meaning)}"` +
      ` title="${escapeAttribute(meaning)}"` +
      ` tabindex="0" role="button" aria-label="${escapeAttribute(`${inner}: definition`)}"` +
      `>${inner}</strong>${after}`
    )
  })
}

/** Every defined term that a bolded phrase in a markdown source resolves to. */
export function boldedTermsIn(markdown: string): Set<string> {
  const found = new Set<string>()
  for (const m of markdown.matchAll(/\*\*([^*]+?)\*\*/g)) {
    const key = termFor(m[1]!)
    if (key) found.add(key)
  }
  return found
}

function escapeAttribute(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
}
