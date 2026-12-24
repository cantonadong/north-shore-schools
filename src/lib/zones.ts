// 学区边界：只由地图懒加载，不进首屏
import raw from '../data/zones.json'

type Ring = [number, number][]
export interface Zone { type: 'Feature'; properties: { id: number; name: string; effective: string | null }; geometry: { type: 'MultiPolygon'; coordinates: Ring[][] } }
export const zones = raw as unknown as { version: string; missing: number[]; features: Zone[] }
export const zoneById = new Map(zones.features.map((f) => [f.properties.id, f]))

const inRing = ([x, y]: [number, number], r: Ring) => {
  let inside = false
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [a, b] = r[i], [c, d] = r[j]
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) inside = !inside
  }
  return inside
}
/** 每个面的第一环是外边界，其余是洞 */
export const inZone = (p: [number, number], z: Zone) => z.geometry.coordinates.some(([outer, ...holes]) => inRing(p, outer) && !holes.some((h) => inRing(p, h)))
