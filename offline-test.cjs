// The offline install.
//
// One property matters and it is the one that rots: the service worker's precache
// list has to name every file the game loads. Nothing enforces that at runtime —
// a missing entry only shows up as a blank screen for an installed player with no
// network, which is the hardest case to notice and the worst one to ship. So the
// list is checked against index.html rather than maintained by hand and hoped
// over.
const fs = require('node:fs'), assert = require('node:assert')

const html = fs.readFileSync('game/index.html', 'utf8')
const sw = fs.readFileSync('game/sw.js', 'utf8')
const manifest = JSON.parse(fs.readFileSync('game/manifest.webmanifest', 'utf8'))
const VERSION_NAME = /VERSION = '([^']+)'/.exec(sw)[1]

const T = (name, fn) => {
  try { fn(); console.log('  ok  ' + name) }
  catch (e) { console.error('  FAIL ' + name + '\n       ' + e.message); process.exitCode = 1 }
}

console.log('offline install')

T('every script and stylesheet index.html loads is precached', () => {
  const refs = [
    ...[...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]),
    ...[...html.matchAll(/<link[^>]+href="([^"]+\.(?:css|webmanifest))"/g)].map(m => m[1]),
  ]
  assert(refs.length >= 13, 'expected the full script list, found ' + refs.length)
  const missing = refs.filter(r => !sw.includes(`'./${r}'`))
  assert.deepEqual(missing, [], 'not in the service worker shell: ' + missing.join(', '))
})

T('every preloaded image is precached', () => {
  const imgs = [...html.matchAll(/<link rel="preload" href="([^"]+)"/g)].map(m => m[1])
  const missing = imgs.filter(i => !sw.includes(`'./${i}'`))
  assert.deepEqual(missing, [], 'preloaded but not cached: ' + missing.join(', '))
})

T('the shell names nothing that does not exist', () => {
  // The other direction, and the one that breaks installation outright: addAll
  // rejects the whole install if a single entry 404s, so a stale path here means
  // no offline support at all rather than a partial cache.
  const listed = [...sw.matchAll(/'\.\/([^']*)'/g)].map(m => m[1]).filter(Boolean)
  const absent = listed.filter(f => !fs.existsSync('game/' + f))
  assert.deepEqual(absent, [], 'listed but missing from game/: ' + absent.join(', '))
})

// Runs the real worker against a host that redirects index.html to its directory,
// as aireadalong.com does. A browser refuses to open a page from a redirected
// response, so a cached one turns every visit after the first into ERR_FAILED.
const browse = async source => {
  const base = 'https://host.test/games/play/', on = {}, store = new Map()
  const get = url => url === base + 'index.html' ? { url: base, redirected: true, ok: true } : { url, redirected: false, ok: true }
  const cache = {
    addAll: async list => { for (const u of list) store.set(new URL(u, base).href, get(new URL(u, base).href)) },
    put: async () => {},
  }
  require('node:vm').runInNewContext(source, {
    URL, Promise,
    self: { location: new URL(base + 'sw.js'), addEventListener: (k, f) => { on[k] = f }, skipWaiting() {}, clients: { claim() {} } },
    caches: { open: async () => cache, keys: async () => [], match: async r => store.get(typeof r === 'string' ? r : r.url) },
    fetch: async r => ({ ...get(r.url), live: true }),
  })
  let ready; on.install({ waitUntil: p => { ready = p } }); await ready
  return async (url, mode) => {
    let out
    on.fetch({ request: { url: new URL(url, base).href, mode, method: 'GET' }, respondWith: p => { out = p } })
    return out
  }
}
;(async () => {
  try {
    const open = await browse(sw)
    for (const name of ['./', './index.html', './index.html?x=1']) {
      const res = await open(name, 'navigate')
      assert(!res.redirected, name + ' is answered with a redirected response')
      assert(!res.live, name + ' needs the network, so the game would not open offline')
    }
    assert((await open('./other.html', 'navigate')).live, 'another page was answered with the game')
    assert((await open('./engine.js', 'no-cors')).url.endsWith('engine.js'), 'a script was answered with the page')
    console.log('  ok  every visit opens the game on a host that redirects index.html')
  } catch (e) { console.error('  FAIL opening the page: ' + e.message); process.exitCode = 1 }
})()

T('the music is deliberately not precached', () => {
  // 5.2 MB of the 7.8 MB bundle. Precaching it would triple the install cost to
  // make the soundtrack work on a plane. If someone adds it to SHELL, this should
  // be a conscious reversal rather than a silent one.
  assert(!/'\.\/music\//.test(sw), 'an MP3 is in the precache list')
  assert(/\\.mp3\$/.test(sw) || sw.includes('.mp3'), 'the runtime mp3 caching branch is gone')
})

T('activate deletes only this bundle’s own caches', () => {
  // `caches` is origin-wide, not scope-wide. The bundle is mounted inside
  // aireadalong.com, which runs its own service worker over `bza-books-v1`, so an
  // unfiltered `caches.keys()` sweep would delete the host application's offline
  // library from inside a game. Caught before the first deploy of this file;
  // asserted here because nothing in either codebase links the two.
  assert(/OWNED\s*=\s*\/\^sequencebreaker-\//.test(sw), 'the ownership prefix is gone')
  const activate = sw.slice(sw.indexOf("addEventListener('activate'"))
  assert(/OWNED\.test\(k\)/.test(activate.slice(0, 400)), 'activate deletes keys it does not own')
  assert(VERSION_NAME.startsWith('sequencebreaker-'), 'VERSION falls outside the owned prefix')
})

T('registration cannot break a game that works without it', () => {
  assert(html.includes("'serviceWorker'in navigator"), 'the feature check is gone')
  assert(html.includes("location.protocol!=='file:'"), 'the file: guard is gone')
  assert(/register\('sw\.js'\)\.catch\(/.test(html), 'registration is not catching its own failure')
})

T('the manifest points at files that exist and matches the theme', () => {
  assert.equal(manifest.start_url, './index.html')
  assert.equal(manifest.scope, './')
  for (const icon of manifest.icons) {
    assert(fs.existsSync('game/' + icon.src), 'icon missing: ' + icon.src)
  }
  const theme = /<meta name="theme-color" content="([^"]+)"/.exec(html)[1]
  assert.equal(manifest.theme_color, theme, 'manifest and meta disagree on the theme colour')
})

console.log('Offline install verified · shell matches the page, nothing stale, music left out on purpose')
