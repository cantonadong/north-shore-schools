// ERO（教育评估署）学校页 + 新版 School Report PDF → data/sources/ero.json
// 单校失败时保留上一次的数据，并在结尾列出，绝不静默丢数据。
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { extractText, getDocumentProxy } from 'unpdf'
import { ERO_AREAS, path, readJson, today, writeJson } from './config.mjs'
import { evaluationLink, parsePage, parseRatings, plain } from './ero-parse.mjs'

const BASE = 'https://www.ero.govt.nz'
const CONCURRENCY = 4
const { records } = await readJson(path('data/sources/directory.json'))
const out = path('data/sources/ero.json')
const previous = (await readJson(out, { schools: {} })).schools
const schools = {}
const problems = []
await mkdir(path('data/cache/ero'), { recursive: true })
await mkdir(path('data/sources/ero-text'), { recursive: true })

// ERO 站点偶发 404/5xx，间隔后重试
async function get(url, tries = 3) {
  const res = await fetch(url, { signal: AbortSignal.timeout(45_000) })
  if (!res.ok && tries > 1) {
    await new Promise((r) => setTimeout(r, 2000))
    return get(url, tries - 1)
  }
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res
}

async function pdfText(url, id) {
  const cache = path('data/cache/ero', `${id}-${encodeURIComponent(url.split('/').slice(-2).join('_')).slice(-120)}`)
  let buf
  try {
    buf = await readFile(cache)
  } catch {
    buf = Buffer.from(await (await get(url)).arrayBuffer())
    await writeFile(cache, buf)
  }
  const { text } = await extractText(await getDocumentProxy(new Uint8Array(buf), { verbosity: 0 }), { mergePages: true })
  return text
}

async function one(r) {
  const id = r.School_Id
  try {
    const res = await get(`${BASE}/institution/${id}/x`)
    const html = await res.text()
    const page = parsePage(html)
    let report = null // 最新一份含质量判断的报告：{ date, url, text }
    let ratings = null
    let reportUrl = null
    for (const href of page.pdfs) {
      const url = new URL(href, BASE).href
      let parsed = null
      try {
        const text = await pdfText(url, id)
        parsed = parseRatings(text)
        if (parsed) report = { date: page.reports[0]?.date, url, text: text.replace(/\s+/g, ' ') }
      } catch (e) {
        problems.push(`${id} ${r.Org_Name}: 附件无法读取（${e.message}）${url}`)
      }
      if (parsed) {
        ratings = parsed
        reportUrl = url
        break
      }
    }
    if (page.pdfs.length && !ratings && page.reports[0]?.date >= '2026-05') problems.push(`${id} ${r.Org_Name}: 有 PDF 但未解析出评级`)
    const evaluation = evaluationLink(html)
    if (!report && page.summary) report = { date: page.reports[0].date, url: `${BASE}/institution/${id}/`, text: plain(html) }
    if (!report && evaluation) {
      const url = new URL(evaluation.href, BASE).href
      report = { date: evaluation.date, url, text: plain(await (await get(url)).text()) }
    }
    // 跨页时页眉里的校名会粘在说明末尾
    const tail = page.title.replace(/[’']/g, '.').replace(/[()]/g, '\\    if (report) {
')
    for (const x of Object.values(ratings ?? {})) x.note = x.note.replace(new RegExp(`\\s*${tail}// ERO（教育评估署）学校页 + 新版 School Report PDF → data/sources/ero.json
// 单校失败时保留上一次的数据，并在结尾列出，绝不静默丢数据。
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { extractText, getDocumentProxy } from 'unpdf'
import { ERO_AREAS, path, readJson, today, writeJson } from './config.mjs'
import { evaluationLink, parsePage, parseRatings, plain } from './ero-parse.mjs'

const BASE = 'https://www.ero.govt.nz'
const CONCURRENCY = 4
const { records } = await readJson(path('data/sources/directory.json'))
const out = path('data/sources/ero.json')
const previous = (await readJson(out, { schools: {} })).schools
const schools = {}
const problems = []
await mkdir(path('data/cache/ero'), { recursive: true })
await mkdir(path('data/sources/ero-text'), { recursive: true })

// ERO 站点偶发 404/5xx，间隔后重试
async function get(url, tries = 3) {
  const res = await fetch(url, { signal: AbortSignal.timeout(45_000) })
  if (!res.ok && tries > 1) {
    await new Promise((r) => setTimeout(r, 2000))
    return get(url, tries - 1)
  }
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res
}

async function pdfText(url, id) {
  const cache = path('data/cache/ero', `${id}-${encodeURIComponent(url.split('/').slice(-2).join('_')).slice(-120)}`)
  let buf
  try {
    buf = await readFile(cache)
  } catch {
    buf = Buffer.from(await (await get(url)).arrayBuffer())
    await writeFile(cache, buf)
  }
  const { text } = await extractText(await getDocumentProxy(new Uint8Array(buf), { verbosity: 0 }), { mergePages: true })
  return text
}

async function one(r) {
  const id = r.School_Id
  try {
    const res = await get(`${BASE}/institution/${id}/x`)
    const html = await res.text()
    const page = parsePage(html)
    let report = null // 最新一份含质量判断的报告：{ date, url, text }
    let ratings = null
    let reportUrl = null
    for (const href of page.pdfs) {
      const url = new URL(href, BASE).href
      let parsed = null
      try {
        const text = await pdfText(url, id)
        parsed = parseRatings(text)
        if (parsed) report = { date: page.reports[0]?.date, url, text: text.replace(/\s+/g, ' ') }
      } catch (e) {
        problems.push(`${id} ${r.Org_Name}: 附件无法读取（${e.message}）${url}`)
      }
      if (parsed) {
        ratings = parsed
        reportUrl = url
        break
      }
    }
    if (page.pdfs.length && !ratings && page.reports[0]?.date >= '2026-05') problems.push(`${id} ${r.Org_Name}: 有 PDF 但未解析出评级`)
    const evaluation = evaluationLink(html)
    if (!report && page.summary) report = { date: page.reports[0].date, url: `${BASE}/institution/${id}/`, text: plain(html) }
    if (!report && evaluation) {
      const url = new URL(evaluation.href, BASE).href
      report = { date: evaluation.date, url, text: plain(await (await get(url)).text()) }
    }
), '')
    if (report) {
      await writeFile(path('data/sources/ero-text', `${id}.txt`), report.text + '\n')
      // 报告换新后，旧的人工提取会在 build 时被识别为过期
      report = { date: report.date, url: report.url }
    }
    const n = ratings ? Object.keys(ratings).length : 0
    if (ratings && n !== ERO_AREAS.length) problems.push(`${id} ${r.Org_Name}: 只解析出 ${n}/14 项`)
    schools[id] = { title: page.title, pageUrl: `${BASE}/institution/${id}/`, reports: page.reports, report, reportUrl, ratings, summary: ratings ? null : page.summary }
  } catch (e) {
    problems.push(`${id} ${r.Org_Name}: ${e.message}（沿用旧数据：${previous[id] ? '是' : '无'}）`)
    if (previous[id]) schools[id] = previous[id]
  }
}

const queue = [...records]
await Promise.all(Array.from({ length: CONCURRENCY }, async () => { while (queue.length) await one(queue.shift()) }))
await writeJson(out, { retrieved: today(), schools })
console.log(`ERO：${Object.keys(schools).length}/${records.length} 所，其中 ${Object.values(schools).filter((s) => s.ratings).length} 所有新版 14 项评级，${Object.values(schools).filter((s) => s.summary).length} 所有问答式评价`)
if (problems.length) console.warn('需要留意：\n' + problems.map((p) => '  - ' + p).join('\n'))
