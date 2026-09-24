# Contributing

Most useful contributions are to the content: a wrong answer, a weak explanation, a missing topic.
Code changes are welcome too. Either way, open an issue first for anything larger than a fix, so
two people do not write the same thing.

## Setup

Node 22 or later (`.nvmrc` pins it).

```bash
npm install
npm run dev
```

Before opening a pull request, run what CI runs:

```bash
npm run lint
npm run typecheck
npm run validate:content
npm test
npm run build
```

Sync needs a Vercel Blob store and is not required for development. Without one, the Settings
screen reports that sync is not configured and everything else works.

## Disputing an answer

Use the **Question dispute** issue template. Give the question id (shown under the explanation),
the answer you believe is correct, and the rule that says so. Disputes are settled by the text of
the rule in `content/sources/`, not by recollection or by what a prep course says.

## Adding or editing questions

Questions live in `content/questions/`, one JSON file per topic. The file declares `topic` and
`part` once; each question looks like this:

```json
{
  "id": "reg.segregation.047",
  "format": "mc",
  "prompt": "…",
  "options": ["…", "…", "…", "…"],
  "answer": 2,
  "explanation": "Why the answer is right and why each distractor is wrong.",
  "citation": "CFTC Regulation 1.20(a)",
  "difficulty": 2
}
```

- **`format`** is `mc` or `tf`. True/false questions omit `options`; `answer` is 0 for True and 1
  for False, and the explanation opens with the verdict it marks correct.
- **`answer`** indexes `options` in the order written. The app shuffles presentation itself.
- **`citation`** names the rule by number (`NFA Compliance Rule 2-29(e)`, `CEA Section 4m(1)`).
  A test looks the number up in `content/sources/` and fails if it is not there. Material that no
  single rule states, such as exchange practice, carries a conventional label like
  `Exchange margin rules`.
- **`difficulty`** is 1, 2 or 3.

### Question ids

Ids are `<topic>.<three digits>`, and they are permanent. Readers' progress is keyed by id, so an
id that is renumbered or reused silently attaches someone's history to a different question.

- A new question takes the next number after the highest one in its file.
- If two open pull requests take the same number, whichever merges second renumbers. Nothing
  references an unmerged id, so that is safe.
- To delete a question, remove it and add its id to `content/retired-ids.json`. CI fails a pull
  request that removes an id without retiring it, and the validator refuses any retired id.
- To fix a question's wording or answer, edit it in place and keep the id. A substantive change
  to what is being asked is a new question: retire the old id and add a new one.

## Study guide

Sections are markdown files in `content/study/`. `> [!GOTCHA]` marks a trap and `> [!TESTED]` a
fact the exam returns to. Spell out an acronym on its first use in a section and make sure it is
in `content/glossary.json`; bold terms of art are matched against `content/terms.json`. The tests
report anything missing.

## Code

- TypeScript, React 19, Vite, Tailwind. `npm run lint` must pass.
- Engine logic in `src/lib/` is pure and has tests next to it. A change to the merge in
  `src/lib/merge.ts` must keep it commutative and idempotent; the tests check both.
- Changing the shape of the progress document (`AppState` in `src/lib/types.ts`) needs a version
  bump and a migration step in `src/lib/state-schema.ts`, with a test that upgrades a real
  document of the old shape. Installed copies of the app keep running old code until the reader
  accepts an update, so the server sees old documents for weeks.
- Match the comment style already in the file: comments say why, not what.

## Keeping the exam facts current

The exam's format and the rules it tests change. When they do:

- Re-check the facts in `src/lib/blueprint.ts` against
  [FINRA's Series 3 page](https://www.finra.org/registration-exams-ce/qualification-exams/series3)
  and [NFA's study outline](https://www.nfa.futures.org/registration-membership/study-outlines/index.html),
  and update the verification date in its header comment.
- Bump `ECFR_DATE` in `scripts/fetch-sources.ts`, run `npx tsx scripts/fetch-sources.ts`, and run
  the tests. A citation that no longer resolves is a question to review.

Doing this once before each exam season is enough.

## Releases

`VERSION` holds the version shown in Settings. Bump it with `package.json` in a commit titled
`Release x.y.z`.

## Licence

By contributing you agree that code is licensed under MIT (`LICENSE`) and content under
CC BY-SA 4.0 (`content/LICENSE`).
