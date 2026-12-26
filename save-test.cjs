// Saves from the other build of the game.
//
// aireadalong.com served a build that numbered its last nine sequences
// differently. Its saves are version 4. Read as they stand, they would name the
// wrong spells.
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
ok('every sequence and link of that build exists here',()=>{
 assert.ok(V4_SEQS.every(id=>at(id)>=0))
 assert.ok(V4_LINKS.every(([a,b])=>links.some(l=>l[0]===at(a)&&l[1]===at(b))))
})
ok('everything keeps its identity, not its number',()=>{
 const old=V4_SEQS.map((_,k)=>43+k),now=V4_SEQS.map(at)
 const s=save({patterns:[0,1,...old],lens:49,page:4,seen:[43,49,0],lastHits:[43],named:[51],focus:46,tried:47,projected:48,alt:50,
  gifts:[{type:'relic',id:'ink'},{type:'pattern',id:51},{type:'card',v:5,k:1,p:4}]},{known:[1,...old],practiced:[49,44]})
 assert.deepEqual(s.patterns,[0,1,...now]);assert.deepEqual(meta.known,[1,...now])
 assert.equal(s.lens,at('005448'));assert.equal(s.page,4)
 assert.deepEqual(s.seen,[at('000005'),at('005448'),0]);assert.deepEqual(s.lastHits,[at('000005')]);assert.deepEqual(s.named,[at('005900')])
 assert.deepEqual([s.focus,s.tried,s.projected,s.alt],['001906','000984','000166','001844'].map(at))
 assert.equal(s.gifts[0].id,'ink');assert.equal(s.gifts[1].id,at('005900'));assert.equal(s.gifts[2].v,5)
 assert.deepEqual(meta.practiced,[at('005448'),at('000010')])
})
ok('discovered links follow the pair they join',()=>{
 const old=V4_LINKS.map((_,k)=>51+k),s=save({links:[3,52],fired:[57]},{links:[0,50,...old]})
 const pair=j=>[seqs[links[j][0]][1],seqs[links[j][1]][1]]
 assert.deepEqual(meta.links.slice(0,2),[0,50]);assert.deepEqual(meta.links.slice(2).map(pair),V4_LINKS)
 assert.deepEqual(pair(s.links[1]),['000010','000040']);assert.deepEqual(pair(s.fired[0]),['005448','000217'])
})
ok('a lesson keeps its sequences',()=>{
 const s=save({lesson:[1,2,43,44,45,46,47,48],patterns:[1,2,43,44,45,46,47,48]})
 assert.deepEqual(s.lesson.slice().sort((a,b)=>a-b),s.lesson);assert.deepEqual(new Set(s.lesson),new Set(s.patterns))
 assert.ok(s.lesson.includes(at('000166')))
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
