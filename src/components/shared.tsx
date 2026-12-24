import { concerns, ERO_KEYS, ERO_LABEL, ERO_LEVEL_LABEL } from '../lib/metrics'
import { l, useI18n } from '../lib/i18n'
import type { State } from '../lib/query'
import type { School } from '../lib/types'

/** 所有视图共用的 props：状态 + 局部更新函数 */
export interface ViewProps {
  state: State
  set: (patch: Partial<State>) => void
  toggleCompare: (id: number) => void
}

/** 对比学校的固定颜色：按加入顺序，移除别的学校不会变色由 App 维护的 compare 顺序保证 */
export const SERIES = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)']

/** 潮位条：14 项 ERO 评级，柱高 = 档位（1–4），颜色深浅同步编码 */
export function TideStrip({ school, height = 26, className = '' }: { school: School; height?: number; className?: string }) {
  const { t } = useI18n()
  const r = school.ero?.ratings
  if (!r) return null
  const text = ERO_KEYS.map((k) => `${t(ERO_LABEL[k])}: ${t(ERO_LEVEL_LABEL[r[k].level])}`).join('; ')
  return (
    <span role="img" aria-label={t(l(`ERO 14 项评级。${text}`, `14 ERO judgements. ${text}`))} className={`inline-flex items-end gap-[2px] ${className}`} style={{ height }}>
      {ERO_KEYS.map((k) => (
        <span
          key={k}
          title={`${t(ERO_LABEL[k])}: ${t(ERO_LEVEL_LABEL[r[k].level])}`}
          className="w-[6px] rounded-t-[2px]"
          style={{ height: `${r[k].level * 25}%`, background: `var(--ero-${r[k].level})` }}
        />
      ))}
    </span>
  )
}

/** 低于质量底线的标记；悬停可看理由 */
export function LowBadge({ school }: { school: School }) {
  const { t } = useI18n()
  const why = concerns(school)
  return why.length ? <span title={why.map(t).join('; ')} className="rounded bg-sunken px-1.5 py-0.5 text-xs font-medium text-ink ring-1 ring-muted">{t(l('不推荐', 'Not recommended'))}</span> : null
}

export const EmptyNote = ({ children }: { children: React.ReactNode }) => (
  <p className="rounded-xl bg-sunken px-4 py-3 text-sm leading-relaxed text-muted">{children}</p>
)
