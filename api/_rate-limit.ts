/**
 * A fixed-window request counter, per client, held in the function
 * instance's memory.
 *
 * The underscore prefix keeps Vercel from deploying this file as an endpoint.
 */
export interface RateLimiter {
  allow: (key: string, now?: number) => boolean
}

export function createRateLimiter(
  { limit, windowMs, maxKeys = 10_000 }: { limit: number; windowMs: number; maxKeys?: number },
): RateLimiter {
  const windows = new Map<string, { start: number; count: number }>()
  return {
    allow(key, now = Date.now()) {
      const current = windows.get(key)
      if (!current || now - current.start >= windowMs) {
        // Bound the map so a flood of distinct addresses cannot grow it
        // without limit. Dropping everything is crude, but it only ever
        // forgives callers, never blocks one wrongly.
        if (windows.size >= maxKeys) windows.clear()
        windows.set(key, { start: now, count: 1 })
        return true
      }
      current.count += 1
      return current.count <= limit
    },
  }
}

/** The caller's address as the platform reports it, or a shared bucket. */
export function clientKey(headers: Record<string, string | string[] | undefined>): string {
  const pick = (name: string) => {
    const value = headers[name]
    return Array.isArray(value) ? value[0] : value
  }
  const forwarded = pick('x-forwarded-for')?.split(',')[0]?.trim()
  return pick('x-real-ip') ?? forwarded ?? 'unknown'
}
