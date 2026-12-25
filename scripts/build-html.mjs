// 打成一个可以双击打开的网页：根目录的 学校对比.html（含本机的评价正文，不进仓库，不要公开发布）
import { readFile, writeFile } from 'node:fs/promises'
import { build } from 'vite'
import { path } from './config.mjs'

const { output } = [await build({ logLevel: 'warn', build: { write: false, assetsInlineLimit: Infinity, cssCodeSplit: false, modulePreload: false, chunkSizeWarningLimit: 1e5, rolldownOptions: { output: { codeSplitting: false } } } })].flat()[0]
const text = (x) => (typeof x.source === 'string' ? x.source : Buffer.from(x.source).toString('utf8'))
const chunks = output.filter((x) => x.type === 'chunk'), assets = output.filter((x) => x.type === 'asset')
if (chunks.length !== 1) throw new Error('脚本没有合成一个：' + chunks.map((x) => x.fileName).join('、'))
const css = assets.filter((x) => x.fileName.endsWith('.css')).map(text).join('\n')
let js = chunks[0].code
// 本地文件不能直接起地图的后台线程，改成内嵌的 blob
for (const x of assets.filter((x) => /worker.*\.js$/.test(x.fileName))) {
  const name = x.fileName.split('/').pop(), re = new RegExp('new URL\\((["`])[^"`]*' + name.replaceAll('.', '\\.') + '\\1, ?[^)]*\\)\\.href|(["`])[^"`]*' + name.replaceAll('.', '\\.') + '\\2', 'g')
  if (!re.test(js)) throw new Error('找不到地图线程的引用：' + name)
  js = js.replace(re, () => `URL.createObjectURL(new Blob([${JSON.stringify(text(x))}],{type:"text/javascript"}))`)
}
const left = assets.map((x) => x.fileName).filter((f) => !/\.(css|html)$|worker.*\.js$/.test(f))
if (left.length) throw new Error('还有没内嵌的文件：' + left.join('、'))
const html = (await readFile(path('index.html'), 'utf8'))
  .replace('</head>', () => `<style>${css.replaceAll('</style', '<\\/style')}</style>\n</head>`)
  .replace(/<script type="module"[^>]*><\/script>/, () => `<script type="module">${js.replaceAll('</script', '<\\/script').replaceAll('<!--', '<\\!--')}</script>`)
await writeFile(path('学校对比.html'), html)
console.log('已生成 学校对比.html', (html.length / 1e6).toFixed(1), 'MB')
