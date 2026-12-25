// 第 7 步：合并全部归类结果，写入 data/manual/feedback.json。用法：node scripts/feedback/merge.mjs data/cache/feedback
import {existsSync,readFileSync as r,writeFileSync as w} from 'node:fs'
const S=process.argv[2],J=f=>JSON.parse(r(f,'utf8').replace(/^\uFEFF/,''))
const out=[],add=(x,o={})=>out.push({schoolId:x.schoolId,site:x.site,url:x.url,date:x.date,role:x.role??'unknown',sentiment:x.sentiment,themes:x.themes,...o})
// SchoolParrot：正负面用评论者打的星
const tag=new Map([1,2].flatMap(n=>J(`${S}/tag-p${n}/result.json`).records).map(x=>[x.key,x]))
for(const x of J(S+'/parrot/items.json')){const t=tag.get(x.key);if(!t)throw new Error('missing '+x.key);if(!t.skip)add(x,{role:x.role.toLowerCase(),sentiment:x.stars>=4?1:x.stars<=2?-1:0,themes:t.themes})}
// Reddit、小红书：两次独立判断合并后的结果
for(const d of ['blind-r','blind-x'])J(`${S}/${d}/final.json`).records.forEach(x=>add({...x,url:x.url.split('?')[0]}))
// 补充搜索：已逐条归类过的 Reddit 帖不重复计
const thread=u=>/comments\/([a-z0-9]+)/.exec(u)?.[1]??u
const seen=new Set(Object.keys(J('data/cache/feedback/reddit.json').items).map(thread))
for(const f of ['rep-en','rep-zh'])if(existsSync(`${S}/${f}/result.json`))for(const x of J(`${S}/${f}/result.json`).records)if(!seen.has(thread(x.url))){add(x);console.log('extra',x.site,x.schoolId,x.date,x.summary)}
const keep=out.filter(x=>+x.date.slice(0,4)>=2021).sort((a,b)=>a.schoolId-b.schoolId||a.site.localeCompare(b.site)||a.date.localeCompare(b.date))
const n={};keep.forEach(x=>n[x.site]=(n[x.site]??0)+1)
w('data/manual/feedback.json',`{\n "retrieved": "${new Date().toLocaleDateString('sv')}",\n "note": "公开网站评论的主题归纳；不含原文。sentiment 1 好评 0 中评 -1 差评；themes 1 正面 -1 负面",\n "records": [\n`+keep.map(x=>'  '+JSON.stringify(x)).join(',\n')+'\n ]\n}\n')
console.log('records',keep.length,'dropped old',out.length-keep.length,n)