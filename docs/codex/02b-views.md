# Task B: map, scatter, compare, school drawer

First read docs/codex/02-common.md and obey it. Files you own:
src/components/MapView.tsx, ScatterView.tsx, CompareView.tsx, SchoolDrawer.tsx (plus src/components/charts/*.tsx if useful)

Exports: `MapView`, `ScatterView` default, props `ViewProps & { rows: Row[] }`; `CompareView` default, props `ViewProps`;
`SchoolDrawer` named, props `ViewProps & { school: School | null; onClose: () => void }`.

## MapView
maplibre-gl, style https://tiles.openfreemap.org/styles/positron (light) and /styles/dark (dark; watch data-theme with a
MutationObserver). Fit bounds to rows when the set of ids changes. HTML markers as real <button>s: 26px circle showing the rank (or a
10px dot when unranked), coloured by the active sort metric in up to 4 ordered steps with var(--ero-1..4) and readable text (band metrics: use the
distinct band values, not quantiles); schools in compare get an accent ring. Hover/focus shows a small popup (name, active metric, 年级);
click opens the school. Legend for the steps with actual value ranges. Clean up the map on unmount; if tiles fail to load show a
message but keep markers. Height: fill the viewport below the header, min 480px.

## ScatterView: "背景与成绩"
x = EQI. Secondary: y selectable among l3, ue, l2, retention17 (default l3), dot size = roll, only rows with both values and not smallCohort; for
y = l3 draw the eqiFit line labelled "同等背景的预期值" with R² and n in the caption; label largest positive and negative residuals.
Primary/intermediate: y = basics (default), reading, writing, maths, attendance as ordered band lanes (strip plot: lanes labelled with BAND_LABEL, small
deterministic vertical offset for overlapping dots, disclosed in the caption); NO regression line. specialist: short note, no chart.
Dots one hue; compare schools take SERIES colours with direct name labels; avoid label collisions. The title states a takeaway computed from
the data. Say how many filtered schools are not shown and why. Clicking a dot opens the school; an equivalent table is under the chart (collapsible).

## CompareView
- Fewer than 2 schools: a searchable picker over all schools (grouped by level) plus 3 suggested sets for the current level (only existing ids).
  Primary: 1242/1387/1343, 1231/1244/1573, 1226/1541/1260. Intermediate: 1386/1396/1524. Secondary: 28/38/37/36. Picker stays available to add up to 4.
- If schools of different levels are mixed, show metrics that apply to at least one and mark the rest "不适用"; say once that the levels are not directly comparable.
- Column headers: SERIES dot, name, 学段·年级·性质, remove button; sticky on scroll.
- "一眼看差别" at top: 3-5 generated sentences from real numbers only (e.g. "X 的写作达标档位（绝大多数）高于 Y（大部分）").
- Section 学业达标 (primary/intermediate): 4 rows reading/writing/maths/attendance; each cell a 6-step meter + label + range if defined + Quote on demand;
  report date shown at top of the column.
- Section NCEA (secondary): metric rows as dot plots on a shared 0-100 scale, direct values listed; line chart 2023-2025 with metric switch
  (l1,l2,l3,ue,retention17), end labels, y axis not forced to 0 but labelled.
- Section ERO: heat matrix 14 rows x schools, cell = level label + var(--ero-n) with readable text; click/focus reveals the note via Quote.
  Schools without ratings: show ero.summary answers (SUMMARY_LABEL) or date of latest report with link, never an empty column.
- Section 背景: EQI, roll, international %, ethnicity (horizontal bars per group; students can be counted in more than one group so do NOT
  stack to 100%; state this), zone, donations, gender, years.
- For each numeric row mark the best value with a small "最高" tag, only when Metric.better === 1 and >= 2 values and not all equal.
- Works at 360px: columns scroll inside a container with the row label sticky.

## SchoolDrawer
Right side drawer (full screen under 640px), focus trapped, Esc and backdrop close, returns focus. Header: name, address, tags, add to
compare. Then in order:
1. Primary/intermediate: 学业达标 (4 band meters with quote and report date + link). Secondary: key numbers (UE, L3, L2, 留校, 超出预期, ERO 平均) with year and small
   trend lines for l1/l2/l3/ue; attendance band if present.
2. ERO: 14 ratings with level and Quote note; and/or summary Q&A; or link to latest report with date.
3. Background: roll + date, EQI with hint, ethnicity bars, international.
4. Practical: principal, phone (tel:), email, website, zone yes/no (link to the school website for the map), donations, year opened, years taught.
Source links per section (attainment point url, bands.url, ero.reportUrl/pageUrl, https://www.educationcounts.govt.nz/find-school/school/profile?school={id}).
Links open in a new tab with rel="noreferrer".
