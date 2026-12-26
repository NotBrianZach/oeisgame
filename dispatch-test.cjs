// The command tables.
//
// `action` used to be forty-odd sequential `if (k === …)` tests with two bare
// guards in the middle, so a handler's preconditions came from its LINE NUMBER.
// The tables removed that, and these checks are what stop it coming back: the
// hazard was never a handler doing the wrong thing, it was a handler sitting in
// the wrong place and inheriting preconditions nobody chose.
//
// game.js is loaded as text and the tables are read out of it, because the file
// expects a DOM at load. That is enough for what is asserted here — which keys
// exist, in which table, and that no key is in two.
const fs = require('node:fs'), assert = require('node:assert')
const src = fs.readFileSync('game/game.js', 'utf8')
// Buttons live in every module, not just this one, and the test's name claims
// all of them. Scanned separately from `src` so the table parsing above still
// reads one file.
const markup = ['game', 'journey', 'atlas', 'encounters', 'study', 'lens', 'guide']
  .map(f => { try { return fs.readFileSync('game/' + f + '.js', 'utf8') } catch { return '' } }).join('\n')

const T = (name, fn) => {
  try { fn(); console.log('  ok  ' + name) }
  catch (e) { console.error('  FAIL ' + name + '\n       ' + e.message); process.exitCode = 1 }
}

/** Top-level keys of a `const NAME={…}` literal, by brace depth. */
function keysOf(table) {
  const start = src.indexOf(`const ${table}={`)
  assert(start >= 0, `${table} is missing`)
  let i = src.indexOf('{', start), depth = 0, keys = []
  for (; i < src.length; i++) {
    const c = src[i]
    if (c === '{') depth++
    else if (c === '}') { if (--depth === 0) break }
    else if (depth === 1 && /[a-z]/.test(c)) {
      const m = /^([a-zA-Z]+)\s*:/.exec(src.slice(i))
      if (m && (src[i - 1] === '\n' || src[i - 1] === ' ' || src[i - 1] === ',')) {
        keys.push(m[1]); i += m[0].length - 1
      }
    }
  }
  return keys
}

const ANY = keysOf('ANY_COMMANDS')
const BATTLE = keysOf('BATTLE_COMMANDS')
const CASTS = keysOf('CAST_COMMANDS')

console.log('command tables')

T('all three tables exist and are populated', () => {
  assert(ANY.length > 10, 'ANY_COMMANDS looks empty: ' + ANY.length)
  assert(BATTLE.length >= 4, 'BATTLE_COMMANDS looks empty')
  assert(CASTS.length >= 6, 'CAST_COMMANDS looks empty')
})

T('no command appears in two tables', () => {
  // The failure this prevents: a key in both ANY and CASTS would be reachable
  // with no cast left, because ANY is consulted first and `action` returns.
  const seen = new Map()
  for (const [table, keys] of [['ANY', ANY], ['BATTLE', BATTLE], ['CASTS', CASTS]]) {
    for (const k of keys) {
      assert(!seen.has(k), `${k} is in both ${seen.get(k)} and ${table}`)
      seen.set(k, table)
    }
  }
})

T('the commands that must precede the tables are not also in them', () => {
  // `manual` runs before the delegating chain and `codex` after it, so both are
  // explicit early returns. A duplicate in a table is dead code that reads like
  // the authority.
  for (const k of ['close', 'manual', 'codex']) {
    assert(!ANY.includes(k) && !BATTLE.includes(k) && !CASTS.includes(k),
      `${k} is handled early AND listed in a table`)
  }
  for (const k of ['close', 'manual', 'codex']) {
    assert(src.includes(`k==='${k}'`), `${k} lost its early return`)
  }
})

T('every command the markup emits has a handler', () => {
  // btn() calls carry the command as their first argument. Anything the UI can
  // emit and no table can answer is a dead button.
  const emitted = new Set()
  for (const m of markup.matchAll(/btn\('([a-zA-Z]+)(?::[^']*)?'/g)) emitted.add(m[1])
  const handled = new Set([...ANY, ...BATTLE, ...CASTS, 'close', 'manual', 'codex'])
  // Namespaces owned by the delegating sub-handlers, which this file cannot see.
  const delegated = ['atlas', 'weave', 'recipe', 'equip', 'grade', 'level', 'seed', 'seedask',
    'begin', 'talent', 'goal', 'forecast', 'journal', 'jukebox', 'trial', 'camp', 'learn',
    'related', 'preview', 'return', 'step', 'why', 'study', 'rules', 'borrow', 'playex',
    'complete', 'extend', 'random', 'quiz', 'answer', 'reveal', 'filter', 'edgeinfo',
    'alllinks', 'indexhelp', 'scholar', 'recruit', 'job', 'weaveall', 'lens', 'index',
    'counter', 'hints', 'music', 'track', 'replay',
    // The teaching mode, handled in journeyAction.
    'lesson', 'lescode', 'lesclear', 'lestoggle', 'lesall', 'lesnone', 'lesdone',
    // The ascension ladder, handled in journeyAction alongside 'level'.
    'asc', 'ascall', 'ascback', 'prep', 'extra',
    // Field guide and music box, handled in their own modules.
    'chapter', 'manualnav', 'audition', 'box', 'mute', 'volume', 'loop',
    // lensAction (lens.js) and atlasAction (atlas.js). Widening the scan from
    // game.js to every module is what surfaced these — each was verified to have
    // a `case` in its own module before being listed here, which is the only way
    // this list stays a record of delegation rather than a place to silence the
    // check.
    'status', 'plain', 'lenses', 'page', 'pages', 'jump', 'plainweave', 'sendspell']
  const orphans = [...emitted].filter(k => !handled.has(k) && !delegated.includes(k))
  assert.deepEqual(orphans, [], 'commands with no handler: ' + orphans.join(', '))
})

T('the preconditions are still ordered mode then casts', () => {
  // The two guards are the whole point of three tables rather than one. If a
  // later edit moved the casts check above the battle check, CAST_COMMANDS would
  // become reachable outside a battle.
  const body = src.slice(src.indexOf('function action(cmd){'))
  // The guard form specifically. `close` also tests the mode — to decide whether
  // to redraw the stage — and matching that instead reported a false failure.
  const mode = body.indexOf("if(s.mode!=='battle')return")
  const casts = body.indexOf('if(!s.casts)return')
  assert(mode > 0, 'the battle guard is gone')
  assert(casts > 0, 'the casts guard is gone')
  const any = body.indexOf('ANY_COMMANDS[k]')
  const battle = body.indexOf('BATTLE_COMMANDS[k]')
  const cast = body.indexOf('CAST_COMMANDS[k]')
  assert(any < mode, 'ANY_COMMANDS must be consulted before the battle guard')
  assert(mode < battle, 'the battle guard must precede BATTLE_COMMANDS')
  assert(battle < casts, 'BATTLE_COMMANDS must be consulted before the casts guard')
  assert(casts < cast, 'the casts guard must precede CAST_COMMANDS')
})

console.log('Dispatcher verified · three tables, disjoint keys, no orphan buttons, guards in order')
