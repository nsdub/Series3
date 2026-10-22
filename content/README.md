# Content

## Ownership

The study material written for this project (`questions/`, `study/`, `glossary.json`,
`terms.json`, `memorize.json`, `practice-tests.json`, `retired-ids.json`) is proprietary to
Citrus Industries Ltd; all rights reserved.

## `sources/` is not ours

`sources/` holds the primary texts the question bank cites, fetched by `scripts/fetch-sources.ts`
so that the test suite can check every citation against the rule as written:

- `sources/cfr/` — the Code of Federal Regulations (17 CFR and 31 CFR), from the eCFR
- `sources/cea/` — the Commodity Exchange Act (7 U.S.C.), from Cornell LII's mirror of the U.S. Code
- `sources/nfa/` and `nfa-series3-outline.txt` — the NFA rulebook and NFA's Series 3 study
  outline, from nfa.futures.org

Federal statutes and regulations are works of the U.S. government and are in the public domain. The
NFA rulebook and study outline are published by National Futures Association, which holds the
copyright in them. They are kept here only as reference text for the citation tests, each file
carries its source URL and fetch date.
Refresh them with `npx tsx scripts/fetch-sources.ts` rather than editing them.

## Not affiliated

This is independent study material. It is not affiliated with, endorsed by, or produced in
cooperation with National Futures Association, FINRA, or the CFTC. "Series 3" refers to the
National Commodity Futures Examination by name only.
