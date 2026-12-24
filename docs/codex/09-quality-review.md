# Task: review the uncommitted change (read only)

Do not modify any file in the repo. No web access needed. Run `git diff` (skip large generated JSON) and read the untracked files
`scripts/build-rolls.mjs` and `src/components/charts/Bars.tsx`. Keep it to about five minutes.

What changed: the intermediate tab now lists every school teaching Years 7–8 (`inLevel`); roll history and year-level counts from an official
workbook; metrics `rollGrowth` and `yearSize`; a "not recommended" rule (`concerns` in `src/lib/metrics.ts`), hidden by default (`showLow`);
the map lookup covers all levels; two more schools (ids 1464, 4204).

1. Data check, done independently: with your own code (not `scripts/build-rolls.mjs`), read `data/inbox/student-rolls-by-school.xlsx`
   (`fflate` is in node_modules) and compare total roll for 2010, 2016, 2021, 2026 and the 2026 year levels for all ids in
   `data/sources/directory.json` with `data/sources/rolls.json`. Report mismatches and the number compared.
2. Check bands for ids 1464 and 4204 in `data/manual/ero-bands.json` against `data/sources/ero-text`.
3. Real defects only: wrong level membership or ranking, hidden schools reachable in inconsistent ways, URL state, misleading or unfair wording
   (Chinese and English), accessibility, mobile layout, performance.

Report at most 8 findings, most severe first: file:line, concrete failure scenario, suggested fix. Say so if there are none.
