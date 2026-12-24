// 教育部学区边界（MapInfo）→ src/data/zones.json。用法：npm run data:zones
// 输入：data/inbox/Enrolmentschememaster.zip，由用户在浏览器下载（该站拒绝程序访问），见 UPDATE.md 第 8 步
import { existsSync, writeFileSync } from 'node:fs'
import init from 'gdal3.js/node.js'
import { path, ROOT, readJson, today } from './config.mjs'

const zip = path('data/inbox/Enrolmentschememaster.zip')
if (!existsSync(zip)) throw new Error('缺少 data/inbox/Enrolmentschememaster.zip，下载方法见 UPDATE.md 第 8 步')
const { schools } = await readJson(path('src/data/schools.json'))
const byId = new Map(schools.map((s) => [s.id, s]))

process.chdir(ROOT) // gdal3.js 只接受相对工作目录的路径
const gdal = await init({ path: 'node_modules/gdal3.js/dist/package', useWorker: false })
const { datasets, errors } = await gdal.open(zip, [], ['vsizip'])
if (!datasets.length) throw new Error('GDAL 无法读取：' + errors)
const layer = (await gdal.ogrinfo(datasets[0])).layers[0].name
const v = /v(\d\d)(\d\d)(\d{4})/.exec(layer)
if (!v) throw new Error(`无法从图层名识别版本日期：${layer}`)
// 简化容差 2 米：肉眼不可见，文件小很多
const out = await gdal.ogr2ogr(datasets[0], ['-f', 'GeoJSON', '-t_srs', 'EPSG:4326', '-simplify', '2', '-lco', 'COORDINATE_PRECISION=5'], 'zones')
const all = JSON.parse(new TextDecoder().decode(await gdal.getFileBytes(out))).features

// 个别图形混有零星的线或点，只保留面，统一成 MultiPolygon
const polygons = (g) => g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : (g.geometries ?? []).flatMap(polygons)
const iso = (d) => d?.replaceAll('/', '-').slice(0, 10) ?? null
const features = all
  .filter((f) => byId.has(f.properties.SchoolID) && f.geometry)
  .map((f) => ({ type: 'Feature', properties: { id: f.properties.SchoolID, poly: f.properties.PolyID, name: f.properties.PolyName, effective: iso(f.properties.EffectiveDate) }, geometry: { type: 'MultiPolygon', coordinates: polygons(f.geometry) } }))
  .filter((f) => f.geometry.coordinates.length)
  .sort((a, b) => a.properties.id - b.properties.id || a.properties.poly - b.properties.poly)
const have = new Set(features.map((f) => f.properties.id))
if (have.size < 60) throw new Error(`只匹配到 ${have.size} 所学校的学区，字段可能已变更，已中止`)

// 目录说有学区、但官方文件没有边界的学校：界面要说明，不能当作"不在学区"
const missing = schools.filter((s) => s.zoned && !have.has(s.id))
const extra = schools.filter((s) => !s.zoned && have.has(s.id))
writeFileSync(path('src/data/zones.json'), JSON.stringify({ version: `${v[3]}-${v[2]}-${v[1]}`, retrieved: today(), missing: missing.map((s) => s.id), type: 'FeatureCollection', features }) + '\n')
console.log(`学区：${have.size} 所学校 / ${features.length} 块，版本 ${v[3]}-${v[2]}-${v[1]}`)
if (missing.length) console.warn('目录标为有学区、文件里没有边界：' + missing.map((s) => `${s.id} ${s.name}`).join(', '))
if (extra.length) console.warn('目录标为无学区、文件里却有边界：' + extra.map((s) => `${s.id} ${s.name}`).join(', '))
for (const f of features) if (f.properties.effective > today() || f.properties.poly !== f.properties.id) console.log('  注意', JSON.stringify(f.properties))
process.exit(0)
