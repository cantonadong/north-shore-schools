// 第 1 步：读取 SchoolParrot 学校页。用法：node scripts/feedback/parrot.mjs data/cache/feedback
// 用网站地图匹配学校页面，低速读取公开内容，存到临时目录（不进仓库）
import { readFileSync as r, writeFileSync as w, mkdirSync } from 'node:fs'
const D = process.argv[2] + '/parrot/'
mkdirSync(D, { recursive: true })
const schools = JSON.parse(r('src/data/schools.json', 'utf8')).schools
const get = async (u) => { const x = await fetch(u, { signal: AbortSignal.timeout(25000) }); if (!x.ok) throw new Error(x.status + ' ' + u); return x.text() }
const maps = await Promise.all([1, 2, 3, 4].map((i) => get(`https://www.schoolparrot.co.nz/sitemap_nz_${i}.xml`)))
const urls = [...new Set(maps.flatMap((m) => [...m.matchAll(/<loc>([^<]*\/schools\/[^<\/]*-\d+)<\/loc>/g)].map((x) => x[1])))]
console.log('学校页面', urls.length)
const slug = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’.]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const bare = (u) => u.split('/').pop().replace(/-\d+$/, '')
const digits = (s) => (s ?? '').replace(/\D/g, '').replace(/^64/, '0')
const jobs = schools.map((s) => {
  const k = slug(s.name), short = k.replace(/-(school|college|primary|intermediate|high|catholic)\b/g, '')
  const c = urls.filter((u) => { const b = bare(u); return b === k || b.startsWith(k + '-') || (short.length > 5 && b.startsWith(short + '-')) || b === short })
  return { s, c: c.slice(0, 6) }
})
const out = {}, log = []
const queue = [...jobs]
await Promise.all([1, 2, 3].map(async () => {
  while (queue.length) {
    const { s, c } = queue.shift()
    for (const u of c) {
      try {
        const h = await get(u)
        const ld = [...h.matchAll(/<script[^>]*ld\+json[^>]*>([\s\S]*?)<\/script>/g)].map((m) => { try { return JSON.parse(m[1]) } catch { return {} } }).find((x) => x['@type'] && x['@type'] !== 'BreadcrumbList') ?? {}
        // 电话或街道地址对得上才算同一所
        const street = slug((ld.address?.streetAddress ?? '')).split('-').slice(0, 2).join('-')
        const same = (digits(ld.telephone).slice(-7) && digits(ld.telephone).slice(-7) === digits(s.phone).slice(-7)) || (street.length > 4 && slug(s.address).includes(street))
        if (!same) { log.push(`不符 ${s.name} ${u} ${ld.telephone} ${ld.address?.streetAddress}`); continue }
        // 只取页面上公开可见的文字
        const text = h.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, '\u0001').replace(/&#x27;/g, "'").replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/(\s*\u0001\s*)+/g, ' | ')
        out[s.id] = { name: s.name, url: u, rating: ld.aggregateRating?.ratingValue ?? null, count: ld.aggregateRating?.reviewCount ?? 0, text: text.slice(text.search(/Share your experience/)) }
        break
      } catch (e) { log.push(`失败 ${s.name} ${e.message}`) }
      await new Promise((q) => setTimeout(q, 300))
    }
    if (!out[s.id]) log.push(`无匹配 ${s.id} ${s.name} 候选${c.length}`)
    await new Promise((q) => setTimeout(q, 300))
  }
}))
w(D + 'raw.json', JSON.stringify(out, null, 1))
const v = Object.values(out)
console.log('匹配', v.length, '有评论', v.filter((x) => x.count).length, '≥5条', v.filter((x) => x.count >= 5).length, '≥10条', v.filter((x) => x.count >= 10).length)
console.log(v.sort((a, b) => b.count - a.count).map((x) => `${x.name} ${x.rating}/${x.count}`).join('; '))
console.log(log.join('\n'))
