# Architecture

Series 3 Exam Prep is a local-first React app, shipped inside native iOS and Android shells
(Capacitor), with one serverless function for sync. This document records why it is built that way;
the README covers running it and docs/release.md shipping it.

## Local-first

The question bank and study guide ship in the bundle as static data, and all progress lives in
IndexedDB on the device. Answering a question never touches the network.

A server-authoritative design would round-trip every answer. That is simpler to reason about but
fails where it matters most: a 150-minute mock that loses connectivity mid-sitting would be
unrecoverable, and study time on a phone is often time without a usable connection. Local-first
costs a merge algorithm, which is contained in `src/lib/merge.ts`.

### Offline

The whole build ships inside the app, so it opens and runs with no connection from its first
launch; only sync needs the network, and it retries when the device comes back online. The fonts are
bundled from npm rather than loaded from Google Fonts, so the app makes no third-party requests and
renders in its own type offline.

Progress lives in the web view's IndexedDB, which iOS may clear when the phone is short of storage,
so every save is also written to a file in the app's own data directory
(`src/state/native-backup.ts`), and a load that finds IndexedDB empty restores from it.

There used to be a web version with a service worker and an update prompt. It was removed when the
app moved to the stores; updates now arrive through them.

## Sync

Identity is a bearer sync code: 15 Crockford base32 characters formatted `xxxxx-xxxxx-xxxxx`,
about 75 bits of entropy. There is no account and no password. Anyone holding a code can read,
write and delete that progress document. For exam practice statistics this is an accepted trade,
and it means the service stores nothing that identifies a person.

`/api/sync` (`api/sync.ts`) stores one JSON document per code at `progress/<code>.json` in a
private Vercel Blob store. `POST` merges the posted document with the stored one and returns the
result; `DELETE` removes it. The storage calls sit behind a `StoreAdapter` interface, so another
backend needs only a new adapter.

Because the endpoint is public, it bounds what a caller can make it store. Every posted document
is migrated to the current version and then checked record by record against the limits in
`src/lib/state-schema.ts`, the body is capped at 512 KB, and requests are rate-limited per client
address within each function instance. A deployment-wide rate limit belongs in the host's
firewall.

### Merge

Merge is last-write-wins **per record**, never per document. Every question and flashcard record
carries its own `lastAt`, so two devices used offline over the same period both keep their work.
Exam attempts are unioned by attempt id, reading marks are unioned, and the exam date is
last-write-wins on its own timestamp. The function is commutative and idempotent, and the same
function runs on the client and the server, so posting in either order, or twice, gives the same
result. Tests cover both properties.

### Document versions

The progress document carries a `version`. Installed copies of the app keep running their cached
build until the reader accepts an update, so the server receives old documents long after a
deploy. `migrateState` in `src/lib/state-schema.ts` upgrades any older document on load and on
sync, and a document from a newer version is refused rather than overwritten.

## Adaptive selection

Per-topic mastery is the Wilson lower bound of observed accuracy, so a few correct answers do not
read as mastery. A topic's priority is

```
weight × (1 − mastery) × staleness
```

where `weight` is the topic's share of its exam part and `staleness` adds up to 50% for material
untouched for a week. The next topic is sampled in proportion to priority; within a topic, unseen
questions come first, then those with the weakest recent results, then the least recently seen.
No more than two consecutive questions share a topic, which keeps retrieval effortful. See
`src/lib/select.ts`.

## Topic taxonomy

Mapped directly to NFA's Series 3 outline and defined in `src/lib/blueprint.ts`, along with the
per-part question counts and topic weights. NFA publishes no per-section weights and FINRA does not
publish the split between parts, so those numbers are estimates kept in that one file.

## Screens

- **Drill**: the default. One question, then the explanation and citation; filters for each part
  and for your misses.
- **Learn**: the study guide section by section, with section quizzes and flashcards.
- **Exam**: full-length timed mocks, scored per part with the dual-70% rule.
- **Progress**: projected score per part, per-topic mastery, reading coverage.
- **Settings**: exam date, sync code, deleting the server copy, erasing local progress.

## Testing

Vitest. The engine (Wilson bound, selection, merge, scoring), the content (structure, citations
resolved against `content/sources/`, glossary coverage), the store, the sync endpoint and the
screens all have tests. The merge and the scorer are where a silent bug costs real study time, so
both are tested directly.

## Risks

- **Content quality is the product.** A well-built app over a weak bank is worthless. Every
  question cites the rule it derives from, so a disputed answer is checked against the rule
  rather than argued.
- **The part split is unverified.** It is one constant in `src/lib/blueprint.ts`.
- **A sync code is a bearer token.** Stated and accepted; see `SECURITY.md`.
