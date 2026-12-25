// 第 7 步：合并全部归类结果，写入 data/manual/feedback.json。用法：node scripts/feedback/merge.mjs <工作目录>
// 工作目录里：agreed.json（compare.mjs 的产物，新一轮收集）、manual-*.json（人工逐条看过的零散记录）、extra-themes.json（补标的主题）都会并入
import {FEEDBACK_FROM} from '../config.mjs'
import {createHash} from 'node:crypto'
import {existsSync,readdirSync,readFileSync as r,writeFileSync as w} from 'node:fs'
const S=process.argv[2],J=f=>JSON.parse(r(f,'utf8').replace(/^\uFEFF/,''))
const more=existsSync(`${S}/extra-themes.json`)?J(`${S}/extra-themes.json`):{}
const out=[],add=(x,o={})=>out.push({id:'',schoolId:x.schoolId,site:x.site,url:x.url,date:x.date,role:x.role??'unknown',sentiment:x.sentiment,themes:x.themes,text:x.text??x.summary??'',...o})
// SchoolParrot：正负面用评论者打的星；主题取两份独立归类一致的（parrot-agree.mjs）
const tag=new Map(Object.entries(J(`${S}/parrot-final.json`)))
for(const x of J(S+'/parrot/items.json')){const t=tag.get(x.key);if(!t)throw new Error('missing '+x.key);if(!t.skip)add(x,{role:x.role.toLowerCase(),sentiment:x.stars>=4?1:x.stars<=2?-1:0,themes:t.themes})}
// Reddit、小红书：两次独立判断合并后的结果
const cache={},textOf=(d,id)=>{const m=cache[d]??=new Map((v=>v.records??v)(J(`${S}/${d}/records.json`)).map(x=>[x.id,x.text]));return m.get(id)??''}
for(const d of ['blind-r','blind-x'])J(`${S}/${d}/final.json`).records.forEach(x=>add({...x,text:textOf(d,x.id),themes:{...x.themes,...more[`${d}-${x.id}`]},url:x.url.split('?')[0]}))
for(const d of readdirSync(S))if(existsSync(`${S}/${d}/agreed.json`))J(`${S}/${d}/agreed.json`).forEach(x=>{const [key,who]=x.ref.split('|'),h=J(`${S}/${d}/threads.json`).find(q=>q.key===key);add({...x,text:who==='body'?`${h.title} / ${h.body}`:h.comments.find(c=>c.i===+who)?.text})})
for(const f of readdirSync(S).filter(f=>/^manual-.*\.json$/.test(f)))J(`${S}/${f}`).forEach(x=>add(x))
// 补充搜索：已逐条归类过的 Reddit 帖不重复计
const thread=u=>/comments\/([a-z0-9]+)/.exec(u)?.[1]??u
const seen=new Set(Object.keys(J('data/cache/feedback/reddit.json').items).map(thread))
for(const f of ['rep-en','rep-zh'])if(existsSync(`${S}/${f}/result.json`))for(const x of J(`${S}/${f}/result.json`).records)if(!seen.has(thread(x.url))){add({...x,themes:{...x.themes,...more[`${x.url}|${x.schoolId}|${x.date}`]}});console.log('extra',x.site,x.schoolId,x.date,x.summary)}
// 人工复核裁定：剔除或改判
const review=J('data/manual/feedback-review.json').records,used=new Set()
const final=out.flatMap(y=>{const x={...y},id=x.id=createHash('sha1').update([x.schoolId,x.site,x.date,x.text].join('|')).digest('hex').slice(0,8),v=review[id];if(!v)return [x];used.add(id);return v.drop?[]:[{...x,sentiment:v.sentiment??x.sentiment,themes:{...x.themes,...v.themes}}]})
console.log('复核裁定',Object.keys(review).length,'已套用',used.size)
const keep=final.filter(x=>+x.date.slice(0,4)>=FEEDBACK_FROM).sort((a,b)=>a.schoolId-b.schoolId||a.site.localeCompare(b.site)||a.date.localeCompare(b.date))
// 写“网友怎么说”时用的原文，只留在工作目录
w(`${S}/gist-in.json`,JSON.stringify(keep.map(({id,schoolId,site,date,role,sentiment,themes,text})=>({id,schoolId,site,date,role,sentiment,themes,text}))))
const n={};keep.forEach(x=>n[x.site]=(n[x.site]??0)+1)
w('data/manual/feedback.json',`{\n "retrieved": "${new Date().toLocaleDateString('sv')}",\n "note": "公开网站评论的主题归纳；不含原文。sentiment 1 好评 0 中评 -1 差评；themes 1 正面 -1 负面",\n "records": [\n`+keep.map(({text,...x})=>'  '+JSON.stringify(x)).join(',\n')+'\n ]\n}\n')
console.log('records',keep.length,'dropped old',final.length-keep.length,n)