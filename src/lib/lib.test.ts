import { expect, test } from 'vitest'
import { schoolById, schools } from './data'
import { basicsMean, eqiFit, eroMean, latest, LEVELS, inLevel, levelOf, PRESETS, scoreOf, vsExpected, WEIGHT_KEYS } from './metrics'
import { defaults, filterSchools, fromQuery, rankSchools, type State, switchLevel, toQuery } from './query'

const by = (id: number) => schoolById.get(id)!
const at = (level: State['level'], patch: Partial<State> = {}): State => ({ ...defaults, areas: [], ...switchLevel(level), ...patch })

test('默认是小学；每所学校属于一个学段，一贯制学校另外出现在小学', () => {
  expect(defaults.level).toBe('primary')
  const total = LEVELS.reduce((n, level) => n + filterSchools(schools, at(level)).length, 0)
  expect(total).toBe(schools.length + schools.filter((s) => s.stage === 'composite').length)
  expect(filterSchools(schools, at('primary')).every((s) => inLevel(s, 'primary') || levelOf(s) === 'primary')).toBe(true)
})
test('小学年级筛选：读到 6 年级 + 读到 8 年级 = 全部小学', () => {
  const n = (upTo: State['upTo']) => filterSchools(schools, at('primary', { upTo })).length
  expect(n('6') + n('8')).toBe(n('any'))
})
test('设了门槛时，缺数据的学校被排除', () => {
  const r = filterSchools(schools, at('secondary', { min: { l3: 85 } }))
  expect(r.length).toBeGreaterThan(0)
  expect(r.every((s) => latest(s, 'l3')!.value >= 85)).toBe(true)
  expect(filterSchools(schools, at('primary', { min: { basics: 1 } })).every((s) => basicsMean(s) !== null)).toBe(true)
})
test('小样本学校（TKKM）与缺数据学校没有名次，且排最后', () => {
  const rows = rankSchools(schools, { ...at('secondary'), sort: 'l3', dir: 'desc' })
  expect(rows[0].rank).toBe(1)
  expect(rows.find((r) => r.school.id === 1584)!.rank).toBeNull()
  const firstNull = rows.findIndex((r) => r.rank === null)
  expect(rows.slice(firstNull).every((r) => r.rank === null)).toBe(true)
  expect(rankSchools(schools, { ...at('secondary'), sort: 'l3', dir: 'asc' })[0].rank).toBe(1)
})
test('综合分：不随筛选变化；在 0–100 内；无 ERO 评估报告的小学不给分', () => {
  const score = (list: typeof schools) => rankSchools(list, at('secondary')).find((r) => r.school.id === 28)!.score.value
  expect(score(schools)).toBe(score([by(28)]))
  expect(scoreOf(by(1387), PRESETS.primary[0].weights).value).toBeNull()
  for (const level of LEVELS)
    for (const p of PRESETS[level])
      for (const s of schools) {
        const v = scoreOf(s, p.weights).value
        if (v !== null) expect(v >= 0 && v <= 100).toBe(true)
      }
})
test('小学默认按读写数档位排：三科不全的没有名次，同档并列', () => {
  const rows = rankSchools(filterSchools(schools, at('primary')), at('primary'))
  expect(rows.every((r) => (r.rank === null) === (basicsMean(r.school) === null))).toBe(true)
  for (let i = 1; i < rows.length; i++) if (rows[i].rank && rows[i].value === rows[i - 1].value) expect(rows[i].rank).toBe(rows[i - 1].rank)
})
test('回归：EQI 越高预期越低，残差均值为 0', () => {
  expect(eqiFit.slope).toBeLessThan(0)
  const r = schools.map(vsExpected).filter((v): v is number => v !== null)
  expect(r.reduce((a, b) => a + b, 0) / r.length).toBeCloseTo(0, 6)
})
test('URL 往返一致；非法参数回落默认值', () => {
  const s = at('secondary', { view: 'compare', areas: ['core'], q: 'a&b', min: { l3: 80 }, compare: [28, 38], weights: PRESETS.secondary[1].weights, sort: 'ue' })
  expect(fromQuery(toQuery(s))).toEqual(s)
  for (const level of LEVELS) expect(fromQuery(toQuery(at(level)))).toEqual(at(level))
  expect(fromQuery('')).toEqual(defaults)
  expect(fromQuery('sort=constructor:up&min=__proto__:1&areas=x&w=1-2')).toEqual({ ...defaults, areas: [] })
  expect(WEIGHT_KEYS).toHaveLength(11)
})
test('默认排名快照（数据更新后请人工核对再用 vitest -u 更新）', () => {
  for (const level of ['primary', 'intermediate', 'secondary'] as const) {
    const rows = rankSchools(filterSchools(schools, at(level)), at(level))
    expect(rows.map((r) => `${r.rank ?? '–'} ${r.school.name} ${r.score.value?.toFixed(1) ?? '–'} 覆盖${Math.round(r.score.coverage * 100)}% 读写数${basicsMean(r.school)?.toFixed(2) ?? '–'} ERO${eroMean(r.school)?.toFixed(2) ?? '–'}`)).toMatchSnapshot(level)
  }
})
