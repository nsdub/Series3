import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { readdirSync, statSync } from 'node:fs'

/**
 * Contrast audit over the whole interface.
 *
 * This exists because of a specific failure. When the design was rebuilt the
 * tokens were remapped mechanically — `var(--ink)` became `var(--text)` — and
 * the replace inverted the meaning: `--ink` had been dark type on a white
 * chip, while `--text` is near-white on a dark ground. The Settings "Done"
 * button came out white-on-white at 1.13:1, and two others went with it.
 *
 * Eyeballing did not catch it. Measuring does.
 */

const CSS = readFileSync(join(process.cwd(), 'src/styles/app.css'), 'utf8')

const TOKENS: Record<string, string> = Object.fromEntries(
  [...CSS.matchAll(/(--[a-z0-9-]+):\s*(#[0-9a-fA-F]{3,8}|rgba?\([^)]*\))\s*;/g)]
    .map((m) => [m[1]!, m[2]!]),
)

type RGB = [number, number, number]

function toRgb(value: string): RGB | null {
  const v = value.trim()
  if (v === '#fff' || v === '#ffffff' || v === 'white') return [255, 255, 255]
  if (v === '#000' || v === '#000000' || v === 'black') return [0, 0, 0]
  if (v.startsWith('#')) {
    let h = v.slice(1)
    if (h.length === 3) h = [...h].map((c) => c + c).join('')
    if (h.length >= 6) {
      return [
        parseInt(h.slice(0, 2), 16),
        parseInt(h.slice(2, 4), 16),
        parseInt(h.slice(4, 6), 16),
      ]
    }
  }
  const m = /rgba?\(([^)]*)\)/.exec(v)
  if (m) {
    const parts = m[1]!.split(',').map((p) => Number(p.trim()))
    if (parts.length >= 3 && parts.slice(0, 3).every((n) => Number.isFinite(n))) {
      return [parts[0]!, parts[1]!, parts[2]!]
    }
  }
  return null
}

function resolve(value: string | undefined, depth = 0): RGB | null {
  if (!value || depth > 4) return null
  const m = /^var\((--[a-z0-9-]+)\)$/.exec(value.trim())
  if (m) return resolve(TOKENS[m[1]!], depth + 1)
  return toRgb(value)
}

function luminance([r, g, b]: RGB): number {
  const ch = (c: number) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b)
}

function contrast(a: RGB, b: RGB): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}

function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) {
      if (entry !== '__tests__') sourceFiles(full, out)
    } else if (/\.tsx?$/.test(entry)) {
      out.push(full)
    }
  }
  return out
}

/** WCAG AA for normal-size text. Nothing in this interface is large enough to use 3:1. */
const AA = 4.5

interface Pair { where: string; ratio: number; bg: string; fg: string }

/**
 * Every colour an expression can evaluate to.
 *
 * A style value is often a ternary — `result.passed ? 'var(--good)' :
 * 'var(--bad)'` — and an earlier version of this scan tried to resolve the
 * whole expression as one colour, failed, and skipped the pair entirely. That
 * is how the exam's PASS/FAIL badge shipped as white on green at 1.77:1. Both
 * branches are real, so both are checked, against every branch of the other
 * side.
 */
function colourLiterals(expression: string): Literal[] {
  const out: Literal[] = []
  for (const token of expression.matchAll(/var\(--[a-z0-9-]+\)|#[0-9a-fA-F]{3,8}\b/g)) {
    const rgb = resolve(token[0]!)
    if (rgb) out.push({ source: token[0]!, rgb })
  }
  return out
}

type Literal = { source: string; rgb: RGB }

/**
 * Which background goes with which foreground.
 *
 * Two ternaries on the same condition are correlated — a green chip takes the
 * dark-green ink and the grey chip takes the grey ink — so pairing them off
 * positionally is the honest reading. Cross-multiplying instead invents
 * combinations the code cannot produce and reports them as failures. When the
 * sides are different lengths, as when one is a plain colour, every pairing is
 * real and all of them are checked.
 */
function pairUp(backgrounds: Literal[], foregrounds: Literal[]): [Literal, Literal][] {
  if (backgrounds.length === foregrounds.length && backgrounds.length > 1) {
    return backgrounds.map((bg, i) => [bg, foregrounds[i]!])
  }
  return backgrounds.flatMap((bg) => foregrounds.map((fg): [Literal, Literal] => [bg, fg]))
}

function lowContrastPairs(): Pair[] {
  const found: Pair[] = []

  for (const file of sourceFiles(join(process.cwd(), 'src'))) {
    const text = readFileSync(file, 'utf8')
    for (const match of text.matchAll(/style=\{\{(.*?)\}\}/gs)) {
      const block = match[1]!
      const bg = /background(?:Color)?:\s*([^,\n}]+)/.exec(block)
      const fg = /(?<!background)\bcolor:\s*([^,\n}]+)/.exec(block)
      if (!bg || !fg) continue
      const line = text.slice(0, match.index).split('\n').length
      for (const [bgValue, fgValue] of pairUp(colourLiterals(bg[1]!), colourLiterals(fg[1]!))) {
        const ratio = contrast(bgValue.rgb, fgValue.rgb)
        if (ratio < AA) {
          found.push({
            where: `${file.replace(process.cwd() + '/', '')}:${line}`,
            ratio: Math.round(ratio * 100) / 100,
            bg: bgValue.source,
            fg: fgValue.source,
          })
        }
      }
    }
  }

  // CSS rules that set both, which is where the primary button's failure lived.
  for (const rule of CSS.matchAll(/\.([a-z-]+)\s*\{([^}]*)\}/g)) {
    const body = rule[2]!
    const bg = /background(?:-color)?:\s*([^;]+);/.exec(body)
    const fg = /(?<!-)\bcolor:\s*([^;]+);/.exec(body)
    if (!bg || !fg) continue
    const bgRgb = resolve(bg[1]!.trim())
    const fgRgb = resolve(fg[1]!.trim())
    if (!bgRgb || !fgRgb) continue
    const ratio = contrast(bgRgb, fgRgb)
    if (ratio < AA) {
      found.push({
        where: `app.css .${rule[1]}`,
        ratio: Math.round(ratio * 100) / 100,
        bg: bg[1]!.trim(),
        fg: fg[1]!.trim(),
      })
    }
  }

  return found
}

describe('colour contrast', () => {
  it('has no text below the WCAG AA threshold against its own background', () => {
    const failures = lowContrastPairs().map(
      (p) => `${p.where} — ${p.ratio}:1 (bg ${p.bg}, fg ${p.fg})`,
    )
    expect(failures).toEqual([])
  })

  it('measures a known-bad pair correctly, so a pass means something', () => {
    // White on white, the exact bug this suite was written for.
    expect(contrast([255, 255, 255], [242, 240, 247])).toBeLessThan(1.2)
    // Black on white, the maximum.
    expect(contrast([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 0)
  })

  /**
   * Every colour the interface sets type in, against every ground it can land
   * on.
   *
   * The pair-based scan above only sees a foreground and a background written
   * together — in one inline style block, or in one CSS rule. A token used as
   * `color` against whatever surface happens to be underneath is invisible to
   * it, which is how --text-3 shipped at 3.83:1 on the page ground and 3.04:1
   * on a raised card while the suite stayed green.
   */
  const TEXT_TOKENS = ['--text', '--text-2', '--text-3', '--accent', '--good', '--bad', '--warm']
  const SURFACE_TOKENS = ['--bg', '--surface-1', '--surface-2', '--surface-3']

  it('has a text token and a surface token listed for every one defined', () => {
    const defined = Object.keys(TOKENS)
    const missingText = defined.filter(
      (t) => /^--(text|accent|good|bad|warm)(-[0-9]+)?$/.test(t)
        && !TEXT_TOKENS.includes(t)
        && t !== '--accent-solid',
    )
    const missingSurface = defined.filter(
      (t) => /^--(bg|surface-[0-9]+)$/.test(t) && !SURFACE_TOKENS.includes(t),
    )
    // A new token has to be classified deliberately, or it escapes the sweep.
    expect({ missingText, missingSurface }).toEqual({ missingText: [], missingSurface: [] })
  })

  it('keeps every text colour above AA on every surface it can sit on', () => {
    const failures: string[] = []
    for (const text of TEXT_TOKENS) {
      const fg = resolve(`var(${text})`)
      expect(fg, `${text} is not defined`).toBeTruthy()
      for (const surface of SURFACE_TOKENS) {
        const bg = resolve(`var(${surface})`)!
        const ratio = contrast(fg!, bg)
        if (ratio < AA) {
          failures.push(`${text} on ${surface} — ${Math.round(ratio * 100) / 100}:1`)
        }
      }
    }
    expect(failures).toEqual([])
  })

  /**
   * Accent type on the accent wash — the update banner's only control.
   *
   * The wash is translucent, so what the eye reads is the wash composited
   * over whatever is beneath. The banner is a direct child of the app shell,
   * and the other two uses of the wash (a picked option, a pressed pill) set
   * their type in --text rather than --accent, so the grounds that matter for
   * accent-on-wash are the page and a card.
   */
  const WASH_GROUNDS = ['--bg', '--surface-1']

  it('keeps accent text legible on the accent wash it is used over', () => {
    const wash = /--accent-wash:\s*rgba\(([^)]*)\)/.exec(CSS)
    expect(wash).toBeTruthy()
    const [r, g, b, a] = wash![1]!.split(',').map((n) => Number(n.trim())) as
      [number, number, number, number]

    for (const surface of WASH_GROUNDS) {
      const under = resolve(`var(${surface})`)!
      const composited: RGB = [
        r * a + under[0] * (1 - a),
        g * a + under[1] * (1 - a),
        b * a + under[2] * (1 - a),
      ]
      expect(
        contrast(resolve('var(--accent)')!, composited),
        `--accent on --accent-wash over ${surface}`,
      ).toBeGreaterThanOrEqual(AA)
    }
  })

  it('keeps the accent usable in both roles', () => {
    const accent = resolve('var(--accent)')!
    const solid = resolve('var(--accent-solid)')!
    const bg = resolve('var(--bg)')!
    // As text or a border on the dark ground.
    expect(contrast(accent, bg)).toBeGreaterThanOrEqual(4.5)
    // As a filled surface under white text.
    expect(contrast(solid, [255, 255, 255])).toBeGreaterThanOrEqual(4.5)
  })
})
