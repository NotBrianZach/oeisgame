# Candidate sequences, scored by shared windows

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

## What this does not decide

Shared windows are one axis. Recognisability, the worked example a sequence can
carry, and whether its rule reads in one line are the others, and nothing here
measures them — `scoreCandidate` says which candidates are worth a human looking
at, not which to take. Adding any of these also needs a `seqGrade` rating, an
`abilities` entry and a `lessons` row, all aligned by index; `tier-test` asserts
that alignment and will say so.
