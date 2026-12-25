import { expect, test } from 'vitest'
import details from '../data/details.json'
import type { Details, ThemeKey } from './types'
import { schoolById, schools } from './data'
import { basicsMean, concerns, eqiFit, eroBoth, eroMean, eroOld, latest, LEVELS, metricByKey, pointsOf, inLevel, isSerious, levelOf, mixedOf, PRESETS, recency, reportKind, rollGrowth, scoreOf, SERIOUS, SHARED_KEYS, sharedLevel, tagsOf, voice, VOICE_MEAN, vsExpected, WEIGHT_KEYS } from './metrics'
import { defaults, filterSchools, fromQuery, matchesText, rankSchools, type State, switchLevel, toQuery } from './query'
import { compactAreas, DISTRICT_KEYS, DISTRICTS_OF } from './metrics'
import { parseFavorites } from './favorites'
import { inZone, zoneById, zones } from './zones'

const by = (id: number) => schoolById.get(id)!
const at = (level: State['level'], patch: Partial<State> = {}): State => ({ ...defaults, showLow: true, ...switchLevel(level), ...patch })

test('默认是小学；一所学校可以出现在多栏', () => {
  expect(defaults.level).toBe('primary')
  expect(schools.every((s) => inLevel(s, levelOf(s)) && LEVELS.some((level) => filterSchools([s], at(level)).length))).toBe(true)
  expect(filterSchools(schools, at('primary')).every((s) => inLevel(s, 'primary') || levelOf(s) === 'primary')).toBe(true)
})
test('小学年级筛选：读到 6 年级 + 读到 8 年级 = 全部小学', () => {
  const n = (upTo: State['upTo']) => filterSchools(schools, at('primary', { upTo })).length
  expect(n('6') + n('8')).toBe(n('any'))
})
test('初中包含所有开设 7–8 年级的学校；三种类型覆盖全部', () => {
  const pick = (upTo: State['upTo']) => filterSchools(schools, at('intermediate', { upTo })).map((s) => s.id)
  const all = pick('any')
  // 独立初中、读到 8 年级的小学、7–13 年级中学、7–10 年级、一贯制
  for (const id of [1225, 344, 25, 6948, 432]) expect(all).toContain(id)
  for (const id of [28, 1242]) expect(all).not.toContain(id)
  expect(pick('mid').every((id) => by(id).stage === 'intermediate')).toBe(true)
  expect(new Set([...pick('mid'), ...pick('low'), ...pick('high')]).size).toBe(all.length)
  expect(fromQuery('upto=mid').upTo).toBe('any')
})
test('不推荐：默认隐藏；缺数据和小样本不算理由；名单变化需人工核对', () => {
  const low = schools.filter((s) => concerns(s).length)
  expect(filterSchools(schools, defaults).some((s) => low.includes(s))).toBe(false)
  expect(low.every((s) => s.bands || s.attainment || s.ero?.ratings)).toBe(true)
  expect(concerns(by(1584))).toEqual([])
  expect(low.map((s) => s.name)).toMatchSnapshot()
})
test('历年人数：每校都有、年份连续、各年级之和等于总数，与目录人数相差不超过四分之一', () => {
  for (const s of schools) {
    const last = s.rolls.at(-1)!
    s.rolls.slice(1).forEach((p, i) => expect(p.year, s.name).toBe(s.rolls[i].year + 1))
    expect(s.levels!.reduce((a, b) => a + b, 0), s.name).toBe(last.value)
    if (s.roll! >= 50) expect(Math.abs(last.value / s.roll! - 1), s.name).toBeLessThan(0.25)
  }
  expect(rollGrowth(by(28))).toBeCloseTo((100 * (4166 - 3191)) / 3191, 6)
  expect(rollGrowth(by(764))).toBeNull()
    // 每位老师对应学生数：同一年的人数 ÷ FTTE
    const rc = by(28).teachers.at(-1)!
    expect([rc.year, rc.head, rc.ftte]).toEqual([2025, 267, 245.5441])
    expect(metricByKey.perTeacher.get(by(28))).toBeCloseTo(by(28).rolls.find((r) => r.year === 2025)!.value / 245.5441, 6)
    expect(metricByKey.perTeacher.get(by(1194))).toBeNull()
})
test('区域：每个小区只属于一个大区且都有学校；旧的大区链接仍可用', () => {
  expect(Object.values(DISTRICTS_OF).flat().sort()).toEqual([...DISTRICT_KEYS].sort())
  const core = fromQuery('areas=core').areas
  expect(filterSchools(schools, at('primary', { areas: core })).length).toBe(filterSchools(schools, at('primary')).filter((s) => s.area === 'core').length)
  expect(compactAreas([...core, 'orewa'])).toEqual(['core', 'orewa'])
  expect(filterSchools(schools, at('secondary', { areas: ['albany'] })).map((s) => s.name).sort()).toEqual(['Albany Junior High School', 'Albany Senior High School', 'Vanguard Military School'])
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
test('收藏：去重，忽略坏数据和不存在的学校', () => {
  expect(parseFavorites('[28,28,1492,1,"28",null]')).toEqual([28, 1492])
  for (const bad of [null, '', '{', '{"a":1}', '5']) expect(parseFavorites(bad)).toEqual([])
})
test('搜索：忽略撇号、长音和词序', () => {
  expect(matchesText(by(1492), 'st johns')).toBe(true)
  expect(matchesText(by(28), 'college rangitoto')).toBe(true)
  expect(matchesText(by(28), 'rangitoto primary')).toBe(false)
  expect(filterSchools(schools, at('primary', { q: ' ' })).length).toBe(filterSchools(schools, at('primary')).length)
})
test('首屏数据不带原文；详情数据每校都有且一致', () => {
  for (const s of schools) {
    const d = (details as unknown as Record<string, Details>)[s.id]
    expect(JSON.stringify(s.profile), s.name).not.toContain('quote')
    expect(d.profile.costs.map((c) => c.amount), s.name).toEqual(s.profile!.costs.map((c) => c.amount))
    expect(d.uniformShop?.items.map((x) => x.price), s.name).toEqual(s.uniformShop?.items.map((x) => x.price))
    expect(s.website, s.name).toMatch(/^https:/)
  }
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
  const s = at('secondary', { view: 'compare', areas: ['albany', 'brownsbay'], q: 'a&b', min: { l3: 80 }, compare: [28, 38], has: ['pool', 'afterCare'], weights: PRESETS.secondary[1].weights, sort: 'ue', zoneOf: 36 })
  expect(fromQuery(toQuery(s))).toEqual(s)
  for (const level of LEVELS) expect(fromQuery(toQuery(at(level)))).toEqual(at(level))
  expect(fromQuery('')).toEqual(defaults)
  expect(fromQuery('sort=constructor:up&min=__proto__:1&areas=x&w=1-2')).toEqual({ ...defaults, areas: [] })
  // 无学区的学校（30）也能在地图上定位；不属于该学段的（1482）不能
  expect([30, 1482].map((id) => fromQuery(`level=secondary&zoneof=${id}`).zoneOf)).toEqual([30, null])
  expect(WEIGHT_KEYS).toHaveLength(17)
  // 旧链接只有 12 或 13 项权重
  for (const old of ['0-0-0-0-15-35-10-0-40-0-0-0', '0-0-0-0-15-35-10-0-40-0-0-0-0'])
    expect(fromQuery('level=secondary&w=' + old).weights).toEqual({ ...PRESETS.specialist[0].weights, eroBoth: 0, ue: 15, l3: 35, l2: 10, degree: 40 })
  expect(fromQuery('tags=activities,-bullying,x').tags).toEqual(['activities', '-bullying'])
})
test('单项得分：固定标尺，档位越高分越高', () => {
  expect(([1, 2, 3, 4, 5, 6] as const).map((b) => pointsOf('reading', b))).toEqual([17, 42, 57, 72, 85, 95])
  expect([1, 2.5, 4].map((v) => pointsOf('eroBoth', v))).toEqual([0, 50, 100])
  expect([-30, 0, 10, 40].map((v) => pointsOf('vsExpected', v))).toEqual([0, 50, 70, 100])
  expect(pointsOf('ueY13', 77.4)).toBe(77.4)
  for (const level of LEVELS) for (const p of PRESETS[level]) expect([99, 100]).toContain(Object.values(p.weights).reduce((a, b) => a + b, 0))
})
test('NZQA 数据：与官方文件一致；人数太少不给值', () => {
  const p = by(28).nzqa!
  expect(p.ueY13!.at(-1)).toMatchObject({ year: 2024, value: 77.4, cohort: 557 })
  expect(p.scholarship!.at(-1)).toMatchObject({ year: 2024, count: 324, top: 32 })
  expect(p.litnum!.at(-1)!.parts).toEqual({ Reading: 81.8, Writing: 81.1, Numeracy: 87.1 })
  expect(metricByKey.ueY13.get(by(1584))).toBeNull()
  expect(metricByKey.litnum.get(by(4204))).toBeNull()
})
test('网友反馈：计数一致；标签至少两人；评论不足不给口碑分，综合分按平均口碑计', () => {
  for (const s of schools) {
    const f = s.feedback
    if (!f) { expect(tagsOf(s)).toEqual([]); expect(voice(s)).toBeNull(); continue }
    expect(f.pos + f.mixed + f.neg, s.name).toBe(f.n)
    expect(f.sources.reduce((a, x) => a + x.n, 0), s.name).toBe(f.n)
    const years = Object.entries(f.years)
    expect(years.every(([y]) => +y >= 2024), s.name).toBe(true)
    expect([0, 1, 2].map((i) => years.reduce((a, [, v]) => a + v.all[i], 0)), s.name).toEqual([f.pos, f.mixed, f.neg])
    for (const [k, v] of Object.entries(f.themes)) expect([0, 1].map((i) => years.reduce((a, [, y]) => a + (y.themes[k as ThemeKey]?.[i] ?? 0), 0)), s.name).toEqual(v)
    expect(tagsOf(s).every((x) => x.count >= (isSerious(x.key) ? 1 : 2) && x.count <= f.n), s.name).toBe(true)
    expect(mixedOf(s).every((x) => x.pos > 0 && x.neg > 0 && !tagsOf(s).some((y) => y.key.replace('-', '') === x.key)), s.name).toBe(true)
    // 严重反映一条不漏
    for (const k of SERIOUS) expect(tagsOf(s).find((x) => x.key === `-${k}`)?.count ?? 0, s.name).toBe(f.themes[k]?.[1] ?? 0)
    expect(voice(s) === null, s.name).toBe(f.n < 5)
  }
  expect([2026, 2025, 2024].map(recency)).toEqual([1, 0.85, 0.7])
  const w = PRESETS.primary[0].weights
  const quiet = schools.find((s) => voice(s) === null && scoreOf(s, w).value !== null)!
  const without = scoreOf(quiet, { ...w, voice: 0 }).value!
  const got = scoreOf(quiet, w).value!
  expect((got - without) * (VOICE_MEAN - without)).toBeGreaterThanOrEqual(0)
  // 只看口碑时，没有足够评论的学校不给分
  expect(scoreOf(quiet, { ...PRESETS.specialist[0].weights, eroBoth: 0, voice: 100 }).value).toBeNull()
  // 官方数据缺项时，口碑占比仍是设定的比例
  const share = w.voice / Object.values(w).reduce((a, b) => a + b, 0)
  expect(got).toBeCloseTo(without * (1 - share) + VOICE_MEAN * share, 6)
  const kept = filterSchools(schools, at('secondary', { tags: ['-bullying'] }))
  expect(kept.some((s) => tagsOf(s).some((x) => x.key === '-bullying'))).toBe(false)
})
test('ERO 新旧版：旧版句式全部认得出；两版互斥；合并 = 两版之和；名单变化需人工核对', () => {
  for (const s of schools) {
    if (s.ero?.summary) expect(SHARED_KEYS.map((k) => sharedLevel(s, k)), s.name).not.toContain(null)
    expect(eroMean(s) !== null && eroOld(s) !== null, s.name).toBe(false)
    expect(eroBoth(s) !== null, s.name).toBe(eroMean(s) !== null || eroOld(s) !== null)
  }
  // 原文分别为：working towards / good quality / sufficient / establishing / reasonably
  expect(SHARED_KEYS.map((k) => sharedLevel(by(1228), k))).toEqual([2, 3, 3, 2, 3])
  const kinds = (['new', 'old'] as const).map((report) => filterSchools(schools, at('primary', { report })))
  expect(kinds[0].every((s) => reportKind(s) === 'new') && kinds[1].every((s) => reportKind(s) === 'old')).toBe(true)
  expect(fromQuery('ero=1').report).toBe('new')
  expect(fromQuery(toQuery(at('primary', { report: 'old', sort: 'eroBoth' })))).toEqual(at('primary', { report: 'old', sort: 'eroBoth' }))
  expect(schools.filter((s) => eroBoth(s) !== null).sort((a, b) => eroBoth(b)! - eroBoth(a)! || a.id - b.id).map((s) => `${eroBoth(s)!.toFixed(1)} ${reportKind(s)} ${s.name} ${SHARED_KEYS.map((k) => sharedLevel(s, k)).join(' ')}`)).toMatchSnapshot()
})
test('学区：目录标为有学区的学校都有边界或列入 missing；学校都在自己的学区内', () => {
  expect(schools.filter((s) => s.zoned && !zoneById.has(s.id)).map((s) => s.id).sort()).toEqual([...zones.missing].sort())
  expect(zones.features.every((z) => by(z.properties.id)?.zoned)).toBe(true)
  for (const z of zones.features) expect(inZone([by(z.properties.id).lng, by(z.properties.id).lat], z), z.properties.name).toBe(true)
  expect(inZone([174.6, -41], zoneById.get(36)!)).toBe(false)
})
test('默认排名快照（数据更新后请人工核对再用 vitest -u 更新）', () => {
  for (const level of ['primary', 'intermediate', 'secondary'] as const) {
    const rows = rankSchools(filterSchools(schools, at(level)), at(level))
    expect(rows.map((r) => `${r.rank ?? '–'} ${r.school.name} ${r.score.value?.toFixed(1) ?? '–'} 覆盖${Math.round(r.score.coverage * 100)}% 读写数${basicsMean(r.school)?.toFixed(2) ?? '–'} ERO${eroMean(r.school)?.toFixed(2) ?? '–'}`)).toMatchSnapshot(level)
  }
})
