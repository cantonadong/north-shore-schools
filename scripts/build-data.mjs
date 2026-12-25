// 合并 data/sources + data/manual → src/data/schools.json，并做一致性校验。校验失败即退出非零，不产出坏数据。
import { readFile } from 'node:fs/promises'
import { areaOf, authorityOf, boardOf, districtOf, ERO_AREAS, FEEDBACK_FROM, path, readJson, writeJson } from './config.mjs'

const METRICS = ['l1', 'l2', 'l3', 'ue', 'retention17', 'tertiary', 'degree']
const directory = await readJson(path('data/sources/directory.json'))
const ero = await readJson(path('data/sources/ero.json'))
const bandFile = await readJson(path('data/manual/ero-bands.json'), { records: [] })
const attainment = await readJson(path('data/manual/attainment.json'))
const rolls = await readJson(path('data/sources/rolls.json'))
const nzqa = await readJson(path('data/sources/nzqa.json'))
const campus = await readJson(path('data/sources/campus.json'))
const teachers = await readJson(path('data/sources/teachers.json'))
const profiles = await readJson(path('data/manual/profiles.json'), { retrieved: '', schools: {} })
const official = await readJson(path('data/manual/official-lists.json'))
const uniforms = await readJson(path('data/sources/uniforms.json'), { retrieved: '', schools: {} })
const feedbackFile = await readJson(path('data/manual/feedback.json'), { retrieved: '', records: [] })
const errors = []
const ids = new Set(directory.records.map((r) => r.School_Id))

const byId = {}
const seen = new Set()
for (const a of attainment.records) {
  const tag = `${a.schoolId}/${a.metric}/${a.year}`
  if (!ids.has(a.schoolId)) errors.push(`${tag}: 目录里没有这个学校 ID`)
  if (!METRICS.includes(a.metric)) errors.push(`${tag}: 未知指标`)
  if (!(Number.isFinite(a.value) && a.value >= 0 && a.value <= 100)) errors.push(`${tag}: 百分比越界 ${a.value}`)
  if (!a.sourceUrl) errors.push(`${tag}: 缺少来源`)
  if (seen.has(tag)) errors.push(`${tag}: 重复记录`)
  seen.add(tag)
  if (a.achieved != null && a.below != null && Math.abs((100 * a.achieved) / (a.achieved + a.below) - a.value) > 0.11)
    errors.push(`${tag}: ${a.achieved}/${a.achieved + a.below} 与 ${a.value}% 不符`)
  ;((byId[a.schoolId] ??= {})[a.metric] ??= []).push({
    year: a.year, value: a.value, source: a.sourceName, url: a.sourceUrl,
    ...(a.achieved != null && a.below != null ? { cohort: a.achieved + a.below } : {}),
  })
}
for (const [id, m] of Object.entries(byId)) {
  for (const k of METRICS) m[k]?.sort((a, b) => a.year - b.year)
  const at = (k, y) => m[k]?.find((p) => p.year === y)?.value
  for (const y of new Set(METRICS.flatMap((k) => m[k]?.map((p) => p.year) ?? [])))
    for (const [hi, lo] of [['l1', 'l2'], ['l2', 'l3'], ['l3', 'ue'], ['tertiary', 'degree']])
      if (at(hi, y) < at(lo, y)) errors.push(`${id}/${y}: ${hi} 低于 ${lo}，不可能`)
}

for (const [id, m] of Object.entries(nzqa.schools))
  for (const [k, list] of Object.entries(m))
    for (const p of list) {
      const tag = `NZQA ${id}/${k}/${p.year}`
      if (!(p.value >= 0 && p.value <= 100)) errors.push(`${tag}: 数值越界 ${p.value}`)
      if (!(p.cohort > 0)) errors.push(`${tag}: 缺少人数`)
    }

// ERO 档位：引文必须逐字存在于官方报告；报告换新后旧提取自动作废
const QUANTIFIER = { 1: /less than (?:a|one) third|a third or less/i, 2: /less than half/i, 3: /small majority/i, 4: /large majority/i, 5: /\bmost\b/i, 6: /almost all/i }
const bands = {}
const stale = []
for (const b of bandFile.records) {
  const report = ero.schools[b.schoolId]?.report
  if (!report) { errors.push(`档位 ${b.schoolId}: 没有对应的评估报告`); continue }
  if (report.date !== b.reportDate) { stale.push(b.schoolId); continue }
  const text = await readFile(path('data/sources/ero-text', `${b.schoolId}.txt`), 'utf8')
  const entry = { date: report.date, url: report.url, defined: /Less than a third Less than half/i.test(text) }
  for (const k of ['reading', 'writing', 'maths', 'attendance']) {
    const v = b[k]
    if (!v) continue
    if (!text.includes(v.quote)) errors.push(`档位 ${b.schoolId}/${k}: 引文不在报告原文中`)
    if (v.band !== null && !QUANTIFIER[v.band]?.test(v.quote)) errors.push(`档位 ${b.schoolId}/${k}: 引文里没有第 ${v.band} 档的量词`)
    entry[k] = { band: v.band, quote: v.quote, ...(v.note ? { note: v.note } : {}) }
  }
  bands[b.schoolId] = entry
}
const unextracted = directory.records.filter((r) => ero.schools[r.School_Id]?.report && !bands[r.School_Id]).map((r) => r.School_Id)

// 网友反馈：只存主题和正负面，不存原文；汇总成每校计数
const THEMES = ['teaching', 'academics', 'support', 'activities', 'pastoral', 'bullying', 'behaviour', 'communication', 'leadership', 'facilities', 'fees', 'pressure', 'diversity', 'settling', 'classroom', 'community', 'safety']
const feedback = {}
for (const [i, f] of feedbackFile.records.entries()) {
  const tag = `反馈 #${i} ${f.schoolId}`
  if (!ids.has(f.schoolId)) errors.push(`${tag}: 目录里没有这个学校 ID`)
  if (![1, 0, -1].includes(f.sentiment)) errors.push(`${tag}: 正负面只能是 1、0、-1`)
  if (!/^https:\/\//.test(f.url ?? '')) errors.push(`${tag}: 缺少来源链接`)
  if (!/^20\d\d(-\d\d)?$/.test(f.date ?? '') || +f.date.slice(0, 4) < FEEDBACK_FROM) errors.push(`${tag}: 日期无效或早于 ${FEEDBACK_FROM} 年：${f.date}`)
  for (const [k, v] of Object.entries(f.themes)) if (!THEMES.includes(k) || ![1, -1].includes(v)) errors.push(`${tag}: 主题无效 ${k}=${v}`)
  const x = (feedback[f.schoolId] ??= { n: 0, pos: 0, mixed: 0, neg: 0, from: f.date, to: f.date, themes: {}, years: {}, sources: [], gist: null })
  const y = (x.years[f.date.slice(0, 4)] ??= { all: [0, 0, 0], themes: {} })
  y.all[1 - f.sentiment]++
  x.n++
  x[f.sentiment > 0 ? 'pos' : f.sentiment < 0 ? 'neg' : 'mixed']++
  if (f.date < x.from) x.from = f.date
  if (f.date > x.to) x.to = f.date
  for (const [k, v] of Object.entries(f.themes)) for (const at of [x, y]) (at.themes[k] ??= [0, 0])[v > 0 ? 0 : 1]++
  let src = x.sources.find((s) => s.site === f.site)
  if (!src) x.sources.push((src = { site: f.site, n: 0, urls: [] }))
  src.n++
  if (!src.urls.includes(f.url)) src.urls.push(f.url)
}
// 逐条评价：正文（去掉人名的原文和译文）只在本机 data/private/，不进仓库；没有这个文件时页面只显示链接
const texts = await readJson(path('data/private/review-text.json'), {})
const reviews = {}
for (const f of feedbackFile.records) {
  const x = texts[f.id] ?? { lang: 'other', zh: '', en: '' }
  ;(reviews[f.schoolId] ??= []).push({ id: f.id, site: f.site, url: f.url, date: f.date, role: f.role, sentiment: f.sentiment, themes: f.themes, lang: x.lang, zh: x.zh, en: x.en })
}
for (const v of Object.values(reviews)) v.sort((a, b) => b.date.localeCompare(a.date))
const untold = feedbackFile.records.filter((f) => !texts[f.id])
// “网友怎么说”：评论数变了就算过期，不显示，等重新概括
const gists = await readJson(path('data/manual/feedback-gist.json'), {})
const oldGists = []
for (const [id, g] of Object.entries(gists)) {
  if (feedback[id]?.n === g.n && g.zh && g.en) feedback[id].gist = { zh: g.zh, en: g.en }
  else oldGists.push(id)
}

const stageOf = (type) =>
  /Specialist/.test(type) ? 'specialist' : /Composite/.test(type) ? 'composite' : /Secondary/.test(type) ? 'secondary' : /Intermediate/.test(type) ? 'intermediate' : 'primary'
const YEARS = { Contributing: [1, 6], 'Full Primary': [1, 8], Intermediate: [7, 8], Composite: [1, 13] }
const yearsOf = (type) => {
  const m = /Year (\d+)-(\d+)/.exec(type)
  // 目录用 Year 15 表示"含 13 年级以上"，对家长统一显示为 13
  return m ? [+m[1], Math.min(+m[2], 13)] : YEARS[type] ?? null
}
const num = (v) => (Number.isFinite(+v) && v !== null && v !== '' ? +v : null)
/** 官网没提到的，用三份官方名单补：泳池（Sport NZ）、免费午餐和获批新教室（教育部） */
function withOfficial(id) {
  const p = structuredClone(profiles.schools[id] ?? { retrieved: official.retrieved, costs: [], uniform: null, lunch: [], facilities: [], clubs: [], camps: [], care: [], teachers: null, destinations: [] })
  const { pools, freeLunch, growth } = official
  const pool = pools.schools[id], room = growth.schools[id]
  if (pool && !p.facilities.some((f) => f.key === 'pool')) p.facilities.push({ key: 'pool', note: { zh: `${pool.type === 'indoor' ? '室内' : '室外'}泳池（Sport NZ 名单）`, en: `${pool.type === 'indoor' ? 'Indoor' : 'Outdoor'} pool (Sport NZ list)` }, year: null, quote: pool.quote, url: pools.url })
  if (freeLunch.schools[id] && !p.lunch.some((x) => x.kind === 'free')) p.lunch.unshift({ kind: 'free', note: { zh: '政府免费午餐计划', en: 'Government lunch programme' }, quote: freeLunch.schools[id], url: freeLunch.url })
  if (room) { const [y, q] = room.end.split('Q'); p.facilities.push({ key: 'building', note: { zh: `获批新建 ${room.rooms} 间教室，预计 ${y} 年第 ${q} 季度完工`, en: `${room.rooms} new classrooms funded, due Q${q} ${y}` }, year: null, quote: room.quote, url: growth.url }) }
  for (const c of official.schoolStated[id] ?? []) p.costs.push(c)
  return p
}
/** 校服网店的商品按名称归类；鞋、书包、文具、二手、清仓和教职工商品不算校服 */
const SKIP_ITEM = /shoe|sandal|skechers|mckinlays|clarks|backpack|jan ?sport|string bag|laundry|elastic|scrunch|headband|self shine|second ?hand|clearance|old stock|discontinued|special|staff|undershirt|undergarment|thermal|faitaga/i
const UNIFORM_KINDS = [
  ['socks', /sock|tights/i], ['hat', /\b(?:hat|cap|beanie|sunhat)\b/i], ['blazer', /blazer/i], ['other', /\b(?:tie|scarf|vest)\b/i],
  ['shortTop', /daywear|^compulsory sports top/i],
  ['sport', /\bp\.?e\b|sport|netball|basketball|b-ball|rugby|hockey|singlet|house t|performance/i],
  ['warm', /fleece|sweatshirt|hoodie|jumper|pullover|cardigan|jersey|\bcrew\b/i], ['jacket', /jacket|raincoat/i],
  ['longTop', /long sleeve|\bls\b/i], ['shortTop', /short sleeve|\bss\b|s\/s|polo|shirt|blouse|\btee\b/i],
  ['skort', /skort|culotte/i], ['dress', /dress|tunic/i], ['skirt', /skirt/i], ['shorts', /\bshorts?\b/i], ['trousers', /trouser|pants?\b|bootleg/i],
]
function shopOf(id) {
  const x = uniforms.schools[id]
  if (!x) return null
  const items = x.items.filter((i) => !SKIP_ITEM.test(i.name)).map((i) => ({ kind: UNIFORM_KINDS.find(([, re]) => re.test(i.name))?.[0] ?? 'other', name: i.name, price: i.price }))
  return { shop: x.shop, url: x.url, retrieved: uniforms.retrieved, items }
}
/** 目录里登记的网址打不开（证书只对不带 www 的地址有效，或已搬家），换成能打开的 */
const SITE_FIX = { 'www.forresthill.school.nz': 'https://forresthill.school.nz', 'www.hobsonvillepoint.school.nz': 'https://sites.google.com/hobsonvillepoint.school.nz/hps' }
/** 目录多写成 http；2026-12-25 逐所试过，其余学校都支持 https */
const website = (u) => SITE_FIX[u?.replace(/^https?:\/\/|\/$/g, '')] ?? (u ? u.replace(/^(?:https?:\/\/)?/, 'https://') : null)

/** 首屏只带筛选和排名要用的字段；原文、来源和商品名放 details.json，打开详情或对比时才读 */
const details = {}
function core(id) {
  const p = withOfficial(id), shop = shopOf(id)
  details[id] = { profile: p, uniformShop: shop }
  return {
    profile: { costs: p.costs.map((c) => ({ item: c.item, amount: c.amount, per: c.per, basis: c.basis })), lunch: p.lunch.map((x) => ({ kind: x.kind })), facilities: p.facilities.map((x) => ({ key: x.key })), care: p.care.map((x) => ({ kind: x.kind })) },
    uniformShop: shop && { items: shop.items.map((x) => ({ kind: x.kind, price: x.price })) },
  }
}
const schools = directory.records.map((r) => {
  const e = ero.schools[r.School_Id]
  const n = e?.ratings ? Object.keys(e.ratings).length : 0
  if (e?.ratings && n !== ERO_AREAS.length) errors.push(`${r.School_Id} ${r.Org_Name}: ERO 只有 ${n}/14 项`)
  if (!r.Latitude || !r.Longitude) errors.push(`${r.School_Id} ${r.Org_Name}: 缺少坐标`)
  return {
    id: r.School_Id,
    name: r.Org_Name.replace(/ \((?:Auckland|Browns Bay|Devonport|Takapuna|Northcote|Mairangi Bay)\)$/, ''),
    stage: stageOf(r.Org_Type), type: r.Org_Type, years: yearsOf(r.Org_Type),
    authority: authorityOf(r), area: areaOf(r), district: districtOf(r), board: boardOf(r),
    suburb: r.Add1_Suburb || r.Add1_City || boardOf(r),
    address: [r.Add1_Line1, r.Add1_Suburb, r.Add1_City].filter(Boolean).join(', '),
    lat: r.Latitude, lng: r.Longitude,
    gender: /Girls/.test(r.CoEd_Status) ? 'girls' : /Boys/.test(r.CoEd_Status) ? 'boys' : 'coed',
    genderNote: r.CoEd_Status,
    zoned: r.Enrolment_Scheme === 'Yes',
    boarding: r.BoardingFacilities === 'Yes',
    language: r.Language_of_Instruction,
    donations: r.School_Donations,
    // 每年 7 月 1 日的人数，以及最近一年 1–13 年级各多少人（按拨款年级）
    rolls: rolls.schools[r.School_Id]?.rolls ?? [], levels: rolls.schools[r.School_Id]?.levels ?? null,
    eqi: num(r.EQi_Index), roll: num(r.Total), rollDate: r.Roll_Date?.slice(0, 10) ?? null,
    ethnicity: { european: r.European, maori: r.Maori, pacific: r.Pacific, asian: r.Asian, melaa: r.MELAA, other: r.Other },
    international: num(r.International),
    principal: r.Contact1_Name, phone: r.Telephone, email: r.Email, website: website(r.URL),
    opened: r.DateSchoolOpened?.slice(0, 4) ?? null,
    attainment: byId[r.School_Id] ?? null,
    ...core(r.School_Id),
    nzqa: nzqa.schools[r.School_Id] ?? null, campus: campus.schools[r.School_Id] ?? null, teachers: teachers.schools[r.School_Id] ?? [],
    bands: bands[r.School_Id] ?? null,
    // 有新报告但档位还没人工提取：界面要说"待整理"，不能说"报告没写"
    bandsPending: !!e?.report && !bands[r.School_Id],
    feedback: feedback[r.School_Id] ?? null,
    ero: e ? { pageUrl: e.pageUrl, reportUrl: e.reportUrl, latest: e.reports[0] ?? null, ratings: e.ratings, summary: e.summary ?? null } : null,
  }
})

if (errors.length) {
  console.error(`数据校验失败（${errors.length}）：\n` + errors.map((x) => '  - ' + x).join('\n'))
  process.exit(1)
}
await writeJson(path('src/data/schools.json'), {
  updated: { teachers: teachers.latest, rolls: rolls.latest, directory: directory.retrieved, ero: ero.retrieved, attainment: attainment.retrieved, feedback: feedbackFile.retrieved, profiles: profiles.retrieved, nzqa: nzqa.retrieved, nzqaUrls: nzqa.urls },
  schools,
})
const noRolls = schools.filter((s) => !s.rolls.length)
if (noRolls.length) console.warn(`待办：没有历年人数的学校 ${noRolls.map((s) => s.id).join(', ')}（见 UPDATE.md 第 9 步）`)
const c = (f) => schools.filter(f).length
console.log(`输出 ${schools.length} 所：ERO 评级 ${c((s) => s.ero?.ratings)}，ERO 问答 ${c((s) => s.ero?.summary)}，ERO 达标档位 ${c((s) => s.bands?.reading?.band)}，NCEA ${c((s) => s.attainment)}，网友反馈 ${c((s) => s.feedback)}（${feedbackFile.records.length} 条）`)
await writeJson(path('src/data/details.json'), details)
await writeJson(path('src/data/reviews.json'), reviews)
if (untold.length) console.warn(`待办：${untold.length} 条评价还没有双语正文（见 UPDATE.md 第 10 步）`)
if (oldGists.length) console.warn(`待办：网友反馈概括已过期 ${oldGists.join(', ')}（见 UPDATE.md 第 10 步）`)
if (stale.length || unextracted.length) console.warn(`待办：报告已更新或未提取档位的学校 ${[...new Set([...stale, ...unextracted])].join(', ')}（让 Claude/Codex 按 UPDATE.md 第 3 步处理）`)
