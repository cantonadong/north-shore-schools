import {useLayoutEffect,useRef} from 'react'
import {l,useI18n} from '../lib/i18n'
import {concerns,inLevel,levelOf} from '../lib/metrics'
import {MAX_COMPARE,switchLevel} from '../lib/query'
import type {School} from '../lib/types'
import type {ViewProps} from './shared'
import {Evidence,Tags} from './charts/Evidence'

export function SchoolDrawer({state,set,toggleCompare,school:s,onClose}:ViewProps & {school:School|null;onClose:()=>void}){
  const {t}=useI18n()
  const ref=useRef<HTMLDialogElement>(null)
  useLayoutEffect(()=>{
    const dialog=ref.current
    if(!dialog) return
    const previous=document.body.style.overflow
    document.body.style.overflow='hidden'
    dialog.showModal()
    return ()=>{dialog.close();document.body.style.overflow=previous}
  },[s])
  if(!s) return null
  const selected=state.compare.includes(s.id)
  const full=!selected && state.compare.length>=MAX_COMPARE
  return <dialog ref={ref} aria-labelledby="school-title" onCancel={e=>{e.preventDefault();onClose()}}
    onClick={e=>{if(e.target===e.currentTarget) onClose()}}
    className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-none bg-surface text-ink backdrop:bg-ink/30 sm:w-[560px]">
    <div className="min-h-full px-4 pb-10 sm:px-7">
      <header className="sticky top-0 z-20 bg-surface py-4">
        <button className="float-right min-h-10 min-w-10 text-xl" aria-label={t(l('关闭','Close'))} onClick={onClose}>×</button>
        <h2 className="text-2xl font-semibold" id="school-title">{s.name}</h2>
        <p className="my-2 text-sm">{s.address}</p><Tags s={s}/>
        {concerns(s).length>0 && <div className="mt-3 rounded-lg bg-sunken p-3 text-sm"><strong>{t(l('不推荐，理由：','Not recommended because:'))}</strong><ul className="list-disc pl-5">{concerns(s).map(c=><li key={c.en}>{t(c)}</li>)}</ul></div>}
        <button disabled={full} aria-pressed={selected} className="mt-3 min-h-10 rounded-lg bg-accent px-4 text-sm text-on-accent disabled:bg-sunken disabled:text-muted" onClick={()=>toggleCompare(s.id)}>
          {t(selected?l('移出对比','Remove from comparison'):full?l('已选满四所学校','Four schools selected'):l('加入对比','Add to comparison'))}
        </button>
        <button className="mt-3 ml-2 min-h-10 rounded-lg bg-sunken px-4 text-sm" onClick={()=>set({...(inLevel(s,state.level)?{}:switchLevel(levelOf(s))),view:'map',zoneOf:s.id,open:null})}>
          {t(s.zoned?l('在地图上看学区','Show zone on map'):l('在地图上查看','Show on map'))}
        </button>
        {s.feedback && <button className="mt-3 ml-2 min-h-10 rounded-lg bg-sunken px-4 text-sm" onClick={()=>{const d=ref.current,row=d?.querySelector('#reviews');if(d&&row) d.scrollTop+=row.getBoundingClientRect().top-(d.querySelector('header')?.offsetHeight??0)}}>
          {t(l(`看 ${s.feedback.n} 条评价`,`Read ${s.feedback.n} comments`))}
        </button>}
      </header>
      <Evidence list={[s]}/>
    </div>
  </dialog>
}
