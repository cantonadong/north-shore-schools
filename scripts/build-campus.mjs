// 校园面积：OpenStreetMap 的学校边界 → data/sources/campus.json。用法：npm run data:campus
// 边界由志愿者绘制，只作大致比较。学校坐标落在边界内才算；多校区或对不上的学校留空
import { path, readJson, today, writeJson } from './config.mjs'

/** 坐标略偏到界外、但名称一致的学校 */
const BY_NAME = { 563: 'way/51949647', 1516: 'way/71867722', 1552: 'way/355670864', 4204: 'way/345660358', 6946: 'way/74002151' }
/** KingsWay 有两个校区，地图只对上其中一个；St Joseph's 的边界登记的是另一所学校 */
const SKIP = [432, 1498]
const query = '[out:json][timeout:60];(way["amenity"="school"](-36.86,174.45,-36.50,174.90);relation["amenity"="school"](-36.86,174.45,-36.50,174.90););out geom;'
const r = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', headers: { 'user-agent': 'school-info-reader/1.0' }, body: new URLSearchParams({ data: query }) })
if (!r.ok) throw new Error('Overpass ' + r.status)
const inside = (x, y, g) => g.reduce((c, a, i) => { const b = g[(i || g.length) - 1]; return a.lat > y !== b.lat > y && x < ((b.lon - a.lon) * (y - a.lat)) / (b.lat - a.lat) + a.lon ? !c : c }, false)
const hectares = (g) => Math.abs(g.reduce((s, a, i) => { const b = g[(i || g.length) - 1]; return s + b.lon * a.lat - a.lon * b.lat }, 0) / 2) * 111320 * Math.cos((g[0].lat * Math.PI) / 180) * 110950 / 1e4
const shapes = (await r.json()).elements.map((e) => ({
  id: `${e.type}/${e.id}`, outer: e.type === 'way' ? [e.geometry] : e.members.filter((m) => m.role === 'outer').map((m) => m.geometry), inner: e.type === 'way' ? [] : e.members.filter((m) => m.role === 'inner').map((m) => m.geometry),
}))
const schools = {}
const missing = []
for (const s of (await readJson(path('data/sources/directory.json'))).records) {
  const hit = shapes.filter((x) => (BY_NAME[s.School_Id] ? x.id === BY_NAME[s.School_Id] : x.outer.some((g) => inside(s.Longitude, s.Latitude, g))))
  if (SKIP.includes(s.School_Id) || hit.length !== 1) { missing.push(`${s.School_Id} ${s.Org_Name}`); continue }
  const sum = (list) => list.reduce((a, g) => a + hectares(g), 0)
  schools[s.School_Id] = { hectares: Math.round(100 * (sum(hit[0].outer) - sum(hit[0].inner))) / 100, url: 'https://www.openstreetmap.org/' + hit[0].id }
}
await writeJson(path('data/sources/campus.json'), { retrieved: today(), licence: '© OpenStreetMap contributors, ODbL', schools })
console.log(`校园面积 ${Object.keys(schools).length} 所；没有的：${missing.join('，') || '无'}`)
