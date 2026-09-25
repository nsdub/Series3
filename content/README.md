# Content

## Licence

The study material written for this project is dedicated to the public domain under
[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) (full text in `LICENSE` at the
repository root). That covers:

- `questions/` — the question bank
- `study/` — the study guide
- `glossary.json`, `terms.json`, `memorize.json`
- `retired-ids.json`

You may copy, adapt and redistribute it for any purpose, commercially included, without asking
and without giving credit.

## `sources/` is not ours and is not covered by that licence

`sources/` holds the primary texts the question bank cites, fetched by `scripts/fetch-sources.ts`
so that the test suite can check every citation against the rule as written:

- `sources/cfr/` — the Code of Federal Regulations (17 CFR and 31 CFR), from the eCFR
- `sources/cea/` — the Commodity Exchange Act (7 U.S.C.), from Cornell LII's mirror of the U.S. Code
- `sources/nfa/` and `nfa-series3-outline.txt` — the NFA rulebook and NFA's Series 3 study
  outline, from nfa.futures.org

Federal statutes and regulations are works of the U.S. government and are in the public domain. The
NFA rulebook and study outline are published by National Futures Association, which holds the
copyright in them. They are kept here only as reference text for the citation tests, each file
carries its source URL and fetch date, and the CC0 dedication does not apply to them.
Refresh them with `npx tsx scripts/fetch-sources.ts` rather than editing them.

## Not affiliated

This is independent study material. It is not affiliated with, endorsed by, or produced in
cooperation with National Futures Association, FINRA, or the CFTC. "Series 3" refers to the
National Commodity Futures Examination by name only.
