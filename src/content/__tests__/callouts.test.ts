import { describe, expect, it } from 'vitest'
import { marked } from 'marked'
import { countCallouts, renderCallouts } from '../callouts'

function render(md: string): string {
  return renderCallouts(marked.parse(md, { async: false }) as string)
}

describe('renderCallouts', () => {
  it('turns a marked blockquote into a gotcha aside with title and body', () => {
    const out = render('> [!GOTCHA] Restore to initial\n> Deposit back to the **initial** level.')
    expect(out).toContain('<aside class="callout callout-gotcha" role="note"')
    expect(out).toContain('<span class="callout-kicker">Gotcha</span>')
    expect(out).toContain('<span class="callout-title">Restore to initial</span>')
    expect(out).toContain('<div class="callout-body"><p>Deposit back to the <strong>initial</strong> level.</p></div>')
    expect(out).not.toContain('<blockquote>')
    expect(out).not.toContain('[!GOTCHA]')
  })

  it('renders a tested call-out without a title', () => {
    const out = render('> [!TESTED]\n> Buy stop above, sell stop below.')
    expect(out).toContain('callout-tested')
    expect(out).toContain('Exam favourite')
    expect(out).not.toContain('callout-title')
    expect(out).toContain('<p>Buy stop above, sell stop below.</p>')
  })

  it('keeps multi-paragraph and list bodies', () => {
    const out = render('> [!GOTCHA] Two things\n> First.\n>\n> - one\n> - two')
    expect(out).toContain('<p>First.</p>')
    expect(out).toContain('<li>one</li>')
  })

  it('drops the empty paragraph a title-only call-out leaves behind', () => {
    const out = render('> [!TESTED] Just a title')
    expect(out).not.toContain('<p></p>')
    expect(out).not.toContain('callout-body')
  })

  it('leaves ordinary blockquotes alone', () => {
    const out = render('> **Basis = Cash − Futures**')
    expect(out).toContain('<blockquote>')
    expect(out).not.toContain('callout')
  })

  it('counts call-outs in markdown source', () => {
    expect(countCallouts('> [!GOTCHA] a\n> b\n\ntext\n\n> [!TESTED]\n> c\n\n> [!GOTCHA] d')).toEqual({
      gotcha: 2,
      tested: 1,
    })
  })
})
