// 抓取各校官网里与费用、校服、午餐、设施、活动、升学有关的页面 → data/cache/sites/{id}.json（不进仓库）
// 用法：node scripts/fetch-sites.mjs [学校 ID…]；已有缓存的学校跳过，要重抓先移走缓存
// 补抓加 --more：重走一遍网站，新页面并入缓存，原有页面保留（已摘录的原文还要靠它核对）
// 靠脚本显示内容的网站加 --render：用无头 CentBrowser 打开再取文字，已有缓存但几乎没有文字的学校会重抓
// 普通请求，每个网站一次一页、间隔 1 秒，遵守 robots.txt；被拒绝就记下来，不绕过
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { extractText, getDocumentProxy } from 'unpdf'
import { path, readJson, today, writeJson } from './config.mjs'

const MAX_PAGES = 70
const MAX_PDFS = 25
/** 同一主题最多先读几页，免得名额被一类页面占满 */
const PER_TOPIC = 9
const TOPICS = [
  [/uniform|dress.?code/i, 5], [/donation|fees|costs?\b|payment|financ|contribution|stationery|charges|kindo/i, 6], [/lunch|canteen|tuck|food/i, 4],
  [/facilit|campus|property|building|virtual.?tour|our.?school|about/i, 3], [/sport|swim|pool/i, 3], [/club|activit|co-?curricular|extra-?curricular|cultur|music|performing|kapa/i, 4],
  [/camp|eotc|outdoor|holiday.?programme|after.?school|oscar|before.?school/i, 4], [/prospectus|enrol|parent|information|handbook/i, 3],
  [/scholarship|destination|universit|leaver|career|results|achievement|academic|annual.?report/i, 4], [/device|byod/i, 3], [/staff|team/i, 1],
]
const SKIP = /\.(jpe?g|png|gif|webp|svg|mp4|zip|docx?|xlsx?|pptx?|ics)(\?|$)|\/(news|newsletter|calendar|event|blog|category|tag|wp-json|feed|login|cart|zh|zh-\w+|cn|ko|kr|ja|jp|th|vi|es|de|fr|pt|ru)s?(\/|$|\?)|mailto:|tel:|javascript:/i
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const rank = (s) => TOPICS.reduce((a, [re, n]) => a + (re.test(s) ? n : 0), 0)
const decode = (s) => s.replace(/&nbsp;/g, ' ').replace(/&#0?39;|&rsquo;|&lsquo;|&#8217;/g, "'").replace(/&amp;/g, '&').replace(/&quot;|&ldquo;|&rdquo;/g, '"').replace(/&ndash;|&#8211;/g, '–').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
const toText = (html) =>
  decode(html.replace(/<(script|style|noscript|svg|head)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<(br|\/p|\/li|\/h\d|\/tr|\/div|\/td)[^>]*>/gi, '\n').replace(/<[^>]+>/g, ' '))
    .replace(/[^\S\n]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim()

/** Hail 平台把文章放在 window.HAIL 的数据里，页面本身没有文字：取出标题、导语和正文 */
const hail = (html) => {
  if (!html.includes('window.HAIL')) return ''
  const str = '"((?:\\\\.|[^"\\\\])*)"'
  const seen = new Set()
  return [...html.matchAll(new RegExp(`"(title|lead|body)":${str}`, 'g'))].map(([, k, v]) => JSON.parse(`"${v}"`)).filter((x) => x && !seen.has(x) && seen.add(x)).map((x) => `<p>${x}</p>`).join('\n')
}
/** Spike 平台把正文写成脚本里的 body: "…" 字符串 */
const spike = (html) => [...html.matchAll(/\bbody:\s*("(?:\\.|[^"\\])*")/g)].map((m) => { try { return JSON.parse(m[1]) } catch { return '' } }).filter((x) => x.length > 30).join('\n')
/** 有的网站把菜单和附件放在页面数据里，不写成链接：取出地址，标题取同一段里的名称 */
const dataLinks = (html) =>
  [...decode(html).replace(/\\\//g, '/').matchAll(/"(?:url|path|href|file_url|download_url|link)":"((?:https?:\/)?\/[^"\\\s]{2,240})"/g)].map((m) => {
    const near = m.input.slice(Math.max(0, m.index - 300), m.index + 300)
    return [m[1], [...near.matchAll(/"(?:title|name|label|filename|text)":"([^"]{2,90})"/g)].map((x) => x[1]).join(' ')]
  })
async function get(url, again = false) {
  const r = await fetch(url, { headers: { 'user-agent': 'school-info-reader/1.0', accept: 'text/html,application/pdf,application/xml' }, redirect: 'follow', signal: AbortSignal.timeout(20000) })
  if (r.status === 429 && !again) { await sleep(45000); return get(url, true) } // 请求太密：等一等再试一次
  if (!r.ok) throw new Error('HTTP ' + r.status)
  return { url: r.url, type: r.headers.get('content-type') ?? '', bytes: new Uint8Array(await r.arrayBuffer()) }
}
let browser = null
async function getPage(url) {
  if (!browser || /\.pdf(\?|$)|robots\.txt$/i.test(url)) return get(url)
  const page = await browser.newPage()
  try {
    await page.setRequestInterception(true)
    page.on('request', (q) => (['image', 'media', 'font'].includes(q.resourceType()) ? q.abort() : q.continue()))
    const res = await page.goto(url, { waitUntil: 'networkidle2', timeout: 25000 })
    if (!res?.ok()) throw new Error('HTTP ' + res?.status())
    if (!/html/i.test(res.headers()['content-type'] ?? 'html')) return get(url)
    return { url: page.url(), type: 'text/html', bytes: new TextEncoder().encode(await page.content()) }
  } finally { await page.close() }
}
const utf8 = (b) => new TextDecoder().decode(b)

async function crawl(school) {
  const out = { id: school.id, name: school.name, website: school.website, retrieved: today(), pages: [], images: [], errors: [] }
  if (!school.website) return out
  let home
  try { home = await getPage(school.website) } catch (e) { out.errors.push(`${school.website} ${e.message}`); return out }
  const site = new URL(home.url).hostname.replace(/^www\./, '')
  const banned = []
  try {
    let on = false
    for (const line of utf8((await get(new URL('/robots.txt', home.url).href)).bytes).split(/\r?\n/)) {
      const [, k, v] = /^\s*([\w-]+)\s*:\s*(.*?)\s*(?:#.*)?$/.exec(line) ?? []
      if (/^user-agent$/i.test(k)) on = v === '*' || /^claude-user$/i.test(v)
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
    const pdf = /\.pdf(\?|$)/i.test(u.pathname) || /hail-cdn\.com\/attachments\//.test(u.href)
    const about = decodeURIComponent(u.pathname.replace(/%(?![0-9a-f]{2})/gi, '')) + ' ' + label
    const score = rank(about)
    if (/international/i.test(about)) return // 只收本地学生的信息
    const topic = TOPICS.findIndex(([re]) => re.test(about))
    if (seen.has(key) || SKIP.test(u.href) || !/^https?:$/.test(u.protocol) || !score) return
    if (u.hostname.replace(/^www\./, '') !== site && !pdf) return
    if (u.hostname.replace(/^www\./, '') === site && !allowed(u)) return
    seen.add(key)
    queue.push({ url: u.href, score, pdf, topic })
  }
  const take = async (doc) => {
    if (/pdf/i.test(doc.type)) {
      const { text } = await extractText(await getDocumentProxy(doc.bytes), { mergePages: true })
      out.pages.push({ url: doc.url, kind: 'pdf', text: text.slice(0, 40000) })
      return
    }
    const raw = utf8(doc.bytes)
    const html = raw + hail(raw) + spike(raw)
    out.pages.push({ url: doc.url, kind: 'html', title: decode(/<title[^>]*>([^<]*)/i.exec(html)?.[1] ?? '').trim(), text: toText(html).slice(0, html === raw ? 30000 : 400000) })
    for (const [, href, label] of html.matchAll(/<a\b[^>]*?href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) add(href, label.replace(/<[^>]+>/g, ' '), doc.url)
    for (const [href, label] of dataLinks(html)) add(href, label, doc.url)
    // 正文是图片的页面（价目表截图等）：记下图片地址，供人工查看
    if (out.pages.at(-1).text.length < 1500) {
      const pics = [...raw.matchAll(/<img\b[^>]*?\bsrc=["']([^"']+)["']/gi)].map((m) => m[1]).filter((x) => !/logo|icon|\.svg|^data:/i.test(x))
      if (pics.length && rank(doc.url)) out.images.push({ page: doc.url, src: [...new Set(pics)].slice(0, 12).map((x) => new URL(decode(x), doc.url).href) })
    }
  }
  await take(home)
  try {
    for (const [, loc] of utf8((await get(new URL('/sitemap.xml', home.url).href)).bytes).matchAll(/<loc>\s*([^<\s]+)/g)) {
      if (!/\.xml$/i.test(loc)) add(loc, '', home.url)
      else if (new URL(loc).hostname.replace(/^www\./, '') === site && /page/i.test(loc)) for (const [, x] of utf8((await get(loc)).bytes).matchAll(/<loc>\s*([^<\s]+)/g)) add(x, '', home.url)
    }
  } catch { /* 没有站点地图 */ }
  let pdfs = 0
  const read = {}
  const worth = (q) => q.score - ((read[q.topic] ?? 0) >= PER_TOPIC ? 20 : 0)
  while (queue.length && out.pages.length < MAX_PAGES) {
    queue.sort((a, b) => worth(b) - worth(a))
    const next = queue.shift()
    if (next.pdf && pdfs++ >= MAX_PDFS) continue
    read[next.topic] = (read[next.topic] ?? 0) + 1
    await sleep(1000)
    try { await take(await getPage(next.url)) } catch (e) { out.errors.push(`${next.url} ${e.message}`) }
    if (out.errors.length > 8 && out.pages.length < 3) break
  }
  // 每页都重复的导航和页脚只留第一次
  const lines = {}
  for (const p of out.pages) for (const x of new Set(p.text.split('\n'))) lines[x] = (lines[x] ?? 0) + 1
  out.pages.slice(1).forEach((p) => (p.text = p.text.split('\n').filter((x) => lines[x] < Math.max(4, out.pages.length / 2)).join('\n')))
  return out
}

const render = process.argv.includes('--render')
if (render) {
  const { default: puppeteer } = await import('puppeteer-core')
  browser = await puppeteer.launch({ executablePath: 'D:/Program/CentBrowser/chrome.exe', headless: true, args: ['--no-first-run'] })
}
const more = process.argv.includes('--more')
const only = process.argv.slice(2).filter((x) => /^\d+$/.test(x)).map(Number)
const { schools } = await readJson(path('src/data/schools.json'))
await mkdir(path('data/cache/sites'), { recursive: true })
const todo = []
for (const s of schools) {
  if (only.length && !only.includes(s.id)) continue
  const have = existsSync(path(`data/cache/sites/${s.id}.json`)) ? await readJson(path(`data/cache/sites/${s.id}.json`)) : null
  if (more) todo.push(s)
  else if (render ? have && have.pages.reduce((a, p) => a + p.text.length, 0) < 3000 : !have) todo.push(s)
}
console.log(`待抓 ${todo.length} 所`)
await Promise.all(Array.from({ length: +(process.env.SITES_WORKERS ?? 3) }, async () => {
  for (let s; (s = todo.shift()); ) {
    const r = await crawl(s).catch((e) => ({ id: s.id, name: s.name, website: s.website, retrieved: today(), pages: [], errors: [e.message] }))
    const file = path(`data/cache/sites/${s.id}.json`)
    const old = more && existsSync(file) ? (await readJson(file)).pages : []
    const news = new Set(r.pages.map((p) => p.url + p.text))
    const fresh = r.pages.filter((p) => !old.some((q) => q.url === p.url)).length
    r.pages.push(...old.filter((p) => !news.has(p.url + p.text)))
    await writeJson(file, r)
    if (more) console.log(`  ${s.id} 新页面 ${fresh}`)
    console.log(`${s.id} ${s.name}: ${r.pages.length} 页 ${r.pages.reduce((a, p) => a + p.text.length, 0)} 字${r.errors.length ? `，失败 ${r.errors.length}（${r.errors[0].slice(0, 110)}）` : ''}`)
  }
}))
await browser?.close()
