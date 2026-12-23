# Sequencebreaker

A browser roguelite about finding patterns in integer sequences. Choose a scholar, build a deck and climb seven floors to face one of three bosses. Each enemy has a mathematical rule you can use against it.

<img src="dist/scholars.png" alt="The Arithmetician, Analyst and Geometer" width="540">

## Play locally

Open [dist/index.html](dist/index.html) from a local checkout in a modern browser. You can also serve the game over HTTP from the repository root.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Visit [localhost:8000](http://localhost:8000/). The game runs entirely in the browser. Progress is saved in local storage for that browser and origin. Use the same address and port to resume your run.

Open **Settings → The Keeper’s Field Guide** for eleven illustrated chapters. The first entry in a battle goes directly to the current enemy’s tactics. Reading preserves the cards you have selected.

## First expedition

1. Pick the **Analyst** and select the first four cards in your first Expedition opening hand. In **Index** mode, their ranks become the square numbers 1, 4, 9 and 16.
2. Open **Transform** and choose **Differences**. The gaps are 3, 5 and 7. Play them as Primes to pierce armor or as Odds to draw cards.
3. Tap the enemy pattern for its counter. Switch to **Numbers** to play the ranks printed in the corners.
4. Open the **Atlas** to explore connections between sequences. The **Codex** contains worked examples, practice questions and links to the [On-Line Encyclopedia of Integer Sequences](https://oeis.org/).

| Key | Action |
| --- | --- |
| 1–8 | Select or deselect a card |
| Enter | Cast the selection |
| T | Preview transformations |
| H | See available plays |
| A / C | Open Atlas / Codex |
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

The MP3s in `dist/music/` are ready to play. Serve over HTTP for Web Audio looping, crossfades and position memory. Opening the HTML file directly uses simpler native audio playback.

To edit the composition, install Python 3.10+, NumPy, SciPy and FFmpeg with libmp3lame. Run `python3 compose.py /tmp/sequencebreaker-masters` to regenerate the game tracks and save stereo WAV masters and a continuous MP3 suite in the specified directory. The synths, drums and reverb are generated in code without external samples.

## Development

The files in `dist/` are the editable source and the complete static game. No build step or dependency installation is required.

- `engine.js` implements the sequences, matching, transformations, enemy rules and campaign.
- `journey.js` renders the difficulty picker, goals, forecast, specializations and journal.
- `game.js`, `lens.js` and `encounters.js` render battles, card controls and enemy counters.
- `atlas.js`, `lessons.js` and `study.js` handle the discovery graph, character selection and math lessons.
- `style.css`, `icons.js` and the PNG sprite sheets and backgrounds provide the artwork and layout.

Run the checks from the repository root with Node.js (tested on Node 24).

```sh
node test.cjs && node index-test.cjs && node study-test.cjs && node enemy-test.cjs && node expedition-test.cjs && node journey-test.cjs && node music-test.cjs && node guide-test.cjs
```

Run a reproducible comparison with 75 seeds for each policy and mode.

```sh
TALENTS=1 node balance.cjs 75 study normal hard master
```

The three policies prioritize immediate damage, balance damage with block, or also consider counters, effects and transformations. Each takes the regular path, rests at trials and picks relic rewards. Specialization choices alternate by seed. The output tracks wins, deaths, turns, damage per visited floor and boss results. These are simulated policies with limited choices, so human win rates may differ. Omit `TALENTS` to measure the effect of skipping upgrades. Use `node sim.cjs` for the earlier five-floor route.

## History

The [previous prototype](https://github.com/NotBrianZach/oeisgame/tree/add7d0b87b67b2614122963e357560dbfb573990) includes the original CLI, web demo and Godot work.

[Apache License 2.0](LICENSE)
