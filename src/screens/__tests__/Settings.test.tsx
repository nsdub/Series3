// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

vi.mock('../../content', () => ({ BANK: [] }))
vi.mock('../../state/db', () => ({
  loadState: async () => (await import('../../lib/merge')).emptyState('2026-10-07'),
  saveState: async () => undefined,
}))

const { StoreProvider } = await import('../../state/store')
const { default: Settings } = await import('../Settings')

afterEach(cleanup)

function renderSettings() {
  return render(<StoreProvider><Settings onClose={() => {}} /></StoreProvider>)
}

async function makeACode(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole('button', { name: 'Make a code' }))
  return screen.findByRole('button', { name: 'Copy' })
}

describe('Settings', () => {
  // Regression: ISSUE-022 — "Erase progress on this device" also deleted the
  // sync code, with a confirmation that said nothing about it. The other
  // device goes on syncing to a code this one has thrown away.
  // Found by /qa on 2026-09-22
  // Report: .gstack/qa-reports/qa-report-series3-2026-09-22.md
  it('says the sync code will be lost before erasing', async () => {
    const user = userEvent.setup()
    renderSettings()
    await makeACode(user)

    await user.click(screen.getByRole('button', { name: /Erase progress/ }))

    expect(screen.getByText(/forgets your sync code/)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Erase' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Keep' })).toBeTruthy()
  })

  it('does not mention a sync code when there is none', async () => {
    const user = userEvent.setup()
    renderSettings()

    await user.click(await screen.findByRole('button', { name: /Erase progress/ }))

    expect(screen.queryByText(/forgets your sync code/)).toBeNull()
    expect(screen.getByText(/clears every answer/)).toBeTruthy()
  })

  // Regression: ISSUE-024 — the code was plain text, so moving it to a second
  // device meant retyping fifteen characters off a phone screen.
  it('copies the sync code to the clipboard', async () => {
    // userEvent.setup() installs its own navigator.clipboard, so the stub has
    // to go in after it or it is silently replaced.
    const user = userEvent.setup()
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })

    renderSettings()
    const copy = await makeACode(user)
    const code = screen.getByText(/^[A-Z0-9]{5}-[A-Z0-9]{5}-[A-Z0-9]{5}$/).textContent

    await user.click(copy)

    expect(writeText).toHaveBeenCalledWith(code)
    expect(await screen.findByRole('button', { name: 'Copied' })).toBeTruthy()
  })

  it('does not claim success when the clipboard refuses', async () => {
    const user = userEvent.setup()
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error('denied')) },
    })

    renderSettings()
    const copy = await makeACode(user)

    await user.click(copy)

    expect(screen.queryByRole('button', { name: 'Copied' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Copy' })).toBeTruthy()
  })

  it('deletes the server copy and stops syncing, keeping local progress', async () => {
    const user = userEvent.setup()
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) =>
      init?.method === 'DELETE'
        ? new Response(JSON.stringify({ deleted: true }), { status: 200 })
        : new Response(JSON.stringify({ error: 'offline in tests' }), { status: 503 }))
    vi.stubGlobal('fetch', fetchMock)
    try {
      renderSettings()
      await makeACode(user)

      await user.click(screen.getByRole('button', { name: /Delete synced copy/ }))
      expect(screen.getByText(/Your progress on this device stays/)).toBeTruthy()
      await user.click(screen.getByRole('button', { name: 'Delete' }))

      expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'DELETE')).toBe(true)
      expect(await screen.findByRole('button', { name: 'Make a code' })).toBeTruthy()
    } finally {
      vi.unstubAllGlobals()
    }
  })
})
