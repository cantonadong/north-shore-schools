// 比对两个模型对同一批帖子的独立归类：node scripts/feedback/compare.mjs <工作目录> 目录A 目录B1,B2...
// 两边都有的记录写入 目录A/agreed.json（主题取交集），只有一边有的打印出来人工裁决
import { readFileSync, writeFileSync } from 'node:fs'
const [, , S, a, bs] = process.argv
const J = (f) => JSON.parse(readFileSync(f, 'utf8').replace(/^\uFEFF/, ''))
const th = new Map(J(`${S}/${a}/threads.json`).map((x) => [x.key, x]))
const names = Object.fromEntries(J('src/data/schools.json').schools.map((x) => [x.id, x.name]))
const id = (x) => `${x.key}|${x.who}|${x.schoolId}`
const text = (x, n) => {
  const t = th.get(x.key)
  const s = x.who === 'body' ? t.title + ' / ' + t.body : (t.comments.find((c) => c.i === +x.who)?.text ?? '!!原文缺失')
  return s.replace(/\s+/g, ' ').slice(0, n)
}
const A = new Map(J(`${S}/${a}/result.json`).records.map((x) => [id(x), x]))
const B = new Map(bs.split(',').flatMap((b) => J(`${S}/${b}/result.json`).records).map((x) => [id(x), x]))
const agreed = []
let diff = 0
for (const [k, x] of A) {
  const y = B.get(k)
  if (!y) continue
  const t = th.get(x.key)
  if (x.sentiment !== y.sentiment) {
    diff++
    console.log('正负不同', k, names[x.schoolId], x.sentiment, y.sentiment, '|', text(x, 300))
  }
  agreed.push({
    ref: k, schoolId: x.schoolId, site: t.site, url: t.url.split('?')[0], date: (x.date || y.date).slice(0, 7), role: x.role === y.role ? x.role : 'unknown',
    // 一正一反算中评；一边中评时取第二份判断
    sentiment: x.sentiment === y.sentiment ? x.sentiment : x.sentiment * y.sentiment < 0 ? 0 : y.sentiment,
    themes: Object.fromEntries(Object.entries(x.themes).filter(([q, n]) => y.themes[q] === n)),
  })
}
writeFileSync(`${S}/${a}/agreed.json`, JSON.stringify(agreed, null, 1))
console.log(`A ${A.size} B ${B.size} 一致 ${agreed.length} 正负不同 ${diff}`)
for (const [n, P, Q] of [['只有A', A, B], ['只有B', B, A]])
  for (const [k, x] of P) if (!Q.has(k)) console.log(`${n} ${k} ${names[x.schoolId]} s${x.sentiment} ${JSON.stringify(x.themes)} ${x.date} | ${text(x, 420)}`)
