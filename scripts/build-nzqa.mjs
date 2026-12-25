// NZQA 公开的每校数据（信息公开答复附带的 Excel）→ data/sources/nzqa.json。用法：npm run data:nzqa
// 三份文件自动下载到 data/inbox/；每年有新答复时改下面的网址，见 UPDATE.md 第 12 步
import { existsSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import { path, readJson, today, writeJson } from './config.mjs'
import { openXlsx } from './xlsx.mjs'

const BASE = 'https://www2.nzqa.govt.nz/assets/About-us/Official-releases/2026/'
const FILES = {
  senior: 'OC02294-PRS-6510-OIA-NCEA-L3-UE-and-Scholarship-v1.0.xlsx',
  litnum: 'OC02279-PR-PRS-6442-LitNum-CAAs-Output-v2.0.xlsx',
}
const book = {}
for (const [k, name] of Object.entries(FILES)) {
  const file = path('data/inbox', name)
  if (!existsSync(file)) {
    const r = await fetch(BASE + name)
    if (!r.ok) throw new Error(`下载失败 ${r.status}：${BASE + name}`)
    await writeFile(file, new Uint8Array(await r.arrayBuffer()))
  }
  book[k] = openXlsx(file)
}
const ids = new Set((await readJson(path('data/sources/directory.json'))).records.map((r) => r.School_Id))
const { schools: rolls } = await readJson(path('data/sources/rolls.json'))

/** 按表头文字取列，表头变了就中止 */
function* table(b, sheet, columns) {
  let cols
  for (const row of b.rows(sheet)) {
    if (!cols) {
      const at = Object.fromEntries(Object.entries(row).map(([c, h]) => [h.trim(), c]))
      cols = columns.map((h) => { if (!at[h]) throw new Error(`${sheet} 缺少列 ${h}`); return at[h] })
    } else yield cols.map((c) => row[c])
  }
}
const schools = {}
const put = (id, key, point) => ((schools[id] ??= {})[key] ??= []).push(point)
const percent = (v) => Math.round(1000 * v) / 10
// 人数太少时官方隐去比例（单元格不是数字），跳过
for (const [id, year, rate, n] of table(book.senior, '1 UE', ['School ID', 'Academic Year', 'Cumulative Year Attainment Rate', 'Total Student Count']))
  if (ids.has(+id) && rate !== undefined && Number.isFinite(+rate)) put(+id, 'ueY13', { year: +year, value: percent(+rate), cohort: +n })
// 优异率的分母是拿到 3 级证书的人数（用小学校的人数反算核对过）
for (const [id, year, rate, n] of table(book.senior, '2 NCEA L3 excellence', ['School ID', 'Academic Year', 'Cumulative Year Attainment Rate - Excellence Endorsement', 'Cumulative Year Attainment']))
  if (ids.has(+id) && rate !== undefined && Number.isFinite(+rate)) put(+id, 'excellence', { year: +year, value: percent(+rate), cohort: +n })
// 两列互不包含，合计才是奖学金总数（与 NZQA 2024 年分科 PDF 核对过）。按当年 7 月 13 年级人数折算成每百人
for (const [id, year, top, rest] of table(book.senior, '3 Scholarship', ['School ID', 'Academic Year', 'Outstanding Scholarship Count', 'Scholarship Count'])) {
  const y13 = rolls[id]?.y13?.[year]
  if (ids.has(+id) && y13) put(+id, 'scholarship', { year: +year, value: Math.round((1000 * (+top + +rest)) / y13) / 10, cohort: y13, count: +top + +rest, top: +top })
}
// 阅读、写作、数学三项合并：通过人次 ÷ 参考人次。只算英文课程（NZC）的考试
const sums = {}
for (const [year, id, curriculum, part, n, ok] of table(book.litnum, 'CCA Split', ['Academic Year', 'Provider ID', 'Curriculum', 'SubType', 'Assessed Entries', 'Achieved Entries'])) {
  if (!ids.has(+id) || curriculum !== 'NZC') continue
  const x = (sums[`${id}/${year}`] ??= { n: 0, ok: 0, parts: {} })
  if (x.parts[part] !== undefined) throw new Error(`${id}/${year}/${part} 重复`)
  x.n += +n; x.ok += +ok; x.parts[part] = percent(+ok / +n)
}
for (const [k, x] of Object.entries(sums)) {
  const [id, year] = k.split('/').map(Number)
  if (Object.keys(x.parts).length === 3) put(id, 'litnum', { year, value: percent(x.ok / x.n), cohort: Math.round(x.n / 3), parts: x.parts })
}
for (const s of Object.values(schools)) for (const v of Object.values(s)) v.sort((a, b) => a.year - b.year)
await writeJson(path('data/sources/nzqa.json'), { retrieved: today(), urls: { senior: BASE + FILES.senior, litnum: BASE + FILES.litnum }, schools })
const count = (k) => Object.values(schools).filter((s) => s[k]).length
console.log(`NZQA 每校数据：UE ${count('ueY13')} 所，优异率 ${count('excellence')}，奖学金 ${count('scholarship')}，读写算统考 ${count('litnum')}`)
