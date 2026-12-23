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
