import raw from '../data/schools.json'
import type { Dataset } from './types'

export const dataset = raw as unknown as Dataset
export const schools = dataset.schools
export const schoolById = new Map(schools.map((s) => [s.id, s]))
