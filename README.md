# Company Search

Search 600 fictional Indian companies by registered name, previous name or CIN, even when the
name is incomplete or slightly misspelled. Built for CAs, lawyers and business owners, where
showing the wrong company as the answer is worse than showing none.

> Hiring assignment for FileSure. This is not an official FileSure product or a government
> register, and all company data is fictional.

## Features

- Search by current name, previous name, full CIN or part of a CIN
- Tolerates small spelling mistakes, spelling variants (w/v, ee/i) and joined or split words
- Reads a state or status typed into the search box ("manthan logistics karnataka")
- State and status filters that report what they hide
- Different presentation for matches, ambiguous names, suggestions, partial input and no result
- Company pages that break down the CIN and compare look-alike companies field by field
- Loading and recovery screens if the app fails to download or render
- Shareable search links, keyboard access and a mobile layout

## Setup

Needs Node.js **22.22.2+ (22.x), 24.15+ (24.x) or 26+**. `.nvmrc` selects 26 (`nvm install`).
Installation stops with an error on other versions.

```bash
npm ci
npm run dev        # development server, http://localhost:5173
npm run build      # type check and production build into dist/
npm run preview    # serve the build, http://localhost:4173
```

No environment variables, API keys or database are needed.

## Examples from the dataset

| Search | What happens |
|---|---|
| `U16488TG1997PTC100685` | **Match**: Manthan Logistics Private Limited, Telangana |
| `U16488TG1997PTC100686` | **Suggestion**: no such CIN; one differs by a character |
| `Everline Foods Pvt Ltd` | **Match** on a previous name: now Quillon Agro India Private Limited |
| `manthan logistics karnataka` | **Match**: the state leaves one company |
| `manthan logistics telangana` | **Ambiguous**: two Active companies with the same name and state |
| `Udayan Healthcare Limited` | **Ambiguous**: four current names, plus Vasundhra Packaging Limited, which used this name before |
| `Qillon Agro India` | **Ambiguous** after spelling correction: "Did you mean one of these?" |
| `Evreline Foods` | **Suggestion**: one company, found through its previous name |
| `manthan` | **Partial**: every company containing the word |
| `Manthan Exports`, `Tata Motors` | **No result** |

## How ambiguous matches are handled

`search()` returns a `bestMatch` only when one company has a clear claim to the query. Otherwise it
is `null` and the interface highlights nothing.

- **Shared names.** Many companies have identical names, some in the same state. All are listed with
  CIN, state, incorporation date, status and capital in the same positions.
- **Previous versus current names.** If one company's old name is another's current name, current
  holders are listed first and neither is picked.
- **Spelling corrections** are never reported as a match.
- **Legal suffix and "India".** `Yashodeep Agro` could be several companies. A full legal name such as
  `Manthan Infra Limited` matches the only company registered under exactly that name, with a warning
  that similarly named companies exist.
- **Filters** never silently remove a competing exact match: the hidden count is shown and no match
  is declared.

## Search approach

A small custom ranker is used instead of a general fuzzy-search library, so each result can be explained.

1. A CIN or CIN fragment is handled separately.
2. Text is normalised ("Pvt Ltd" becomes "private limited", "M/s" is dropped) and state or status
   words are set aside.
3. Every remaining word must account for a different word in a company name, by exact text, prefix,
   spelling variant or typo (edit distance, limited by word length, same first letter).
4. Results are ordered by tier: exact current name, exact old name, corrected current, corrected old,
   partial current, partial old. Status never affects ranking.

## Architecture

```
data/companies.csv   the supplied dataset, bundled at build time
src/search/          framework-free TypeScript search engine
  csv.ts             parsing and validation
  normalize.ts       text and name normalisation
  words.ts           word comparison and typo tolerance
  query.ts           state and status detection
  engine.ts          ranking and outcome
src/app/             React interface (Tailwind CSS)
tests/               Vitest tests
```

The site is static: React, TypeScript, Tailwind CSS and Vite. Search runs in the browser.

## Testing

```bash
npm test
npm run typecheck
```

87 tests, run against the supplied CSV:

- `tests/cases.test.ts`: specific queries, including ones that must return nothing
- `tests/sweep.test.ts`: every record by CIN and name, every old name, and generated one-letter typos
- `tests/ui.test.tsx`: the interface in a simulated browser (jsdom)

## Deployment (Vercel)

| Setting | Value |
|---|---|
| Framework preset | Vite |
| Root directory | the folder containing `package.json` |
| Build command | `npm run build` (default) |
| Output directory | `dist` (default) |
| Install command | default |
| Environment variables | none |

No `vercel.json` is needed: pages are addressed with query parameters, so no rewrites are required.
The Node.js version comes from `engines` in `package.json`.

## Limitations

- No match for a wrong or missing first letter, or two mistakes in a short word
- Cities, years and initials are not understood
- Word order is ignored
- Tuned and tested on this dataset, whose names follow a regular pattern
- The whole CSV is downloadable by visitors. A real register would need server-side search
- The CSV reader rejects quoted fields
