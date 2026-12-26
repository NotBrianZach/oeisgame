// Unlocks: what a finished run leaves behind.
//
// The hazard here is not that an unlock fails to apply — that shows up the
// first time anyone plays. It is that an unlock applies when it should not, or
// that the sentence describing a gate stops matching the gate itself. The
// previous single unlock had its condition written twice, once to show the
// picker and once to print how to earn it, and nothing tied the two together.
const assert=require('node:assert')
const fs=require('node:fs')
const src=['game/engine.js','game/lessons.js'].map(f=>fs.readFileSync(f,'utf8')).join('\n')
const run=body=>eval(src+'\n'+body)

let pass=0
const ok=(name,fn)=>{fn();console.log('  ok  '+name);pass++}

console.log('unlocks and preparations')

run(`
const fresh=()=>{meta={wins:0,best:0,known:[],sound:false}}

// ---- the table -------------------------------------------------------
ok('every unlock is well formed and distinctly named',()=>{
 let ids=unlocks.map(u=>u[0]),names=unlocks.map(u=>u[1])
 assert.equal(new Set(ids).size,ids.length,'two unlocks share an id')
 assert.equal(new Set(names).size,names.length,'two unlocks share a name')
 for(const [id,name,desc,req,how] of unlocks){
  assert.ok(id&&name&&desc&&how,'unlock '+id+' has an empty field')
  assert.equal(typeof req,'function','unlock '+id+' has no requirement')
  assert.ok(how.length>6,'unlock '+id+' does not say how to earn it')
 }
})

ok('a fresh profile has unlocked nothing',()=>{
 fresh()
 assert.deepEqual(unlockIds(),[],'a new player should start with no preparations')
 assert.deepEqual(boonPool(3),[],'and no relic shelf')
})

ok('each unlock turns on at its own threshold and stays on',()=>{
 for(const [id,,,req] of unlocks){
  fresh()
  assert.equal(req(meta),false,id+' was already met on a fresh profile')
  // Walk both counters up and find where it flips, then confirm it never
  // flips back.
  let flipped=null
  for(let n=0;n<=12;n++){
   meta.wins=n;meta.best=Math.max(meta.best,n>=1?7:0)
   if(req(meta)&&flipped==null)flipped=n
   if(flipped!=null)assert.ok(req(meta),id+' switched back off at '+n+' wins')
  }
  assert.notEqual(flipped,null,id+' is unreachable within 12 wins')
 }
})

ok('the unlocks are ordered by how hard they are to reach',()=>{
 // The planner prints the FIRST unmet unlock as "next", so an out-of-order
 // table would advertise a far goal while a nearer one sat unmentioned.
 let firstMet=unlocks.map(([,,,req])=>{
  fresh()
  for(let n=0;n<=20;n++){meta.wins=n;meta.best=7;if(req(meta))return n}
  return 99
 })
 for(let i=1;i<firstMet.length;i++)
  assert.ok(firstMet[i]>=firstMet[i-1],'unlock '+unlocks[i][0]+' is easier than the one before it')
})

// ---- the relic shelf --------------------------------------------------
ok('the shelf opens at three, widens to six, then to everything',()=>{
 fresh();meta.best=3
 assert.equal(boonPool(3).length,3,'floor 3 should open exactly three relics')
 meta.best=6
 assert.equal(boonPool(3).length,6,'reaching floor 6 should widen it to six')
 meta.wins=4
 assert.equal(boonPool(3).length,relicPool(3).length,'four wins should open the whole shelf')
})

ok('the early preparations are earned by progress, not only by victory',()=>{
 // The loop has to pay a player who has never won. Dying repeatedly on floor 6
 // must still open the first two preparations.
 fresh();meta.best=6;meta.wins=0
 assert.ok(unlocked('relic')&&unlocked('shelf'),'deep runs without a win should still pay')
 assert.ok(!unlocked('card')&&!unlocked('pattern'),'but the later ones should wait for a win')
})

ok('clearing an ascension rung opens the whole shelf on its own',()=>{
 fresh();meta.best=7;meta.wins=0
 assert.ok(!unlocked('vault'),'no victories and no ladder should leave it shut')
 meta.ascension={1:1}
 assert.ok(unlocked('vault'),'a cleared rung should open it without four wins')
 meta.ascension={1:0}
 assert.ok(!unlocked('vault'),'merely unlocking the ladder should not be enough')
})

ok('the first shelf is the original three relics',()=>{
 fresh();meta.best=3
 assert.deepEqual(boonPool(3),['shift','prism','ink'])
})

ok('the shelf never offers a relic the complexity cannot teach',()=>{
 fresh();meta.best=3;meta.wins=99
 for(let t=0;t<=3;t++)
  for(const k of boonPool(t)){
   assert.ok(relics[k],'offered an unknown relic '+k)
   assert.ok((relicGrade[k]??0)<=t,'tier '+t+' was offered '+k)
  }
})

ok('a run honours a named relic but not an unteachable one',()=>{
 fresh()
 // The unlocks gate only the random draw, so an explicit grant works even with
 // nothing unlocked. test.cjs relies on this.
 newGame(false,'ink',0,7)
 assert.deepEqual(state.relics,['ink'],'an explicitly named relic should be granted')
 newGame(false,'kepler',0,7,'normal',false,{tier:0})
 assert.deepEqual(state.relics,[],'Elementary cannot be handed Kepler')
 newGame(false,'nonsense',0,7)
 assert.deepEqual(state.relics,[],'an unknown relic should be dropped, not pushed')
})

// ---- prepared cards ---------------------------------------------------
ok('every prepared card is distinct, and absent from the starting deck',()=>{
 let faces=new Set(starter.map(([v])=>v))
 let ids=preparedCards.map(c=>c[0])
 assert.equal(new Set(ids).size,ids.length,'two prepared cards share an id')
 let suits=new Set()
 for(const [id,name,desc,c] of preparedCards){
  assert.ok(id&&name&&desc,'prepared card '+id+' has an empty field')
  assert.ok(!faces.has(c.v),'prepared card '+id+' duplicates the starting face value '+c.v)
  assert.ok(c.k>=0&&c.k<3,'prepared card '+id+' has no valid suit')
  assert.ok(c.p>0,'prepared card '+id+' has no suit bonus')
  suits.add(c.k)
 }
 assert.equal(suits.size,3,'the prepared cards should cover all three suits')
})

ok('a prepared card joins the deck with a unique id',()=>{
 fresh()
 let plain=(newGame(false,'',0,7),state.deck.length)
 for(const [id,,,c] of preparedCards){
  newGame(false,'',0,7,'normal',false,{card:id})
  assert.equal(state.deck.length,plain+1,'card '+id+' did not join the deck')
  let added=state.deck.at(-1)
  assert.equal(added.v,c.v);assert.equal(added.k,c.k);assert.equal(added.p,c.p)
  let ids=state.deck.map(x=>x.id)
  assert.equal(new Set(ids).size,ids.length,'card '+id+' collided with an existing id')
 }
})

ok('an unknown or absent card leaves the deck alone',()=>{
 fresh()
 newGame(false,'',0,7)
 let plain=state.deck.length
 for(const bad of ['','nonsense',null,undefined,0]){
  newGame(false,'',0,7,'normal',false,{card:bad})
  assert.equal(state.deck.length,plain,'card '+JSON.stringify(bad)+' changed the deck')
 }
})

// ---- the ninth sequence -----------------------------------------------
ok('the extra sequence is equipped, and only when it is legal',()=>{
 fresh()
 newGame(false,'',0,7,'normal',false,{tier:3})
 let base=state.patterns.slice()
 assert.equal(base.length,8)
 let outside=draftPool(3).find(i=>!base.includes(i))
 newGame(false,'',0,7,'normal',false,{tier:3,extra:outside})
 assert.equal(state.patterns.length,9,'the ninth sequence was not equipped')
 assert.ok(state.patterns.includes(outside))
 // Already equipped: a no-op rather than a duplicate.
 newGame(false,'',0,7,'normal',false,{tier:3,extra:base[0]})
 assert.equal(state.patterns.length,8,'an already-equipped sequence should not be added twice')
 assert.equal(new Set(state.patterns).size,state.patterns.length)
})

ok('a sequence outside the complexity is refused',()=>{
 fresh()
 let high=seqs.map((_,i)=>i).find(i=>seqGrade[i]===3)
 assert.ok(high!=null,'the catalogue should have a Doctorate-only sequence')
 newGame(false,'',0,7,'normal',false,{tier:0,extra:high})
 assert.ok(!state.patterns.includes(high),'Elementary was handed a Doctorate sequence')
 assert.equal(state.patterns.length,8)
})

ok('a nonsense extra sequence is ignored',()=>{
 fresh()
 for(const bad of [-1,999,null,'three',1.5]){
  newGame(false,'',0,7,'normal',false,{tier:2,extra:bad})
  assert.equal(state.patterns.length,8,'extra '+JSON.stringify(bad)+' changed the loadout')
 }
})

// ---- the random draw --------------------------------------------------
const deal=(seed,tier=3,job=0,over={})=>{newGame(false,'',job,7,'normal',false,{tier,seed,prepare:true,...over});return state}
const full=()=>{fresh();meta.best=7;meta.wins=4}

ok('a run is dealt only what the profile has unlocked',()=>{
 fresh();let s=deal(5)
 assert.deepEqual(s.prepared,{relic:null,card:null,extra:null})
 assert.deepEqual([s.relics.length,s.deck.length,s.patterns.length],[0,starter.length,8])
 meta.best=3;s=deal(5)
 assert.deepEqual([s.relics.length,s.deck.length,s.patterns.length],[1,starter.length,8])
 meta.wins=1;s=deal(5)
 assert.deepEqual([s.relics.length,s.deck.length,s.patterns.length],[1,starter.length+1,8])
 meta.wins=2;s=deal(5)
 assert.deepEqual([s.relics.length,s.deck.length,s.patterns.length],[1,starter.length+1,9])
})

ok('a caller cannot choose what a prepared run is dealt',()=>{
 full();let plain=JSON.stringify(deal(5).prepared)
 for(const [id] of preparedCards)assert.equal(JSON.stringify(deal(5,3,0,{card:id,extra:9}).prepared),plain)
})

ok('every draw is legal, and everything in the pool turns up',()=>{
 full()
 for(let t=0;t<=3;t++)for(const j of jobPool(t)){
  let got=[new Set(),new Set(),new Set()],spare
  for(let seed=1;seed<=600;seed++){
   let s=deal(seed,t,j),p=s.prepared
   let base=loadout(t,j,null);spare=draftPool(t,j,null).filter(i=>!base.includes(i))
   assert.deepEqual(s.relics,[p.relic]);assert.ok(boonPool(t).includes(p.relic))
   assert.deepEqual(s.patterns,p.extra==null?base:[...base,p.extra])
   assert.equal(new Set(s.deck.map(c=>c.id)).size,s.deck.length)
   got[0].add(p.relic);got[1].add(p.card);if(p.extra!=null)got[2].add(p.extra)
  }
  assert.deepEqual(got.map(g=>g.size),[boonPool(t).length,preparedCards.length,spare.length],'tier '+t+' scholar '+j)
 }
})

ok('an unseeded run varies, and a seeded one repeats',()=>{
 full()
 assert.ok(new Set(Array.from({length:40},()=>JSON.stringify(deal(0).prepared))).size>5)
 assert.deepEqual(deal(77).prepared,deal(77).prepared)
})

ok('unlocks do not change a seeded boss, map or trials',()=>{
 // fresh() each time: a boss met on the last run is replaced, seeded or not.
 const climb=(best,wins,prepare)=>{
  fresh();meta.best=best;meta.wins=wins;deal(4242,3,0,{prepare})
  // A nineteenth card costs every shuffle one more draw, so only a run without
  // one can be held to the same stream position.
  return JSON.stringify([state.boss,state.map,state.trials,wins?null:state.rng])
 }
 for(const [best,wins] of [[0,0],[3,0],[7,0],[7,1],[7,2],[7,4]])
  assert.equal(climb(best,wins,true),climb(best,wins,false),'the draw moved the main stream at '+best+' / '+wins)
 assert.equal(climb(7,0,true),climb(0,0,true))
})

ok('a lesson draws its extra sequence from the lesson',()=>{
 full();let lesson=[0,1,2,3,4,5,6,7,8,9]
 for(let seed=1;seed<40;seed++)assert.ok([8,9].includes(deal(seed,3,0,{lesson}).prepared.extra))
 assert.equal(deal(1,3,0,{lesson:lesson.slice(0,8)}).prepared.extra,null)
})

// ---- reporting --------------------------------------------------------
ok('a run records what was unlocked when it began',()=>{
 fresh();meta.best=3
 newGame(false,'',0,7)
 assert.deepEqual(state.had,['relic'],'the run should remember the shelf was open')
 fresh()
 newGame(false,'',0,7)
 assert.deepEqual(state.had,[],'a fresh profile starts a run with nothing open')
})

ok('a victory that crosses a threshold is visible as a difference',()=>{
 // This is what the end-of-run screen diffs. A profile that has reached floor 7
 // without winning already holds both progress preparations, so the first
 // victory opens the prepared card — the first gate that counts wins.
 fresh();meta.best=7
 newGame(false,'',0,7,'normal',false,{})
 let had=state.had.slice()
 assert.deepEqual(had,['relic','shelf'],'deep runs should already have paid the progress gates')
 state.floor=7;state.life=0;win()
 let now=unlockIds()
 assert.ok(now.length>had.length,'the first victory should open something')
 assert.ok(now.includes('card')&&!had.includes('card'),'it should be the prepared card')
})

ok('a save from before unlocks existed reports nothing as newly opened',()=>{
 fresh();meta.wins=9
 newGame(false,'',0,7)
 delete state.had
 migrate()
 assert.deepEqual(state.had,unlockIds(),'an old save should claim no new unlocks')
})

ok('existing victories count, so a returning player is not reset',()=>{
 // meta.wins and meta.best both predate all of this, which is the reason they
 // are the counters.
 fresh();meta.wins=4;meta.best=7
 assert.deepEqual(unlockIds(),unlocks.map(u=>u[0]),
  'four banked wins and a clear should open every preparation at once')
})
`)

console.log('Unlocks verified · '+pass+' checks · thresholds, widening shelf, prepared cards, ninth sequence, random draw')
