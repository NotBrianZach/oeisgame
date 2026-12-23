// Derive one bza Concept per catalogued sequence from the game's own lesson data.
//
// Two files because engine.js opens with 'use strict', which scopes its const
// declarations to the eval that loads it. The body therefore has to be appended
// into that same eval — the idiom every suite in this repo already uses — and a
// body long enough to be worth reading does not belong inside a string literal.
//
//   node tools/gen-concepts.cjs      (from the repository root)
const fs = require('node:fs')
eval(
  fs.readFileSync('game/engine.js', 'utf8') + '\n' +
  fs.readFileSync('game/lessons.js', 'utf8') + '\n' +
  fs.readFileSync('tools/concepts-body.js', 'utf8')
)
