import { useMemo, useState } from 'react'
import Icon from './Icon'
import { MEMORIZE_CARDS, MEMORIZE_GROUPS, type MemorizeCard } from '../content/memorize'
import { advance, orderDeck } from '../lib/flashcards'
import { useBackDismiss } from '../lib/history'
import { useStore } from '../state/store'

/**
 * The memory sheet: every fact worth learning cold, listed by group with its
 * answer showing, and a flashcard run over the same facts.
 *
 * The sheet is for reading through; the flashcards are for finding out what
 * you can actually recall. A card's last verdict is what the sheet marks.
 */
export default function Memorize({ onBack }: { onBack: () => void }) {
  const { state } = useStore()
  const [run, setRun] = useState<MemorizeCard[] | null>(null)
  useBackDismiss(Boolean(run), () => setRun(null))

  const unknown = MEMORIZE_CARDS.filter((c) => !state.cards[c.id]?.known)
  const knownCount = MEMORIZE_CARDS.length - unknown.length

  if (run) {
    return (
      <FlashcardRun
        key={run.map((c) => c.id).join()}
        deck={run}
        onRestart={setRun}
        onExit={() => setRun(null)}
      />
    )
  }

  return (
    <div key="memorize" className="scroll flex-1 px-4 pb-8">
      <div className="mx-auto w-full max-w-[620px]">
        <button type="button" onClick={onBack} className="pill mb-4 mt-1">
          <Icon name="back" size={14} /> Sections
        </button>
        <h1 className="display mb-1 text-[30px]">Memorise</h1>
        <p className="mb-5 text-[15px] text-[var(--text-2)]">
          The numbers, formulas and one-line rules the exam asks for directly. Learn these cold;
          the rest of the guide is for understanding.
        </p>

        <div className="card mb-3 px-4 py-3.5">
          <div className="flex items-baseline justify-between">
            <span className="text-[15px] font-semibold">Known</span>
            <span className="num text-[14px] text-[var(--text-2)]">
              {knownCount} of {MEMORIZE_CARDS.length} cards
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-3)]">
            <div
              className="h-full rounded-full transition-[width] duration-500"
              style={{
                width: `${(knownCount / MEMORIZE_CARDS.length) * 100}%`,
                background: 'var(--good)',
              }}
            />
          </div>
        </div>

        <div className="mb-8 grid gap-2">
          {/* Until something is known, "the ones you don't know" is every card,
              and two buttons that do the same thing is a choice with no content. */}
          {unknown.length > 0 && unknown.length < MEMORIZE_CARDS.length ? (
            <button
              type="button"
              onClick={() => setRun(orderDeck(unknown, state.cards))}
              className="btn btn-accent"
            >
              Flashcards: the {unknown.length} you don't know yet
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => setRun(orderDeck(MEMORIZE_CARDS, state.cards))}
            className={
              unknown.length > 0 && unknown.length < MEMORIZE_CARDS.length
                ? 'btn btn-quiet'
                : 'btn btn-accent'
            }
          >
            {knownCount === 0
              ? `Start flashcards: all ${MEMORIZE_CARDS.length}`
              : `Flashcards: all ${MEMORIZE_CARDS.length}`}
          </button>
        </div>

        {MEMORIZE_GROUPS.map((group) => (
          <section key={group.id} className="mb-7">
            <h2 className="display mb-3 text-[21px]">{group.label}</h2>
            <dl className="grid gap-2">
              {MEMORIZE_CARDS.filter((c) => c.group === group.id).map((card) => {
                const record = state.cards[card.id]
                return (
                  <div key={card.id} className="card p-4">
                    <dt className="flex items-start gap-2 text-[15px] font-semibold leading-snug">
                      <span className="flex-1">{card.front}</span>
                      {record ? (
                        <span
                          className="mt-0.5 shrink-0"
                          style={{ color: record.known ? 'var(--good)' : 'var(--bad)' }}
                          title={record.known ? 'Known last time' : 'Missed last time'}
                        >
                          <Icon name={record.known ? 'check' : 'cross'} size={15} strokeWidth={2.6} />
                          <span className="sr-only">
                            {record.known ? 'Known last time' : 'Missed last time'}
                          </span>
                        </span>
                      ) : null}
                    </dt>
                    <dd className="mt-1.5 text-[15px] leading-[1.5] text-[var(--text-2)]">
                      {card.back}
                    </dd>
                  </div>
                )
              })}
            </dl>
          </section>
        ))}
      </div>
    </div>
  )
}

function FlashcardRun({
  deck, onRestart, onExit,
}: {
  deck: MemorizeCard[]
  onRestart: (deck: MemorizeCard[]) => void
  onExit: () => void
}) {
  const { reviewCard } = useStore()
  const [queue, setQueue] = useState(deck)
  const [revealed, setRevealed] = useState(false)
  // Cards missed at least once in this run, in the order they were missed.
  const [missed, setMissed] = useState<MemorizeCard[]>([])
  const groupLabel = useMemo(
    () => new Map(MEMORIZE_GROUPS.map((g) => [g.id, g.label])),
    [],
  )

  const current = queue[0]
  const done = deck.length - new Set(queue.map((c) => c.id)).size

  function answer(known: boolean) {
    if (!current) return
    reviewCard(current.id, known)
    if (!known && !missed.some((c) => c.id === current.id)) setMissed([...missed, current])
    setQueue(advance(queue, known))
    setRevealed(false)
  }

  if (!current) {
    const firstTime = deck.length - missed.length
    return (
      <div key="run-done" className="scroll flex-1 px-4 pb-8">
        <div className="mx-auto w-full max-w-[560px] pt-6 text-center">
          <p className="display text-[30px]">Done</p>
          <p className="mt-2 text-[16px] text-[var(--text-2)]">
            You knew <span className="num font-semibold text-[var(--text)]">{firstTime}</span> of{' '}
            <span className="num">{deck.length}</span> the first time.
          </p>
          <div className="mt-6 grid gap-2">
            {missed.length > 0 ? (
              <button type="button" onClick={() => onRestart(missed)} className="btn btn-accent">
                Go again with the {missed.length} you missed
              </button>
            ) : null}
            <button type="button" onClick={onExit} className="btn btn-quiet">
              Back to the list
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div key="run" className="flex min-h-0 flex-1 flex-col px-4 pb-4">
      <div className="mx-auto flex w-full max-w-[560px] flex-1 flex-col">
        <div className="mb-3 mt-1 flex items-center justify-between">
          <button type="button" onClick={onExit} className="pill">
            <Icon name="back" size={14} /> Memorise
          </button>
          <span className="num text-[14px] text-[var(--text-2)]">
            {done} of {deck.length} done
          </span>
        </div>
        <div className="mb-4 h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-3)]">
          <div
            className="h-full rounded-full transition-[width] duration-300"
            style={{ width: `${(done / deck.length) * 100}%`, background: 'var(--accent)' }}
          />
        </div>

        <button
          type="button"
          onClick={() => setRevealed(true)}
          disabled={revealed}
          aria-label={revealed ? undefined : `${current.front}. Tap to show the answer.`}
          className="card enter flex flex-1 flex-col p-5 text-left"
          key={`${current.id}-${queue.length}`}
        >
          <span className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--text-3)]">
            {groupLabel.get(current.group)}
          </span>
          <span className="mt-3 text-[20px] font-semibold leading-snug">{current.front}</span>
          {revealed ? (
            <span
              className="mt-5 border-t pt-5 text-[17px] leading-[1.55] text-[var(--text)]"
              style={{ borderColor: 'var(--line)' }}
            >
              {current.back}
            </span>
          ) : (
            <span className="mt-auto pt-6 text-[14px] text-[var(--text-3)]">Tap to show the answer</span>
          )}
        </button>

        <div className="mt-4 grid grid-cols-2 gap-2">
          {revealed ? (
            <>
              <button type="button" onClick={() => answer(false)} className="btn btn-bad">
                Again
              </button>
              <button type="button" onClick={() => answer(true)} className="btn btn-good">
                Got it
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setRevealed(true)}
              className="btn btn-accent col-span-2"
            >
              Show answer
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
