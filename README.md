# Sequencebreaker

A browser roguelite about finding patterns in integer sequences. Choose a complexity and a scholar, build a deck and climb seven floors to face one of three bosses. Each enemy has a mathematical rule you can use against it.

<img src="game/scholars.webp" alt="The Arithmetician, Analyst and Geometer" width="540">

## Play locally

Open [game/index.html](game/index.html) from a local checkout in a modern browser. You can also serve the game over HTTP from the repository root.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory game
```

Visit [localhost:8000](http://localhost:8000/). The game runs entirely in the browser. Progress is saved in local storage for that browser and origin. Use the same address and port to resume your run.

## Complexity

Complexity decides which mechanics exist and how much of the interface is drawn. It is independent of difficulty: any complexity can be played on any of the four difficulty modes.

| Complexity | Sequences | Adds | Interface |
| --- | ---: | --- | --- |
| Elementary | 11 | Numbers casts, Shift and Double | Six-card hand. No transform bar, index bar or Atlas |
| **High school** (default) | 22 | Δ Transform and eight recipes | Seven-card hand. No index bar or Atlas |
| College | 35 | Index mode, the Link Atlas, the four remaining recipes | The full interface |
| Doctorate | 43 | Self-referential and sieve sequences, Tetranacci and the Fibonacci powers | The full interface, with worked goal hints withheld |

Enemy health and attack scale with complexity, so a narrow catalogue is a smaller game rather than a harder one. Elementary on Master is the exception, and the start menu says so.

A save written before complexity existed keeps College rules, which is exactly the previous behaviour.

## The route map

The whole map is drawn before you walk it. Each floor has two or three columns, and the edges between them never cross, so you can read where a column goes without tracing it. Choosing a column is a commitment: take the left route at floor two and the floor-five elite may no longer be reachable at all. The run map — the floor counter in the header, or **View the route ahead** at any camp — greys out what this route has cut off and says how many nodes that is.

One enemy stands on each floor, the same one whichever column you take. That is forced rather than chosen: the widest catalogue holds seven foes and six floors precede the boss, so the row has to own the foe for every route to meet seven distinct enemies. What the column decides is whether you meet that enemy as an **elite** (★ on the map — one extra relic and 18 more gold, for more health and a harder goal) and which floor goal it sets.

Column 0 is never an elite and always continues into column 0, so ignoring the map entirely still gives a coherent run rather than an arbitrary one.

## Teaching with it

**Lesson** in the start menu narrows the catalogue to the sequences a particular lesson covers. Complexity still decides which mechanics exist; a lesson decides what they operate on, so it is always a subset of its tier — the picker lists nothing the run would then refuse to show, and lowering the complexity prunes picks the new tier cannot reach.

Each selection has a code — one character of complexity, then the set as a base-36 bit field — of fixed width, so a mistyped code is refused rather than decoded as a different lesson. The width tracks the catalogue (ten characters at forty-three sequences), which means a code made against an older build is refused too: its bits meant different sequences. At least eight sequences are required: below that a floor goal stops being meetable, which would read as a permanent attack penalty rather than as a mistake.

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

## Difficulty and progression

| Mode | HP | Goals | Market rest |
| --- | ---: | --- | ---: |
| Study | 56 | Optional on every floor, with two redraws per turn | 12 HP |
| Expedition | 44 | Practice on floors 1–3, then two turns per goal | 12 HP |
| Expert | 44 | Two turns per goal from floor 2. Repeating a primary spell costs up to 4 damage and 4 block | 8 HP |
| Master | 40 | One turn per goal from floor 2. Repeats cost up to 6 damage and 6 block | 6 HP |

The first regular path introduces three-term casts, enemy counters, transformations and Atlas links in order. Tap a goal for a worked hint. The first goal you solve in each battle earns 4 gold. On a deadline, the attack preview includes the penalty. Select cards to see how much HP you would lose if you cast them and ended your turn.

After floors 2 and 4, choose a specialization for the rest of the climb. An Analyst can take Cascade for switching transformations, then Synthesis for activating Atlas links. The three roadside trials vary between runs. Their explanations show the steps behind the answer.

After a win, the opening hand shuffles and the first four regular paths favor skills you have practiced less. Study keeps the guided opening. Open the **Field journal** from the route or settings to see your practice log and records. Older saves keep their original rules until you start a new run.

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

Set `TIER=0..3` to measure one complexity; the default is College. The three policies prioritize immediate damage, balance damage with block, or also consider counters, effects and transformations. Each takes the regular path, rests at trials and picks relic rewards. Specialization choices alternate by seed. The output tracks wins, deaths, turns, damage per visited floor and boss results. These are simulated policies with limited choices, so human win rates may differ. Omit `TALENTS` to measure the effect of skipping upgrades. Use `node sim.cjs` for the earlier five-floor route.

## Design notes

[docs/analysis.md](docs/analysis.md) covers the mechanics, the balance data behind the complexity tiers, and future directions.

## History

The [previous prototype](https://github.com/NotBrianZach/oeisgame/tree/add7d0b87b67b2614122963e357560dbfb573990) includes the original CLI, web demo and Godot work.

[Apache License 2.0](LICENSE)
