import { expect, test } from 'vitest'
import { schoolById, schools } from './data'
import { eqiFit, eroMean, latest, PRESETS, scoreOf, vsExpected } from './metrics'
import { defaults, filterSchools, fromQuery, rankSchools, toQuery } from './query'

const by = (id: number) => schoolById.get(id)!
const all = { ...defaults, stages: [], areas: [] }

test('筛选：空选择 = 不限；多选取并集', () => {
  expect(filterSchools(schools, all)).toHaveLength(schools.length)
  const r = filterSchools(schools, { ...all, stages: ['intermediate', 'secondary'] })
  expect(new Set(r.map((s) => s.stage))).toEqual(new Set(['intermediate', 'secondary']))
})
test('设了门槛时，缺数据的学校被排除', () => {
  const r = filterSchools(schools, { ...all, min: { l3: 85 } })
  expect(r.length).toBeGreaterThan(0)
  expect(r.every((s) => latest(s, 'l3')!.value >= 85)).toBe(true)
})
test('小样本学校（TKKM）与缺数据学校没有名次，且排最后', () => {
  const rows = rankSchools(schools, { ...all, sort: 'l3', dir: 'desc' })
  expect(rows[0].rank).toBe(1)
  expect(rows.find((r) => r.school.id === 1584)!.rank).toBeNull()
  const firstNull = rows.findIndex((r) => r.rank === null)
  expect(rows.slice(firstNull).every((r) => r.rank === null)).toBe(true)
  expect(rankSchools(schools, { ...all, sort: 'l3', dir: 'asc' })[0].rank).toBe(1)
})
test('综合分：不随筛选变化；数据覆盖不足不给分', () => {
  const score = (list: typeof schools) => rankSchools(list, all).find((r) => r.school.id === 28)!.score.value
  expect(score(schools)).toBe(score([by(28)]))
  expect(scoreOf(by(1242), PRESETS[0].weights).value).toBeNull()
  for (const p of PRESETS)
    for (const s of schools) {
      const v = scoreOf(s, p.weights).value
      if (v !== null) expect(v >= 0 && v <= 100).toBe(true)
    }
})
test('回归：EQI 越高预期越低，残差均值为 0', () => {
  expect(eqiFit.slope).toBeLessThan(0)
  const r = schools.map(vsExpected).filter((v): v is number => v !== null)
  expect(r.reduce((a, b) => a + b, 0) / r.length).toBeCloseTo(0, 6)
})
test('URL 往返一致；非法参数回落默认值', () => {
  const s = { ...defaults, view: 'compare' as const, stages: [], q: 'a&b', min: { l3: 80 }, compare: [28, 38], weights: PRESETS[1].weights, sort: 'ue' as const }
  expect(fromQuery(toQuery(s))).toEqual(s)
  expect(fromQuery('')).toEqual(defaults)
  expect(fromQuery('sort=constructor:up&min=__proto__:1&stages=x&w=1-2')).toEqual({ ...defaults, stages: [] })
})
test('默认排名快照（数据更新后请人工核对再用 vitest -u 更新）', () => {
  const rows = rankSchools(filterSchools(schools, { ...defaults, areas: [] }), defaults)
  expect(rows.map((r) => `${r.rank ?? '–'} ${r.school.name} ${r.score.value?.toFixed(1) ?? '–'} 覆盖${Math.round(r.score.coverage * 100)}% 超预期${vsExpected(r.school)?.toFixed(1) ?? '–'} ERO${eroMean(r.school)?.toFixed(2) ?? '–'}`)).toMatchSnapshot()
})
