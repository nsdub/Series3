/**
 * Pulls the primary sources the question bank cites into content/sources/,
 * as plain text, so that every citation can be checked against the rule as
 * it actually reads rather than as anyone remembers it.
 *
 * Three publishers, three fetchers:
 *   - NFA rulebook, one page per section (Bylaws, Compliance Rules, Code of
 *     Arbitration, Registration Rules, Financial Requirements, Interpretive
 *     Notices), at nfa.futures.org/rulebook.
 *   - CFTC and FinCEN regulations from the eCFR API, per section or per part.
 *   - The Commodity Exchange Act from Cornell's US Code mirror, per section.
 *
 * Nothing here is imported by the app. The files are data for the content
 * tests and for the audit that checks each question against its source.
 *
 *   npx tsx scripts/fetch-sources.ts
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const out = join(here, '..', 'content', 'sources')
const ECFR_DATE = '2026-09-01'

const NFA_SECTIONS: Record<string, string> = {
  '2': 'articles',
  '3': 'bylaws',
  '4': 'compliance-rules',
  '5': 'code-of-arbitration',
  '6': 'member-arbitration-rules',
  '7': 'financial-requirements',
  '8': 'registration-rules',
  '9': 'interpretive-notices',
}

/** 17 CFR, fetched a section at a time where the part is large. */
const CFR17_SECTIONS = [
  '1.3', '1.10', '1.12', '1.17', '1.18', '1.20', '1.22', '1.23', '1.25', '1.29', '1.31', '1.32',
  '1.33', '1.35', '1.36', '1.37', '1.46', '1.49', '1.55', '1.57', '1.65',
  '3.1', '3.2', '3.10', '3.12', '3.31', '3.33', '3.40',
]
/** 17 CFR parts small enough to take whole. */
const CFR17_PARTS = ['4', '5', '12', '15', '16', '17', '18', '19', '22', '30', '33', '150', '155', '166', '190']
const CFR31_SECTIONS = ['1010.230', '1010.311', '1010.313', '1026.210', '1026.220', '1026.320']
/** 7 USC sections of the Commodity Exchange Act the bank cites. */
const USC7_SECTIONS = ['1a', '2', '5', '6', '6a', '6b', '6c', '6d', '6k', '6m', '6o', '7', '7a-1', '7b', '9', '12a', '13', '13a-1', '18', '21']

function html2text(h: string): string {
  let t = h.replace(/<(script|style)[\s\S]*?<\/\1>/g, '')
  t = t.replace(/<br\s*\/?>/g, '\n').replace(/<\/(p|li|h\d|tr|div|td|P|HEAD|FP)>/g, '\n')
  t = t.replace(/<[^>]+>/g, '')
  t = t
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&sect;/g, '§').replace(/&ldquo;|&rdquo;/g, '"').replace(/&lsquo;|&rsquo;/g, "'").replace(/&mdash;/g, '—').replace(/&ndash;/g, '–')
  t = t.replace(/[ \t\u00a0]+/g, ' ').replace(/\n\s*\n+/g, '\n')
  return t.trim() + '\n'
}

async function get(url: string): Promise<string> {
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (series3 study app source fetch)', 'Accept-Encoding': 'gzip' } })
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  return res.text()
}

function save(rel: string, text: string, url: string): void {
  const path = join(out, rel)
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, `Source: ${url}\nFetched: ${new Date().toISOString().slice(0, 10)}\n\n${text}`)
  console.log(`${rel}  ${text.length} chars`)
}

async function main(): Promise<void> {
  for (const [n, name] of Object.entries(NFA_SECTIONS)) {
    const url = `https://www.nfa.futures.org/rulebook/rules.aspx?Section=${n}`
    save(`nfa/${name}.txt`, html2text(await get(url)), url)
  }
  for (const s of CFR17_SECTIONS) {
    const url = `https://www.ecfr.gov/api/versioner/v1/full/${ECFR_DATE}/title-17.xml?section=${s}`
    save(`cfr/17-${s}.txt`, html2text(await get(url)), url)
  }
  for (const p of CFR17_PARTS) {
    const url = `https://www.ecfr.gov/api/versioner/v1/full/${ECFR_DATE}/title-17.xml?part=${p}`
    save(`cfr/17-part-${p}.txt`, html2text(await get(url)), url)
  }
  for (const s of CFR31_SECTIONS) {
    const url = `https://www.ecfr.gov/api/versioner/v1/full/${ECFR_DATE}/title-31.xml?section=${s}`
    save(`cfr/31-${s}.txt`, html2text(await get(url)), url)
  }
  for (const s of USC7_SECTIONS) {
    const url = `https://www.law.cornell.edu/uscode/text/7/${s}`
    save(`cea/7-usc-${s}.txt`, html2text(await get(url)), url)
  }
}

main().catch((e) => { console.error(e); process.exit(1) })
