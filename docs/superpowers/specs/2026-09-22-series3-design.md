# Series 3 Study App — Design

**Date:** 2026-09-22
**Exam date:** 2026-10-07 (15 days, last full study day Oct 6)
**Status:** Approved, in build

## Problem

Pass the Series 3 (National Commodity Futures Examination) in 15 days. The candidate is an
experienced finance professional, which changes what the app must do: general market intuition
transfers, but futures-industry convention and NFA/CFTC rule text do not. The exam requires 70%
on *each* of two parts independently, so strength in Market Knowledge cannot compensate for
weakness in Regulations. Regulations is rote and is the realistic failure mode.

## Exam facts (verified 2026-09-22)

Sources: [FINRA Series 3](https://www.finra.org/registration-exams-ce/qualification-exams/series3),
[NFA study outlines](https://www.nfa.futures.org/registration-membership/study-outlines/index.html)

- 120 scored questions, plus 5 unscored experimental questions.
- Format is true/false **and** multiple choice.
- 2 hours 30 minutes.
- Two parts: Market Knowledge and Regulations. 70% required on each part independently.
- Fee $140. Administered by FINRA on behalf of NFA.
- NFA publishes a 13-section topic outline but no per-section question weights. The commonly
  cited 85/35 Market-Knowledge/Regulations split is not FINRA-published; it is used here as a
  single configurable constant (`BLUEPRINT.partCounts`).

## Requirements

1. Study material covering every NFA outline section, written for a finance expert — assumes
   competence with derivatives generally, teaches futures-specific convention and rule text.
2. ~700 original questions, both formats, each carrying a topic tag, difficulty, a written
   explanation, and a citation to the primary source it derives from.
3. Adaptive drilling that concentrates on measured weakness, weighted by blueprint importance.
4. Full-length timed mock exam: 120 questions to blueprint, 150-minute clock, scored per part
   with the dual-70% rule applied to produce a literal pass/fail.
5. Progress synchronised across desktop and mobile.
6. A day-by-day plan counting down to the exam date.

Explicitly out of scope: user accounts, spaced repetition as a separate subsystem, standalone
calculation-drill mode (calculation questions live in the main bank instead).

## Architecture

Local-first progressive web app with a thin sync endpoint.

- **Client:** Vite + React + TypeScript, Tailwind. Installable PWA, fully functional offline.
- **Content:** the entire question bank and study guide ship in the bundle as static data. No
  network round-trip to answer a question.
- **Local state:** IndexedDB holds all progress.
- **Sync:** one Vercel serverless function, `/api/sync`, backed by Supabase Postgres.
- **Hosting:** Vercel, deploying from a private GitHub repository on push to `main`.

### Why local-first

A server-authoritative design would round-trip every answer. That is simpler to reason about but
fails exactly where it matters: a 150-minute mock exam that loses connectivity mid-sitting would
be unrecoverable, and study time on a phone is often study time without a usable connection.
Local-first costs a merge algorithm, which is contained (see below).

### Sync model

Identity is a bearer sync code: 15 base32 characters formatted `xxxxx-xxxxx-xxxxx`, roughly 75
bits of entropy. There is no account and no password. Anyone holding the code can read and write
that progress record; for exam progress this is an accepted trade.

Server schema is a single table:

```sql
create table progress (
  sync_code  text primary key,
  state      jsonb not null,
  updated_at timestamptz default now()
);
```

Merge is last-write-wins **per question**, not per blob. Every question record carries its own
`lastAt`; merging two states takes the later record for each question ID and unions exam attempts
by attempt ID. This makes merge commutative and idempotent, so two devices used offline in the
same period both retain their work rather than one silently overwriting the other.

The service-role key is held server-side only and is never shipped to the client.

### Adaptive selection

Per-topic mastery is the Wilson lower bound of observed accuracy, so a small number of correct
answers does not read as mastery. Selection priority per topic is:

```
deficit = blueprintWeight * (1 - wilsonLowerBound(correct, seen)) * recencyDecay
```

The next question is sampled across topics proportional to `deficit`; within a topic, unseen
questions come first, then those with the weakest recent performance, then the least recently
seen. A constraint prevents three consecutive questions from the same topic, which keeps
retrieval effortful rather than letting a run of same-topic questions become pattern-matching.

### Topic taxonomy

Mapped directly to the NFA outline. Market Knowledge: general theory; the futures contract;
market structure; hedging theory; speculative theory; futures terminology; options terminology;
margins, premiums, price limits, settlement, delivery, exercise and assignment; order types,
customer accounts and price analysis; basic hedging and basis; spreading; speculating in futures;
option hedging, speculating and spreading. Regulations: registration categories and NFA
membership; risk disclosure and disclosure documents; promotional material; customer accounts and
suitability; conduct, fraud and supervision; recordkeeping and reporting; segregation of customer
funds; arbitration and complaints; anti-money-laundering and ethics training; CPO and CTA
obligations; speculative position limits and large-trader reporting.

### Screens

- **Drill** — the default. One question, answer, immediate explanation and citation.
- **Learn** — the study guide, section by section, cross-linked to the topics that test it.
- **Mock** — start, sit, and review full-length timed exams.
- **Dashboard** — per-topic mastery against blueprint weight; projected score for each part.
- **Plan** — the day-by-day schedule to 2026-10-07, front-loading Regulations.
- **Settings** — generate, display, and enter the sync code.

## Testing

Vitest for the engine: Wilson bound, topic selection distribution, merge commutativity and
idempotence, and mock-exam scoring against the dual-70% rule. The merge function and the scorer
are the two places where a silent bug costs real study time, so both get direct tests.

## Risks

- **Content quality is the whole product.** A well-built app over a weak bank is worthless. The
  bank is written from primary sources, and every question carries a citation so any disputed
  answer can be checked rather than argued.
- **The 85/35 split is unverified.** It is isolated to one constant.
- **Sync code is a bearer token.** Stated and accepted.
