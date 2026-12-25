// 筛选 + 排序 + URL 状态（可分享链接）
import { schoolById } from './data'
import { compactAreas, concerns, DISTRICT_KEYS, DISTRICTS_OF, HAS_KEYS, type HasKey, hasIt, inLevel, LEVELS, type MetricKey, metricByKey, metricsFor, PRESETS, reportKind, type Score, scoreOf, smallCohort, TAG_KEYS, type TagKey, tagsOf, WEIGHT_KEYS, weightKeysFor, type Weights } from './metrics'
import type { Area, District, Level, School } from './types'

export type View = 'rank' | 'map' | 'scatter' | 'compare'
export type SortKey = MetricKey | 'score' | 'name'
export interface State {
  view: View
  q: string
  level: Level
  /** 年级范围。小学：6 = 读到 6 年级，8 = 读到 8 年级或更高；初中：mid = 只有 7–8 年级，low = 从小学读上来，high = 可继续读高年级 */
  upTo: 'any' | '6' | '8' | 'mid' | 'low' | 'high'
  /** 小区；网址里整个大区都选中时写成大区名 */
  areas: District[]
  authority: ('state' | 'integrated')[]
  gender: ('coed' | 'girls' | 'boys')[]
  zone: 'any' | 'yes' | 'no'
  /** ERO 报告版本 */
  report: 'any' | 'new' | 'old'
  noDonations: boolean
  /** 显示“不推荐”的学校（默认隐藏） */
  showLow: boolean
  /** 网友反馈标签：'activities' = 必须有这个好评标签，'-bullying' = 排除有这个差评标签的学校 */
  tags: TagKey[]
  /** 学校官网写明有的项目 */
  has: HasKey[]
  /** 设了门槛时，缺该项数据的学校会被排除 */
  min: Partial<Record<MetricKey, number>>
  max: Partial<Record<MetricKey, number>>
  sort: SortKey
  dir: 'asc' | 'desc'
  weights: Weights
  /** 散点图选中的指标 */
  focus: MetricKey | null
  /** 地图上要定位的学校；有学区的同时显示学区 */
  zoneOf: number | null
  compare: number[]
  open: number | null
}
export const MAX_COMPARE = 4
export const defaults: State = {
  view: 'rank', q: '', level: 'primary', upTo: 'any', areas: [], authority: [], gender: [], zone: 'any', report: 'any', noDonations: false, showLow: false, tags: [], has: [],
  min: {}, max: {}, sort: 'basics', dir: 'desc', weights: PRESETS.primary[0].weights, focus: null, zoneOf: null, compare: [], open: null,
}

/** 默认按单项官方数据排（小学、初中看读写数，高中看 NCEA 3 级），而不是综合分：综合分缺项时按其余权重折算，会让少公布一项的学校占便宜 */
const DEFAULT_SORT: Record<Level, SortKey> = { primary: 'basics', intermediate: 'basics', secondary: 'l3', specialist: 'name' }

/** 切换学段：清掉只适用于旧学段的门槛，权重和排序回到新学段默认 */
export const switchLevel = (level: Level): Partial<State> => ({ level, upTo: 'any', min: {}, max: {}, gender: [], focus: null, zoneOf: null, sort: DEFAULT_SORT[level], dir: level === 'specialist' ? 'asc' : 'desc', weights: PRESETS[level][0].weights })

export const UPTO: Record<Level, State['upTo'][]> = { primary: ['any', '6', '8'], intermediate: ['any', 'mid', 'low', 'high'], secondary: ['any'], specialist: ['any'] }
const matchesYears = (s: School, upTo: State['upTo']) => {
  const [from, to] = s.years ?? [0, 0]
  return { any: true, '6': to === 6, '8': to >= 8, mid: from === 7 && to === 8, low: from < 7, high: to > 8 }[upTo]
}

const plain = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f'’.]/g, '').toLowerCase()
/** 搜索：不分大小写，忽略撇号和长音符号；多个词要都出现 */
export function matchesText(s: School, q: string) {
  const text = plain([s.name, s.suburb, s.board, s.address].join(' '))
  return plain(q).split(/\s+/).every((w) => text.includes(w))
}

export function filterSchools(list: School[], f: State) {
  const pick = <T,>(sel: T[], v: T) => !sel.length || sel.includes(v)
  const within = (s: School, bounds: State['min'], ok: (v: number, b: number) => boolean) =>
    Object.entries(bounds).every(([k, b]) => {
      const v = metricByKey[k as MetricKey].get(s)
      return v !== null && ok(v, b!)
    })
  const tagOk = (s: School) => f.tags.every((k) => tagsOf(s).some((x) => x.key === k) === (k[0] !== '-'))
  return list.filter(
    (s) =>
      matchesText(s, f.q) &&
      inLevel(s, f.level) && matchesYears(s, f.upTo) && pick(f.areas, s.district) && pick(f.authority, s.authority) && pick(f.gender, s.gender) &&
      (f.zone === 'any' || s.zoned === (f.zone === 'yes')) &&
      (f.showLow || !concerns(s).length) && tagOk(s) && f.has.every((k) => hasIt(s, k)) &&
      (f.report === 'any' || reportKind(s) === f.report) &&
      (!f.noDonations || s.donations.startsWith('Donations should not')) &&
      within(s, f.min, (v, b) => v >= b) &&
      within(s, f.max, (v, b) => v <= b),
  )
}

export interface Row { school: School; score: Score; value: number | null; rank: number | null }
/** 排名：缺数据或样本过小的学校始终排在最后且没有名次；同值并列同名次 */
export function rankSchools(list: School[], f: Pick<State, 'sort' | 'dir' | 'weights'>): Row[] {
  const { sort, dir, weights } = f
  const rows: Row[] = list.map((school) => {
    const score = scoreOf(school, weights)
    return { school, score, value: sort === 'score' ? score.value : sort === 'name' ? null : metricByKey[sort].get(school), rank: null }
  })
  const sign = dir === 'desc' ? -1 : 1
  const byName = (a: Row, b: Row) => a.school.name.localeCompare(b.school.name)
  if (sort === 'name') return rows.sort((a, b) => sign * byName(a, b))
  const attainment = ['ue', 'l3', 'l2', 'l1', 'retention17', 'tertiary', 'degree'].includes(sort)
  const ranked = (r: Row) => r.value !== null && !(attainment && smallCohort(r.school))
  rows.sort((a, b) => Number(ranked(b)) - Number(ranked(a)) || (ranked(a) ? sign * (a.value! - b.value!) : 0) || byName(a, b))
  rows.forEach((r, i) => {
    if (!ranked(r)) return
    const prev = rows[i - 1]
    r.rank = prev && prev.value === r.value ? prev.rank : i + 1
  })
  return rows
}

// ---- URL ----
const ALLOWED = {
  authority: ['state', 'integrated'],
  gender: ['coed', 'girls', 'boys'],
}
const LISTS = ['authority', 'gender'] as const
const weightString = (w: Weights) => WEIGHT_KEYS.map((k) => w[k]).join('-')

export function toQuery(s: State) {
  const p = new URLSearchParams()
  if (s.view !== defaults.view) p.set('view', s.view)
  if (s.level !== defaults.level) p.set('level', s.level)
  if (s.upTo !== 'any') p.set('upto', s.upTo)
  if (s.q) p.set('q', s.q)
  if (s.areas.length) p.set('areas', compactAreas(s.areas).join())
  for (const k of LISTS) if (s[k].join() !== defaults[k].join()) p.set(k, s[k].join())
  if (s.zone !== 'any') p.set('zone', s.zone)
  if (s.report !== 'any') p.set('ero', s.report)
  if (s.noDonations) p.set('nodonation', '1')
  if (s.showLow) p.set('low', '1')
  if (s.tags.length) p.set('tags', s.tags.join())
  if (s.has.length) p.set('has', s.has.join())
  for (const k of ['min', 'max'] as const) {
    const e = Object.entries(s[k])
    if (e.length) p.set(k, e.map(([a, b]) => `${a}:${b}`).join())
  }
  const base = switchLevel(s.level)
  if (s.sort !== base.sort || s.dir !== base.dir) p.set('sort', `${s.sort}:${s.dir}`)
  // 按综合分排名时总是写明权重：以后默认方案变了，分享的链接结果不变
  if (s.sort === 'score' || weightString(s.weights) !== weightString(PRESETS[s.level][0].weights)) p.set('w', weightString(s.weights))
  if (s.focus) p.set('focus', s.focus)
  if (s.zoneOf) p.set('zoneof', String(s.zoneOf))
  if (s.compare.length) p.set('compare', s.compare.join())
  if (s.open) p.set('school', String(s.open))
  return p.toString()
}

export function fromQuery(query: string): State {
  const p = new URLSearchParams(query)
  const oneOf = <T extends string>(v: string | null | undefined, ok: readonly T[], d: T) => (ok.includes(v as T) ? (v as T) : d)
  const list = <K extends (typeof LISTS)[number]>(k: K) =>
    (p.has(k) ? p.get(k)!.split(',').filter((x) => ALLOWED[k].includes(x)) : defaults[k]) as State[K]
  const level = oneOf(p.get('level'), LEVELS, defaults.level)
  const usable = (k: string) => metricsFor(level).some((m) => m.key === k)
  const bounds = (k: string) =>
    Object.fromEntries(
      (p.get(k) ?? '').split(',').map((x) => x.split(':')).filter(([a, b]) => usable(a) && b && Number.isFinite(+b)).map(([a, b]) => [a, +b]),
    )
  const base = { ...defaults, ...switchLevel(level) }
  const [sort, dir] = (p.get('sort') ?? '').split(':')
  const w = (p.get('w') ?? '').split('-').map(Number)
  // 旧链接的权重少几项（12 或 13 项），补 0
  if (w.length === 12 || w.length === 13) w.push(...Array(WEIGHT_KEYS.length - w.length).fill(0))
  const located = schoolById.get(Number(p.get('zoneof')))
  const ids = (p.get('compare') ?? '').split(',').map(Number).filter((n) => schoolById.has(n))
  return {
    view: oneOf(p.get('view'), ['rank', 'map', 'scatter', 'compare'], 'rank'),
    q: p.get('q') ?? '',
    level, upTo: oneOf(p.get('upto'), UPTO[level], 'any'),
    areas: DISTRICT_KEYS.filter((d) => (p.get('areas') ?? '').split(',').some((x) => x === d || DISTRICTS_OF[x as Area]?.includes(d))), authority: list('authority'), gender: list('gender'),
    zone: oneOf(p.get('zone'), ['any', 'yes', 'no'], 'any'),
    report: p.get('ero') === '1' ? 'new' : oneOf(p.get('ero'), ['any', 'new', 'old'], 'any'), // 旧链接用 1 表示新版
    noDonations: p.get('nodonation') === '1', showLow: p.get('low') === '1',
    tags: TAG_KEYS.filter((k) => (p.get('tags') ?? '').split(',').includes(k)),
    has: HAS_KEYS.filter((k) => (p.get('has') ?? '').split(',').includes(k)),
    min: bounds('min'), max: bounds('max'),
    sort: (sort === 'score' || sort === 'name' || Object.hasOwn(metricByKey, sort) ? sort : base.sort) as SortKey,
    dir: oneOf(dir, ['asc', 'desc'], base.dir),
    weights: w.length === WEIGHT_KEYS.length && w.every((n) => n >= 0 && n <= 100) ? (Object.fromEntries(WEIGHT_KEYS.map((k, i) => [k, weightKeysFor(level).includes(k) ? w[i] : 0])) as Weights) : base.weights,
    focus: usable(p.get('focus') ?? '') ? (p.get('focus') as MetricKey) : null,
    zoneOf: located && inLevel(located, level) ? located.id : null,
    compare: [...new Set(ids)].slice(0, MAX_COMPARE),
    open: Number(p.get('school')) || null,
  }
}
