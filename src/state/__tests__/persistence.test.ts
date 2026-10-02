import { afterEach, describe, expect, it, vi } from 'vitest'
import { requestPersistentStorage } from '../persistence'

function stubBrowser({ installed, persisted, grant }: { installed: boolean; persisted: boolean; grant?: () => Promise<boolean> }) {
  const persist = vi.fn(grant ?? (async () => true))
  vi.stubGlobal('navigator', { storage: { persist, persisted: async () => persisted } })
  vi.stubGlobal('window', { matchMedia: () => ({ matches: installed }) })
  return persist
}

afterEach(() => { vi.unstubAllGlobals() })

describe('requestPersistentStorage', () => {
  it('asks when the app runs installed', async () => {
    const persist = stubBrowser({ installed: true, persisted: false })
    expect(await requestPersistentStorage()).toBe(true)
    expect(persist).toHaveBeenCalledOnce()
  })

  // Firefox answers persist() with a permission prompt; a visitor in a tab
  // should never see one.
  it('does not ask from a browser tab', async () => {
    const persist = stubBrowser({ installed: false, persisted: false })
    expect(await requestPersistentStorage()).toBe(false)
    expect(persist).not.toHaveBeenCalled()
  })

  it('does not ask again once storage is persisted', async () => {
    const persist = stubBrowser({ installed: true, persisted: true })
    expect(await requestPersistentStorage()).toBe(true)
    expect(persist).not.toHaveBeenCalled()
  })

  it('reports a refusal', async () => {
    stubBrowser({ installed: true, persisted: false, grant: async () => false })
    expect(await requestPersistentStorage()).toBe(false)
  })

  it('treats a throwing or missing StorageManager as not persisted', async () => {
    stubBrowser({ installed: true, persisted: false, grant: async () => { throw new Error('blocked') } })
    expect(await requestPersistentStorage()).toBe(false)

    vi.stubGlobal('navigator', {})
    expect(await requestPersistentStorage()).toBe(false)
  })

  it('recognises an iOS home-screen launch', async () => {
    const persist = vi.fn(async () => true)
    vi.stubGlobal('navigator', { standalone: true, storage: { persist, persisted: async () => false } })
    vi.stubGlobal('window', { matchMedia: () => ({ matches: false }) })
    expect(await requestPersistentStorage()).toBe(true)
    expect(persist).toHaveBeenCalledOnce()
  })
})
