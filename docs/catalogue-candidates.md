# Candidate sequences, scored by shared windows

> **Later addition: seven sequences at indices 63–69**, brought over from the build
> that was live before. The catalogue is 70 sequences over 87 Atlas links, and 736
> of 10,250 window keys (7.2%) reach two or more sequences.

> **Later addition: twenty sequences at indices 43–62.** These were chosen to
> give each scholar enough to draft, not by overlap score. Twelve are Elementary
> and eight are High school. The catalogue was then 63 sequences over 79 Atlas
> links, and 706 of 9,479 window keys (7.4%) reach two or more sequences. Everything
> below describes the earlier 40- and 43-sequence catalogues.

> **Taken: Tetranacci A000078 (index 40), Fibonacci cubed A056570 (41) and
> Fibonacci squared A007598 (42).** The catalogue is 43 sequences over 51 Atlas
> links, and **no sequence is window-isolated any more** — Fibonacci cubed closed
> the Cubes gap exactly as predicted, via {1,8}, {8,27} and {1,8,27}. The
> multi-sequence key count went 237 → 240 → 244.
>
> Tetranacci also gained two authored Atlas links on measured witnesses: Powers of
> 2 on {1,2,4,8} (a term sums the four before it, so while fewer than four exist it
> doubles) and Tribonacci on {1,1,2,4}.
>
> **Tetranacci A000078 was taken** and is index 40 in the catalogue. Its realised
> contribution: 9 shared window keys across 19 partners, and it raised the
> multi-sequence key count from 237 to 240 — so it added three keys that did not
> exist before and joined six that did. The catalogue is 41 sequences; Doctorate
> reaches all of them.
>
> **A correction to the figures below.** `scoreCandidate.shared` counts
> (window, partner) PAIRS, while the per-sequence column in `npm run overlap`
> counts distinct keys. The table's 54 for Tetranacci and the catalogue report's 9
> are the same overlap measured two ways, and presenting them side by side
> overstated the candidate by roughly its partner count. The scorer now returns
> `keys` as well, and that is the figure comparable to the report. Also: score a
> candidate against a catalogue that does NOT contain it — Tetranacci scores 96
> pairs now that it matches itself, which means nothing.

Twelve candidates run through `scoreCandidate` in `tools/overlap.cjs` against the
40-sequence catalogue. Reproduce with that function; the terms used are in the
table's A-numbers.

The design analysis put the case for this pass: 4.1% of the matcher's keys hit
two or more sequences, those keys are the only place a single cast can do it, and
that figure is a consequence of which sequences were chosen rather than of the
mechanics. Sequences were picked for recognisability, which is the right first
filter and a poor only one.

## Why one number was not enough

The first run ranked by `shared` alone and put **Deficient numbers** top. That is
an artefact: most integers are deficient, so its windows collide with Counting by
density, not by structure, and a sequence matching almost any hand is the
opposite of an interesting one. Two more figures fix it:

- `own` — windows the candidate contributes at all. A dense set has a large
  `own`, which is what exposes a high `shared` as cheap.
- `spread` — how many distinct sequences it meets.
- `concentration` — the share of its overlap sitting with its single biggest
  partner. Near 1 means the candidate restates that sequence.

| Candidate | shared | own | spread | conc | Top partners |
| --- | ---: | ---: | ---: | ---: | --- |
| Deficient A005100 | 116 | 84 | 23 | 0.26 | Counting 30 · 5-smooth 14 · Padovan 11 |
| Sum of two squares A001481 | 66 | 70 | 23 | 0.14 | Counting 9 · 5-smooth 6 · Binary weight 6 |
| **Tetranacci A000078** | **54** | **42** | **19** | **0.11** | Tribonacci 6 · Motzkin 6 · Powers of 2 6 |
| Tetrahedral-shift A005564 | 44 | 42 | 3 | 0.95 | Tetrahedral 42 |
| **Fibonacci squared A007598** | **16** | **42** | **12** | **0.19** | Squares 3 · Binary weight 2 · Motzkin 2 |
| Centered triangular A005448 | 5 | 49 | 3 | 0.60 | Tetrahedral 3 |
| Pronic-adjacent A000096 | 4 | 56 | 4 | 0.25 | Pell 1 · Catalan 1 · Bell 1 |
| Centered square A001844 | 3 | 49 | 3 | 0.33 | Pentagonal 1 |
| Heptagonal A000566 | 3 | 42 | 3 | 0.33 | Hex rings 1 |
| Powers of 4 A000302 | 3 | 28 | 3 | 0.33 | Squares 1 |
| Octagonal A000567 | 1 | 42 | 1 | 1.00 | Cubes 1 |
| Perfect A000396 | 0 | 6 | 0 | — | none |

## Recommendations

**Take Tetranacci (A000078).** It is the only candidate that is both well
connected and connected to the right things: 19 distinct partners at a
concentration of 0.11, and its three biggest are Tribonacci, Motzkin and Powers
of 2 — sparse, structured sequences rather than Counting. It is also the natural
next entry in a family the catalogue already teaches, since Fibonacci,
Tribonacci, Pell, Jacobsthal and Padovan are all there and the lesson text for
Tribonacci already contrasts stride counts.

**Then Fibonacci squared (A007598).** A more modest 16 shared windows, but spread
across 12 partners at 0.19, and it earns its place for a second reason: it is the
first entry that would connect the squares to the recurrences, which are
currently two separate neighbourhoods of the Atlas.

**Octagonal (A000567) is a special case worth noting rather than taking.** One
shared window, with Cubes — which is the single sequence in the whole catalogue
that shares nothing with anything (`npm run overlap -- --pairs`). Octagonal is a
poor entry on its own merits and the only candidate here that would de-isolate
Cubes, so the better move is to look for something that connects Cubes properly.

## Rejected, with the reason

- **Deficient A005100** and **Sum of two squares A001481** — dense. High `shared`
  bought with a high `own`, and their top partner is Counting. They would make
  more hands match without making any of them more interesting.
- **Tetrahedral-shift A005564** — concentration 0.95. Forty-two of its
  forty-four shared windows are with Tetrahedral alone; it is that sequence
  restated, and adding it would inflate the 4.1% while teaching nothing. This is
  the case `concentration` was added to catch.
- **Centered triangular A005448**, **Centered square A001844**, **Heptagonal
  A000566**, **Powers of 4 A000302**, **Pronic-adjacent A000096** — spread 3 or
  4. Not harmful, not worth a slot.
- **Perfect A000396** — four terms inside the playable range, zero shared
  windows. It would join Cubes as an entry that can never be cast alongside
  anything.

## Connecting Cubes

Cubes shares no multiset window with any sequence, before or after Tetranacci.
**It is not isolated in the game, though** — it carries two Atlas links: Counting
via the Cubes transform, and Hex rings via Differences ("the difference between
consecutive cubes is a centered hexagonal number"). The gap is specifically in the
window index, which is what a single cast reads.

A connector therefore has to contain two *adjacent* cubes consecutively — one of
{1,8}, {8,27}, {27,64}, {64,125} and so on. That rules out every "contains the
cubes among other things" sequence: perfect powers run 8, 9 and powerful numbers
run 8, 9 as well, so nothing sits between the cubes to be skipped.

| Candidate | keys with Cubes | total keys | spread | conc |
| --- | ---: | ---: | ---: | ---: |
| **Fibonacci cubed A056570** | **3** | **4** | **12** | **0.21** |
| Cubes of Lucas | 4 | 4 | 1 | 1.00 |
| Cubes of primes A030078 | 1 | 1 | 1 | 1.00 |
| Perfect powers A001597 | 0 | — | — | — |
| Powerful numbers A001694 | 0 | — | — | — |
| Cubes of odds A016755 | 0 | — | — | — |
| Cubes of evens A016743 | 0 | — | — | — |
| Cubes of Catalan | 1 | 1 | 1 | 1.00 |
| Cubes of Pell | 1 | 1 | 1 | 1.00 |

**Take Fibonacci cubed (A056570): 1, 1, 8, 27, 125, 512, 2197, …** It shares
{1,8}, {8,27} and the length-3 window {1,8,27} with Cubes, which is where the
spell tiers start to matter, and unlike every other connector it does not stop
there — 12 partners at 0.21 concentration, reaching Fibonacci, Tribonacci,
Jacobsthal and Catalan. Cubing the catalogue's anchor recurrence lands on the
catalogue's one window-isolated sequence, which is a connection worth a lesson
rather than a coincidence worth a row.

**Cubes of Lucas is the trap.** Four shared keys, more than Fibonacci cubed — and
a concentration of 1.00, so all four are with Cubes and it would connect nothing
else. It is also non-monotonic (L(0)=2, L(1)=1 gives 8, 1, 27) with no clean
A-number in that form. Recamán is already non-monotonic so that alone would not
disqualify it, but a sequence whose entire purpose is one other sequence is a
patch, not an entry.

Not added here: finding it was the task, and adding it needs the same four aligned
rows Tetranacci needed plus a `reason` case, which is a separate decision about
whether the catalogue wants a second cubes-adjacent entry at all.

## What this does not decide

Shared windows are one axis. Recognisability, the worked example a sequence can
carry, and whether its rule reads in one line are the others, and nothing here
measures them — `scoreCandidate` says which candidates are worth a human looking
at, not which to take. Adding any of these also needs a `seqGrade` rating, an
`abilities` entry and a `lessons` row, all aligned by index; `tier-test` asserts
that alignment and will say so.

## Rebalance after the catalogue grew: not needed

Measured with `TALENTS=1 TIER=0..3 node balance.cjs 60 study normal hard master`,
adapt policy, wins out of 60. The baseline is the engine at 9a255ac — 40
sequences, 45 links, **and the route map already in place**, so the catalogue is
the only difference. The design analysis's own "after" table is NOT a valid
baseline for this: it predates the route map, which changed how a policy meets
elites.

| Tier | Study | Expedition | Expert | Master |
| --- | ---: | ---: | ---: | ---: |
| Elementary | 60→60 | 60→60 | 46→46 | 17→17 |
| High school | 60→60 | 60→60 | 55→53 | 26→29 |
| College | 60→60 | 60→60 | 52→55 | 33→32 |
| Doctorate | 60→60 | 60→60 | 50→50 | 28→34 |

**Elementary is byte-identical**, which is the sanity check that matters: the
three new sequences are graded 3, 3 and 2, so Elementary's pool is unchanged and
a deterministic harness should return exactly the same runs. It does.

Everything else moves by at most ±6 of 60 with no trend, and the property the
tier coefficients exist to protect — flat down each column, with Elementary on
Master as the documented exception — still holds. **No coefficient change is
warranted.** Links per run rose slightly everywhere (College Expert 9.4 → 10),
which is the six new Atlas links doing what they were added for.

### A gate that the catalogue growth exposed rather than caused

> **Since closed.** `castPreview` now refuses a target outside `inPool`, so a
> transform stays inside the complexity and the lesson. Over 40 paired seeds per
> cell the best policy went from 23 to 28 wins on Master at High school and from
> 31 to 30 at College, so no coefficient changed. The original finding follows.

High school's pool is also unchanged, yet High school moved and Elementary did
not. The difference is Transform, which Elementary does not have:
`transformChoices` takes its target from `matches(out).keys()` — **the whole
window index, with no pool filter**. So a transform can land on a sequence above
the player's tier.

Measured over 200 seeds per tier: tier 1 reaches **18** out-of-tier targets
(Padovan at grade 3 among them), tier 2 reaches **6** (now including Tetranacci),
tier 3 reaches none by definition. This is pre-existing — it is in the shipped
game and predates every change in this document — and the growth merely added
entries to the list.

`tier-test` does assert "out-of-tier transform must not preview", but that check
is on the OPERATION (`op:4`, the gated Cubes recipe), not on the target sequence,
and "no out-of-tier content reaches the player" checks patterns, lens, boss,
scholar and goals. Nothing checks targets.

Whether to close it is a design decision, not a bug fix. The Codex already says
"the result casts one sequence, even if it is unequipped", which sanctions
reaching past the equipped eight; it says nothing about reaching past the tier.
The inconsistency worth weighing is that at High school, Padovan is hidden from
the Codex and the Atlas and yet castable. Filtering targets by `inPool` would
close it in one line and would change balance at every tier below Doctorate,
which is why it is not done here.

## Rating the three additions

Combat output from `payoff`, damage plus block, against the whole catalogue.

| Sequence | grade | 3-card | 5-card | percentile |
| --- | ---: | ---: | ---: | ---: |
| Tetranacci | 3 | 11 | 33 | 35% |
| Fibonacci cubed | 3 | 13 | 38 | 58% |
| Fibonacci squared | 2 | 13 | 39 | 67% |

Catalogue median at five cards is 33. **Tetranacci is exactly its peer group** —
33, identical to Bell, Recamán, Lucky numbers, Golomb and Motzkin, every other
grade-3 recurrence. Fibonacci squared matches Squares precisely (3/10 and 10/29),
which is the right answer for a squares-family entry. No coefficient changes.

### The abilities needed one, and it was mine

Authored as `3*n` block for Volume and `min(16, n²)` for Area, the two came out
**the strongest abilities in the game** at five cards — 16 apiece, against 10 for
Stone layers and a median of 4 across forty-one measurable abilities. Both
sequences already carry high defence coefficients (5 and 6), so an uncapped block
ability double-dips on the one thing they are already good at.

Capped to 8 and 9 respectively, both now pay 9 at five cards: below Stone layers,
just above Mirror wall, at the top of the band rather than above it. The lesson is
the one this document keeps relearning — a number chosen rather than measured is a
claim, and the harness was right there.
