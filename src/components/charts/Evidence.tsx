import type {ReactNode} from 'react'
import {dataset} from '../../lib/data'
import {useDetails} from '../../lib/details'
import {l,Quote,useI18n} from '../../lib/i18n'
import {AUTHORITY_LABEL,BAND_KEYS,BAND_LABEL,BAND_RANGE,COST_KEYS,COST_LABEL,ERO_KEYS,ERO_LABEL,ERO_LEVEL_LABEL,GENDER_LABEL,inLevel,latest,latestNzqa,levelOf,metricByKey,RECENCY_TEXT,RTLB_LEAD,REPORT_LABEL,reportKind,sharedKeyOf,sharedLevel,smallCohort,tagsOf,THEME_KEYS,THEME_LABEL,STAGE_LABEL,SUMMARY_LABEL,ZONE_RULE,type MetricKey} from '../../lib/metrics'
import type {School,SummaryKey,BandKey,AttainmentKey,EroLevel,NzqaKey} from '../../lib/types'
import {FeedbackTags,SERIES} from '../shared'
import {Reviews} from '../Reviews'
import {Bars} from './Bars'
import {Costs,Life,UniformShop} from './Profile'
import {Trend,exams} from './Trend'

export function Link({url,label,children}:{url?:string|null,label?:string,children:ReactNode}){
  return url?<a aria-label={label} className="text-sea underline underline-offset-2" href={url} target="_blank" rel="noreferrer">{children}</a>:<>{children}</>
}
export function Tags({s}:{s:School}){
  const {t}=useI18n()
  return <p className="text-xs font-normal text-muted">{[t(STAGE_LABEL[s.stage]),s.years?.join('–'),t(AUTHORITY_LABEL[s.authority]),t(GENDER_LABEL[s.gender]),smallCohort(s)?t(l('样本小','Small cohort')):null].filter(Boolean).join(' · ')}</p>
}

const groups={
  european:l('欧洲裔','European'),maori:l('毛利裔','Māori'),pacific:l('太平洋岛裔','Pacific'),asian:l('亚裔','Asian'),
  melaa:l('中东、拉美及非洲裔','Middle Eastern, Latin American and African'),other:l('其他','Other')
}
export const junior=(s:School)=>inLevel(s,'primary')||levelOf(s)==='intermediate'
const profile=(s:School)=>'https://www.educationcounts.govt.nz/find-school/school/profile?school='+s.id

export function Evidence({list,header}:{list:School[],header?:(s:School,i:number)=>ReactNode}){
  const {t,lang}=useI18n()
  const drawer=!header
  const details=useDetails()
  const na=t(l('不适用','Not applicable'))
  const n=list.length+1
  const section=(title:string,id?:string)=><tr id={drawer&&id?'sec-'+id:undefined}><th colSpan={n} className="pt-7 pb-2 text-lg"><span className="sticky left-2">{title}</span></th></tr>
  // 对比时所有学校用同一比例尺，柱高才可比
  const most=(get:(s:School)=>number[])=>Math.max(1,...list.flatMap(get))
  let rowId=0
  const row=(name:string,cell:(s:School,i:number)=>ReactNode,hint?:string)=><tr key={rowId++} className="border-t border-line align-top">
    <th scope="row" className="sticky left-0 z-10 bg-surface px-2 py-3 font-medium">{name}{hint && <details className="text-xs font-normal text-muted"><summary className="py-2">{t(l('说明','About'))}</summary>{hint}</details>}</th>
    {list.map((s,i)=><td key={s.id} className="p-3">{cell(s,i)??'–'}</td>)}
  </tr>
  function metric(k:MetricKey){
    const m=metricByKey[k]
    const applies=(s:School)=>!m.levels.length||m.levels.some(k=>inLevel(s,k))||(k==='attendance'&&!!s.bands?.attendance)
    const vals=list.filter(applies).map(m.get).filter(v=>v!==null)
    return row(t(m.label),(s,i)=>{
      if(!applies(s)) return na
      const v=m.get(s)
      const best=m.better===1 && v===Math.max(...vals) && Math.min(...vals)<v
      const band=s.bands?.[k as BandKey]
      const official=m.group==='nzqa'?latestNzqa(s,k as NzqaKey):null
      const point=latest(s,(k==='vsExpected'?'l3':k) as AttainmentKey)
      return <>
        {m.group==='basics'?band?<><div className="mb-1 flex gap-1">{[1,2,3,4,5,6].map(step=><span key={step} className={'h-2 flex-1 rounded-sm '+(band.band && step<=band.band?'bg-sea':'bg-sunken')}/>)}</div>
          {band.band?<>{t(BAND_LABEL[band.band])} {s.bands?.defined && BAND_RANGE[band.band]}</>:t(l('报告未给出可比档位','No comparable band in this report'))}
          <details><summary className="py-2 text-xs text-sea">{t(l('报告摘录','Report excerpt'))}</summary><Quote text={band.quote}/></details>
          {band.note && <p className="text-xs text-muted">{t(band.note)}</p>}
        </>:'–':v===null?'–':<>
          {m.format(v,lang)}{' '}
          {point && <Link url={point.url}>{point.year}</Link>}
          {official && <><Link url={k==='litnum'?dataset.updated.nzqaUrls.litnum:dataset.updated.nzqaUrls.senior}>{official.year}</Link>
            {official.count!==undefined && <small className="block text-muted">{t(l(`共 ${official.count} 科次，其中杰出奖 ${official.top}`,`${official.count} awards, ${official.top} of them Outstanding`))}</small>}
            {official.parts && <small className="block text-muted">{t(l(`阅读 ${official.parts.Reading}% · 写作 ${official.parts.Writing}% · 数学 ${official.parts.Numeracy}%`,`Reading ${official.parts.Reading}% · writing ${official.parts.Writing}% · numeracy ${official.parts.Numeracy}%`))}</small>}
            {drawer && s.nzqa![k as NzqaKey]!.length>1 && <small className="block text-muted">{s.nzqa![k as NzqaKey]!.slice(0,-1).reverse().map(p=>`${p.year}: ${m.format(p.value,lang)}`).join(' · ')}</small>}</>}
          {k==='roll' && s.rollDate && <small> · {s.rollDate}</small>}
          {m.group==='ero' && <small>{s.ero?.latest?.date.slice(0,7)}</small>}
          {m.group==='attainment' && (!drawer?<div className="relative my-3 h-px bg-line"><span className="absolute size-3 -translate-1/2 rounded-full" style={{left:v+'%',background:SERIES[i]}}/></div>:k!=='retention17' && (s.attainment?.[k as AttainmentKey]?.length??0)>1 && <Trend list={[s]} mini={k as AttainmentKey}/>)}
        </>}
        {best && <span className="ml-1 rounded bg-sea-soft px-1 text-xs text-sea">{t(l('最高','Highest'))}</span>}
      </>
    },t(m.hint))
  }
  const report=(s:School)=><Link url={s.ero?.reportUrl??s.ero?.pageUrl}>{t(l('ERO 报告','ERO report'))} {s.ero?.latest?.date.slice(0,7)??'–'}</Link>
  const tile=(level:EroLevel)=>({style:{background:'var(--ero-'+level+')'},className:'rounded-lg p-2.5 '+(level===1?'text-ink':level===2?'text-ink dark:text-on-accent':'text-on-accent')})
  const bandSource=(s:School)=>s.bands?<Link url={s.bands.url}>{s.bands.date.slice(0,7)}</Link>:junior(s)?<>{report(s)} · {t(s.bandsPending?l('新报告尚未整理','New report not processed yet'):l('未包含学业达标结论','No attainment judgement reported'))}</>:na
  const source=t(l('来源','Source'))
  const hasSenior=list.some(s=>levelOf(s)==='secondary')
  return <div className={drawer?'':'rounded-xl bg-surface px-2 pb-4 max-xl:max-h-[78dvh] max-xl:overflow-auto'}>
    <table className="[--label:84px] [--school:128px] sm:[--label:160px] sm:[--school:228px] w-full table-fixed text-left text-sm [overflow-wrap:anywhere]" style={{minWidth:drawer?0:`calc(var(--label) + ${list.length} * var(--school))`}}>
      <colgroup><col style={{width:drawer?'34%':'var(--label)'}}/>{list.map(s=><col key={s.id}/>)}</colgroup>
      {header && <thead className="sticky top-0 z-30 bg-surface"><tr><th className="sticky left-0 bg-surface px-2">{t(l('学校','School'))}</th>{list.map((s,i)=><th scope="col" key={s.id} className="p-3">{header(s,i)}</th>)}</tr></thead>}
      <tbody>
        {list.some(junior) && <>
          {section(t(l('学业达标','Attainment')),'results')}
          {row(source,bandSource)}
          {list.some(s=>junior(s)&&!s.bands)&&<tr><td colSpan={n} className="p-2 text-muted">{t(l('早期报告没有这些档位，不代表学校表现较差。','Earlier reports omit these bands. This does not indicate weaker performance.'))}</td></tr>}
          {list.some(s=>s.bands) && BAND_KEYS.map(metric)}
        </>}
        {hasSenior && <>
          {section(t(l('NCEA 与升学','NCEA and pathways')),list.some(junior)?undefined:'results')}
          {!drawer && <tr><td colSpan={n}>{t(l('各行圆点均按 0–100% 标示。','All dots use a 0–100% scale.'))}</td></tr>}
          {(['litnum','ueY13','excellence','scholarship'] as const).map(metric)}
          {exams.map(metric)}
          {drawer?metric('vsExpected'):<tr><td colSpan={n}><Trend list={list}/></td></tr>}
          {drawer && metric('eroMean')}
          {!list.some(junior) && list.some(s=>s.bands?.attendance) && <>{row(source,bandSource)}{metric('attendance')}</>}
        </>}
        {section(t(l('ERO 教育评估','ERO review')),'ero')}
        {row(source,s=><>{report(s)}{reportKind(s) && <small className="text-muted"> · {t(REPORT_LABEL[reportKind(s)!])}</small>}</>)}
        {list.some(s=>metricByKey.eroBoth.get(s)!==null) && metric('eroBoth')}
        {!(drawer&&hasSenior) && list.some(s=>s.ero?.ratings) && metric('eroMean')}
        {(Object.keys(SUMMARY_LABEL) as SummaryKey[]).filter(k=>list.some(s=>s.ero?.summary?.[k])).map(k=>row(t(SUMMARY_LABEL[k]),s=>{
          const answer=s.ero?.summary?.[k]
          const shared=sharedKeyOf(k)
          const ratings=s.ero?.ratings
          // 新版学校在同一行显示对应的官方级别，便于和旧版并排比较
          if(ratings && shared) return (shared==='success'?['achievement','progress'] as const:[shared]).map(k=><p key={k} {...tile(ratings[k].level)} className={'mb-1.5 '+tile(ratings[k].level).className}>{t(ERO_LEVEL_LABEL[ratings[k].level])} <small>{t(ERO_LABEL[k])} · {t(l('新版评级','new format'))}</small></p>)
          const level=answer && shared && sharedLevel(s,shared) as EroLevel|null
          return answer && <>{level && <p style={tile(level).style} className={'mb-1.5 '+tile(level).className}>{t(ERO_LEVEL_LABEL[level])} <small>{t(l('按句式换算','converted from wording'))}</small></p>}<Quote text={answer}/></>
        },t(l('旧版报告的问答，原文没有直接给级别；新版学校显示对应的官方评级。','Questions from older reports, which state no levels. Schools with new reports show the matching official rating.'))))}
        {list.some(s=>s.ero?.ratings) && ERO_KEYS.map(k=>row(t(ERO_LABEL[k]),s=>{
          const r=s.ero?.ratings?.[k]
          return r && <details onFocus={e=>{if(e.target.matches('summary:focus-visible')) e.currentTarget.open=true}}>
            <summary {...tile(r.level)}>{t(ERO_LEVEL_LABEL[r.level])}</summary>
            <Quote text={r.note}/>
          </details>
        }))}
        {list.some(s=>s.feedback) && <>
          {section(t(l('网友反馈（匿名，未经核实）','Online feedback (anonymous, unverified)')),'feedback')}
          <tr><td colSpan={n} className="p-2 text-muted">{t(l(`按公开网站上 2024 年起的评论归纳，同一帖里每人每校只计一次，主题由 AI 标注。算口碑分和判断关键词正负时，越新的评论权重越高（${RECENCY_TEXT}）；页面上的条数不加权。发言的人往往感受强烈，不代表多数家庭，也不影响“不推荐”的判断。`,`Summarised from comments posted on public sites since 2024, counted once per person per school within a thread, with themes labelled by AI. Newer comments weigh more in the feedback score and in whether a keyword is positive or negative (${RECENCY_TEXT}); the counts shown are unweighted. People who post tend to feel strongly. This does not represent most families and never affects the “not recommended” mark.`))}</td></tr>
          {list.some(s=>s.feedback?.gist) && row(t(l('网友怎么说','What people say')),s=>s.feedback?.gist && t(s.feedback.gist),t(l('由 AI 根据这些评论概括，不是原话，也未经核实。','Summarised by AI from these comments. Not quotes, and unverified.')))}
          {metric('voice')}
          {row(t(l('评论','Comments')),s=>s.feedback && <>{t(l(`共 ${s.feedback.n} 条：好评 ${s.feedback.pos}，中评 ${s.feedback.mixed}，差评 ${s.feedback.neg}`,`${s.feedback.n} in total: ${s.feedback.pos} positive, ${s.feedback.mixed} mixed, ${s.feedback.neg} negative`))}<br/><small className="text-muted">{s.feedback.from} – {s.feedback.to}</small></>)}
          {row(t(l('关键词','Keywords')),s=>tagsOf(s).length>0 ? <FeedbackTags school={s}/> : null,t(l('至少两条评论、且占该校评论一成以上说到，并且加权后一边多于另一边时，才列为关键词。霸凌、歧视和安全问题（打架、侵害、威胁、毒品等）例外：有一条就醒目标出。这类反映通常无法核实。数字是评论条数。','A keyword needs at least two comments and a tenth of the school’s total, with more weight on that side than the other. Bullying, discrimination and safety (fights, assault, threats, drugs) are the exception: a single report is enough and is highlighted. Such reports can rarely be verified. Numbers are comments.')))}
          {row(t(l('各主题正负条数','Themes, for and against')),s=>s.feedback && Object.keys(s.feedback.themes).length>0 ? <ul>{THEME_KEYS.filter(k=>s.feedback!.themes[k]).map(k=><li key={k} className="flex justify-between gap-2"><span>{t(THEME_LABEL[k].name)}</span><span className="tabular-nums whitespace-nowrap">+{s.feedback!.themes[k]![0]} / −{s.feedback!.themes[k]![1]}</span></li>)}</ul> : null)}
          {row(source,s=>s.feedback && <ul>{s.feedback.sources.map(x=><li key={x.site}>{x.site} · {x.n} {x.urls.slice(0,5).map((u,i)=><span key={u}><Link url={u} label={`${s.name}, ${x.site} ${i+1}`}>[{i+1}]</Link> </span>)}</li>)}</ul>)}
          {drawer && <tr id="reviews" className="border-t border-line"><td colSpan={n} className="px-2 pt-3"><h4 className="font-semibold">{t(l('逐条评价','Every comment'))}</h4><Reviews school={list[0]}/></td></tr>}
        </>}
        {section(t(l('费用','Costs')),'costs')}
        {!details ? <tr><td colSpan={n} className="p-2 text-muted">{t(details===false?l('费用和学校生活没有加载成功，请刷新页面。','Costs and school life could not be loaded. Please refresh.'):l('加载中…','Loading…'))}</td></tr> : <>
          <tr><td colSpan={n} className="p-2 text-muted">{t(l('取自学校官网，每条都能点开来源，悬停可看原文。“–”表示官网上没找到，不等于不收。价格会变，报名前请向学校确认。这里只列本地学生（公民和居民）的花费；公立学校不收学费。','From school websites. Each item links to its source; hover for the original text. “–” means we found nothing on the website, not that it is free. Prices change, so check with the school. Costs are for domestic students (citizens and residents), who pay no tuition at state schools.'))}</td></tr>
          {metric('donation')}{metric('uniformSet')}
          {list.some(s=>s.uniformShop) && row(t(l('校服网店标价','Uniform shop prices')),s=><UniformShop d={details[s.id]}/>,t(l('每件的标价，悬停可看具体商品。来自学校校服供应商的公开网店，已去掉鞋、书包、二手和清仓商品。','Listed price per item; hover for the products. From the public online shop of the school’s uniform supplier, leaving out shoes, bags, second-hand and clearance items.')))}
          {COST_KEYS.filter(k=>list.some(s=>details[s.id].profile.costs.some(c=>c.item===k))).map(k=>row(t(COST_LABEL[k]),s=><Costs d={details[s.id]} item={k}/>))}
          {section(t(l('学校生活','School life')),'life')}
          {row(t(l('校服','Uniform')),s=><Life d={details[s.id]} k="uniform"/>)}
          {row(t(l('午餐','Lunch')),s=><Life d={details[s.id]} k="lunch"/>)}
          {row(t(l('托管','Care')),s=><Life d={details[s.id]} k="care"/>)}
          {row(t(l('设施','Facilities')),s=><Life d={details[s.id]} k="facilities"/>,t(l('来自学校官网，以及 Sport NZ 泳池名单和教育部扩建名单。泳池目前是否开放请问学校。校舍新旧和质量没有每校的公开评级。','From school websites, plus Sport NZ’s pool list and the Ministry’s list of funded classrooms. Ask the school whether its pool is in use. Building age and condition are not published by school.')))}
          {row(t(l('社团和活动','Clubs and activities')),s=><Life d={details[s.id]} k="clubs"/>)}
          {row(t(l('营地和出行','Camps and trips')),s=><Life d={details[s.id]} k="camps"/>)}
          {list.some(s=>details[s.id].profile.destinations.length) && row(t(l('毕业去向（学校自述）','Leaver destinations (school’s own account)')),s=><Life d={details[s.id]} k="destinations"/>,t(l('学校自己公布的内容，口径不一，不宜直接比较。升奥克兰大学、AUT 或海外大学的比例，没有公开的每校统一数据。','Published by the school in its own terms, so not directly comparable. No consistent school-level figures are published for entry to the University of Auckland, AUT or overseas universities.')))}
        </>}
        {section(t(l('背景','Background')),'background')}
        {row(source,s=><Link url={profile(s)}>{t(l('教育部目录','Education Counts'))}</Link>)}
        {metric('roll')}
        {row(t(l('历年人数','Roll history')),(s,i)=>s.rolls.length>1 && <Bars max={most(s=>s.rolls.map(p=>p.value))} data={s.rolls.map(p=>[String(p.year),p.value])} color={drawer?'var(--sea)':SERIES[i]}/>,t(l('每年 7 月 1 日的在校人数，来源：教育部。','Students on 1 July each year. Source: Ministry of Education.')))}
        {metric('rollGrowth')}{metric('yearSize')}
        {row(t(l('教师人数','Teachers')),s=>{const x=s.teachers.at(-1);return x?<>{x.head} <span className="text-muted">{x.ftte!==undefined && t(l(`· 折合全职 ${x.ftte.toFixed(1)} 人 `,`· ${x.ftte.toFixed(1)} full-time equivalent `))}</span><Link url="https://www.educationcounts.govt.nz/statistics/teacher-numbers">{x.year}</Link>{RTLB_LEAD.has(s.id) && <p className="text-xs text-muted">{t(l('这所学校是区域巡回辅导老师（RTLB）的牵头学校，人数里可能有不在本校任教的老师。','This is the lead school for the regional learning and behaviour service (RTLB), so the count may include teachers who work in other schools.'))} <Link url="https://www.education.govt.nz/education-professionals/schools-year-0-13/learning-support/resource-teachers-learning-and-behaviour/find-rtlb-service">{t(l('来源','Source'))}</Link></p>}</>:'–'},t(metricByKey.teachers.hint))}
        {row(t(l('历年教师人数','Teacher history')),(s,i)=>s.teachers.length>1 && <Bars max={most(s=>s.teachers.map(p=>p.head))} data={s.teachers.map(p=>[String(p.year),p.head])} color={drawer?'var(--sea)':SERIES[i]}/>)}
        {metric('perTeacher')}
        {row(t(l('校园面积','Campus area')),s=>s.campus && <Link url={s.campus.url}>{t(l(`${s.campus.hectares} 公顷`,`${s.campus.hectares} ha`))}</Link>)}{metric('landPer')}
        {row(t(l('各年级人数','Students by year level')),(s,i)=>s.levels && s.stage!=='specialist' && <Bars max={most(s=>s.levels??[])} data={s.levels.flatMap((n,y):[string,number][]=>n?[[y===12?t(l('13 年级及以上','Year 13+')):t(l(`${y+1} 年级`,`Year ${y+1}`)),n]]:[])} color={drawer?'var(--sea)':SERIES[i]}/>,t(l(`${dataset.updated.rolls} 年 7 月，按教育部拨款年级统计，与实际分班略有出入：读到 6 年级的学校可能显示少量 7 年级学生。`,`July ${dataset.updated.rolls}, by Ministry funding year level. This can differ from actual classes: schools ending at Year 6 may show a few Year 7 students.`)))}
        {metric('eqi')}{metric('intlPct')}
        <tr><td colSpan={n} className="p-2 text-muted">{t(l('族裔按人数列出，每人可计入多个族裔。','Ethnicity counts can include each student in more than one group.'))}</td></tr>
        {(Object.keys(groups) as (keyof typeof groups)[]).map(k=>row(t(groups[k]),s=>{
          const v=s.ethnicity[k]
          return v===null?'–':<>{v}{!!s.roll && <div className="h-1 bg-sunken"><div className="h-full bg-sea" style={{width:100*v/s.roll+'%'}}/></div>}</>
        }))}
        {drawer && <>
          {section(t(l('实用信息','Practical information')),'contact')}
          {row(source,s=><Link url={profile(s)}>{t(l('教育部目录','Education Counts'))}</Link>)}
          {row(t(l('校长','Principal')),s=>s.principal)}
          {row(t(l('电话','Phone')),s=>s.phone&&<Link url={'tel:'+s.phone}>{s.phone}</Link>)}
          {row(t(l('邮箱','Email')),s=>s.email&&<Link url={'mailto:'+s.email}>{s.email}</Link>)}
          {row(t(l('网站','Website')),s=>s.website&&<Link url={s.website}>{s.website}</Link>)}
        </>}
        {row(t(l('学区','Enrolment zone')),s=>s.zoned?<Link url={s.website}>{t(s.website?l('有，查看学校网站地图','Yes, see map on school website'):l('有','Yes'))}</Link>:t(l('无','No')),t(ZONE_RULE))}
        {row(t(l('捐款','Donations')),s=>t(s.donations.startsWith('Donations should not')?l('仅限学校露营','School camps only'):l('可能征求捐款','Donations may be requested')))}
        {drawer && row(t(l('建校年份','Opened')),s=>s.opened?.slice(0,4))}
        {row(t(l('性别','Gender')),s=>t(GENDER_LABEL[s.gender]))}
        {row(t(l('年级','Years taught')),s=>s.years?.join('–'))}
      </tbody>
    </table>
  </div>
}
