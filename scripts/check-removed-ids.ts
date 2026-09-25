/**
 * Fails when a question id present on the base branch is gone from the
 * working tree without being listed in content/retired-ids.json.
 *
 * Progress records key off question ids. Deleting a question is fine; letting
 * its id be handed out again later is not, because every reader who answered
 * the old question would have that history attached to a different one. The
 * validator refuses retired ids, and this check is what gets them onto the
 * list in the first place.
 *
 *   npx tsx scripts/check-removed-ids.ts origin/main
 */
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const base = process.argv[2]
if (!base) {
  console.error('Usage: tsx scripts/check-removed-ids.ts <base-ref>')
  process.exit(2)
}

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const git = (...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf8' })

type File = { questions: { id: string }[] }

const baseIds = new Set<string>()
for (const path of git('ls-tree', '--name-only', base, 'content/questions/').split('\n')) {
  if (!path.endsWith('.json')) continue
  for (const q of (JSON.parse(git('show', `${base}:${path}`)) as File).questions) baseIds.add(q.id)
}

const dir = join(root, 'content', 'questions')
const currentIds = new Set(
  readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .flatMap((f) => (JSON.parse(readFileSync(join(dir, f), 'utf8')) as File).questions.map((q) => q.id)),
)
const retired = new Set(
  (JSON.parse(readFileSync(join(root, 'content', 'retired-ids.json'), 'utf8')) as { ids: string[] }).ids,
)

const unlisted = [...baseIds].filter((id) => !currentIds.has(id) && !retired.has(id)).sort()
if (unlisted.length > 0) {
  console.error(`\n${unlisted.length} question id(s) removed without being retired:\n`)
  for (const id of unlisted) console.error(`  ${id}`)
  console.error('\nAdd them to content/retired-ids.json so they are never reused.')
  process.exit(1)
}
console.log(`No unretired removals against ${base}.`)
