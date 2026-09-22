import { describe, expect, it } from 'vitest'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const CSS = readFileSync(join(process.cwd(), 'src/styles/app.css'), 'utf8')

function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) {
      if (entry !== '__tests__') sourceFiles(full, out)
    } else if (/\.tsx$/.test(entry)) {
      out.push(full)
    }
  }
  return out
}

function classTokens(): { token: string; where: string }[] {
  const found: { token: string; where: string }[] = []
  for (const file of sourceFiles(join(process.cwd(), 'src'))) {
    const text = readFileSync(file, 'utf8')
    for (const match of text.matchAll(/className="([^"]+)"/g)) {
      const line = text.slice(0, match.index).split('\n').length
      for (const token of match[1]!.split(/\s+/).filter(Boolean)) {
        found.push({ token, where: `${file.replace(process.cwd() + '/', '')}:${line}` })
      }
    }
  }
  return found
}

/** The classes this project defines for itself, as opposed to Tailwind's. */
const OWN_CLASSES = new Set(
  [...CSS.matchAll(/^\.([a-z][a-z0-9-]*)/gm)].map((m) => m[1]!),
)

/**
 * Class names that look like ours rather than Tailwind's: one or two plain
 * lowercase words, no digits, no brackets, no variant prefix. Anything here
 * has to exist in the stylesheet, because nothing else will define it.
 */
const PROJECT_SHAPED = /^(btn|card|option|pill|sheet|scroll|label|num|display|prose|enter|tick|pop)(-[a-z]+)?$/

describe('class names', () => {
  it('defines every project class the components use', () => {
    const missing = classTokens()
      .filter(({ token }) => PROJECT_SHAPED.test(token) && !OWN_CLASSES.has(token))
      .map(({ token, where }) => `${where} — .${token}`)
    // Regression: ISSUE-009 — Exam.tsx carried `pop` on the PASS/FAIL
    // headline and no .pop rule existed, so the entrance never played.
    expect([...new Set(missing)]).toEqual([])
  })

  it('has no opacity modifier on a utility that cannot take one', () => {
    // Regression: ISSUE-008 — `font-semibold/75`. Tailwind's slash modifier
    // applies to colour, not to font-weight, letter-spacing or line-height,
    // so these compile to nothing and fail silently.
    const NO_MODIFIER = /^(font-(?:thin|extralight|light|normal|medium|semibold|bold|extrabold|black)|tracking-[a-z]+|leading-[a-z]+|italic|underline|uppercase|lowercase|capitalize)\/\d+$/
    const offenders = classTokens()
      .filter(({ token }) => NO_MODIFIER.test(token.replace(/^[a-z-]+:/, '')))
      .map(({ token, where }) => `${where} — ${token}`)
    expect(offenders).toEqual([])
  })

  it('gives the small controls a 44px hit area', () => {
    // Regression: ISSUE-013 — measured at 390x844, the settings gear was
    // 36x36, the filter chips 33.5 tall and two text buttons 24 tall. The
    // drawn sizes are deliberate, so the target is grown with a pseudo
    // element instead; deleting these rules silently shrinks it back.
    // Found by /qa on 2026-09-22
    // Report: .gstack/qa-reports/qa-report-series3-2026-09-22.md
    for (const selector of ['.tap::after', '.pill::after']) {
      const rule = new RegExp(`\\${selector.replace('::after', '')}::after\\s*\\{([^}]*)\\}`).exec(CSS)
      expect(rule, `${selector} is not defined`).toBeTruthy()
      const body = rule![1]!
      expect(body, `${selector} width`).toMatch(/width:\s*max\(100%,\s*44px\)/)
      expect(body, `${selector} height`).toMatch(/height:\s*max\(100%,\s*44px\)/)
      expect(body, `${selector} position`).toMatch(/position:\s*absolute/)
    }
  })

  it('finds the classes the stylesheet actually defines, so a pass means something', () => {
    expect(OWN_CLASSES.has('btn')).toBe(true)
    expect(OWN_CLASSES.has('sheet')).toBe(true)
    expect(OWN_CLASSES.has('nonexistent-class')).toBe(false)
  })
})
