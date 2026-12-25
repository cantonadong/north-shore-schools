// 教育部"每校教师人数"（xlsx）→ data/sources/teachers.json。用法：npm run data:teachers
// 输入：data/inbox/Teacher-Numbers-By-School.xlsx，由用户下载，见 UPDATE.md 第 15 步
import { existsSync } from 'node:fs'
import { path, readJson, today, writeJson } from './config.mjs'
import { openXlsx } from './xlsx.mjs'

const file = path('data/inbox/Teacher-Numbers-By-School.xlsx')
if (!existsSync(file)) throw new Error('缺少 data/inbox/Teacher-Numbers-By-School.xlsx，下载方法见 UPDATE.md 第 15 步')
const directory = (await readJson(path('data/sources/directory.json'))).records
const ids = new Set(directory.map((r) => r.School_Id))
const num = (c) => [...c].reduce((a, x) => a * 26 + x.charCodeAt(0) - 64, 0)

const book = openXlsx(file)
let groups = null // 第一行表头：人数、FTTE 两大块各从哪一列开始
let cols = null // 第二行表头：每列是哪一块、哪一年
const schools = {}
for (const row of book.rows(book.sheets[0])) {
  if (!groups) {
    if (row.B?.trim() !== 'School Number') continue
    const at = (h) => num(Object.entries(row).find(([, v]) => v.trim() === h)?.[0] ?? '')
    groups = { head: at('Head Count'), ftte: at('FTTE'), end: at('School Type') }
    if (!(groups.head > 0 && groups.head < groups.ftte && groups.ftte < groups.end)) throw new Error('表头变了，已中止')
    continue
  }
  if (!cols) {
    cols = Object.entries(row).filter(([c, v]) => /^20\d\d$/.test(v) && num(c) < groups.end).map(([c, v]) => [c, num(c) < groups.ftte ? 'head' : 'ftte', +v])
    if (!cols.some(([, k]) => k === 'head') || !cols.some(([, k]) => k === 'ftte')) throw new Error('找不到年份行，已中止')
    continue
  }
  const id = +row.B
  if (!ids.has(id)) continue
  if (schools[id]) throw new Error(`${id} 出现两次`)
  const years = {}
  for (const [c, k, y] of cols) {
    if (row[c] === undefined) continue
    const v = Number(row[c])
    if (!(v > 0)) throw new Error(`${id}/${y}: 数值异常：${row[c]}`)
    years[y] ??= { year: y }
    years[y][k] = Math.round(v * 1e4) / 1e4 // 原表四位小数；显示时才取一位
  }
  schools[id] = Object.values(years).filter((x) => x.head).sort((a, b) => a.year - b.year)
}
if (!cols) throw new Error('找不到表头，已中止')
const latest = Math.max(...cols.map(([, , y]) => y))
await writeJson(path('data/sources/teachers.json'), { retrieved: today(), latest, url: 'https://www.educationcounts.govt.nz/statistics/teacher-numbers', schools })
console.log(`教师人数：${Object.keys(schools).length} 所，最新 ${latest} 年`)
const absent = directory.filter((r) => schools[r.School_Id]?.at(-1)?.year !== latest)
if (absent.length) console.warn(`没有 ${latest} 年数据：` + absent.map((r) => `${r.School_Id} ${r.Org_Name}`).join('，'))
