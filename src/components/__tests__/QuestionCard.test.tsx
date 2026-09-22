// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import QuestionCard from '../QuestionCard'
import type { Question } from '../../lib/types'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const QUESTION: Question = {
  id: 'geom-1',
  part: 'regulations',
  topic: 'reg.registration',
  format: 'mc',
  prompt: 'Which registration category files Form 1-FR?',
  options: ['First option', 'Second option', 'Third option', 'Fourth option'],
  // The last option, which is the one the sheet covers on a phone.
  answer: 3,
  explanation: 'An explanation long enough to be substantive for the reader.',
  citation: 'CFTC Regulation 1.10',
  difficulty: 2,
}

const CARD_BOTTOM = 600
const SHEET_HEIGHT = 300
const ANSWER_BOTTOM = 400

/**
 * jsdom has no layout, so the geometry that makes this bug real is supplied
 * here: a 600px-tall card, a 300px sheet resting against its bottom, and the
 * correct option ending at y=400 — 112px below where the sheet will settle.
 *
 * The sheet's own rect is reported from *below the card*, which is what a real
 * browser reports while the `rise` keyframe is still at translateY(101%).
 * Reading that rect is what made an earlier attempt at this fix measure a
 * negative overhang and never scroll at all.
 */
function stubGeometry(lowOptionText = 'Fourth option') {
  const rect = (top: number, bottom: number) =>
    ({
      top, bottom, left: 0, right: 390, width: 390, height: bottom - top,
      x: 0, y: top, toJSON: () => ({}),
    }) as DOMRect

  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: Element,
  ) {
    if (this.classList.contains('sheet')) {
      return rect(CARD_BOTTOM + 3, CARD_BOTTOM + 3 + SHEET_HEIGHT)
    }
    if (this.classList.contains('relative')) return rect(0, CARD_BOTTOM)
    if (this.classList.contains('option')) {
      // Keyed by text, not by position: the options are shuffled on every
      // render, so an index-based stub silently drifts onto the wrong button.
      return this.textContent?.includes(lowOptionText)
        ? rect(ANSWER_BOTTOM - 80, ANSWER_BOTTOM)
        : rect(0, 80)
    }
    return rect(0, 0)
  })

  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
    configurable: true,
    get(this: HTMLElement) {
      return this.classList.contains('sheet') ? SHEET_HEIGHT : 0
    },
  })
  Object.defineProperty(Element.prototype, 'scrollHeight', {
    configurable: true,
    get(this: Element) { return this.classList.contains('scroll') ? 1200 : 0 },
  })
  Object.defineProperty(Element.prototype, 'clientHeight', {
    configurable: true,
    get(this: Element) { return this.classList.contains('scroll') ? CARD_BOTTOM : 0 },
  })

  // jsdom's scrollTop setter is a no-op, since nothing has a layout box. A
  // real accessor makes the value the component writes observable.
  const scrolled = new WeakMap<Element, number>()
  Object.defineProperty(Element.prototype, 'scrollTop', {
    configurable: true,
    get(this: Element) { return scrolled.get(this) ?? 0 },
    set(this: Element, value: number) { scrolled.set(this, value) },
  })
}

async function answerFirstOption() {
  const user = userEvent.setup()
  const group = screen.getByRole('group', { name: /answer options/i })
  await user.click(within(group).getAllByRole('button')[0]!)
}

describe('QuestionCard', () => {
  // Regression: ISSUE-003 — the verdict sheet covered the correct answer
  // Found by /qa on 2026-09-22
  // Report: .gstack/qa-reports/qa-report-series3-2026-09-22.md
  it('scrolls the correct answer clear of the verdict sheet', async () => {
    stubGeometry()
    render(<QuestionCard question={QUESTION} onAnswer={() => {}} onNext={() => {}} />)

    const scroller = document.querySelector('.scroll')!
    expect(scroller.scrollTop).toBe(0)

    await answerFirstOption()

    // The sheet comes to rest at CARD_BOTTOM - SHEET_HEIGHT = 300, and the
    // answer ends at 400, so 112px has to move to clear it with a 12px gap.
    expect(scroller.scrollTop).toBe(ANSWER_BOTTOM - ((CARD_BOTTOM - SHEET_HEIGHT) - 12))
  })

  it('leaves the page still when the answer is already clear of the sheet', async () => {
    // "Fourth option" is still the one down by the sheet, but it is no longer
    // the answer: the correct one sits high on the card and needs no move.
    stubGeometry()
    render(
      <QuestionCard question={{ ...QUESTION, answer: 0 }} onAnswer={() => {}} onNext={() => {}} />,
    )

    await answerFirstOption()

    expect(document.querySelector('.scroll')!.scrollTop).toBe(0)
  })

  it('pads the scroll region by the height of the sheet once revealed', async () => {
    stubGeometry()
    render(<QuestionCard question={QUESTION} onAnswer={() => {}} onNext={() => {}} />)

    const inner = document.querySelector('.scroll')!.firstElementChild as HTMLElement
    expect(inner.style.paddingBottom).toBe('')

    await answerFirstOption()

    expect(inner.style.paddingBottom).toBe(`${SHEET_HEIGHT + 24}px`)
  })
})
