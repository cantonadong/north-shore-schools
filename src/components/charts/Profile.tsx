import type {ReactNode} from 'react'
import {l,useI18n} from '../../lib/i18n'
import {CARE_LABEL,CLUB_LABEL,FACILITY_LABEL,LUNCH_LABEL,PER_LABEL,UNIFORM_KIND_LABEL,UNIFORM_KINDS,UNIFORM_LABEL} from '../../lib/metrics'
import type {CostItem,School} from '../../lib/types'

/** 一条官网信息：点来源看原网页，悬停看原文 */
function Cite({from:{url,quote},year}:{from:{url:string,quote:string},year?:number|null}){
  const {t}=useI18n()
  return <a className="whitespace-nowrap text-xs text-sea underline underline-offset-2" href={url} title={quote} target="_blank" rel="noreferrer">{year??t(l('来源','Source'))}</a>
}
const money=(v:number)=>'$'+v.toLocaleString('en-NZ',{minimumFractionDigits:Number.isInteger(v)?0:2})
const List=({children}:{children:ReactNode})=><ul className="space-y-1.5">{children}</ul>

export function Costs({s,item}:{s:School,item:CostItem}){
  const {t}=useI18n()
  const list=(s.profile?.costs??[]).filter(c=>c.item===item).sort((a,b)=>parseInt(a.years??'0')-parseInt(b.years??'0'))
  if(!list.length) return <>–</>
  return <List>{list.map((c,i)=><li key={i}>
    {c.years && <span className="text-muted">{t(l(`${c.years} 年级 `,`Year ${c.years} `))}</span>}
    <strong className="tabular-nums">{c.amount===null?t(l('未写金额','No amount stated')):c.max?`${money(c.amount)}–${money(c.max)}`:money(c.amount)}</strong>
    {c.amount!==null && c.per && <> {t(PER_LABEL[c.per])}</>}
    {c.basis && <> · {t(c.basis==='child'?l('每个孩子','per child'):l('每个家庭','per family'))}</>}
    {c.note?.zh && <span className="text-muted"> · {t(c.note)}</span>} <Cite from={c} year={c.asOf}/>
  </li>)}</List>
}
/** 校服网店标价：按种类合并，同类价格不同就给区间 */
export function UniformShop({s}:{s:School}){
  const {t}=useI18n()
  const x=s.uniformShop
  if(!x) return <>–</>
  return <><List>{UNIFORM_KINDS.map(k=>{
    const items=x.items.filter(i=>i.kind===k),p=items.map(i=>i.price)
    if(!p.length) return null
    const lo=Math.min(...p),hi=Math.max(...p)
    return <li key={k} title={items.map(i=>`${i.name} ${money(i.price)}`).join('\n')}>{t(UNIFORM_KIND_LABEL[k])} <strong className="tabular-nums">{lo===hi?money(lo):`${money(lo)}–${money(hi)}`}</strong></li>
  })}</List><a className="mt-1.5 inline-block text-xs text-sea underline underline-offset-2" href={x.url} target="_blank" rel="noreferrer">{x.shop} · {x.retrieved}</a></>
}
export function Life({s,k}:{s:School,k:'uniform'|'lunch'|'care'|'facilities'|'clubs'|'camps'|'destinations'}){
  const {t}=useI18n()
  const p=s.profile
  if(!p) return <>–</>
  if(k==='uniform') return p.uniform?<>{t(UNIFORM_LABEL[p.uniform.value])} <Cite from={p.uniform}/></>:<>–</>
  if(!p[k].length) return <>–</>
  return <List>
    {k==='lunch' && p.lunch.map((x,i)=><li key={i}>{t(LUNCH_LABEL[x.kind])}{x.note?.zh && <span className="text-muted"> · {t(x.note)}</span>} <Cite from={x}/></li>)}
    {k==='care' && p.care.map((x,i)=><li key={i}>{t(CARE_LABEL[x.kind])}{x.note?.zh && <span className="text-muted"> · {t(x.note)}</span>} <Cite from={x}/></li>)}
    {k==='facilities' && p.facilities.map((x,i)=><li key={i}><strong className="font-medium">{t(FACILITY_LABEL[x.key])}</strong>{x.year && <> {x.year}</>} <span className="text-muted">{t(x.note)}</span> <Cite from={x}/></li>)}
    {k==='clubs' && p.clubs.map((x,i)=><li key={i}><strong className="font-medium">{t(CLUB_LABEL[x.kind])}</strong> {x.names.map(n=>t(n)).join(t(l('、',', ')))} <Cite from={x}/></li>)}
    {k==='camps' && p.camps.map((x,i)=><li key={i}>{x.years && <span className="text-muted">{t(l(`${x.years} 年级 `,`Year ${x.years} `))}</span>}{t(x.note)} <Cite from={x}/></li>)}
    {k==='destinations' && p.destinations.map((x,i)=><li key={i}>{t(x)} <Cite from={x}/></li>)}
  </List>
}
