import { expect, test } from 'vitest'
import { parsePage, parseRatings } from './ero-parse.mjs'

const wrap = (s) => `intro Excelling ... The Overview below shows for each of the 14 areas ... in the Snapshot. ${s} How do we report percentages? Teaching Excelling`

test('小学版别名、跨行标题、跨页页眉', () => {
  const r = parseRatings(wrap(`Student achievement Doing well Success is increasing.
Reading and
writing Working towards Most learners meet expectations in reading.
Education Review Office Sherwood School (Auckland) – PN 1481
School Report July 2026
Mathematics Improvement required Gaps remain.
Provision for students
with additional needs Excelling Well supported.`))
  expect(r).toEqual({
    achievement: { level: 3, note: 'Success is increasing.' },
    literacy: { level: 2, note: 'Most learners meet expectations in reading.' },
    numeracy: { level: 1, note: 'Gaps remain.' },
    additionalNeeds: { level: 4, note: 'Well supported.' },
  })
})
test('读写分开评级：取较低者，且不污染相邻说明', () => {
  const r = parseRatings(wrap('Mathematics Excelling Maths note. Reading Excelling R note. Writing Doing well W note. Foundational literacy\nand numeracy Excelling F note. Attendance Doing well A note.'))
  expect(r.numeracy).toEqual({ level: 4, note: 'Maths note.' })
  expect(r.literacy.level).toBe(3)
  expect(r.attendance.note).toBe('A note.')
  expect(Object.keys(r).sort()).toEqual(['attendance', 'literacy', 'numeracy'])
})
test('没有概览表返回 null，不猜', () => expect(parseRatings('Teaching Excelling')).toBeNull())
test('页面：两种日期写法与两种 PDF 路径', () => {
  const p = parsePage(`<h1>X School</h1><h2>X School - May 2025</h2><p>School Report</p><a href="/media/ab/school-report-x.pdf">f</a><a href="/sites/default/files/media-documents/2026-07/y.pdf">f</a><p>Profile Report November 2022</p>`)
  expect(p.reports).toEqual([{ type: 'School Report', date: '2025-05' }, { type: 'Profile Report', date: '2022-11' }])
  expect(p.pdfs).toHaveLength(2)
})
