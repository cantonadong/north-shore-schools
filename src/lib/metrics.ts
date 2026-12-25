// 所有指标、标签与评分口径。UI 只从这里取，不自行计算。
import { schools } from './data'
import { type L, type Lang, l } from './i18n'
import type { Area, AttainmentKey, Band, BandKey, ClubKind, CostCore, CostItem, CostPer, District, EroKey, EroLevel, FacilityKey, Feedback, Level, NzqaKey, School, Stage, SummaryKey, ThemeKey, UniformKind } from './types'

export const LEVEL_LABEL: Record<Level, L> = { primary: l('小学', 'Primary'), intermediate: l('初中', 'Intermediate'), secondary: l('高中', 'Secondary'), specialist: l('特教', 'Specialist') }
export const levelOf = (s: School): Level => (s.stage === 'composite' ? 'secondary' : s.stage)
export const LEVEL_YEARS: Partial<Record<Level, string>> = { primary: '1–6', intermediate: '7–8', secondary: '9–13' }
/** 一所学校可以出现在多栏：一贯制学校也招小学生；初中栏包含所有开设 7–8 年级的学校，不只是独立初中 */
export const inLevel = (s: School, level: Level) =>
  levelOf(s) === level || (level === 'primary' && s.stage === 'composite') || (level === 'intermediate' && s.stage !== 'specialist' && !!s.years && s.years[0] <= 7 && s.years[1] >= 8)
export const STAGE_LABEL: Record<Stage, L> = { primary: l('小学', 'Primary'), intermediate: l('初中', 'Intermediate'), secondary: l('高中', 'Secondary'), composite: l('一贯制', 'Composite'), specialist: l('特教', 'Specialist') }
export const AREA_LABEL: Record<Area, L> = { core: l('北岸核心', 'North Shore'), hibiscus: l('Hibiscus Coast', 'Hibiscus Coast'), northwest: l('Hobsonville 一带', 'Hobsonville area'), rodney: l('Rodney 邻近', 'Nearby Rodney') }
export const DISTRICT_LABEL: Record<District, L> = {
  albany: l('Albany（含 Oteha、Pinehill）', 'Albany, Oteha, Pinehill'), greenhithe: l('Greenhithe、Paremoremo', 'Greenhithe, Paremoremo'), torbay: l('Torbay、Long Bay', 'Torbay, Long Bay'), brownsbay: l('Browns Bay', 'Browns Bay'),
  mairangi: l('Mairangi Bay、Murrays Bay', 'Mairangi Bay, Murrays Bay'), forresthill: l('Forrest Hill、Sunnynook', 'Forrest Hill, Sunnynook'), milford: l('Milford', 'Milford'), takapuna: l('Takapuna', 'Takapuna'),
  devonport: l('Devonport、Belmont', 'Devonport, Belmont'), northcote: l('Northcote、Hillcrest', 'Northcote, Hillcrest'), glenfield: l('Glenfield', 'Glenfield'), birkenhead: l('Birkenhead', 'Birkenhead'), birkdale: l('Birkdale、Beach Haven', 'Birkdale, Beach Haven'),
  orewa: l('Orewa', 'Orewa'), silverdale: l('Silverdale、Red Beach', 'Silverdale, Red Beach'), whangaparaoa: l('Whangaparaoa', 'Whangaparaoa'), hobsonville: l('Hobsonville', 'Hobsonville'), whenuapai: l('Whenuapai、West Harbour', 'Whenuapai, West Harbour'),
  coatesville: l('Coatesville、Dairy Flat', 'Coatesville, Dairy Flat'), riverhead: l('Riverhead', 'Riverhead'), wainui: l('Wainui', 'Wainui'),
}
export const DISTRICT_KEYS = Object.keys(DISTRICT_LABEL) as District[]
/** 每个大区包含的小区 */
export const DISTRICTS_OF = Object.fromEntries((Object.keys(AREA_LABEL) as Area[]).map((a) => [a, DISTRICT_KEYS.filter((d) => schools.some((s) => s.area === a && s.district === d))])) as Record<Area, District[]>
/** 整个大区都选中时合并成大区名，用于网址和筛选摘要 */
export const compactAreas = (list: District[]): (Area | District)[] =>
  (Object.keys(DISTRICTS_OF) as Area[]).flatMap((a): (Area | District)[] => (DISTRICTS_OF[a].every((d) => list.includes(d)) ? [a] : DISTRICTS_OF[a].filter((d) => list.includes(d))))
export const AUTHORITY_LABEL = { state: l('公立', 'State'), integrated: l('特色公立（多为教会学校）', 'State integrated') } as const
export const GENDER_LABEL = { coed: l('混校', 'Co-ed'), girls: l('女校', 'Girls'), boys: l('男校', 'Boys') } as const
export const ERO_LEVEL_LABEL: Record<EroLevel, L> = { 4: l('卓越', 'Excelling'), 3: l('良好', 'Doing well'), 2: l('努力中', 'Working towards'), 1: l('需改进', 'Improvement required') }
export const ERO_LABEL: Record<EroKey, L> = {
  achievement: l('学业成就', 'Achievement'), progress: l('学生进步', 'Progress'), literacy: l('读写基础', 'Literacy'), numeracy: l('数学基础', 'Numeracy'), attendance: l('出勤', 'Attendance'),
  engagement: l('参与和归属', 'Engagement and belonging'), equity: l('公平', 'Equity'), leadership: l('领导力', 'Leadership'), teaching: l('教学', 'Teaching'), curriculum: l('课程', 'Curriculum'),
  assessment: l('评估', 'Assessment'), additionalNeeds: l('特需支持', 'Additional needs'), improvement: l('持续改进', 'School improvement'), governance: l('校董治理', 'Governance'),
}
export const ERO_KEYS = Object.keys(ERO_LABEL) as EroKey[]
export const SUMMARY_LABEL: Record<SummaryKey, L> = {
  learners: l('学生表现如何？', 'How well are learners succeeding?'), teaching: l('教学质量如何？', 'What is the quality of teaching and learning?'),
  curriculum: l('课程能否照顾所有学生？', 'How well does the curriculum respond to all learners?'), improvement: l('规划能否支撑持续改进？', 'How well do planning and conditions support improvement?'),
  inclusion: l('是否包容并关注身心健康？', 'How well does the school include all learners?'), community: l('家校合作如何？', 'How well does the school partner with families?'),
}
export const ATTAINMENT_LABEL: Record<AttainmentKey, L> = { l1: l('NCEA 1 级', 'NCEA Level 1'), l2: l('NCEA 2 级', 'NCEA Level 2'), l3: l('NCEA 3 级', 'NCEA Level 3'), ue: l('大学入学 UE', 'University Entrance'), retention17: l('留校至 17 岁', 'Retained to 17'), tertiary: l('升读大专院校', 'Into tertiary study'), degree: l('升读学位课程', 'Into degree study') }

// ---- ERO 达标档位（小学、初中的主要学业依据） ----
export const BAND_KEYS: BandKey[] = ['reading', 'writing', 'maths', 'attendance']
export const BAND_LABEL: Record<Band, L> = { 1: l('不到三分之一', 'Less than a third'), 2: l('不到一半', 'Less than half'), 3: l('略过半数', 'Small majority'), 4: l('大部分', 'Large majority'), 5: l('绝大多数', 'Most'), 6: l('几乎全部', 'Almost all') }
export const BAND_RANGE: Record<Band, string> = { 1: '0–33%', 2: '34–49%', 3: '50–64%', 4: '65–79%', 5: '80–90%', 6: '>90%' }
export const bandOf = (s: School, k: BandKey) => s.bands?.[k]?.band ?? null
/** 阅读、写作、数学三项档位的平均；三项齐全才给 */
export const basicsMean = (s: School) => {
  const v = (['reading', 'writing', 'maths'] as const).map((k) => bandOf(s, k))
  return v.every((x) => x !== null) ? v.reduce<number>((a, b) => a + b!, 0) / 3 : null
}

/** 毕业生人数低于此值时，一两个学生就能让百分比大幅波动：只展示，不参与排名和回归 */
export const MIN_COHORT = 20

export const latest = (s: School, k: AttainmentKey) => s.attainment?.[k]?.at(-1) ?? null
export const cohortOf = (s: School) => latest(s, 'l3')?.cohort ?? null
export const smallCohort = (s: School) => {
  const c = cohortOf(s)
  return c !== null && c < MIN_COHORT
}

/** NZQA 数据最新一年；分母不足 MIN_COHORT 时比例不稳定，不参与排名 */
export const latestNzqa = (s: School, k: NzqaKey) => s.nzqa?.[k]?.at(-1) ?? null
const nzqaValue = (s: School, k: NzqaKey) => {
  const p = latestNzqa(s, k)
  return p && p.cohort >= MIN_COHORT ? p.value : null
}

/** 14 项 ERO 评级的平均档位（1–4） */
export const eroMean = (s: School) => {
  const r = s.ero?.ratings
  if (!r) return null
  const v = Object.values(r)
  return v.reduce((a, b) => a + b.level, 0) / v.length
}

// ---- ERO 新旧两版报告 ----
/** new = 2026 年第 2 学期起的新版（14 项四级评级）；old = 之前写有质量结论的报告；null = 只有合规声明等，没有结论 */
export const reportKind = (s: School): 'new' | 'old' | null => (s.ero?.ratings ? 'new' : s.ero?.summary || s.bands ? 'old' : null)
export const REPORT_LABEL = { new: l('新版', 'New'), old: l('旧版', 'Older') } as const
/** 新旧两版都评的五个领域 */
export type SharedKey = 'success' | 'teaching' | 'curriculum' | 'improvement' | 'engagement'
export const SHARED_LABEL: Record<SharedKey, L> = { success: l('学业与进步', 'Success'), teaching: ERO_LABEL.teaching, curriculum: ERO_LABEL.curriculum, improvement: ERO_LABEL.improvement, engagement: l('参与归属', 'Engagement') }
export const SHARED_KEYS = Object.keys(SHARED_LABEL) as SharedKey[]
/**
 * 旧版报告每个问题只用几种固定句式。ERO 说明新旧版沿用同一套四级标尺，级别措辞见其 School Improvement Framework。
 * 依据和全国抽样结果见 UPDATE.md。“教学”有五种说法：最低两句是 1、2 级，excellent 是 4 级，中间的 good 和 high 都算 3 级。
 */
const OLD_WORDING: Record<SharedKey, [SummaryKey, Record<EroLevel, RegExp>]> = {
  success: ['learners', { 4: /^Learners experience high levels of success/, 3: /^Success and progress for all learners is increasing/, 2: /^The school is working towards high levels of success/, 1: /^Improvements are required/ }],
  teaching: ['teaching', { 4: /^Learners benefit from excellent quality teaching/, 3: /^Learners benefit from (?:good|high) quality teaching/, 2: /^The school is improving teaching/, 1: /^The school needs to improve teaching/ }],
  curriculum: ['curriculum', { 4: /^Learners have rich opportunities/, 3: /^Learners have sufficient opportunities/, 2: /^Learners have some opportunities/, 1: /^Learners have limited opportunities/ }],
  improvement: ['improvement', { 4: /driving excellent school performance/, 3: /are well established/, 2: /^The school is establishing planning/, 1: /^The school has not yet established/ }],
  engagement: ['inclusion', { 4: /^The school successfully promotes/, 3: /^The school reasonably promotes/, 2: /^The school is taking steps to improve/, 1: /^The school needs to improve/ }],
}
/** 两版可比的五项级别（1–4）；旧版由固定句式换算，“学业与进步”在新版里是两项的平均。认不出的句式为 null */
export function sharedLevel(s: School, k: SharedKey): number | null {
  const r = s.ero?.ratings
  if (r) return k === 'success' ? (r.achievement.level + r.progress.level) / 2 : r[k].level
  const [q, wording] = OLD_WORDING[k]
  const text = s.ero?.summary?.[q]
  return (text && ([4, 3, 2, 1] as const).find((n) => wording[n].test(text))) || null
}
export const sharedKeyOf = (q: SummaryKey) => SHARED_KEYS.find((k) => OLD_WORDING[k][0] === q)
/** 五项齐全才给平均 */
export const eroBoth = (s: School) => {
  const v = SHARED_KEYS.map((k) => sharedLevel(s, k))
  return v.every((x) => x !== null) ? v.reduce<number>((a, b) => a + b!, 0) / v.length : null
}
export const eroOld = (s: School) => (reportKind(s) === 'old' ? eroBoth(s) : null)

/** NCEA 3 级首末年变化（百分点） */
export const l3Trend = (s: School) => {
  const p = s.attainment?.l3
  return p && p.length > 1 && !smallCohort(s) ? p[p.length - 1].value - p[0].value : null
}

/** 全国 2025 年离校生达成率（%）。来源：RNZ 引用教育部数据，2026-07-30，见 UPDATE.md 第 5 步 */
export const NATIONAL = { year: 2025, l2: 78, l3: 59 }
/** 学校数据不变，每所只判断一次 */
const judged = new WeakMap<School, L[]>()
const CORE_ERO: EroKey[] = ['achievement', 'progress', 'literacy', 'numeracy', 'teaching', 'leadership']
/** 不推荐的理由；空数组 = 没有理由。只看官方数据，缺数据绝不算理由，也不采用网友反馈 */
export function concerns(s: School): L[] {
  const known = judged.get(s)
  if (known) return known
  const out: L[] = []
  judged.set(s, out)
  const mean = basicsMean(s)
  if (mean !== null && mean < 4) out.push(l(`读写数三科平均档位 ${mean.toFixed(1)}/6，低于本站设定的 4/6（第 4 档是“大部分学生达标”）`, `Average band for reading, writing and maths is ${mean.toFixed(1)}/6, below our threshold of 4/6 (band 4 means a “large majority” at the expected level)`))
  if (!smallCohort(s))
    for (const k of ['l2', 'l3'] as const) {
      const v = latest(s, k)?.value
      if (v !== undefined && v < NATIONAL[k]) out.push(l(`${ATTAINMENT_LABEL[k].zh}达成率 ${v}%，低于全国的 ${NATIONAL[k]}%`, `${ATTAINMENT_LABEL[k].en} rate of ${v}% is below the national ${NATIONAL[k]}%`))
    }
  for (const k of CORE_ERO) if (s.ero?.ratings?.[k].level === 1) out.push(l(`ERO 将“${ERO_LABEL[k].zh}”评为“需改进”`, `ERO rated ${ERO_LABEL[k].en.toLowerCase()} “Improvement required”`))
  return out
}

/** 巡回辅导老师（RTLB）服务的牵头学校：编制里可能有服务整片区域的老师，算师生比会虚低。名单见教育部 Find an RTLB service */
export const RTLB_LEAD = new Set([1194, 1223])
/** 每位全职教师对应多少学生：最新教师数据那一年的 FTTE，配同一年 7 月的人数 */
export const perTeacher = (s: School) => {
  const x = s.teachers.at(-1)
  const roll = s.rolls.find((r) => r.year === x?.year)?.value
  return x?.ftte && roll && !RTLB_LEAD.has(s.id) ? roll / x.ftte : null
}
/** 最近一次 7 月人数相对五年前的变化（%）。基数不足 50 人时百分比没有意义 */
export const rollGrowth = (s: School) => {
  const now = s.rolls.at(-1)
  const then = now && s.rolls.find((p) => p.year === now.year - 5)
  return now && then && then.value >= 50 ? (100 * (now.value - then.value)) / then.value : null
}
/** 平均每个年级多少人 */
export const yearSize = (s: School) => (s.years && s.rolls.length && s.stage !== 'specialist' ? s.rolls.at(-1)!.value / (s.years[1] - s.years[0] + 1) : null)

// ---- 学校官网信息：费用、设施、活动 ----
export const COST_LABEL: Record<CostItem, L> = {
  total: l('全年总额（含捐款和校产费）', 'Yearly total (donations and dues)'),
  donation: l('捐款（自愿）', 'Donation (voluntary)'), dues: l('必交的校产费', 'Attendance dues'), stationery: l('书本文具', 'Stationery'), uniform: l('校服', 'Uniform'), activity: l('活动和材料费', 'Activities and materials'), camp: l('营地', 'Camps'),
  device: l('自带电脑', 'Device'), sport: l('体育队', 'Sports teams'), music: l('乐器课', 'Music lessons'), beforeCare: l('课前托管', 'Before-school care'), afterCare: l('课后托管', 'After-school care'), holiday: l('假期托管', 'Holiday programme'),
  lunch: l('午餐', 'Lunch'), bus: l('校车', 'Bus'), ncea: l('NCEA 考试', 'NCEA'), other: l('其他', 'Other'),
}
export const COST_KEYS = Object.keys(COST_LABEL) as CostItem[]
export const PER_LABEL: Record<CostPer, L> = { year: l('每年', 'a year'), term: l('每学期', 'a term'), week: l('每周', 'a week'), day: l('每天', 'a day'), session: l('每次', 'a session'), item: l('每件', 'each'), once: l('一次性', 'one-off') }
export const FACILITY_LABEL: Record<FacilityKey, L> = {
  pool: l('泳池', 'Pool'), gym: l('体育馆', 'Gym'), hall: l('礼堂', 'Hall'), library: l('图书馆', 'Library'), field: l('草场', 'Field'), turf: l('人工草场', 'Turf'), courts: l('球场', 'Courts'), playground: l('游乐场', 'Playground'), music: l('音乐室', 'Music rooms'),
  theatre: l('剧场', 'Theatre'), art: l('美术室', 'Art rooms'), science: l('实验室', 'Science labs'), tech: l('技术教室', 'Technology rooms'), kitchen: l('烹饪教室', 'Kitchen'), garden: l('菜园或自然区', 'Garden'), fitness: l('健身房', 'Fitness room'), building: l('新建或翻新', 'New or refurbished'), other: l('其他', 'Other'),
}
export const CLUB_LABEL: Record<ClubKind, L> = { sport: l('体育', 'Sport'), music: l('音乐', 'Music'), arts: l('艺术', 'Arts'), culture: l('文化', 'Culture'), academic: l('学术', 'Academic'), tech: l('科技', 'Technology'), outdoor: l('户外', 'Outdoor'), service: l('服务', 'Service') }
export const LUNCH_LABEL = { free: l('学校免费供餐', 'Free school lunches'), order: l('可付费订餐', 'Lunch orders'), canteen: l('有小卖部或食堂', 'Canteen or tuck shop'), bring: l('自带午餐', 'Bring your own') } as const
export const CARE_LABEL = { before: l('课前托管', 'Before school'), after: l('课后托管', 'After school'), holiday: l('假期托管', 'Holidays') } as const
export const UNIFORM_LABEL = { yes: l('有统一校服', 'Uniform required'), no: l('没有校服', 'No uniform'), hat: l('只统一帽子', 'Hat only') } as const
/** 折算成每年；只折算按年和按学期（每年四个学期）的 */
const perYear = (c: CostCore) => (c.amount === null || (c.per !== 'year' && c.per !== 'term') ? null : c.amount * (c.per === 'term' ? 4 : 1))
const yearly = (s: School, item: CostItem, pick: (list: CostCore[]) => CostCore[] = (x) => x) => {
  const v = pick(s.profile?.costs.filter((c) => c.item === item) ?? []).map(perYear).filter((x): x is number => x !== null)
  return v.length ? Math.max(...v) : null
}

/** 一个孩子一年要给学校多少：普通公立是捐款；特色公立除了捐款还有必交的校产费等，只认学校写明的全年总额，免得只看一项显得便宜 */
export const schoolPays = (s: School) =>
  // 参加政府捐款替代计划的学校不能向家长要捐款（学校营地除外），是真正的 0
  s.donations.startsWith('Donations should not') ? 0 : yearly(s, s.authority === 'integrated' ? 'total' : 'donation', (x) => x.filter((c) => c.basis !== 'family'))
export const UNIFORM_KIND_LABEL: Record<UniformKind, L> = {
  shortTop: l('短袖上衣', 'Short-sleeve top'), longTop: l('长袖上衣', 'Long-sleeve top'), shorts: l('短裤', 'Shorts'), skort: l('裙裤', 'Skort or culottes'), skirt: l('裙子', 'Skirt'), dress: l('连衣裙', 'Dress'), trousers: l('长裤', 'Trousers'),
  warm: l('保暖上衣', 'Warm top'), jacket: l('外套', 'Jacket'), blazer: l('西装外套', 'Blazer'), hat: l('帽子', 'Hat'), socks: l('袜子', 'Socks or tights'), sport: l('运动服', 'Sports kit'), other: l('其他', 'Other'),
}
export const UNIFORM_KINDS = Object.keys(UNIFORM_KIND_LABEL) as UniformKind[]
/** 基本三件：短袖上衣、下装（短裤、裙裤或裙子）、保暖上衣各一件，取网店最低标价；缺一件就不算 */
export const uniformSet = (s: School) => {
  const cheapest = (...kinds: UniformKind[]) => s.uniformShop?.items.filter((i) => kinds.includes(i.kind)).sort((a, b) => a.price - b.price)[0]
  const set = [cheapest('shortTop'), cheapest('shorts', 'skort', 'skirt'), cheapest('warm')]
  return set.every((x) => x !== undefined) ? set : null
}
/** 学区规则。来源：教育部 School zones and enrolment schemes（2026-08-19 更新） */
export const ZONE_RULE = l('有学区：住在学区内保证有位；住在学区外要申请，有空位才收，人多时抽签。没有学区：不按住址限制。特色公立学校（多为教会学校）的录取规则由学校定。', 'With a zone: a place is guaranteed if you live in it. Outside it you apply for any spare places, by ballot if needed. Without a zone: no limit by address. State integrated schools set their own rules.')
export const ZONE_URL = 'https://www.education.govt.nz/parents-and-caregivers/schools-year-0-13/starting-school/school-zones-and-enrolment-schemes'
/** 可以按“官网写明有”筛选的项目 */
export type HasKey = 'pool' | 'gym' | 'lunch' | 'afterCare'
export const HAS_LABEL: Record<HasKey, L> = { pool: l('泳池', 'Pool'), gym: l('体育馆', 'Gym'), lunch: l('可以订或买午餐', 'Lunch to order or buy'), afterCare: l('课后托管', 'After-school care') }
export const HAS_KEYS = Object.keys(HAS_LABEL) as HasKey[]
export const hasIt = (s: School, k: HasKey) =>
  !!s.profile && (k === 'lunch' ? s.profile.lunch.some((x) => x.kind !== 'bring') : k === 'afterCare' ? s.profile.care.some((x) => x.kind === 'after') : s.profile.facilities.some((x) => x.key === k))

// ---- 网友反馈（匿名、未经核实）：只做标签和可选的小权重，不进入 concerns() ----
export const THEME_LABEL: Record<ThemeKey, { name: L; pos: L; neg: L }> = {
  teaching: { name: l('教师', 'Teachers'), pos: l('老师好评', 'Teachers praised'), neg: l('老师差评', 'Teachers criticised') },
  academics: { name: l('学业', 'Academics'), pos: l('学业好评', 'Academics praised'), neg: l('学业差评', 'Academics criticised') },
  support: { name: l('学习支持', 'Learning support'), pos: l('支持到位', 'Good support'), neg: l('支持不足', 'Lacks support') },
  activities: { name: l('课外活动', 'Activities'), pos: l('活动丰富', 'Many activities'), neg: l('活动差评', 'Activities criticised') },
  pastoral: { name: l('关怀与归属', 'Care and belonging'), pos: l('氛围友善', 'Friendly'), neg: l('缺少关怀', 'Lacks care') },
  bullying: { name: l('霸凌', 'Bullying'), pos: l('霸凌少', 'Little bullying'), neg: l('霸凌', 'Bullying') },
  behaviour: { name: l('纪律', 'Behaviour'), pos: l('纪律好', 'Good behaviour'), neg: l('纪律差', 'Behaviour concerns') },
  communication: { name: l('家校沟通', 'Communication'), pos: l('沟通好', 'Good communication'), neg: l('沟通差', 'Poor communication') },
  leadership: { name: l('管理层', 'Leadership'), pos: l('管理好评', 'Leadership praised'), neg: l('管理差评', 'Leadership criticised') },
  facilities: { name: l('设施', 'Facilities'), pos: l('设施好', 'Good facilities'), neg: l('设施差', 'Facilities criticised') },
  fees: { name: l('费用', 'Costs'), pos: l('费用合理', 'Fair costs'), neg: l('费用高', 'High costs') },
  pressure: { name: l('学习压力', 'Pressure'), pos: l('压力适中', 'Manageable workload'), neg: l('压力大', 'High pressure') },
  diversity: { name: l('多元与包容', 'Inclusion'), pos: l('多元包容', 'Inclusive'), neg: l('歧视', 'Discrimination') },
  settling: { name: l('新生适应与英语支持', 'Settling in and English support'), pos: l('插班适应好', 'Newcomers settle well'), neg: l('插班适应难', 'Hard for newcomers') },
  classroom: { name: l('班级与教室', 'Class set-up'), pos: l('班级好评', 'Class set-up praised'), neg: l('班级差评', 'Class set-up criticised') },
  community: { name: l('家长社区', 'Parent community'), pos: l('家长社区好', 'Strong community'), neg: l('家长社区差', 'Community criticised') },
  safety: { name: l('校园安全', 'Safety'), pos: l('校园安全', 'Feels safe'), neg: l('安全问题', 'Safety concerns') },
}
export const THEME_KEYS = Object.keys(THEME_LABEL) as ThemeKey[]
const newest = Math.max(0, ...schools.flatMap((s) => Object.keys(s.feedback?.years ?? {}).map(Number)))
/** 评论的新近权重：最新一年 1，每早一年减 0.15，最低 0.25（用户指定：2026 年 1、2025 年 0.85、2024 年 0.7） */
export const recency = (year: number) => Math.max(0.25, Math.round(100 - 15 * (newest - year)) / 100)
/** 页面说明用，如 "2026 × 1, 2025 × 0.85" */
export const RECENCY_TEXT = [0, 1, 2].map((i) => `${newest - i} × ${recency(newest - i)}`).join(', ')
const weighted = (s: School, pick: (y: Feedback['years'][string]) => number) =>
  Object.entries(s.feedback?.years ?? {}).reduce((a, [y, v]) => a + recency(+y) * pick(v), 0)
/** 严重反映：无法核实也要让家长看到，有一条就标，并醒目显示 */
export const SERIOUS: ThemeKey[] = ['bullying', 'diversity', 'safety']
export const isSerious = (k: TagKey) => k[0] === '-' && SERIOUS.includes(k.slice(1) as ThemeKey)
/** 至少两条评论、且占该校评论一成以上说到同一点，才显示成标签 */
export const MIN_MENTIONS = 2
const MIN_SHARE = 0.1
/** 至少这么多条评论才给口碑分 */
export const MIN_REVIEWS = 5
/** 'activities' = 正面标签，'-bullying' = 负面标签 */
export type TagKey = ThemeKey | `-${ThemeKey}`
export const TAG_KEYS: TagKey[] = [...THEME_KEYS, ...THEME_KEYS.map((k) => `-${k}` as const)]
export const tagLabel = (k: TagKey): L => (k[0] === '-' ? THEME_LABEL[k.slice(1) as ThemeKey].neg : THEME_LABEL[k as ThemeKey].pos)
const tagged = new WeakMap<School, { key: TagKey; count: number }[]>()
/** 一个主题正负两边都有人说时，只在按年份加权后更多的一边打标签；严重反映只要有就标，不被好评抵消，并排在最前 */
export function tagsOf(s: School) {
  const known = tagged.get(s)
  if (known) return known
  const out = THEME_KEYS.flatMap((k): { key: TagKey; count: number }[] => {
    const [pos, neg] = s.feedback?.themes[k] ?? [0, 0]
    const least = Math.max(MIN_MENTIONS, MIN_SHARE * (s.feedback?.n ?? 0))
    const lean = weighted(s, (y) => (y.themes[k]?.[0] ?? 0) - (y.themes[k]?.[1] ?? 0))
    if (SERIOUS.includes(k)) return [...(neg ? [{ key: `-${k}` as const, count: neg }] : []), ...(pos >= least && lean > 0 ? [{ key: k, count: pos }] : [])]
    if (pos >= least && lean > 0) return [{ key: k, count: pos }]
    return neg >= least && lean < 0 ? [{ key: `-${k}`, count: neg }] : []
  }).sort((a, b) => +isSerious(b.key) - +isSerious(a.key) || b.count - a.count)
  tagged.set(s, out)
  return out
}
/** 中立一行：够多人提到、但好坏两边都有且没有哪边能成标签的主题（严重反映除外，它们总是单独标出） */
export function mixedOf(s: School) {
  const taken = new Set(tagsOf(s).map((x) => x.key.replace('-', '')))
  const least = Math.max(MIN_MENTIONS, MIN_SHARE * (s.feedback?.n ?? 0))
  return THEME_KEYS.flatMap((k) => {
    const [pos, neg] = s.feedback?.themes[k] ?? [0, 0]
    return pos && neg && pos + neg >= least && !taken.has(k) && !SERIOUS.includes(k) ? [{ key: k, pos, neg }] : []
  }).sort((a, b) => b.pos + b.neg - a.pos - a.neg)
}
const mass = (s: School) => weighted(s, (y) => y.all[0] + y.all[1] + y.all[2])
const good = (s: School) => weighted(s, (y) => y.all[0] + y.all[1] / 2)
const heard = schools.reduce((a, s) => ({ n: a.n + mass(s), good: a.good + good(s) }), { n: 0, good: 0 })
/** 全部学校评论的平均好评度（0–100），按年份加权；中评算一半 */
export const VOICE_MEAN = heard.n ? (100 * heard.good) / heard.n : 50
/** 相当于先给每所学校加上这么多条"平均评论"，评论越少越靠近平均 */
const VOICE_PRIOR = 10
export const voice = (s: School) =>
  s.feedback && s.feedback.n >= MIN_REVIEWS ? (100 * good(s) + VOICE_PRIOR * VOICE_MEAN) / (mass(s) + VOICE_PRIOR) : null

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

export type MetricKey = 'donation' | 'uniformSet' | 'perTeacher' | 'teachers' | AttainmentKey | NzqaKey | BandKey | 'landPer' | 'basics' | 'eroMean' | 'eroOld' | 'eroBoth' | 'l3Trend' | 'vsExpected' | 'eqi' | 'roll' | 'intlPct' | 'rollGrowth' | 'yearSize' | 'voice'
export interface Metric {
  key: MetricKey
  label: L
  short: L
  group: 'basics' | 'attainment' | 'nzqa' | 'ero' | 'derived' | 'context' | 'voice'
  /** 适用学段；空 = 全部 */
  levels: Level[]
  /** 1 = 越高越好，0 = 中性背景信息，不代表好坏 */
  better: 1 | 0
  /** 画条形时的固定量程；null = 按数据取 */
  scale: [number, number] | null
  get: (s: School) => number | null
  format: (v: number, lang: Lang) => string
  hint: L
}
const pct = (v: number) => `${v.toFixed(1)}%`
const dollars = (v: number) => `$${v.toLocaleString('en-NZ', { minimumFractionDigits: Number.isInteger(v) ? 0 : 2 })}`
const pp = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(1)}`
const JUNIOR: Level[] = ['primary', 'intermediate']
const EC = l('来源：教育部 Education Counts。', 'Source: Education Counts.')
const att = (key: AttainmentKey, short: L, zh: string, en: string, source = EC): Metric => ({
  key, label: ATTAINMENT_LABEL[key], short, group: 'attainment', levels: ['secondary'], better: 1, scale: [0, 100], get: (s) => latest(s, key)?.value ?? null, format: pct, hint: l(zh + source.zh, `${en} ${source.en}`),
})
const band = (key: BandKey, label: L, zh: string, en: string): Metric => ({
  key, label, short: label, group: 'basics', levels: JUNIOR, better: 1, scale: [0, 6], get: (s) => bandOf(s, key), format: (v, lang) => BAND_LABEL[v as Band][lang], hint: l(zh, en),
})
const nz = (key: NzqaKey, label: L, short: L, zh: string, en: string, format = pct): Metric => ({
  key, label, short, group: 'nzqa', levels: ['secondary'], better: 1, scale: [0, 100], get: (s) => nzqaValue(s, key), format, hint: l(zh + '来源：NZQA 信息公开文件。', en + ' Source: NZQA information release.'),
})
const bandNote = l('ERO 报告只用量词表述（如"绝大多数"），不公布具体百分比。', ' ERO reports use defined words such as "most", not exact percentages.')
export const METRICS: Metric[] = [
  { key: 'basics', label: l('读写数综合档位', 'Reading, writing and maths'), short: l('读写数', 'R/W/M'), group: 'basics', levels: JUNIOR, better: 1, scale: [0, 6], get: basicsMean, format: (v) => `${v.toFixed(1)}/6`, hint: l('阅读、写作、数学三项 ERO 档位（1–6）的平均，由本站计算。' + bandNote.zh, 'Average of the three ERO bands (1–6), calculated by this site.' + bandNote.en) },
  band('reading', l('阅读达标', 'Reading'), '达到或超过课程标准水平的学生比例档位。' + bandNote.zh, 'Share of learners at or above the expected curriculum level in reading.' + bandNote.en),
  band('writing', l('写作达标', 'Writing'), '达到或超过课程标准水平的学生比例档位。' + bandNote.zh, 'Share of learners at or above the expected curriculum level in writing.' + bandNote.en),
  band('maths', l('数学达标', 'Maths'), '达到或超过课程标准水平的学生比例档位。' + bandNote.zh, 'Share of learners at or above the expected curriculum level in maths.' + bandNote.en),
  band('attendance', l('正常出勤', 'Regular attendance'), '正常出勤的学生比例档位。' + bandNote.zh, 'Share of learners attending regularly.' + bandNote.en),
  nz('ueY13', l('大学入学资格 UE（13 年级）', 'University Entrance (Year 13)'), l('UE', 'UE'), '13 年级本地学生中，当年或之前拿到大学入学资格的比例。各校口径一致。只算 NCEA，走剑桥或 IB 的学生不计入，学校实际水平会被低估。', 'Share of domestic Year 13 students who have gained University Entrance. Same definition for every school. NCEA only, so schools offering Cambridge or IB are understated.'),
  nz('excellence', l('3 级优异率', 'Level 3 with Excellence'), l('优异', 'Excellence'), '拿到 NCEA 3 级的 13 年级学生中，证书带“优异”（Excellence）的比例，反映拔尖学生有多少。', 'Of Year 13 students who gained NCEA Level 3, the share whose certificate is endorsed with Excellence. Shows how many reach the top.'),
  nz('scholarship', l('奖学金（每百名 13 年级学生）', 'Scholarships per 100 Year 13 students'), l('奖学金', 'Schol.'), '新西兰奖学金考试（NZ Scholarship）的获奖科次，除以当年 13 年级人数再乘 100。一名学生可以拿多科。它难度高于 NCEA，只反映最拔尖的学生。', 'NZ Scholarship subject awards divided by Year 13 roll, times 100. One student can win several. It is harder than NCEA and reflects only the strongest students.', (v) => v.toFixed(1)),
  nz('litnum', l('读写算统考通过率', 'Literacy and numeracy tests'), l('读写算', 'Lit/Num'), '全国统一的阅读、写作、数学机考（NCEA 必过项）通过人次除以参考人次，多为 10 年级学生。全国同卷，最适合横向比较；同一学生补考会再计一次。', 'Passes divided by entries in the national reading, writing and numeracy tests required for NCEA, mostly sat in Year 10. Everyone sits the same tests, so schools compare well. Resits count again.'),
  att('ue', l('UE 离校生', 'UE leavers'), '离校生中获得大学入学资格的比例。部分学校无公开数据。', 'Share of leavers with University Entrance. Not published for some schools.', l('来源：Kiwiblog 转载的教育部数据。', 'Source: Ministry data republished by Kiwiblog.')),
  att('l3', l('L3', 'L3'), `离校生中至少达到 NCEA 3 级或同等水平的比例。全国 ${NATIONAL.year} 年为 ${NATIONAL.l3}%。`, `Share of leavers with at least NCEA Level 3 or equivalent. National ${NATIONAL.year}: ${NATIONAL.l3}%.`),
  att('l2', l('L2', 'L2'), `离校生中至少达到 NCEA 2 级或同等水平的比例。全国 ${NATIONAL.year} 年为 ${NATIONAL.l2}%。`, `Share of leavers with at least NCEA Level 2 or equivalent. National ${NATIONAL.year}: ${NATIONAL.l2}%.`),
  att('l1', l('L1', 'L1'), '离校生中至少达到 NCEA 1 级或同等水平的比例。', 'Share of leavers with at least NCEA Level 1 or equivalent.'),
  att('retention17', l('留校', 'Retention'), '离校生中读到 17 岁或以上才离校的比例。', 'Share of leavers who stayed to age 17 or older.'),
  att('degree', l('读学位', 'Degree'), '离校一年后在新西兰就读学士或以上课程的比例。最新一届是 2024 年离校生；出国留学或间隔年的学生不计入。', 'Share of leavers studying at bachelor level or above in New Zealand one year after leaving. Latest cohort: 2024 leavers. Study overseas and gap years are not counted.'),
  att('tertiary', l('升学', 'Tertiary'), '离校一年后在新西兰就读任何大专课程（含职业课程）的比例。最新一届是 2024 年离校生；出国留学或间隔年的学生不计入。', 'Share of leavers in any tertiary study in New Zealand, vocational included, one year after leaving. Latest cohort: 2024 leavers. Study overseas and gap years are not counted.'),
  { key: 'eroBoth', label: l('ERO 新旧版合并', 'ERO, new and older reports'), short: l('ERO 合并', 'ERO all'), group: 'ero', levels: [], better: 1, scale: [0, 4], get: eroBoth, format: (v) => `${v.toFixed(1)}/4`, hint: l('只取新旧两版报告都评的五个领域（学业与进步、教学、课程、持续改进、参与归属），平均后放在一起排。旧版没有直接给级别，由本站按 ERO 的固定句式换算。两版报告的写法和时间不同，合并名次只供参考。', 'Average of the five areas judged in both formats: success and progress, teaching, curriculum, school improvement and engagement. Older reports state no levels, so this site converts ERO’s standard wording. Formats and dates differ, so treat combined ranks as a guide.') },
  { key: 'eroMean', label: l('ERO 新版评级', 'ERO, new reports'), short: l('ERO 新版', 'ERO new'), group: 'ero', levels: [], better: 1, scale: [0, 4], get: eroMean, format: (v) => v.toFixed(2), hint: l('教育评估署 2026 年新版报告 14 个领域的平均档位（满分 4）。平均值由本站计算，ERO 本身不给总评。', 'Average of the 14 judgements in ERO reports since mid-2026 (out of 4). Calculated by this site; ERO gives no overall grade.') },
  { key: 'eroOld', label: l('ERO 旧版评价', 'ERO, older reports'), short: l('ERO 旧版', 'ERO older'), group: 'ero', levels: JUNIOR, better: 1, scale: [0, 4], get: eroOld, format: (v) => `${v.toFixed(1)}/4`, hint: l('2025 年至 2026 年 5 月的旧版报告用固定句式回答问题。本站按 ERO 的四级标尺把其中五项换算成 1–4 级再平均。更早的报告没有统一句式，不换算。', 'Reports from 2025 to May 2026 answer set questions in standard wording. This site converts five of them to ERO’s four-point scale and averages them. Earlier reports have no standard wording and are not converted.') },
  { key: 'vsExpected', label: l('超出预期', 'Versus expected'), short: l('超预期', 'vs exp.'), group: 'derived', levels: ['secondary'], better: 1, scale: null, get: vsExpected, format: pp, hint: l(`NCEA 3 级达成率减去同等 EQI 学校的预期值（百分点）。本站用 ${eqiFit.n} 所学校线性回归估算，仅供参考。`, `NCEA Level 3 rate minus the rate expected for the school's EQI (percentage points). A linear estimate by this site from ${eqiFit.n} schools; indicative only.`) },
  { key: 'l3Trend', label: l('三年变化', 'Three-year change'), short: l('变化', 'Change'), group: 'derived', levels: ['secondary'], better: 1, scale: null, get: l3Trend, format: pp, hint: l('NCEA 3 级达成率从最早到最新一年的变化（百分点），通常为 2023 至 2025 年。', 'Change in the NCEA Level 3 rate from the first to the latest year (percentage points), usually 2023 to 2025.') },
  { key: 'voice', label: l('网友口碑（未经核实）', 'Online feedback (unverified)'), short: l('口碑', 'Feedback'), group: 'voice', levels: ['primary', 'intermediate', 'secondary'], better: 1, scale: [0, 100], get: voice, format: (v) => String(Math.round(v)), hint: l(`公开网站上匿名评论的好评度（0–100），由本站计算：好评算 1、中评算一半，评论越少越向全体平均（${Math.round(VOICE_MEAN)}）靠拢，不足 ${MIN_REVIEWS} 条不计算。发评论的人往往有强烈不满或强烈好感，中学评论远多于小学，不能代表全体家长。`, `Share of positive anonymous comments on public sites (0–100), calculated by this site. Mixed comments count half, small samples are pulled towards the overall average (${Math.round(VOICE_MEAN)}), and fewer than ${MIN_REVIEWS} comments give no score. People who post tend to feel strongly, and secondary schools get far more comments than primaries, so this does not represent all families.`) },
  { key: 'eqi', label: l('公平指数 EQI', 'Equity Index (EQI)'), short: l('EQI', 'EQI'), group: 'context', levels: [], better: 0, scale: [344, 569], get: (s) => s.eqi, format: (v) => String(v), hint: l('344–569，越高表示学生面临的社会经济障碍越多。它不衡量学校质量。', '344–569. Higher means students face more socio-economic barriers. It does not measure school quality.') },
  { key: 'roll', label: l('在校人数', 'Roll'), short: l('人数', 'Roll'), group: 'context', levels: [], better: 0, scale: null, get: (s) => s.roll, format: (v) => v.toLocaleString('en-NZ'), hint: l('教育部目录中的最新在册人数。', 'Latest roll in the Ministry directory.') },
  { key: 'yearSize', label: l('平均每年级人数', 'Students per year level'), short: l('每年级', 'Per year'), group: 'context', levels: ['primary', 'intermediate', 'secondary'], better: 0, scale: null, get: yearSize, format: (v) => Math.round(v).toLocaleString('en-NZ'), hint: l('7 月在校人数除以开设的年级数，反映同龄人规模。不是班级人数，教育部不公布每校班级人数。', 'July roll divided by the number of year levels taught: the size of the peer group. This is not class size, which the Ministry does not publish by school.') },
  { key: 'rollGrowth', label: l('五年人数变化', 'Five-year roll change'), short: l('五年增减', '5-yr roll'), group: 'context', levels: ['primary', 'intermediate', 'secondary'], better: 0, scale: null, get: rollGrowth, format: (v) => `${pp(v)}%`, hint: l('最近一次 7 月人数与五年前相比。增减可能来自社区人口、学区调整或新建学校，不代表好坏。建校不足五年或当时不足 50 人的学校不计算。', 'Latest July roll compared with five years earlier. Changes can reflect local population, zone changes or new schools, not quality. Not calculated for schools under five years old or with fewer than 50 students then.') },
  { key: 'teachers', label: l('教师人数', 'Teachers'), short: l('教师', 'Teachers'), group: 'context', levels: [], better: 0, scale: null, get: (s) => s.teachers.at(-1)?.head ?? null, format: (v) => String(v), hint: l('在职教师人头数，含兼职，不含临时代课。来源：教育部。', 'Number of teachers employed, including part-time, excluding day relief. Source: Ministry of Education.') },
  { key: 'perTeacher', label: l('每位老师对应学生数', 'Students per teacher'), short: l('生师比', 'Per teacher'), group: 'context', levels: ['primary', 'intermediate', 'secondary'], better: 0, scale: null, get: perTeacher, format: (v) => v.toFixed(1), hint: l('在校人数除以折合全职的教师人数，两者取同一年。越小，老师相对越充足。这不是班级人数：不是每位老师都带班。高中分科教学，数字通常比小学低，宜在同类学校之间比较。区域巡回辅导老师的牵头学校不计算。', 'Roll divided by full-time-equivalent teachers in the same year. Lower means more teachers per student. This is not class size, because not every teacher takes a class. Secondary schools teach by subject and usually have lower figures, so compare similar schools. Not calculated for lead schools of the regional learning and behaviour service.') },
  { key: 'landPer', label: l('人均校园面积', 'Campus area per student'), short: l('人均面积', 'Area each'), group: 'context', levels: [], better: 0, scale: null, get: (s) => (s.campus && s.roll ? (s.campus.hectares * 1e4) / s.roll : null), format: (v) => `${Math.round(v)} m²`, hint: l('校园占地（含操场和建筑）除以在校人数。边界来自 OpenStreetMap，由志愿者绘制，只作大致比较。', 'Site area, including fields and buildings, divided by roll. Boundaries are drawn by OpenStreetMap volunteers, so treat this as approximate.') },
  { key: 'donation', label: l('一个孩子一年交给学校的钱', 'Paid to the school per child per year'), short: l('一年交费', 'Yearly cost'), group: 'context', levels: ['primary', 'intermediate', 'secondary'], better: 0, scale: null, get: schoolPays, format: dollars, hint: l('来自学校官网；各年级不同时取最高的，不含校服、文具和营地。普通公立学校只有捐款，自愿交。特色公立学校还有必交的校产费，所以只用学校写明的全年总额。参加政府捐款替代计划的学校不能要捐款，记 0。学校没写明按孩子还是按家庭收的，按一个孩子计。只按家庭收取或没有公布的显示“–”。', 'From the school website; the highest if year levels differ. Excludes uniform, stationery and camps. Ordinary state schools only ask for a voluntary donation. State integrated schools also charge compulsory attendance dues, so only their stated yearly total is used. Schools in the government donations scheme may not ask, so they show 0. If a school does not say whether the amount is per child or per family, it is counted for one child. Schools that charge per family or publish no figure show “–”.') },
  { key: 'uniformSet', label: l('校服基本三件', 'Basic uniform, three items'), short: l('校服三件', 'Uniform'), group: 'context', levels: ['primary', 'intermediate', 'secondary'], better: 0, scale: null, get: (s) => uniformSet(s)?.reduce((a, x) => a + x.price, 0) ?? null, format: dollars, hint: l('短袖上衣、下装（短裤、裙裤或裙子）和保暖上衣各一件，按学校校服网店的最低标价相加，方便各校对比。实际通常要多买几件换洗，还有帽子、鞋袜和运动服，花费会更高。网店没有公开标价，或三件不全的，显示“–”。', 'One short-sleeve top, one bottom (shorts, skort or skirt) and one warm top, at the lowest listed price in the school’s uniform shop, so schools can be compared. You will usually need spares, plus a hat, shoes, socks and sports kit, so expect to spend more. Shown as “–” if the shop lists no prices or lacks one of the three.') },
  { key: 'intlPct', label: l('国际生占比', 'International students'), short: l('国际生', 'Intl'), group: 'context', levels: [], better: 0, scale: null, get: (s) => (s.roll && s.international !== null ? (100 * s.international) / s.roll : null), format: pct, hint: l('国际付费学生占在校人数的比例。', 'International fee-paying students as a share of the roll.') },
]
export const metricsFor = (level: Level) => METRICS.filter((m) => !m.levels.length || m.levels.includes(level))
export const metricByKey = Object.fromEntries(METRICS.map((m) => [m.key, m])) as Record<MetricKey, Metric>

// ---- 综合分：用户自定权重 ----
// 规则：每项先换算成 0–100 分，再按权重平均。换算用固定标尺，不看别的学校，所以分数不会因为名单变化而变。
export const WEIGHT_KEYS = ['reading', 'writing', 'maths', 'attendance', 'ue', 'l3', 'l2', 'retention17', 'degree', 'eroMean', 'vsExpected', 'l3Trend', 'voice', 'ueY13', 'excellence', 'litnum', 'eroBoth'] as const satisfies MetricKey[]
export type WeightKey = (typeof WEIGHT_KEYS)[number]
export type Weights = Record<WeightKey, number>
/** 档位换成官方区间的中点（%），和高中的百分比同一量纲 */
export const BAND_POINTS: Record<Band, number> = { 1: 17, 2: 42, 3: 57, 4: 72, 5: 85, 6: 95 }
/** 单项得分（0–100） */
export function pointsOf(k: WeightKey, v: number) {
  if ((BAND_KEYS as string[]).includes(k)) return BAND_POINTS[v as Band]
  if (k === 'eroMean' || k === 'eroBoth') return (100 * (v - 1)) / 3
  // 与预期或首年持平 = 50 分，每高 1 个百分点加 2 分
  if (k === 'vsExpected' || k === 'l3Trend') return Math.max(0, Math.min(100, 50 + 2 * v))
  return v
}
const weights = (w: Partial<Weights>) => Object.fromEntries(WEIGHT_KEYS.map((k) => [k, w[k] ?? 0])) as Weights
export interface Preset { id: string; label: L; note: L; weights: Weights }
const eroOnly: Preset = { id: 'ero', label: l('官方评级', 'ERO ratings'), note: l('只看 ERO 新旧两版都评的五项', 'Only the five areas ERO judged in both report formats'), weights: weights({ eroBoth: 100 }) }
const junior: Preset[] = [
  { id: 'balanced', label: l('均衡', 'Balanced'), note: l('读写数 60% · 出勤 10% · ERO 评级 20% · 网友口碑 10%', 'Reading, writing, maths 60% · attendance 10% · ERO 20% · online feedback 10%'), weights: weights({ reading: 20, writing: 20, maths: 20, attendance: 10, eroBoth: 20, voice: 10 }) },
  { id: 'academic', label: l('只看学业', 'Academic'), note: l('阅读、写作、数学各三分之一', 'Reading, writing and maths equally'), weights: weights({ reading: 33, writing: 33, maths: 33 }) },
  eroOnly,
]
const senior: Preset[] = [
  { id: 'balanced', label: l('均衡', 'Balanced'), note: l('成绩 60%（UE 20、3 级 20、读写算 10、优异 10）· 超出预期 10% · ERO 评级 20% · 网友口碑 10%', 'Results 60% (UE 20, Level 3 20, literacy and numeracy 10, Excellence 10) · versus expected 10% · ERO 20% · online feedback 10%'), weights: weights({ ueY13: 20, l3: 20, litnum: 10, excellence: 10, vsExpected: 10, eroBoth: 20, voice: 10 }) },
  { id: 'academic', label: l('升学优先', 'University focus'), note: l('UE 40% · 升读学位 30% · 3 级优异 30%', 'University Entrance 40% · degree study 30% · Excellence 30%'), weights: weights({ ueY13: 40, degree: 30, excellence: 30 }) },
  { id: 'growth', label: l('超出预期', 'Value added'), note: l('超出生源预期 60% · 三年变化 40%', 'Results above expectation 60% · three-year change 40%'), weights: weights({ vsExpected: 60, l3Trend: 40 }) },
  eroOnly,
]
export const PRESETS: Record<Level, Preset[]> = { primary: junior, intermediate: junior, secondary: senior, specialist: [eroOnly] }
export const weightKeysFor = (level: Level) => WEIGHT_KEYS.filter((k) => metricsFor(level).some((x) => x.key === k))
/** 至少要有这么多权重有数据支撑，才给综合分 */
export const MIN_COVERAGE = 0.5

export interface Score { value: number | null; coverage: number; missing: WeightKey[] }
export const LEVELS: Level[] = ['primary', 'intermediate', 'secondary', 'specialist']
export function scoreOf(s: School, w: Weights): Score {
  const missing: WeightKey[] = []
  const all = WEIGHT_KEYS.filter((k) => w[k] > 0)
  // 口碑单独加：覆盖率只看官方数据，网友评论不能帮学校凑够得分条件
  const active = all.length > 1 ? all.filter((k) => k !== 'voice') : all
  const total = active.reduce((a, k) => a + w[k], 0)
  if (!total) return { value: null, coverage: 0, missing }
  let sum = 0
  let have = 0
  for (const k of active) {
    const v = metricByKey[k].get(s)
    if (v === null || smallCohort(s)) {
      missing.push(k)
      continue
    }
    sum += w[k] * pointsOf(k, v)
    have += w[k]
  }
  const coverage = have / total
  if (coverage < MIN_COVERAGE) return { value: null, coverage, missing }
  // 评论不够的学校按全体平均口碑计，不会因为没人评论而占便宜
  // 先算官方部分，再按设定比例加口碑，官方缺项时口碑占比也不会变大
  const share = active.length < all.length ? w.voice / (total + w.voice) : 0
  return { value: (sum / have) * (1 - share) + (voice(s) ?? VOICE_MEAN) * share, coverage, missing }
}
/** 评分规则的说明，关于页和调整权重处共用 */
export const SCORE_RULES: L[] = [
  l('百分比直接当分数：3 级达成率 82%，就是 82 分。', 'Percentages are the points: a Level 3 rate of 82% is 82 points.'),
  l(`ERO 达标档位取官方区间的中点：${([6, 5, 4, 3, 2, 1] as const).map((b) => `${BAND_LABEL[b].zh} ${BAND_POINTS[b]}`).join('、')}。`, `ERO bands use the middle of their official range: ${([6, 5, 4, 3, 2, 1] as const).map((b) => `${BAND_LABEL[b].en} ${BAND_POINTS[b]}`).join(', ')}.`),
  l('ERO 评级：4 级 100 分，3 级 67，2 级 33，1 级 0。', 'ERO levels: 4 is 100 points, 3 is 67, 2 is 33 and 1 is 0.'),
  l('超出预期和三年变化：持平 50 分，每高 1 个百分点加 2 分，每低 1 个减 2 分。', 'Versus expected and three-year change: no difference is 50 points, with 2 points added or taken off per percentage point.'),
  l(`缺一项数据时，按其余项的权重折算并注明缺了多少；官方数据不足权重的 ${MIN_COVERAGE * 100}% 就不给分。`, `If a measure is missing, the rest are reweighted and the gap is shown. With official data for less than ${MIN_COVERAGE * 100}% of the weighting, there is no score.`),
  l(`网友评论不足 ${MIN_REVIEWS} 条时，口碑按全体平均 ${Math.round(VOICE_MEAN)} 分计。`, `With fewer than ${MIN_REVIEWS} online comments, feedback counts as the overall average of ${Math.round(VOICE_MEAN)}.`),
]
