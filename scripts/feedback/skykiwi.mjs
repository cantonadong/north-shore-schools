// 读取天维网论坛的指定帖子：node scripts/feedback/skykiwi.mjs <tid> <tid> ...
// 在用户自己的浏览器里开一个窗口正常打开；只读。出现真人验证立即停，请用户处理，不要绕过。
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import puppeteer from 'puppeteer-core'
import { path } from '../config.mjs'

const file = path('data/cache/feedback/skykiwi.json')
const db = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { items: {} }
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const browser = await puppeteer.connect({
  browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 60000,
  targetFilter: (t) => t.type() !== 'page' || t.url() === '' || t.url().startsWith('about:blank') || t.url().startsWith('https://bbs.skykiwi.com/'),
})
const cdp = await browser.target().createCDPSession()
const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank', newWindow: true, width: 1200, height: 900 })
const p = await (await browser.waitForTarget((t) => t._targetId === targetId, { timeout: 10000 })).page()
try {
  for (const tid of process.argv.slice(2)) {
    const url = `https://bbs.skykiwi.com/forum.php?mod=viewthread&tid=${tid}`
    if (db.items[url]) continue
    await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {})
    await p.waitForSelector('[id^="postmessage_"]', { timeout: 15000 }).catch(() => {})
    await wait(1500)
    const x = await p.evaluate(() => {
      const posts = [...document.querySelectorAll('[id^="postmessage_"]')].map((e) => {
        const id = e.id.replace('postmessage_', '')
        const c = e.cloneNode(true)
        // 去掉引用别人的话和编辑记录
        c.querySelectorAll('.quote, blockquote, .pstatus, script, style').forEach((q) => q.remove())
        const when = document.querySelector(`#authorposton${id}`)
        const m = /(20\d\d)-(\d+)-(\d+)/.exec((when?.innerText ?? '') + ' ' + (when?.querySelector('[title]')?.title ?? ''))
        return { text: c.textContent.replace(/\s+/g, ' ').trim().slice(0, 1500), date: m ? `${m[1]}-${m[2].padStart(2, '0')}` : '' }
      })
      return { title: document.querySelector('#thread_subject')?.innerText ?? document.title, posts, head: document.body.innerText.replace(/\s+/g, ' ').slice(0, 200), pages: document.querySelectorAll('.pg a').length }
    })
    if (!x.posts.length) {
      console.log(tid, '没有读到帖子：', x.head)
      if (/验证|captcha|human|security check|checking your browser/i.test(x.head)) { console.log('需要用户处理，已停止'); break }
      continue
    }
    db.items[url] = { title: x.title, body: x.posts[0].text, date: x.posts[0].date, for: [], comments: x.posts.slice(1).filter((c) => c.text) }
    writeFileSync(file, JSON.stringify(db, null, 1))
    console.log(tid, x.title, x.posts[0].date, '回复', x.posts.length - 1, '分页链接', x.pages)
    await wait(3000 + Math.random() * 3000)
  }
} finally {
  await p.close().catch(() => {})
  browser.disconnect()
}
process.exit(0)
