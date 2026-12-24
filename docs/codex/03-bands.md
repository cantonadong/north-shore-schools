# Task: extract ERO achievement and attendance bands (verbatim evidence)

Write ONE file: data/manual/ero-bands.json. Touch nothing else. No web access needed.
Input: every data/sources/ero-text/{schoolId}.txt (official ERO report text). Report date/url: data/sources/ero.json -> schools[id].report.

ERO uses defined quantifiers. Map them to band:
1 "less than a third" / "a third or less"; 2 "less than half"; 3 "small majority"; 4 "large majority"; 5 "most"; 6 "almost all".
Anything else ("the majority", "many", "nearly all", "high levels") has NO defined band: use band null.

For each file produce reading, writing, maths, attendance:
- reading/writing/maths: share of ALL learners at the school achieving at or above expected curriculum level (current state).
  Not progress, not a subgroup (Māori, Pacific, boys, a year level, "those needing extra support"), not a past goal, not a target.
  A sentence covering "reading, writing and mathematics" gives the same band to all three. If one sentence gives different bands
  per subject, assign each correctly. Secondary schools: only fill if such a statement exists for the whole school or for
  literacy/numeracy co-requisites do NOT use; leave null.
- attendance: share of learners attending regularly. NOT the target.
- quote: the exact contiguous text copied from the file (one or two sentences incl. subject heading if the text is like
  "Reading Most learners meet ..."). It MUST be a verbatim substring of the file. No statement at all => omit the key.
Read each file yourself with judgement; a regex may help you find candidates but do not trust it for assignment.

Format:
{ "records":[ {"schoolId":1242,"reportDate":"2024-12","reading":{"band":5,"quote":"..."},"writing":{...},"maths":{...},"attendance":{...}} ] }
Include every file, even if empty apart from schoolId/reportDate. reportDate must equal ero.json's report.date.

Before finishing, run a node check: JSON parses; every quote is a substring of its file; the quantifier for each non-null band
occurs in its quote. Then re-read the 10 hardest cases once and list them in your final message with your reasoning.
