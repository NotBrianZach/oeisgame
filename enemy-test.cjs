const fs=require('node:fs'),assert=require('node:assert/strict')
eval(fs.readFileSync('game/engine.js','utf8')+`
function encounter(f){
 newGame()
 state.floor=isBoss(f)?5:2
 battle(f)
 state.hp=state.max=999;state.full=state.life=999
 state.deck=starter.map(([v,k],id)=>({v,k,id,p:1}))
 state.pile=state.deck.slice(7).map(c=>c.id)
 state.hand=state.deck.slice(0,7).map(c=>({...c,base:c.v}));state.indexMode=false
 return state
}
let s=encounter(1),base=intent()
assert(cast([0,1]).counter);assert.equal(intent(),base-3)
assert(!cast([2,3]).counter)
s=encounter(2);endTurn();endTurn();assert.equal(s.armor,9);assert.equal(threat().v,5)
s=encounter(2);assert(cast([0,1]).fx.shatter);assert.equal(s.armor,0)
s=encounter(3);endTurn();assert.equal(s.hand.length,5);endTurn();assert.equal(s.hand.length,7)
s=encounter(3);cast([0,1]);endTurn();assert.equal(s.hand.length,7)
s=encounter(4);endTurn();endTurn();assert.equal(threat().bonus,4);assert.equal(threat().v,6)
s=encounter(5);s.life=300;base=intent();assert(cast([0,1]).counter);assert.equal(s.armor,0);assert.equal(base-intent(),8)
s=encounter(6);assert(!counter([1,2]));assert(cast([2,4]).counter);assert.equal(s.armor,0);endTurn();assert.equal(s.armor,2);endTurn();assert.equal(s.armor,4)
s=encounter(7);s.life-=20;endTurn();assert.equal(s.life,982)
s=encounter(7);assert(cast([0,1,2]).counter);let hp=s.life;endTurn();assert.equal(s.life,hp)
s=encounter(8);assert(cast([0,1]).counter);assert(cast([2,4]).penalty>0)
s=encounter(9);assert(!counter([1,2,3],s.hand.slice(0,3)));assert(cast([1,2,3]).counter);endTurn();assert.equal(threat().bonus,1)
s=encounter(10);endTurn();assert.equal(s.casts,1);assert.equal(threat().v,3)
s=encounter(10);useLens(0,0);assert(cast([0,1]).counter);assert(indexAvailable());cast([2,3]);assert(!indexed());endTurn();assert.equal(s.casts,2)
s=encounter(11);assert(cast([0,1]).counter);assert.equal(s.burn,3);endTurn();assert.equal(threat().bonus,3);endTurn();assert.equal(threat().bonus,5)
for(let i=1;i<=11;i++){
 s=encounter(i)
 for(let t=0;t<10;t++){
  assert(Number.isFinite(intent()))
  for(let m of options().slice(0,4))assert(Number.isFinite(m.loss)&&m.loss>=0)
  endTurn()
 }
}
console.log('All eleven enemy rules, boss timing and counter resolution passed.')
`)
