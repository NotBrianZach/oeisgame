# Sequencebreaker Balance Lab

Launch from the repository root. Use [localhost:8000/lab/](http://localhost:8000/lab/) for the dashboard. This serves the repo locally so the worker can load the game engine. The game itself is under /game/.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

The Node runner uses the same model, emits JSON on stdout and has no dependencies. For example, compare a rank 1 and a rank 3 Flame on 300 paired seeds under each starting loadout.

```sh
node lab/run.cjs draft --build=starter
node lab/run.cjs draft --build=unity --cap=2
node lab/run.cjs campaign --compare=card --left=1 --right=3 --mode=master --policy=adapt --build=starter --seed=42 --runs=300
node lab/run.cjs campaign --compare=card --left=1 --right=3 --mode=master --policy=adapt --build=unity --seed=42 --runs=300
node lab/run.cjs campaign --mode=master --build=unity --cap=2 --runs=300
node lab/run.cjs overlap --tier=3
node lab/run.cjs search --mode=master --generations=12 --runs=100
node lab/test.cjs
```

## Controls

| Option | Values |
| --- | --- |
| tier | 0 Elementary, 1 High school, 2 College, 3 Doctorate |
| job | 0 Arithmetician, 1 Analyst (tier 1+), 2 Geometer |
| build | starter, unity, shapes, primes. Extras are filtered to the tier but not to the scholar, so a preset can equip sequences that scholar cannot draft in play. |
| suit | 0 Sword, 1 Shield, 2 Flame. Added cards have power 4. |
| mode | study, normal, hard, master |
| seed | First integer seed from 1 to 4294967295, wrapping to 1 |
| runs | 1–10000 seeds per arm and policy, or per held-out finalist and arm |
| policy | strike, guard, adapt, all |
| reward | 0 relic, 1 sequence, 2 card. Accept the engine fallback when a slot is exhausted. |
| compare | cap for current vs limited hits, card for two separate card grants |
| left, right | Ranks 1–13 or 16, or 0 to skip the grant |
| cap | 1–4 scoring sequences per cast |
| generations | 1–100 generations of ten new candidates each |

Both interfaces return resolved settings. CLI defaults to the starter Analyst on Doctorate at normal difficulty, seed 42, 20 seeds, all policies, relics, Flame, cap 2 and four generations. The dashboard opens with Unity for the overlap stress test and uses Master for battles.

## Interpretation

- **Draft** enumerates every six-card subset of the physical starter deck. For each additional rank, compare the best single Numbers cast, scored by damage plus block, with the best cast before adding that card. Each arm uses its own baseline. This isolates flexibility without valuing healing, timing, overkill, draw or the opportunity cost of a diluted deck. The gain can increase under a cap if the baseline falls faster. Best pick splits credit among improving tied reward ranks. The JSON gap is the mean shortfall to the best draftable card per hand. Ranks 7 and 10 are hypothetical.
- **Campaign** starts a fresh profile per seed and plays seven floors or until death. A card comparison adds one free card immediately after the first normal reward. The same seed gives the same initial random stream. Different decisions can change subsequent draws. Use the paired flips to see which seeds changed result. Wilson intervals are for individual bot win rates. Distinct winning loadouts count combinations of equipped patterns, relics and added ranks and suits.
- **Overlap** counts shared consecutive windows of two to eight positive safe integers. Order is ignored, multiplicity is retained and each sequence counts once. Degree counts distinct neighbours across all windows. Catalogue overlap alone says little about usage.
- **Search** ranks hypothetical boss builds using four shared seeds. Mutations vary up to four additional patterns that the chosen scholar could draft, two Flame ranks, a relic and a play policy. The best four candidates survive and each new generation also includes fresh random builds. The four finalists play both rule sets on disjoint validation seeds starting immediately after training. Each fight awards 100 for a win, 50 times the fraction of boss life removed, 25 times the fraction of HP left and 10 divided by turns. Build accessibility, earlier floors and shop costs are outside this test.

Strike maximizes immediate damage. Guard also values useful block. Adaptive adds effect, goal and counter heuristics, compares the default Index lens with Numbers, and samples transforms on the first three and four visible cards. All three prioritize lethal, redraw a dead hand, take the leftmost route, rest at trials, alternate skills by seed, buy healing when down 8 HP and shop if affordable. They skip manual rank edits, borrowing and lens optimization. These policies measure specific strategies and cannot predict human win rates.

The sandbox loads game/engine.js in a separate worker or Node scope and disables outbound discoveries. The cap keeps a matching Index lens first, then the highest raw damage plus block hits, preserving catalogue order for ties and the original order for resolution. Dropped hits also lose their effects. Transform sources retain their original matches. No game files or saves are modified by a run.
