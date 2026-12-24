# Task: independent re-collection of secondary school leaver data (web research). Work only in this folder; do not read other folders
# on this disk (an earlier collection exists and this is a blind cross-check).
Write ONE file: collected.json

Schools (Ministry School_Id): 28 Rangitoto College, 27 Long Bay College, 37 Westlake Boys High, 38 Westlake Girls' High,
36 Takapuna Grammar, 35 Carmel College, 39 Rosmini College, 32 Northcote College, 31 Birkenhead College, 30 Glenfield College,
563 Albany Senior High, 6977 Hobsonville Point Secondary, 854 Vanguard Military School, 25 Orewa College,
6763 Whangaparaoa College, 432 KingsWay School.

Part A (cross-check): 2025 leavers, % with NCEA Level 3 or above, and Level 2 or above. Published on Education Counts "find-school" pages.
  NOTE: the page whose URL ends "ue-standard" is titled "NCEA level 3": its table is Level 3+, NOT University Entrance.
Part B (gaps): University Entrance (UE) award % of LEAVERS, any of 2023, 2024, 2025, especially for 25, 30, 39, 563, 854, 6763, 6977.
Part C (new): progression of school leavers to tertiary education: % of leavers enrolled in tertiary within one year of leaving, latest
  years available, incl. the split bachelor's or above vs lower levels if shown (Education Counts "progression-to-tertiary" pages).
  Record the exact table title, year meaning (year of leaving vs year of enrolment) and whether figures are counts or percentages.

Rules
- Use web search. educationcounts.govt.nz returns 403 to automated requests: do NOT fetch it directly, do not spoof a browser, no proxies,
  caches or archive mirrors to get round that. Search result text, news, Kiwiblog, and schools' own sites are fine if they allow access.
- NEVER estimate, interpolate or use memory. Not found => put it in notFound. NZQA participation/enrolment-based rates are not leaver rates:
  if a school only publishes those, do not record them.
- Every record: verbatim quote and sourceUrl. Capture counts where shown and check the percentage equals the counts.
Format: {"records":[{"schoolId":36,"year":2025,"metric":"l3","value":84.3,"achieved":322,"below":60,"sourceUrl":"...","sourceName":"...","via":"search-snippet|page","quote":"..."}],
 "notFound":[{"schoolId":0,"metric":"","note":""}],"notes":"definitions for part C"}
metric: l2,l3,ue,tertiary,tertiaryDegree. Validate the JSON. Finish within about 12 minutes; partial and honest beats complete and guessed.
