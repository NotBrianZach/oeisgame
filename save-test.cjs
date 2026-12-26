// Saves from the other build of the game.
//
// aireadalong.com served a build that numbered its last nine sequences
// differently. Its saves are version 4. Read as they stand, they would name the
// wrong spells, or none, and a missing one stops the game from drawing at all.
const assert=require('node:assert'),fs=require('node:fs')
const src=fs.readFileSync('game/engine.js','utf8')
const ok=(name,fn)=>{fn();console.log('  ok  '+name)}
console.log('saves from the earlier live build')
eval(src+`
const at=id=>seqs.findIndex(x=>x[1]===id)
const save=(over={},metaOver={},tier=3,job=0)=>{
 meta={wins:3,best:7,known:[],sound:false,links:[]}
 newGame(false,'',job,7,'normal',false,{tier,seed:77})
 delete state.school
 Object.assign(state,{v:4,patterns:[0,1,2,3,4,5,6,7],...over});Object.assign(meta,metaOver)
 migrate();return state
}
ok('sequences keep their identity, not their number',()=>{
 const s=save({patterns:[0,1,2,3,4,5,6,7,43,49],lens:49,page:4,seen:[43,49,0],lastHits:[43]},{known:[1,43,49],practiced:[49,44]})
 assert.deepEqual(s.patterns,[0,1,2,3,4,5,6,7,at('000005'),at('005448')])
 assert.equal(s.lens,at('005448'));assert.equal(s.page,4)
 assert.deepEqual(s.seen,[at('000005'),at('005448'),0]);assert.deepEqual(s.lastHits,[at('000005')])
 assert.deepEqual(meta.known,[1,at('000005'),at('005448')]);assert.deepEqual(meta.practiced,[at('005448')])
})
ok('a spell this build lacks is replaced, so the spellbook keeps its size',()=>{
 const s=save({patterns:[0,1,2,3,4,5,6,7,44,45,50],lens:45,focus:46,tried:47,projected:48})
 assert.equal(s.patterns.length,11);assert.equal(new Set(s.patterns).size,11)
 assert.ok(s.patterns.slice(8).every(i=>schoolOf(i)===0),'the replacement is another scholar\\'s')
 assert.ok(seqs[s.lens]);assert.equal(s.focus,null);assert.equal(s.tried,null);assert.equal(s.projected,null)
})
ok('waiting rewards stay takeable',()=>{
 const s=save({gifts:[{type:'relic',id:'ink'},{type:'pattern',id:51},{type:'card',v:5,k:1,p:4}],alt:44})
 assert.equal(s.gifts[0].id,'ink');assert.ok(seqs[s.gifts[1].id]);assert.ok(seqs[s.alt])
 assert.equal(new Set([...s.patterns,s.gifts[1].id,s.alt]).size,10)
})
ok('discovered links follow the pair they join',()=>{
 const s=save({links:[3,51,52],fired:[57]},{links:[0,50,51,57,60]})
 const pair=j=>[seqs[links[j][0]][1],seqs[links[j][1]][1]].join()
 assert.deepEqual(meta.links.slice(0,2),[0,50])
 assert.deepEqual(meta.links.slice(2).map(pair),['000005,000040','005448,000217'])
 assert.equal(s.links.length,2);assert.equal(pair(s.fired[0]),'005448,000217')
})
ok('a lesson stays playable',()=>{
 const s=save({lesson:[43,44,45,46,47,48,49,50],patterns:[43,44,45,46,47,48,49,50]})
 assert.ok(s.lesson.length>=LESSON_MIN);assert.ok(s.lesson.includes(at('000005')))
 assert.ok(s.patterns.length===8&&s.patterns.every(i=>s.lesson.includes(i)))
})
ok('progress is untouched, and a converted save is not converted twice',()=>{
 const s=save({patterns:[0,1,2,3,4,5,6,7,43]})
 assert.equal(meta.wins,3);assert.equal(meta.best,7);assert.equal(s.v,SAVE_VERSION)
 const once=JSON.stringify([state,meta]);migrate();assert.equal(JSON.stringify([state,meta]),once)
})
ok('this build\\'s own saves are left alone',()=>{
 const s=save({v:3,patterns:[0,1,2,3,4,5,6,7,44,50,62]},{known:[44,62]})
 assert.deepEqual(s.patterns.slice(8),[44,50,62]);assert.deepEqual(meta.known,[44,62])
})
`)
console.log('Saves verified · the earlier live build loads with its spells, rewards and links')
