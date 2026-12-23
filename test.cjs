const fs=require('node:fs')
const assert=require('node:assert/strict')
const script=fs.readFileSync('game/engine.js','utf8')
eval(script+`
newGame();state.indexMode=false
let s=state
let comb=(...vals)=>match(vals.map(v=>({v,p:1,k:0})))
assert.deepEqual(comb(2,5,3).hits,[0,1])
assert.deepEqual(comb(2,3).hits,[0,1,3])
assert.equal(comb(2,7,11),null)
assert.equal(comb(1,1,2,3,5,8,13).hits[0],0)
assert.equal(comb(1,1,1),null)
assert.deepEqual(comb(3,5,7).hits,[1,5])
assert.equal(cast([1,2,4]).dmg,16)
assert(modify(0,'double'))
assert.equal(cast([0,3,6]).dmg,14)
assert.equal(s.block,9)
assert.equal(endTurn(),0)
assert.equal(s.turn,2)
assert.equal(s.block,0)
assert.equal(s.hand.length,8) // Bonus draws from Powers of 2 cap at 8.
assert.equal(s.deck[0].v,1)
newGame(false,'ink')
s=state
for(let i=1;i<=4;i++){
 s.life=0;win()
 assert(s.gifts[0].id||s.gifts[0].type==='vitality')
 reward(0)
 if(s.shop)buy('shop')
 assert.equal(s.floor,i)
 // Elite is a property of the map node, not of the position in the list. The
 // rightmost column is where buildMap puts one, but a row can narrow and the
 // rightmost reachable node then be an ordinary battle, so ask the node.
 let next=s.paths.length-1,node=s.ahead[next]
 let projected=health(node.f,i+1,node.t==='elite')
 onward(next)
 assert.equal(s.full,projected)
 assert.equal(s.elite,node.t==='elite')
}
assert.equal(s.relics.length,12);assert.equal(new Set(s.relics).size,12)
assert.equal(s.max,44)
assert.equal(s.foe,s.boss);assert(isBoss(s.foe))
s.life=0;win();assert.equal(s.mode,'won')
newGame()
while(state.hp)endTurn()
assert.equal(state.mode,'lost')
for(let run=0;run<200;run++){
 newGame(run%2===0)
 let s=state
 for(let i=0;i<100&&s.mode==='battle';i++){
  while(s.casts&&s.mode==='battle'){
   if(Math.random()<.3&&s.hand.length)modify(s.hand[0].id,'shift')
   // Modulo the catalogue, not 40. A literal here never fails when the catalogue
   // grows — it silently stops dialling the lens past index 39, so the NEWEST
   // sequences become the only ones never exercised in Index mode, which is
   // exactly where a bad grow() or a non-integer term would show up.
   if(s.casts===cap())useLens(run%seqs.length,s.turn-1)
   let o=options()
   if(!o.length){if(s.redraw&&s.hand.length>=2){redraw([]);continue}break}
   let m=o[0]
   assert.deepEqual(m,match(visibleHand().filter(c=>m.ids.includes(c.id))))
   cast(m.ids)
   let ids=[...s.hand.map(c=>c.id),...s.pile,...s.used]
   assert.equal(ids.length,s.deck.length);assert.equal(new Set(ids).size,ids.length)
  }
  if(s.mode==='battle')endTurn()
  if(s.mode==='reward'){
   reward(run%4)
   let k=shuffle(Object.keys(prices))[0]
   buy(k,s.deck[0].id)
   onward(Math.floor(Math.random()*s.paths.length))
  }
 }
 assert(['lost','won'].includes(s.mode))
}
console.log('Sequence, battle, shop, route, relic exhaustion and 200 simulated run checks passed.')
`)
