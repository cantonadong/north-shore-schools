// 教育部"每校历年在校人数"（xlsx，每年一张表）→ data/sources/rolls.json。用法：npm run data:rolls
// 输入：data/inbox/student-rolls-by-school.xlsx，由用户在浏览器下载（该站拒绝程序访问），见 UPDATE.md 第 9 步
import { existsSync, readFileSync } from 'node:fs'
import { strFromU8, unzipSync } from 'fflate'
import { path, readJson, today, writeJson } from './config.mjs'

const file = path('data/inbox/student-rolls-by-school.xlsx')
if (!existsSync(file)) throw new Error('缺少 data/inbox/student-rolls-by-school.xlsx，下载方法见 UPDATE.md 第 9 步')
const directory = (await readJson(path('data/sources/directory.json'))).records
const ids = new Set(directory.map((r) => r.School_Id))

const zip = unzipSync(readFileSync(file))
const xml = (name) => strFromU8(zip[name])
const decode = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&')
const strings = [...xml('xl/sharedStrings.xml').matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => decode([...m[1].matchAll(/<t[^>]*>([^<]*)<\/t>/g)].map((t) => t[1]).join('')))
const targets = Object.fromEntries([...xml('xl/_rels/workbook.xml.rels').matchAll(/<Relationship [^>]*>/g)].map(([r]) => [/ Id="([^"]+)"/.exec(r)[1], / Target="([^"]+)"/.exec(r)[1]]))

function* rowsOf(sheet) {
  for (const [, body = ''] of sheet.matchAll(/<row [^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g)) {
    const row = {}
    for (const [, col, attrs, cell = ''] of body.matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const v = /<v>([^<]*)<\/v>/.exec(cell)?.[1]
      if (v != null) row[col] = /t="s"/.test(attrs) ? strings[+v] : v
    }
    yield row
  }
}

const schools = {}
const sheets = [...xml('xl/workbook.xml').matchAll(/<sheet [^>]*>/g)].map(([s]) => [/ name="([^"]+)"/.exec(s)[1], / r:id="([^"]+)"/.exec(s)[1]]).filter(([name]) => /^20\d\d$/.test(name)).sort()
const last = +sheets.at(-1)[0]
for (const [name, rid] of sheets) {
  // 各年的列位置不同，一律按表头文字找列
  let cols = null
  for (const row of rowsOf(xml('xl/' + targets[rid]))) {
    if (!cols) {
      if (row.A?.trim() !== 'School ID') continue
      cols = Object.fromEntries(Object.entries(row).map(([c, h]) => [h.trim(), c]))
      if (!cols.Total || !cols['Year 1'] || !cols['Year 13']) throw new Error(`${name} 年的表头变了，已中止`)
      continue
    }
    const id = +row.A
    if (!ids.has(id)) continue
    const total = Number(row[cols.Total])
    if (!Number.isInteger(total)) throw new Error(`${name}/${id}: 总人数不是整数：${row[cols.Total]}`)
    const s = (schools[id] ??= { rolls: [] })
    s.rolls.push({ year: +name, value: total })
    if (+name !== last) continue
    const levels = Array.from({ length: 15 }, (_, i) => Number(row[cols[`Year ${i + 1}`]] ?? 0))
    const sum = levels.reduce((a, b) => a + b, 0)
    if (sum !== total) console.warn(`  ${id}: 各年级之和 ${sum} ≠ 总人数 ${total}`)
    // 14、15 年级是留级或成人学生，并入 13 年级
    s.levels = [...levels.slice(0, 12), levels[12] + levels[13] + levels[14]]
  }
  if (!cols) throw new Error(`${name} 年找不到表头，已中止`)
}
const absent = directory.filter((r) => !schools[r.School_Id])
if (absent.length) console.warn('文件里没有：' + absent.map((r) => `${r.School_Id} ${r.Org_Name}`).join(', '))
await writeJson(path('data/sources/rolls.json'), { retrieved: today(), latest: last, schools })
console.log(`历年人数：${Object.keys(schools).length} 所，${sheets[0][0]}–${last} 年（每年 7 月 1 日）`)
// 独立核对：与教育部目录里的当前人数比较
const diff = directory.map((r) => [r, schools[r.School_Id]?.rolls.at(-1)?.value - r.Total]).filter(([, d]) => d)
console.log(`与目录人数不同的学校 ${diff.length} 所：` + diff.map(([r, d]) => `${r.Org_Name} ${d > 0 ? '+' : ''}${d}（目录 ${r.Roll_Date?.slice(0, 10)}）`).join('，'))
