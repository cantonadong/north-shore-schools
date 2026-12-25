// SchoolParrot 主题双份核对：node scripts/feedback/parrot-agree.mjs <工作目录>
// 第一份 tag-p1、tag-p2（加 extra-themes.json 补标的主题），第二份 cl-p1..3，两份互相看不到答案。只保留两份一致的主题；同校重复发的评论只留一条。
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
const S = process.argv[2]
const J = (f) => JSON.parse(readFileSync(f, 'utf8').replace(/^\uFEFF/, ''))
const load = (dirs) => new Map(dirs.filter((d) => existsSync(`${S}/${d}/result.json`)).flatMap((d) => J(`${S}/${d}/result.json`).records).map((x) => [x.key, x]))
const A = load(['tag-p1', 'tag-p2'])
const B = load(['cl-p1', 'cl-p2', 'cl-p3'])
const more = J(`${S}/extra-themes.json`)
const items = J(`${S}/parrot/items.json`)
const bag = (s) => new Set(s.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2))
const same = (a, b) => {
  const [x, y] = [bag(a), bag(b)]
  const n = [...x].filter((w) => y.has(w)).length
  return Math.min(x.size, y.size) >= 12 && n / Math.min(x.size, y.size) > 0.85
}
const out = {}
const stat = { 只有一份: 0, 一致: 0, 正反相反: 0 }
for (const [i, x] of items.entries()) {
  const a = A.get(x.key)
  const b = B.get(x.key)
  if (!a || !b) throw new Error('缺少 ' + x.key)
  const dup = items.slice(0, i).find((y) => y.schoolId === x.schoolId && same(x.text, y.text) && !out[y.key].skip)
  if (dup) { console.log('重复', x.school, x.key, dup.key, '|', x.text.slice(0, 80), '|', dup.text.slice(0, 80)); out[x.key] = { skip: true }; continue }
  if (a.skip !== b.skip) console.log('跳过不一致', x.key, x.school, `星${x.stars}`, a.skip ? '第一份跳过' : '第二份跳过', '|', x.text.replace(/\s+/g, ' ').slice(0, 260))
  if (a.skip || b.skip) { out[x.key] = { skip: true }; continue }
  const first = { ...a.themes, ...more[x.key] }
  const themes = {}
  for (const k of new Set([...Object.keys(first), ...Object.keys(b.themes)])) {
    if (first[k] === b.themes[k]) { themes[k] = first[k]; stat.一致++ } else if (first[k] && b.themes[k]) stat.正反相反++
    else stat.只有一份++
  }
  out[x.key] = { skip: false, themes }
}
writeFileSync(`${S}/parrot-final.json`, JSON.stringify(out, null, 1))
console.log(stat, '保留', Object.values(out).filter((x) => !x.skip).length, '跳过', Object.values(out).filter((x) => x.skip).length)
