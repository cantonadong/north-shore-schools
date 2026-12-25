// 收藏：只存在这台设备的浏览器里，不进网址，也不上传
import { useSyncExternalStore } from 'react'
import { schoolById } from './data'

const KEY = 'favorites'
/** 认不出的内容和已不收录的学校忽略 */
export function parseFavorites(text: string | null): number[] {
  try {
    const v: unknown = JSON.parse(text ?? '[]')
    return Array.isArray(v) ? [...new Set(v)].filter((id): id is number => schoolById.has(id as number)) : []
  } catch {
    return []
  }
}
const read = () => {
  try { return parseFavorites(localStorage.getItem(KEY)) } catch { return [] }
}
let list = typeof localStorage === 'undefined' ? [] : read()
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((f) => f())
// 其他标签页改了收藏，这里跟着更新
const sync = (e: StorageEvent) => { if (e.key === KEY || e.key === null) { list = read(); notify() } }
function subscribe(f: () => void) {
  if (!listeners.size) window.addEventListener('storage', sync)
  listeners.add(f)
  return () => { listeners.delete(f); if (!listeners.size) window.removeEventListener('storage', sync) }
}
export function toggleFavorite(id: number) {
  list = list.includes(id) ? list.filter((x) => x !== id) : [...list, id]
  try { localStorage.setItem(KEY, JSON.stringify(list)) } catch { /* 隐私模式下只在本次打开期间有效 */ }
  notify()
}
export const useFavorites = () => useSyncExternalStore(subscribe, () => list)
