// 抓取各校官网里与费用、校服、午餐、设施、活动、升学有关的页面 → data/cache/sites/{id}.json（不进仓库）
// 用法：node scripts/fetch-sites.mjs [学校 ID…]；已有缓存的学校跳过，要重抓先移走缓存
// 普通请求，每个网站一次一页、间隔 1 秒，遵守 robots.txt；被拒绝就记下来，不绕过
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { extractText, getDocumentProxy } from 'unpdf'
import { path, readJson, today, writeJson } from './config.mjs'

const MAX_PAGES = 22
const MAX_PDFS = 6
const TOPICS = [
  [/uniform|dress.?code/i, 5], [/donation|fees|costs?\b|payment|contribution|stationery|charges/i, 6], [/lunch|canteen|tuck|food/i, 4],
  [/facilit|campus|property|building|virtual.?tour|our.?school|about/i, 3], [/sport|swim|pool/i, 3], [/club|activit|co-?curricular|extra-?curricular|cultur|music|performing|kapa/i, 4],
  [/camp|eotc|outdoor|holiday.?programme|after.?school|oscar|before.?school/i, 4], [/prospectus|enrol|parent|information|handbook/i, 3],
  [/scholarship|destination|universit|leaver|career|results|achievement|academic|annual.?report/i, 4], [/international/i, 3], [/device|byod/i, 3], [/staff|team/i, 1],
]
const SKIP = /\.(jpe?g|png|gif|webp|svg|mp4|zip|docx?|xlsx?|pptx?|ics)(\?|$)|\/(news|newsletter|calendar|event|blog|category|tag|wp-json|feed|login|cart)s?(\/|$|\?)|mailto:|tel:|javascript:/i
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const rank = (s) => TOPICS.reduce((a, [re, n]) => a + (re.test(s) ? n : 0), 0)
const decode = (s) => s.replace(/&nbsp;/g, ' ').replace(/&#0?39;|&rsquo;|&lsquo;|&#8217;/g, "'").replace(/&amp;/g, '&').replace(/&quot;|&ldquo;|&rdquo;/g, '"').replace(/&ndash;|&#8211;/g, '–').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
const toText = (html) =>
  decode(html.replace(/<(script|style|noscript|svg|head)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<(br|\/p|\/li|\/h\d|\/tr|\/div|\/td)[^>]*>/gi, '\n').replace(/<[^>]+>/g, ' '))
    .replace(/[^\S\n]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim()

async function get(url) {
  const r = await fetch(url, { headers: { 'user-agent': 'school-info-reader/1.0', accept: 'text/html,application/pdf,application/xml' }, redirect: 'follow', signal: AbortSignal.timeout(20000) })
  if (!r.ok) throw new Error('HTTP ' + r.status)
  return { url: r.url, type: r.headers.get('content-type') ?? '', bytes: new Uint8Array(await r.arrayBuffer()) }
}
const utf8 = (b) => new TextDecoder().decode(b)

async function crawl(school) {
  const out = { id: school.id, name: school.name, website: school.website, retrieved: today(), pages: [], errors: [] }
  if (!school.website) return out
  let home
  try { home = await get(school.website) } catch (e) { out.errors.push(`${school.website} ${e.message}`); return out }
  const site = new URL(home.url).hostname.replace(/^www\./, '')
  const banned = []
  try {
    let on = false
    for (const line of utf8((await get(new URL('/robots.txt', home.url).href)).bytes).split(/\r?\n/)) {
      const [, k, v] = /^\s*([\w-]+)\s*:\s*(.*?)\s*(?:#.*)?$/.exec(line) ?? []
      if (/^user-agent$/i.test(k)) on = v === '*'
      else if (on && /^disallow$/i.test(k) && v) banned.push(new RegExp('^' + v.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\\\$$|\$$/, '$')))
    }
  } catch { /* 没有 robots.txt */ }
  const allowed = (u) => !banned.some((b) => b.test(u.pathname + u.search))
  if (!allowed(new URL(home.url))) { out.errors.push('robots.txt 不允许'); return out }
  const seen = new Set([home.url.replace(/[/#]+$/, '')])
  const queue = []
  const add = (href, label, base) => {
    let u
    try { u = new URL(decode(href), base) } catch { return }
    u.hash = ''
    const key = u.href.replace(/\/+$/, '')
    const pdf = /\.pdf(\?|$)/i.test(u.pathname)
    const score = rank(decodeURIComponent(u.pathname.replace(/%(?![0-9a-f]{2})/gi, '')) + ' ' + label)
    if (seen.has(key) || SKIP.test(u.href) || !/^https?:$/.test(u.protocol) || !score) return
    if (u.hostname.replace(/^www\./, '') !== site && !pdf) return
    if (u.hostname.replace(/^www\./, '') === site && !allowed(u)) return
    seen.add(key)
    queue.push({ url: u.href, score, pdf })
  }
  const take = async (doc) => {
    if (/pdf/i.test(doc.type)) {
      const { text } = await extractText(await getDocumentProxy(doc.bytes), { mergePages: true })
      out.pages.push({ url: doc.url, kind: 'pdf', text: text.slice(0, 40000) })
      return
    }
    const html = utf8(doc.bytes)
    out.pages.push({ url: doc.url, kind: 'html', title: decode(/<title[^>]*>([^<]*)/i.exec(html)?.[1] ?? '').trim(), text: toText(html).slice(0, 20000) })
    for (const [, href, label] of html.matchAll(/<a\b[^>]*?href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) add(href, label.replace(/<[^>]+>/g, ' '), doc.url)
  }
  await take(home)
  let pdfs = 0
  while (queue.length && out.pages.length < MAX_PAGES) {
    queue.sort((a, b) => b.score - a.score)
    const next = queue.shift()
    if (next.pdf && pdfs++ >= MAX_PDFS) continue
    await sleep(1000)
    try { await take(await get(next.url)) } catch (e) { out.errors.push(`${next.url} ${e.message}`) }
    if (out.errors.length > 8 && out.pages.length < 3) break
  }
  // 每页都重复的导航和页脚只留第一次
  const lines = {}
  for (const p of out.pages) for (const x of new Set(p.text.split('\n'))) lines[x] = (lines[x] ?? 0) + 1
  out.pages.slice(1).forEach((p) => (p.text = p.text.split('\n').filter((x) => lines[x] < Math.max(4, out.pages.length / 2)).join('\n')))
  return out
}

const only = process.argv.slice(2).map(Number)
const { schools } = await readJson(path('src/data/schools.json'))
await mkdir(path('data/cache/sites'), { recursive: true })
const todo = schools.filter((s) => (only.length ? only.includes(s.id) : true) && !existsSync(path(`data/cache/sites/${s.id}.json`)))
console.log(`待抓 ${todo.length} 所`)
await Promise.all(Array.from({ length: 8 }, async () => {
  for (let s; (s = todo.shift()); ) {
    const r = await crawl(s).catch((e) => ({ id: s.id, name: s.name, website: s.website, retrieved: today(), pages: [], errors: [e.message] }))
    await writeJson(path(`data/cache/sites/${s.id}.json`), r)
    console.log(`${s.id} ${s.name}: ${r.pages.length} 页 ${r.pages.reduce((a, p) => a + p.text.length, 0)} 字${r.errors.length ? `，失败 ${r.errors.length}（${r.errors[0].slice(0, 110)}）` : ''}`)
  }
}))
