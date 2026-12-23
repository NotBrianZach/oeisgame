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

const CONCEPTS = seqs.map((s, i) => {
  const [name, anum, terms, , , rule] = s
  const [family, offset, formula, example, idea, relative] = lessons[i]
  const id = slugOf(name)
  const head = terms.slice(0, 5).join(', ')
  const nth = offset + 3            // a position the catalogue certainly holds
  const value = terms[3]
  const rel = seqs[relative]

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
              detail: `${rule} Check it against the start: ${head} is what ${formula} produces from position ${offset}.`,
            },
            {
              label: 'Apply it where the question asks',
              detail: example,
            },
            {
              label: 'Say what the rule bought',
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
              detail: `${name} is ${formula}. ${rel[0]} begins ${rel[2].slice(0, 5).join(', ')}.`,
            },
            {
              label: 'Find the step that carries one into the other',
              detail: idea,
            },
            {
              label: 'Say where the correspondence stops',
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
console.log('concepts:', CONCEPTS.length, '| objectives:', CONCEPTS.flatMap(c => c.objectives).length,
  '| knowledge points:', kp.length, '| subgoals:', sg.length)
console.log('unique concept ids:', new Set(CONCEPTS.map(c => c.id)).size,
  '| unique kp ids:', new Set(kp.map(k => k.id)).size)
console.log('distinct problem statements:', new Set(kp.map(k => k.workedExample.problem)).size, 'of', kp.length)
console.log('subgoals carrying a socratic phrasing:', sg.filter(g => g.socratic).length, '(authored by hand only)')
console.log('defects:', problems.length)
for (const p of problems.slice(0, 5)) console.log('  -', p)
