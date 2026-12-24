import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Moon, Sun, Link2, Info, SlidersHorizontal, Waves } from 'lucide-react'
import { dataset, schools, schoolById } from './lib/data'
import { l, useI18n } from './lib/i18n'
import { LEVELS, LEVEL_LABEL, LEVEL_YEARS, concerns, inLevel, metricsFor } from './lib/metrics'
import { filterSchools, fromQuery, MAX_COMPARE, rankSchools, switchLevel, toQuery, type State, type View } from './lib/query'
import { AboutDialog } from './components/AboutDialog'
import { activeFilters, FilterPanel } from './components/FilterPanel'
import { CompareTray } from './components/CompareTray'
import { RankView } from './components/RankView'
import { SchoolDrawer } from './components/SchoolDrawer'

const load = {map:()=>import('./components/MapView'), scatter:()=>import('./components/ScatterView'), compare:()=>import('./components/CompareView')}
const MapView = lazy(load.map)
const ScatterView = lazy(load.scatter)
const CompareView = lazy(load.compare)
/** 指针移到或聚焦到标签时就开始下载，点开时基本不用等 */
const preload = (view:View) => { if (view!=='rank') load[view]().catch(()=>{}) }

function readState() {
  const s = fromQuery(location.search)
  s.compare = s.compare.filter(id=>schoolById.has(id))
  if (s.open && !schoolById.has(s.open)) s.open = null
  if (s.level==='specialist' || (s.sort!=='score' && s.sort!=='name' && !metricsFor(s.level).some(m=>m.key===s.sort))) {
    Object.assign(s,{sort:switchLevel(s.level).sort,dir:switchLevel(s.level).dir})
  }
  return s
}

export default function App() {
  const {t,lang,setLang} = useI18n()
  const [state,update] = useState(readState)
  const {view,level,compare,open} = state
  const [full,warn] = useState(false)
  const [dark,setDark] = useState(document.documentElement.dataset.theme==='dark')
  const [copied,feedback] = useState(false)
  const sheet = useRef<HTMLDialogElement>(null)
  const about = useRef<HTMLDialogElement>(null)
  const previous = useRef(state)
  useEffect(()=>{
    const pop = ()=>{
      previous.current = readState()
      update(previous.current)
      setLang(new URLSearchParams(location.search).get('lang')==='en'?'en':'zh')
      sheet.current?.close()
      about.current?.close()
    }
    window.addEventListener('popstate',pop)
    return ()=>window.removeEventListener('popstate',pop)
  },[setLang])
  useEffect(()=>{
    const old = previous.current
    const push = old.view!==view || old.level!==level || (open && old.open!==open)
    const params = new URLSearchParams(toQuery(state))
    if (lang==='en') params.set('lang',lang)
    const url = new URL(location.href)
    url.search = params.toString()
    history[push?'pushState':'replaceState'](null,'',url)
    previous.current = state
  },[state,lang,view,level,open])
  useEffect(()=>{
    const media = matchMedia('(prefers-color-scheme: dark)')
    const sync = ()=>{
      try { if (localStorage.getItem('theme')) return } catch {}
      setDark(media.matches)
    }
    media.addEventListener('change',sync)
    return ()=>media.removeEventListener('change',sync)
  },[])
  useEffect(()=>{
    document.documentElement.dataset.theme = dark?'dark':'light'
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content',getComputedStyle(document.body).backgroundColor)
  },[dark])
  useEffect(()=>{
    if (!full && !copied) return
    const timer = setTimeout(()=>{warn(false); feedback(false)},2600)
    return ()=>clearTimeout(timer)
  },[full,copied])
  function set(patch:Partial<State>) {
    update(old=>({...old,...patch}))
  }
  function toggleCompare(id:number) {
    if (!schoolById.has(id)) return
    if (compare.includes(id)) { warn(false); set({compare:compare.filter(n=>n!==id)}) }
    else if (compare.length>=MAX_COMPARE) warn(true)
    else set({compare:[...compare,id]})
  }
  const props = {state,set,toggleCompare}
  const rows = rankSchools(filterSchools(schools,state),state)
  const low = filterSchools(schools,{...state,showLow:true}).filter(s=>concerns(s).length).length
  const tabs = {rank:l('排名','Ranking'),map:l('地图','Map'),scatter:l('背景与成绩','Context & results'),compare:l(`对比 (${compare.length})`,`Compare (${compare.length})`)}
  const copy = t(copied?l('已复制','Copied'):l('复制链接','Copy link'))
  const info = t(l('数据说明','About the data'))
  const filters = t(l('筛选','Filters'))
  const controls = 'inline-flex min-h-10 min-w-10 items-center justify-center gap-2 rounded-lg px-2 hover:bg-sunken'
  return <div className={'mx-auto max-w-[1600px] px-3 text-sm sm:px-6 xl:px-10 '+(compare.length && view!=='compare'?'pb-64 md:pb-36':'pb-24')}>
    <header className="flex flex-wrap items-center justify-between gap-2 py-5 md:py-7">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight sm:text-2xl"><Waves className="text-sea"/>{t(l('北岸公立学校','North Shore public schools'))}</h1>
        <p className="mt-1 text-xs text-muted">{t(l(`共 ${schools.length} 所 · 目录更新于 ${dataset.updated.directory}`,`${schools.length} schools · Directory updated ${dataset.updated.directory}`))}</p>
      </div>
      <div className="flex items-center gap-1">
        <div role="group" aria-label={t(l('语言','Language'))} className="mr-1 flex rounded-lg bg-sunken p-1">
          {(['zh','en'] as const).map(k=><button key={k} lang={k==='zh'?'zh-CN':'en'} aria-pressed={lang===k} onClick={()=>setLang(k)} className="min-h-8 min-w-10 rounded-md px-2 text-muted aria-pressed:bg-surface aria-pressed:font-semibold aria-pressed:text-ink">{k==='zh'?'中文':'EN'}</button>)}
        </div>
        <button className={controls} aria-label={t(l('深色模式','Dark mode'))} aria-pressed={dark} onClick={()=>{
          try { localStorage.setItem('theme',dark?'light':'dark') } catch {}
          setDark(!dark)
        }}>{dark?<Sun size={18}/>:<Moon size={18}/>}</button>
        <button className={controls} title={copy} aria-label={copy} onClick={async()=>{
          try { await navigator.clipboard.writeText(location.href); feedback(true) }
          catch { window.prompt(copy,location.href) }
        }}><Link2 size={18}/><span role="status" className={copied?'':'hidden sm:inline'}>{copy}</span></button>
        <button className={controls} title={info} aria-label={info} onClick={()=>about.current?.showModal()}><Info size={18}/><span className="hidden sm:inline">{info}</span></button>
      </div>
    </header>
    <nav className="grid grid-cols-2 gap-1 rounded-xl bg-sunken p-1 sm:grid-cols-4">
      {LEVELS.map(k=><button key={k} className="rounded-lg py-3 font-semibold aria-pressed:bg-surface aria-pressed:text-sea md:text-lg" aria-pressed={level===k} onClick={()=>level!==k && set(switchLevel(k))}>
        {t(LEVEL_LABEL[k])} <span className="text-sm font-normal text-muted">{schools.filter(s=>inLevel(s,k)).length}</span>
        {LEVEL_YEARS[k] && <span className="block text-xs font-normal text-muted">{t(l(`${LEVEL_YEARS[k]} 年级`,`Years ${LEVEL_YEARS[k]}`))}</span>}
      </button>)}
    </nav>
    {level==='intermediate' && <p className="mt-3 max-w-prose text-muted">{t(l('这里包含所有开设 7–8 年级的学校：独立初中，以及同时教 7–8 年级的小学、中学和一贯制学校。后三类的官方结论针对全校，不只是 7–8 年级，对比时请留意。','Every school that teaches Years 7–8: intermediates, plus primary, secondary and composite schools that include those years. For the latter, official findings cover the whole school, not just Years 7–8.'))}</p>}
    <div className="my-4 flex items-center justify-between">
      <nav className="fixed inset-x-0 bottom-0 z-40 flex h-16 items-stretch border-t border-line bg-surface md:static md:h-12 md:border-0 md:bg-bg">
        {(Object.keys(tabs) as View[]).map(k=><button key={k} aria-pressed={view===k} onClick={()=>set({view:k})} onPointerEnter={()=>preload(k)} onFocus={()=>preload(k)}
          className="flex-1 border-b-2 border-transparent px-1 text-muted aria-pressed:border-sea aria-pressed:font-semibold aria-pressed:text-sea md:flex-auto md:px-6">{t(tabs[k])}</button>)}
      </nav>
      {view!=='compare' && <button className={controls+' bg-surface lg:hidden'} onClick={()=>sheet.current?.showModal()}><SlidersHorizontal size={16}/>{filters} ({activeFilters(state,t).length})</button>}
    </div>
    <div className={view==='compare'?'':'lg:grid lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-5'}>
      {view!=='compare' && <aside className="sticky top-3 hidden max-h-[calc(100dvh-1.5rem)] overflow-auto lg:block"><FilterPanel {...props}/></aside>}
      <main className="min-w-0">
        {view!=='compare' && low>0 && <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 rounded-xl bg-surface px-4 py-2">
          <p>{t(state.showLow?l(`正在显示 ${low} 所不推荐的学校`,`Showing ${low} not recommended`):l(`已隐藏 ${low} 所不推荐的学校`,`${low} not recommended, hidden`))} <span className="text-xs text-muted">{t(l('依据官方数据：读写数、NCEA 或 ERO 评级偏低','Based on official data: low reading, writing and maths, NCEA or ERO results'))}</span></p>
          <button className="min-h-10 font-semibold text-sea underline underline-offset-4" onClick={()=>set({showLow:!state.showLow})}>{t(state.showLow?l('隐藏','Hide'):l('显示','Show'))}</button>
        </div>}
        <Suspense fallback={<p>{t(l('加载中…','Loading…'))}</p>}>
          {view==='rank'?<RankView {...props} rows={rows}/>:view==='map'?<MapView {...props} rows={rows}/>:view==='scatter'?<ScatterView {...props} rows={rows}/>:<CompareView {...props}/>}
        </Suspense>
      </main>
    </div>
    <dialog ref={sheet} aria-label={filters} className="m-0 h-dvh max-h-dvh w-96 max-w-full bg-surface text-ink">
      <form method="dialog" className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-surface px-4 py-2">
        <strong>{filters}</strong><button className={controls+' text-sea'}>{t(l(`查看 ${rows.length} 所学校`,`Show schools (${rows.length})`))}</button>
      </form>
      <FilterPanel {...props}/>
    </dialog>
    <CompareTray {...props} full={full}/>
    <AboutDialog ref={about}/>
    <SchoolDrawer {...props} school={schoolById.get(open ?? -1) ?? null} onClose={()=>set({open:null})}/>
  </div>
}
