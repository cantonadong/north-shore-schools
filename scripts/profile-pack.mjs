// 学校官网缓存 ⇄ 提取任务。规则见 docs/codex/12-profile.md
// node scripts/profile-pack.mjs pack <工作目录> [学校 ID…]   把相关段落整理成 in/{id}.txt
// node scripts/profile-pack.mjs merge <工作目录>             逐条核对原文，写入 data/manual/profiles.json
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { path, readJson, today, writeJson } from './config.mjs'

const [mode, dir, ...only] = process.argv.slice(2)
if (!['pack', 'merge'].includes(mode) || !dir) throw new Error('用法见文件开头')
const flat = (s) => s.replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2013\u2014]/g, '-').replace(/[\s\u200b\ufeff]+/g, ' ').trim()
const site = async (id) => readJson(path(`data/cache/sites/${id}.json`), null)

if (mode === 'pack') {
  await mkdir(join(dir, 'in'), { recursive: true })
  await mkdir(join(dir, 'out'), { recursive: true })
  const KEEP = /\$\s?\d|\bNZD|donation|\bfees?\b|\bdues\b|levy|cost|stationery|uniform|\bhats?\b|polo|lunch|canteen|tuck|\bpool\b|gym|\bhall\b|library|\bturf\b|\bcourts?\b|\bfields?\b|playground|theatre|auditorium|studio|laborator|makerspace|technology|garden|classroom block|new building|redevelop|refurbish|renovat|modern|clubs?\b|choir|orchestra|\bband\b|kapa haka|\bteams?\b|netball|football|rugby|hockey|cricket|basketball|chess|robotics|coding|debat|dance|drama|camps?\b|\bEOTC\b|overnight|ski\b|exchange|after.?school|before.?school|holiday programme|oscar|BYOD|device|chromebook|laptop|ipad|universit|scholarship|destination|leavers|teaching staff|teachers\b.*\b\d\d|\d\d\b.*\bteachers/i
  let total = 0
  for (const f of readdirSync(path('data/cache/sites'))) {
    const j = await site(f.replace('.json', ''))
    if ((only.length && !only.includes(String(j.id))) || !j.pages.length) continue
    let text = ''
    const seen = new Set()
    for (const p of j.pages) {
      // PDF 没有换行：按句子断开
      const lines = (p.kind === 'pdf' ? p.text.replace(/([.!?:;])\s+(?=[A-Z$•])|\s+(?=[•●▪])/g, '$1\n') : p.text).split('\n').map((x) => x.trim()).filter(Boolean)
      const hit = lines.map((x) => KEEP.test(x))
      const picked = lines.filter((x, i) => (hit[i] || hit[i - 1] || hit[i + 1]) && (x.length < 40 || (!seen.has(x) && seen.add(x)))) // 短行可能是价目表里相同的价格，不能去重.map((x) => x.slice(0, 700))
      if (picked.length) text += `\n### ${p.url}\n${picked.join('\n').slice(0, p.kind === 'html' && p.text.length > 20000 ? 25000 : 7000)}\n`
      if (text.length > 60000) break
    }
    total += text.length
    await writeFile(join(dir, 'in', `${j.id}.txt`), `${j.name}\n${text}`)
  }
  console.log(`已写入 ${join(dir, 'in')}，共 ${total} 字符`)
} else {
  const ITEMS = ['total', 'donation', 'dues', 'stationery', 'uniform', 'activity', 'camp', 'device', 'sport', 'music', 'beforeCare', 'afterCare', 'holiday', 'lunch', 'bus', 'ncea', 'other']
  const PER = ['year', 'term', 'week', 'day', 'session', 'item', 'once']
  const FAC = ['pool', 'gym', 'hall', 'library', 'field', 'turf', 'courts', 'playground', 'music', 'theatre', 'art', 'science', 'tech', 'kitchen', 'garden', 'fitness', 'building', 'other']
  const CLUB = ['sport', 'music', 'arts', 'culture', 'academic', 'tech', 'outdoor', 'service']
  const file = path('data/manual/profiles.json')
  const old = await readJson(file, { schools: {} })
  const dropped = []
  for (const f of readdirSync(join(dir, 'out')).filter((x) => /^\d+\.json$/.test(x))) {
    const id = f.replace('.json', '')
    const x = JSON.parse(readFileSync(join(dir, 'out', f), 'utf8'))
    const j = await site(id)
    const pages = {}
    for (const p of j.pages) pages[p.url] = `${pages[p.url] ?? ''} ${flat(p.text)}`.trim()
    const both = (n) => !!n?.zh && !!n?.en
    const ok = (label, v, extra = true) => {
      const why = !v.url || !pages[v.url] ? '网址不在缓存里' : !v.quote || !pages[v.url].includes(flat(v.quote)) ? '原文对不上' : extra === true ? null : extra
      if (why) dropped.push(`${id} ${label}: ${why}：${String(v.quote).slice(0, 90)}`)
      return !why
    }
    const amount = (q, n) => q.replace(/,/g, '').match(/\d+(?:\.\d+)?/g)?.some((d) => +d === n)
    const years = (y) => y === null || y === undefined || /^\d{1,2}(-\d{1,2})?$/.test(y)
    // 只收本地学生的信息：国际生的费用和专属内容不要
    const intl = (v) => v.item === 'international' || /international|homestay|国际生|寄宿/i.test(`${v.quote} ${v.note?.zh} ${v.zh ?? ''}`) || (v.item && /international/i.test(v.url ?? ''))
    const list = (k, check) => (x[k] ?? []).filter((v) => !(['costs', 'destinations'].includes(k) && intl(v))).filter((v) => !/国际生/.test(v.note?.zh ?? '')).filter((v) => ok(k, v, check(v)))
    const out = {
      retrieved: j.retrieved,
      costs: list('costs', (v) => (!ITEMS.includes(v.item) ? '项目无效' : v.amount !== null && !PER.includes(v.per) ? '周期无效' : !years(v.years) ? '年级无效' : ![undefined, null, 'child', 'family'].includes(v.basis) ? 'basis 无效' : v.amount !== null && !amount(v.quote, v.amount) ? '金额不在原文里' : v.max && !amount(v.quote, v.max) ? '上限不在原文里' : v.note && !both(v.note) ? '备注缺一种语言' : true)),
      uniform: x.uniform && ok('uniform', x.uniform, ['yes', 'no', 'hat'].includes(x.uniform.value) || '取值无效') ? x.uniform : null,
      lunch: list('lunch', (v) => ['free', 'order', 'canteen', 'bring'].includes(v.kind) || '类型无效'),
      facilities: list('facilities', (v) => (!FAC.includes(v.key) ? '类型无效' : !both(v.note) ? '备注缺一种语言' : v.year && !v.quote.includes(String(v.year)) ? '年份不在原文里' : true)),
      clubs: list('clubs', (v) => (!CLUB.includes(v.kind) ? '类型无效' : !v.names?.length || !v.names.every(both) ? '名称缺一种语言' : true)),
      camps: list('camps', (v) => (!years(v.years) ? '年级无效' : both(v.note) || '备注缺一种语言')),
      care: list('care', (v) => ['before', 'after', 'holiday'].includes(v.kind) || '类型无效'),
      teachers: x.teachers && ok('teachers', x.teachers, amount(x.teachers.quote, x.teachers.count) || '人数不在原文里') ? x.teachers : null,
      destinations: list('destinations', (v) => both(v) || '缺一种语言'),
    }
    // 有时效的下载链接过几分钟就失效，改指学校主页
    for (const v of [...Object.values(out).flat()]) if (/[?&]X-Amz-/i.test(v?.url ?? '')) v.url = j.website
    // 核对过后再还原网页转义符（&#038; → &），免得页面上露出代码
    for (const v of Object.values(out).flat()) if (v?.quote) v.quote = v.quote.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    old.schools[id] = out
  }
  await writeJson(file, { retrieved: today(), schools: old.schools })
  const n = (f) => Object.values(old.schools).filter(f).length
  console.log(`共 ${Object.keys(old.schools).length} 所；有费用 ${n((s) => s.costs.length)}，校服 ${n((s) => s.uniform)}，午餐 ${n((s) => s.lunch.length)}，设施 ${n((s) => s.facilities.length)}，社团 ${n((s) => s.clubs.length)}，营地 ${n((s) => s.camps.length)}，托管 ${n((s) => s.care.length)}，教师人数 ${n((s) => s.teachers)}，升学去向 ${n((s) => s.destinations.length)}`)
  if (dropped.length) console.warn(`未采用 ${dropped.length} 条：\n` + dropped.join('\n'))
}
if (mode === 'pack' && !existsSync(join(dir, 'in'))) throw new Error('没有写出任何文件')
