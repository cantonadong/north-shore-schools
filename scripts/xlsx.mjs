// 读 xlsx：返回 { sheets: 表名[], rows(表名) }，每行是 { 列字母: 值 }；数字也以字符串给出
import { readFileSync } from 'node:fs'
import { strFromU8, unzipSync } from 'fflate'

const decode = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&')
export function openXlsx(file) {
  const zip = unzipSync(readFileSync(file))
  const xml = (name) => strFromU8(zip[name])
  const strings = [...xml('xl/sharedStrings.xml').matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => decode([...m[1].matchAll(/<t[^>]*>([^<]*)<\/t>/g)].map((t) => t[1]).join('')))
  const targets = Object.fromEntries([...xml('xl/_rels/workbook.xml.rels').matchAll(/<Relationship [^>]*>/g)].map(([r]) => [/ Id="([^"]+)"/.exec(r)[1], / Target="([^"]+)"/.exec(r)[1].replace(/^\/?(xl\/)?/, 'xl/')]))
  const sheets = Object.fromEntries([...xml('xl/workbook.xml').matchAll(/<sheet [^>]*>/g)].map(([s]) => [decode(/ name="([^"]+)"/.exec(s)[1]), targets[/ r:id="([^"]+)"/.exec(s)[1]]]))
  return {
    sheets: Object.keys(sheets),
    *rows(name) {
      for (const [, body = ''] of xml(sheets[name]).matchAll(/<row [^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g)) {
        const row = {}
        for (const [, col, attrs, cell = ''] of body.matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
          const v = /<v>([^<]*)<\/v>/.exec(cell)?.[1]
          if (v != null) row[col] = /t="s"/.test(attrs) ? strings[+v] : v
        }
        yield row
      }
    },
  }
}
