// 第 3 步：把 Reddit、小红书帖子分给归类任务
// node split.mjs <scratch> reddit|xhs 输出目录...   把帖子按字数平均分给几个归类任务
import {FEEDBACK_FROM} from '../config.mjs'
import {readFileSync as r,writeFileSync as w,mkdirSync,copyFileSync} from 'node:fs'
const [,,S,site,...dirs]=process.argv
const d=JSON.parse(r(`data/cache/feedback/${site}.json`,'utf8'))
const all=Object.entries(d.items).filter(([,x])=>!x.pending&&(x.title||x.body))
const year=x=>+(/20\d\d/.exec(x.date??'')?.[0]??2026)
// 整帖及全部评论都早于 FEEDBACK_FROM的直接去掉
const use=all.filter(([,x])=>year(x)>=FEEDBACK_FROM||x.comments.some(c=>/20\d\d/.test(c.date)&&year(c)>=FEEDBACK_FROM))
const th=use.map(([url,x],i)=>({key:(site==='xhs'?'x':'r')+i,site:site==='xhs'?'xiaohongshu.com':'reddit.com',url,title:x.title,date:x.date,body:x.body,comments:x.comments.map((c,i)=>({i,...c})),schools:x.for.filter(n=>typeof n==='number')}))
const bins=dirs.map(()=>({n:0,v:[]}))
for(const x of th.sort((a,b)=>JSON.stringify(b).length-JSON.stringify(a).length)){const b=bins.sort((a,b)=>a.n-b.n)[0];b.v.push(x);b.n+=JSON.stringify(x).length}
const schools=JSON.parse(r('src/data/schools.json','utf8')).schools.map(s=>({id:s.id,name:s.name,suburb:s.suburb,years:s.years}))
dirs.forEach((n,i)=>{const p=`${S}/${n}`;mkdirSync(p,{recursive:true});w(p+'/threads.json',JSON.stringify(bins[i].v,null,1));w(p+'/schools.json',JSON.stringify(schools));copyFileSync('docs/codex/11-feedback-tag.md',p+'/brief.md');console.log(n,'threads',bins[i].v.length,'comments',bins[i].v.reduce((a,x)=>a+x.comments.length,0),'chars',bins[i].n)})
console.log('all',all.length,'used',use.length,'errors',Object.values(d.done).filter(x=>x.error).length,'schools',Object.keys(d.done).length)
