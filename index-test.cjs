const fs=require('node:fs'),assert=require('node:assert/strict')
eval(['engine','lessons','study','lens'].map(f=>fs.readFileSync('game/'+f+'.js','utf8')).join('\n')+`
newGame()
let total=0,high=0,triggers=new Set()
assert.equal(abilities.length,seqs.length)
for(let i=0;i<seqs.length;i++){
 let a=seqs[i][2]
 for(let j=0;j<a.length-2;j++){
  newGame()
  assert(useLens(i,j))
  let cards=visibleHand().slice(0,3)
  assert.deepEqual(cards.map(c=>c.v),a.slice(j,j+3))
  let m=match(cards)
  assert(m.hits.includes(i))
  assert.equal(handMatches(cards).get(i),j)
  assert(Object.keys(m.fx).length)
  let before=state.life,original=JSON.stringify(state.deck)
  const result=cast(m.ids)
  assert.deepEqual(result,m);assert.equal(state.life,before-m.loss)
  assert.equal(JSON.stringify(state.deck),original)
  assert(!indexed());assert(!useLens(i,j))
  assert(state.hand.length<=8)
  if(Math.max(...m.nums)>48)high++
  total++;triggers.add(i)
  assert.equal(new Set([...state.used,...state.pile,...state.hand.map(c=>c.id)]).size,18)
 }
}
console.log({total,high,effects:triggers.size})
function play(i,j=0){
 newGame();state.armor=5;state.life=state.full=100;useLens(i,j);return cast([0,1,2])
}
let m=play(0,10);assert.equal(state.echo,3);assert.equal(state.indexSpent,true)
assert.equal(play(1,8).loss,state.full-state.life);assert.equal(state.armor,5)
play(30,9);assert.equal(state.armor,0)
play(24,1);assert(state.hand.some(c=>c.id===0))
play(6,5);let h=state.life;endTurn();assert.equal(state.life,h-5)
play(19,4);assert.equal(state.burn,4)
state.life=4;state.block=0;endTurn();assert.equal(state.hp,44);assert.equal(state.mode,'reward')
play(7,7);endTurn();assert.equal(state.block,4)
play(18,5);assert.equal(state.redraw,2)
assert(useLens(18,1)===false)
endTurn();assert(indexed())
console.log('Effect and timing checks passed')
`)
