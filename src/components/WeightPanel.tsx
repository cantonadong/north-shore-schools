import { l, useI18n } from '../lib/i18n'
import { metricByKey, PRESETS, SCORE_RULES, weightKeysFor } from '../lib/metrics'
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
      <summary className="py-3 text-sea">{t(l('怎么算的 · 调整权重（本站计算，非官方评分）','How it works · Adjust weights (our calculation, not an official grade)'))}</summary>
      <div className="grid gap-x-8 sm:grid-cols-2">
        {keys.map(k => <label key={k}>{t(metricByKey[k].label)}
          <span className="float-right">{Math.round(weights[k]*100/(total || 1))}%</span>
          <input className="block h-10 w-full" type="range" min="0" max="100" value={weights[k]} onChange={e => set({weights:{...weights,[k]:+e.target.value}})}/>
        </label>)}
      </div>
      <ul className="list-disc space-y-1 pl-5 text-muted">{SCORE_RULES.map(x => <li key={x.en}>{t(x)}</li>)}</ul>
    </details>
  </section>
}
