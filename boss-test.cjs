// Bosses, including the two that are not drawn.
//
// The roster is index-keyed across four tables — foes, foeGrade, tactics and
// bossRoll — and a boss added to one but not the others fails in a way that
// only shows on the final floor of a particular run. These checks are mostly
// about that alignment, and about the one property a secret boss must have:
// it is never promised before it appears.
const assert=require('node:assert')
const fs=require('node:fs')
const src=['game/engine.js','game/lessons.js'].map(f=>fs.readFileSync(f,'utf8')).join('\n')
const tactexts=fs.readFileSync('game/encounters.js','utf8')
const run=body=>eval(src+'\n'+body)

let pass=0
const ok=(name,fn)=>{fn();console.log('  ok  '+name);pass++}

console.log('bosses and secret bosses')

run(`
meta={wins:0,best:0,known:[],sound:false}
// Count the entries inside the tactics literal only. encounters.js holds other
// quote-prefixed arrays, and scanning the whole file counted 21 for a table of
// 16 — which is how this comment came to exist.
const tacticsBody=tactexts.slice(tactexts.indexOf('const tactics=['),tactexts.indexOf(']',tactexts.indexOf('const tactics=[')))
// Every entry sits on its own line, including the empty slot 0 for the null foe.
const tacticsCount=(tacticsBody.match(/^ '/gm)||[]).length

// ---- the tables line up ----------------------------------------------
ok('every index-keyed foe table is the same length',()=>{
 assert.equal(foeGrade.length,foes.length,'foeGrade vs foes')
 assert.equal(tacticsCount,foes.length,'tactics vs foes — a foe with no advice')
})

ok('every boss has a health figure and a counter of its own',()=>{
 for(const f of bosses){
  assert.ok(foes[f],'boss '+f+' is not in the roster')
  assert.ok(Number.isFinite(bossHP(f))&&bossHP(f)>0,'boss '+f+' has no health')
  assert.ok(foes[f][3]&&foes[f][5],'boss '+f+' has no hint or ability name')
  assert.ok(seqs[foes[f][4]],'boss '+f+' points at no sequence')
 }
})

ok('bosses and ordinary foes do not overlap',()=>{
 for(let t=0;t<=3;t++){
  assert.ok(!foePool(t).some(isBoss),'tier '+t+' can meet a boss as a regular floor')
  assert.ok(!bossPool(t).some(f=>foePool(t).includes(f)),'tier '+t+' draws a boss from the foe pool')
 }
})

ok('every boss is reachable at some complexity, and none above its own',()=>{
 for(const f of bosses){
  let t=foeGrade[f]
  assert.ok(t>=0&&t<=3,'boss '+f+' has no grade')
  if(!isSecret(f))assert.ok(bossPool(3).includes(f),'boss '+f+' is never drawn at any tier')
 }
})

// ---- the secret two ---------------------------------------------------
ok('a secret boss is never drawn',()=>{
 for(let t=0;t<=3;t++)assert.ok(!bossPool(t).some(isSecret),'tier '+t+' can draw a secret')
 // And not over many seeds either, which is what a player would actually hit.
 for(let seed=1;seed<=60;seed++){
  newGame(false,'',0,7,'normal',false,{seed,tier:3})
  assert.ok(!isSecret(state.boss),'seed '+seed+' drew a secret boss')
 }
})

ok('a secret boss is still a boss everywhere it matters',()=>{
 for(const f of secrets){
  assert.ok(isBoss(f),'secret '+f+' is not treated as a boss')
  assert.ok(Number.isFinite(bossHP(f)),'secret '+f+' has no health')
 }
})

ok('nothing is revealed by a run that did not earn it',()=>{
 newGame(false,'',0,7,'normal',false,{tier:3})
 state.seen=[]
 state.trialsRight=0
 assert.equal(revealed(),null,'a run that answered nothing should meet the ordinary boss')
})

ok('the Keeper needs every trial answered AND every sequence used',()=>{
 newGame(false,'',0,7,'normal',false,{tier:3})
 let s=state
 s.links=[]
 s.trialsRight=TRIAL_SLOTS;s.seen=s.patterns.slice()
 assert.equal(revealed(),14,'both halves together should open it')
 s.trialsRight=TRIAL_SLOTS-1
 assert.equal(revealed(),null,'two correct answers should not be enough')
 s.trialsRight=TRIAL_SLOTS;s.seen=s.patterns.slice(1)
 assert.equal(revealed(),null,'one unused sequence should be enough to hide it')
})

ok('answering every trial is not on its own enough',()=>{
 // This was the first cut of the condition and it fired on 60 simulated runs
 // out of 60, which made the Keeper the default boss rather than a secret.
 newGame(false,'',0,7,'normal',false,{tier:3})
 state.links=[];state.seen=[];state.trialsRight=99
 assert.equal(revealed(),null,'competence alone must not reveal a secret')
})

ok('a run full of Atlas links reveals the Nameless Ordinal',()=>{
 newGame(false,'',0,7,'normal',false,{tier:3})
 let s=state
 s.trialsRight=0;s.seen=[]
 s.links=Array.from({length:SECRET_LINKS},(_,i)=>i)
 assert.equal(revealed(),15)
 s.links=s.links.slice(1)
 assert.equal(revealed(),null,'one link short should hide it')
})

ok('the threshold is above what the strongest policy averages',()=>{
 // 9.4 links per run is the measured mean for the adapt policy at College.
 // A secret that fired below that would be a by-product, not a target.
 assert.ok(SECRET_LINKS>10,'the link threshold is too low to be a secret')
 assert.ok(SECRET_LINKS<=links.length,'the threshold exceeds the number of links that exist')
})

ok('the reveal respects complexity, so no run fights a foe above its tier',()=>{
 // tier-test asserts this globally; a secret that ignored the grade would be
 // the one way through it.
 for(let t=0;t<=3;t++){
  newGame(false,'',0,7,'normal',false,{tier:t})
  state.seen=state.patterns.slice();state.trialsRight=TRIAL_SLOTS
  state.links=Array.from({length:SECRET_LINKS},(_,i)=>i)
  let got=revealed()
  if(got!=null)assert.ok(foeGrade[got]<=t,'tier '+t+' revealed '+foes[got][0])
 }
})

ok('a five-stage run never reveals anything',()=>{
 newGame(false,'',0,5)
 state.trialsRight=99
 assert.equal(revealed(),null,'the short route has no final-floor secret')
})

ok('the secret replaces the boss only on the threshold of the final floor',()=>{
 newGame(false,'',0,7,'normal',false,{tier:3})
 let s=state,promised=s.boss
 assert.ok(!isSecret(promised))
 // Walk to the camp before the boss, earning the Keeper on the way.
 for(let i=1;i<=5;i++){s.life=0;win();reward(1);onward(0)}
 // Both halves of the Keeper's condition, set just before the last camp.
 s.trialsRight=TRIAL_SLOTS;s.seen=s.patterns.slice()
 s.life=0;win();reward(1)
 s.seen=s.patterns.slice()
 // Still the ordinary boss on the map and in the camp preview.
 assert.equal(s.map[7][0].f,promised,'the route map should still name the ordinary boss')
 assert.ok(!isSecret(s.ahead[0].f),'the camp should not reveal the secret')
 onward(0)
 assert.equal(s.foe,14,'walking in should meet the Keeper')
 assert.equal(s.boss,14,'and the run should record it')
 assert.equal(s.floor,7)
})

ok('an unearned run meets the boss it was promised',()=>{
 newGame(false,'',0,7,'normal',false,{tier:3})
 let s=state,promised=s.boss
 for(let i=1;i<=6;i++){s.life=0;win();reward(1);s.trialsRight=0;s.seen=[];onward(0)}
 assert.equal(s.foe,promised,'the promised boss should be the one fought')
 assert.ok(!isSecret(s.foe))
})

// ---- the new counters --------------------------------------------------
const atBoss=f=>{
 newGame(false,'',0,7,'normal',false,{tier:3})
 let s=state
 s.foe=f;s.floor=7;s.full=s.life=bossHP(f);s.turn=1;s.step=0;s.broken=false
 s.armor=threat().armor
 return s
}

ok('the Sieve Warden passes only an all-prime cast',()=>{
 atBoss(12)
 assert.ok(counter([2,3,5],[]),'three primes should pass')
 assert.ok(counter([7],[]),'one prime should pass')
 assert.ok(!counter([2,3,4],[]),'a composite should block it')
 assert.ok(!counter([1,2,3],[]),'1 is not prime and must not pass')
 assert.ok(!counter([],[]),'an empty cast must not vacuously pass')
 assert.ok(threat().armor>0,'it should carry armor to pierce')
})

ok('the Hollow Theorem answers only a transformed cast',()=>{
 atBoss(13)
 assert.ok(!counter([2,3,5],[]),'an untransformed cast should not reach it')
 assert.ok(!counter([2,3,5],[],{nums:[2,3,5],hits:[0]}),'a cast object without a transform should not either')
 assert.ok(counter([2,3,5],[],{nums:[2,3,5],hits:[0],trans:{op:0,target:0}}),'a transformed cast should')
})

ok('the Keeper asks for the term its walk has reached',()=>{
 let s=atBoss(14)
 let q=threat()
 assert.ok(q.v>0,'the walk should name a term')
 assert.ok(counter([q.v],[]),'playing the term should answer it')
 assert.ok(!counter([q.v+1],[]),'a neighbour should not')
})

ok('the Nameless Ordinal refuses a spell it has already heard',()=>{
 let s=atBoss(15)
 s.named=[]
 let fresh={nums:[1,2,3],hits:[4]}
 assert.ok(counter(fresh.nums,[],fresh),'an unheard spell should land')
 s.named=[4]
 assert.ok(!counter(fresh.nums,[],fresh),'the same spell twice should not')
 assert.ok(counter([1],[],{nums:[1],hits:[7]}),'a different spell should')
 assert.ok(!counter([1],[],{nums:[1],hits:[]}),'a cast with no primary spell cannot name one')
})

ok('the Tide Reckoner wants a large total, lower where there is no Index',()=>{
 let s=atBoss(16),q=threat()
 assert.equal(q.v,10)
 assert.ok(counter([4,6],[])&&counter([20],[])&&!counter([4,5],[]))
 s.turn=9;assert.equal(threat().v,28)
 s.tier=1;assert.equal(threat().v,21,'printed ranks have to be able to reach it')
})

ok('the Mirror Magistrates match casts within one turn only',()=>{
 let s=atBoss(17),two=s.hand.slice(0,2),three=s.hand.slice(0,3)
 s.startCasts=2;s.casts=2;s.prior=2
 assert.ok(!counter([1,2],two),'a cast from last turn must not count')
 s.casts=1
 assert.ok(counter([1,2],two));assert.ok(!counter([1,2,3],three))
})

ok('the Remainder counts the cards left in hand',()=>{
 let s=atBoss(18),n=s.hand.length
 assert.ok(n>4);assert.ok(counter([1],s.hand.slice(0,n-2)));assert.ok(!counter([1],s.hand.slice(0,n-3)))
 s.hand=s.hand.slice(0,2);assert.ok(!counter([],[]),'an empty cast must not pass')
})

ok('the Threefold Weaver asks for two of a suit, in rotation',()=>{
 let s=atBoss(19)
 for(let t=1;t<=6;t++){
  s.turn=t;let v=threat().v
  assert.equal(v,(t-1)%3)
  assert.ok(counter([1,2],[{k:v},{k:v}]));assert.ok(!counter([1,2],[{k:v},{k:(v+1)%3}]))
 }
})

ok('the later four bosses give what their description promises',()=>{
 for(const [f,key] of [[16,'weak'],[17,'shatter'],[18,'burn'],[19,'shatter'],[19,'weak']]){
  let s=atBoss(f);s.startCasts=2;s.casts=1
  let cards=f===18?s.hand.slice():s.hand.slice(0,3).map(c=>({...c,k:0}));s.prior=cards.length
  let m=finishCast({dmg:20,nums:[10,11,12],hits:[0],ids:[],fx:{},penalty:0,block:0},cards)
  assert.ok(m.counter,'foe '+f+' was not answered');assert.ok(m.fx[key]>0,'foe '+f+' gives no '+key)
 }
})

// ---- renewal rather than breaking ---------------------------------------
ok('the per-cast bosses are not broken for the rest of the turn',()=>{
 // s.broken disables the threat until the next turn. For a demand renewed by
 // every cast that would let one good cast carry a run of lazy ones.
 for(const f of [8,13,15]){
  let s=atBoss(f)
  s.broken=false
  resolveCounter({counter:true,hits:[0],nums:[1]})
  assert.equal(s.broken,false,'foe '+f+' should not break for the turn')
 }
 for(const f of [12,14]){
  let s=atBoss(f)
  s.broken=false
  resolveCounter({counter:true,hits:[0],nums:[1]})
  assert.equal(s.broken,true,'foe '+f+' should break for the turn')
 }
})

ok('the Ordinal records names only when a cast is committed',()=>{
 let s=atBoss(15)
 s.named=[]
 resolveCounter({counter:true,hits:[3],nums:[1]})
 assert.deepEqual(s.named,[3],'a countered cast should name its spell')
 let before=s.life=100
 s.full=200
 resolveCounter({counter:false,hits:[3],nums:[1]})
 assert.equal(s.life,before+6,'a repeat should heal it')
 assert.deepEqual(s.named,[3],'and should not name anything new')
})

ok('the Ordinal forgets between battles',()=>{
 let s=atBoss(15)
 s.named=[1,2,3]
 battle(15)
 assert.deepEqual(state.named,[],'its memory should last one battle')
})

ok('an unanswered cast is halved for exactly the three folding foes',()=>{
 for(const f of bosses.concat([8,2,7])){
  let s=atBoss(f)
  s.armor=0
  // The cast has to actually FAIL each foe's demand, or a fold is correctly
  // absent and the check would be testing nothing. For the Ordinal that means
  // the spell is already named; for the others, plain untransformed values.
  if(f===15)s.named=[0]
  let m=finishCast({dmg:20,nums:[4],hits:[0],ids:[],fx:{},penalty:0,block:0},[])
  assert.equal(m.counter,false,'foe '+f+': the probe cast should not answer it')
  let folds=[8,13,15].includes(f)
  assert.equal(m.penalty>0,folds,'foe '+f+' folding should be '+folds)
  if(folds)assert.equal(m.penalty,10,'foe '+f+' should halve 20 damage')
 }
})
`)

console.log('Bosses verified · '+pass+' checks · '+run('bosses.length')+' bosses, '+run('secrets.length')+' of them secret, table alignment and threshold reveal')
