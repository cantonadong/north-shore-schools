export type Stage = 'primary' | 'intermediate' | 'secondary' | 'composite' | 'specialist'
export type Area = 'core' | 'hibiscus' | 'northwest'
export type AttainmentKey = 'l1' | 'l2' | 'l3' | 'ue' | 'retention17'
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
  eqi: number | null; roll: number | null; rollDate: string | null
  ethnicity: Record<'european' | 'maori' | 'pacific' | 'asian' | 'melaa' | 'other', number | null>
  international: number | null
  principal: string | null; phone: string | null; email: string | null; website: string | null; opened: string | null
  attainment: Partial<Record<AttainmentKey, Point[]>> | null
  ero: {
    pageUrl: string; reportUrl: string | null; latest: { type: string; date: string } | null
    ratings: Record<EroKey, { level: EroLevel; note: string }> | null
    summary: Partial<Record<SummaryKey, string>> | null
  } | null
}
export interface Dataset { updated: { directory: string; ero: string; attainment: string }; schools: School[] }
