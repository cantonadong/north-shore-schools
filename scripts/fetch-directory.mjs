// 教育部学校目录（data.govt.nz 开放 API，每晚更新）→ data/sources/directory.json
import { DIRECTORY_RESOURCE, inScope, path, today, writeJson } from './config.mjs'

const url = `https://catalogue.data.govt.nz/api/3/action/datastore_search?resource_id=${DIRECTORY_RESOURCE}&limit=5000`
const res = await fetch(url, { signal: AbortSignal.timeout(60_000) })
if (!res.ok) throw new Error(`目录 API 返回 ${res.status}`)
const { result } = await res.json()
if (result.records.length < result.total) throw new Error(`目录被截断：${result.records.length}/${result.total}`)

const records = result.records
  .filter(inScope)
  .sort((a, b) => a.School_Id - b.School_Id)
  .map(({ _id, ...r }) => r)
// 防止上游字段改名后用空数据覆盖好数据
if (records.length < 60) throw new Error(`只筛出 ${records.length} 所学校，字段可能已变更，已中止`)

await writeJson(path('data/sources/directory.json'), { retrieved: today(), records })
console.log(`目录：${records.length} 所学校`)
