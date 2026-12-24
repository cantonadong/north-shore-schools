# North Shore Schools UI: common rules (read fully before coding)

Vite 8 + React 19 + TypeScript strict + Tailwind 4 + recharts 3 + maplibre-gl 6 + lucide-react + motion (`motion/react`).
A bilingual (Chinese default, English) tool helping parents compare public schools on Auckland's North Shore. School names stay English.

PRIORITY: primary schools are the main use case and the default screen. Primary and intermediate schools have no NCEA; their evidence is
ERO: `bands` (reading/writing/maths/attendance with verbatim quote), `ero.ratings` (14 judgements), `ero.summary` (standard Q&A).

Read first: src/lib/i18n.tsx, src/lib/types.ts, src/lib/metrics.ts, src/lib/query.ts, src/components/shared.tsx, src/index.css.
Those files are the CONTRACT. Do not edit them, src/data, scripts/, or package.json. Do not install packages. Do not commit.
Another Codex is writing the other half at the same time: create/edit ONLY the files your task lists.

## Rules
- Bilingual: EVERY visible string and aria-label goes through `const { t, lang } = useI18n()` with `t(l('中文', 'English'))`. Labels in metrics.ts are
  already `L` objects: render with t(). Metric.format(v, lang). English is NZ English, sentence case. Never concatenate half-translated
  fragments; build whole sentences per language. Layout must survive English being ~2x longer than Chinese.
- English ERO text is always rendered with <Quote text={...}/> (shows Chinese translation plus the original on demand).
- Level = state.level (primary/intermediate/secondary/specialist). Offer only metricsFor(level); change level only via
  set(switchLevel(level)). Presets: PRESETS[level]; weight sliders: weightKeysFor(level).
- Bands: show BAND_LABEL; append BAND_RANGE only when school.bands.defined is true (older reports do not define the ranges).
  band null with a quote = "报告未给出可比档位" + Quote. ALWAYS show the report date (year-month) next to ERO evidence: reports are 2024-2026.
- A primary school without `bands` was last reviewed before ERO reported these results: say "最近一次 ERO 报告为 2023-07，未包含学业达标结论"
  with a link. That is not a negative signal; say so once.
- All numbers, labels and ranks come from src/lib. Never recompute a metric, never invent data.
- Missing data shows "–" or "暂无数据", never 0. smallCohort(school) values get a "样本小" tag.
- ERO, EQI etc. are explained with Metric.hint. EQI is background, never "good/bad"; no red/green for it.
- Colours only through tokens: bg-bg bg-surface bg-sunken text-ink text-muted border-line text-sea bg-sea-soft bg-accent
  text-accent text-on-accent, and var(--ero-1..4), var(--s1..4). No hex, no Tailwind palette colours. Both light and dark
  ([data-theme=dark] on <html>) must work; recharts takes 'var(--x)' strings directly.
- Text never wears a series colour: put a coloured dot beside ink text.
- `accent` (pōhutukawa red) is reserved for "in comparison" state and the one primary action.
- Look: calm, coastal, editorial. Hierarchy from size and whitespace, not boxes. No gradients, glassmorphism, emoji,
  nested cards, uppercase eyebrow labels, coloured left borders or decorative blobs. Radius 12px panels, 8px controls.
  One hairline border OR background step per surface, never plus a shadow; only floating layers get a shadow.
- Body text >= 14px, secondary >= 12px. Numbers use `tabular-nums`. Chinese copy is plain, short sentence style.
- Charts: thin marks, solid hairline grid, no dual axis, tooltip on hover AND focus, legend when >= 2 series.
- Accessible: real buttons/labels, aria-pressed on toggles, visible focus, 40px touch targets on mobile, Esc closes layers.
- Motion: 150-250ms, only for layout reorder and drawers.
- Responsive from 360px to 1600px with no horizontal page scroll (wide tables scroll inside their own container).
- Keep components small and plain; comments in Chinese only where the reason is not obvious.
- Finish by running `npx tsc --noEmit` (errors about files the other Codex has not written yet are acceptable; say so).
  Do not start servers or browsers.
