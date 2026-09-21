import { useMemo, useState } from 'react'
import { useStore } from '../state/store'
import { isValidSyncCode, normaliseSyncCode } from '../lib/sync-code'
import { isPitUnlocked, MASTERY_THRESHOLD, PITS, volume } from '../lib/game'
import { topicMastery } from '../lib/mastery'
import { scoreAttempt } from '../lib/score'

export default function Settings({ onClose }: { onClose: () => void }) {
  const {
    state, bank, sync, pit, setPit, setExamDate,
    createSyncCode, useSyncCode, runSync, resetProgress,
  } = useStore()
  const [entry, setEntry] = useState('')
  const [entryError, setEntryError] = useState<string | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)

  const unlockContext = useMemo(() => {
    const mastery = topicMastery(state, bank)
    const mastered = [...mastery.values()].filter((m) => m.mastery >= MASTERY_THRESHOLD).length
    const mocksPassed = Object.values(state.attempts)
      .filter((a) => a.finishedAt !== null && scoreAttempt(a, bank).passed).length
    return { answered: volume(state).answered, topicsMastered: mastered, mocksPassed }
  }, [state, bank])

  async function applyCode() {
    const normalised = normaliseSyncCode(entry)
    if (!normalised) {
      setEntryError('That is not a valid code. It is 15 characters, like ABCDE-12345-FGHJK.')
      return
    }
    setEntryError(null)
    setEntry('')
    await useSyncCode(normalised)
  }

  return (
    <div className="scroll flex-1 px-3 py-3">
      <div className="mx-auto max-w-[640px]">
        <div className="mb-3 flex items-center justify-between">
          <h1 className="board text-[30px] leading-none text-[var(--brass)]">Settings</h1>
          <button
            type="button"
            onClick={onClose}
            className="board px-2.5 py-1 text-[16px]"
            style={{ border: '1.5px solid var(--brass)', color: 'var(--brass)' }}
          >
            Done
          </button>
        </div>

        <section className="paper mb-4 px-4 py-4">
          <h2 className="board text-[22px] leading-none text-[var(--ink)]">Carry your progress</h2>
          <p className="mt-2 text-[14px] leading-relaxed text-[var(--ink)]">
            A sync code links this device to your progress. Generate one here, then enter the same
            code on your other device. There is no account and no password — anyone with the code
            can read and write this progress, which is a trade worth making for exam stats and not
            for anything else.
          </p>

          {state.syncCode ? (
            <div className="mt-3">
              <div className="num text-[10px] uppercase tracking-[0.14em] text-[var(--ink-2)]">
                Your code
              </div>
              <div className="num mt-0.5 text-[24px] font-semibold tracking-wide text-[var(--ink)]">
                {state.syncCode}
              </div>
              <div className="mt-2.5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void runSync()}
                  className="board px-3 py-1.5 text-[17px]"
                  style={{ background: 'var(--ink)', color: 'var(--card)' }}
                >
                  Sync now
                </button>
                <span className="num text-[12px] text-[var(--ink-2)]">
                  {sync.status === 'syncing' ? 'Syncing…'
                    : sync.status === 'ok' ? `Synced ${state.lastSyncedAt ? new Date(state.lastSyncedAt).toLocaleTimeString() : ''}`
                    : sync.message ?? ''}
                </span>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={createSyncCode}
              className="board mt-3 w-full py-2.5 text-[19px]"
              style={{ background: 'var(--ink)', color: 'var(--card)' }}
            >
              Generate a code
            </button>
          )}

          <div className="mt-4 border-t pt-3 rule" style={{ borderTopWidth: 1 }}>
            <label className="num block text-[10px] uppercase tracking-[0.14em] text-[var(--ink-2)]">
              Already have a code from another device?
            </label>
            <div className="mt-1.5 flex gap-2">
              <input
                value={entry}
                onChange={(e) => setEntry(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') void applyCode() }}
                placeholder="ABCDE-12345-FGHJK"
                aria-label="Sync code from another device"
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck={false}
                className="num min-w-0 flex-1 border px-2.5 py-2 text-[15px] text-[var(--ink)]"
                style={{
                  borderColor: 'color-mix(in srgb, var(--ink) 30%, transparent)',
                  background: 'var(--card-2)',
                }}
              />
              <button
                type="button"
                onClick={() => void applyCode()}
                disabled={!isValidSyncCode(entry)}
                className="board px-3 py-2 text-[17px] disabled:opacity-40"
                style={{ background: 'var(--ink)', color: 'var(--card)' }}
              >
                Use it
              </button>
            </div>
            {entryError ? (
              <p className="mt-1.5 text-[13px]" style={{ color: 'var(--down)' }}>{entryError}</p>
            ) : null}
          </div>
        </section>

        <section className="mb-4">
          <h2 className="board mb-1.5 text-[22px] text-[var(--brass)]">Choose your pit</h2>
          <div className="paper">
            {PITS.map((p) => {
              const unlocked = isPitUnlocked(p, unlockContext)
              const active = p.id === pit
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => setPit(p.id)}
                  className="flex w-full items-center gap-3 border-b px-3 py-2.5 text-left last:border-b-0 disabled:opacity-45 rule"
                  style={{ borderBottomWidth: 1 }}
                >
                  <span
                    aria-hidden="true"
                    className="h-7 w-7 shrink-0 border"
                    style={{
                      background: PIT_SWATCH[p.id]?.card,
                      borderColor: PIT_SWATCH[p.id]?.accent,
                      borderWidth: 3,
                    }}
                  />
                  <span className="flex-1">
                    <span className="block text-[14px] font-semibold text-[var(--ink)]">
                      {p.name}
                    </span>
                    <span className="block text-[12px] leading-tight text-[var(--ink-2)]">
                      {unlocked ? p.blurb : `Locked · ${p.unlock?.describe}`}
                    </span>
                  </span>
                  {active ? (
                    <span className="num text-[11px] font-semibold" style={{ color: 'var(--up)' }}>
                      in use
                    </span>
                  ) : null}
                </button>
              )
            })}
          </div>
        </section>

        <section className="paper mb-4 px-4 py-3.5">
          <label
            htmlFor="exam-date"
            className="num block text-[10px] uppercase tracking-[0.14em] text-[var(--ink-2)]"
          >
            Exam date
          </label>
          <input
            id="exam-date"
            type="date"
            value={state.examDate}
            onChange={(e) => setExamDate(e.target.value)}
            className="num mt-1.5 border px-2.5 py-2 text-[15px] text-[var(--ink)]"
            style={{
              borderColor: 'color-mix(in srgb, var(--ink) 30%, transparent)',
              background: 'var(--card-2)',
            }}
          />
        </section>

        <section className="paper mb-6 px-4 py-3.5">
          <h2 className="board text-[20px] leading-none text-[var(--ink)]">Clear progress</h2>
          <p className="mt-1.5 text-[13.5px] leading-snug text-[var(--ink-2)]">
            Deletes every answer and exam attempt on this device. If a sync code is set, the next
            sync will pull the record back from the server.
          </p>
          {confirmReset ? (
            <div className="mt-2.5 flex gap-2">
              <button
                type="button"
                onClick={() => { resetProgress(); setConfirmReset(false) }}
                className="board flex-1 py-2 text-[17px]"
                style={{ background: 'var(--down)', color: 'var(--card)' }}
              >
                Yes, clear it
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="board flex-1 py-2 text-[17px]"
                style={{ border: '1.5px solid color-mix(in srgb, var(--ink) 34%, transparent)' }}
              >
                Keep it
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="board mt-2.5 px-3 py-1.5 text-[16px]"
              style={{ border: `1.5px solid var(--down)`, color: 'var(--down)' }}
            >
              Clear progress
            </button>
          )}
        </section>
      </div>
    </div>
  )
}

/** Swatches for the pit picker, so a locked floor still shows what it looks like. */
const PIT_SWATCH: Record<string, { card: string; accent: string }> = {
  outcry: { card: '#e8dfc8', accent: '#c2342a' },
  terminal: { card: '#0f1410', accent: '#ffb000' },
  elevator: { card: '#f0e3c0', accent: '#a8342b' },
  vault: { card: '#e6e1d6', accent: '#d4af52' },
  crude: { card: '#1a1a1e', accent: '#e8622c' },
}
