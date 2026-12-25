import { schools } from '../lib/data'
import { l, useI18n, type L } from '../lib/i18n'
import { AREA_LABEL, AUTHORITY_LABEL, BAND_KEYS, BAND_LABEL, compactAreas, DISTRICT_KEYS, DISTRICT_LABEL, DISTRICTS_OF, GENDER_LABEL, HAS_KEYS, HAS_LABEL, hasIt, inLevel, metricByKey, type MetricKey, TAG_KEYS, tagLabel, tagsOf, ZONE_RULE, ZONE_URL } from '../lib/metrics'
import { defaults, filterSchools, UPTO, type State } from '../lib/query'
import type { Area, Band, District } from '../lib/types'
import type { ViewProps } from './shared'

export const clearFilters = {
  q:'', upTo:defaults.upTo, areas:[], authority:[], gender:[], zone:defaults.zone,
  report:defaults.report, noDonations:false, tags:[], has:[], min:{}, max:{},
}
const any = l('不限','Any')
const zone = {any, yes:l('有','Yes'), no:l('无','No')}
const years = {any, '6':l('读到 6 年级','To Year 6'), '8':l('读到 8 年级或更高','To Year 8 or above'),
  mid:l('独立初中（只有 7–8 年级）','Years 7–8 only'), low:l('从小学一路读上来','Starts in primary'), high:l('可继续读 9 年级以上','Continues past Year 8')}
const report = {any, new:l('新版（2026 年中起）','New (from mid-2026)'), old:l('旧版','Older')}
const donations = l('除学校露营外不征求捐款','No donation requests except school camps')
const maxRoll = Math.max(...schools.map(s => s.roll ?? 0))

/** 正在生效的筛选，以及去掉它要改的状态 */
export function activeFilters(s:State,t:(v:L)=>string) {
  const without = <T,>(list:T[],x:T) => list.filter(y=>y!==x)
  const on = (label:string|false,patch:Partial<State>) => label ? [{label,patch}] : []
  return [...on(s.q.trim(),{q:''}), ...on(s.upTo !== 'any' && t(years[s.upTo]),{upTo:'any'}),
    ...compactAreas(s.areas).flatMap(a=>on(t({...AREA_LABEL,...DISTRICT_LABEL}[a]),{areas:s.areas.filter(d=>d!==a && !DISTRICTS_OF[a as Area]?.includes(d))})),
    ...s.authority.flatMap(a=>on(t(AUTHORITY_LABEL[a]),{authority:without(s.authority,a)})), ...s.gender.flatMap(g=>on(t(GENDER_LABEL[g]),{gender:without(s.gender,g)})),
    ...on(s.zone !== 'any' && t(l(`学区：${zone[s.zone].zh}`,`Enrolment zone: ${zone[s.zone].en}`)),{zone:'any'}),
    ...on(s.report !== 'any' && t(l(`ERO 报告：${report[s.report].zh}`,`ERO report: ${report[s.report].en}`)),{report:'any'}), ...on(s.noDonations && t(donations),{noDonations:false}),
    ...s.has.flatMap(k=>on(t(l(`有${HAS_LABEL[k].zh}`,`Has: ${HAS_LABEL[k].en}`)),{has:without(s.has,k)})),
    ...s.tags.flatMap(k=>on(k[0]==='-'?t(l(`排除：${tagLabel(k).zh}`,`Excluding: ${tagLabel(k).en}`)):t(tagLabel(k)),{tags:without(s.tags,k)})),
    ...(['min','max'] as const).flatMap(b => Object.entries(s[b]).flatMap(([k,v]) =>
      on(t(metricByKey[k as MetricKey].short) + (b==='min'?' ≥ ':' ≤ ') + (metricByKey[k as MetricKey].group==='basics'?t(BAND_LABEL[v as Band]):v),{[b]:Object.fromEntries(Object.entries(s[b]).filter(([x])=>x!==k))})))
  ]
}

const select = 'min-h-10 max-w-full rounded-lg border border-line bg-surface px-2'
export function FilterPanel({state:s,set}:ViewProps) {
  const {t,lang} = useI18n()
  function choices(key:'authority'|'gender', title:L, labels:Record<string,L>) {
    const selected:string[] = s[key]
    return <fieldset><legend className="mb-1 font-semibold">{t(title)}</legend>
      {Object.entries(labels).map(([id,label]) => {
        const checked = selected.includes(id)
        const count = filterSchools(schools,{...s,[key]:[id]}).length
        return <label key={id} className="my-1 flex min-h-10 cursor-pointer items-center gap-2 rounded-lg px-2 hover:bg-sunken has-checked:bg-sea-soft">
          <input type="checkbox" checked={checked} onChange={() => set({[key]:checked ? selected.filter(x=>x!==id) : [...selected,id]})}/>
          {t(label)}<span className="ml-auto text-muted">{count}</span>
        </label>
      })}
    </fieldset>
  }
  const countIn = (areas:District[]) => filterSchools(schools,{...s,areas}).length
  const pickAreas = (list:District[],on:boolean) => set({areas:DISTRICT_KEYS.filter(d=>list.includes(d)?on:s.areas.includes(d))})
  const box = 'flex min-h-10 cursor-pointer items-center gap-2 rounded-lg px-2 hover:bg-sunken has-checked:bg-sea-soft'
  const areas = <fieldset><legend className="mb-1 font-semibold">{t(l('区域','Area'))}</legend>
    {(Object.keys(DISTRICTS_OF) as Area[]).map(a=>{
      const list = DISTRICTS_OF[a]
      const on = list.filter(d=>s.areas.includes(d)).length
      return <div key={a} className="my-1">
        <label className={box+' font-medium'}>
          <input type="checkbox" checked={on===list.length} ref={e=>{ if (e) e.indeterminate = on>0 && on<list.length }} onChange={()=>pickAreas(list,on<list.length)}/>
          {t(AREA_LABEL[a])}<span className="ml-auto text-muted">{countIn(list)}</span>
        </label>
        <div className="ml-4 border-l border-line pl-1">{list.map(d=>{
          const n = countIn([d])
          return (n>0 || s.areas.includes(d)) && <label key={d} className={box}>
            <input type="checkbox" checked={s.areas.includes(d)} onChange={e=>pickAreas([d],e.target.checked)}/>
            {t(DISTRICT_LABEL[d])}<span className="ml-auto text-muted">{n}</span>
          </label>
        })}</div>
      </div>
    })}
  </fieldset>
  function bound(side:'min'|'max',key:MetricKey,v:number) {
    const next = {...s[side]}
    if (v) next[key]=v
    else delete next[key]
    set({[side]:next})
  }
  function slider(key:MetricKey,side:'min'|'max'='min') {
    const m = metricByKey[key]
    const v = s[side][key]
    const floor = key==='eqi' ? 343 : 0
    return <label className="block" title={t(m.hint)}>
      <span className="flex justify-between gap-1"><span>{t(m.short)} {side==='min'?'≥':'≤'}</span>{v == null?t(any):m.format(v,lang)}</span>
      <input className="h-10 w-full" type="range" min={floor} max={m.scale?.[1] ?? maxRoll} step={m.group==='ero'?0.1:1}
        value={v ?? floor} onChange={e=>bound(side,key,+e.target.value===floor?0:+e.target.value)}/>
    </label>
  }
  return <div className="space-y-5 rounded-xl bg-surface p-4 text-sm">
    <div className="text-sea">
      <button className="min-h-10" onClick={()=>set(clearFilters)}>{t(l('清除全部','Clear all'))}</button>
    </div>
    <input type="search" className={select+' w-full'} value={s.q} onChange={e=>set({q:e.target.value})}
      aria-label={t(l('搜索学校','Search schools'))} placeholder={t(l('学校、地区或地址','School, suburb or address'))}/>
    {UPTO[s.level].length>1 && <label className="flex items-center justify-between gap-2"><span className="shrink-0">{t(l('年级范围','Years'))}</span>
      <select className={select+' min-w-0'} value={s.upTo} onChange={e=>set({upTo:e.target.value as State['upTo']})}>
        {UPTO[s.level].map(k=><option key={k} value={k}>{t(years[k])}</option>)}
      </select>
    </label>}
    {areas}
    {choices('authority',l('性质','Authority'),AUTHORITY_LABEL)}
    {(s.level==='secondary'||s.level==='intermediate') && choices('gender',l('性别','Gender'),GENDER_LABEL)}
    <div><label className="flex items-center justify-between">{t(l('学区','Enrolment zone'))}
      <select className={select} value={s.zone} onChange={e=>set({zone:e.target.value as State['zone']})}>
        {Object.entries(zone).map(([k,v])=><option key={k} value={k}>{t(v)}</option>)}
      </select>
    </label>
      <details className="text-xs leading-5 text-muted"><summary className="py-2">{t(l('学区对入学有什么影响','How zones affect enrolment'))}</summary>{t(ZONE_RULE)} <button className="min-h-8 text-sea underline underline-offset-2" onClick={()=>set({view:'map'})}>{t(l('在地图上查住址','Check an address on the map'))}</button> · <a className="text-sea underline underline-offset-2" href={ZONE_URL} target="_blank" rel="noreferrer">{t(l('教育部说明','Ministry guidance'))}</a></details>
    </div>
    <label className="flex items-center justify-between gap-2"><span className="shrink-0">{t(l('ERO 报告','ERO report'))}</span>
      <select className={select+' min-w-0'} value={s.report} onChange={e=>set({report:e.target.value as State['report']})}>
        {Object.entries(report).map(([k,v])=><option key={k} value={k}>{t(v)}</option>)}
      </select>
    </label>
    <label className="flex min-h-10 items-center gap-2">
      <input type="checkbox" checked={s.noDonations} onChange={()=>set({noDonations:!s.noDonations})}/>{t(donations)}
    </label>
    {s.level!=='specialist' && <details open={s.has.length>0}>
      <summary className="py-2 font-semibold">{t(l('学校设施和服务','Facilities and services'))}</summary>
      <p className="mb-2 text-xs text-muted">{t(l('只留下官网写明有的学校。官网没提的会被筛掉，不等于没有。','Keeps schools whose website mentions it. Others drop out, which does not mean they lack it.'))}</p>
      {HAS_KEYS.map(k=><label key={k} className="flex min-h-10 cursor-pointer items-center gap-2 rounded-lg px-2 hover:bg-sunken has-checked:bg-sea-soft">
        <input type="checkbox" checked={s.has.includes(k)} onChange={()=>set({has:HAS_KEYS.filter(x=>x===k?!s.has.includes(k):s.has.includes(x))})}/>
        {t(HAS_LABEL[k])}<span className="ml-auto text-muted">{schools.filter(x=>inLevel(x,s.level)&&hasIt(x,k)).length}</span>
      </label>)}
    </details>}
    {(['+','-'] as const).map(sign=>{
      const options = TAG_KEYS.filter(k=>(k[0]==='-')===(sign==='-')).map(k=>({k,n:schools.filter(x=>inLevel(x,s.level)&&tagsOf(x).some(g=>g.key===k)).length})).filter(o=>o.n||s.tags.includes(o.k))
      return options.length>0 && <details key={sign} open={options.some(o=>s.tags.includes(o.k))}>
        <summary className="py-2 font-semibold">{t(sign==='+'?l('网友好评关键词','Praised online for'):l('排除网友差评关键词','Exclude if criticised online for'))}</summary>
        <p className="mb-2 text-xs text-muted">{t(sign==='+'?l('只留下有这些标签的学校。大多数小学没有评论，会被筛掉。','Keeps only schools with these tags. Most primaries have no comments and will drop out.'):l('去掉有这些标签的学校。没有评论的学校会留下，不代表没有问题。','Removes schools with these tags. Schools without comments stay, which does not mean they have no issues.'))}</p>
        {options.map(({k,n})=><label key={k} className="flex min-h-10 cursor-pointer items-center gap-2 rounded-lg px-2 hover:bg-sunken has-checked:bg-sea-soft">
          <input type="checkbox" checked={s.tags.includes(k)} onChange={()=>set({tags:TAG_KEYS.filter(x=>x===k?!s.tags.includes(k):s.tags.includes(x))})}/>
          {t(tagLabel(k))}<span className="ml-auto text-muted">{n}</span>
        </label>)}
      </details>
    })}
    <section className="space-y-2 border-t border-line pt-4">
      <h3 className="font-semibold">{t(l('数据门槛','Thresholds'))}</h3>
      <p className="text-xs text-muted">{t(l('设了门槛后，没有该项数据的学校会被隐藏。','Setting a threshold hides schools missing that measure.'))}</p>
      {s.level==='secondary' ? (['l3','ueY13','excellence','litnum','degree','l2','retention17'] as const).map(k=><div key={k}>{slider(k)}</div>) :
        s.level!=='specialist' && BAND_KEYS.map(k=><label key={k} className="block">{t(l(`${metricByKey[k].label.zh}至少`,`Minimum for ${metricByKey[k].label.en.toLowerCase()}`))}
          <select className={select+' mt-1 w-full'} value={s.min[k] ?? 0} onChange={e=>bound('min',k,+e.target.value)}>
            <option value="0">{t(any)}</option>
            {([3,4,5,6] as const).map(n=><option key={n} value={n}>{t(BAND_LABEL[n])}</option>)}
          </select>
        </label>)}
      {s.level!=='specialist' && slider(s.level==='secondary'?'eroMean':'eroBoth')}
      {/* 旧链接可能带着新版评级的门槛，要能调整 */}
      {s.level!=='secondary' && s.min.eroMean!=null && slider('eroMean')}
      {slider('eqi','max')}{slider('roll')}{slider('roll','max')}
    </section>
  </div>
}
