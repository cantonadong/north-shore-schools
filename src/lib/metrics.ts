// 所有指标、标签与评分口径。UI 只从这里取，不自行计算。
import { schools } from './data'
import type { Area, AttainmentKey, EroKey, EroLevel, School, Stage, SummaryKey } from './types'

export const STAGE_LABEL: Record<Stage, string> = { primary: '小学', intermediate: '初中', secondary: '高中', composite: '一贯制', specialist: '特教' }
export const AREA_LABEL: Record<Area, string> = { core: '北岸核心', hibiscus: 'Hibiscus Coast', northwest: 'Hobsonville 一带' }
export const AUTHORITY_LABEL = { state: '公立', integrated: '特色公立' } as const
export const GENDER_LABEL = { coed: '混校', girls: '女校', boys: '男校' } as const
export const ERO_LEVEL_LABEL: Record<EroLevel, string> = { 4: '卓越', 3: '良好', 2: '努力中', 1: '需改进' }
export const ERO_LABEL: Record<EroKey, string> = {
  achievement: '学业成就', progress: '学生进步', literacy: '读写基础', numeracy: '数学基础', attendance: '出勤',
  engagement: '参与和归属', equity: '公平', leadership: '领导力', teaching: '教学', curriculum: '课程',
  assessment: '评估', additionalNeeds: '特需支持', improvement: '持续改进', governance: '校董治理',
}
export const ERO_KEYS = Object.keys(ERO_LABEL) as EroKey[]
export const SUMMARY_LABEL: Record<SummaryKey, string> = {
  learners: '学生表现如何', teaching: '教学质量如何', curriculum: '课程能否照顾所有学生', improvement: '规划与持续改进', inclusion: '包容与身心健康', community: '家校合作',
}
export const ATTAINMENT_LABEL: Record<AttainmentKey, string> = { l1: 'NCEA 1 级', l2: 'NCEA 2 级', l3: 'NCEA 3 级', ue: '大学入学 UE', retention17: '留校至 17 岁' }

/** 毕业生人数低于此值时，一两个学生就能让百分比大幅波动：只展示，不参与排名和回归 */
export const MIN_COHORT = 20

export const latest = (s: School, k: AttainmentKey) => s.attainment?.[k]?.at(-1) ?? null
export const cohortOf = (s: School) => latest(s, 'l3')?.cohort ?? null
export const smallCohort = (s: School) => {
  const c = cohortOf(s)
  return c !== null && c < MIN_COHORT
}

/** 14 项 ERO 评级的平均档位（1–4） */
export const eroMean = (s: School) => {
  const r = s.ero?.ratings
  if (!r) return null
  const v = Object.values(r)
  return v.reduce((a, b) => a + b.level, 0) / v.length
}

/** NCEA 3 级首末年变化（百分点） */
export const l3Trend = (s: School) => {
  const p = s.attainment?.l3
  return p && p.length > 1 && !smallCohort(s) ? p[p.length - 1].value - p[0].value : null
}

export function fitLine(pts: [number, number][]) {
  const n = pts.length
  const mx = pts.reduce((a, p) => a + p[0], 0) / n
  const my = pts.reduce((a, p) => a + p[1], 0) / n
  const sxy = pts.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0)
  const sxx = pts.reduce((a, p) => a + (p[0] - mx) ** 2, 0)
  const syy = pts.reduce((a, p) => a + (p[1] - my) ** 2, 0)
  const slope = sxy / sxx
  return { slope, intercept: my - slope * mx, r2: (sxy * sxy) / (sxx * syy), n }
}
const eligible = schools.filter((s) => s.eqi !== null && latest(s, 'l3') && !smallCohort(s))
/** EQI → NCEA 3 级 的线性拟合（本数据集内有学业数据的学校） */
export const eqiFit = fitLine(eligible.map((s) => [s.eqi!, latest(s, 'l3')!.value]))
/** 实际 3 级达成率 − 同等 EQI 下的预期值（百分点）。正数 = 比生源背景预期更好 */
export const vsExpected = (s: School) =>
  s.eqi !== null && latest(s, 'l3') && !smallCohort(s) ? latest(s, 'l3')!.value - (eqiFit.intercept + eqiFit.slope * s.eqi) : null

export type MetricKey = AttainmentKey | 'eroMean' | 'l3Trend' | 'vsExpected' | 'eqi' | 'roll' | 'intlPct'
export interface Metric {
  key: MetricKey
  label: string
  short: string
  group: '学业' | '评估' | '衍生' | '背景'
  /** 1 = 越高越好，0 = 中性背景信息，不代表好坏 */
  better: 1 | 0
  get: (s: School) => number | null
  format: (v: number) => string
  hint: string
}
const pct = (v: number) => `${v.toFixed(1)}%`
const pp = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(1)}`
const SHORT: Record<AttainmentKey, string> = { l1: 'L1', l2: 'L2', l3: 'L3', ue: 'UE', retention17: '留校' }
const att = (key: AttainmentKey, hint: string): Metric => ({
  key, label: ATTAINMENT_LABEL[key], short: SHORT[key], group: '学业', better: 1, get: (s) => latest(s, key)?.value ?? null, format: pct, hint,
})
export const METRICS: Metric[] = [
  att('ue', '离校生中获得大学入学资格的比例。部分学校无公开数据；来源为 Kiwiblog 转载的教育部数据。'),
  att('l3', '离校生中至少达到 NCEA 3 级或同等水平的比例。来源：教育部 Education Counts。'),
  att('l2', '离校生中至少达到 NCEA 2 级或同等水平的比例。来源：教育部 Education Counts。'),
  att('l1', '离校生中至少达到 NCEA 1 级或同等水平的比例。来源：教育部 Education Counts。'),
  att('retention17', '离校生中读到 17 岁或以上才离校的比例。来源：教育部 Education Counts。'),
  { key: 'eroMean', label: 'ERO 平均评级', short: 'ERO', group: '评估', better: 1, get: eroMean, format: (v) => v.toFixed(2), hint: '教育评估署 2026 年新版报告 14 个领域的平均档位（满分 4）。平均值由本站计算，ERO 本身不给总评。' },
  { key: 'vsExpected', label: '超出预期', short: '超预期', group: '衍生', better: 1, get: vsExpected, format: pp, hint: `NCEA 3 级达成率减去同等 EQI 学校的预期值（百分点）。本站用 ${eqiFit.n} 所学校线性回归估算，仅供参考。` },
  { key: 'l3Trend', label: '三年变化', short: '变化', group: '衍生', better: 1, get: l3Trend, format: pp, hint: 'NCEA 3 级达成率从最早到最新一年的变化（百分点），通常为 2023 至 2025 年。' },
  { key: 'eqi', label: '公平指数 EQI', short: 'EQI', group: '背景', better: 0, get: (s) => s.eqi, format: (v) => String(v), hint: '344–569，越高表示学生面临的社会经济障碍越多。它不衡量学校质量。' },
  { key: 'roll', label: '在校人数', short: '人数', group: '背景', better: 0, get: (s) => s.roll, format: (v) => v.toLocaleString('en-NZ'), hint: '教育部目录中的最新在册人数。' },
  { key: 'intlPct', label: '国际生占比', short: '国际生', group: '背景', better: 0, get: (s) => (s.roll && s.international !== null ? (100 * s.international) / s.roll : null), format: pct, hint: '国际付费学生占在校人数的比例。' },
]
export const metricByKey = Object.fromEntries(METRICS.map((m) => [m.key, m])) as Record<MetricKey, Metric>

// ---- 综合分：用户自定权重 ----
export type WeightKey = 'ue' | 'l3' | 'l2' | 'retention17' | 'eroMean' | 'vsExpected' | 'l3Trend'
export type Weights = Record<WeightKey, number>
export const WEIGHT_KEYS: WeightKey[] = ['ue', 'l3', 'l2', 'retention17', 'eroMean', 'vsExpected', 'l3Trend']
export const PRESETS: { id: string; label: string; note: string; weights: Weights }[] = [
  { id: 'balanced', label: '均衡', note: '兼顾成绩、评估与进步', weights: { ue: 15, l3: 25, l2: 10, retention17: 10, eroMean: 15, vsExpected: 15, l3Trend: 10 } },
  { id: 'academic', label: '升学优先', note: '看重大学入学与高阶成绩', weights: { ue: 45, l3: 40, l2: 15, retention17: 0, eroMean: 0, vsExpected: 0, l3Trend: 0 } },
  { id: 'growth', label: '加工能力', note: '看重超出生源预期与进步', weights: { ue: 0, l3: 15, l2: 0, retention17: 10, eroMean: 15, vsExpected: 40, l3Trend: 20 } },
  { id: 'ero', label: '官方评估', note: '只看 ERO 14 项评级', weights: { ue: 0, l3: 0, l2: 0, retention17: 0, eroMean: 100, vsExpected: 0, l3Trend: 0 } },
]
/** 至少要有这么多权重有数据支撑，才给综合分 */
export const MIN_COVERAGE = 0.6

const range = Object.fromEntries(
  WEIGHT_KEYS.map((k) => {
    if (k === 'eroMean') return [k, [1, 4]]
    const v = schools.filter((s) => !smallCohort(s)).map((s) => metricByKey[k].get(s)).filter((x): x is number => x !== null)
    return [k, [Math.min(...v), Math.max(...v)]]
  }),
) as Record<WeightKey, [number, number]>

export interface Score { value: number | null; coverage: number; missing: WeightKey[] }
/** 各指标按全数据集固定区间换算到 0–100 后加权。区间不随筛选变化，所以筛选不会改变分数。 */
export function scoreOf(s: School, w: Weights): Score {
  const active = WEIGHT_KEYS.filter((k) => w[k] > 0)
  const total = active.reduce((a, k) => a + w[k], 0)
  const missing: WeightKey[] = []
  if (!total) return { value: null, coverage: 0, missing }
  let sum = 0
  let have = 0
  for (const k of active) {
    const v = metricByKey[k].get(s)
    if (v === null || smallCohort(s)) {
      missing.push(k)
      continue
    }
    const [lo, hi] = range[k]
    sum += (w[k] * 100 * (v - lo)) / (hi - lo)
    have += w[k]
  }
  const coverage = have / total
  return { value: coverage >= MIN_COVERAGE ? sum / have : null, coverage, missing }
}
