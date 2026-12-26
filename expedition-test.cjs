const assert=require('node:assert/strict'),fs=require('node:fs')
eval(fs.readFileSync('game/engine.js','utf8')+`
newGame(false,'',1,7)
let s=state,visited=new Set([0])
// The Atlas reaches every sequence: a closure from Fibonacci over the links has
// to cover the whole catalogue, or some entry can never be reached by exploring.
// Both bounds are the catalogue size — the loop count because that is the longest
// possible chain, the assertion because every sequence must be in it. Written as
// 40 until the catalogue grew, at which point a passing test would have meant the
// three new entries were unreachable.
for(let i=0;i<seqs.length;i++)for(let [a,b] of links)if(visited.has(a)||visited.has(b)){visited.add(a);visited.add(b)}
assert.equal(visited.size,seqs.length,'the Atlas does not reach every sequence')
for(let j=0;j<links.length;j++){
 let [a,b,op,input]=links[j]
 assert.equal(chooseIdentity([a],[b]),j)
 if(op>=0){
  assert(matches(input).has(a))
  assert(matches(transforms[op][3](input)).has(b))
 }
}
let hand=visibleHand().slice(0,4),list=transformChoices(hand)
let odd=list.find(x=>x.trans.target===5&&x.trans.op===0)
assert.deepEqual(odd.trans.out,[3,5,7])
assert.equal(odd.link,links.findIndex(l=>l[0]===6&&l[1]===5))
assert.equal(s.charges,4)
assert.deepEqual(odd,cast(odd.ids,odd.trans))
assert.equal(s.charges,3);assert.equal(s.casts,1);assert.equal(s.weaves,1)
assert.equal(s.bank,3);assert(s.indexSpent);assert(meta.links.includes(odd.link))
assert.equal(chooseIdentity([6],[5]),-1)
newGame(false,'',0,7);s=state;s.indexMode=false
assert.equal(match(visibleHand().slice(0,3)).fx.pierce,1)
newGame(false,'',2,7);s=state
assert.equal(match(visibleHand().slice(0,3)).fx.reflect,4)
s.relics=Object.keys(mathRelics);s.indexMode=false
let t=match(visibleHand().slice(2,5))
assert.equal(t.fx.heal,3);assert(t.notes.some(x=>x.includes('Right Angle')))
s.relics=Object.keys(relics);s.life=0;win()
assert.equal(s.gifts[0].type,'vitality')
newGame(false,'',0,7);s=state
for(let i=1;i<=6;i++){
 s.life=0;win();reward(1)
 if(i%2===0){
  // The floor decides which SLOT of the drawn trio, not which trial. Trials used
  // to be hard-mapped as floor/2-1; now the run draws three distinct ones and
  // the floor indexes that draw, so what is asserted is the slot.
  let id=s.event;assert.equal(id,s.trials[i/2-1])
  assert.equal(new Set(s.trials).size,3,'a run should draw three distinct trials')
  roadside(currentTrial()[3])
  assert(has(lessonsOfRoad[id][5]))
  let old=JSON.stringify(s);roadside(-1);assert.equal(JSON.stringify(s),old)
 }
 onward(0);assert.equal(s.floor,i+1);assert.equal(s.mode,'battle')
}
assert.equal(s.foe,s.boss);assert.equal(new Set(s.route).size,7)
s.life=0;win();assert.equal(s.mode,'won')
newGame();s=state;delete s.charges;delete s.fired;delete s.boss
migrate();adventurer(1);assert.equal(finalFloor(),5);assert.equal(s.charges,4)
let counts=new Set(),runs=0
// Over the catalogue, not 40. The loop body indexes seqs[i][2] and sweeps every
// index page, so a literal bound leaves the newest sequences — the ones most
// likely to have a bad term list — as the only ones never swept.
for(let i=0;i<seqs.length;i++){
 newGame(false,'',i%3,7);s=state
 for(let j=0;j<seqs[i][2].length;j++){
  useLens(i,j)
  for(let n=2;n<=5;n++){
   let cards=visibleHand().slice(0,n)
   for(let m of transformChoices(cards)){
    assert.deepEqual(m,castPreview(cards,m.trans))
    assert(m.trans.out.every(Number.isSafeInteger))
    counts.add(m.trans.op);runs++
   }
  }
 }
}
assert.equal(counts.size,12)
console.log({links:links.length,spells:visited.size,previews:runs,operations:counts.size})
let count=0
for(let i=0;i<100;i++){
 newGame(i%4===0,'',i%3,7)
 let s=state
 for(let j=0;j<120&&s.mode==='battle';j++){
  while(s.casts&&s.mode==='battle'){
   let pick=options()[0]
   if(s.charges&&s.hand.length>=2){
    let variants=transformChoices(visibleHand().slice(0,Math.min(2+i%4,s.hand.length)))
    if(variants.length)pick=variants[i%variants.length]
   }
   if(!pick)break
   if(pick.trans)count++
   assert.deepEqual(cast(pick.ids,pick.trans),pick)
   assert.equal(new Set([...s.used,...s.pile,...s.hand.map(c=>c.id)]).size,s.deck.length)
   assert(s.hand.length<=8)
   assert(Number.isFinite(s.life)&&Number.isFinite(s.hp))
  }
  if(s.mode==='battle')endTurn()
  if(s.mode==='reward'){
   reward(i%4)
   if(s.event!=null)roadside(i%4-1)
   if(s.hp<s.max-4)buy('rest')
   onward(i%s.paths.length)
  }
 }
 assert(['won','lost'].includes(s.mode))
}
console.log('100 randomized seven-floor runs passed, '+count+' transformed casts.')
`)
