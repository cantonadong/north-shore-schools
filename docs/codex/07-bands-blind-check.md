# Task: blind double-extraction of ERO bands. Work only inside this folder; do not look anywhere else on disk (this is an independent check).
Write ONE file: bands.json. Input: every ero-text/{schoolId}.txt (official ERO report text). No web access.

Quantifier -> band: 1 "less than a third"/"a third or less"; 2 "less than half"; 3 "small majority"; 4 "large majority"; 5 "most"; 6 "almost all".
Anything else ("the majority", "many", "nearly all", "high levels") -> band null.

Per file: reading, writing, maths, attendance.
- reading/writing/maths: share of ALL learners in the school currently achieving at or above the expected curriculum level. Not progress, not a
  subgroup or single year level, not a past figure, goal or target. One sentence covering all three gives the same band to all three.
- attendance: share attending regularly. Not the target.
- quote: exact contiguous substring of the file, one or two sentences. No statement at all -> omit the key.
- note: optional; use it when the reading is debatable, e.g. two sentences in the report disagree.
READ every file yourself, in full where achievement is discussed. Do not assign by regex.
Format: {"records":[{"schoolId":1242,"reading":{"band":5,"quote":"..."},"writing":{},"maths":{},"attendance":{}}]}
Finally verify with node that all quotes are substrings and each quantifier is in its quote. Final message: list debatable cases only.
