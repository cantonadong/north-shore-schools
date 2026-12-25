import { Connection } from 'puppeteer-core'
import { NodeWebSocketTransport } from 'puppeteer-core/internal/node/NodeWebSocketTransport.js'
import { spawn } from 'node:child_process'
import { mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { randomUUID } from 'node:crypto'

export class BlockedError extends Error {
  constructor(url, status) {
    super("Access blocked. Try mode: 'window' or complete the check in CentBrowser.")
    this.name = 'BlockedError'
    Object.assign(this, { url, status })
  }
}

async function connect(port) {
  const response = await fetch(`http://127.0.0.1:${port}/json/version`, {
    redirect: 'error', signal: AbortSignal.timeout(5000)
  })
  const { webSocketDebuggerUrl: url, Browser } = await response.json()
  if (new URL(url).host !== '127.0.0.1:' + port || !/Chrome|CentBrowser/.test(Browser)) throw Error()
  return new Connection(url, await NodeWebSocketTransport.create(url), 0, 30000)
}

/** Start only CentBrowser, with a private profile and an OS-assigned port. */
export async function launch(visible = false) {
  const dir = await mkdtemp(join(tmpdir(), 'cent-reader-'))
  const child = spawn(process.env.READER_BROWSER || 'D:/Program/CentBrowser/chrome.exe', [
    '--user-data-dir=' + dir, '--remote-debugging-port=0', '--no-first-run',
    '--no-default-browser-check', '--disable-background-networking', '--disable-extensions',
    ...(visible ? [] : ['--headless=new']), 'about:blank'
  ], { stdio: 'ignore', windowsHide: true })
  const exited = new Promise(resolve => child.once('exit', resolve).once('error', resolve))
  let conn
  async function close() {
    await conn?.send('Browser.close').catch(() => {})
    conn?.dispose()
    await Promise.race([exited, wait(2000, null, { ref: false })])
    if (child.pid && child.exitCode === null && !child.signalCode) child.kill()
    await exited
    await rm(dir, { recursive: true, force: true, maxRetries: 12, retryDelay: 100 })
  }
  try {
    for (let i = 0; i < 150 && child.pid && child.exitCode === null; i++) {
      const port = parseInt(await readFile(join(dir, 'DevToolsActivePort'), 'utf8').catch(() => ''))
      if (port && port !== 9222) {
        conn = await connect(port)
        return { conn, dir, port, close }
      }
      await wait(100)
    }
    throw Error()
  } catch {
    await close()
    throw Error('Cannot start CentBrowser')
  }
}

async function save(file, data) {
  const temp = file + '.' + randomUUID()
  try {
    await writeFile(temp, JSON.stringify(data, null, 2), { flag: 'wx' })
    await rename(temp, file)
  } finally { await rm(temp, { force: true }) }
}

/** @param {{domains:string[], mode?:'headless'|'window', port?:number, concurrency?:number, gapMs?:number[]}} options */
export async function openReader({ domains, mode = 'headless', port = 9222, concurrency = 3, gapMs = [800, 1500] }) {
  const windowed = mode === 'window'
  if (!['headless','window'].includes(mode) || !Number.isInteger(port) || !Number.isSafeInteger(concurrency) ||
      concurrency < 1 || gapMs.length !== 2 || !gapMs.every(Number.isFinite) || gapMs[0] < 0 ||
      gapMs[1] < gapMs[0] || !domains?.length) throw Error('Invalid reader options')
  const hosts = domains.map(d => {
    const host = new URL('https://' + d).hostname
    if (host !== d.toLowerCase() || host.startsWith('.')) throw Error('Invalid domain')
    return host
  }).sort((a,b) => a.length - b.length)
  const site = host => hosts.find(d => host === d || host.endsWith('.' + d))
  function allowed(url) {
    try {
      const u = new URL(url)
      return /^https?:$/.test(u.protocol) && !u.username && !u.password && site(u.hostname)
    } catch { return false }
  }
  const start = Date.now(), counts = { pages:0, retries:0, incomplete:0, failures:0 }
  const stats = () => ({ ...counts, pagesPerMinute: counts.pages * 60000 / Math.max(1, Date.now()-start) })
  const abort = new AbortController(), { signal } = abort
  const owned = new Set(), secrets = new Set(), next = new Map()
  let conn, browser, browserContextId, tab, closing, writes = Promise.resolve()
  async function create() {
    const { targetId } = await conn.send('Target.createTarget', { url:'about:blank', newWindow:windowed || undefined, browserContextId })
    owned.add(targetId)
    return { targetId, session: await conn.createSession({ targetId }) }
  }
  async function drop(id) {
    if (owned.has(id)) {
      await conn.send('Target.closeTarget', { targetId:id })
      owned.delete(id)
    }
  }
  const interrupt = () => { process.exitCode = 130; void close() }
  function close() {
    if (closing) return closing
    if (!signal.aborted) abort.abort(Error('Reader closed'))
    return closing = (async () => {
      await Promise.allSettled([...owned].map(drop))
      if (browser) await browser.close()
      else conn?.dispose()
      secrets.clear()
      await writes
    })().finally(() => process.off('SIGINT', interrupt))
  }
  let interrupted = false
  const starting = () => { interrupted = true; process.exitCode = 130 }
  process.on('SIGINT', starting)
  try {
    conn = await connect(port)
    tab = await create()
    if (!windowed) {
      const { cookies } = await tab.session.send('Network.getCookies', { urls:hosts.flatMap(h => ['https://' + h + '/', 'https://www.' + h + '/']) })
      await drop(tab.targetId)
      conn.dispose()
      browser = await launch()
      conn = browser.conn
      ;({ browserContextId } = await conn.send('Target.createBrowserContext', { disposeOnDetach:true }))
      const selected = cookies.filter(c => site(c.domain.replace(/^\./,'')))
      for (const c of selected) if (c.value.length >= 16) secrets.add(c.value)
      await conn.send('Storage.setCookies', { browserContextId, cookies:selected.map(c => ({
        name:c.name, value:c.value, path:c.path, secure:c.secure, httpOnly:c.httpOnly,
        sameSite:c.sameSite, expires:c.session ? undefined : c.expires,
        ...(c.domain.startsWith('.') ? { domain:c.domain } : { url:'https://' + c.domain + c.path })
      })) })
    }
    if (interrupted) throw Error()
    process.on('SIGINT', interrupt)
  } catch {
    await close()
    throw Error('Cannot initialize CentBrowser reader')
  } finally { process.off('SIGINT', starting) }

  async function attempt(url, recipe) {
    signal.throwIfAborted()
    const { session:s, targetId } = windowed ? tab : await create()
    let timer, status, refused = false, done = false
    const block = code => abort.abort(new BlockedError(url, code))
    // 页面本身被拒才算封锁；小接口返回 401/403 很常见。429 限流则一律停
    const response = e => { if ((e.type === 'Document' ? [401,403,429] : [429]).includes(e.response.status) && site(new URL(e.response.url).hostname)) block(e.response.status) }
    const request = async e => {
      const doc = e.resourceType === 'Document'
      if (doc && !allowed(e.request.url)) refused = true
      if (doc && !refused) {
        const key = allowed(e.request.url)
        while (!done && next.get(key) > Date.now()) {
          await wait(next.get(key)-Date.now(), null, { signal }).catch(() => {})
          if (signal.aborted) return
        }
        if (done) return
        next.set(key, Date.now()+gapMs[0]+Math.random()*(gapMs[1]-gapMs[0]))
      }
      // 页面自己的脚本常在外域 CDN，数据接口常用 POST：放行。跳转只允许目标网站的 GET
      const deny = signal.aborted || refused || (doc && e.request.method !== 'GET') || ['Image','Media','Font'].includes(e.resourceType)
      s.send(deny ? 'Fetch.failRequest' : 'Fetch.continueRequest', {
        requestId:e.requestId, ...(deny && { errorReason:'BlockedByClient' })
      }).catch(() => {})
    }
    async function evaluate(expression) {
      const { result, exceptionDetails } = await s.send('Runtime.evaluate', { expression, awaitPromise:true, returnByValue:true })
      if (exceptionDetails) throw Error('Recipe failed')
      return result.value
    }
    async function run() {
      await s.send('Network.enable')
      await s.send('Network.setBypassServiceWorker', { bypass:true })
      await s.send('Network.setCacheDisabled', { cacheDisabled:true })
      await s.send('Fetch.enable')
      const nav = await s.send('Page.navigate', { url })
      if (refused) throw Error('Domain refused')
      if (nav.errorText) throw Error('Network')
      const call = fn => '(' + fn.toString().replace(/^(async\s+)?(ready|extract)\s*\(/, '$1function $2(') + ')()'
      let count = -1, scroll = recipe.scroll || 0, stable = 0
      while (!done) {
        signal.throwIfAborted()
        if (refused) throw Error('Domain refused')
        const state = await evaluate(`(() => {
          if (location.href === 'about:blank' || document.readyState === 'loading') return 'wait'
          const seen = q => [...document.querySelectorAll(q)].some(e => e.checkVisibility())
          const head = (document.body?.innerText ?? '').trim().slice(0, 600)
          if (seen('input[type=password],#challenge-form,#captcha') ||
            /^(please )?(log ?in|sign ?in|请?登录)\\b/i.test(document.title.trim()) ||
            /captcha|verification required|just a moment|access denied|verify (that )?you are human|prove your humanity|blocked by network|too many requests|安全验证|人机验证|访问频繁|操作频繁/i.test(document.title + ' ' + (head.length < 600 ? head : ''))) return 'blocked'
          return 'ok'
        })()`)
        if (state === 'blocked') { block(status); signal.throwIfAborted() }
        if (state === 'ok' && await evaluate(call(recipe.ready))) {
          const value = await evaluate(call(recipe.extract))
          if (!value || typeof value !== 'object') throw Error()
          if (!recipe.scroll) return value
          const size = (value.items ?? value.links ?? value.text ?? value).length
          if (!Number.isFinite(size)) throw Error()
          if (size > count) {
            if (!scroll) return value
            count = size; stable = 0; scroll--
            await evaluate('window.scrollTo(0,document.documentElement.scrollHeight)')
          } else if (++stable >= 5) return value
        }
        await wait(100, null, { signal })
      }
    }
    const stop = () => rejectStop(signal.reason)
    let rejectStop
    const stopped = new Promise((_,reject) => {
      rejectStop = reject
      timer = setTimeout(() => reject(Error('Timeout')), 30000)
    })
    const failed = e => {
      if (e.type === 'Document' && !refused && !e.canceled) rejectStop(Error('Network'))
    }
    const observe = e => { if (e.type === 'Document') status = e.response.status; response(e) }
    s.on('Network.loadingFailed', failed)
    s.on('Network.responseReceived', observe)
    s.on('Fetch.requestPaused', request)
    signal.addEventListener('abort', stop)
    try {
      signal.throwIfAborted()
      return await Promise.race([run(), stopped])
    } finally {
      done = true
      clearTimeout(timer)
      signal.removeEventListener('abort', stop)
      s.off('Network.loadingFailed', failed)
      s.off('Network.responseReceived', observe)
      s.off('Fetch.requestPaused', request)
      if (!windowed) await drop(targetId).catch(() => {})
      else {
        await s.send('Page.navigate', {url:'about:blank'}).catch(() => {})
        await s.send('Fetch.disable').catch(() => {})
      }
    }
  }
  const queue = []
  let slots = windowed ? 1 : concurrency
  /** Recipe callbacks in the page must be self-contained. */
  async function read(url, recipe) {
    if (slots) slots--
    else await new Promise(resolve => queue.push(resolve))
    try {
      if (!allowed(url)) throw Error()
      if (typeof recipe?.ready !== 'function' || typeof recipe.extract !== 'function') throw Error()
      let network = false, quality = false
      while (true) {
        signal.throwIfAborted()
        if (windowed) {
          const { cookies } = await tab.session.send('Network.getCookies', { urls:[url] })
          for (const c of cookies) if (c.value.length >= 16 && site(c.domain.replace(/^\./,''))) secrets.add(c.value)
        }
        let value
        try { value = await attempt(url, recipe) }
        catch (err) {
          if (network || err.message !== 'Network' || signal.aborted) throw err
          network = true; counts.retries++
          await wait(1000, null, { signal })
          continue
        }
        signal.throwIfAborted()
        const json = JSON.stringify(value)
        for (const secret of secrets) if (json.includes(JSON.stringify(secret).slice(1,-1))) throw Error()
        if (recipe.complete && !await recipe.complete(value)) {
          if (!quality) { quality = true; counts.retries++; continue }
          counts.incomplete++
          value = { ...value, incomplete:true }
        }
        counts.pages++
        return value
      }
    } catch (err) {
      if (signal.aborted) { await close(); throw signal.reason }
      counts.failures++
      const why = ['Timeout','Network','Recipe failed'].includes(err?.message) ? ': ' + err.message : ''
      throw Error(allowed(url) ? 'Page read failed' + why : 'Domain refused')
    } finally {
      if (queue.length) queue.shift()()
      else slots++
    }
  }
  /** @param {string[]} items */
  async function readMany(items, recipe, { file, onProgress } = {}) {
    const results = Object.create(null)
    if (file) {
      try { Object.assign(results, JSON.parse(await readFile(file,'utf8'))) }
      catch (e) { if (e.code !== 'ENOENT') throw e }
    }
    // 带用户名密码的网址直接拒绝，免得写进结果文件
    if (items.some(u => { try { const x = new URL(u); return x.username || x.password } catch { return false } })) throw Error('URL contains credentials')
    const urls = [...new Set(items)].filter(url => !allowed(url) || !results[url] || results[url].error || results[url].incomplete)
    let failure
    async function worker() {
      while (urls.length && !failure && !signal.aborted) {
        const url = urls.shift()
        let value
        try { value = await read(url, recipe) }
        catch (e) {
          if (signal.aborted) return
          value = { error:e.message }
        }
        results[url] = value
        try {
          if (file) await (writes = writes.then(() => save(file, results)))
          await onProgress?.(url, value)
        } catch (e) { failure = e }
      }
    }
    await Promise.all(Array.from({length:Math.min(slots || 1, urls.length)}, worker))
    signal.throwIfAborted()
    if (failure) throw failure
    return results
  }
  return { read, readMany, stats, close }
}
