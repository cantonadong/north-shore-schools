# Task B: map, scatter, compare, school drawer

First read docs/codex/02-common.md and obey it. Files you own:
src/components/MapView.tsx, ScatterView.tsx, CompareView.tsx, SchoolDrawer.tsx (plus src/components/charts/*.tsx if useful)

Exports: `MapView`, `ScatterView` default, props `ViewProps & { rows: Row[] }`; `CompareView` default, props `ViewProps`;
`SchoolDrawer` named, props `ViewProps & { school: School | null; onClose: () => void }`.

## MapView
maplibre-gl, style https://tiles.openfreemap.org/styles/positron (light) and /styles/dark (dark; watch data-theme with a
MutationObserver). Fit bounds to rows when the set of ids changes. HTML markers as real <button>s: 26px circle showing the rank (or a
10px dot when unranked), coloured by the active sort metric in 4 quantile steps with var(--ero-1..4) and readable text; schools in
compare get an accent ring. Hover/focus shows a small popup (name, active metric, 学段); click opens the school. Legend for the steps with
actual value ranges. Clean up the map on unmount; if tiles fail to load show a message but keep markers. Height: fill the viewport
below the header, min 480px.

## ScatterView: "背景与成绩"
x = EQI, y = selectable among l3, ue, l2 , retention17 (default l3), dot size = roll. Only rows with both values and not smallCohort. For y = l3 draw
the eqiFit line labelled "同等背景的预期值", R² and n in the caption. Dots all one hue; compare schools take SERIES colours with
direct name labels; also label the largest positive and negative residuals; avoid label collisions. Title states the takeaway in
words computed from data (e.g. the slope: EQI 每高 10，3 级达成率平均低 x 个百分点). Say how many filtered schools are not shown and why.
Click a dot opens the school; keyboard reachable equivalent list under the chart (collapsible table).

## CompareView
- Fewer than 2 schools: a searchable picker over all schools plus 3 suggested sets (only existing ids): 28 vs 38 vs 37 vs 36;
  27 vs 28; 35 vs 39 vs 432. Picker is always available to add up to 4.
- Column headers: SERIES dot, name, 学段·年级·性质, remove button; sticky on scroll.
- Section 学业: grouped metric rows as dot plots on a shared 0-100 scale (one row per metric, one dot per school, direct values listed),
  then a line chart of l3 2023-2025 with metric switch (l1,l2,l3,ue,retention17), end labels, y axis not forced to 0 but labelled.
- Section ERO: heat matrix, 14 rows x schools, cell = level label + var(--ero-n) with readable text; click/focus reveals the note text.
  Schools without ratings: show ero.summary answers (SUMMARY_LABEL) or date of latest report with link, never an empty column.
- Section 背景: EQI, roll, international %, ethnicity (horizontal bars per group; students can be counted in more than one group so do NOT
  stack to 100%; state this), zone, donations, gender, distance not included.
- For each numeric row mark the best value with a small "最高" text tag, only when Metric.better === 1 and >= 2 values.
- "一眼看差别" summary at top: 3-5 generated sentences from real numbers only (e.g. "X 的 UE 比 Y 高 8.9 个百分点").
- Works at 360px: columns scroll inside a container with the row label sticky.

## SchoolDrawer
Right side drawer (full screen under 640px), focus trapped, Esc and backdrop close, returns focus. Header: name, address, tags, add to
compare. Then: key numbers (UE, L3, L2, 留校, 超出预期, ERO 平均) with year; small trend lines for l1/l2/l3/ue; ERO: 14 ratings with level
and English note, or summary Q&A, or link to latest report with date; background: roll + date, EQI with hint, ethnicity bars,
international; practical: principal, phone (tel:), email, website, zone yes/no, donations, year opened; source links per section
(attainment point url, ero.reportUrl/pageUrl, https://www.educationcounts.govt.nz/find-school/school/profile?school={id}).
Links open in a new tab with rel="noreferrer". English source text is marked lang="en".
