const assert=require('node:assert/strict'),fs=require('node:fs')
eval(['engine','guide','melody'].map(f=>fs.readFileSync('dist/'+f+'.js','utf8')).join('\n')+`
newGame(false,'',1,7)
const four=visibleHand().slice(0,4)
assert.deepEqual(four.map(c=>c.v),[1,4,9,16])
const straight=match(four)
assert.deepEqual([straight.dmg,straight.block,straight.fx.reflect],[10,17,7])
const ways=transformChoices(four).filter(m=>m.trans.op===0)
const primeGap=ways.find(x=>x.hits[0]===1)
assert.deepEqual([primeGap.loss,primeGap.block,predictedLoss(primeGap)],[20,2,6])
const odd=ways.find(x=>x.hits[0]===5)
assert.deepEqual([odd.loss,odd.block,odd.fx.bank,odd.fx.draw,odd.fx.reflect,predictedLoss(odd)],[13,9,3,3,6,0])
assert(castMusic.explain(odd).includes('3 · 5 · 7'))
assert(castMusic.explain(straight).includes('1 · 4 · 1 · 8'))
cast(odd.ids,odd.trans)
assert.equal(state.hand.length,6)
assert(options().some(x=>x.nums.join()==='5,7'&&x.hits.includes(1)&&x.hits.includes(5)))
endTurn()
assert.equal(state.life,25);assert.equal(state.hp,44)
newGame(false,'',0,7)
state.indexMode=false
state.relics=['pythagoras','pascal']
const right=match(state.hand.slice(2,5))
assert.equal(right.fx.heal,3)
assert.equal(match([state.hand[1],state.hand[2],state.hand[4]]).fx.draw,2)
useLens(18,5)
assert.deepEqual(visibleHand().slice(0,3).map(c=>c.v),[120,720,5040])
assert.equal(folios.length,11)
let pageText
function btn(id,t){return id+' '+t}
function portrait(n){return foes[n][0]}
function badgeHero(i){return scholars[i][0]}
function popup(title,body){pageText=title+body}
for(let i=0;i<=folios.length;i++){
 fieldManual(i);assert(!pageText.includes('undefined'))
}
for(let i=1;i<=11;i++){
 state.foe=i;fieldManual(0)
 let j=+pageText.match(/manual:([0-9]+)/)[1];fieldManual(j)
 assert(pageText.includes(foes[i][0]),foes[i][0])
}
console.log('Field guide verified · opening lines, relic examples, music, all eleven chapters and opponent shortcuts')
`)
