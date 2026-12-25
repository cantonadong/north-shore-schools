import { motion, useReducedMotion } from 'motion/react'
import { ArrowDown, ArrowUp, Check, Plus } from 'lucide-react'
import { l, Quote, useI18n } from '../lib/i18n'
import { AUTHORITY_LABEL, BAND_KEYS, BAND_LABEL, BAND_RANGE, metricByKey, metricsFor, smallCohort, type MetricKey } from '../lib/metrics'
import type { Row, SortKey } from '../lib/query'
import type { BandKey, School } from '../lib/types'
import { FeedbackTags, LowBadge, TideStrip, type ViewProps } from './shared'
import { activeFilters, clearFilters } from './FilterPanel'
import { WeightPanel } from './WeightPanel'
import { Distribution } from './Distribution'

function BandCell({school,k}:{school:School;k:BandKey}) {
  const {t} = useI18n()
  const item = school.bands?.[k]
  const band = item?.band
  if (!band) return item?.quote ? <details onClick={e=>e.stopPropagation()}>
    <summary className="min-h-10">{t(l('报告未给出可比档位','No comparable band'))}</summary>
    <Quote text={item.quote}/>
  </details> : <>–</>
  return <>
    <div className="mx-auto mb-1.5 flex max-w-20 gap-0.5" aria-hidden>
      {Array.from({length:6},(_,i)=><span key={i} className={'h-2 flex-1 rounded-xs '+(i<band?'bg-sea':'bg-sunken')}/>)}
    </div>
    {t(BAND_LABEL[band])}
    {school.bands?.defined && <span className="block text-muted">{BAND_RANGE[band]}</span>}
  </>
}

const grid = 'items-center gap-3 @min-[940px]:gap-y-1.5 @min-[940px]:grid-cols-[3rem_minmax(0,1fr)_minmax(0,1.35fr)_145px_40px]'
const cells = 'grid grid-cols-4 gap-2 text-center'
const names = l('校名','School name')
const score = l('综合分','Score')
const eqi = metricByKey.eqi

export function RankView(props:ViewProps & {rows:Row[]}) {
  const {state,set,rows,toggleCompare} = props
  const {level,sort,dir,compare} = state
  const {t,lang} = useI18n()
  const reduced = useReducedMotion()
  const specialist = level==='specialist'
  const junior = level==='primary' || level==='intermediate'
  const columns:MetricKey[] = junior ? BAND_KEYS : ['l3','ue','degree','eqi']
  const metric = sort==='score'||sort==='name'?null:metricByKey[sort]
  const diverges = sort==='l3Trend'||sort==='vsExpected'||sort==='rollGrowth'
  const extent = Math.max(1,...rows.map(r=>Math.abs(r.value ?? 0)))
  const [lo,hi] = metric?.scale ?? [diverges?-extent:0,sort==='score'?100:extent]
  const choose = (key:SortKey)=>set({sort:key,dir:key===sort?(dir==='asc'?'desc':'asc'):key==='name'?'asc':'desc'})
  const arrow = dir==='asc'?<ArrowUp size={16}/>:<ArrowDown size={16}/>
  const label = (k:SortKey)=>t(k==='name'?names:k==='score'?score:metricByKey[k].short)
  const heading = (k:SortKey)=><button key={k} onClick={()=>choose(k)} className="inline-flex min-h-10 items-center justify-center hover:text-sea" title={k==='name'||k==='score'?label(k):t(metricByKey[k].hint)}>
    {label(k)}{sort===k && arrow}
  </button>
  const missing = sort==='name'?-1:rows.findIndex(r=>r.rank===null)
  function renderRow({school:s,rank,value,score:result}:Row,i:number) {
    const selected = compare.includes(s.id)
    const tied = rank!==null && (rows[i-1]?.rank===rank || rows[i+1]?.rank===rank)
    const small = smallCohort(s)
    const date = s.bands?.date ?? s.ero?.latest?.date
    const url = s.bands?.url ?? s.ero?.reportUrl ?? s.ero?.pageUrl
    const older = junior && !s.bands && date
    const coverage = Math.round(result.coverage*100)
    const start = diverges?50:0
    const end = 100*((value ?? lo)-lo)/(hi-lo)
    const action = selected?l(`从对比移除 ${s.name}`,`Remove ${s.name} from comparison`):l(`加入对比 ${s.name}`,`Add ${s.name} to comparison`)
    return <motion.article key={s.id} layout={reduced?false:'position'} transition={{duration:0.2}}
      onClick={()=>set({open:s.id})} className={grid+' grid cursor-pointer [content-visibility:auto] [contain-intrinsic-size:auto_110px] grid-cols-[2.5rem_minmax(0,1fr)_40px] border-t border-line py-5 hover:bg-bg @min-[940px]:py-3.5'}>
      <div className="self-start text-center tabular-nums @min-[940px]:row-span-2 @min-[940px]:self-center">
        <span className="text-2xl font-semibold tracking-tight text-sea">{rank ?? (sort==='name'?'':'–')}</span>
        {tied && <span className="block text-xs text-muted">{t(l('并列','Tied'))}</span>}
      </div>
      <div className="min-w-0">
        <button className="min-h-10 text-left text-base font-semibold leading-snug hover:text-sea @min-[940px]:min-h-0">{s.name}</button> <LowBadge school={s}/>
        <p className="text-xs leading-5 text-muted">{[s.suburb,s.years && t(l(`${s.years.join('–')} 年级`,`Years ${s.years.join('–')}`)),t(s.authority==='integrated'?l('特色公立','State integrated'):AUTHORITY_LABEL.state),t(l(`${s.roll ?? '–'} 人`,`Roll ${s.roll ?? '–'}`)),small && t(l('样本小','Small cohort'))].filter(Boolean).join(' · ')}</p>
        <FeedbackTags school={s} each={2}/>
      </div>
      <button aria-label={t(action)} title={t(action)} aria-pressed={selected} onClick={e=>{e.stopPropagation();toggleCompare(s.id)}}
        className="col-start-3 row-start-1 grid size-10 place-items-center rounded-lg bg-sunken text-sea aria-pressed:bg-accent aria-pressed:text-on-accent @min-[940px]:col-start-5 @min-[940px]:row-span-2">
        {selected?<Check size={18}/>:<Plus size={18}/>}
      </button>
      {sort!=='name' && <div className="col-span-full @min-[940px]:col-span-1 @min-[940px]:col-start-2 @min-[940px]:row-start-2">
        {value!==null && <div className="flex items-center gap-3">
          <div className="relative h-1.5 flex-1 rounded-full bg-sunken">
            <div className={'absolute h-full rounded-full '+(metric?.better===0?'bg-muted':'bg-sea')} style={{left:Math.min(start,end)+'%',width:Math.abs(end-start)+'%'}}/>
            {diverges && <span className="absolute -top-1 left-1/2 h-3.5 border-l border-ink"/>}
          </div>
          <strong>{metric?.group==='basics' && sort!=='basics' && `${value}/6 · `}{metric?metric.format(value,lang):value.toFixed(1)}</strong>
        </div>}
        {sort==='score' && value!==null && coverage<100 && <p className="text-xs text-muted">{t(l(`有 ${100-coverage}% 权重的数据缺失，按其余项折算`,`${100-coverage}% of the weighting has no data; scored on the rest`))}</p>}
        {rank===null && !small && <p className="text-xs text-muted">{sort==='score'?t(l(`数据覆盖不足（${coverage}%）`,`Insufficient coverage (${coverage}%)`)):t(l('暂无该项数据','Measure unavailable'))}</p>}
      </div>}
      {!specialist && <div className={cells+' col-span-full text-xs @min-[940px]:col-span-1 @min-[940px]:col-start-3 @min-[940px]:row-span-2 @min-[940px]:row-start-1'}>
        {columns.map(k=>{
          const m = metricByKey[k]
          const v = m.get(s)
          return <div key={k} className="min-w-0 wrap-anywhere">
            <button onClick={e=>{e.stopPropagation();choose(k)}} className="mb-1 min-h-10 text-muted @min-[940px]:hidden">{label(k)}</button>
            {junior?<BandCell school={s} k={k as BandKey}/>:<strong className="block text-sm">{v===null?'–':m.format(v,lang)}</strong>}
          </div>
        })}
      </div>}
      <div className="col-span-full flex flex-wrap items-center justify-between gap-2 text-xs text-muted @min-[940px]:col-span-1 @min-[940px]:col-start-4 @min-[940px]:row-span-2 @min-[940px]:row-start-1 @min-[940px]:justify-center">
        <TideStrip school={s}/>
        {level!=='secondary' && <span title={t(eqi.hint)}>{t(eqi.short)} {s.eqi ?? '–'}</span>}
        <a href={url} onClick={e=>e.stopPropagation()} target="_blank" rel="noreferrer" className="py-3 text-sea underline underline-offset-4">{t(l(`ERO ${date ?? '–'}`,`ERO ${date ?? '–'}`))}</a>
        {s.bands && s.ero?.ratings && s.ero.latest?.date!==date && <span>{t(l(`评级 ${s.ero.latest?.date ?? '–'}`,`Ratings ${s.ero.latest?.date ?? '–'}`))}</span>}
      </div>
      {older && <a href={url} onClick={e=>e.stopPropagation()} target="_blank" rel="noreferrer" className="col-span-full text-xs text-sea underline underline-offset-4">{t(s.bandsPending?l(`${date} 的新 ERO 报告尚未整理`,`The new ERO report (${date}) has not been processed yet.`):l(`最近一次 ERO 报告为 ${date}，未包含学业达标结论`,`The latest ERO report (${date}) does not include achievement findings.`))}</a>}
    </motion.article>
  }
  return <section className="@container rounded-xl bg-surface px-3 py-5 sm:px-5">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-xl font-semibold">{t(l(`${rows.length} 所学校`,`${rows.length} schools`))}</h2>
      {!specialist && <div className="flex max-w-full items-center gap-2">
        <select aria-label={t(l('排序依据','Sort by'))} className="h-10 min-w-0 rounded-lg border border-line bg-surface px-2" value={sort} onChange={e=>choose(e.target.value as SortKey)}>
          <option value="score">{t(score)}</option>
          {metricsFor(level).map(m=><option key={m.key} value={m.key}>{t(m.label)}</option>)}
          <option value="name">{t(names)}</option>
        </select>
        <button aria-label={t(dir==='asc'?l('切换为降序','Sort descending'):l('切换为升序','Sort ascending'))} onClick={()=>choose(sort)} className="grid size-10 shrink-0 place-items-center rounded-lg bg-sunken">{arrow}</button>
      </div>}
    </div>
    {sort==='score' && <WeightPanel {...props}/>}
    {!rows.length?<div className="wrap-anywhere">
      <p>{t(l('没有学校同时符合这些条件：','No schools match this combination: '))}{activeFilters(state,t).join(' · ')}</p>
      <button className="min-h-10 text-sea underline" onClick={()=>set(clearFilters)}>{t(l('清除全部','Clear all'))}</button>
    </div>:<>
      {junior && <p className="mb-3 text-xs leading-5 text-muted">{t(l('ERO 只公布档位，不公布百分比，所以并列很常见。缺少新报告不代表学校表现差。','ERO publishes bands without exact percentages, so ties are common. An older report does not imply poor performance.'))}</p>}
      {!specialist && <Distribution {...props}/>}
      {!specialist && <div className={grid+' sticky top-0 z-10 hidden bg-surface text-xs font-semibold text-muted @min-[940px]:grid'}>
        <span/><div className="flex flex-wrap gap-x-3">{heading('name')}{sort!=='name' && heading(sort)}</div>
        <div className={cells}>{columns.map(heading)}</div>
        <div className="flex justify-center gap-2">{junior && heading('eqi')}{heading('eroMean')}</div>
      </div>}
      {rows.slice(0,missing<0?rows.length:missing).map(renderRow)}
      {missing>=0 && <>
        <h3 className="bg-sunken p-3 text-base font-semibold">{t(l(`没有名次（${rows.length-missing}）`,`Unranked (${rows.length-missing})`))}</h3>
        {rows.slice(missing).map((row,i)=>renderRow(row,i+missing))}
      </>}
    </>}
  </section>
}
