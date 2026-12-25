import { useEffect, useMemo, useRef, useState } from 'react'
import { type GeoJSONSource, Map, Marker, LngLatBounds, Popup, setWorkerUrl } from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import 'maplibre-gl/dist/maplibre-gl.css'
import { l, useI18n } from '../lib/i18n'
import { schoolById, schools } from '../lib/data'
import { LEVEL_LABEL, LEVELS, levelOf, metricByKey, smallCohort } from '../lib/metrics'
import type { Row } from '../lib/query'
import type { School } from '../lib/types'
import { inZone, type Zone, zoneById, zones } from '../lib/zones'
import { LowBadge, SERIES, type ViewProps } from './shared'

// Vite 不会自动打包 maplibre 6 的 worker，需显式指定
setWorkerUrl(workerUrl)

/** 直线距离（公里）；本地范围小，用等距近似即可 */
const km = ([lng,lat]:[number,number],s:School) => 111.2*Math.hypot(s.lat-lat,(s.lng-lng)*Math.cos(lat*Math.PI/180))
const today = new Date().toLocaleDateString('sv-SE',{timeZone:'Pacific/Auckland'})
const style = () => 'https://tiles.openfreemap.org/styles/' + (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'positron')

export default function MapView({ rows, state, set }: ViewProps & { rows: Row[] }) {
  const { t, lang } = useI18n()
  const host = useRef<HTMLDivElement>(null)
  const map = useRef<Map | null>(null)
  const fitted = useRef('')
  const [failed, fail] = useState(false)
  const { sort, compare, zoneOf } = state
  const [pin, setPin] = useState<[number,number] | null>(null)
  const [hover, setHover] = useState<number | null>(null)
  const [styled, restyle] = useState(0)
  /** 底图样式已就绪的地图实例；换主题时先清空，避免往未加载的样式里加图层 */
  const ready = useRef<Map | null>(null)
  const metric = sort === 'score' || sort === 'name' ? null : metricByKey[sort]
  const title = metric ? t(metric.label) : t(sort === 'score' ? l('综合分','Weighted score') : l('校名','School name'))
  const format = (v:number) => metric?.format(v,lang) ?? v.toFixed(1)
  const values = [...new Set(rows.flatMap(r => r.rank ? [r.value!] : []))].sort((a,b)=>a-b)
  const count = Math.min(4,values.length)
  const groups = Array.from({length: count}, (_,i) => {
    return values.slice(Math.floor(i*values.length/count),Math.floor((i+1)*values.length/count))
  })
  const markerKey = rows.map(r=>[r.school.id,r.rank,r.value].join('/')).join(',')
  const buttons = useRef(new globalThis.Map<number,HTMLElement>())
  useEffect(()=>{
    const node = host.current!
    const resize = () => { node.style.height = Math.max(480,window.innerHeight-node.getBoundingClientRect().top)+'px'; map.current?.resize() }
    resize()
    const m = map.current = new Map({container:node, style:style(), center:[174.73,-36.76], zoom:11})
    m.on('error',()=>fail(true))
    m.on('style.load',()=>{ready.current = m; restyle(n=>n+1)})
    // 点在学校按钮上时不算选住址
    m.on('click',e=>{ if(!(e.originalEvent.target as Element).closest('button')) setPin([e.lngLat.lng,e.lngLat.lat]) })
    const observer = new MutationObserver(()=>{fail(false); ready.current = null; m.setStyle(style(),{diff:false})})
    observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']})
    window.addEventListener('resize',resize)
    return ()=>{window.removeEventListener('resize',resize); observer.disconnect(); m.remove(); map.current=null; fitted.current=''}
  },[])
  useEffect(()=>{
    const m = map.current!
    const ids = rows.map(r=>r.school.id).sort().join()
    const bounds = new LngLatBounds()
    const popup = new Popup({closeButton:false,focusAfterOpen:false,offset:17})
    const markers = rows.map(({school:s,rank,value})=>{
      const pos:[number,number] = [s.lng,s.lat]
      bounds.extend(pos)
      const i = groups.findIndex(g=>g.includes(value!))
      const button = document.createElement('button')
      button.className = 'grid place-items-center size-10 hover:z-10 focus:z-10'
      const dot = document.createElement('span')
      dot.className = 'grid place-items-center rounded-full text-xs font-bold tabular-nums '+(rank?'size-[26px] ':'size-[10px] ')+(i<0?'bg-sea text-ink':i===0?'text-ink':i===1?'text-ink dark:text-on-accent':'text-on-accent')
      buttons.current.set(s.id,dot)
      if(i>=0) dot.style.background='var(--ero-'+(i+1)+')'
      dot.textContent=String(rank??'')
      button.append(dot)
      const years = s.years?.join('–') ?? '–'
      const date = metric?.group==='basics'?s.bands?.date:sort==='eroMean'?s.ero?.latest?.date:null
      const info=[s.name,sort==='name'?'':title+' '+(value===null?'–':format(value)),date?.slice(0,7),t(l(years+' 年级','Years '+years)),smallCohort(s)?t(l('样本小','Small cohort')):''].filter(Boolean).join(' · ')
      button.ariaLabel=info
      button.onclick=()=>set({open:s.id})
      button.onfocus=button.onmouseenter=()=>{setHover(s.id);popup.setLngLat(pos).setText(info).addTo(m)}
      button.onblur=button.onmouseleave=()=>{setHover(null);popup.remove()}
      button.onkeydown=e=>{if(e.key==='Escape') popup.remove()}
      return new Marker({element:button}).setLngLat(pos).addTo(m)
    })
    // 正在看某所学校时，筛选变化不移动视野
    if(ids && ids!==fitted.current && !zoneOf) m.fitBounds(bounds,{padding:70,maxZoom:14,duration:0})
    fitted.current=ids
    // 移除元素不会触发 mouseleave，需手动清除
    return ()=>{setHover(null); popup.remove(); markers.forEach(marker=>marker.remove()); buttons.current.clear()}
  },[markerKey,lang,sort])
  useEffect(()=>{
    buttons.current.forEach((dot,id)=>{
      dot.classList.toggle('ring-3',compare.includes(id))
      dot.classList.toggle('ring-accent',compare.includes(id))
    })
  },[markerKey,lang,sort,compare])

  // ---- 学区 ----
  const hits = useMemo(()=>pin ? schools.filter(s=>zoneById.has(s.id) && inZone(pin,zoneById.get(s.id)!)) : [],[pin])
  useEffect(()=>{
    const m = map.current!
    if (ready.current!==m) return
    const css = getComputedStyle(document.documentElement)
    const color = (v:string) => css.getPropertyValue(v.replace(/^var\(|\)$/g,'')).trim()
    const shown = new globalThis.Map<number,string>()
    for (const s of hits) shown.set(s.id,color('--sea'))
    compare.forEach((id,i)=>shown.set(id,color(SERIES[i])))
    for (const id of [zoneOf,hover]) if (id && !compare.includes(id)) shown.set(id,color('--sea'))
    const features = [...shown].flatMap(([id,c])=>{
      const z = zoneById.get(id)
      return z ? [{...z,properties:{color:c,strong:id===hover || id===zoneOf ? 1 : 0}}] : []
    })
    const data = {type:'FeatureCollection' as const,features}
    const source = m.getSource<GeoJSONSource>('zones')
    if (source) { source.setData(data); return }
    m.addSource('zones',{type:'geojson',data})
    m.addLayer({id:'zone-fill',type:'fill',source:'zones',paint:{'fill-color':['get','color'],'fill-opacity':['case',['==',['get','strong'],1],0.16,0.07]}})
    m.addLayer({id:'zone-line',type:'line',source:'zones',paint:{'line-color':['get','color'],'line-width':['case',['==',['get','strong'],1],3,1.75]}})
  },[styled,hits,compare,zoneOf,hover])
  useEffect(()=>{
    if (!pin) return
    const dot = document.createElement('span')
    dot.className = 'pointer-events-none size-4 rounded-full border-4 border-ink bg-surface'
    const marker = new Marker({element:dot}).setLngLat(pin).addTo(map.current!)
    return ()=>{marker.remove()}
  },[pin])
  useEffect(()=>{
    const s = zoneOf ? schoolById.get(zoneOf) : null
    if (!s) return
    const z = zoneById.get(s.id)
    const box = new LngLatBounds().extend([s.lng,s.lat])
    z?.geometry.coordinates.forEach(p=>p[0].forEach(c=>box.extend(c)))
    // 给左上角的说明面板留位置：宽屏让左边，窄屏让上边
    const wide = host.current!.clientWidth>800
    map.current!.fitBounds(box,{padding:{top:wide?70:230,left:wide?350:30,right:30,bottom:wide?50:80},maxZoom:z?22:14,duration:0})
    // 手机上地图在页面下方，先滚到眼前
    if (!wide) host.current!.scrollIntoView({block:'start'})
    // 圈出这所学校；被筛选隐藏时也能看到位置
    const ring = document.createElement('span')
    ring.className = 'pointer-events-none size-10 rounded-full border-4 border-accent'
    const marker = new Marker({element:ring}).setLngLat([s.lng,s.lat]).addTo(map.current!)
    return ()=>{marker.remove()}
  },[zoneOf])
  const one = zoneOf ? schoolById.get(zoneOf) : null
  const later = (z?:Zone) => z?.properties.effective && z.properties.effective>today ? t(l(`新边界 ${z.properties.effective} 生效`,`New boundary from ${z.properties.effective}`)) : ''
  const absent = schools.filter(s=>zones.missing.includes(s.id)).map(s=>s.name).join(t(l('、',', ')))
  // 官方文件只给新边界，不给现行边界：查询结果无论是否命中都要提示
  const upcoming = zones.features.filter(z=>(z.properties.effective??'')>today)
  const clear = 'min-h-10 min-w-10 shrink-0 rounded-lg bg-sunken px-3'
  return <div className="relative text-sm">
    <div ref={host} className="min-h-[480px] [&_.maplibregl-popup-content]:bg-surface! [&_.maplibregl-popup-content]:text-ink"/>
    <div className="pointer-events-none absolute inset-x-2 top-2 flex flex-col items-start gap-2 *:pointer-events-auto">
    <div className="flex flex-wrap gap-3 rounded-xl bg-surface p-3">
      <strong title={metric && t(metric.hint) || undefined}>{title}</strong>
      {groups.map((g,i)=><span key={i}><i className="inline-block size-3 rounded-full" style={{background:'var(--ero-'+(i+1)+')'}}/> {[...new Set([format(g[0]),format(g.at(-1)!)])].join(' – ')}</span>)}
      {failed && <span role="status">{t(l('底图加载失败，仍可选择学校。','Basemap unavailable. You can still select schools.'))}</span>}
    </div>
    <section aria-live="polite" className="max-h-80 max-w-sm space-y-1 overflow-auto rounded-xl bg-surface p-3">
      {one && <div className="flex items-start justify-between gap-3">
        <p className="py-2"><strong>{one.name}</strong> {zoneById.has(one.id)?t(l('的学区','enrolment zone')):!one.zoned?t(one.authority==='integrated'?l('没有学区，录取规则由学校定，请看学校网站。','has no enrolment zone and sets its own entry rules. Check the school website.'):l('没有学区，不按住址限制招生。','has no enrolment zone, so home address does not limit enrolment.')):t(l('有学区，但官方文件没有给出边界，请看学校网站。','has a zone, but the official file has no boundary. Check the school website.'))} <span className="text-muted">{later(zoneById.get(one.id))}</span></p>
        <button className={clear} onClick={()=>set({zoneOf:null})}>{t(l('清除','Clear'))}</button>
      </div>}
      {!pin ? <>
        <p>{t(l('点击地图上的住址，查看它在哪些学校的学区内。','Click a home location to see which school zones it falls in.'))}</p>
        <button className={clear} onClick={()=>{const c = map.current!.getCenter(); setPin([c.lng,c.lat])}}>{t(l('查询地图中心','Check map centre'))}</button>
      </> : <>
        <div className="flex items-start justify-between gap-3">
          <strong className="py-2">{hits.length?t(l(`这个位置在 ${hits.length} 所学校的学区内`,`In zone for ${hits.length} school${hits.length>1?'s':''}`)):t(l('这个位置没有落在任何已公布的学区边界内','No published zone boundary covers this location'))}</strong>
          <button className={clear} onClick={()=>{setHover(null); setPin(null)}}>{t(l('清除','Clear'))}</button>
        </div>
        {LEVELS.map(k=>({k,list:hits.filter(s=>levelOf(s)===k).sort((a,b)=>km(pin,a)-km(pin,b))})).filter(g=>g.list.length).map(({k,list})=><div key={k}><h3 className="pt-1 text-xs font-semibold text-muted">{t(LEVEL_LABEL[k])}</h3><ul>{list.map(s=><li key={s.id}><button className="min-h-10 text-left font-medium text-sea underline underline-offset-2" onMouseEnter={()=>setHover(s.id)} onMouseLeave={()=>setHover(null)} onFocus={()=>setHover(s.id)} onBlur={()=>setHover(null)} onClick={()=>set({open:s.id})}>{s.name}</button> <span className="text-xs text-muted">{t(l(`${s.years?.join('–')} 年级`,`Years ${s.years?.join('–')}`))} · {km(pin,s).toFixed(1)} km {later(zoneById.get(s.id))}</span> <LowBadge school={s}/></li>)}</ul></div>)}
        {upcoming.length>0 && <p className="text-xs">{upcoming.map(z=>t(l(`${schoolById.get(z.properties.id)!.name} 按 ${z.properties.effective} 起的新边界判断，此前是否在学区内请问学校。`,`${schoolById.get(z.properties.id)!.name} uses its new boundary from ${z.properties.effective}. Ask the school about eligibility before then.`))).join(' ')}</p>}
        <p className="text-xs text-muted">{t(l('包含所有学段，不受筛选影响。距离为直线距离。没有学区的学校不按住址限制招生，未列在这里。','Covers all school levels; filters do not apply. Distances are straight-line. Schools without a zone do not limit enrolment by address and are not listed.'))}{absent && ' '+t(l(`${absent} 有学区，但官方文件没有边界。`,`${absent}: zoned, but no boundary in the official file.`))}</p>
      </>}
      <p className="text-xs text-muted">{t(l(`教育部学区文件 ${zones.version} 版，报名前请向学校确认。`,`Ministry zone file, ${zones.version}. Confirm with the school before applying.`))}</p>
    </section>
    </div>
  </div>
}
