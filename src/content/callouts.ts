/**
 * Call-out boxes in the study guide.
 *
 * Authored in markdown as a GitHub-style alert so the source stays readable
 * in any viewer:
 *
 *     > [!GOTCHA] Restore to initial, not maintenance
 *     > The deposit takes equity back to the **initial** level.
 *
 * Two kinds. GOTCHA marks a trap: a rule that reads one way and is tested the
 * other. TESTED marks a fact the exam returns to again and again. The kind
 * is the first token; the rest of that line is an optional title; the
 * remaining lines are the body and may carry ordinary markdown.
 *
 * This runs on the HTML `marked` produces rather than as a parser extension,
 * because the shape is fixed and the transform is a single pattern: a
 * blockquote whose first paragraph opens with the marker.
 */

export type CalloutKind = 'gotcha' | 'tested'

const KICKER: Record<CalloutKind, string> = {
  gotcha: 'Gotcha',
  tested: 'Exam favourite',
}

/** Drawn paths on a 24-unit grid, matching the app's icon set. */
const ICON: Record<CalloutKind, string> = {
  gotcha:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M12 3 2.5 19.5h19L12 3z"/><path d="M12 9.5v4.5"/><path d="M12 17.2v.1"/></svg>',
  tested:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><path d="M12 12h.01"/></svg>',
}

const PATTERN =
  /<blockquote>\s*<p>\[!(GOTCHA|TESTED)\]([^\n<]*)\n?([\s\S]*?)<\/blockquote>\s*/g

/** Replace marker blockquotes with call-out asides. Other blockquotes are untouched. */
export function renderCallouts(html: string): string {
  return html.replace(PATTERN, (_m, rawKind: string, rawTitle: string, rest: string) => {
    const kind = rawKind.toLowerCase() as CalloutKind
    const title = rawTitle.trim()
    // The marker line was inside the first <p>, so the body still needs its
    // opening tag. A callout that is only a title leaves an empty paragraph,
    // which is dropped.
    const body = `<p>${rest}`.replace(/<p>\s*<\/p>\s*/g, '').trim()
    return (
      `<aside class="callout callout-${kind}" role="note" aria-label="${KICKER[kind]}">` +
      `<div class="callout-head">` +
      `<span class="callout-icon">${ICON[kind]}</span>` +
      `<span class="callout-kicker">${KICKER[kind]}</span>` +
      (title ? `<span class="callout-title">${title}</span>` : '') +
      `</div>` +
      (body ? `<div class="callout-body">${body}</div>` : '') +
      `</aside>\n`
    )
  })
}

/** Count call-outs in raw markdown, for the content tests. */
export function countCallouts(markdown: string): Record<CalloutKind, number> {
  const count = { gotcha: 0, tested: 0 }
  for (const m of markdown.matchAll(/^> \[!(GOTCHA|TESTED)\]/gm)) {
    count[m[1]!.toLowerCase() as CalloutKind] += 1
  }
  return count
}
