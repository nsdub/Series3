# Pit — Series 3

A study app for the **Series 3 National Commodity Futures Examination**, built around a question
bank written from primary sources. Drilling is framed as trading: a correct answer prints a gain
on the tape, a wrong one draws the account down, and topics are quoted like contracts on a Big
Board.

Local-first progressive web app. It installs to a phone home screen, works with no connection, and
carries progress between devices through a sync code.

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

- **701 original questions** — 252 Regulations, 449 Market Knowledge, 114 true/false. Every
  question carries a topic tag, a difficulty, a written explanation, and a citation to the NFA rule
  or CFTC regulation it derives from, so a disputed answer can be checked against the source rather
  than argued.
- **A 23-section study guide** covering the whole NFA outline, written for someone who knows
  finance but not futures-industry convention or NFA/CFTC rule text.
- **Adaptive drilling** that concentrates on measured weakness, weighted by how heavily the exam
  tests it.
- **A full-length timed mock** — 120 questions to blueprint, a 150-minute clock, scored per part
  with the dual-70% rule applied to produce a literal pass or fail.
- **Five pits** — visual themes that unlock as you work.

## Running it

```bash
npm install
npm run dev
```

```bash
npm test              # 71 tests across the engine, the content, and the API
npm run validate:content
npm run typecheck
```

## Deploying

The app is a static build plus one serverless function. It is written for Vercel.

**1. Create the Supabase table.** In a Supabase project, open the SQL editor and run
[`supabase/schema.sql`](supabase/schema.sql). It creates a single `progress` table and enables
row-level security with no policies, which denies the anon key entirely — only the service-role
key can reach the data.

**2. Import the repository into Vercel** at [vercel.com/new](https://vercel.com/new). The framework
preset is Vite; no build settings need changing.

**3. Set two environment variables** in the Vercel project:

| Variable | Where to find it |
|---|---|
| `SUPABASE_URL` | Supabase → Project Settings → API → Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API → `service_role` key |

The service-role key is a secret. It is read only inside the serverless function and is never sent
to a browser. Do not add it with a `VITE_` prefix, which would bundle it into the client.

Until those variables are set, everything works except cross-device sync, and the Settings screen
says so rather than failing silently.

## How sync works

There is no account and no password. A sync code — 15 Crockford base32 characters, about 75 bits
from the platform CSPRNG — identifies one progress record. Generate one on the first device, enter
it on the second.

The code is a **bearer credential**: anyone holding it can read and write that progress. For exam
statistics that is an acceptable trade, and it was a deliberate choice rather than an oversight.

Merging is **last-write-wins per question**, never per document. Each question record carries its
own timestamp, so two devices used offline over the same period each keep the questions they
actually answered instead of the later upload erasing the other's session. The same merge runs on
the client and on the server, and it is commutative and idempotent — posting in either order, or
twice, produces the same result. Both properties are covered by tests, because a regression there
destroys study history silently.

Account equity is **derived** from the answer record rather than stored, so it cannot drift out of
step with what was actually answered, and it needs no conflict rule of its own.

## Layout

```
content/questions/   one JSON file per topic, 701 questions
content/study/       23 markdown sections
src/lib/             blueprint, mastery, adaptive selection, merge, scoring, game
src/state/           store, IndexedDB persistence, sync client
src/screens/         Drill, Board, Session, Learn, Plan, Settings
src/styles/app.css   the five pits, as one token block each
api/sync.ts          the serverless sync endpoint
supabase/schema.sql  one table
```

## Adding to the bank

Add questions to the file for their topic in `content/questions/`, then:

```bash
npm run validate:content
```

The validator checks ids for uniqueness, answer indices for range, options for duplicates, and
citations and explanations for substance. `npm test` additionally checks that every topic has
enough questions to fill its share of a mock exam, that no two questions share a prompt, and that
every topic has a study section. Both have caught real defects.

Question ids are permanent. Progress records key off them, so a renumbered id silently discards the
history attached to it.
