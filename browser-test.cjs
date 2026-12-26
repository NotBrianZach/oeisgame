// Opens the game in a real Chrome, more than once.
//
//   node browser-test.cjs            serves game/ the way aireadalong.com does
//   node browser-test.cjs URL...     checks a deployed copy instead
//
// The first visit proves little: the service worker takes over from the second.
// A worker that cached a redirected page once left the live game opening on the
// first visit and failing on every later one, while every other test passed.
// Set CHROME to the browser's path if it is not found by name.
const { spawn, spawnSync } = require('node:child_process')
const fs = require('node:fs'), http = require('node:http'), os = require('node:os'), path = require('node:path')

const live = process.argv.slice(2)
const LIMIT = 20000
const sleep = ms => new Promise(r => setTimeout(r, ms))
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json', '.mp3': 'audio/mpeg' }

// Redirects index.html to its directory, as the live host does.
const serve = () => new Promise(done => {
  const root = path.resolve(__dirname, process.env.GAME_DIR || 'game')
  const server = http.createServer((q, r) => {
    const name = decodeURIComponent(new URL(q.url, 'http://x').pathname)
    if (name === '/play/index.html') return r.writeHead(307, { location: '/play/' }).end()
    const file = path.join(root, name === '/play/' ? 'index.html' : name.replace(/^\/play\//, ''))
    if (!name.startsWith('/play/') || !file.startsWith(root + path.sep) || !fs.existsSync(file)) return r.writeHead(404).end()
    r.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache' })
    fs.createReadStream(file).pipe(r)
  }).listen(0, '127.0.0.1', () => done(server))
})

const launch = async () => {
  const names = process.env.CHROME ? [process.env.CHROME] : ['google-chrome', 'chromium', 'chromium-browser']
  const env = { ...process.env }; delete env.LD_LIBRARY_PATH // a Nix shell's libraries stop Chrome starting
  const bin = names.find(n => spawnSync(n, ['--version'], { env }).status === 0)
  if (!bin) throw new Error('no Chrome found; set CHROME to its path')
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'breaker-'))
  const child = spawn(bin, ['--headless=new', '--no-sandbox', '--disable-gpu', '--no-first-run', '--user-data-dir=' + profile, '--remote-debugging-port=0', 'about:blank'], { env, stdio: 'ignore' })
  const close = async () => {
    const gone = new Promise(r => child.once('exit', r)); child.kill(); await Promise.race([gone, sleep(5000)])
    // Chrome's helpers can still be writing for a moment. A leftover temporary
    // folder is not a reason to fail the check.
    for (let i = 0; i < 20; i++) { try { return fs.rmSync(profile, { recursive: true, force: true }) } catch { await sleep(200) } }
  }
  try {
    let page
    for (const end = Date.now() + LIMIT; !page && Date.now() < end; await sleep(100)) {
      try {
        const port = fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]
        page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page')
      } catch {}
    }
    if (!page) throw new Error('Chrome did not start')
    const ws = new WebSocket(page.webSocketDebuggerUrl)
    await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(new Error('no connection to Chrome')) })
    const waiting = new Map(), errors = []; let id = 0
    ws.onmessage = e => {
      const m = JSON.parse(e.data)
      if (m.id) { waiting.get(m.id)(m.result || {}); waiting.delete(m.id) }
      else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text)
    }
    const send = (method, params = {}) => new Promise(r => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })) })
    await send('Page.enable'); await send('Runtime.enable')
    const ask = async expression => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.value
    return { send, ask, errors, close }
  } catch (e) { await close(); throw e }
}

const visit = async (chrome, url) => {
  chrome.errors.length = 0
  const { errorText } = await chrome.send('Page.navigate', { url })
  if (errorText) throw new Error('the browser refused to open it: ' + errorText)
  let seen = {}
  for (const end = Date.now() + LIMIT; Date.now() < end; await sleep(100)) {
    // Text inside #game is drawn by game.js, so it means the scripts ran. The
    // worker has to be in charge too, or the next visit would test nothing.
    seen = await chrome.ask(`({ drawn: (document.getElementById('game')?.innerText || '').trim().length > 0, worker: !!navigator.serviceWorker?.controller, title: document.title })`) || {}
    if (seen.drawn && seen.worker) break
  }
  if (!seen.drawn) throw new Error(`the game did not appear (page title: "${seen.title || ''}")`)
  if (!seen.worker) throw new Error('the service worker never took over')
  if (chrome.errors.length) throw new Error('script error: ' + chrome.errors[0])
}

;(async () => {
  let server, chrome
  try {
    let visits
    if (live.length) visits = [...live, ...live].map(u => [u, u])
    else {
      server = await serve()
      const at = `http://127.0.0.1:${server.address().port}/play/`
      visits = ['index.html', 'index.html', '', 'index.html?x=1'].map(n => [at + n, 'play/' + n])
    }
    chrome = await launch()
    const step = async (label, url) => {
      try { await visit(chrome, url); console.log('  ok  ' + label) }
      catch (e) { console.error('  FAIL ' + label + '\n       ' + e.message); process.exitCode = 1 }
    }
    for (const [i, [url, name]] of visits.entries()) await step(`visit ${i + 1}: ${name}`, url)
    if (server) {
      server.closeAllConnections(); await new Promise(r => server.close(r)); server = null
      await step('with the server gone: play/index.html', visits[0][0])
    }
  } catch (e) { console.error('  FAIL ' + e.message); process.exitCode = 1 }
  finally { if (chrome) await chrome.close(); if (server) server.close() }
  if (!process.exitCode) console.log('The game opens on every visit')
  process.exit()
})()
