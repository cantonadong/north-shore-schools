import {useState} from 'react'
import {schoolById,schools} from '../lib/data'
import {useFavorites} from '../lib/favorites'
import {l,useI18n} from '../lib/i18n'
import {LEVELS,LEVEL_LABEL,concerns,inLevel,levelOf,metricsFor,metricByKey,smallCohort} from '../lib/metrics'
import {matchesText,MAX_COMPARE} from '../lib/query'
import type {School} from '../lib/types'
import {LowBadge,SERIES,type ViewProps} from './shared'
import {Evidence,Tags} from './charts/Evidence'

const presets={primary:[[1242,1387,1343],[1231,1244,1573],[1226,1541,1260]],intermediate:[[1386,1396,1524]],secondary:[[28,38,37,36]],specialist:[]}
const resolve=(ids:number[])=>ids.map(id=>schoolById.get(id)).filter((s):s is School=>!!s)

export default function CompareView({state,set,toggleCompare}:ViewProps){
  const {t,lang}=useI18n()
  const [q,search]=useState('')
  const list=resolve(state.compare)
  const saved=resolve(useFavorites()).filter(s=>inLevel(s,state.level)).slice(0,MAX_COMPARE)
  const level=state.level
  // 一贯制学校属于两个学段：优先用当前栏目的学段作共同口径
  const shared=[level,...LEVELS].find(k=>list.every(s=>inLevel(s,k)))
  const mixed=list.length>0 && !shared
  // 已选中或从链接带来的学校保留；建议和搜索遵守“不推荐默认隐藏”
  const visible=schools.filter(s=>state.showLow||!concerns(s).length)
  const pool=visible.filter(s=>levelOf(s)===level)
  const sets=presets[level].map(ids=>resolve(ids).filter(s=>visible.includes(s))).filter(group=>group.length>1)
  for(let i=0;sets.length<3 && i<pool.length;i++){
    const group=pool.slice(i,i+3)
    if(group.length>1 && !sets.some(g=>g.length===group.length && group.every(s=>g.includes(s)))) sets.push(group)
  }
  const insights:string[]=[]
  if(list.length>=2){
    const metrics=mixed||!shared?[metricByKey.roll,metricByKey.eqi,metricByKey.intlPct]:metricsFor(shared)
    for(const m of metrics){
      if(m.key==='eroOld') continue // 与合并项数值相同
      const data=list.flatMap(s=>{
        const v=m.get(s)
        return v===null || (m.better && smallCohort(s))?[]:[{s,v}]
      }).sort((a,b)=>b.v-a.v)
      if(data.length<2) continue
      const describe=({s,v}:typeof data[number])=>{
        const date=m.group==='basics'?s.bands?.date:m.group==='ero'?s.ero?.latest?.date:null
        return s.name+' ('+m.format(v,lang)+(date?', '+date.slice(0,7):'')+')'
      }
      const a=describe(data[0]),b=describe(data.at(-1)!),label=t(m.label)
      insights.push(t(m.format(data[0].v,lang)===m.format(data.at(-1)!.v,lang)
        ?l(`${label}：${a} 与 ${b} 相同。`,`${a} and ${b} have the same result for ${label}.`)
        :l(`${label}：${a} 高于 ${b}。`,`${label} is higher at ${a} than at ${b}.`)))
      if(insights.length===4) break
    }
    for(const s of list){
      if(insights.length>=3) break
      if(s.years) insights.push(t(l(`${s.name} 开设 ${s.years.join('–')} 年级。`,`${s.name} teaches Years ${s.years.join('–')}.`)))
    }
  }
  return <section className="min-w-0 space-y-4 text-sm">
    {mixed && <p>{t(l('不同学段的成绩不能直接比较。','Results across different school levels are not directly comparable.'))}</p>}
    {insights.length>0 && <div className="space-y-2"><h2 className="text-xl font-semibold">{t(l('一眼看差别','At a glance'))}</h2>{insights.map(line=><p key={line}>{line}</p>)}</div>}
    {list.length<2 && <div className="flex flex-wrap gap-2">{saved.length>1 && <button className="min-h-10 rounded-lg bg-sea-soft px-3 text-left font-semibold" onClick={()=>set({compare:saved.map(s=>s.id)})}>★ {t(l('对比收藏：','Compare favourites: '))}{saved.map(s=>s.name).join(' · ')}</button>}{sets.map(group=><button key={group[0].id+'-'+group.length} className="min-h-10 rounded-lg bg-sea-soft px-3 text-left" onClick={()=>set({compare:group.map(s=>s.id)})}>{group.map(s=>s.name).join(' · ')}</button>)}</div>}
    {list.length<MAX_COMPARE && <details open={list.length<2}>
      <summary className="py-3 font-medium text-sea">{t(l('添加学校（最多四所）','Add schools (up to four)'))}</summary>
      <input type="search" value={q} onChange={e=>search(e.target.value)} aria-label={t(l('搜索学校','Search schools'))} placeholder={t(l('校名或街区','School or suburb'))} className="min-h-10 w-full rounded-lg bg-surface px-3"/>
      <div className="max-h-56 overflow-auto">{LEVELS.map(k=>{
        const matches=visible.filter(s=>levelOf(s)===k&&!list.includes(s)&&matchesText(s,q))
        return matches.length>0 && <div key={k}><h3 className="py-2 font-semibold">{t(LEVEL_LABEL[k])}</h3>{matches.map(s=><button key={s.id} className="min-h-10 px-2 text-left hover:bg-sea-soft" onClick={()=>{toggleCompare(s.id);search('')}}>+ {s.name} <LowBadge school={s}/></button>)}</div>
      })}</div>
    </details>}
    {!!list.length && <Evidence list={list} header={(s,i)=><>
      <button className="float-right size-10" aria-label={t(l('移除 '+s.name,'Remove '+s.name))} onClick={()=>toggleCompare(s.id)}>×</button>
      <button className="min-h-10 text-left" onClick={()=>set({open:s.id})}><i className="inline-block size-3 rounded-full" style={{background:SERIES[i]}}/> {s.name}</button> <LowBadge school={s}/>
      <Tags s={s}/>
    </>}/>}
  </section>
}
