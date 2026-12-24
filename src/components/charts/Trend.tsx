import {useState} from 'react'
import {l,useI18n} from '../../lib/i18n'
import {metricByKey} from '../../lib/metrics'
import type {School,AttainmentKey} from '../../lib/types'
import {SERIES} from '../shared'

export const exams:AttainmentKey[]=['l3','ue','degree','tertiary','l2','retention17','l1']
export function Trend({list,mini}:{list:School[],mini?:AttainmentKey}){
  const {t,lang}=useI18n()
  const [key,change]=useState<AttainmentKey>('l3')
  const k=mini??key
  const m=metricByKey[k]
  const lines=list.map((s,i)=>({s,color:mini?'var(--sea)':SERIES[i],pts:s.attainment?.[k]??[]})).filter(d=>d.pts.length)
  // 各指标的年份不同（升学数据比 NCEA 晚一届），横轴按数据取
  const years=lines.flatMap(d=>d.pts.map(p=>p.year)),first=Math.min(...years),span=Math.max(1,Math.max(...years)-first)
  const values=lines.flatMap(d=>d.pts.map(p=>p.value))
  const low=Math.max(0,Math.floor(Math.min(...values))-2),high=Math.min(100,Math.ceil(Math.max(...values))+2)
  const y=(v:number)=>100*(high-v)/(high-low)
  const x=(year:number)=>100*(year-first)/span
  let end=-24
  return <div className={mini?'my-4 mx-4':'p-4'}>
    {!mini && <select aria-label={t(l('趋势指标','Trend metric'))} className="min-h-10 bg-sunken rounded-lg px-2" value={k} onChange={e=>change(e.target.value as AttainmentKey)}>{exams.map(a=><option key={a} value={a}>{t(metricByKey[a].label)}</option>)}</select>}
    {!lines.length?'–':<div className={mini?'relative h-10':'relative my-10 ml-12 mr-60 h-60'}>
      {!mini && [low,high].map(v=><div key={v} className="absolute w-full border-t border-line" style={{top:y(v)+'%'}}><span className="whitespace-nowrap absolute right-full pr-2 -translate-y-1/2">{v}%</span></div>)}
      {!mini && [...new Set(years)].sort().map(v=><span key={v} className="absolute top-full mt-3 -translate-x-1/2 whitespace-nowrap" style={{left:x(v)+'%'}}>{v}</span>)}
      {lines.sort((a,b)=>b.pts.at(-1)!.value-a.pts.at(-1)!.value).map(({s,color,pts},i)=>{
        const last=pts.at(-1)!
        end=Math.min(100-23*(lines.length-i-1),Math.max(end+23,y(last.value)))
        return <div key={s.id}>
          <svg className="absolute size-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
            {pts.slice(1).map((p,j)=>p.year-pts[j].year===1 && <line key={p.year} x1={x(pts[j].year)} y1={y(pts[j].value)} x2={x(p.year)} y2={y(p.value)} stroke={color} strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke"/>)}
            {!mini && <line x1={x(last.year)} y1={y(last.value)} x2="100" y2={end} stroke={color} vectorEffect="non-scaling-stroke"/>}
          </svg>
          {!mini && <span className="absolute left-full ml-3 w-56 -translate-y-1/2 text-xs" style={{top:end+'%'}}><i className="inline-block size-2 rounded-full" style={{background:color}}/> {s.name} {m.format(last.value,lang)}</span>}
          {pts.map(p=><a key={p.year} href={p.url} target="_blank" rel="noreferrer" style={{left:x(p.year)+'%',top:y(p.value)+'%'}} className="group absolute grid size-10 place-items-center -translate-1/2 focus:z-20 hover:z-20">
            <span className="size-2 rounded-full" style={{background:color}}/>
            <span className="absolute bottom-full w-max max-w-40 bg-surface p-1 text-xs opacity-0 pointer-events-none group-hover:opacity-100 group-focus:opacity-100">{!mini && s.name} {p.year} · {m.format(p.value,lang)}</span>
          </a>)}
        </div>
      })}
    </div>}
  </div>
}
