import {l,useI18n} from '../../lib/i18n'

/** 小型柱状图：从 0 起，图上只标首末两根，展开可看全部数值 */
export function Bars({data,color,max}:{data:[string,number][],color:string,max:number}){
  const {t}=useI18n()
  if(!data.length) return <>–</>
  const first=data[0],last=data.at(-1)!
  return <div>
    <div aria-hidden className="flex h-14 items-end gap-[2px]">
      {data.map(([k,v])=><div key={k} title={k+' · '+v} className="group flex h-full min-w-0 max-w-6 flex-1 items-end"><span className="w-full rounded-t-[3px] group-hover:opacity-60" style={{height:Math.max(2,100*v/max)+'%',background:color}}/></div>)}
    </div>
    <div aria-hidden className="mt-1 flex justify-between gap-2 text-xs text-muted" style={{maxWidth:Math.max(130,data.length*26)}}><span>{first[0]}<br/>{first[1]}</span>{data.length>1 && <span className="text-right">{last[0]}<br/>{last[1]}</span>}</div>
    <details><summary className="py-2 text-xs text-sea">{t(l('全部数值','All values'))}</summary>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 text-xs tabular-nums">{data.map(([k,v])=><div key={k} className="contents"><dt className="text-muted">{k}</dt><dd>{v.toLocaleString('en-NZ')}</dd></div>)}</dl>
    </details>
  </div>
}
