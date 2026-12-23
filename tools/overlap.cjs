// Score the catalogue by shared windows, and score candidates for joining it.
//
//   node tools/overlap.cjs            the current catalogue
//   node tools/overlap.cjs --pairs    which sequences share the most windows
//
// ── WHY THIS EXISTS ───────────────────────────────────────────────────────
//
// 4.1% of the matcher's keys hit two or more sequences at once, and those keys
// are the only places a single cast can do it. They are the raw material for the
// "Two spells" goal and most of the Atlas, which makes that figure the ceiling on
// the game's most distinctive moment — and it is a consequence of which sequences
// were chosen, not of the mechanics.
//
// The sequences were chosen for recognisability, which is the right first filter
// and a poor only one. This prints the statistic a second pass needs: for each
// sequence, how much of its overlap is load-bearing, and for each pair, how many
// windows they genuinely share. A candidate scoring zero against the whole
// catalogue adds a sequence; one scoring well adds a sequence AND the plays that
// reach it.
//
// The matcher already computes all of this as a side effect of being a matcher.
// Nothing here re-derives anything; it reads `windows` and counts.
const fs = require('node:fs')
eval(fs.readFileSync('game/engine.js', 'utf8') + '\nglobalThis.__eng={seqs,windows,signature}')
const { seqs, windows, signature } = globalThis.__eng

const pairs = new Map()           // 'i,j' → shared window count
const shareCount = seqs.map(() => 0)
let multi = 0

// `windows` maps a multiset key to a Map of sequence index → first position, so
// the key's sequence set is simply its keys.
for (const [, hits] of windows) {
  const ids = [...hits.keys()].sort((a, b) => a - b)
  if (ids.length < 2) continue
  multi++
  for (const i of ids) shareCount[i]++
  for (let a = 0; a < ids.length; a++) {
    for (let b = a + 1; b < ids.length; b++) {
      const k = ids[a] + ',' + ids[b]
      pairs.set(k, (pairs.get(k) || 0) + 1)
    }
  }
}

const pct = n => (100 * n / windows.size).toFixed(1) + '%'
console.log(`keys ${windows.size} · multi-sequence ${multi} · ${pct(multi)}`)

if (process.argv.includes('--pairs')) {
  console.log('\nsequences sharing the most windows')
  for (const [k, n] of [...pairs].sort((x, y) => y[1] - x[1]).slice(0, 20)) {
    const [i, j] = k.split(',').map(Number)
    console.log(`  ${String(n).padStart(3)}  ${seqs[i][0]} × ${seqs[j][0]}`)
  }
  // The ones carrying none of it. These are the entries a player can never cast
  // alongside anything else, which is exactly the shape the catalogue has too
  // much of.
  const isolated = seqs.map((s, i) => [s[0], shareCount[i]]).filter(([, n]) => !n)
  console.log(`\nsharing nothing with any other sequence · ${isolated.length} of ${seqs.length}`)
  for (const [name] of isolated) console.log('  ' + name)
} else {
  console.log('\nper sequence · windows that also hit something else')
  const rows = seqs.map((s, i) => [s[0], shareCount[i]]).sort((a, b) => b[1] - a[1])
  for (const [name, n] of rows) console.log(`  ${String(n).padStart(3)}  ${name}`)
  console.log('\nRun with --pairs for which sequences share them, and which share nothing.')
}

// ── Scoring a candidate ───────────────────────────────────────────────────
//
// Exported rather than run, because choosing sequences is a design decision and
// this is the number that should inform it, not make it.
//
// RUN IT AGAINST A CATALOGUE THAT DOES NOT CONTAIN THE CANDIDATE. Scoring a
// sequence already in `seqs` counts every one of its own windows as shared with
// itself: Tetranacci scored 54 pairs before it was added and 96 after, and the
// second number says nothing about anything.
//
// ── Reading the numbers, which takes four of them ─────────────────────────
//
// `shared` alone is misleading and the first run of this proved it: Deficient
// numbers scored highest of twelve candidates purely because most integers are
// deficient, so its windows collide with Counting by density rather than by
// structure. A sequence that matches almost any hand is the opposite of an
// interesting one.
//
// So three figures, and all three matter:
//
//   shared   (window, partner) PAIRS it shares — a window meeting three sequences
//            counts three, so this is not comparable to the per-sequence column
//   keys     distinct windows it shares, which IS comparable to that column
//   own      windows it contributes at all — `shared/own` is the honest rate,
//            and a dense set has a large `own` that drags the rate down
//   spread   how many distinct sequences it meets — 42 shared windows all with
//            Tetrahedral is a near-duplicate, not an overlap, and only `spread`
//            tells those apart
//
// None of this picks a sequence. It says which candidates are worth a human
// looking at, which is what the design analysis asked the matcher for.
function scoreCandidate(terms, lengths = [2, 3, 4, 5, 6, 7, 8]) {
  const hitsBy = new Map()
  const sharedKeys = new Set()
  let own = 0
  for (const n of lengths) {
    for (let j = 0; j + n <= terms.length; j++) {
      own++
      const key = signature(terms.slice(j, j + n))
      const existing = windows.get(key)
      if (!existing) continue
      sharedKeys.add(key)
      for (const h of existing.keys()) hitsBy.set(h, (hitsBy.get(h) || 0) + 1)
    }
  }
  const total = [...hitsBy.values()].reduce((a, b) => a + b, 0)
  const partners = [...hitsBy].sort((a, b) => b[1] - a[1]).map(([i, n]) => ({ sequence: seqs[i][0], windows: n }))
  return {
    // Pairs, not keys: a window shared with three sequences counts three. This is
    // NOT on the same scale as the per-sequence column printed above, which counts
    // distinct keys — reporting the two as if they were comparable overstated a
    // candidate by roughly its partner count, so both are returned now.
    shared: total,
    keys: sharedKeys.size,
    own,
    spread: partners.length,
    // What fraction of the overlap is with its single biggest partner. Near 1
    // means the candidate is a restatement of that one sequence.
    concentration: total ? partners[0].windows / total : 0,
    partners,
  }
}
module.exports = { scoreCandidate }
