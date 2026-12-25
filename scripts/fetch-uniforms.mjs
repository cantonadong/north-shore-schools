// 从公开的校服网店读每所学校的标价 → data/sources/uniforms.json
// 只读允许程序访问的公开商品页，不登录、不下单；对应关系按店里的学校专页逐一核对，注意外地有同名学校
import { today, path, writeJson } from './config.mjs'

const NZU = {
  30: 'glenfieldcollege', 35: 'carmel-college', 344: 'westminster', 1225: 'belmontint', 1230: 'birkdaleprimary', 1231: 'birkenheadprimary', 1242: 'campbellsbayschool',
  1278: 'forresthill', 1295: 'glenfieldintermediate', 1299: 'greenhitheschool', 1342: 'longbayprimaryschool', 1350: 'manukaprimaryschool', 1375: 'milford', 1394: 'northcoteint',
  1407: 'orewaprimary', 1492: 'stjohns-mairangibay', 1516: 'sunnybrae', 1538: 'torbay', 1555: 'wairauinterm', 1573: 'willowpark', 6763: 'whangaparaoacollege', 6788: 'hpps',
}
const ARGYLE = {
  28: 'north-shore/rangitoto-college', 725: 'auckland/scott-point-school', 767: 'rodney/nukumea-primary-school', 1194: 'rodney/red-beach-primary-school', 1202: 'north-shore/albany-primary-school',
  1237: 'north-shore/browns-bay-school', 1314: 'auckland/hobsonville-school', 1396: 'north-shore/northcross-intermediate-school', 1481: 'north-shore/sherwood-primary-school', 1513: 'rodney/stanmore-bay-school',
  1518: 'north-shore/sunnynook-primary-school', 1571: 'rodney/whangaparaoa-school', 1572: 'auckland/whenuapai-school', 1592: 'auckland/marina-view-school', 6920: 'rodney/gulf-harbour-school', 6946: 'north-shore/oteha-valley-school',
}
const SHOPIFY = {
  764: ['www.schooluniform.co.nz', 'ahutoetoe-school'], 1464: ['www.schooluniform.co.nz', 'riverhead-school'], 1482: ['www.schooluniform.co.nz', 'silverdale-school'], 1500: ['www.schooluniform.co.nz', 'st-leos-catholic-primary-school'],
  1226: ['myschooluniform.nz', 'belmont-primary-school'], 1244: ['myschooluniform.nz', 'chelsea-primary-school'], 1327: ['myschooluniform.nz', 'kauri-park-school-coming-soon'], 1524: ['myschooluniform.nz', 'takapuna-normal-intermediate-school'],
  1525: ['myschooluniform.nz', 'takapuna-primary-school'], 1528: ['myschooluniform.nz', 'target-road-school'],
}

const get = async (url) => {
  const r = await fetch(url, { headers: { 'user-agent': 'school-info-reader/1.0' }, signal: AbortSignal.timeout(20000) })
  if (!r.ok) throw new Error(`${r.status} ${url}`)
  return r.text()
}
const decode = (s) => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#x27;|&apos;|&rsquo;/g, "'").replace(/&quot;/g, '"')
const text = (h) => decode(h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/g, ' ').replace(/<[^>]+>/g, '\n')).split('\n').map((x) => x.trim()).filter(Boolean)

/** 商品名后面跟着标价；中间只允许出现编号之类的短行 */
function priced(lines) {
  const out = []
  lines.forEach((x, i) => {
    const m = /^\$\s?(\d[\d,]*(?:\.\d\d)?)/.exec(x)
    if (!m) return
    let j = i - 1
    while (j >= 0 && /^(Quick Look|Product Code:?.*|Code:?.*|From|Price:?|NEW|Sale|[A-Z0-9 /_-]{4,}\d[A-Z0-9 /_-]*)$/.test(lines[j]) && i - j < 6) j--
    if (j >= 0 && !/^\$|cart|subtotal|total/i.test(lines[j])) out.push({ name: lines[j], price: +m[1].replace(/,/g, '') })
  })
  return out
}

/** NZ Uniforms 的商品格：名称在 h4，标价在 prod-price（有特价时取最后一个，即现价） */
const nzuItems = (h) => h.split('cat-product-caption').slice(1).flatMap((b) => {
  const name = /<h4>\s*<a[^>]*>([\s\S]*?)<\/a>/.exec(b), box = /class="prod-price"[^>]*>([\s\S]*?)<\/div>/.exec(b)
  const prices = box ? [...text(box[1]).join(' ').matchAll(/\$\s?(\d[\d,]*(?:\.\d\d)?)/g)] : []
  return name && prices.length ? [{ name: text(name[1]).join(' '), price: +prices.at(-1)[1].replace(/,/g, '') }] : []
})

async function nzu(host) {
  const base = `https://${host}.nzuniforms.com`, home = await get(base + '/')
  const cats = [...new Set([...home.matchAll(/href="(?:https?:\/\/[^"/]+)?(\/catalog\/[^"?#]+)"/g)].map((m) => m[1]))]
  const items = [], pages = new Set(), old = new Set()
  for (const c of cats) {
    const first = await get(base + c)
    // 清仓的旧款会让价格显得很低，剔除
    if (/\/old-uniform|discount|clearance/i.test(c)) for (const x of nzuItems(first)) old.add(x.name + x.price)
    items.push(...nzuItems(first))
    for (const m of first.matchAll(/href="([^"]*(?:pageno|page|PageNum|PageIndex)=?\d+[^"]*)"/gi)) pages.add(new URL(decode(m[1]), base + c).href)
  }
  for (const p of pages) items.push(...nzuItems(await get(p)))
  return { shop: 'NZ Uniforms', url: base + '/', items: items.filter((x) => !old.has(x.name + x.price)) }
}
async function argyle(p) {
  const url = 'https://www.argyleonline.co.nz/shop/' + p
  return { shop: 'Argyle Schoolwear', url, items: priced(text(await get(url))) }
}
let turn = Promise.resolve()
/** 这两家店限制访问频率：排队，一次一个，间隔 5 秒 */
const shopify = (x) => (turn = turn.catch(() => {}).then(() => new Promise((ok) => setTimeout(ok, 5000))).then(() => readShopify(x)))
async function readShopify([host, handle]) {
  const url = `https://${host}/collections/${handle}`
  const { products } = JSON.parse(await get(url + '/products.json?limit=250'))
  return { shop: host === 'myschooluniform.nz' ? 'My School Uniform' : 'The School Uniform Co.', url, items: products.map((x) => ({ name: x.title.trim(), price: Math.min(...x.variants.map((v) => +v.price)) })) }
}

const jobs = [...Object.entries(NZU).map(([id, h]) => [id, () => nzu(h)]), ...Object.entries(ARGYLE).map(([id, p]) => [id, () => argyle(p)]), ...Object.entries(SHOPIFY).map(([id, x]) => [id, () => shopify(x)])]
const schools = {}
const queue = [...jobs]
await Promise.all([1, 2, 3, 4].map(async () => {
  while (queue.length) {
    const [id, run] = queue.shift()
    try {
      const r = await run(), seen = new Set()
      r.items = r.items.filter((x) => x.price > 0 && !seen.has(x.name + x.price) && seen.add(x.name + x.price))
      if (r.items.length) schools[id] = r
      console.log(id, r.shop, r.items.length)
    } catch (e) { console.log(id, '读取失败', e.message) }
  }
}))
await writeJson(path('data/sources/uniforms.json'), { retrieved: today(), schools })
console.log('共', Object.keys(schools).length, '所')
