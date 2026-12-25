import { openReader, BlockedError } from './index.mjs'

const args = process.argv.slice(2), urls = [], domains = []
let reader, file, text, mode
try {
  while (args.length) {
    const arg = args.shift()
    if (arg === '--window') mode = 'window'
    else if (arg === '--text') text = true
    else if (arg === '--domain' && args.length) domains.push(args.shift())
    else if (arg === '--out' && args.length) file = args.shift()
    else if (arg.startsWith('-')) throw Error()
    else urls.push(arg)
  }
  if (!urls.length) throw Error()
  reader = await openReader({ domains:domains.length ? domains : urls.map(u=>new URL(u).hostname), mode })
  const results = await reader.readMany(urls, {
    ready: () => !!document.body?.innerText.trim(),
    extract: () => {
      const main = document.querySelector('main,article,[role=main]') || document.body
      return { title:document.title, text:main.innerText.trim(),
        links:[...main.querySelectorAll('a[href]')].filter(a=>/^https?:$/.test(a.protocol))
          .map(a=>({text:a.innerText, href:a.href})) }
    },
    complete: r => !!r.text
  }, { file })
  for (const url of urls) {
    const r = results[url]
    if (r.error || r.incomplete) process.exitCode = 1
    console.log(text ? r.error || r.title+'\n'+r.text : JSON.stringify({url,...r}))
  }
} catch (e) {
  const blocked = e instanceof BlockedError
  console.error(blocked ? e.message : 'Read failed. Usage: node cli.mjs <url...> [--window] [--domain host] [--out file.json] [--text]')
  process.exitCode ||= blocked ? 2 : 1
} finally { await reader?.close() }
