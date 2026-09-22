// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render } from '@testing-library/react'
import { emptyState } from '../../lib/merge'
import type { AppState } from '../../lib/types'

const syncNow = vi.fn(async (state: AppState) => ({
  status: 'ok' as const,
  serverState: state,
}))

vi.mock('../sync', () => ({ syncNow: (s: AppState) => syncNow(s) }))
vi.mock('../db', () => ({
  loadState: async () => ({ ...emptyState('2026-10-07'), syncCode: 'ABCDE-12345-FGHJK' }),
  saveState: async () => undefined,
}))
vi.mock('../../content', () => ({
  BANK: [{
    id: 'q1', part: 'market', topic: 'mk.margin', format: 'mc',
    prompt: 'x'.repeat(20), options: ['a', 'b', 'c'], answer: 0,
    explanation: 'y'.repeat(50), citation: 'test', difficulty: 2,
  }],
}))

const { StoreProvider, useStore } = await import('../store')

let store: ReturnType<typeof useStore> | null = null
function Probe() {
  store = useStore()
  return null
}

async function mount() {
  render(<StoreProvider><Probe /></StoreProvider>)
  // Let the initial load and its sync settle.
  await act(async () => { await Promise.resolve(); await Promise.resolve() })
  await act(async () => { await vi.advanceTimersByTimeAsync(50) })
  syncNow.mockClear()
}

beforeEach(() => { vi.useFakeTimers(); store = null })
afterEach(() => { cleanup(); vi.useRealTimers(); syncNow.mockClear() })

describe('automatic sync', () => {
  /**
   * The bug this pins: sync fired only on mount, focus and reconnect, so
   * answering questions and then switching devices pushed nothing. The first
   * device had pulled once and never pushed again.
   */
  it('pushes shortly after an answer, with no focus event', async () => {
    await mount()
    const question = store!.bank[0]!

    await act(async () => { store!.answer(question, true, 50) })
    expect(syncNow).not.toHaveBeenCalled()

    await act(async () => { await vi.advanceTimersByTimeAsync(5000) })
    expect(syncNow).toHaveBeenCalledTimes(1)
  })

  it('coalesces a run of answers into one request', async () => {
    await mount()
    const question = store!.bank[0]!

    for (let i = 0; i < 8; i++) {
      await act(async () => { store!.answer(question, true, 50) })
      await act(async () => { await vi.advanceTimersByTimeAsync(500) })
    }
    expect(syncNow).not.toHaveBeenCalled()

    await act(async () => { await vi.advanceTimersByTimeAsync(5000) })
    expect(syncNow).toHaveBeenCalledTimes(1)
  })

  /**
   * The invariant that keeps this from running forever: a completed sync
   * replaces state, and if that counted as a change it would schedule another.
   */
  it('settles instead of syncing in a loop', async () => {
    await mount()
    const question = store!.bank[0]!

    await act(async () => { store!.answer(question, true, 50) })
    await act(async () => { await vi.advanceTimersByTimeAsync(5000) })
    expect(syncNow).toHaveBeenCalledTimes(1)

    await act(async () => { await vi.advanceTimersByTimeAsync(60_000) })
    expect(syncNow).toHaveBeenCalledTimes(1)
  })

  it('pushes again when more work is done after a sync', async () => {
    await mount()
    const question = store!.bank[0]!

    await act(async () => { store!.answer(question, true, 50) })
    await act(async () => { await vi.advanceTimersByTimeAsync(5000) })
    expect(syncNow).toHaveBeenCalledTimes(1)

    await act(async () => { store!.answer(question, false, 0) })
    await act(async () => { await vi.advanceTimersByTimeAsync(5000) })
    expect(syncNow).toHaveBeenCalledTimes(2)
  })

  it('pushes when the app is backgrounded, which is when a phone is locked', async () => {
    await mount()
    const question = store!.bank[0]!

    await act(async () => { store!.answer(question, true, 50) })
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true })
    await act(async () => { document.dispatchEvent(new Event('visibilitychange')) })

    expect(syncNow).toHaveBeenCalledTimes(1)
  })

  it('pulls when the app comes back to the foreground', async () => {
    await mount()
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true })
    await act(async () => { document.dispatchEvent(new Event('visibilitychange')) })
    expect(syncNow).toHaveBeenCalledTimes(1)
  })

  it('marks reading as work worth pushing', async () => {
    await mount()
    await act(async () => { store!.markRead('segregation') })
    await act(async () => { await vi.advanceTimersByTimeAsync(5000) })
    expect(syncNow).toHaveBeenCalledTimes(1)
  })
})
