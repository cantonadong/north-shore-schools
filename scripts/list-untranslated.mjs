// 列出界面会显示、但还没有中文翻译的 ERO 英文原文 → data/cache/untranslated.json
import { path, readJson, writeJson } from './config.mjs'

const ero = (await readJson(path('data/sources/ero.json'))).schools
const bands = (await readJson(path('data/manual/ero-bands.json'), { records: [] })).records
const zh = await readJson(path('data/manual/zh.json'), {})
const all = new Set()
for (const s of Object.values(ero)) {
  for (const r of Object.values(s.ratings ?? {})) all.add(r.note)
  for (const t of Object.values(s.summary ?? {})) all.add(t)
}
for (const b of bands) for (const k of ['reading', 'writing', 'maths', 'attendance']) if (b[k]?.quote) all.add(b[k].quote)
const missing = [...all].filter((t) => t && !zh[t])
await writeJson(path('data/cache/untranslated.json'), missing)
console.log(`需翻译 ${missing.length} / 共 ${all.size} 条 → data/cache/untranslated.json`)
