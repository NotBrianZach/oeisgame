const assert=require('node:assert/strict')
const fs=require('node:fs')
const src=['engine','lessons','study','lens'].map(name=>fs.readFileSync('game/'+name+'.js','utf8')).join('\n')
eval(src+`
let capture='',chosen=[],modal={scrollTop:0}
const popup=(title,html)=>capture=title+html
const $=()=>({}),icon=()=>'',amounts=()=>'',btn=(cmd,label)=>'<button>'+label+'</button>'
const names=m=>m.hits.map(i=>seqs[i][0]).join(' + ')
const selected=()=>state.hand.filter(c=>chosen.includes(c.id))
newGame();state.indexMode=false
// Relative to the catalogue, not to a literal. The second of these was never a
// count — it asserts the A-numbers are unique, and writing it as 40 made adding a
// sequence look like it broke uniqueness. The lower bound is what still catches a
// catalogue that lost entries.
assert(seqs.length>=40,'the catalogue shrank: '+seqs.length)
assert.equal(lessons.length,seqs.length)
assert.equal(new Set(seqs.map(s=>s[1])).size,seqs.length,'two entries share an A-number')
let count=0
seqs.forEach(([name,id,a],i)=>{
 assert(matches(a.slice(0,2)).has(i),name)
 for(let j=0;j<a.length;j++){
  assert(a[j]>0&&Number.isInteger(a[j]))
  assert(reason(i,j))
  let visual=picture(i,j)
  if([6,7,9,11,20].includes(i))assert.equal((visual.match(/<circle/g)||[]).length,a[j])
  lesson(i,j)
  assert(!/NaN|undefined|Infinity/.test(capture),name+' '+j)
  count++
 }
 for(let k=0;k<10;k++){
  startQuiz(i)
  assert.equal(quiz.choices.length,4)
  assert(quiz.choices.includes(quiz.x))
 }
})
for(let mask=3;mask<128;mask++){
 chosen=state.hand.filter((_,k)=>mask>>k&1).map(c=>c.id)
 if(chosen.length<2)continue
 why();assert(!/NaN|undefined/.test(capture))
}
assert.equal(matches([2,1,6,3]).get(24),0)
assert(matches([1,1,2,5]).has(15))
assert(matches([1,1,2,5]).has(16))
assert.equal(reason(24,6),'13 − 7 = 6 was already visited. 13 + 7 = 20.')
assert.equal(seqs[17][2][5],7)
assert.equal(seqs[32][2][4],9)
assert(repeats(51,3,2),'2, 4 occurs more than once in the prime gaps')
assert(!repeats(6,0,3),'1, 4, 9 occurs once in the squares')
delete state.focus;delete state.focusUsed;delete state.tried
let opening=match(state.hand.filter(c=>[2,3,5].includes(c.v)))
assert.equal(opening.dmg,16)
assert.equal(opening.block,5)
borrow(12);borrow(24)
assert.equal(state.focus,24)
state.life=1
assert(cast([0,2]).hits.includes(24))
assert(state.focusUsed)
assert.equal(state.gifts[1].id,24)
assert.notEqual(state.alt,24)
reward(1);onward(0)
assert(active(24))
assert(!state.focusUsed)
assert.equal(state.tried,null)
borrow(19);assert(active(19))
console.log('Verified '+count+' lesson steps, diagrams, 400 quizzes, all opening selections, legacy saves and trial drafting.')
`)
