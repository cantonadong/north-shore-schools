// 第 4 步：校验归类结果能对回原帖，并抽样打印供人工核对
import {readFileSync as r,writeFileSync as w} from 'node:fs'
const S=process.argv[2],dirs=process.argv.slice(3)
const names=Object.fromEntries(JSON.parse(r('src/data/schools.json','utf8')).schools.map(s=>[s.id,s.name]))
let bad=0,seen=new Set()
for(const n of dirs){const th=new Map(JSON.parse(r(`${S}/${n}/threads.json`,'utf8')).map(x=>[x.key,x])),d=JSON.parse(r(`${S}/${n}/result.json`,'utf8').replace(/^\uFEFF/,''))
 console.log('##',n,'records',d.records.length,'threads',th.size,'read',d.threadsRead.length,'missing',[...th.keys()].filter(k=>!d.threadsRead.includes(k)).join()||'none')
 const recs=[]
 for(const x of d.records){const t=th.get(x.key),c=x.who==='body'?null:t?.comments.find(c=>c.i===x.who),id=x.key+x.who+x.schoolId
  if(!t||(x.who!=='body'&&!c)||!names[x.schoolId]||seen.has(id)){bad++;console.log('BAD',JSON.stringify(x));continue}
  seen.add(id);recs.push({...x,url:t.url,site:t.site,text:c?c.text:t.title+' / '+t.body})}
 w(`${S}/${n}/checked.json`,JSON.stringify(recs))
 for(let i=2;i<recs.length;i+=Math.max(1,Math.floor(recs.length/9))){const x=recs[i];console.log(`${x.key}/${x.who} ${names[x.schoolId]} ${x.date} ${x.role} s${x.sentiment} ${JSON.stringify(x.themes)}\n     ${x.text.replace(/\s+/g,' ').slice(0,330)}`)}}
console.log('bad',bad)
