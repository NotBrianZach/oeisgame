const fs = require('node:fs')
const src = fs.readFileSync('game/engine.js', 'utf8') + '\n' + fs.readFileSync('game/lessons.js', 'utf8')
eval(src)

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const CONCEPTS = seqs.map((s, i) => {
  const [name, anum, , , , rule] = s
  const [family, , formula, example, idea, relative] = lessons[i]
  const slug = 'oeis-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  return {
    id: slug,
    name: `${name} (A${anum})`,
    subjectId: 'functions',
    scope: {
      id: slug,
      label: name,
      hint: `${family} ${name} sequence ${formula}`.toLowerCase(),
      // Anchored, following the `sequences` node's own note: an anchor is what
      // takes the entry for this sequence and leaves the ones merely mentioning
      // it to the nodes actually about those.
      match: `^${esc(name)}\\b`,
    },
    // `guided`, not `checked`, and the caveat is required when guided. Several
    // OEIS entries share a plain-English name, so the pattern cannot decide
    // membership on its own — which is what `guided` means.
    fidelity: 'guided',
    caveat: `Membership is decided by the sequence's name, which more than one OEIS entry can carry. The A-number is A${anum}.`,
    objectives: [
      { id: `${slug}-name-from-terms`, statement: `Name ${name} from a consecutive stretch of its terms.`, taskKinds: ['state'] },
      { id: `${slug}-next-term`, statement: `Compute the next term of ${name} from the rule ${formula}.`, taskKinds: ['evaluate'] },
    ],
    knowledgePoints: [
      { id: `${slug}-rule`, conceptId: slug, statement: rule, workedExample: { setup: formula, work: example, answer: idea }, position: 0 },
      { id: `${slug}-connection`, conceptId: slug, statement: idea, workedExample: { setup: formula, work: example, answer: `It meets ${seqs[relative][0]} (A${seqs[relative][1]}).` }, position: 1 },
    ],
  }
})

fs.writeFileSync('docs/sequence-concepts.json', JSON.stringify(CONCEPTS, null, 1))
const kp = CONCEPTS.flatMap(c => c.knowledgePoints)
console.log('concepts:', CONCEPTS.length, '| objectives:', CONCEPTS.reduce((a, c) => a + c.objectives.length, 0), '| knowledge points:', kp.length)
console.log('unique concept ids:', new Set(CONCEPTS.map(c => c.id)).size)
console.log('unique kp ids:', new Set(kp.map(k => k.id)).size)
console.log('empty statement or worked example:', kp.filter(k => !k.statement || !k.workedExample.work || !k.workedExample.setup).length)
console.log('objectives with no taskKinds:', CONCEPTS.flatMap(c => c.objectives).filter(o => !o.taskKinds.length).length)
console.log('guided concepts missing a caveat:', CONCEPTS.filter(c => c.fidelity === 'guided' && !c.caveat).length)
console.log('\nsample:\n' + JSON.stringify(CONCEPTS[6], null, 1))
