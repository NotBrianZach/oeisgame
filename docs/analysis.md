# Sequencebreaker · mechanics analysis and future directions

Written against the state of the tree at the `complexity-tiers` branch. Every number
here was measured with the harnesses in this repository, not estimated. The commands
that produce them are given with each table.

## 1. What the game actually asks you to do

One verb carries the whole design: **recognise a consecutive run of an integer
sequence inside an unordered hand**. Every other system is a modifier on that verb,
and they form a clean ladder of answers to the single question a player asks every
turn — *my cards don't match anything, now what?*

| Mechanic | The answer it gives | Cost |
| --- | --- | --- |
| Suits | None. A flat per-card bonus, no decision | — |
| Shift / Double | Repair one card to close a one-term gap | 1 use per turn |
| Redraw | Replace the hand and look again | 1 use per turn |
| Δ Transform | Reinterpret the *values*: differences, sums, squares | 1 cast + 1 charge |
| Index | Reinterpret the *ranks* as positions in any sequence | 1 cast, once per turn |
| Atlas links | Reward chaining two recognitions together | — (a rider) |
| Enemy counters | Impose an external target that constrains the choice | — (a constraint) |

This ladder is the game's best structural property. Each rung is a genuinely
different kind of move, not a bigger number, and they arrive in a sensible order.

**You are never stuck.** Across 2,400 sampled Numbers-mode hands, *every* hand had
at least one legal play, with a mean of roughly 16 distinct plays available. The
turn-to-turn question is never "can I do anything?" but "which of sixteen things is
best?" — which is the right question for a puzzle game and the wrong one for a game
that wants tension from scarcity. The tension comes from the enemy clock instead.

## 2. The matcher

`engine.js` precomputes every length-2..8 window of every sequence into a map keyed
by the sorted multiset, so "do these cards form a consecutive run?" is an O(1)
lookup rather than a search. The index is small and dense:

```
distinct multiset keys  5,715
total windows indexed   6,433
by length               2:1039  3:999  4:959  5:919  6:879  7:839  8:799
keys matching 2+ seqs     237  (4.1%)
```

The 4.1% is the most interesting number in the project. **Those 237 keys are where
the design lives** — they are the only place a cast can hit two sequences at once,
and they are the raw material for the "Two spells" goal and for much of the Atlas.
The overlap between sequences is the game's distinctive idea, and it currently
occupies four percent of the state space. Everything else is a single-sequence
recognition.

## 3. Complexity is not difficulty — but it was

The new complexity axis gates mechanics and interface. The original expectation was
that this would be orthogonal to difficulty. It was not, and the harness said so
immediately.

Measured *before* any compensation, `TIER=0..3 node balance.cjs 40 normal`:

| | Elementary | High school | College | Doctorate |
| --- | ---: | ---: | ---: | ---: |
| `strike` wins / 40 | **5** | 14 | 28 | 29 |
| `guard` wins / 40 | 25 | 27 | 34 | 32 |

Gating the mechanics removed most of the player's output. Elementary was by a wide
margin the *hardest* setting in the game, which is precisely backwards for the tier
aimed at an eight-year-old.

The cause is worth naming, because it is not the obvious one. The per-cast payoff
difference between Numbers and Index is small:

```
n      Numbers   Index   ratio
2            3       4    1.3x
3            8      11    1.4x
4           16      18    1.1x
6           32      32    1.0x
```

**Index is not stronger per cast; it is stronger per hand.** Its value is
optionality — it reaches all 34 sequences instead of your 8 equipped ones, it can
always be dialled to a sequence that fits, and it is the gateway to links and to
the deep-index goals. Removing it does not cut your damage by a fixed percentage,
it removes your ability to choose. The same is true of Transform.

### What was changed

Four coefficients in `engine.js`, each relieving a different pressure:

| Constant | Values | What it scales |
| --- | --- | --- |
| `gradeHP` | `.82 .92 1 1.04` | Enemy health |
| `gradeAtk` | `-3 -1 0 1` | Flat attack adjustment |
| `gradeTax` | `.25 1 1 1` | Expert/Master repeat-spell penalty |
| `gradeSurcharge` | `.6 1 1 1` | Expert/Master attack surcharge |

The last two apply to Elementary alone, for a structural reason rather than a
tuning one: **Expert and Master are defined by "don't repeat a spell" and "meet a
goal every turn".** Both assume you can rotate freely, which needs Index, a
transform, or a wide catalogue. An eleven-sequence catalogue cannot rotate, so the
penalty lands every turn no matter how well you play. No amount of enemy-health
scaling fixes that — it only makes the enemy a pushover while the goals keep
failing. Scaling the penalties themselves is the correct lever.

Measured after, `TALENTS=1 TIER=0..3 node balance.cjs 60 study normal hard master`,
`adapt` policy (the one that represents competent play):

| | Study | Expedition | Expert | Master |
| --- | ---: | ---: | ---: | ---: |
| Elementary | 60 | 60 | 51 | 27 |
| High school | 60 | 60 | 55 | 24 |
| College | 60 | 60 | 54 | 33 |
| Doctorate | 60 | 60 | 50 | 28 |

Flat within noise. Difficulty is now the only axis that moves the win rate, which
is what the start menu promises. The weaker `guard` policy still shows Elementary
as more forgiving (58/32/6 against roughly 51/16/1 elsewhere), which is appropriate
for the entry tier and was left in deliberately.

These are simulated policies with limited choices. Human rates will differ; the
value of the table is the *comparison between cells*, not the absolute numbers.

### The one combination that did not work

> **Since changed.** With scholar pools and the Coprime strike block, the best
> policy wins 104 of 180 (58%). It is still the lowest complexity on Master, and
> the start menu now says that instead. The original finding follows.

Elementary on Master clears on roughly one seed in fifteen even for the best
policy. It is the narrowest catalogue against the harshest clock. It is reachable,
not forbidden, and the start menu says so in plain words rather than hiding the
option.

## 4. Catalogue reach by tier

```
Elementary    11 sequences    258 terms    15 / 45 Atlas links reachable
High school   22 sequences    487 terms    26 / 45
College       34 sequences    836 terms    38 / 45
Doctorate     40 sequences  1,079 terms    45 / 45
```

The ratings live in `seqGrade` and friends, one array per table, aligned by index.
`tier-test.cjs` asserts that alignment, that the pools grow monotonically, that a
full seven-floor climb at each tier never surfaces an out-of-tier sequence, goal,
foe, relic or specialization, and that every tier can actually satisfy every goal
it is offered.

## 5. What is fragile

Ranked by how likely it is to bite.

**The `action()` dispatcher** (`game.js`) is roughly forty-five sequential
`if (k === …)` branches with mixed early-return and fall-through, delegating into
five sub-handlers. It works, and the delegation keeps it from being worse, but it
is the one place where adding a feature is likely to break an unrelated one. A
command table would be a mechanical and safe refactor.

**`abilities[i]` is positionally coupled to `seqs[i]`** across all forty entries,
and `resolveEffects` hardcodes `seqs[24]` for the Backtrack ability. The invariant
is asserted in tests, which is the right mitigation, but the coupling is invisible
at the call site.

**`options()` ignores remaining casts.** It happily returns plays when `state.casts`
is zero. The UI guards this separately — cards are disabled and hints are gated —
so no player can hit it, but it cost an hour of debugging in a test harness and
will cost it again. Making it honest is a two-character change with a small blast
radius worth checking.

**The save is a single unversioned slot.** `migrate()` does the work of a schema
migration using `??=` defaults, which has held up well (old saves correctly inherit
College rules), but there is no version field to branch on if a future change
cannot be expressed as a default.

## 6. Future directions

Ranked by value per unit of work.

### Near term

**Share a daily result, not just a seed.** The seeded stream and the UTC daily are
in place; what is missing is the thing that actually travels. A six-line spoiler-free
result block — floor reached, sequences cast, goals met, as glyphs — is what made
Wordle spread, and this game has richer material for it than a colour grid.

**Grow the overlap.** The 4.1% figure above is the ceiling on the game's most
distinctive moment. Sequences are chosen today for recognisability; a second
selection pass chosen for *shared windows* would deepen the design more than
another ten isolated sequences would. The matcher already computes exactly the
statistic needed to evaluate candidates.

**A teaching mode.** The complexity tiers accidentally built most of a classroom
tool. A custom catalogue — pick the twelve sequences this week's lesson covers, get
a shareable code — is a small addition on top of `seqPool()`, and it is the most
plausible route to this game being used by someone other than a hobbyist.

**Offline install.** A static, self-contained, now 7.8 MB game with no network
dependency is a service worker and a manifest away from being installable. The
art work already done brings first load under control.

### Longer term

**Live OEIS lookup.** The Codex already links out per sequence. Fetching a b-file
on demand would let Index reach beyond the bundled finite stretches, at the cost of
the game no longer working offline — these two directions are in tension and the
choice should be deliberate.

**Asynchronous duels.** Two players, one seed, compare floor and damage. The
seeding work makes this nearly free on the client; it needs only a result format
and somewhere to put it.

**Procedural sequences.** Forty hand-written entries is a small catalogue for a
roguelite. The generator functions at the top of `engine.js` suggest a path to
families rather than instances — any linear recurrence, any polygonal number — with
the ratings derived rather than assigned.

### Deliberately not recommended

Optimising `options()`. The worst realistic case — a full eight-card hand, all
forty sequences equipped, both triple-nested-loop relics active — measures 2.3 ms.
It is not a problem.

Rewriting the renderer. Full `innerHTML` replacement is unfashionable and entirely
adequate at this scale; the one real cost was focus loss, which is now fixed in
nine lines rather than by adopting a framework.

---

A designed version of this report is at `docs/analysis.html` — open it in a browser.
