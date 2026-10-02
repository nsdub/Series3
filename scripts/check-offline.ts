/**
 * Fails when a production build would not run with no connection.
 *
 * The service worker precaches whatever its glob patterns in vite.config.ts
 * match. A new kind of asset that the patterns miss ships without being
 * cached, and so does any file over Workbox's size limit (2 MiB by default),
 * which Workbox reports as a build warning and nothing more. Either way the
 * app opens offline with a piece missing. This reads the precache list out of
 * the generated worker and compares it with what the build emitted.
 *
 * It also refuses an off-origin URL in the page shell, the HTML, the
 * stylesheets and the web manifest. Those are requests the worker never
 * precaches. The fonts used to come from Google that way, and the app lost
 * its typography offline.
 *
 *   npm run build && npm run check:offline
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist')
const swPath = join(dist, 'sw.js')

if (!existsSync(swPath)) {
  console.error('dist/sw.js not found. Run `npm run build` first.')
  process.exit(2)
}

/** Emitted files the app never requests from the precache. */
const NOT_PRECACHED = [
  /^sw\.js$/, // the worker itself
  /^workbox-[\w-]+\.js$/, // loaded by the worker with importScripts
  /\.map$/,
  // The font packages list a .woff after each .woff2 in @font-face. A browser
  // that reads woff2 never requests it, and every browser that can install
  // the app reads woff2.
  /\.woff$/,
]

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? walk(path) : [relative(dist, path).split('\\').join('/')]
  })
}

const sw = readFileSync(swPath, 'utf8')
const precached = new Set([...sw.matchAll(/\burl:\s*"([^"]+)"/g)].map((m) => m[1]!.replace(/^\.?\//, '')))
if (precached.size === 0) {
  // Reading the list is a pattern match on generated code. If the generator's
  // output changes shape, fail rather than report that nothing is missing.
  console.error('Could not read a precache list from dist/sw.js; this check needs updating.')
  process.exit(2)
}

const emitted = walk(dist)
const missing = emitted.filter((file) => !NOT_PRECACHED.some((re) => re.test(file)) && !precached.has(file))

const OFF_ORIGIN = [
  /\b(?:src|href)\s*=\s*["']?(?:https?:)?\/\//gi,
  /url\(\s*["']?(?:https?:)?\/\//gi,
  /@import\s+(?:url\()?\s*["']?(?:https?:)?\/\//gi,
]
const shell = emitted.filter((file) => /\.(html|css|webmanifest)$/.test(file))
const offOrigin = shell.flatMap((file) => {
  const text = readFileSync(join(dist, file), 'utf8')
  const hits = file.endsWith('.webmanifest')
    ? [...text.matchAll(/"(?:https?:)?\/\/[^"]*"/g)].map((m) => m[0])
    : OFF_ORIGIN.flatMap((re) => [...text.matchAll(re)].map((m) => text.slice(m.index, m.index + 80)))
  return hits.map((hit) => `${file}: ${hit}`)
})

if (missing.length > 0) {
  console.error(`\n${missing.length} emitted file(s) are not precached, so the app would load without them offline:\n`)
  for (const file of missing) console.error(`  ${file}`)
  console.error('\nWiden workbox.globPatterns in vite.config.ts, or raise maximumFileSizeToCacheInBytes if the build warned that a file is too large.')
}
if (offOrigin.length > 0) {
  console.error(`\n${offOrigin.length} off-origin reference(s) in the page shell, which the worker does not cache:\n`)
  for (const hit of offOrigin) console.error(`  ${hit}`)
  console.error('\nBundle the resource instead, the way the fonts are imported in src/main.tsx.')
}
if (missing.length > 0 || offOrigin.length > 0) process.exit(1)

console.log(`Offline-ready: ${precached.size} precached files cover the build, and the shell loads nothing off-origin.`)
