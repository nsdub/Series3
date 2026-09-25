import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import Icon from '../components/Icon'
import { useBackDismiss } from '../lib/history'
import SectionQuiz from '../components/SectionQuiz'
import Memorize from '../components/Memorize'
import { MEMORIZE_CARDS } from '../content/memorize'
import { marked } from 'marked'
import { STUDY, STUDY_PART_LABEL, type StudyPart, type StudySection } from '../content/study'
import { GLOSSARY, GLOSSARY_KEYS, annotateHtml } from '../content/glossary'
import { renderCallouts } from '../content/callouts'
import { TERMS, TERM_KEYS, annotateTerms } from '../content/terms'
import { SIGNAL_COLOUR, topicMastery, topicSignal } from '../lib/mastery'
import { useStore } from '../state/store'

export default function Learn() {
  const { state, bank, markRead, markUnread } = useStore()
  const [open, setOpen] = useState<StudySection | null>(null)
  const mastery = useMemo(() => topicMastery(state, bank), [state, bank])
  const html = useMemo(
    () =>
      open
        ? annotateHtml(annotateTerms(renderCallouts(marked.parse(open.body, { async: false }) as string)))
        : '',
    [open],
  )
  const [glossaryOpen, setGlossaryOpen] = useState(false)
  const [memorizeOpen, setMemorizeOpen] = useState(false)
  const [quizzing, setQuizzing] = useState(false)
  // A callback ref rather than a plain one: the sentinel is a different DOM
  // node every time the reader is rebuilt (returning from the quiz, say), and
  // an effect keyed only on the slug went on observing the detached original.
  const [endNode, setEndNode] = useState<HTMLDivElement | null>(null)
  const [reachedEnd, setReachedEnd] = useState(false)

  /**
   * Where the reader was when they left for the quiz.
   *
   * The reader and the quiz are keyed separately, so the reader is rebuilt on
   * the way back and starts at the top — which on a five-thousand-pixel
   * section means losing the place you were reading from, and the quiz button
   * is at the very bottom, so that is always where you left from.
   *
   * Only the quiz round trip is remembered. Closing the section clears it, so
   * opening a section still starts at its title.
   */
  const readerRef = useRef<HTMLDivElement>(null)
  const quizReturn = useRef<{ slug: string; top: number } | null>(null)
  const [dwelled, setDwelled] = useState(false)

  const openSlug = open?.slug ?? null

  /**
   * Reading needs two signals, because either alone lies.
   *
   * Reaching the end alone marks a short section read the instant it opens,
   * since its end is already on screen — which is exactly what happened.
   * Time alone marks a section read for being left open in a background tab.
   * Requiring both means the reader got to the bottom and spent long enough
   * to have plausibly read it on the way.
   */
  const minimumDwellMs = useMemo(() => {
    if (!open) return 0
    const words = open.body.split(/\s+/).length
    // 600 wpm is faster than almost anyone reads, so this is a floor that a
    // genuine skim clears and an accidental open does not.
    return Math.min(180_000, Math.max(12_000, (words / 600) * 60_000))
  }, [open])

  useEffect(() => {
    if (!openSlug) return
    setReachedEnd(false)
    setDwelled(false)
    const timer = window.setTimeout(() => setDwelled(true), minimumDwellMs)
    return () => window.clearTimeout(timer)
  }, [openSlug, minimumDwellMs])

  useEffect(() => {
    if (!openSlug || !endNode) return
    // Without the API there is no automatic mark; the button below still works.
    if (typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      (entries) => { if (entries.some((e) => e.isIntersecting)) setReachedEnd(true) },
      { threshold: 1 },
    )
    observer.observe(endNode)
    return () => observer.disconnect()
  }, [openSlug, endNode])

  useEffect(() => {
    if (openSlug && reachedEnd && dwelled) markRead(openSlug)
  }, [openSlug, reachedEnd, dwelled, markRead])

  useLayoutEffect(() => {
    if (!open || quizzing) return
    const saved = quizReturn.current
    quizReturn.current = null
    if (!saved || saved.slug !== open.slug) return
    if (readerRef.current) readerRef.current.scrollTop = saved.top
  }, [open, quizzing])

  function startQuiz() {
    quizReturn.current = readerRef.current
      ? { slug: open!.slug, top: readerRef.current.scrollTop }
      : null
    setQuizzing(true)
  }

  function closeSection() {
    quizReturn.current = null
    setOpen(null)
  }

  const readCount = STUDY.filter((s) => state.readSections[s.slug]).length
  const proseRef = useRef<HTMLDivElement>(null)

  // Acronyms and terms of art share one reveal: tapping one opens it and
  // closes whichever other was open, so only one definition shows at a time.
  const REVEALABLE = 'abbr[data-acronym], strong[data-def]'
  const toggleAcronym = useCallback((target: Element) => {
    const container = proseRef.current
    if (!container) return
    const wasOpen = target.getAttribute('data-open') === 'true'
    container.querySelectorAll('[data-open="true"]').forEach((node) => {
      node.removeAttribute('data-open')
    })
    if (!wasOpen) target.setAttribute('data-open', 'true')
  }, [])

  useEffect(() => {
    const container = proseRef.current
    if (!container) return
    const onClick = (event: Event) => {
      const target = (event.target as HTMLElement).closest(REVEALABLE)
      if (target) toggleAcronym(target)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Enter' && event.key !== ' ') return
      const target = (event.target as HTMLElement).closest(REVEALABLE)
      if (target) {
        event.preventDefault()
        toggleAcronym(target)
      }
    }
    container.addEventListener('click', onClick)
    container.addEventListener('keydown', onKey as EventListener)
    return () => {
      container.removeEventListener('click', onClick)
      container.removeEventListener('keydown', onKey as EventListener)
    }
  }, [html, toggleAcronym])

  // The device back button closes the reader and the glossary rather than
  // walking out of the app.
  useBackDismiss(Boolean(open), closeSection)
  useBackDismiss(quizzing, () => setQuizzing(false))
  useBackDismiss(glossaryOpen, () => setGlossaryOpen(false))
  useBackDismiss(memorizeOpen, () => setMemorizeOpen(false))

  if (open && quizzing) {
    return (
      <div key="quiz" className="flex min-h-0 flex-1 flex-col overflow-hidden pt-1">
        <button
          type="button"
          onClick={() => setQuizzing(false)}
          className="pill mx-4 mb-3 self-start"
        >
          <Icon name="back" size={14} /> {open.title}
        </button>
        <SectionQuiz
          slug={open.slug}
          topics={open.topics}
          onDone={() => {
            // A finished quiz is the end of the section, so it returns to the
            // list rather than to the bottom of the section just read.
            setQuizzing(false)
            closeSection()
          }}
        />
      </div>
    )
  }

  if (memorizeOpen) return <Memorize onBack={() => setMemorizeOpen(false)} />

  if (glossaryOpen) {
    return (
      <div key="glossary" className="scroll flex-1 px-4 pb-8">
        <div className="mx-auto w-full max-w-[620px]">
          <button
            type="button"
            onClick={() => setGlossaryOpen(false)}
            className="pill mb-4 mt-1"
          >
            <Icon name="back" size={14} /> Sections
          </button>
          <h1 className="display mb-1 text-[30px]">Glossary</h1>
          <p className="mb-5 text-[15px] text-[var(--text-2)]">
            Every abbreviation used in the questions and the guide, and the guide's terms of art.
          </p>
          <h2 className="display mb-3 text-[21px]">Abbreviations</h2>
          <dl className="grid gap-2">
            {GLOSSARY_KEYS.map((key) => (
              <div key={key} className="card p-4">
                <dt className="flex items-baseline gap-2">
                  <span className="text-[16px] font-semibold">{key}</span>
                  <span className="text-[15px] text-[var(--text-2)]">{GLOSSARY[key]!.term}</span>
                </dt>
                <dd className="mt-1 text-[14px] leading-[1.5] text-[var(--text-3)]">
                  {GLOSSARY[key]!.meaning}
                </dd>
              </div>
            ))}
          </dl>
          <h2 className="display mb-1 mt-8 text-[21px]">Terms of art</h2>
          <p className="mb-3 text-[15px] text-[var(--text-2)]">
            Bold words in the guide. Tap one while reading to see its definition in place.
          </p>
          <dl className="grid gap-2">
            {TERM_KEYS.map((key) => (
              <div key={key} className="card p-4">
                <dt className="text-[16px] font-semibold">{key}</dt>
                <dd className="mt-1 text-[14px] leading-[1.5] text-[var(--text-3)]">
                  {TERMS[key]}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    )
  }

  if (open) {
    return (
      <div key={`reader-${open.slug}`} ref={readerRef} className="scroll flex-1 px-4 pb-8">
        <div className="mx-auto w-full max-w-[620px]">
          <button type="button" onClick={closeSection} className="pill mb-4 mt-1">
            <Icon name="back" size={14} /> Sections
          </button>
          <div className="card p-5">
            {/* Repository-authored markdown, bundled at build time. */}
            <div ref={proseRef} className="prose" dangerouslySetInnerHTML={{ __html: html }} />
            <div ref={setEndNode} aria-hidden="true" className="h-px" />
            {/* A general section tests nothing, so it offers no quiz. */}
            {open.topics.length > 0 ? (
              <div className="mt-8 border-t pt-6" style={{ borderColor: 'var(--line)' }}>
                <p className="display mb-1 text-[21px]">Check yourself</p>
                <p className="mb-4 text-[15px] text-[var(--text-2)]">
                  Five questions on this section. They count toward your score and your misses.
                </p>
                <button type="button" onClick={startQuiz} className="btn btn-accent mb-5">
                  Start the quiz
                </button>
              </div>
            ) : (
              <div className="mt-8" />
            )}

            <div className="border-t pt-5" style={{ borderColor: 'var(--line)' }}>
              {state.readSections[open.slug] ? (
                <button
                  type="button"
                  onClick={() => markUnread(open.slug)}
                  className="tap flex items-center gap-2 text-[15px] font-medium"
                  style={{ color: 'var(--good)' }}
                >
                  <Icon name="check" size={16} strokeWidth={2.6} />
                  Read — tap to unmark
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => markRead(open.slug)}
                  className="btn btn-quiet"
                >
                  Mark as read
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    )
  }

  /*
    Each view carries its own key so React builds it a new scroll container.
    Without them the list, the reader and the glossary shared one DOM node and
    so shared its scrollTop: opening a section from halfway down the list
    dropped the reader into the middle of the article, mid-sentence, with the
    title and the back control already scrolled past. Twelve of the 23 sections
    sit below the fold on a phone, so this was the normal case.
  */
  return (
    <div key="list" className="scroll flex-1 px-4 pb-8">
      <div className="mx-auto w-full max-w-[560px]">
        <div className="card mb-3 px-4 py-3.5">
          <div className="flex items-baseline justify-between">
            <span className="text-[15px] font-semibold">Reading</span>
            <span className="num text-[14px] text-[var(--text-2)]">
              {readCount} of {STUDY.length} sections
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-3)]">
            <div
              className="h-full rounded-full transition-[width] duration-500"
              style={{ width: `${(readCount / STUDY.length) * 100}%`, background: 'var(--good)' }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => setMemorizeOpen(true)}
          className="card mb-2 flex w-full items-center gap-3 px-4 py-3.5 text-left"
        >
          <span className="flex-1">
            <span className="block text-[15px] font-semibold">Memorise</span>
            <span className="block text-[13px] text-[var(--text-3)]">
              {MEMORIZE_CARDS.filter((c) => state.cards[c.id]?.known).length} of{' '}
              {MEMORIZE_CARDS.length} must-know facts known, with flashcards
            </span>
          </span>
          <span className="text-[var(--text-3)]">
            <Icon name="back" size={16} className="rotate-180" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => setGlossaryOpen(true)}
          className="card mb-6 flex w-full items-center gap-3 px-4 py-3.5 text-left"
        >
          <span className="flex-1">
            <span className="block text-[15px] font-semibold">Glossary</span>
            <span className="block text-[13px] text-[var(--text-3)]">
              {GLOSSARY_KEYS.length} abbreviations and {TERM_KEYS.length} terms, defined
            </span>
          </span>
          <span className="text-[var(--text-3)]">
            <Icon name="back" size={16} className="rotate-180" />
          </span>
        </button>

        {(['general', 'regulations', 'market'] as StudyPart[]).map((part) => (
          <section key={part} className="mb-6">
            <h2 className="display mb-3 text-[21px]">{STUDY_PART_LABEL[part]}</h2>
            <div className="grid gap-2">
              {STUDY.filter((s) => s.part === part).map((section, index) => {
                // Combine the section's topics into one record, then read it
                // the way a person would: what you got, out of what you tried.
                const combined = section.topics
                  .map((t) => mastery.get(t))
                  .filter((a): a is NonNullable<typeof a> => Boolean(a))
                  .reduce(
                    (acc, a) => ({
                      ...acc,
                      seen: acc.seen + a.seen,
                      correct: acc.correct + a.correct,
                    }),
                    { seen: 0, correct: 0 } as { seen: number; correct: number },
                  )
                const signal = topicSignal(combined)
                return (
                  <button
                    key={section.slug}
                    type="button"
                    onClick={() => setOpen(section)}
                    className="card flex items-center gap-3 px-4 py-3 text-left"
                  >
                    <span
                      aria-hidden="true"
                      className="grid h-5 w-5 shrink-0 place-items-center rounded-full"
                      style={{
                        background: state.readSections[section.slug] ? 'var(--good)' : 'transparent',
                        border: state.readSections[section.slug]
                          ? 'none'
                          : '1.5px solid var(--line-strong)',
                        color: '#05291b',
                      }}
                    >
                      {state.readSections[section.slug] ? (
                        <Icon name="check" size={12} strokeWidth={3} />
                      ) : null}
                    </span>
                    {part !== 'general' ? (
                      <span className="num w-5 shrink-0 text-[13px] text-[var(--text-3)]" aria-hidden="true">
                        {index + 1}
                      </span>
                    ) : null}
                    <span className="flex-1 text-[15px] font-semibold leading-tight">
                      {section.title}
                      <span className="sr-only">
                        {state.readSections[section.slug] ? ' — read' : ' — not read yet'}
                      </span>
                    </span>
                    {combined.seen > 0 ? (
                      <span
                        className="num text-[14px] font-semibold"
                        style={{ color: SIGNAL_COLOUR[signal.tone] }}
                        title="Questions you have answered correctly on this section"
                      >
                        {signal.label}
                      </span>
                    ) : null}
                  </button>
                )
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
