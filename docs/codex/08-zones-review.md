# Task: review the enrolment-zone feature (read only)

Do not modify any file. No web access needed. Run `git diff` and read the untracked files `scripts/build-zones.mjs` and `src/lib/zones.ts`.
Skip the large generated JSON files except for spot checks with node.

New: four nearby Rodney schools in scope; Ministry zone polygons converted to `src/data/zones.json`; in `src/components/MapView.tsx`
clicking the map lists the schools whose zone contains the point, hovered/compared/`zoneOf` schools show their zone; a drawer button opens it.

Look for real defects only: wrong zone results, stale map layers after theme/level/compare changes, races while the map style loads,
effect cleanup, URL state, misleading wording (Chinese and English), keyboard/touch problems, data errors in the four new schools and their bands
(`data/manual/ero-bands.json` ids 764 and 1552 against `data/sources/ero-text`).

Report at most 8 findings, most severe first: file:line, concrete failure scenario, suggested fix. Say so if there are none.
