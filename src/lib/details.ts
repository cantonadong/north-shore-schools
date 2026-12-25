// 官网原文、来源和校服商品：体积大，只在打开详情或对比时用，不进首屏
import { useEffect, useState } from 'react'
import type { Details } from './types'

type All = Record<string, Details>
let loaded: All | null = null
export const loadDetails = async () => (loaded ??= (await import('../data/details.json')).default as unknown as All)

/** null = 还在加载，false = 加载失败 */
export function useDetails() {
  const [all, setAll] = useState<All | null | false>(loaded)
  useEffect(() => {
    let live = true
    if (!all) loadDetails().then((x) => live && setAll(x), () => live && setAll(false))
    return () => { live = false }
  }, [])
  return all
}