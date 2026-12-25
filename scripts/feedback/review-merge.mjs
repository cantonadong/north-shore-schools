// 第 6 步：比较两次判断并合并：主题要两次一致，正反相反算中评
import {readFileSync as r,writeFileSync as w} from 'node:fs'
const [,,S,dir]=process.argv
const rec=JSON.parse(r(`${S}/${dir}.orig.json`,'utf8')),rv=new Map(JSON.parse(r(`${S}/${dir}/review.json`,'utf8').replace(/^\uFEFF/,'')).reviews.map(x=>[x.id,x]))
if(rec.some(x=>!rv.has(x.id)))throw new Error('missing reviews')
const kept=rec.filter(x=>rv.get(x.id).keep),diff=kept.filter(x=>rv.get(x.id).sentiment!==x.sentiment),flip=diff.filter(x=>rv.get(x.id).sentiment*x.sentiment<0)
console.log('total',rec.length,'kept',kept.length,'sentiment differs',diff.length,'opposite',flip.length)
console.log('--DIFF');for(const x of diff)console.log(x.id,x.school,'first',x.sentiment,'second',rv.get(x.id).sentiment,'|',x.text.replace(/\s+/g,' ').slice(0,260))
console.log('--DROPPED sample');rec.filter(x=>!rv.get(x.id).keep).filter((_,i)=>i%6===0).forEach(x=>console.log(x.id,x.school,'|',rv.get(x.id).reason,'|',x.text.replace(/\s+/g,' ').slice(0,170)))
// 主题取两次都认可的；正负面不一致时取复审值，正反相反的算中评
const out=kept.map(x=>{const v=rv.get(x.id);return {id:x.id,schoolId:x.schoolId,site:x.site,url:x.url,date:x.date,role:x.role,sentiment:v.sentiment*x.sentiment<0?0:v.sentiment,themes:Object.fromEntries(Object.entries(v.themes).filter(([k,n])=>x.themes[k]===n))}})
w(`${S}/${dir}/final.json`,JSON.stringify({records:out}))
const y={};out.forEach(x=>y[x.date.slice(0,4)]=(y[x.date.slice(0,4)]??0)+1);console.log(y)
