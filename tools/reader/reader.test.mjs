import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { readFile, readdir, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { Connection } from 'puppeteer-core'
import { launch, openReader, BlockedError } from './index.mjs'

test('isolated CentBrowser', async t => {
  const secret = randomUUID(), hits = {}
  const times = []
  const server = createServer((req,res) => {
    const u = req.url
    hits[u] = (hits[u] || 0) + 1
    if (u.startsWith('/pace')) times.push(Date.now())
    if (u === '/network' && hits[u] === 1) return req.socket.end('HTTP/1.1 200 OK\r\nContent-Length: 10\r\nContent-Length: 20\r\n\r\n')
    res.setHeader('Content-Type','text/html')
    if (u === '/redirect') return res.writeHead(302,{Location:base.replace('127.0.0.1','localhost')+'/outside'}).end()
    if (u === '/block') return res.writeHead(403).end('stop')
    if (u === '/slow') return
    if (u === '/login') return res.end('<title>Sign in</title><main>wall</main>')
    if (u === '/scroll') return res.end('<main style="height:300vh">a</main><script>onscroll=()=>setTimeout(()=>document.body.append(document.createElement("main")),200)</script>')
    if (u === '/late') return res.end('<img src="/image"><script>setTimeout(()=>document.body.innerHTML="<main>late</main>",350)</script>')
    const ok = req.headers.cookie === 'auth='+secret
    res.end('<main>'+ (u === '/echo' ? req.headers.cookie : u === '/quality' ? hits[u] : ok ? 'yes':'no') +'</main>')
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>{server.close();server.closeAllConnections()})
  const base = 'http://127.0.0.1:'+server.address().port
  const root = await mkdtemp(join(tmpdir(),'reader-test-'))
  t.after(()=>rm(root,{recursive:true,force:true}))
  const file = join(root,'results.json')
  const source = await launch(true)
  t.after(()=>source.close())
  const {conn,port} = source
  assert.notEqual(port,9222)
  await conn.send('Storage.setCookies',{cookies:[
    {url:base,name:'auth',value:secret,httpOnly:true},
    {url:'http://localhost',name:'other',value:'unrelated'}
  ]})
  const opts = {port,domains:['127.0.0.1'],gapMs:[0,0],concurrency:2}
  const recipe = {ready:()=>!!document.querySelector('main'),extract:()=>({text:document.querySelector('main').textContent})}
  const dirs = async()=> (await readdir(tmpdir())).filter(x=>x.startsWith('cent-reader-'))
  const before = await dirs()
  await t.test('login, lazy content, quality and resume',async t=>{
    const send = Connection.prototype.send
    let copied
    t.mock.method(Connection.prototype,'send',function(method,...args) {
      if (method==='Storage.setCookies') copied=args[0].cookies.map(c=>c.name)
      return send.call(this,method,...args)
    })
    const reader = await openReader({...opts,concurrency:1})
    t.mock.restoreAll()
    t.after(()=>reader.close())
    assert.deepEqual(copied,['auth'])
    assert.equal((await reader.read(base+'/cookie',recipe)).text,'yes')
    assert.equal((await reader.read(base+'/late',recipe)).text,'late')
    assert.ok(!hits['/image'])
    const scrolled = await reader.read(base+'/scroll',{...recipe,scroll:1,extract:()=>({items:[...document.querySelectorAll('main')].map(m=>m.innerText)})})
    assert.equal(scrolled.items.length,2)
    assert.equal((await reader.read(base+'/quality',{...recipe,complete:r=>r.text==='2'})).text,'2')
    assert.equal(reader.stats().retries,1)
    await assert.rejects(reader.read(base+'/missing',{}))
    await assert.rejects(reader.read(base+'/redirect',recipe))
    assert.ok(!hits['/outside'])
    const items = ['/a','/b'].map(u=>base+u)
    await assert.rejects(reader.readMany(items,recipe,{file,onProgress(){throw Error('interrupt')}}))
    assert.equal(Object.keys(JSON.parse(await readFile(file))).length,1)
    const partial = await reader.readMany(items,{...recipe,complete:()=>false},{file})
    assert.equal(partial[items[1]].incomplete,true)
    const results = await reader.readMany([...items,base+'/echo'],recipe,{file})
    assert.equal(hits['/a'],1)
    assert.equal(hits['/b'],3)
    assert.ok(results[base+'/echo'].error)
    assert.ok(!JSON.stringify(results).includes(secret))
    assert.ok(!(await readFile(file,'utf8')).includes(secret))
    assert.deepEqual(await readdir(root),['results.json'])
  })
  assert.deepEqual(await dirs(),before)
  await t.test('pacing, network retry and SIGINT cleanup',async t=>{
    const reader = await openReader({...opts,gapMs:[250,250]})
    t.after(()=>reader.close())
    await reader.readMany([base+'/pace1',base+'/pace2'],recipe)
    assert.equal(times.length,2)
    assert.ok(times[1]-times[0]>=220)
    assert.equal((await reader.read(base+'/network',recipe)).text,'yes')
    assert.equal(reader.stats().retries,1)
    const code = process.exitCode
    const pending = reader.read(base+'/slow',recipe)
    await new Promise(resolve=>setTimeout(resolve,200))
    process.emit('SIGINT')
    process.exitCode = code
    await assert.rejects(pending)
    await reader.close()
    assert.deepEqual(await dirs(),before)
  })
  await t.test('blocked cancels sibling',async t=>{
    const reader = await openReader(opts)
    t.after(()=>reader.close())
    await assert.rejects(reader.readMany(['/slow','/block','/never'].map(u=>base+u),recipe,{file}),
      e=>e instanceof BlockedError && e.status===403 && e.url===base+'/block')
    assert.ok(!hits['/never'])
    assert.ok(JSON.parse(await readFile(file))[base+'/a'])
  })
  await t.test('window preserves existing tabs',async t=>{
    const tabs = async()=> (await conn.send('Target.getTargets')).targetInfos.filter(x=>x.type==='page').map(x=>[x.targetId,x.url])
    const original = await tabs()
    const reader = await openReader({...opts,mode:'window'})
    t.after(()=>reader.close())
    const added = (await tabs()).filter(([id])=>!original.some(([old])=>old===id))
    assert.equal(added.length,1)
    assert.equal((await reader.read(base+'/window',recipe)).text,'yes')
    await assert.rejects(reader.read(base+'/login',recipe),e=>e instanceof BlockedError && e.status===200)
    await reader.close()
    // CentBrowser may replace the last closed page with its own new-tab page.
    const after = await tabs()
    for (const [id,url] of original) assert.equal(new Map(after).get(id),url)
    assert.ok(!new Map(after).has(added[0][0]))
    for (const [id,url] of after) if (!new Map(original).has(id)) assert.equal(url,'chrome://newtab/')
  })
})
