/**
 * Import the Sequencebreaker Link Atlas into bza's concept graph as ConceptEdges.
 *
 * Input is `docs/concept-map.json`, generated from `game/engine.js`'s `links[]`
 * and `seqs[]`. Output is `ConceptEdge[]` for `lib/concepts/ontology-functions.ts`,
 * pointing at the concepts in `docs/sequence-concepts.json`.
 *
 * ── WHY TWO KINDS AND NOT ONE ─────────────────────────────────────────────
 *
 * `links[]` is one array but holds two different claims, and collapsing them
 * would launder the weaker one:
 *
 *  - 15 entries name a transform and the terms it applies to. Differencing the
 *    squares *produces* the odds; the construction is the justification. That is
 *    `encompasses` — exercising the first exercises the second — and it is the
 *    edge that makes credit computable.
 *  - 30 entries carry a sentence and no construction. "Both sequences contain 1,
 *    3 and 21" is true and is not a derivation. These land as
 *    `candidate_prerequisite`: quarantined, gating nothing, participating in no
 *    walk, counted. Importing them as prerequisites would be asserting an
 *    ordering nobody established, and `tests/games-logic.mjs` cannot catch a
 *    wrong edge — only an unresolvable one.
 *
 * ── WHY NOT `prerequisite`, EVER, FROM THIS SOURCE ────────────────────────
 *
 * `links[]` is symmetric. `atlas.js` renders it as `a ↔ b` and picks whichever
 * end is not the one you are standing on. Nothing in the data says which
 * sequence must be strong first, so no entry here can produce a promoted
 * prerequisite. A human promoting a candidate is the only path, which is exactly
 * what the quarantine is for.
 *
 * Direction on an `encompasses` edge is not the same problem: it runs from the
 * sequence the transform is applied TO, toward the one it produces, which the
 * data does state.
 */

import type { ConceptEdge } from '@/lib/concepts/types'

type AtlasEdge = {
  link: number
  from: string          // A-number of the sequence the transform starts from
  to: string
  fromName: string
  toName: string
  transform: string | null
  witness: number[] | null
  conceptId: string
  kind: 'encompasses' | 'candidate_prerequisite'
  justification: string
}

/** `A000290` → `oeis-squares`, matching gen-concepts.cjs's slug rule. */
const slug = (name: string) =>
  'oeis-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export function importAtlas(atlas: AtlasEdge[]): ConceptEdge[] {
  const out: ConceptEdge[] = []
  const seen = new Set<string>()

  for (const e of atlas) {
    const from = slug(e.fromName)
    const to = slug(e.toName)
    // A self-edge would be a sequence said to encompass itself, which the walk
    // would treat as a cycle of length one and credit forever.
    if (from === to) continue

    const id = `atlas-${e.kind === 'encompasses' ? 'enc' : 'cand'}-${from}-${to}`
    // The same pair can be reachable by more than one transform. The first wins
    // rather than the last, so re-running the import is stable.
    if (seen.has(id)) continue
    seen.add(id)

    if (e.kind === 'encompasses') {
      // Promoted, with the transform named as the promoter. That is a claim a
      // reviewer can check in one step: apply it to the witness terms and see
      // whether the result is what the edge says it is.
      out.push({
        id,
        from,
        to,
        kind: 'encompasses',
        promotedBy: `sequencebreaker-atlas:${e.transform}`,
      } as ConceptEdge)
    } else {
      // No `promotedBy`, and the absence IS the quarantine — see the note on
      // ConceptEdge. `rationale` is not set: this is unreviewed, not rejected,
      // and the two must stay distinguishable or the promotion rate stops
      // measuring anything.
      out.push({ id, from, to, kind: 'candidate_prerequisite' } as ConceptEdge)
    }
  }
  return out
}

/**
 * What the import is expected to produce, so a drift is loud.
 *
 * These are counts, not a snapshot: the catalogue grows, and a test asserting
 * exact ids would fail on every new sequence while catching nothing. The two
 * invariants worth holding are that no edge is promoted without a transform
 * behind it, and that every endpoint resolves to a concept that exists.
 */
export function checkAtlasImport(edges: ConceptEdge[], conceptIds: Set<string>) {
  const problems: string[] = []
  for (const e of edges) {
    if (!conceptIds.has(e.from)) problems.push(`${e.id}: from '${e.from}' resolves to no concept`)
    if (!conceptIds.has(e.to)) problems.push(`${e.id}: to '${e.to}' resolves to no concept`)
    if (e.kind === 'encompasses' && !e.promotedBy) problems.push(`${e.id}: promoted with nothing behind it`)
    if (e.kind === 'candidate_prerequisite' && e.promotedBy) problems.push(`${e.id}: a candidate cannot carry promotedBy`)
  }
  return problems
}
