import { l, useI18n } from '../lib/i18n'
import { metricByKey, PRESETS, weightKeysFor } from '../lib/metrics'
import type { ViewProps } from './shared'

export function WeightPanel({state:{level,weights},set}: ViewProps) {
  const {t} = useI18n()
  const keys = weightKeysFor(level)
  const total = keys.reduce((sum,k) => sum + weights[k],0)
  const active = PRESETS[level].find(p => keys.every(k => weights[k] === p.weights[k]))
  return <section className="mb-4 text-sm">
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex flex-wrap rounded-lg bg-sunken p-1">
        {PRESETS[level].map(p => <button key={p.id} aria-pressed={active === p} title={t(p.note)} onClick={() => set({weights:p.weights})}
          className="min-h-10 rounded-lg px-3 aria-pressed:bg-surface aria-pressed:font-semibold aria-pressed:text-sea">{t(p.label)}</button>)}
      </div>
      <span className="text-muted">{active && t(active.note)}</span>
    </div>
    <details className="mt-1">
      <summary className="py-3 text-sea">{t(l('调整权重 · 本站计算，非官方评分（0 = 组内最低，100 = 组内最高）','Adjust weights · Site calculation, no official grade (0 = lowest in the group, 100 = highest)'))}</summary>
      <div className="grid gap-x-8 sm:grid-cols-2">
        {keys.map(k => <label key={k}>{t(metricByKey[k].label)}
          <span className="float-right">{Math.round(weights[k]*100/(total || 1))}%</span>
          <input className="block h-10 w-full" type="range" min="0" max="100" value={weights[k]} onChange={e => set({weights:{...weights,[k]:+e.target.value}})}/>
        </label>)}
      </div>
      <p className="text-muted">{t(l('档位和评级按满量程、百分比按全部学校的最低到最高，换算成 0–100 再加权。缺数据的项按其余权重折算，覆盖率低于 60% 不给分。网友评论不足 5 条的学校，口碑按全体平均计，会把综合分略微拉向平均。','Bands and ratings use their full scales. Percentages use the lowest and highest values across schools. We weight values scaled to 0–100, redistributing missing weights. Coverage below 60% gives no score. Schools with fewer than 5 online comments get the average feedback value, which pulls their score slightly towards the average.'))}</p>
    </details>
  </section>
}
