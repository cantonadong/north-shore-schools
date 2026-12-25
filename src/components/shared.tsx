import { concerns, ERO_KEYS, ERO_LABEL, ERO_LEVEL_LABEL, isSerious, mixedOf, tagLabel, tagsOf, THEME_LABEL } from '../lib/metrics'
import { Star } from 'lucide-react'
import { toggleFavorite, useFavorites } from '../lib/favorites'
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

/** 收藏星标；label = 同时显示文字 */
export function FavoriteButton({ school: s, label = false }: { school: School; label?: boolean }) {
  const { t } = useI18n()
  const on = useFavorites().includes(s.id)
  const action = t(on ? l(`取消收藏 ${s.name}`, `Remove ${s.name} from favourites`) : l(`收藏 ${s.name}`, `Add ${s.name} to favourites`))
  return (
    <button aria-label={action} title={action} aria-pressed={on} onClick={(e) => { e.stopPropagation(); toggleFavorite(s.id) }}
      className={'inline-flex min-h-10 min-w-10 items-center justify-center gap-1.5 rounded-lg bg-sunken text-sm ' + (label ? 'px-4' : 'text-sea')}>
      <Star size={18} aria-hidden className="text-sea" fill={on ? 'currentColor' : 'none'} />{label && t(on ? l('已收藏', 'Saved') : l('收藏', 'Save'))}
    </button>
  )
}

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

/** 网友反馈标签，分三行：好评、中立（条数和褒贬不一的主题）、差评。符号与文字同时表达正负面，不只靠颜色 */
export function FeedbackTags({ school: s, each = Infinity }: { school: School; each?: number }) {
  const { t } = useI18n()
  const all = tagsOf(s)
  const mixed = mixedOf(s).slice(0, each)
  if (!s.feedback || !(all.length || mixed.length)) return null
  const n = s.feedback.n
  const chip = ({ key, count }: (typeof all)[number]) => (
    <span key={key} title={t(l(`${n} 条匿名评论中有 ${count} 条这样说，未经核实`, `Said in ${count} of ${n} anonymous comments, unverified`))}
      className={'rounded px-1.5 py-0.5 ' + (isSerious(key) ? 'bg-alert-soft font-semibold text-alert' : key[0] === '-' ? 'text-ink ring-1 ring-line ring-inset' : 'bg-sea-soft text-sea')}>
      <span aria-hidden>{isSerious(key) ? '⚠\uFE0E ' : key[0] === '-' ? '! ' : '+ '}</span>{t(tagLabel(key))} {count}
    </span>
  )
  const good = all.filter((x) => x.key[0] !== '-').slice(0, each)
  // 严重反映全部显示、排最前
  const bad = [...all.filter((x) => isSerious(x.key)), ...all.filter((x) => x.key[0] === '-' && !isSerious(x.key)).slice(0, each)]
  const row = 'flex flex-wrap items-center gap-1'
  return (
    <span className="flex flex-col gap-1 text-xs text-muted">
      {good.length > 0 && <span className={row}>{good.map(chip)}</span>}
      <span className={row}>
        <span>{t(l(`网友评论 ${n} 条`, `${n} online comments`))}</span>
        {mixed.map(({ key, pos, neg }) => (
          <span key={key} title={t(l(`${pos} 条好评，${neg} 条差评，未经核实`, `${pos} positive, ${neg} negative, unverified`))} className="rounded bg-sunken px-1.5 py-0.5 text-ink">
            <span aria-hidden>± </span>{t(l(`${THEME_LABEL[key].name.zh}褒贬不一`, `${THEME_LABEL[key].name.en}: mixed`))} {pos + neg}
          </span>
        ))}
      </span>
      {bad.length > 0 && <span className={row}>{bad.map(chip)}</span>}
    </span>
  )
}

export const EmptyNote = ({ children }: { children: React.ReactNode }) => (
  <p className="rounded-xl bg-sunken px-4 py-3 text-sm leading-relaxed text-muted">{children}</p>
)
