// 读取学校 Facebook 公共主页上的公开点评：node scripts/feedback/facebook.mjs
// 用法和限制同 collect-feedback.mjs：用户自己的浏览器、一个窗口、只读；遇到验证立即停。只读公共主页，不进小组，不读个人主页，不保存评论者姓名。
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import puppeteer from 'puppeteer-core'
import { path } from '../config.mjs'
const file = path('data/cache/feedback/facebook.json')
const db = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}
const schools = JSON.parse(readFileSync(path('src/data/schools.json'), 'utf8')).schools
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), pause = () => wait(3000 + Math.random() * 3000)
const browser = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 60000, targetFilter: (t) => t.type() !== 'page' || t.url() === '' || t.url().startsWith('about:blank') || t.url().startsWith('https://www.facebook.com/') })
const cdp = await browser.target().createCDPSession()
const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank', newWindow: true, width: 1200, height: 900 })
const p = await (await browser.waitForTarget((t) => t._targetId === targetId, { timeout: 10000 })).page()
const go = async (u, ready) => {
  await p.goto(u, { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {})
  await p.waitForFunction(ready, { timeout: 12000, polling: 400 }).catch(() => {}); await wait(1200)
  const s = await p.evaluate(() => location.href + ' ' + document.title + ' ' + (document.body?.innerText ?? '').slice(0, 500))
  if (/checkpoint|captcha|\/login|暂时被禁|你暂时无法|temporarily blocked|确认你是真人/i.test(s)) throw Object.assign(new Error('需要用户处理，已停止：' + s.slice(0, 160)), { stop: true })
}
const words = (n) => n.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
try {
  for (const s of schools) {
    if (db[s.id] && !db[s.id].error) continue
    const name = s.name.replace(/ - Te Kura.*$/, '')
    try {
      await go('https://www.facebook.com/search/pages/?q=' + encodeURIComponent(name + ' Auckland'), () => document.querySelector('[role=feed] a[href]'))
      const cards = await p.evaluate(() => [...document.querySelectorAll('[role=article],[role=feed]>div')].map((a) => ({ t: a.innerText.replace(/\s+/g, ' ').slice(0, 220), u: [...a.querySelectorAll('a[href]')].map((x) => x.href).find((h) => /facebook\.com\/(profile\.php\?id=\d+|[^/?]+\/?(\?|$))/.test(h)) })).filter((x) => x.t && x.u))
      // 校名必须从头完整对上（允许中间多出 Primary、Normal 等），否则 Orewa College 会配到 Orewa 的露营地
      const full = words(name), kind = /(school|college|intermediate)$/.exec(full)?.[0] ?? '', core = full.replace(/ ?(primary|high|normal|catholic)?( school| college)$/, '')
      const same = new RegExp(`^(${full}|${core}( primary| normal| catholic| high)* ${kind || 'school'})\\b`)
      // 校名要对得上，且显示在新西兰
      const hit = cards.filter((c) => same.test(words(c.t)) && /New Zealand|新西兰|奥克兰|奧克蘭|Auckland/i.test(c.t)).filter((c, i, v) => v.findIndex((x) => x.u.split('&')[0] === c.u.split('&')[0]) === i)
      const rated = hit.find((c) => /点评|% 推荐|reviews?|% recommend/i.test(c.t))
      const out = { cards: hit.slice(0, 3).map((c) => c.t), reviews: [] }
      if (rated) {
        const id = /id=(\d+)/.exec(rated.u)?.[1]
        out.page = rated.t; out.url = id ? `https://www.facebook.com/profile.php?id=${id}&sk=reviews` : rated.u.split('?')[0].replace(/\/$/, '') + '/reviews'
        await pause(); await go(out.url, () => /条点评|推荐了|reviews?/i.test(document.querySelector('[role=main]')?.innerText ?? ''))
        let last = 0
        for (let i = 0; i < 6; i++) { const h = await p.evaluate(() => { scrollTo(0, document.body.scrollHeight); return document.body.scrollHeight }); if (h === last) break; last = h; await wait(2000) }
        await p.evaluate(() => [...document.querySelectorAll('[role=main] [role=button]')].filter((b) => /^(展开|See more)$/.test(b.innerText.trim())).slice(0, 30).forEach((b) => b.click())); await wait(600)
        const text = await p.evaluate(() => document.querySelector('[role=main]')?.innerText ?? '')
        out.declared = /(\d+) 条点评/.exec(text)?.[1] ?? null
        const m = [...text.matchAll(/(不推荐|推荐了|recommends|doesn't recommend) [^\n]*\n+[^\n]*?(20\d\d)年(\d+)月/g)]
        out.reviews = m.map((x, i) => ({ positive: !/不推荐|doesn't/.test(x[1]), date: `${x[2]}-${x[3].padStart(2, '0')}`, text: text.slice(x.index + x[0].length, m[i + 1]?.index ?? undefined).split('写评论…')[0].split('\n').slice(1).filter((l) => l.trim() && !/^(\d{4}年|·|.*查看帖子|\d+ 分|赞|评论|分享)/.test(l.trim())).join(' ').trim().slice(0, 1500) }))
      }
      db[s.id] = { name: s.name, ...out }
    } catch (e) { if (e.stop) throw e; db[s.id] = { name: s.name, error: e.message.slice(0, 120) } }
    writeFileSync(file, JSON.stringify(db, null, 1)); await pause()
  }
} catch (e) { console.log(e.message) } finally { await p.close().catch(() => {}); browser.disconnect() }
const v = Object.values(db)
console.log('学校', v.length, '/', schools.length, '有点评的主页', v.filter((x) => x.url).length, '读到', v.reduce((a, x) => a + (x.reviews?.length ?? 0), 0), '其中 2021 年后', v.reduce((a, x) => a + (x.reviews ?? []).filter((r) => r.date >= '2021').length, 0), '出错', v.filter((x) => x.error).length)
process.exit(0)
