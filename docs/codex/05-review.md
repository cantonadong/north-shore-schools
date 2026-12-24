Review this repo (read-only, do not edit). Read AGENTS.md, docs/codex/02-common.md, then src/ and scripts/. It is a bilingual tool comparing
Auckland North Shore public schools; accuracy for parents is what matters most. Report only real, reproducible defects, most severe first, max 12:
wrong or misleading numbers/labels/ranks, data pipeline errors (scripts/), state/URL bugs, untranslated or mistranslated UI strings,
broken accessibility, crashes with null data. For each: file:line, concrete input -> wrong result, minimal fix. No style comments, no praise.
You may run `npx vitest run` and node one-liners against src/data/schools.json. Do not start servers. Finish in about 5 minutes.
