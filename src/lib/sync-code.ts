/**
 * Sync codes are bearer credentials: possession of the code grants read and
 * write access to that progress record. There is no account and no password,
 * which was a deliberate trade for a single-user study app.
 *
 * Crockford base32 (no I, L, O, U) over 15 characters is ~75 bits, drawn from
 * the platform CSPRNG. That is far beyond brute-forcing an endpoint, and the
 * excluded letters mean a code can be read off one screen and typed into
 * another without transcription errors.
 */
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
const GROUPS = 3
const GROUP_LEN = 5

export function generateSyncCode(): string {
  const bytes = new Uint8Array(GROUPS * GROUP_LEN)
  crypto.getRandomValues(bytes)
  const chars = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length])
  const groups: string[] = []
  for (let i = 0; i < GROUPS; i++) {
    groups.push(chars.slice(i * GROUP_LEN, (i + 1) * GROUP_LEN).join(''))
  }
  return groups.join('-')
}

/** Accepts sloppy input: any case, with or without dashes, O/I typed for 0/1. */
export function normaliseSyncCode(input: string): string | null {
  const cleaned = input
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, '')
    .replace(/O/g, '0')
    .replace(/[IL]/g, '1')
    .replace(/U/g, 'V')
  if (cleaned.length !== GROUPS * GROUP_LEN) return null
  if (![...cleaned].every((c) => ALPHABET.includes(c))) return null
  const groups: string[] = []
  for (let i = 0; i < GROUPS; i++) {
    groups.push(cleaned.slice(i * GROUP_LEN, (i + 1) * GROUP_LEN))
  }
  return groups.join('-')
}

export function isValidSyncCode(input: string): boolean {
  return normaliseSyncCode(input) !== null
}
