// 极简双语：文案写成 { zh, en }，用 t() 取当前语言。默认中文。
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import zhText from '../../data/manual/zh.json'

export type Lang = 'zh' | 'en'
export interface L { zh: string; en: string }
export const l = (zh: string, en: string): L => ({ zh, en })

const dictionary = zhText as Record<string, string>
/** ERO 英文原文的中文译文；没有译文返回 null */
export const translated = (source: string) => dictionary[source] ?? null

interface Ctx { lang: Lang; setLang: (v: Lang) => void; t: (v: L) => string }
const Context = createContext<Ctx>({ lang: 'zh', setLang: () => {}, t: (v) => v.zh })
export const useI18n = () => useContext(Context)

function initial(): Lang {
  const q = new URLSearchParams(location.search).get('lang')
  if (q === 'en' || q === 'zh') return q
  try {
    return localStorage.getItem('lang') === 'en' ? 'en' : 'zh'
  } catch {
    return 'zh'
  }
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(initial)
  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en-NZ'
    document.title = lang === 'zh' ? '北岸公立学校对比' : 'North Shore Public Schools'
    try {
      localStorage.setItem('lang', lang)
    } catch { /* 隐私模式下忽略 */ }
  }, [lang])
  const value = useMemo(() => ({ lang, setLang, t: (v: L) => v[lang] }), [lang])
  return <Context.Provider value={value}>{children}</Context.Provider>
}

/** ERO 引文：中文界面显示译文 + 可展开英文原文；英文界面只显示原文 */
export function Quote({ text, className = '' }: { text: string; className?: string }) {
  const { lang } = useI18n()
  const [open, setOpen] = useState(false)
  const zh = translated(text)
  if (lang === 'en' || !zh) return <span lang="en" className={className}>{text}</span>
  return (
    <span className={className}>
      {zh}{' '}
      <button type="button" aria-expanded={open} onClick={(e) => { e.stopPropagation(); setOpen(!open) }} className="text-xs text-sea underline underline-offset-2">
        {open ? '收起原文' : '原文'}
      </button>
      {open && <span lang="en" className="mt-1 block text-xs text-muted">{text}</span>}
    </span>
  )
}
