import data from '../../content/memorize.json'

/**
 * The facts worth memorising outright: the numbers, formulas and one-line
 * rules the exam asks for directly, drawn from the guide's call-outs.
 *
 * Every card names the study section it comes from, and a card that states a
 * rule cites it, so the content tests can check it against the fetched rule
 * text the same way they check the question bank.
 */
export interface MemorizeCard {
  id: string
  group: string
  /** The prompt side: a question or a cue. */
  front: string
  /** The answer side. */
  back: string
  /** Slug of the study section the fact comes from. */
  section: string
  citation?: string
}

export interface MemorizeGroup {
  id: string
  label: string
}

export const MEMORIZE_GROUPS: MemorizeGroup[] = data.groups
export const MEMORIZE_CARDS: MemorizeCard[] = data.cards
