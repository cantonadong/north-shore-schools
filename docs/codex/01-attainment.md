# Task: collect per-school attainment data (research only)

Write ONE file: data/manual/attainment.json. Touch nothing else.

Schools (Ministry School_Id): 28 Rangitoto College, 27 Long Bay College, 37 Westlake Boys High, 38 Westlake Girls' High,
36 Takapuna Grammar, 35 Carmel College, 39 Rosmini College, 32 Northcote College, 31 Birkenhead College, 30 Glenfield College,
563 Albany Senior High, 6948 Albany Junior High, 6977 Hobsonville Point Secondary, 854 Vanguard Military School,
25 Orewa College, 6763 Whangaparaoa College, 432 KingsWay School, 1584 TKKM o Te Raki Paewhenua.

Metrics wanted for each of 2023, 2024, 2025: % of school LEAVERS with at least NCEA Level 1, Level 2, Level 3 (or equivalent),
University Entrance (UE) award %, retention to age 17 %, regular attendance %.

Rules:
- Use web search. The values are published on Education Counts "find-school" pages, and search results often quote them.
  educationcounts.govt.nz returns HTTP 403 to automated requests: do NOT fetch it directly, do not spoof a browser,
  do not use proxies, caches or archive mirrors to get round that. Search result text, news articles (NZ Herald, Kiwiblog
  "Top 70 Schools" 2026/09), and the schools' own websites are fine if they allow access.
- NEVER estimate, interpolate or recall from memory. Not found => omit the value.
- NOTE: the Education Counts page whose URL ends "ue-standard" is titled "NCEA level 3" and its table is Level 3 or above,
  NOT UE. Record it as l3, not ue.
- Do not mix measures: NZQA enrolment/participation-based rates are not leaver rates. Only leaver-based here.
- Capture numerator (achieved) and the below count where shown, so percentages can be recomputed.

Format:
{ "retrieved":"2026-12-25", "records":[ {"schoolId":36,"year":2025,"metric":"l3","value":84.3,"achieved":322,"below":60,
  "basis":"leavers","sourceUrl":"...","sourceName":"Education Counts","via":"search-snippet","quote":"short verbatim evidence"} ],
  "notFound":[{"schoolId":0,"metric":"","note":""}] }
metric is one of l1,l2,l3,ue,retention17,attendance. via is one of search-snippet,page.
Validate the JSON parses before finishing. Finish within about 10 minutes; partial and honest beats complete and guessed.
