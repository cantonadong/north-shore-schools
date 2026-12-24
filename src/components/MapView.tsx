import { useEffect, useRef, useState } from 'react'
import { Map, Marker, LngLatBounds, Popup, setWorkerUrl } from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import 'maplibre-gl/dist/maplibre-gl.css'
import { l, useI18n } from '../lib/i18n'
import { metricByKey, smallCohort } from '../lib/metrics'
import type { Row } from '../lib/query'
import type { ViewProps } from './shared'

// Vite 不会自动打包 maplibre 6 的 worker，需显式指定
setWorkerUrl(workerUrl)

const style = () => 'https://tiles.openfreemap.org/styles/' + (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'positron')

export default function MapView({ rows, state, set }: ViewProps & { rows: Row[] }) {
  const { t, lang } = useI18n()
  const host = useRef<HTMLDivElement>(null)
  const map = useRef<Map | null>(null)
  const fitted = useRef('')
  const [failed, fail] = useState(false)
  const { sort, compare } = state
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
    const observer = new MutationObserver(()=>{fail(false); m.setStyle(style())})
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
      button.onfocus=button.onmouseenter=()=>{popup.setLngLat(pos).setText(info).addTo(m)}
      button.onblur=button.onmouseleave=()=>{popup.remove()}
      button.onkeydown=e=>{if(e.key==='Escape') popup.remove()}
      return new Marker({element:button}).setLngLat(pos).addTo(m)
    })
    if(ids && ids!==fitted.current) m.fitBounds(bounds,{padding:70,maxZoom:14,duration:0})
    fitted.current=ids
    return ()=>{popup.remove(); markers.forEach(marker=>marker.remove()); buttons.current.clear()}
  },[markerKey,lang,sort])
  useEffect(()=>{
    buttons.current.forEach((dot,id)=>{
      dot.classList.toggle('ring-3',compare.includes(id))
      dot.classList.toggle('ring-accent',compare.includes(id))
    })
  },[markerKey,lang,sort,compare])
  return <div className="relative text-sm">
    <div ref={host} className="min-h-[480px] [&_.maplibregl-popup-content]:bg-surface! [&_.maplibregl-popup-content]:text-ink"/>
    <div className="absolute left-2 top-2 right-2 flex flex-wrap gap-3 rounded-xl bg-surface p-3 w-fit">
      <strong title={metric && t(metric.hint) || undefined}>{title}</strong>
      {groups.map((g,i)=><span key={i}><i className="inline-block size-3 rounded-full" style={{background:'var(--ero-'+(i+1)+')'}}/> {[...new Set([format(g[0]),format(g.at(-1)!)])].join(' – ')}</span>)}
      {failed && <span role="status">{t(l('底图加载失败，仍可选择学校。','Basemap unavailable. You can still select schools.'))}</span>}
    </div>
  </div>
}
