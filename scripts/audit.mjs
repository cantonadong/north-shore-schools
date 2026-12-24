// 独立核验：直接对照官网，故意不使用 ero-parse.mjs 的解析逻辑。用法：npm run data:audit
import { readFileSync as r } from 'node:fs'
const R = new URL('../', import.meta.url)
const site = JSON.parse(r(new URL('src/data/schools.json', R), 'utf8')).schools
const ids = new Set(site.map((s) => s.id))
const M = ['January','February','March','April','May','June','July','August','September','October','November','December']

// 1. 收录范围
const url = 'https://catalogue.data.govt.nz/api/3/action/datastore_search?resource_id=4b292323-9fcc-41f8-814b-3c7b19cf14b3&limit=5000'
const all = (await (await fetch(url)).json()).result.records
const near = all.filter((x) => +x.Latitude > -36.84 && +x.Latitude < -36.55 && +x.Longitude > 174.58 && +x.Longitude < 174.85)
console.log('== 附近但未收录的学校（按坐标，不按行政区）')
for (const x of near.filter((x) => !ids.has(x.School_Id))) console.log(' ', x.School_Id, x.Org_Name, '|', x.Status, '|', x.Authority, '|', x.Territorial_Authority, '|', x.Add1_Suburb, x.Latitude, x.Longitude)
console.log('== 已收录但坐标在框外'); for (const s of site) if (!near.some((x) => x.School_Id === s.id)) console.log(' ', s.id, s.name, s.lat, s.lng)

// 2. 逐字段对照官方目录
const pick = { name: 'Org_Name', roll: 'Total', eqi: 'EQi_Index', board: 'Territorial_Authority', type: 'Org_Type' }
console.log('== 目录字段', Object.keys(all[0]).join(','))
let diff = 0
for (const s of site) {
  const x = all.find((a) => a.School_Id === s.id)
  if (!x) { console.log('目录中找不到', s.id); continue }
  for (const [k, f] of Object.entries(pick)) {
    if (!(f in x)) continue
    const a = String(s[k]), b = String(x[f]).replace(/ Local Board Area$/, '')
    if (a !== b) { diff++; console.log('  差异', s.id, s.name, k, a, '≠', b) }
  }
}
console.log('字段差异', diff)

// 3. ERO 官网最新报告日期 + 无档位学校的全文量词检索
const strip = (h) => h.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#xA0;|\u200b/g, ' ').replace(/&#39;|&#x27;|’/g, "'").replace(/\s+/g, ' ')
const ACH = /[^.]*\b(?:almost all|most|majority|less than (?:half|a third))\b[^.]*\b(?:reading|writing|math\w*|curriculum|expect\w*|attend\w*)\b[^.]*\./gi
const queue = [...site], late = [], hits = [], fail = []
await Promise.all(Array.from({ length: 5 }, async () => {
  while (queue.length) {
    const s = queue.shift()
    try {
      let res = await fetch(`https://www.ero.govt.nz/institution/${s.id}/x`)
      if (!res.ok) { await new Promise((q) => setTimeout(q, 2500)); res = await fetch(`https://www.ero.govt.nz/institution/${s.id}/x`) }
      if (!res.ok) throw new Error(res.status)
      const html = await res.text(), t = strip(html)
      const dates = [...t.matchAll(new RegExp(`(?:Report\\W{0,4}(${M.join('|')}) (20\\d\\d))|(?:- (${M.join('|')}) (20\\d\\d) )`, 'g'))]
        .map((m) => `${m[2] ?? m[4]}-${String(M.indexOf(m[1] ?? m[3]) + 1).padStart(2, '0')}`).sort()
      const top = dates.at(-1), ours = s.ero?.latest?.date?.slice(0, 7)
      if (top !== ours) late.push(`${s.id} ${s.name}: 官网最新 ${top}，本站 ${ours}`)
      if (!s.bands) {
        const links = [...new Set([...html.matchAll(/href="([^"]*reportId=[^"]*)"/g)].map((m) => m[1].replace(/&amp;/g, '&')))]
        const pages = [['主页', t]]
        for (const l of links) { const q = await fetch(new URL(l, 'https://www.ero.govt.nz')); pages.push([l, strip(await q.text())]) }
        for (const [l, p] of pages) {
          const d = (new RegExp(`(?:Report|on)\\W{0,4}(?:\\d+ )?(${M.join('|')}) (20\\d\\d)`).exec(p) ?? []).slice(1).join(' ')
          for (const m of [...p.matchAll(ACH)].slice(0, 6)) hits.push(`${s.id} ${s.name} [${l.slice(-60)} ${d}] ${m[0].trim().slice(-300)}`)
        }
      }
    } catch (e) { fail.push(`${s.id} ${e.message}`) }
  }
}))
console.log('== 报告日期不一致', late.length); late.forEach((x) => console.log(' ', x))
console.log('== 无档位学校中含量词的句子', hits.length); [...new Set(hits)].forEach((x) => console.log(' ', x))
console.log('== 抓取失败', fail)
