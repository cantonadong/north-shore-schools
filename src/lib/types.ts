export type Stage = 'primary' | 'intermediate' | 'secondary' | 'composite' | 'specialist'
export type Area = 'core' | 'hibiscus' | 'northwest' | 'rodney'
/** 顶层学段：不同学段口径不同，不放在一起排名 */
export type Level = 'primary' | 'intermediate' | 'secondary' | 'specialist'
export type BandKey = 'reading' | 'writing' | 'maths' | 'attendance'
/** ERO 量词档位：1 不到三分之一 … 6 几乎全部；null = 报告用词没有对应的官方区间 */
export type Band = 1 | 2 | 3 | 4 | 5 | 6
export type AttainmentKey = 'l1' | 'l2' | 'l3' | 'ue' | 'retention17' | 'tertiary' | 'degree'
export type EroKey =
  | 'achievement' | 'progress' | 'literacy' | 'numeracy' | 'attendance' | 'engagement' | 'equity'
  | 'leadership' | 'teaching' | 'curriculum' | 'assessment' | 'additionalNeeds' | 'improvement' | 'governance'
export type EroLevel = 1 | 2 | 3 | 4
export type SummaryKey = 'learners' | 'teaching' | 'curriculum' | 'improvement' | 'inclusion' | 'community'
export interface Point { year: number; value: number; source: string; url: string; cohort?: number }
export interface School {
  id: number; name: string; stage: Stage; type: string; years: [number, number] | null
  authority: 'state' | 'integrated'; area: Area; board: string; suburb: string; address: string
  lat: number; lng: number; gender: 'coed' | 'girls' | 'boys'; genderNote: string
  zoned: boolean; boarding: boolean; language: string; donations: string
  rolls: { year: number; value: number }[]; levels: number[] | null
  eqi: number | null; roll: number | null; rollDate: string | null
  ethnicity: Record<'european' | 'maori' | 'pacific' | 'asian' | 'melaa' | 'other', number | null>
  international: number | null
  principal: string | null; phone: string | null; email: string | null; website: string | null; opened: string | null
  attainment: Partial<Record<AttainmentKey, Point[]>> | null
  /** 最近一份 ERO 评估报告中的全校达标/出勤档位，附逐字原文 */
  bands: ({ date: string; url: string; defined: boolean } & Partial<Record<BandKey, { band: Band | null; quote: string; note?: { zh: string; en: string } }>>) | null
  bandsPending: boolean
  ero: {
    pageUrl: string; reportUrl: string | null; latest: { type: string; date: string } | null
    ratings: Record<EroKey, { level: EroLevel; note: string }> | null
    summary: Partial<Record<SummaryKey, string>> | null
  } | null
}
export interface Dataset { updated: { rolls: number; directory: string; ero: string; attainment: string }; schools: School[] }
