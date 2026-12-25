// 只把上次没归类过的帖子交给归类任务：node scripts/feedback/split-new.mjs <工作目录> reddit|xhs|facebook 输出目录 已归类目录...
import {FEEDBACK_FROM} from '../config.mjs'
import {existsSync,readFileSync as r,writeFileSync as w,mkdirSync,copyFileSync} from 'node:fs'
const [,,S,site,out,...old]=process.argv
const J=f=>JSON.parse(r(f,'utf8').replace(/^\uFEFF/,''))
const schools=J('src/data/schools.json').schools.map(s=>({id:s.id,name:s.name,suburb:s.suburb,years:s.years}))
const norm=u=>u.split('?')[0]
const seen=new Set(old.filter(d=>existsSync(`${S}/${d}/threads.json`)).flatMap(d=>J(`${S}/${d}/threads.json`).map(x=>norm(x.url))))
const d=J(`data/cache/feedback/${site}.json`)
const pre={reddit:'R',xhs:'X',facebook:'F'}[site],host={reddit:'reddit.com',xhs:'xiaohongshu.com',facebook:'facebook.com'}[site]
const year=x=>+(/20\d\d/.exec(x.date??'')?.[0]??2026)
const all=site==='facebook'
  ?Object.entries(d).filter(([,x])=>x.reviews?.some(v=>v.date>=String(FEEDBACK_FROM)&&v.text)).map(([id,x])=>[x.url,{title:`Public reviews of ${x.name}`,body:'',date:'',for:[+id],comments:x.reviews.filter(v=>v.date>=String(FEEDBACK_FROM)&&v.text).map(v=>({date:v.date,text:(v.positive?'[recommends] ':'[does not recommend] ')+v.text}))}])
  :Object.entries(d.items).filter(([,x])=>!x.pending&&(x.title||x.body)&&(year(x)>=FEEDBACK_FROM||x.comments.some(c=>/20\d\d/.test(c.date)&&year(c)>=FEEDBACK_FROM)))
const th=all.filter(([u])=>!seen.has(norm(u))).map(([url,x],i)=>({key:pre+i,site:host,url,title:x.title,date:x.date,body:x.body,comments:x.comments.map((c,i)=>({i,...c})),schools:x.for.filter(n=>typeof n==='number')}))
const p=`${S}/${out}`;mkdirSync(p,{recursive:true});w(p+'/threads.json',JSON.stringify(th,null,1));w(p+'/schools.json',JSON.stringify(schools));copyFileSync('docs/codex/11-feedback-tag.md',p+'/brief.md')
console.log(out,'已归类过',seen.size,'新帖',th.length,'评论',th.reduce((a,x)=>a+x.comments.length,0),'字数',JSON.stringify(th).length)
for(const x of th.slice(0,6))console.log(' ',x.title.slice(0,80),'|',x.date.slice(0,10),x.comments.length)
