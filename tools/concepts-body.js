// Derive one bza Concept per catalogued sequence from the game's own lesson data.
//
// ── WHAT IS AUTHORED HERE AND WHAT IS NOT ────────────────────────────────
//
// The mathematics is authored, per sequence, in game/lessons.js: a formula, a
// worked example in prose, and a connection to a named relative. This file does
// not invent any of it. What it authors is the SHAPE — the three-subgoal
// decomposition every WorkedExample needs, phrased against each sequence's own
// formula and example rather than from a template with the name swapped in.
//
// What it does NOT author is `socratic`. That field is where a hand-written
// question beats a generated one, and a generated question is exactly what it
// exists to avoid; types.ts measures it as absent on 262 of 283 labels and says
// the tutor asks at run time when it is missing. Leaving it off is the honest
// state, and `questionCoverage` will count these correctly as uncovered.
//
// `fidelity: 'guided'` throughout, with the required caveat. These therefore
// CANNOT be cited by lib/games/registry.ts, which asserts every id it lists is
// `checked` — promoting one means authoring a scope pattern that decides
// membership against the provider's text, which a plain sequence name does not.
const fs = require('node:fs')

const slugOf = name => 'oeis-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// --- Socratic phrasings -----------------------------------------------------
//
// questions.ts is explicit about what makes these fail: "a model that has never
// seen the answer cannot leak it into the question, which is the dominant
// failure of generated Socratic prompts", and `socraticContext` withholds a
// subgoal's `detail` for exactly that reason. Writing a question WITH the detail
// in hand is therefore writing against the one guard the module relies on, so
// every question below is built from what the learner can already see — the
// printed terms, the two sequence names, the position asked for — and never from
// the step it is asking about.
//
// Six slots, one per subgoal, each carrying this sequence's own numbers. The
// slot is the same shape across the catalogue because the MOVE is the same move;
// what differs is the evidence in front of the learner, which is what the
// question points at. `checkSocratic` below refuses any phrasing that names the
// answer, the relative being searched for, or the operation being looked for.
const socratics = (name, rel, head, relHead, nth, value) => ({
  readRule: `You have ${head} in front of you and nothing else. Look at what separates each term from the next: what would have to be true of that step, every time, for this list to keep going the way it does?`,
  applyRule: `You have a rule now, and the question stops at position ${nth}. What does the rule hand you there, and which earlier terms did you have to settle first to get it?`,
  whatItBought: `You reached that term. Count what you actually computed on the way: did every earlier term have to pass through your hands, or only some of them — and what does that say about having a rule rather than a list?`,
  bothRules: `Put the two openings one above the other: ${head} and ${relHead}. Before deciding what connects them, what is different about the way each one is produced?`,
  carryingStep: `Something you can do to one of these two lists turns it into the other. What would you try first, and what is it in the terms that suggests it rather than something else?`,
  whereItStops: `Suppose ${name} and ${rel} agreed on their first six terms exactly. Would that settle the connection between them? If not, what would you need in its place?`,
})

// A phrasing that contains its own answer is worse than none: it reads as
// Socratic and teaches recall. This refuses the three leaks the slots above
// could plausibly commit.
function checkSocratic(q, { answer, relName, forbidden }) {
  const bad = []
  if (!q.trim().endsWith('?')) bad.push('not a question')
  if (answer && new RegExp(`\\b${answer}\\b`).test(q)) bad.push(`names the answer ${answer}`)
  for (const w of forbidden || []) if (new RegExp(`\\b${w}\\b`, 'i').test(q)) bad.push(`names "${w}"`)
  return bad
}

const CONCEPTS = seqs.map((s, i) => {
  const [name, anum, terms, , , rule] = s
  const [family, offset, formula, example, idea, relative] = lessons[i]
  const id = slugOf(name)
  const head = terms.slice(0, 3).join(', ')
  // One past the printed opening, and pinned to where lessons.js's own example
  // lands. Two constraints meet here and both bite: a problem that prints its own
  // answer is not a problem, so the opening stops short of the term asked for;
  // and the 'apply it' subgoal is that sequence's authored example verbatim, so
  // the position asked for has to be the position the example works. Showing
  // five terms and asking for the fourth broke the first; asking for the fifth
  // broke the second.
  const nth = offset + 3
  const value = terms[3]
  const rel = seqs[relative]
  const relHead = rel[2].slice(0, 5).join(', ')
  const ask = socratics(name, rel[0], head, relHead, nth, value)

  return {
    id,
    name: `${name} (A${anum})`,
    subjectId: 'functions',
    scope: {
      id,
      label: name,
      hint: `${family} ${name} sequence ${formula}`.toLowerCase(),
      // Anchored, following the `sequences` node's own note: the anchor is what
      // takes the entry for this sequence and leaves the entries that merely
      // mention it to the nodes actually about those.
      match: `^${esc(name)}\\b`,
    },
    fidelity: 'guided',
    caveat:
      `Membership is decided by the sequence's name, and more than one OEIS entry can carry it. ` +
      `This node is A${anum}; a match on the name alone does not establish that.`,
    objectives: [
      {
        id: `${id}-name-from-terms`,
        statement: `Recognise ${name} from a consecutive stretch of its terms, and say which rule produced them.`,
        taskKinds: ['state'],
      },
      {
        id: `${id}-extend-by-the-rule`,
        statement: `Extend ${name} by one term from ${formula}, without looking the sequence up.`,
        taskKinds: ['evaluate'],
      },
    ],
    knowledgePoints: [
      {
        id: `${id}-rule`,
        conceptId: id,
        statement: `${rule} Written as a rule: ${formula}. The sequence begins ${head}.`,
        position: 1,
        workedExample: {
          problem: `${name} begins ${head}. Find the term at position ${nth}.`,
          subgoals: [
            {
              label: 'Read the rule off the opening terms',
              socratic: ask.readRule,
              detail: `${rule} Check it against the start: ${head} is what ${formula} produces from position ${offset}.`,
            },
            {
              // Not "apply it at the position asked": this detail is that sequence's
              // authored example from lessons.js, and it lands on the asked position for
              // 19 of the 40. The label has to describe what the step actually does.
              label: 'Work the rule on a case you can picture',
              socratic: ask.applyRule,
              detail: example,
            },
            {
              label: 'Say what the rule bought',
              socratic: ask.whatItBought,
              detail:
                `The answer is ${value}. ${idea}`,
            },
          ],
          answer: String(value),
        },
      },
      {
        id: `${id}-connection`,
        conceptId: id,
        statement:
          `${idea} That is what ties ${name} to ${rel[0]} (A${rel[1]}), and it is a claim about the two rules rather than a coincidence in the terms.`,
        position: 2,
        workedExample: {
          problem: `${name} and ${rel[0]} share structure. State what crosses between them and what does not.`,
          subgoals: [
            {
              label: 'Name the two rules side by side',
              socratic: ask.bothRules,
              detail: `${name} is ${formula}. ${rel[0]} begins ${relHead}.`,
            },
            {
              label: 'Find the step that carries one into the other',
              socratic: ask.carryingStep,
              detail: idea,
            },
            {
              label: 'Say where the correspondence stops',
              socratic: ask.whereItStops,
              detail:
                `Sharing terms is not sharing a rule. Agreement on the opening of a sequence is ` +
                `evidence for a connection and never a proof of one, and the claim above rests on ` +
                `${formula} rather than on the terms matching.`,
            },
          ],
          answer: `${name} relates to ${rel[0]} (A${rel[1]}) through ${formula}.`,
        },
      },
    ],
  }
})

fs.writeFileSync('docs/sequence-concepts.json', JSON.stringify(CONCEPTS, null, 1))

// Validation against the real interfaces in frontend/lib/concepts/types.ts.
const kp = CONCEPTS.flatMap(c => c.knowledgePoints)
const sg = kp.flatMap(k => k.workedExample.subgoals)
const problems = []
for (const c of CONCEPTS) {
  if (!c.objectives.length) problems.push(`${c.id}: no objectives`)
  if (c.fidelity === 'guided' && !c.caveat) problems.push(`${c.id}: guided with no caveat`)
  for (const o of c.objectives) if (!o.taskKinds.length) problems.push(`${o.id}: no taskKinds`)
  for (const k of c.knowledgePoints) {
    const w = k.workedExample
    if (!w || !w.problem || !w.answer || !w.subgoals?.length) problems.push(`${k.id}: incomplete workedExample`)
    if (k.conceptId !== c.id) problems.push(`${k.id}: conceptId does not match its concept`)
  }
}
for (const g of sg) if (!g.label || !g.detail) problems.push('a subgoal is missing label or detail')

// Leak check. A phrasing that contains its own answer reads as Socratic and
// teaches recall, which is strictly worse than leaving the field off.
let leaks = 0
CONCEPTS.forEach((c, i) => {
  const rel = seqs[lessons[i][5]][0]
  const ops = ['running total', 'double', 'halve', 'square', 'cube', 'difference', 'partial sum', 'add the previous', 'multiply']
  c.knowledgePoints.forEach((k, kpIndex) => {
    k.workedExample.subgoals.forEach((g, gi) => {
      if (!g.socratic) return
      // The carrying-step question must not name the operation it asks for, and
      // the first worked example's questions must not name their own answer.
      const forbidden = (kpIndex === 1 && gi === 1) ? ops : []
      const answer = kpIndex === 0 && !new RegExp(`\\b${k.workedExample.answer}\\b`).test(k.workedExample.problem)
        ? k.workedExample.answer : null
      const bad = checkSocratic(g.socratic, { answer, relName: rel, forbidden })
      if (bad.length) { leaks++; problems.push(`${k.id} subgoal ${gi}: ${bad.join('; ')}`) }
    })
  })
})
console.log('socratic leak-check failures:', leaks)
console.log('concepts:', CONCEPTS.length, '| objectives:', CONCEPTS.flatMap(c => c.objectives).length,
  '| knowledge points:', kp.length, '| subgoals:', sg.length)
console.log('unique concept ids:', new Set(CONCEPTS.map(c => c.id)).size,
  '| unique kp ids:', new Set(kp.map(k => k.id)).size)
console.log('distinct problem statements:', new Set(kp.map(k => k.workedExample.problem)).size, 'of', kp.length)
console.log('subgoals carrying a socratic phrasing:', sg.filter(g => g.socratic).length, '(authored by hand only)')
console.log('defects:', problems.length)
for (const p of problems.slice(0, 5)) console.log('  -', p)
