# Sequencebreaker

A browser roguelite about finding patterns in integer sequences. Choose a complexity and a scholar, build a deck and climb seven floors to face one of the two bosses waiting at the top. Each enemy has a mathematical rule you can use against it.

<img src="game/scholars.webp" alt="The Arithmetician, Analyst and Geometer" width="540">

## Play locally

Open [game/index.html](game/index.html) from a local checkout in a modern browser. You can also serve the game over HTTP from the repository root.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory game
```

Visit [localhost:8000](http://localhost:8000/). The game runs entirely in the browser. Progress is saved in local storage for that browser and origin. Use the same address and port to resume your run.

The game opens on three saves, with Settings and the game guide below them. Each save has its own run, unlocks and records; sound settings are shared. Select the game's name in the header, or **Settings → Saved games**, to return there. A run from before there were three is Save 1. `game/startscreen.js` and `game/startscreen.css` are the same files in every game on aireadalong.com/games, so change them in all of them together.

## Complexity

Complexity decides which mechanics exist and how much of the interface is drawn. It is independent of difficulty: any complexity can be played on any of the four difficulty modes.

| Complexity | Sequences | Adds | Interface |
| --- | ---: | --- | --- |
| Elementary | 23 | Numbers casts, Shift and Double | Six-card hand. No transform bar, index bar or Atlas |
| **High school** (default) | 43 | Δ Transform and eight recipes | Seven-card hand. No index bar or Atlas |
| College | 59 | Index mode, the Link Atlas, the four remaining recipes | The full interface |
| Doctorate | 70 | Self-referential and sieve sequences, Tetranacci and the Fibonacci powers | The full interface, with worked goal hints withheld |

A transform can cast a sequence you have not equipped, but never one above your complexity or outside your lesson.

Enemy health and attack scale with complexity, so a narrow catalogue is a smaller game rather than a harder one. Elementary on Master is the exception: it has the lowest simulated win rate of any complexity there, and the start menu says so.

A save written before complexity existed keeps College rules, which is exactly the previous behaviour.

## The route map

The whole map is drawn before you walk it. Seven floors of fights alternate with rows of **stops**, and the roads between them never cross, so you can see where a choice leads. Every fight leads to at least two different stops. You pick one, and that stop decides who you can fight next. The floor counter in the header opens the map at any time, and it dims whatever this route has cut off.

| Stop | What it offers |
| --- | --- |
| Market | Healing, a forge, a card removal or a relic, for gold |
| Campfire | Heal 40% of max HP, or gain 8 max HP |
| Workshop | Upgrade or remove one card for free |
| Treasure | A free relic or 40 gold. There is one on each map |
| Unknown | One of eight encounters, each with two choices |

Floors 2 to 6 have three or four fights, usually split between two different foes. No route meets the same foe twice in a row. A ★ marks an **elite**, which has more health and a harder goal and pays one extra relic and 18 more gold. Every fight on floor 6 leads to at least one campfire, so everyone can rest before the boss.

Two bosses wait on floor 7, and the last roads decide which one you face. Column 0 is never an elite below the summit and always continues into column 0, so ignoring the map still gives a coherent run.

Runs saved before the stops existed keep their old map, with a market after every fight.

## Teaching with it

**Lesson** in the start menu narrows the catalogue to the sequences a particular lesson covers. Complexity still decides which mechanics exist; a lesson decides what they operate on, so it is always a subset of its tier — the picker lists nothing the run would then refuse to show, and lowering the complexity prunes picks the new tier cannot reach.

Each selection has a code — one character of complexity, then the set as a base-36 bit field — of fixed width, so a mistyped code is refused rather than decoded as a different lesson. The width tracks the catalogue (14 characters at sixty-three sequences), which means a code made against an older build is refused too: its bits meant different sequences. At least eight sequences are required: below that a floor goal stops being meetable, which would read as a permanent attack penalty rather than as a mistake.

## Sharing a result

The end-of-run summary offers **Share result** — a short block that names no sequence, no enemy and no route, because a seed replays the whole climb and a result that named them would hand the recipient the answers.

```
Sequencebreaker · Daily 2026-12-23
College · Expedition · Floor 7/7
◆★◆★★◆♛
18 sequences · 44 casts · 3 links · 9 goals
```

One glyph per floor: ◆ cleared, ★ cleared as an elite, ♛ the boss, ✗ where it ended, · never reached. Two players on the same daily walked the same map, so the row is what makes their runs comparable.

## Installing it

`game/` carries a manifest and a service worker, so served over HTTPS the game installs and runs with no network. The ten MP3s are **not** precached — they are 5.2 MB of the 7.8 MB bundle, so they are cached as you hear them and fall back to silence rather than an error. Bump `VERSION` in `game/sw.js` when shipping, or installed players keep the old bundle.

Opened as a local file, registration is skipped and nothing changes.

## Seeds and the daily challenge

A run can draw from a seeded stream instead of the system one. The seed fixes the boss, the map and every route through it, every reward, every roadside trial and every shuffle, so a six-character code replays the whole climb. **Daily** derives one seed per UTC day, so everyone gets the same climb without a server. The code appears in Settings and on the end-of-run summary.

Open **Settings → The Keeper’s Field Guide** for eleven illustrated chapters. The first entry in a battle goes directly to the current enemy’s tactics. Reading preserves the cards you have selected.

## First expedition

1. Pick **College**, then the **Analyst**, and select the first four cards in your first Expedition opening hand. In **Index** mode, their ranks become the square numbers 1, 4, 9 and 16.
2. Open **Transform** and choose **Differences**. The gaps are 3, 5 and 7. Play them as Primes to pierce armor or as Odds to draw cards.
3. Tap the enemy pattern for its counter. Switch to **Numbers** to play the ranks printed in the corners.
4. Open the **Atlas** to explore connections between sequences. The **Codex** contains worked examples, practice questions and links to the [On-Line Encyclopedia of Integer Sequences](https://oeis.org/).

| Key | Action |
| --- | --- |
| 1–6 or 1–8 | Select or deselect a card |
| Enter | Cast the selection |
| T | Preview transformations (High school and up) |
| H | See available plays |
| A / C | Open Atlas (College and up) / Codex |
| E | End turn |
| Esc | Clear selection or dismiss a dialog |

## Scholars and their sequences

Each scholar has sequences no other scholar can equip or draft. Five are common to everyone: Fibonacci, Counting, Evens, Odds and Squares.

| Scholar | Own sequences | Elementary | High school | College | Doctorate |
| --- | --- | ---: | ---: | ---: | ---: |
| Arithmetician | Primes, powers, divisors and remainders | 9 | 13 | 20 | 23 |
| Analyst | Recurrences, counting problems and self-description | – | 11 | 18 | 22 |
| Geometer | Shapes, solids, dissections and lattice paths | 9 | 14 | 16 | 20 |

A run opens with the five common sequences and three of its scholar's own. Rewards and the ninth-sequence preparation draw only from the same pool. Index mode, the Atlas, the Codex and the one trial per battle still reach the whole catalogue.

That leaves six sequences to draft at Elementary and at least seven at High school. A scholar who has learned them all is offered Vitality instead. A lesson replaces these pools: every scholar draws on the sequences the lesson lists. Runs saved before this change keep the full catalogue until they end.

## Difficulty and progression

| Mode | HP | Goals | Market rest |
| --- | ---: | --- | ---: |
| Study | 56 | Optional on every floor, with two redraws per turn | 12 HP |
| Expedition | 44 | Practice on floors 1–3, then two turns per goal | 12 HP |
| Expert | 44 | Two turns per goal from floor 2. Repeating a primary spell costs up to 4 damage and 4 block | 8 HP |
| Master | 40 | One turn per goal from floor 2. Repeats cost up to 6 damage and 6 block | 6 HP |

The first regular path introduces three-term casts, enemy counters, transformations and Atlas links in order. Tap a goal for a worked hint. The first goal you solve in each battle earns 4 gold. On a deadline, the attack preview includes the penalty. Select cards to see how much HP you would lose if you cast them and ended your turn.

After floors 2 and 4, choose a specialization for the rest of the climb. An Analyst can take Cascade for switching transformations, then Synthesis for activating Atlas links.

## Roadside trials

A trial waits on floors 2, 4 and 6. Each asks one question and pays a relic for a correct answer, 5 gold for a wrong one, or 10 HP if you rest instead. Their explanations show the steps behind the answer.

There are eight trials and a run draws three of them, distinct and seeded, so the same seed always sets the same three in the same order. Each pays its own relic:

| Trial | Concept | Relic |
| --- | --- | --- |
| The forked oak | Coprimality and common divisors | Euclid's Compass |
| The bronze dial | Arithmetic modulo 7 | Gauss's Clock |
| The star chart | Second differences of squares and cubes | Newton's Prism |
| The glass triangle | Binomial coefficients and row sums | Pascal's Chalice |
| The plumb line | Right triangles and Pythagorean triples | Right Angle |
| The endless ledger | Counting subsets | Cantor's Dust |
| The orrery | Geometric ratios and Kepler's third law | Kepler's Star |
| The miller's stones | Divisor counting and perfect squares | Prism |

Every trial has three variants plus a form written without algebra for Elementary, so no trial is withheld from a narrow complexity. A trial whose relic is above the current complexity still pays — an affordable relic is substituted — which is why the relic grade does not gate which trials appear.

The questions are generated, so `trial-test.cjs` fuzzes 400 draws of every trial at every complexity. That is not decoration: it caught three option lists that collided on particular values, silently turning a three-way question into a two-way guess. `choose(n,2) + n` equals `n(n-1)` exactly at n = 3, and `choose(n,2)` equals `2n` exactly at n = 5.

After a win, the opening hand shuffles and the first four regular paths favor skills you have practiced less. Study keeps the guided opening. Open the **Field journal** from the route or settings to see your practice log and records. Older saves keep their original rules until you start a new run.

## Bosses

Nine bosses can be drawn for the final floor, and each map holds two of them. Each is answered by a different *shape* of cast, which is the axis the roster is built along.

| Boss | Sequence | Answered by |
| --- | --- | --- |
| The Last King | Primes | Playing the marked prime |
| Lady Meridian | Recamán | Playing or totalling the jump target |
| Jade Ouroboros | Fibonacci | Playing both addends of the next bite |
| **The Sieve Warden** | Composites | A cast in which *every* value is prime |
| **The Hollow Theorem** | Partitions | Any transformed cast |
| **The Tide Reckoner** | Triangular | A cast totalling at least the marked height |
| **The Mirror Magistrates** | Spiral sides | Two casts of the same size in one turn |
| **The Remainder** | Not threes | A cast that leaves two or fewer cards in hand |
| **The Threefold Weaver** | Threes | Two cards of the named suit in one cast |

The Sieve Warden is the first foe answered by a predicate over every value rather than by membership of one, and 1 does not pass — it has a single divisor. The Hollow Theorem is answered by a property of the cast rather than of its numbers, so it needs High school or above; the Warden is answerable from Elementary.

### Secret bosses

Two more exist and are **never drawn**. They replace the final floor's occupant at the moment you walk in — the camp screen and the route map have already named the ordinary boss, and that promise breaking on the threshold is the whole effect.

| Secret | Revealed by | Answered by |
| --- | --- | --- |
| The Keeper | Answer all three roadside trials correctly **and** cast every equipped sequence | Playing the term its Motzkin walk has reached |
| The Nameless Ordinal | Activate 12 Atlas links in one run | A primary spell it has not heard this battle |

Both conditions read what *this* climb did, never the profile. A secret gated on `meta` would appear on a run that did nothing to deserve it and then on every run after, which makes it scenery.

The Keeper's condition originally stopped at "answer all three trials". `TRIALS=1 npm run balance` showed that firing on **60 runs out of 60** — a competent player answers three quizzes every time, so the Keeper became the default final boss and masked the other secret entirely. Requiring every equipped sequence as well brings it to 17 of 60, and the Nameless Ordinal to 1 of 60. Both are beaten whenever faced, so neither is a wall.

The eight later portraits are drawn in CSS rather than painted. Both sprite atlases are 3×2 and full — `actors.webp` holds the hero plus the first five foes, `rivals.webp` the next six — so there is no cell for a twelfth. It also suits what they are: the roster's living things are illustrated, and the things that are theorems are not.

## Preparations

Finishing a run leaves something behind. The **Preparations** block in the start menu shows what you have earned and, below it, what the next run would earn.

| Preparation | Earned by | Effect |
| --- | --- | --- |
| Starting relic | Clear floor 3 | Begin each run holding a random relic |
| A wider shelf | Reach floor 6 | Your starting relic is drawn from six instead of three |
| A prepared card | Win a run | Begin each run with a random extra card in your deck |
| A ninth sequence | Win two runs | Begin each run with a random extra sequence equipped |
| The whole shelf | Win four runs, or clear any ascension rung | Your starting relic can be any your complexity reaches |

The relic, card and sequence are drawn when the run starts, and there is no picking or declining them. The game names them as the run opens and lists them in Settings. A seed fixes the draw, but from what *you* have unlocked, so two players sharing a seed may be dealt different preparations. The draw uses its own random stream, so it does not move the boss, the map or the trials. An extra card does change how the deck shuffles, and with it the later rewards.

The first two gates count **floors** and the rest count **victories**, on purpose. An earlier cut put everything after the first gate on wins, which meant a player who kept dying on floor 5 earned nothing from twenty runs — the wrong shape for a loop whose job is to make the next attempt more interesting than the last. Progress pays for the early preparations; victory pays for the late ones.

The whole shelf also opens on any cleared ascension rung. The ladder is already proof of mastery, so it may as well pay for itself, and a player who has run out of victories to earn gets a second reason to climb.

These read `meta.wins` and `meta.best`, both of which `win()` has maintained since long before any of this existed — so a returning player brings their history. Four banked victories and a clear open every preparation at once the moment the save loads, rather than resetting everyone to zero and calling it a feature.

The three prepared cards are an 11 of swords, a 12 of shields and a 13 of flames. Every one of those face values is absent from the starting deck, which tops out at 10, so a prepared card buys reach up a sequence rather than a marginal upgrade — and there is one per suit.

The menu starts a run with `prepare:true`, which makes `newGame` draw from what the profile has unlocked. Without it, a caller that names a relic gets it if the chosen complexity can teach it, which is why `test.cjs` can open a relic-exhaustion run with `newGame(false,'ink')`.

## Ascension

Ascension is a third axis, and it starts where difficulty runs out. Win on Master as a scholar and that scholar's ladder opens: twenty rungs, each adding one change and keeping every change below it. Clearing a rung opens the next one, so the ladder opens as it is climbed.

Each scholar climbs their own. An Analyst at rung 9 says nothing about a Geometer, because the request was an ascension per class — and a Master win records *which* scholar won it, so one win opens one ladder. Master wins from before the ladder existed did not record a scholar. A save that has any opens the first rung for all three, once.

An ascending run is always a Master run. Picking a rung forces the mode, because "ascension 7 on Study" would be a weaker run than plain Master wearing a harder label.

| Rung | Change |
| ---: | --- |
| 1 | Every enemy attacks for 2 more |
| 2 | Enemies have 5% more health |
| 3 | You start with 4 less health |
| 4 | Floor goals carry a deadline from floor 1 |
| 5 | Repeating a primary spell costs 2 more |
| 6 | Elites attack for 4 more instead of 2 |
| 7 | Bosses have 8% more health |
| 8 | You start with 8 less gold |
| 9 | Every branching column except the first is an elite |
| 10 | Resting restores half as much |
| 11–15 | More enemy health, costlier camps, heavier deadlines, 2 more attack, one less reward choice |
| 16–19 | More boss health, 4 less starting health, one less transform charge, a heavier repeat tax |
| 20 | Every boss gains The Last King's rage below half health |

Rung 1 moves the attack rather than the elites on purpose. An elite modifier there measured as a byte-identical run in `balance.cjs`, because column 0 is never an elite and a player hugging it would never meet the change. The first rung has to land.

Rung 20 adds no flat number at all. A surcharge there would outscale the player; rage is conditional, announced and answerable.

Every rung can be won. This is the share of runs the strongest built-in policy wins at College, over 540 runs per rung:

| Rung | 0 | 1 | 5 | 10 | 15 | 16 | 17 | 18 | 19 | 20 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Wins | 93% | 88% | 71% | 53% | 20% | 19% | 14% | 7% | 7% | 7% |

Rung 20 falls to 3.1% at High school and 5.6% at Doctorate. Rungs 16, 19 and 20 add almost nothing for this policy. The harness is a greedy bot and not a human proxy. It reads the map and picks its road by health, taking elites when it can afford them, so it now meets the ones rung 9 adds. Reproduce a column with `TIER=2 ASC=20 POLICY=adapt TALENTS=1 node balance.cjs 540 master`.

## Music

The Observatory Suite is an original score with four region themes, one camp theme, three boss themes and two endings. Click or press a key to start the audio. **Settings → Music box** lets you audition every piece and read about the pattern behind it. Music volume and sound effects are independent. The speaker in the header mutes both.

| Listen for | Pattern |
| --- | --- |
| The Rabbit Garden | Fibonacci scale degrees in D minor |
| Primeval | Harp plucks on prime sixteenths |
| Mirror Engine | Thue–Morse switches register and stereo position |
| A Room Between Numbers | Bells outline Fibonacci positions in a chord |
| A Staircase of Stars | Chimes mark triangular numbers |
| Crown of Primes | Prime steps split between two percussion sounds |
| The Stolen Hour | Recamán jumps choose chimes modulo seven |
| Tail into Teeth | Low drums mark groups of 3, 5 and 8 |
| Q.E.D. and Loose Ends | Major and minor endings |

On the hosted game or a local HTTP server, each sequence adds a short melody on top of the music. Terms select one of eight chord tones using `1 + ((term - 1) mod 8)`. Transforms use their output, in order. The phrase starts on a sixteenth-note boundary and its final three notes return a bar later, following the new chord. A new cast replaces that reply. **Why?** and transform previews display the note positions. Disable **Cast melodies** in Settings to restore the original sound effect.

The MP3s in `game/music/` are ready to play. Serve over HTTP for Web Audio looping, crossfades and position memory. Opening the HTML file directly uses simpler native audio playback.

To edit the composition, install Python 3.10+, NumPy, SciPy and FFmpeg with libmp3lame. Run `python3 compose.py /tmp/sequencebreaker-masters` to regenerate the game tracks and save stereo WAV masters and a continuous MP3 suite in the specified directory. The synths, drums and reverb are generated in code without external samples.

## Balance Lab

[Run the simulator](lab/README.md) to compare draft ranks across all starter hands, replay campaigns with paired seeds, measure sequence overlap and evolve boss builds. The browser and Node runner share the game engine. For a quick test, run `node lab/run.cjs draft --build=unity`. Run `node lab/test.cjs` for the simulator checks.

## Development

The files in `game/` are the editable source and the complete static game. No build step or dependency installation is required. The artwork is WebP; regenerate it from any source with `ffmpeg -i art.png -c:v libwebp -quality 88`.

- `engine.js` implements the sequences, matching, transformations, enemy rules, complexity grading, the seeded stream, the route map and the campaign.
- `journey.js` renders the difficulty picker, goals, forecast, specializations and journal.
- `game.js`, `lens.js` and `encounters.js` render battles, card controls and enemy counters.
- `atlas.js`, `lessons.js` and `study.js` handle the discovery graph, character selection and math lessons.
- `style.css`, `icons.js` and the PNG sprite sheets and backgrounds provide the artwork and layout.

Run the checks from the repository root with Node.js (tested on Node 20, 22 and 24).

```sh
npm test
```

Open the game repeatedly in a real Chrome, or do the same to a deployed copy by passing its address. This needs Node 22 or newer. GitHub runs it on every pull request, and against the live game every three hours.

```sh
npm run test:browser
```

Or individually:

```sh
node test.cjs && node index-test.cjs && node study-test.cjs && node enemy-test.cjs &&
node expedition-test.cjs && node journey-test.cjs && node music-test.cjs &&
node tier-test.cjs && node seed-test.cjs && node map-test.cjs && node guide-test.cjs &&
node dispatch-test.cjs && node offline-test.cjs && node lesson-test.cjs
```

Run a reproducible comparison with 75 seeds for each policy and mode.

```sh
TALENTS=1 node balance.cjs 75 study normal hard master
```

Set `TIER=0..3` to measure one complexity; the default is College. The three policies prioritize immediate damage, balance damage with block, or also consider counters, effects and transformations. Each plans its road through the map by health, stopping where it helps and fighting elites when it can afford them. Set `ROUTE=safe` for the earlier bot, which avoids elites. Set `POLICY` to run only one of them. Each rests at trials and picks relic rewards. Specialization choices alternate by seed. The output tracks wins, deaths, turns, damage per visited floor and boss results. These are simulated policies with limited choices, so human win rates may differ. Omit `TALENTS` to measure the effect of skipping upgrades. Use `node sim.cjs` for the earlier five-floor route.

## Design notes

[docs/analysis.md](docs/analysis.md) covers the mechanics, the balance data behind the complexity tiers, and future directions.

## History

The [previous prototype](https://github.com/NotBrianZach/oeisgame/tree/add7d0b87b67b2614122963e357560dbfb573990) includes the original CLI, web demo and Godot work.

[Apache License 2.0](LICENSE)
