# Crediting Codex practice to bza's `knowledge_nodes`

The game half is implemented (`game/study.js`, the `breaker.obs.v1` outbox) and the
outbox now has a reader in bza. The **crediting** half below — writing to
`knowledge_nodes` — is still applied nowhere. See Status.

## What the game now emits

`game/study.js` writes one observation per answered Codex question to
`localStorage['breaker.obs.v1']`, a ring of the last 200:

```json
{ "a": "000045", "term": 5, "firstTry": true, "wrong": 0, "revealed": false, "at": 1766500000000 }
```

`a` is the OEIS A-number without the `A`, matching `seqs[i][1]`. `term` is the
index `startQuiz` asked for. Nothing is sent: no fetch, no postMessage, no token.
The bundle is reached by a plain `<a>` to a static asset, so there is no parent
frame to message, and reading the host's Supabase token out of the shared origin
would be a worse design than letting the host drain a queue on its own terms.

## Why `meta.practiced` was not used

It is the obvious field and it is unusable. `startQuiz` always includes the
answer among the four choices, `case 'answer'` allows unlimited retries, and a
correct pick after any number of wrong ones still writes the sequence into
`meta.practiced`. **A player who clicks every option reaches it with probability
1.** It is an honest record of "has met this sequence" and evidence of nothing
else.

With per-attempt data the arithmetic is still not flattering. One observation is
one four-option question, so an unaided first pick is 1/4 by chance and the
two-consecutive-pass gate below is reached by guessing about **6.25%** of the
time. bza's own reading quiz is 5 questions of 4 options at a 0.6 threshold,
twice — roughly 1%. So this path is, by construction, a *weaker* mastery signal
than the one `knowledge_nodes` was built for. Decide that knowingly.

## The drain

Nodes only. **No `knowledge_edges` rows** — `links[]` is symmetric, and
`getNodeState` (`components/KnowledgeGraph.tsx:34`) locks a node until every
prerequisite is mastered, so orienting the Counting/Triangular/Squares 3-cycle
would lock all three permanently with no quiz able to break it. With no edges
every node reports `available` and the deadlock cannot arise.

```ts
// frontend/lib/games/syncPractice.ts
import { supabase } from '@/lib/supabase'
import { knowledgeGraphQueries } from '@/lib/queries/knowledge-graph'

const OUTBOX = 'breaker.obs.v1'

type Obs = { a: string; term: number; firstTry: boolean; wrong: number; revealed: boolean; at: number }

/**
 * Drain the Sequencebreaker outbox into this user's practice graph.
 *
 * Idempotent by deletion: the queue is cleared only after every observation in
 * the batch has been applied. A crash mid-batch re-applies some observations on
 * the next run, which over-credits; the alternative — clearing first — silently
 * drops practice. Over-crediting a 1/4 question is the cheaper error, and the
 * `at` timestamps are kept so a stricter de-dup can be added without a schema
 * change.
 */
export async function syncPractice(bookId: number): Promise<number> {
  let batch: Obs[]
  try { batch = JSON.parse(localStorage.getItem(OUTBOX) || '[]') } catch { return 0 }
  if (!Array.isArray(batch) || batch.length === 0) return 0

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return 0

  const { data: nodes } = await supabase
    .from('knowledge_nodes')
    .select('id, label, book_id, interval_days, ease_factor, repetitions, consecutive_passes')
    .eq('book_id', bookId)
    .eq('user_id', user.id)
  const byLabel = new Map((nodes ?? []).map((n: any) => [n.label, n]))

  // Oldest first, so `consecutive_passes` accumulates in the order the learner
  // actually practised rather than in whatever order the queue was read.
  for (const o of [...batch].sort((x, y) => x.at - y.at)) {
    const node = byLabel.get(`A${o.a}`)
    if (!node) continue
    // Unaided and first pick, or it is not a pass. A revealed answer is recorded
    // as a failure rather than skipped: asking for the answer is information
    // about retention, and dropping it would let a learner reveal every hard
    // question and show a clean record.
    const correct = o.firstTry && !o.revealed ? 1 : 0
    await knowledgeGraphQueries.updateMastery(node.id, node as any, correct, 1)
    // Local copy must advance too, or a second pass in the same batch is read
    // against a stale `consecutive_passes` and never reaches 2.
    byLabel.set(`A${o.a}`, {
      ...node,
      consecutive_passes: correct ? (node.consecutive_passes ?? 0) + 1 : 0,
    })
  }

  localStorage.removeItem(OUTBOX)
  return batch.length
}
```

Seeding the 63 nodes needs a `books` row, because `knowledge_nodes.book_id` is
not nullable. One synthetic row per user, `label: 'A000045'`, `description:
seqs[i][5]` (the rule text), `page_refs: []`.

## Copy that needs a decision, not a fix

`components/concepts/ConceptGraph.tsx:921` renders *"Played in a game — nothing
here is scored or recorded"*, and its comment says a game "rules nothing, records
nothing against this node, and moves no mastery."

That stays **literally true** after this change: the panel is about a concept-atlas
node, and this writes to `knowledge_nodes`, which is a different graph with a
different scheduler. But a learner reading it while their play is moving mastery
somewhere else is being misled by a true sentence. Either scope the wording to the
atlas or drop the clause.

`SPEC-LEARNING.md` §9 is the other side of it: "an accepted, extended, or admired
game move contributes nothing to any strength, interval, or mastery value… A vivid
analogy is a reason to revisit mathematics, not evidence of having learned it."
This path credits an *answered question*, not a game move, so it is arguably
outside that rule — but it is close enough to it that the §9 author should say so
rather than have it inferred here.

## Status, 2026-12-23

The outbox now HAS a reader, and it is not this one. bza's `frontend/lib/games/practiceOutbox.ts` drains `breaker.obs.v1` and `components/games/PracticeRecord.tsx` shows the session's practice on the landing page. It writes to no graph. Three counts — first pick, after a miss, revealed — never a rate, which is the only reason recording per attempt was worth doing.

The crediting path below is still unimplemented and the reasons have narrowed to one that matters: `knowledge_nodes.book_id` is `not null references books (id)`, confirmed in `supabase/setup/archive/62_knowledge_graph_ddl.sql`, so crediting game practice means minting a synthetic `books` row per user. That is a product decision about what a book is, not a wiring detail, and it is the thing to settle before any of the code below runs.

## Blockers

1. ~~No writable bza source exists on this machine.~~ **Resolved.** `templedb edit bza`
   gives a writable 610-file workspace from the DB, which is authoritative; the
   GitHub mirror had simply never been published past 552 files.
2. ~~`knowledge_nodes` has no DDL on disk.~~ **Resolved.** It is at
   `supabase/setup/archive/62_knowledge_graph_ddl.sql`, read back out of
   production with information_schema. The earlier claim came from reading the
   deployment copy, where the older setup files are 0-byte placeholders. The
   column shapes quoted above are confirmed against it, including that `book_id`
   is NOT NULL.
3. ~~The `books` row this hangs off has no design.~~ **Settled, 2026-12-23: no
   synthetic book.** `books` means "a thing the learner is reading" everywhere
   else in bza. `booksQueries.getBooks` is `.select('*')` with no kind filter and
   more than a dozen modules read `from('books')` — library listing, search,
   analytics, reading streaks, the librarian. A game row would appear in all of
   them until each grew a special case, and the thirteenth reader added later
   would not know to.

   **Any future crediting goes to the concept atlas, not `knowledge_nodes`.** Its
   scheduler is assistance-aware, which is precisely what the per-attempt outbox
   records; `knowledge_nodes`'s SM-2 is graph-blind and stores an assisted success
   identically to an independent one. That route has its own prerequisite: the
   sixty-three concepts in `docs/sequence-concepts.json` are `fidelity: 'guided'`, so
   `tests/games-logic.mjs` forbids citing them and nothing can be practised
   against them. Promote those to `checked` first.

   **Everything above this line is therefore reasoning, not a build target.** The
   `syncPractice` sketch writes to the wrong graph through a row that should not
   exist.
