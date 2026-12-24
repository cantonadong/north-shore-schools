import { ERO_AREAS, ERO_EXTRA, ERO_LEVELS } from './config.mjs'

const MONTHS = 'January|February|March|April|May|June|July|August|September|October|November|December'
const LEVEL = Object.keys(ERO_LEVELS).map((l) => l.replace(' ', '\\s+')).join('|')
// 概览表跨页时混入的页眉
const PAGE_HEADER = new RegExp(`Education Review Office .*?School Report(?:\\s*(?:${MONTHS}) \\d{4})?`, 'g')
const flat =(s) => s.replace(/\s+/g, ' ').trim()

const isoMonth = (name, year) => `${year}-${String(MONTHS.split('|').indexOf(name) + 1).padStart(2, '0')}`

/** 从新版 School Report（2026 起）全文提取 14 项评级。找不到概览返回 null。 */
export function parseRatings(raw) {
  const text = flat(raw)
  // 概览表位于 "The Overview below shows" 与 "How do we report percentages" 之间
  const start = text.search(/The Overview below shows/i)
  if (start < 0) return null
  const end = text.slice(start).search(/How do we report percentages|Further information about this school|: Full Report/i)
  const body = text.slice(start, end < 0 ? start + 9000 : start + end)

  const hits = []
  for (const [key, ...labels] of [...ERO_AREAS, ...ERO_EXTRA]) {
    const re = new RegExp(`(?:^|[.\\s])(?:${labels.join('|')})\\s+(${LEVEL})\\b`)
    const m = re.exec(body)
    if (m) hits.push({ key, at: m.index, end: m.index + m[0].length, level: ERO_LEVELS[flat(m[1])] })
  }
  if (!hits.length) return null
  hits.sort((a, b) => a.at - b.at)
  const ratings = {}
  hits.forEach((h, i) => {
    const note = flat(body.slice(h.end, hits[i + 1]?.at ?? body.length).replace(PAGE_HEADER, ' '))
    ratings[h.key] = { level: h.level, note: note.trim() }
  })
  // 读写分开评级时取较低者，说明里保留两项原文
  const { reading, writing, foundational, ...main } = ratings
  if (!main.literacy && reading && writing) {
    main.literacy = { level: Math.min(reading.level, writing.level), note: `Reading (${reading.level}/4): ${reading.note} Writing (${writing.level}/4): ${writing.note}` }
  }
  if (foundational) {
    main.literacy ??= foundational
    main.numeracy ??= foundational
  }
  return main
}

/** 报告 PDF 页眉里的日期（"… School Report July 2026"），读不到返回 null */
export function reportDate(raw) {
  const m = new RegExp(`School Report\\s*(${MONTHS}) (\\d{4})`).exec(flat(raw))
  return m ? isoMonth(m[1], m[2]) : null
}

const QUESTIONS = [
  ['learners', /How well are learners succeeding\?/i],
  ['teaching', /What is the quality of teaching and learning\?/i],
  ['curriculum', /How well does the school curriculum respond to all learners[’']? needs\?/i],
  ['improvement', /How well does school planning and conditions support ongoing improvement\?/i],
  ['inclusion', /How well does the school include all learners and promote their engagement and wellbeing\?/i],
  ['community', /How well does the school partner with parents, wh[āa]nau and its community for the benefit of learners\?/i],
]
/** 2024–2026 初的过渡版报告没有评级表，但有固定问答。只取原文，不折算分数。 */
export function parseSummary(text) {
  const found = QUESTIONS.map(([key, re]) => ({ key, m: re.exec(text) })).filter((q) => q.m).sort((a, b) => a.m.index - b.m.index)
  if (found.length < 2) return null
  const out = {}
  found.forEach(({ key, m }, i) => {
    let s = text.slice(m.index + m[0].length, found[i + 1]?.m.index ?? m.index + m[0].length + 700)
    if (!found[i + 1]) s = s.split(/Student Health and Safety|Achievement in |Key priorities|Part B|This section|Attendance |Assessment |Other relevant/)[0]
    s = flat(s)
    if (s.length > 420) s = s.slice(0, s.lastIndexOf('. ', 420) + 1) || s.slice(0, 420) + '…'
    if (s) out[key] = s
  })
  return out
}

/** 去标签的纯文本。行内标签（毛利语词会单独包 span）不产生多余空格 */
export const plain = (html) =>
  flat(
    html
      .replace(/<(script|style|nav|header|footer)[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<\/?(?:span|em|strong|b|i|a)\b[^>]*>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&(?:amp;)?nbsp;|&#xA0;/gi, ' ')
      .replace(/\u200b/g, '')
      .replace(/&#39;|&#x27;/gi, "'")
      .replace(/&amp;/g, '&'),
  ).replace(/ ([.,;:])/g, '$1')

/** 其他报告里最新的 Evaluation Report（主页面有时只放合规声明，评估在二级链接里） */
export function evaluationLink(html) {
  for (const m of html.matchAll(/<a[^>]*href="([^"]*reportId=[^"]*)"[^>]*>([\s\S]*?)<\/a>/g)) {
    const d = new RegExp(`Evaluation Report (${MONTHS}) (\\d{4})`).exec(plain(m[2]))
    if (d) return { href: m[1].replace(/&amp;/g, '&'), date: isoMonth(d[1], d[2]) }
  }
  return null
}

/** ERO 学校页：标题、所有带日期的报告、新版 PDF 链接 */
export function parsePage(html) {
  const text = flat(html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#xA0;|\u200b/gi, ' ').replace(/&#39;|&#x27;/gi, "'"))
  const reports = []
  const re = new RegExp(`((?:School )?(?:Profile|Evaluation|Board Assurance|Education Review|Special Review) Report|School Report)[ -]*(${MONTHS}) (\\d{4})`, 'g')
  for (const m of text.matchAll(re)) {
    reports.push({ type: flat(m[1]).replace(/^School (?=Evaluation|Profile)/, ''), date: isoMonth(m[2], m[3]) })
  }
  // 当前报告的标题形如 "X School - July 2026 School Report"，日期在前、类型在后
  const lead = new RegExp(`- (${MONTHS}) (\\d{4})(.{0,60})`).exec(text)
  if (lead) {
    const type = /(?:Profile|Evaluation|School) Report/.exec(lead[3])?.[0] ?? 'School Report'
    reports.push({ type, date: isoMonth(lead[1], lead[2]) })
  }
  const pdfs = [...html.matchAll(/href="([^"]*\/(?:media|media-documents)\/[^"]*\.pdf)"/gi)].map((m) => m[1].replace(/&amp;/g, '&'))
  const seen = new Set()
  return {
    title: flat((/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(html)?.[1] ?? '').replace(/<[^>]+>/g, '')).replace(/&#39;|&#x27;/gi, "'"),
    reports: reports
      .filter((r) => !seen.has(r.type + r.date) && seen.add(r.type + r.date))
      .sort((a, b) => b.date.localeCompare(a.date)),
    pdfs: [...new Set(pdfs)].filter((p) => !/Guide/i.test(p)),
    summary: parseSummary(text),
  }
}
