import { useState } from 'react'
import { l, useI18n } from '../lib/i18n'
import { BAND_KEYS, BAND_LABEL, eqiFit, latest, metricByKey, smallCohort, vsExpected, type MetricKey } from '../lib/metrics'
import type { AttainmentKey, Band } from '../lib/types'
import type { Row } from '../lib/query'
import { EmptyNote, SERIES, type ViewProps } from './shared'

export default function ScatterView({state,set,rows}:ViewProps & {rows:Row[]}) {
  const {t,lang}=useI18n()
  const [active,highlight]=useState<number>()
  if(state.level==='specialist') return <EmptyNote>{t(l('特教学校没有可比的学业数据。','Comparable results are unavailable for specialist schools.'))}</EmptyNote>
  const senior=state.level==='secondary'
  const options:MetricKey[]=senior?['l3','ue','degree','tertiary','l2','retention17']:['basics',...BAND_KEYS]
  const key=state.focus && options.includes(state.focus)?state.focus:options[0]
  const metric=metricByKey[key]
  const label=t(metric.label)
  const fit=key==='l3'
  const data=rows.flatMap(({school:s})=>{
    const value=metric.get(s)
    if(s.eqi===null || value===null || (senior && smallCohort(s))) return []
    const date=senior?latest(s,key as AttainmentKey)?.year:s.bands?.date.slice(0,7)
    return [{s,value,x:s.eqi,series:state.compare.indexOf(s.id),res:fit?vsExpected(s)!:0,
      text:[s.name,t(metricByKey.eqi.short)+' '+s.eqi,label+' '+metric.format(value,lang),date,t(metricByKey.roll.short)+' '+(s.roll??'–')].join(' · ')}]
  })
  const xs=data.map(d=>d.x)
  const span=Math.max(...xs)-Math.min(...xs)
  const tick=span>100?20:10
  const lo=Math.floor((Math.min(...xs)-3)/tick)*tick, hi=Math.ceil((Math.max(...xs)+3)/tick)*tick
  const ticks=data.length?Array.from({length:(hi-lo)/tick+1},(_,i)=>lo+i*tick):[]
  const floor=senior&&data.length?Math.floor((Math.min(...data.map(d=>d.value))-2)/10)*10:0
  const x=(v:number)=>100*(v-lo)/(hi-lo)
  const y=(v:number)=>senior?100*(100-v)/(100-floor):(6-v)*20
  const expected=(v:number)=>y(eqiFit.intercept+eqiFit.slope*v)
  const residuals=data.map(d=>d.res)
  const max=Math.max(0,...residuals), min=Math.min(0,...residuals)
  const named=data.filter(d=>d.series>=0 || (d.res!==0 && (d.res===max || d.res===min))).sort((a,b)=>b.value-a.value)
  const points=data.map(d=>{
    const near=data.filter(p=>p.value===d.value && Math.abs(x(p.x)-x(d.x))<4)
    const offset=senior?0:(near.sort((a,b)=>a.s.id-b.s.id).indexOf(d)-(near.length-1)/2)*Math.min(3,13/near.length)
    return {...d,left:x(d.x),top:y(d.value)+offset,slot:named.indexOf(d)}
  })
  // 校名直接贴在点旁；上下相邻的名字错开，避免重叠
  const labels=points.filter(p=>p.slot>=0).sort((a,b)=>a.top-b.top).map(p=>({...p,at:p.top}))
  labels.forEach((p,i)=>{if(i) p.at=Math.max(p.at,labels[i-1].at+6)})
  const high=data.filter(d=>d.value>=5).length
  const slope=Math.abs(eqiFit.slope*10).toFixed(1)
  const selected=points.find(d=>d.s.id===active)
  const values=data.map(d=>d.value)
  const range=!data.length?"":[...new Set([Math.min(...values),Math.max(...values)])].map(v=>metric.format(v,lang)).join(' – ')
  const missing=rows.length-data.length
  return <section className="min-w-0 space-y-3 text-sm">
    <label>{t(l('背景与成绩','Background and results'))} <select className="min-h-10 rounded-lg bg-sunken px-3" value={key} onChange={e=>set({focus:e.target.value as MetricKey})}>
      {options.map(k=><option key={k} value={k}>{t(metricByKey[k].label)}</option>)}</select></label>
    {data.length>0 && <>
      <h2 className="text-xl font-semibold">{t(fit?l(`EQI 每高 10，NCEA 3 级达成率平均低 ${slope} 个百分点`,`For every 10 points of EQI, the NCEA Level 3 rate is ${slope} points lower on average`):senior?l(`${data.length} 所学校的${label}在 ${range} 之间`,`${label} across ${data.length} schools: ${range}`):key==='basics'?l(`${data.length} 所学校中，${high} 所的读写数平均档位在 5/6 或以上`,`${high} of ${data.length} schools average 5/6 or higher across reading, writing and maths`):l(`${data.length} 所学校中，${high} 所的${label}达到“绝大多数”或以上`,`${label}: ${high} of ${data.length} schools are at “Most” or above`))}</h2>
      <p>{t(metric.hint)} {t(metricByKey.eqi.label)}{t(l('：',': '))}{t(metricByKey.eqi.hint)}</p>
      <div className="overflow-x-auto">
        <div className="min-w-[640px] py-10 pl-28 pr-10">
          <div className="relative h-96">
            {(senior?Array.from({length:(100-floor)/10+1},(_,i)=>floor+i*10):[1,2,3,4,5,6]).map(v=><div key={v} className="absolute w-full border-t border-line" style={{top:y(v)+'%'}}><span className="absolute right-full w-28 pr-3 text-right -translate-y-1/2 text-xs">{senior?v+'%':t(BAND_LABEL[v as Band])}</span></div>)}
            {ticks.map(v=><span key={v} className="absolute top-full mt-3 -translate-x-1/2 text-xs text-muted" style={{left:x(v)+'%'}}>{v}</span>)}
            <svg className="absolute size-full overflow-visible pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
              {fit && <line x1="0" x2="100" y1={expected(lo)} y2={expected(hi)} stroke="var(--sea)" strokeDasharray="5 4" vectorEffect="non-scaling-stroke"/>}
            </svg>
            {points.map(p=><button key={p.s.id} aria-label={p.text} className="absolute grid pointer-fine:size-auto size-10 -translate-1/2 place-items-center hover:z-10 focus:z-10" style={{left:p.left+'%',top:p.top+'%'}}
              onFocus={()=>highlight(p.s.id)} onMouseEnter={()=>highlight(p.s.id)} onMouseLeave={()=>highlight(undefined)} onBlur={()=>highlight(undefined)} onKeyDown={e=>{if(e.key==='Escape') highlight(undefined)}} onClick={()=>set({open:p.s.id})}>
              <span className="rounded-full border border-surface" style={{background:SERIES[p.series]??'var(--sea)',width:senior?Math.max(8,Math.sqrt(p.s.roll??0)*.46):11,aspectRatio:1}}/>
            </button>)}
            {labels.map(p=><span key={p.s.id} aria-hidden className="pointer-events-none absolute -translate-y-1/2 whitespace-nowrap text-xs font-medium" style={{top:p.at+'%',...(p.left>65?{right:'calc('+(100-p.left)+'% + 16px)'}:{left:'calc('+p.left+'% + 16px)'})}}>{p.s.name} {fit && metricByKey.vsExpected.format(p.res,lang)}</span>)}
            {selected && <div role="tooltip" className="pointer-events-none absolute z-20 w-52 rounded-lg bg-surface p-2 shadow" style={{left:'clamp(0px,'+selected.left+'%,100% - 13rem)',top:Math.min(72,Math.max(0,selected.top-27))+'%'}}>{selected.text}</div>}
          </div>
        </div>
      </div>
      <p className="text-center">{t(metricByKey.eqi.label)}</p>
      <p>{t(senior?l('圆点大小表示在校人数。','Dot size indicates roll.'):l('同档相近的点上下错开以减少重叠。','Nearby points in the same band are offset vertically to reduce overlap.'))}
      {fit && t(l(`虚线为同等背景的预期值（全样本 R² = ${eqiFit.r2.toFixed(2)}，n = ${eqiFit.n}），校名旁为差值（百分点）。`,` Dashed line shows expected results for the same EQI (full sample R² = ${eqiFit.r2.toFixed(2)}, n = ${eqiFit.n}). Labels show differences in percentage points.`))}</p>
    </>}
    <p className="text-muted">{t(l(`${missing} 所未显示，缺少 EQI 或成绩${senior?'，或样本小':''}。`,`${missing} omitted due to missing EQI or results${senior?' or a small cohort':''}.`))}</p>
    <details>
      <summary className="py-3">{t(l('查看数据表','View data table'))}</summary>
      <div className="overflow-auto">
        <table className="w-full min-w-[560px] text-left [&_td]:p-2">
          <thead><tr>
            <th>{t(l('学校','School'))}</th><th>{t(metricByKey.eqi.short)}</th>
            <th>{label}</th><th>{t(l('日期','Date'))}</th><th>{t(metricByKey.roll.label)}</th>
            {fit && <th>{t(metricByKey.vsExpected.label)}</th>}
          </tr></thead>
          <tbody>{data.map(d=><tr className="border-t border-line" key={d.s.id}>
            <td><button className="min-h-10 text-left text-sea" onClick={()=>set({open:d.s.id})}>{d.s.name}</button></td>
            <td>{d.x}</td><td>{metric.format(d.value,lang)}</td>
            <td>{senior?latest(d.s,key as AttainmentKey)?.year:d.s.bands?.date.slice(0,7)}</td>
            <td>{d.s.roll??'–'}</td>{fit && <td>{metricByKey.vsExpected.format(d.res,lang)}</td>}
          </tr>)}</tbody>
        </table>
      </div>
    </details>
  </section>
}
