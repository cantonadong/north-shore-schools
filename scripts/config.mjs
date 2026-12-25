// 所有"口径"集中在这里：地理范围、学校性质、ERO 维度。改范围只改本文件。
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
export const path = (...p) => join(ROOT, ...p)

/** 网友反馈只收这一年及以后发布的 */
export const FEEDBACK_FROM = 2024

export const DIRECTORY_RESOURCE = '4b292323-9fcc-41f8-814b-3c7b19cf14b3'

const BOARDS = ['Devonport-Takapuna', 'Kaipātiki', 'Upper Harbour', 'Hibiscus and Bays']
// 行政上属 Rodney、但紧邻北岸的公立学校：Ahutoetoe、Coatesville、Dairy Flat、Riverhead、Wainui、Hare Krishna（特色公立）
const NEARBY = [764, 1252, 1258, 1464, 1552, 4204]
// 公立 = State + State Integrated（特色公立，多为教会学校）。私立与特许学校不收录。
const AUTHORITIES = { State: 'state', 'State : Integrated': 'integrated' }

export const boardOf = (r) => (r.Territorial_Authority ?? '').replace(/ Local Board Area$/, '')
export const authorityOf = (r) => AUTHORITIES[r.Authority]
export const inScope = (r) => r.Status === 'Open' && (BOARDS.includes(boardOf(r)) || NEARBY.includes(r.School_Id)) && !!authorityOf(r)

/** core = 传统北岸；hibiscus = Hibiscus Coast；northwest = 上港桥西侧（Hobsonville / Whenuapai / West Harbour）；rodney = NEARBY */
export function areaOf(r) {
  if (NEARBY.includes(r.School_Id)) return 'rodney'
  if (boardOf(r) === 'Hibiscus and Bays' && r.Latitude > -36.67) return 'hibiscus'
  if (boardOf(r) === 'Upper Harbour' && /^(Hobsonville|Whenuapai|West Harbour)/.test(r.Add1_Suburb ?? '')) return 'northwest'
  return 'core'
}

// [key, 报告中的标题, 小学版别名]
/** 小区：按目录登记的街区归并，名称见 src/lib/metrics.ts 的 DISTRICT_LABEL。新街区没有归属时构建失败，请在这里补上 */
const DISTRICTS = {
  albany: ['Albany', 'Oteha', 'Pinehill', 'Rosedale'], greenhithe: ['Greenhithe', 'Paremoremo'], torbay: ['Torbay'], brownsbay: ['Browns Bay'],
  mairangi: ['Mairangi Bay', 'Murrays Bay', 'Castor Bay'], forresthill: ['Forrest Hill', 'Takapuna North', 'Totara Vale'], milford: ['Milford'], takapuna: ['Takapuna', 'Hauraki'],
  devonport: ['Devonport', 'Stanley Point', 'Belmont', 'Bayswater-Auckland'], northcote: ['Northcote', 'Hillcrest'], glenfield: ['Glenfield'], birkenhead: ['Birkenhead'], birkdale: ['Birkdale', 'Beach Haven'],
  orewa: ['Orewa'], silverdale: ['Silverdale', 'Red Beach'], whangaparaoa: ['Whangaparaoa', 'Manly', 'Stanmore Bay'],
  hobsonville: ['Hobsonville', 'Hobsonville Point'], whenuapai: ['Whenuapai', 'West Harbour'],
  coatesville: ['Dairy Flat'], riverhead: ['Riverhead'], wainui: ['Wainui'],
}
/** 目录登记的街区不准的：Coatesville 登记为 Albany，Nukumea（Orewa）只写了 Auckland */
const DISTRICT_BY_ID = { 1252: 'coatesville', 767: 'orewa' }
export const districtOf = (r) => {
  const d = DISTRICT_BY_ID[r.School_Id] ?? Object.keys(DISTRICTS).find((k) => DISTRICTS[k].includes(r.Add1_Suburb ?? r.Add1_City))
  if (!d) throw new Error(`${r.School_Id} ${r.Org_Name}：街区 ${r.Add1_Suburb ?? r.Add1_City} 还没有归入小区`)
  return d
}

export const ERO_AREAS = [
  ['achievement', 'Student achievement'],
  ['progress', 'Student progress'],
  ['literacy', 'Foundational literacy', 'Reading and writing'],
  ['numeracy', 'Foundational numeracy', 'Mathematics'],
  ['attendance', 'Attendance'],
  ['engagement', 'Engagement and belonging'],
  ['equity', 'Equity'],
  ['leadership', 'Leadership'],
  ['teaching', 'Teaching'],
  ['curriculum', 'Curriculum'],
  ['assessment', 'Assessment'],
  ['additionalNeeds', 'Provision for students with additional needs'],
  ['improvement', 'School improvement'],
  ['governance', 'Governance and the school board'],
]
// 部分学校把读写拆开评级，或额外给出合并项；仅用于切分与合成，不单独展示
export const ERO_EXTRA = [
  ['reading', 'Reading'],
  ['writing', 'Writing'],
  ['foundational', 'Foundational literacy and numeracy'],
]
export const ERO_LEVELS = { 'Improvement required': 1, 'Working towards': 2, 'Doing well': 3, Excelling: 4 }

export const readJson = async (p, fallback) => {
  try {
    return JSON.parse((await readFile(p, 'utf8')).replace(/^\uFEFF/, ''))
  } catch (e) {
    if (e.code === 'ENOENT' && fallback !== undefined) return fallback
    throw e
  }
}
export const writeJson = async (p, data) => {
  await mkdir(dirname(p), { recursive: true })
  await writeFile(p, JSON.stringify(data, null, 1) + '\n')
}
export const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Pacific/Auckland' })
