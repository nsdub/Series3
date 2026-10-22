import { useState } from 'react'
import { useStore } from '../state/store'
import { isValidSyncCode, normaliseSyncCode } from '../lib/sync-code'

export default function Settings({ onClose }: { onClose: () => void }) {
  const {
    state, sync, setExamDate, createSyncCode, joinSyncCode, runSync, deleteSyncedCopy, resetProgress,
  } = useStore()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [entry, setEntry] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  const [copied, setCopied] = useState(false)

  async function copyCode() {
    const code = state.syncCode
    if (!code) return
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard access can be refused. The code is on screen either way,
      // so there is nothing to recover from — just do not claim success.
      setCopied(false)
    }
  }

  async function removeSyncedCopy() {
    const failure = await deleteSyncedCopy()
    setDeleteError(failure)
    if (!failure) setConfirmDelete(false)
  }

  async function applyCode() {
    const normalised = normaliseSyncCode(entry)
    if (!normalised) {
      setError('That code is not valid.')
      return
    }
    setError(null)
    setEntry('')
    await joinSyncCode(normalised)
  }

  return (
    <div className="scroll flex-1 px-4 pb-8 pt-[max(14px,env(safe-area-inset-top))]">
      <div className="mx-auto w-full max-w-[560px]">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="display text-[30px]">Settings</h1>
          <button
            type="button"
            onClick={onClose}
            className="pill"
          >
            Done
          </button>
        </div>

        <section className="card mb-3 p-5">
          <h2 className="display text-[21px]">Sync across devices</h2>
          {state.syncCode ? (
            <>
              <div className="my-3 flex items-center gap-2 rounded-2xl bg-[var(--surface-2)] px-4 py-3">
                <span className="num flex-1 text-center text-[24px] font-bold tracking-wide">
                  {state.syncCode}
                </span>
                {/* Fifteen characters is a lot to retype off a phone screen,
                    and erasing progress forgets the code. */}
                <button type="button" onClick={() => void copyCode()} className="pill shrink-0">
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
              <p className="mb-3 text-[14px] leading-snug text-[var(--text-2)]">
                This code is yours. Enter it on your own second device — anyone else who has it
                shares your progress, your score and your misses. Someone else using the app should
                make their own code.
              </p>
              <button type="button" onClick={() => void runSync()} className="btn btn-accent">
                Sync now
              </button>
              <p className="mt-2 text-center text-[13px] font-semibold text-[var(--text-2)]">
                {sync.status === 'syncing' ? 'Syncing…'
                  : sync.status === 'ok'
                    ? `Synced ${state.lastSyncedAt ? new Date(state.lastSyncedAt).toLocaleTimeString() : ''}`
                    : sync.message ?? 'Enter this code on your other device.'}
              </p>
              {confirmDelete ? (
                <div className="mt-4">
                  <p className="mb-3 text-[14px] leading-snug text-[var(--text-2)]">
                    This deletes the copy of your progress stored on the server and stops syncing
                    on this device. Your progress on this device stays. Another device still using
                    this code will upload its own copy again the next time it syncs, so delete
                    there too.
                  </p>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => void removeSyncedCopy()}
                      className="btn btn-bad"
                    >
                      Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => { setConfirmDelete(false); setDeleteError(null) }}
                      className="btn btn-quiet"
                    >
                      Keep
                    </button>
                  </div>
                  {deleteError ? (
                    <p className="mt-2 text-[14px] font-semibold" style={{ color: 'var(--bad)' }}>
                      {deleteError}
                    </p>
                  ) : null}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="tap mt-3 block w-full text-center text-[14px] font-semibold text-[var(--text-3)]"
                >
                  Delete synced copy from the server
                </button>
              )}
            </>
          ) : (
            <>
              <p className="mb-3 mt-1 text-[15px] leading-snug text-[var(--text-2)]">
                Make a code here, enter it on your other device. No account needed.
              </p>
              <button type="button" onClick={createSyncCode} className="btn btn-accent">
                Make a code
              </button>
            </>
          )}

          <div className="mt-4 border-t-2 border-[var(--surface-2)] pt-4">
            <div className="flex gap-2">
              <input
                value={entry}
                onChange={(e) => setEntry(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') void applyCode() }}
                placeholder="Paste a code"
                aria-label="Sync code from another device"
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck={false}
                className="num min-w-0 flex-1 rounded-2xl bg-[var(--surface-2)] px-4 py-3 text-[16px] font-semibold outline-none"
              />
              <button
                type="button"
                onClick={() => void applyCode()}
                disabled={!isValidSyncCode(entry)}
                className="pill shrink-0 px-4"
                style={{ background: 'var(--accent-solid)', color: '#ffffff' }}
              >
                Use
              </button>
            </div>
            {error ? (
              <p className="mt-2 text-[14px] font-semibold" style={{ color: 'var(--bad)' }}>
                {error}
              </p>
            ) : null}
          </div>
        </section>

        <section className="card mb-3 p-5">
          <label htmlFor="exam-date" className="display block text-[21px]">Exam date</label>
          <input
            id="exam-date"
            type="date"
            value={state.examDate}
            onChange={(e) => setExamDate(e.target.value)}
            className="date-input num mt-2 block w-full min-w-0 rounded-2xl bg-[var(--surface-2)] px-4 py-3 text-[16px] font-semibold outline-none"
          />
        </section>

        <section className="card mb-4 p-5">
          {confirmReset ? (
            <>
              <p className="mb-3 text-[14px] leading-snug text-[var(--text-2)]">
                This clears every answer, attempt and reading mark on this device.
                {state.syncCode
                  ? ' It also forgets your sync code, so copy it first if you want to reconnect — your other device keeps its own copy of everything.'
                  : ''}
              </p>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => { resetProgress(); setConfirmReset(false) }}
                  className="btn btn-bad"
                >
                  Erase
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="btn btn-quiet"
                >
                  Keep
                </button>
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="tap text-[15px] font-bold"
              style={{ color: 'var(--bad)' }}
            >
              Erase progress on this device
            </button>
          )}
        </section>

        <p className="mb-3 text-center text-[12px] leading-snug text-[var(--text-3)]">
          Independent study material. Not affiliated with or endorsed by NFA, FINRA or the CFTC.
          No account and no personal details: sync stores only your answers, reading marks and
          exam date under your code.
        </p>
        <p className="mb-2 flex justify-center gap-4 text-[13px] font-semibold">
          <a href="https://series3.vercel.app/privacy/" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent)' }}>
            Privacy policy
          </a>
          <a href="https://series3.vercel.app/support/" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent)' }}>
            Support
          </a>
        </p>
        <p className="num text-center text-[12px] text-[var(--text-3)]">
          Series 3 Exam Prep · v{__APP_VERSION__}
        </p>
      </div>
    </div>
  )
}
