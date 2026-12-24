import { useState } from 'react'
import { l, useI18n } from '../lib/i18n'
import { BAND_LABEL, metricByKey } from '../lib/metrics'
import type { Row } from '../lib/query'
import type { Band } from '../lib/types'
import { SERIES, type ViewProps } from './shared'

const BINS = 44

/** 分布点阵：一点一校，同一位置向上堆叠；对比中的学校用系列色并放大 */
export function Distribution({ state, set, rows }: ViewProps & { rows: Row[] }) {
  const { t, lang } = useI18n()
  const [active, setActive] = useState<number | null>(null)
  const metric = state.sort === 'score' || state.sort === 'name' ? null : metricByKey[state.sort]
  const ranked = rows.filter((r) => r.rank !== null)
  if (state.sort === 'name' || ranked.length < 6) return null

  const format = (v: number) => (metric ? metric.format(v, lang) : v.toFixed(1))
  const values = ranked.map((r) => r.value!)
  const min = Math.min(...values)
  const max = Math.max(...values)
  if (min === max) return null
  const bands = metric?.group === 'basics'
  const lo = bands ? Math.floor(min) : min
  const hi = bands ? 6 : max
  const bins = new Map<number, Row[]>()
  for (const r of ranked) {
    const b = Math.round((BINS * (r.value! - lo)) / (hi - lo))
    bins.set(b, [...(bins.get(b) ?? []), r])
  }
  const tallest = Math.max(...[...bins.values()].map((b) => b.length))
  const step = Math.min(13, 104 / tallest)
  const ticks = bands ? Array.from({ length: hi - lo + 1 }, (_, i) => lo + i) : [min, max]
  const shown = ranked.find((r) => r.school.id === active)

  return (
    <figure className="mb-5">
      <figcaption className="mb-2 flex min-h-5 flex-wrap justify-between gap-x-4 text-xs text-muted">
        <span>{t(l(`每个点是一所学校，共 ${ranked.length} 所有名次`, `Each dot is a school; ${ranked.length} ranked`))}</span>
        {shown && <strong className="text-ink" role="status">{shown.school.name} · {format(shown.value!)}</strong>}
      </figcaption>
      <div className="px-8">
        <div className="relative border-b border-line" style={{ height: tallest * step + 6 }}>
          {[...bins].flatMap(([b, list]) =>
            list.map((r, i) => {
              const series = state.compare.indexOf(r.school.id)
              return (
                <button
                  key={r.school.id}
                  type="button"
                  aria-label={`${r.school.name} ${format(r.value!)}`}
                  onMouseEnter={() => setActive(r.school.id)}
                  onMouseLeave={() => setActive(null)}
                  onFocus={() => setActive(r.school.id)}
                  onBlur={() => setActive(null)}
                  onClick={() => set({ open: r.school.id })}
                  className="absolute grid -translate-x-1/2 place-items-center"
                  style={{ left: `${(100 * b) / BINS}%`, bottom: 2 + i * step, width: 14, height: step }}
                >
                  <span
                    className="rounded-full"
                    style={{
                      width: Math.min(11, step - 2),
                      height: Math.min(11, step - 2),
                      background: SERIES[series] ?? 'var(--sea)',
                      outline: active === r.school.id || series >= 0 ? '2px solid var(--ink)' : undefined,
                    }}
                  />
                </button>
              )
            }),
          )}
        </div>
        <div className="relative mt-1.5 h-4 text-xs text-muted">
          {ticks.map((v) => (
            <span key={v} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${(100 * (v - lo)) / (hi - lo)}%` }}>
              {bands ? t(BAND_LABEL[v as Band]) : format(v)}
            </span>
          ))}
        </div>
      </div>
    </figure>
  )
}
