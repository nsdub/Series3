# Series 3 Exam Prep

A study app for the **Series 3 National Commodity Futures Examination**, built around a question
bank written from primary sources. Drilling is framed as trading: a correct answer prints a gain
on the tape, a wrong one draws the account down, and topics are quoted like contracts on a Big
Board.

An iPhone and Android app, published by Citrus Industries Ltd on the App Store and Google Play as
**Series 3 Exam Prep**. It works with no connection and carries progress between devices through a
sync code. The React app is wrapped in native shells with Capacitor (`ios/`, `android/`); there is
no web version. [docs/authoring.md](docs/authoring.md) explains how the question bank and study
guide are put together, and [docs/release.md](docs/release.md) how a build reaches the stores.

Proprietary: © Citrus Industries Ltd. All rights reserved.

This is independent study material, not affiliated with or endorsed by NFA, FINRA or the CFTC.

## What the exam actually is

Verified against [FINRA](https://www.finra.org/registration-exams-ce/qualification-exams/series3)
and [NFA](https://www.nfa.futures.org/registration-membership/study-outlines/index.html) on
2026-09-22:

- **120 scored questions**, plus 5 unscored experimental questions
- **True/false and multiple choice**, not multiple choice alone
- **2 hours 30 minutes**
- Two parts — Market Knowledge and Regulations — and **70% is required on each part
  independently**. Being well above 70% overall and below it on one part is a fail.
- $140, administered by FINRA on behalf of NFA

NFA publishes a 13-section topic outline but no per-section question weights, and FINRA does not
publish the split between the two parts. The widely cited 85/35 Market-Knowledge/Regulations split
is used here as a single constant in `src/lib/blueprint.ts`; if it turns out to be wrong, that
object is the only thing that needs changing.

## What is in it

- **1,020 original questions** — 331 Regulations, 689 Market Knowledge, 190 true/false: 780 in
  the drill bank and 240 held back for the two practice tests. Every
  question carries a topic tag, a difficulty, a written explanation, and a citation to the NFA rule
  or CFTC regulation it derives from, so a disputed answer can be checked against the source rather
  than argued. The sources themselves are in the repository: `scripts/fetch-sources.ts` pulls the
  NFA rulebook, the cited CFTC regulations from the eCFR, and the Commodity Exchange Act
  into `content/sources/`, and a test refuses any citation that does not resolve to a heading in
  that text. The bank was verified against the fetched text, not against memory.
- **Only what the exam tests.** Everything in the app — questions, guide, glossary, flashcards — was
  audited on 2026-10-22 against NFA's published Series 3 outline, and anything outside its subject
  areas was removed: AML and ethics training, other exams' material (Series 30/34, retail forex,
  swaps, security futures), foreign futures, chart patterns, the Greeks beyond delta and similar.
  New material has to sit inside one of the outline's subject areas.
- **A 23-section study guide** covering the whole NFA outline, written for someone who knows
  finance but not futures-industry convention or NFA/CFTC rule text. Every section carries
  call-out boxes for the traps (**Gotcha**) and the facts the paper returns to (**Exam
  favourite**), authored in the markdown as `> [!GOTCHA]` and `> [!TESTED]` blocks.
- **Adaptive drilling** that concentrates on measured weakness, weighted by how heavily the exam
  tests it.
- **A misses list** — every question you got wrong the last time you saw it, drillable on its own
  and self-clearing: answer one correctly and it leaves.
- **An estimated exam score** for each part, with a likely range and the chance of passing both
  parts if the exam were today (`src/lib/estimate.ts`). It counts each question once, by the
  latest answer, mocks and practice tests included; borrows strength across a part's topics so a
  thin topic does not swing to 0% or 100%; and widens for the luck of an 85- and 35-question paper.
  Against 1,500 simulated readers it showed no bias and a mean error of 3.6 points.
- **Reading tracking** — sections are marked read on reaching the end, not on opening, so the
  coverage figure means something.
- **A glossary** covering every abbreviation used anywhere in the content, and every term of art
  the guide sets in bold. Acronyms are spelled out on first use in each study section and are
  tappable in explanations; a bold term is tappable in the guide and prints its definition in
  place.
- **A full-length timed mock** — 120 questions to blueprint, a 150-minute clock, scored per part
  with the dual-70% rule applied to produce a literal pass or fail. Three papers: a mixed mock
  drawn fresh from the drill bank each sitting, and two fixed practice tests
  (`content/practice-tests.json`) whose 240 questions are held out of the drill, the section
  quizzes and the mixed mock, so a practice test is a cold read rather than a test of recall.
- **Flags** — any question in a sitting can be flagged. The review lists every flagged question
  alongside the missed ones, right or wrong, because a lucky guess is still a question to learn,
  and filters to all, missed or flagged.

## Running it

```bash
npm install
npm run dev           # the app in a browser, for development only
```

```bash
npm test              # the engine, the content, the sources, the store, the screens and the API
npm run validate:content
npm run typecheck
npm run lint
npm run sync          # build, then copy the build into ios/ and android/
npx cap open ios      # or android
```

Android builds need JDK 21 (`brew install openjdk@21`) and the Android SDK; iOS builds need Xcode.
Releasing to the stores is in [docs/release.md](docs/release.md).

## The sync server

The apps are self-contained; the only server is one serverless function, `api/sync.ts`, on the
Vercel project at **https://series3.vercel.app**, which release builds call. It answers CORS only
for the apps' own web-view origins.

Storage is a **private Vercel Blob store** (`series3-progress`), created with:

```bash
vercel blob create-store series3-progress --access private --yes
```

That command also links the store to the project and sets `BLOB_READ_WRITE_TOKEN`
automatically, which is the only environment variable sync needs. Private means the
blobs are not addressable without credentials at all — the endpoint is the only
way to reach a progress document, and it requires the sync code.

Anyone can post to `/api/sync`, so the deployment should also have a deployment-wide rate limit.
The function limits each client address to 60 requests a minute, but only within one function
instance, and instances do not share memory. In the Vercel dashboard, add a custom rule under the
project's **Firewall** tab that rate-limits requests whose path is `/api/sync`. About 60 a minute
per IP is several times what the app itself sends.

The same project serves the privacy policy and support pages the store listings link to, from
`site/`.

## How sync works

There is no account and no password. A sync code — 15 Crockford base32 characters, about 75 bits
from the platform CSPRNG — identifies one progress record. Generate one on the first device, enter
it on the second.

The code is a **bearer credential**: anyone holding it can read, write and delete that progress. For
exam statistics that is an acceptable trade, and it was a deliberate choice rather than an
oversight. See [SECURITY.md](SECURITY.md) for what does count as a vulnerability.

Each code's document lives at `progress/<code>.json` in the Blob store. Reads pass
`useCache: false`: Blob reads go through a CDN by default, and a cached copy would hand
one device a stale document moments after the other wrote a newer one, computing the
merge against the wrong base.

Merging is **last-write-wins per question**, never per document. Each question record carries its
own timestamp, so two devices used offline over the same period each keep the questions they
actually answered instead of the later upload erasing the other's session. The same merge runs on
the client and on the server, and it is commutative and idempotent — posting in either order, or
twice, produces the same result. Both properties are covered by tests, because a regression there
destroys study history silently.

Account equity is **derived** from the answer record rather than stored, so it cannot drift out of
step with what was actually answered, and it needs no conflict rule of its own.

The endpoint checks every record in a posted document and caps its size, so it stores only
progress documents (limits in `src/lib/state-schema.ts`). Documents carry a version, and
`migrateState` in the same file upgrades older ones on load and on sync, because installed copies
keep posting the shape their build knows until the reader updates the app.

**Settings → Delete synced copy from the server** removes the stored document through
`DELETE /api/sync` and stops syncing on that device. A second device still using the code will
upload its copy again on its next sync.

### What is stored

Per sync code: answer counts and recent results per question, flashcard verdicts, mock attempts,
which study sections were read, the exam date, and timestamps for each. No name, email, IP address
or device identifier is stored with it, though the host keeps its own request logs. The app makes
no third-party requests, since the fonts ship in the bundle rather than loading from Google Fonts.

## Design

Dark, layered surfaces with depth from elevation rather than outlines; one vivid accent
(`--accent`) spent only where something is happening; Instrument Serif for numbers and titles
against Instrument Sans for everything else, which is what gives the interface a voice.

Two earlier attempts are worth recording because they were both wrong in instructive ways. The
first was period pastiche — manila cards on board-green, a condensed industrial face — which read
as drab rather than characterful. The second reached for the generic playful kit: 3px black
outlines and hard offset shadows on every element, an emoji flame, a flat saturated field. Putting
the same heavy treatment on everything means nothing has hierarchy, and it reads as amateur
regardless of how bold the colours are.

Icons are drawn paths on a 24-unit grid (`src/components/Icon.tsx`), not glyphs or emoji. The app
icon and splash are drawn by `npm run icons`, which writes `assets/` and cuts every native size from
it, so the mark stays in step with the palette.

## Layout

```
content/questions/   one JSON file per topic, 1,020 questions
content/study/       23 markdown sections, with [!GOTCHA] and [!TESTED] call-outs
content/sources/     fetched rule text: NFA rulebook, eCFR, Commodity Exchange Act
content/practice-tests.json  the two fixed practice papers, as question ids
content/glossary.json  abbreviations
content/terms.json   terms of art, matched against bold phrases in the guide
content/retired-ids.json  ids of deleted questions, never to be reused
src/lib/             blueprint, mastery, score estimate, adaptive selection, merge, scoring, game;
                     state-schema.ts validates and migrates progress documents
src/content/         bank loader; study.ts is split out and loaded on demand;
                     callouts.ts, glossary.ts and terms.ts annotate the rendered guide
src/state/           store, IndexedDB persistence, sync client
src/screens/         Drill, Learn, Exam, Progress, Settings
src/styles/app.css   design tokens and component classes
src/components/      Icon, ScoreBar, Nav, QuestionCard, SectionQuiz, Memorize, Glossed
scripts/make-icons.py  draws the app icon and splash sources in assets/
scripts/fetch-sources.ts  refreshes content/sources from the publishers
scripts/check-removed-ids.ts  CI check that deleted question ids are retired
api/sync.ts          the serverless sync endpoint, backed by private Blob storage
ios/, android/       the native shells (Capacitor 8); capacitor.config.ts configures both
site/                privacy policy and support pages for the store listings
docs/store/          store listing text, data-safety answers and screenshots
docs/architecture.md  why it is built the way it is
```

## Adding to the bank

Add questions to the file for their topic in `content/questions/`, then:

```bash
npm run validate:content
```

The validator checks ids for uniqueness, answer indices for range, options for duplicates, and
citations and explanations for substance. Cite the rule by number (`CFTC Regulation 1.35(b)`,
`NFA Compliance Rule 2-29(e)`, `CEA Section 4m(1)`): the sources test looks the number up in
`content/sources/` and fails if it is not there. Material no single rule states carries a
conventional label such as `Exchange margin rules` instead. `scripts/audit-content.ts` is a separate advisory pass
that looks for explanations arguing for a different answer than the one marked correct. `npm test` additionally checks that every topic has
enough questions to fill its share of a mock exam, that no two questions share a prompt, and that
every topic has a study section, and that every true/false explanation opens with the verdict it
marks correct — a contradiction there means the question teaches the wrong rule. All of these have
caught real defects.

Question ids are permanent. Progress records key off them, so a renumbered id silently discards the
history attached to it. A deleted question's id goes in `content/retired-ids.json`; CI checks this.
[docs/authoring.md](docs/authoring.md) has the full authoring rules.

## Ownership

The code and the study content are proprietary to Citrus Industries Ltd; all rights reserved.

The exception is **`content/sources/`**, which is not ours. The CFR and U.S. Code text is public
domain; the NFA rulebook and outline are NFA's copyright, kept as reference text for the citation
tests. See [`content/README.md`](content/README.md).

The Instrument Sans and Instrument Serif fonts are installed from npm and distributed in the app
under the [SIL Open Font License 1.1](https://openfontlicense.org).

Series 3 Exam Prep is not affiliated with or endorsed by National Futures Association, FINRA or the
CFTC.
