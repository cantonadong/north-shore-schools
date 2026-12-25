// 收集网友反馈的原始帖子：node scripts/collect-feedback.mjs xhs|reddit
// 小红书用 tools/reader 无头单页读取（2026-12-25 试过 3 页并行，马上出现“安全限制”，不要并行），只借用 9222 端口上已登录 CentBrowser 的登录状态；Reddit 仍在用户窗口里读。只读，不点赞、不评论。
// 不加载图片和视频，内容出现就读；每读一页都存盘，可随时中断续跑，出错的学校下次重试。
// 遇到验证、限流或封锁立即停止并提示用户处理。Reddit 不要改成无头：它会直接拒绝（2026-12-25 试过），伪装属于绕过，不做。
// 原文只放在 data/cache/（不进仓库），归类后按 docs/codex/11-feedback-tag.md 汇总到 data/manual/feedback.json。
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import puppeteer from 'puppeteer-core'
import { openReader } from '../tools/reader/index.mjs'
import { path } from './config.mjs'

const site = process.argv[2]
const SITES = {
  xhs: {
    // 综合话题：小学常在这类帖子里被一起提到
    topics: ['奥克兰北岸小学', '奥克兰北岸 公立小学 推荐', '北岸小学 怎么选', '奥克兰北岸 初中 推荐', '奥克兰北岸 学区 选校', '奥克兰 天主教小学 北岸', 'Albany 小学 奥克兰', 'Takapuna 小学 奥克兰', 'Glenfield Birkenhead 小学', 'Orewa Silverdale 小学 奥克兰', 'Hobsonville 小学 奥克兰', '奥克兰北岸 插班 小学 体验'],
    host: 'www.xiaohongshu.com', headless: true, workers: 1, gap: [4000, 12000], searchGap: [5000, 15000], ready: 'section.note-item',
    topicSearch: (q) => `https://www.xiaohongshu.com/search_result?keyword=${encodeURIComponent(q)}`,
    search: (n) => `https://www.xiaohongshu.com/search_result?keyword=${encodeURIComponent(n + ' 奥克兰')}`,
    links: () => [...document.querySelectorAll('section.note-item')].map((n) => ({ t: n.innerText.replace(/\s+/g, ' '), u: n.querySelector('a[href*="xsec_token"]')?.href })).filter((x) => x.u),
    limit: (big) => (big ? 6 : 3), key: (u) => u.split('?')[0].replace('/search_result/', '/explore/'),
    postReady: () => document.querySelector('#detail-title, #detail-desc') && (document.querySelector('.comment-item, .no-comments, .end-container')),
    post: () => {
      const tx = (e) => (e?.innerText ?? '').trim()
      const total = Number(/共\s*(\d+)\s*条评论/.exec(tx(document.querySelector('.comments-container')))?.[1] ?? 0)
      return { title: tx(document.querySelector('#detail-title')), body: tx(document.querySelector('#detail-desc')).slice(0, 3000), date: tx(document.querySelector('.bottom-container .date')), declared: total,
        comments: [...document.querySelectorAll('.comment-item')].slice(0, 40).map((c) => ({ text: tx(c.querySelector('.content')).slice(0, 500), date: tx(c.querySelector('.date')) })).filter((c) => c.text) }
    },
  },
  reddit: {
    topics: ['north shore auckland best primary school', 'north shore auckland intermediate school recommendation', 'north shore auckland school zone advice kids', 'moving to north shore auckland schools family', 'north shore private or public school', 'albany auckland schools', 'browns bay OR torbay OR "long bay" school kids', 'takapuna OR devonport OR milford school kids', 'glenfield OR birkenhead OR northcote school kids', 'orewa OR whangaparaoa OR silverdale school kids', 'hobsonville school kids'],
    host: 'www.reddit.com', workers: 1, gap: [600, 1400], ready: 'a[href*="/comments/"]',
    topicSearch: (q) => `https://www.reddit.com/search/?q=${encodeURIComponent(q)}&type=posts`,
    search: (n) => `https://www.reddit.com/search/?q=${encodeURIComponent(`"${n}" (auckland OR "north shore")`)}&type=posts`,
    links: () => [...document.querySelectorAll('a[href*="/comments/"]')].map((a) => ({ t: a.innerText.replace(/\s+/g, ' '), u: new URL(a.getAttribute('href'), location.origin).href.split('?')[0].replace(/(\/comments\/[^/]+\/[^/]*\/).*/, '$1') })).filter((x) => /\/r\/(auckland|newzealand|nz|NZTeachers|askanz)\//i.test(x.u)),
    limit: (big) => (big ? 8 : 4), key: (u) => u.split('?')[0],
    postReady: () => { const p = document.querySelector('shreddit-post'); return p && (p.getAttribute('comment-count') === '0' || document.querySelector('shreddit-comment')) },
    post: () => {
      const tx = (e) => (e?.innerText ?? '').trim()
      const post = document.querySelector('shreddit-post')
      return { title: post?.getAttribute('post-title') ?? '', body: tx(post?.querySelector('[slot="text-body"]')).slice(0, 3000), date: post?.getAttribute('created-timestamp') ?? '', declared: Number(post?.getAttribute('comment-count') ?? 0),
        comments: [...document.querySelectorAll('shreddit-comment')].slice(0, 100).map((c) => ({ text: tx([...c.querySelectorAll('[slot="comment"], [id$="-rtjson-content"]')].find((e) => e.closest('shreddit-comment') === c)).slice(0, 900), date: c.getAttribute('created') ?? '' })).filter((c) => c.text) }
    },
  },
}
const S = SITES[site]
if (!S) { console.error('用法：node scripts/collect-feedback.mjs xhs|reddit'); process.exit(1) }
const file = path(`data/cache/feedback/${site}.json`)
mkdirSync(path('data/cache/feedback'), { recursive: true })
const db = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { done: {}, items: {} }
for (const [k, x] of Object.entries(db.items)) if (x.pending) delete db.items[k]
const save = () => writeFileSync(file, JSON.stringify(db, null, 1))
const schools = JSON.parse(readFileSync(path('src/data/schools.json'), 'utf8')).schools.filter((s) => s.stage !== 'specialist')
schools.sort((a, b) => (b.years?.[1] ?? 0) - (a.years?.[1] ?? 0) || (b.roll ?? 0) - (a.roll ?? 0))
const core = (n) => n.replace(/ (High School|School|College|Primary School|Primary)$/, '').toLowerCase()
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const pause = ([a, b] = S.gap) => wait(a + Math.random() * (b - a))

const queue = [...S.topics.map((q) => ({ id: 't:' + q, name: q, topic: true })), ...schools].filter((s) => !db.done[s.id] || db.done[s.id].error)
let halt = null
function report() {
  if (halt) console.log(site, halt.message)
  save()
  const v = Object.values(db.items)
  console.log(site, halt ? '中途停止' : '全部完成', '学校', Object.keys(db.done).length, '帖子', v.length, '评论', v.reduce((a, x) => a + x.comments.length, 0), '不完整', v.filter((x) => x.incomplete).length, '空帖', v.filter((x) => !x.title && !x.body).length, '出错学校', Object.entries(db.done).filter(([, x]) => x.error).map(([k]) => k).join() || '无')
  process.exit(halt ? 2 : 0)
}
const linksFor = (s, name, raw) => {
  const seen = new Set()
  const links = raw.filter((x) => !seen.has(S.key(x.u)) && seen.add(S.key(x.u)))
  if (site === 'xhs' && !s.topic) links.sort((a, b) => Number(b.t.toLowerCase().includes(core(name))) - Number(a.t.toLowerCase().includes(core(name))))
  return { found: links.length, pick: links.slice(0, s.topic ? 10 : S.limit((s.years?.[1] ?? 0) > 6)) }
}
if (S.headless) {
  const reader = await openReader({ domains: [S.host.replace(/^www\./, '')], concurrency: S.workers, gapMs: [0, 0] })
  // 看完搜索页或帖子后停一会儿，再打开下一页
  let rest = [0, 0], fails = 0
  // 页内函数要自包含：内容出现就读，最多等 ms 毫秒
  const recipe = (ready, extract, ms) => ({
    ready: new Function(`globalThis.__t ??= Date.now(); return !!(${ready})() || Date.now() - globalThis.__t > ${ms}`),
    extract: new Function(`return { url: location.href, page: document.title, value: (${extract})() }`),
  })
  const read = async (url, rec) => {
    // 在读取之外等：读取器的 30 秒时限会把它自己的间隔也算进去
    await pause(rest)
    const x = await reader.read(url, rec)
    if (/\/(login|website-login|captcha|404)/.test(new URL(x.url).pathname) || /安全限制|安全验证|访问频繁|账号异常/.test(x.page)) throw Object.assign(new Error('需要用户处理，已停止：' + x.page + ' ' + new URL(x.url).pathname), { stop: true })
    fails = 0; rest = rec === search ? S.searchGap : S.gap
    return x.value
  }
  const search = recipe(`() => document.querySelector(${JSON.stringify(S.ready)})`, S.links, 10000), post = recipe(S.postReady, S.post, 7000)
  await Promise.all(Array.from({ length: S.workers }, async () => {
    while (queue.length && !halt) {
      const s = queue.shift(), name = s.name.replace(/ - Te Kura.*$/, '')
      try {
        const { found, pick } = linksFor(s, name, await read(s.topic ? S.topicSearch(name) : S.search(name), search))
        // 小红书搜什么都会给出结果；0 条说明页面没加载出来，记为失败，下次重试
        if (!found) throw new Error('搜索页没有加载出结果')
        let opened = 0
        for (const x of pick) {
          if (halt) return
          const key = S.key(x.u)
          if (db.items[key]) { if (!db.items[key].for.includes(s.id)) db.items[key].for.push(s.id); continue }
          const slot = (db.items[key] = { pending: true, comments: [], for: [s.id] })
          try {
            const it = await read(x.u, post)
            if (!it.title && !it.body) throw new Error('帖子没有内容')
            db.items[key] = { ...it, for: slot.for, ...(it.declared > 0 && !it.comments.length ? { incomplete: true } : {}) }
          } catch (e) { delete db.items[key]; throw e }
          opened++; save()
        }
        db.done[s.id] = { found, opened }; save()
        console.log(new Date().toLocaleTimeString('sv'), name, '搜到', found, '新读', opened, '还剩', queue.length)
      } catch (e) {
        if (e.stop || e.name === 'BlockedError') { halt ??= e; return }
        db.done[s.id] = { error: e.message.slice(0, 120) }; save()
        console.log(name, e.message)
        if (++fails >= 3) { halt ??= new Error('连续 3 次读取失败，已停止'); return }
      }
    }
  }))
  console.log(reader.stats()); await reader.close().catch(() => {}); report()
}
const browser = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 60000, targetFilter: (t) => t.type() !== 'page' || t.url() === '' || t.url().startsWith('about:blank') || t.url().startsWith(`https://${S.host}/`) })
const cdp = await browser.target().createCDPSession()
async function worker() {
// 单独开窗，避免后台标签页被降速
const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank', newWindow: true, width: 1200, height: 900 })
const target = await browser.waitForTarget((t) => t._targetId === targetId, { timeout: 10000 })
const p = await target.page()
await p.setRequestInterception(true)
p.on('request', (q) => (['image', 'media', 'font'].includes(q.resourceType()) ? q.abort() : q.continue()).catch(() => {}))
const check = async () => {
  const s = await p.evaluate(() => document.title + ' ' + location.href + ' ' + (document.body?.innerText ?? '').slice(0, 600))
  if (/captcha|安全验证|安全限制|访问频繁|操作频繁|账号异常|you've been blocked|blocked by network|too many requests|prove your humanity/i.test(s)) throw Object.assign(new Error('需要用户处理，已停止：' + s.slice(0, 160)), { stop: true })
}
try {
  while (queue.length && !halt) {
    const s = queue.shift()
    const name = s.name.replace(/ - Te Kura.*$/, '')
    try {
      await p.goto(s.topic ? S.topicSearch(name) : S.search(name), { waitUntil: 'domcontentloaded', timeout: 30000 })
      await p.waitForSelector(S.ready, { timeout: 10000 }).catch(() => {}); await wait(700); await check()
      const { found, pick } = linksFor(s, name, await p.evaluate(S.links))
      let opened = 0
      for (const x of pick) {
        const key = S.key(x.u)
        if (db.items[key]) { if (!db.items[key].for.includes(s.id)) db.items[key].for.push(s.id); continue }
        // 先占位，避免两个窗口同时读同一帖
        const slot = (db.items[key] = { pending: true, comments: [], for: [s.id] })
        await pause()
        if (halt) { delete db.items[key]; return }
        try {
        await p.goto(x.u, { waitUntil: 'domcontentloaded', timeout: 30000 })
        await p.waitForFunction(S.postReady, { timeout: 7000, polling: 250 }).catch(() => {}); await wait(400); await check()
        const it = await p.evaluate(S.post)
        // 标注有评论却一条没读到：记下来，不当作"没有评论"
        db.items[key] = { ...it, for: slot.for, ...(it.declared > 0 && !it.comments.length ? { incomplete: true } : {}) }
        } catch (e) { delete db.items[key]; throw e }
        opened++; save()
      }
      db.done[s.id] = { found, opened }; save()
      await pause()
    } catch (e) { if (e.stop) throw e; db.done[s.id] = { error: e.message.slice(0, 120) }; save(); await wait(4000) }
  }
} catch (e) { halt ??= e } finally { await p.close().catch(() => {}) }
}
await Promise.all(Array.from({ length: S.workers }, worker))
browser.disconnect(); report()
