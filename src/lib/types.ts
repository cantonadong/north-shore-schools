export type Stage = 'primary' | 'intermediate' | 'secondary' | 'composite' | 'specialist'
export type Area = 'core' | 'hibiscus' | 'northwest' | 'rodney'
export type District =
  | 'albany' | 'greenhithe' | 'torbay' | 'brownsbay' | 'mairangi' | 'forresthill' | 'milford' | 'takapuna' | 'devonport' | 'northcote' | 'glenfield' | 'birkenhead' | 'birkdale'
  | 'orewa' | 'silverdale' | 'whangaparaoa' | 'hobsonville' | 'whenuapai' | 'coatesville' | 'riverhead' | 'wainui'
/** 顶层学段：不同学段口径不同，不放在一起排名 */
export type Level = 'primary' | 'intermediate' | 'secondary' | 'specialist'
export type BandKey = 'reading' | 'writing' | 'maths' | 'attendance'
/** ERO 量词档位：1 不到三分之一 … 6 几乎全部；null = 报告用词没有对应的官方区间 */
export type Band = 1 | 2 | 3 | 4 | 5 | 6
export type AttainmentKey = 'l1' | 'l2' | 'l3' | 'ue' | 'retention17' | 'tertiary' | 'degree'
/** NZQA 每校数据；和上面的离校生口径不同，分开存 */
export type NzqaKey = 'ueY13' | 'excellence' | 'scholarship' | 'litnum'
export interface NzqaPoint { year: number; value: number; cohort: number; count?: number; top?: number; parts?: Record<'Reading' | 'Writing' | 'Numeracy', number> }
export type EroKey =
  | 'achievement' | 'progress' | 'literacy' | 'numeracy' | 'attendance' | 'engagement' | 'equity'
  | 'leadership' | 'teaching' | 'curriculum' | 'assessment' | 'additionalNeeds' | 'improvement' | 'governance'
export type EroLevel = 1 | 2 | 3 | 4
export type SummaryKey = 'learners' | 'teaching' | 'curriculum' | 'improvement' | 'inclusion' | 'community'
/** 网友反馈的主题；同一帖内每人每校只算一次，跨帖无法识别同一人 */
export type ThemeKey = 'teaching' | 'academics' | 'support' | 'activities' | 'pastoral' | 'bullying' | 'behaviour' | 'communication' | 'leadership' | 'facilities' | 'fees' | 'pressure' | 'diversity' | 'settling' | 'classroom' | 'community' | 'safety'
export interface Feedback {
  n: number; pos: number; mixed: number; neg: number; from: string; to: string
  /** 每个主题 [正面条数, 负面条数] */
  themes: Partial<Record<ThemeKey, [number, number]>>
  /** 按发布年份分开的条数，用于新近加权；all = [好评, 中评, 差评] */
  years: Record<string, { all: [number, number, number]; themes: Partial<Record<ThemeKey, [number, number]>> }>
  sources: { site: string; n: number; urls: string[] }[]
  /** 由 AI 根据这些评论概括，不是原话；评论太少的学校没有 */
  gist: { zh: string; en: string } | null
}
/** 一条网友评价；正文已去掉人名，lang 是原文语言 */
export interface Review {
  id: string; site: string; url: string; date: string; role: string; sentiment: 1 | 0 | -1
  themes: Partial<Record<ThemeKey, 1 | -1>>; lang: 'zh' | 'en' | 'other'; zh: string; en: string
}
interface Bi { zh: string; en: string }
interface Cited { quote: string; url: string }
export type CostItem = 'total' | 'donation' | 'dues' | 'stationery' | 'uniform' | 'activity' | 'camp' | 'device' | 'sport' | 'music' | 'beforeCare' | 'afterCare' | 'holiday' | 'lunch' | 'bus' | 'ncea' | 'other'
export type CostPer = 'year' | 'term' | 'week' | 'day' | 'session' | 'item' | 'once'
export type FacilityKey = 'pool' | 'gym' | 'hall' | 'library' | 'field' | 'turf' | 'courts' | 'playground' | 'music' | 'theatre' | 'art' | 'science' | 'tech' | 'kitchen' | 'garden' | 'fitness' | 'building' | 'other'
export type ClubKind = 'sport' | 'music' | 'arts' | 'culture' | 'academic' | 'tech' | 'outdoor' | 'service'
export interface Cost extends Cited { item: CostItem; years?: string | null; amount: number | null; max?: number | null; per: CostPer | null; basis?: 'child' | 'family' | null; asOf?: number | null; note?: Bi | null }
export type CostCore = Pick<Cost, 'item' | 'amount' | 'per' | 'basis'>
/** 学校官网写明的费用、设施和活动；每条附逐字原文。空数组 = 官网上没找到，不等于没有 */
export interface Profile {
  retrieved: string
  costs: Cost[]
  uniform: (Cited & { value: 'yes' | 'no' | 'hat' }) | null
  lunch: (Cited & { kind: 'free' | 'order' | 'canteen' | 'bring'; note?: Bi | null })[]
  facilities: (Cited & { key: FacilityKey; note: Bi; year?: number | null })[]
  clubs: (Cited & { kind: ClubKind; names: Bi[] })[]
  camps: (Cited & { years?: string | null; note: Bi })[]
  care: (Cited & { kind: 'before' | 'after' | 'holiday'; note?: Bi | null })[]
  teachers: (Cited & { count: number; asOf?: number | null }) | null
  destinations: (Cited & Bi)[]
}
export type UniformKind = 'shortTop' | 'longTop' | 'shorts' | 'skort' | 'skirt' | 'dress' | 'trousers' | 'warm' | 'jacket' | 'blazer' | 'hat' | 'socks' | 'sport' | 'other'
/** 校服网店的公开标价（每件，新西兰元） */
export interface UniformShop { shop: string; url: string; retrieved: string; items: { kind: UniformKind; name: string; price: number }[] }
export interface Details { profile: Profile; uniformShop: UniformShop | null }
export interface Point { year: number; value: number; source: string; url: string; cohort?: number }
export interface School {
  id: number; name: string; stage: Stage; type: string; years: [number, number] | null
  authority: 'state' | 'integrated'; area: Area; district: District; board: string; suburb: string; address: string
  lat: number; lng: number; gender: 'coed' | 'girls' | 'boys'; genderNote: string
  zoned: boolean; boarding: boolean; language: string; donations: string
  rolls: { year: number; value: number }[]; levels: number[] | null
  eqi: number | null; roll: number | null; rollDate: string | null
  ethnicity: Record<'european' | 'maori' | 'pacific' | 'asian' | 'melaa' | 'other', number | null>
  international: number | null
  principal: string | null; phone: string | null; email: string | null; website: string | null; opened: string | null
  attainment: Partial<Record<AttainmentKey, Point[]>> | null
  nzqa: Partial<Record<NzqaKey, NzqaPoint[]>> | null
  /** 只含筛选和排名要用的字段；原文和来源在 Details，按需加载 */
  profile: { costs: CostCore[]; lunch: Pick<Profile['lunch'][number], 'kind'>[]; facilities: Pick<Profile['facilities'][number], 'key'>[]; care: Pick<Profile['care'][number], 'kind'>[] } | null
  uniformShop: { items: Pick<UniformShop['items'][number], 'kind' | 'price'>[] } | null
  /** 校园面积（公顷），按 OpenStreetMap 边界计算 */
  campus: { hectares: number; url: string } | null
  /** 历年教师人数 head 和折合全职人数 ftte（2014 年起），不含临时代课 */
  teachers: { year: number; head: number; ftte?: number }[]
  /** 最近一份 ERO 评估报告中的全校达标/出勤档位，附逐字原文 */
  bands: ({ date: string; url: string; defined: boolean } & Partial<Record<BandKey, { band: Band | null; quote: string; note?: { zh: string; en: string } }>>) | null
  bandsPending: boolean
  /** 公开网站上的匿名评论汇总，未经核实；null = 没有找到 */
  feedback: Feedback | null
  ero: {
    pageUrl: string; reportUrl: string | null; latest: { type: string; date: string } | null
    ratings: Record<EroKey, { level: EroLevel; note: string }> | null
    summary: Partial<Record<SummaryKey, string>> | null
  } | null
}
export interface Dataset { updated: { teachers: number; rolls: number; directory: string; ero: string; attainment: string; feedback: string; profiles: string; nzqa: string; nzqaUrls: { senior: string; litnum: string } }; schools: School[] }
