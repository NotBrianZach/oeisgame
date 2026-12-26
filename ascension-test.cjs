// Ascension: the ladder above Master.
//
// What this pins down is the SHAPE of the ladder rather than any particular
// rung's numbers, because the numbers are balance and will move. The shape is
// what breaks silently: a rung that forgets to be harder than the one below it,
// a clamp that lets a save ask for rung 14 on a fresh profile, or a flag that
// leaks into a run that is not ascending at all.
const assert=require('node:assert')
const fs=require('node:fs')
const src=['game/engine.js','game/lessons.js'].map(f=>fs.readFileSync(f,'utf8')).join('\n')
const run=body=>eval(src+'\n'+body)

let pass=0
const ok=(name,fn)=>{fn();console.log('  ok  '+name);pass++}

console.log('ascension ladder')

run(`
// ---- the table itself -------------------------------------------------
ok('the ladder is exactly ASC_MAX rungs plus the unused zero slot',()=>{
 assert.equal(ascents.length,ASC_MAX+1)
 assert.equal(ascents[0],null,'slot 0 is reserved so a rung number indexes itself')
 for(let n=1;n<=ASC_MAX;n++){
  assert.ok(ascents[n],'rung '+n+' exists')
  assert.equal(typeof ascents[n][0],'string','rung '+n+' has a name')
  assert.ok(ascents[n][1].length>12,'rung '+n+' says what it does')
  assert.equal(typeof ascents[n][2],'object','rung '+n+' carries a delta object')
 }
})

ok('every rung is named distinctly, so a loss can be attributed',()=>{
 let names=ascents.slice(1).map(a=>a[0])
 assert.equal(new Set(names).size,names.length)
})

ok('every delta key is one the engine actually reads',()=>{
 // A typo'd key is the quiet failure this whole table invites: it validates,
 // it sums, and it changes nothing. Pin the vocabulary.
 const known=['elite','hp','bossHp','life','gold','atk','tax','press','price','charge','gifts']
 for(let n=1;n<=ASC_MAX;n++)
  for(const k of Object.keys(ascents[n][2]))
   assert.ok(known.includes(k),'rung '+n+' uses unknown key '+k)
})

ok('every flag is one the engine actually branches on',()=>{
 const known=['early','allElite','grim','rage']
 for(let n=1;n<=ASC_MAX;n++){
  let flag=ascents[n][3]
  if(flag!==undefined)assert.ok(known.includes(flag),'rung '+n+' uses unknown flag '+flag)
 }
})

ok('a rung moves at least one thing',()=>{
 for(let n=1;n<=ASC_MAX;n++)
  assert.ok(Object.keys(ascents[n][2]).length||ascents[n][3],'rung '+n+' changes nothing')
})

// ---- accumulation -----------------------------------------------------
ok('ascSum accumulates the prefix and never looks past ASC_MAX',()=>{
 assert.equal(ascSum('atk',0),0,'rung 0 is the game as it was')
 const keys=['elite','hp','bossHp','life','gold','atk','tax','press','price','charge','gifts']
 for(const k of keys){
  let prev=ascSum(k,0)
  for(let n=1;n<=ASC_MAX;n++){
   let now=ascSum(k,n)
   // Monotonic in the direction the field means: 'life' and 'gold' and 'charge'
   // take away, everything else piles on.
   if(['life','gold','charge'].includes(k))assert.ok(now<=prev,k+' rose at rung '+n)
   else assert.ok(now>=prev,k+' fell at rung '+n)
   prev=now
  }
  assert.equal(ascSum(k,ASC_MAX+50),ascSum(k,ASC_MAX),k+' kept climbing past the top')
 }
})

ok('the ladder is strictly harder end to end, not merely non-decreasing',()=>{
 // Non-decreasing per field would be satisfied by a table of twenty empty
 // rungs. Assert the ends actually differ.
 let moved=['elite','hp','bossHp','life','gold','atk','tax','press','price','charge','gifts']
  .filter(k=>ascSum(k,ASC_MAX)!==0)
 assert.ok(moved.length>=8,'only '+moved.length+' fields ever move')
})

ok('ascHas reports a flag from its rung upward and never below it',()=>{
 for(let n=1;n<=ASC_MAX;n++){
  let flag=ascents[n][3]
  if(!flag)continue
  assert.ok(!ascHas(flag,n-1),flag+' leaked below rung '+n)
  assert.ok(ascHas(flag,n),flag+' missing at its own rung '+n)
  assert.ok(ascHas(flag,ASC_MAX),flag+' lost by the top')
 }
})

ok('nothing applies at rung 0, which is every run before ascension existed',()=>{
 for(const k of ['elite','hp','bossHp','life','gold','atk','tax','press','price','charge','gifts'])
  assert.equal(ascSum(k,0),0)
 for(const f of ['early','allElite','grim','rage'])assert.equal(ascHas(f,0),false)
})

// ---- unlocking --------------------------------------------------------
ok('the ladder is locked until a scholar wins on Master',()=>{
 meta.ascension=undefined
 for(let job=0;job<scholars.length;job++){
  assert.equal(ascUnlocked(job),false,'scholar '+job+' started unlocked')
  assert.equal(ascCap(job),0,'scholar '+job+' can pick a rung while locked')
 }
})

ok('absence and zero are different states',()=>{
 meta.ascension=undefined
 assert.equal(ascUnlocked(0),false,'absent should read as locked')
 meta.ascension={0:0}
 assert.equal(ascUnlocked(0),true,'a cleared-none record should read as unlocked')
 assert.equal(ascCap(0),1,'unlocking opens exactly rung 1')
})

ok('each scholar climbs their own ladder',()=>{
 meta.ascension={1:9}
 assert.equal(ascCap(1),10,'the Analyst should reach one above their best')
 assert.equal(ascCap(0),0,'the Arithmetician should not inherit it')
 assert.equal(ascCap(2),0,'the Geometer should not inherit it')
})

ok('the cap never exceeds the top of the ladder',()=>{
 meta.ascension={0:ASC_MAX}
 assert.equal(ascCap(0),ASC_MAX)
})

// ---- what a run does with it ------------------------------------------
ok('a run clamps the requested rung to what the scholar unlocked',()=>{
 meta.ascension={0:3}
 newGame(false,'',0,7,'master',false,{asc:17})
 assert.equal(state.asc,4,'rung 17 should clamp to the cap of 4')
 newGame(false,'',0,7,'master',false,{asc:2})
 assert.equal(state.asc,2,'a rung inside the cap should be honoured')
 newGame(false,'',0,7,'master',false,{asc:-5})
 assert.equal(state.asc,0,'a negative rung should floor at 0')
 newGame(false,'',0,7,'master',false,{asc:2.7})
 assert.equal(state.asc,2,'a fractional rung should truncate')
})

ok('a scholar who has not unlocked the ladder cannot start on it',()=>{
 meta.ascension={0:9}
 newGame(false,'',2,7,'master',false,{asc:9})
 assert.equal(state.asc,0,'the Geometer should be held at 0')
})

ok('an ascending run is forced to Master whatever mode was asked for',()=>{
 meta.ascension={0:5}
 for(const asked of ['study','normal','hard','master']){
  newGame(false,'',0,7,asked,false,{asc:3})
  assert.equal(state.journey.mode,'master','rung 3 on '+asked+' should become Master')
 }
})

ok('rung 0 leaves every mode exactly as it was',()=>{
 meta.ascension={0:5}
 for(const asked of ['study','normal','hard','master']){
  newGame(false,'',0,7,asked,false,{asc:0})
  assert.equal(state.journey.mode,asked)
 }
})

ok('a rung costs health and gold at the start',()=>{
 meta.ascension={0:ASC_MAX}
 newGame(false,'',0,7,'master',false,{asc:0})
 let base={hp:state.hp,gold:state.gold}
 newGame(false,'',0,7,'master',false,{asc:ASC_MAX})
 assert.ok(state.hp<base.hp,'the top rung should start thinner')
 assert.ok(state.gold<base.gold,'the top rung should start poorer')
 assert.ok(state.hp>=24,'starting health should stay above the floor')
 assert.ok(state.gold>=0,'starting gold should never go negative')
})

ok('enemies and bosses are tougher at the top than at the bottom',()=>{
 meta.ascension={0:ASC_MAX}
 newGame(false,'',0,7,'master',false,{asc:0})
 let soft={foe:health(2,4,false),boss:health(state.boss,7,false)}
 let bossId=state.boss
 newGame(false,'',0,7,'master',false,{asc:ASC_MAX})
 state.boss=bossId
 assert.ok(health(2,4,false)>soft.foe,'a floor-4 enemy should gain health')
 assert.ok(health(bossId,7,false)>soft.boss,'the boss should gain more')
})

ok('every boss has a health figure rather than a NaN bar',()=>{
 for(const f of bosses)assert.ok(Number.isFinite(bossHP(f))&&bossHP(f)>0,'boss '+f)
 // The fallback is what protects a boss added later.
 assert.ok(Number.isFinite(bossHP(2)),'an unlisted foe should still get a figure')
})

ok('transform charges never fall to zero, which would read as a lost mechanic',()=>{
 meta.ascension={0:ASC_MAX}
 for(let n=0;n<=ASC_MAX;n++){
  newGame(false,'',0,7,'master',false,{asc:n})
  assert.ok(recharge(state)>=1,'rung '+n+' left '+recharge(state)+' charges')
 }
})

ok('the reward draft always offers something',()=>{
 meta.ascension={0:ASC_MAX}
 newGame(false,'',0,7,'master',false,{asc:ASC_MAX})
 state.floor=3;state.life=0;win()
 assert.ok(state.gifts.length>=1,'the draft emptied out')
})

ok('column 0 stays an ordinary battle even when every other column is elite',()=>{
 meta.ascension={0:ASC_MAX}
 newGame(false,'',0,7,'master',false,{asc:ASC_MAX})
 assert.ok(ascHas('allElite'),'the top rung should guard the routes')
 for(let r=2;r<7;r++){
  assert.equal(state.map[r][0].t,'battle','floor '+r+' column 0 became an elite')
  for(let i=1;i<state.map[r].length;i++)
   assert.equal(state.map[r][i].t,'elite','floor '+r+' column '+i+' should be an elite')
 }
})

ok('a win records the rung, and replaying a lower one does not cost progress',()=>{
 meta.ascension={0:4}
 newGame(false,'',0,7,'master',false,{asc:5})
 state.floor=7;state.life=0;win()
 assert.equal(state.mode,'won')
 assert.equal(meta.ascension[0],5,'clearing rung 5 should record it')
 newGame(false,'',0,7,'master',false,{asc:2})
 state.floor=7;state.life=0;win()
 assert.equal(meta.ascension[0],5,'replaying rung 2 should not demote the record')
})

ok('a Master win with no ascension opens the ladder at zero',()=>{
 meta.ascension=undefined
 newGame(false,'',1,7,'master',false,{asc:0})
 state.floor=7;state.life=0;win()
 assert.equal(meta.ascension[1],0,'the Analyst should be unlocked at zero')
 assert.equal(ascCap(1),1,'and able to pick rung 1')
 assert.equal(ascUnlocked(0),false,'without unlocking anyone else')
})

ok('old Master wins open every ladder, once',()=>{
 const old=(records,ascension)=>{
  newGame(false,'',0,7);meta={wins:3,best:7,known:[],sound:false,records};if(ascension)meta.ascension=ascension
  migrate();return meta.ascension
 }
 assert.deepEqual(old({master:{best:7,wins:2,skills:4}}),{0:0,1:0,2:0})
 assert.equal(ascCap(2),1)
 assert.deepEqual(old({master:{best:7,wins:2,skills:4}},{1:6}),{0:0,1:6,2:0},'progress already made should survive')
 assert.equal(old({master:{best:5,wins:0,skills:4},hard:{best:7,wins:3,skills:4}}),undefined,'only a Master win counts')
})

ok('a profile that starts now earns each ladder separately',()=>{
 meta={wins:0,best:0,known:[],sound:false}
 newGame(false,'',1,7,'master')
 state.floor=7;state.life=0;win()
 assert.equal(meta.records.master.wins,1)
 newGame(false,'',0,7,'master');migrate()
 assert.deepEqual(meta.ascension,{1:0})
})

ok('a win below Master opens nothing',()=>{
 meta.ascension=undefined
 newGame(false,'',0,7,'hard',false,{asc:0})
 state.floor=7;state.life=0;win()
 assert.ok(!meta.ascension?.[0],'Expert should not open the ladder')
})

ok('a save from before ascension loads as rung 0',()=>{
 meta.ascension={0:7}
 newGame(false,'',0,7,'master',false,{asc:5})
 delete state.asc
 migrate()
 assert.equal(state.asc,0,'an absent rung should migrate to 0')
 assert.equal(state.v,SAVE_VERSION)
})

ok('a run with no scholar cannot ascend',()=>{
 meta.ascension={0:9}
 newGame(false,'',null,7,'master',false,{asc:9})
 assert.equal(state.asc,0,'there would be no ladder to credit')
})

ok('rage reaches the bosses that have no rage of their own',()=>{
 meta.ascension={0:ASC_MAX}
 newGame(false,'',0,7,'master',false,{asc:ASC_MAX})
 let other=bosses.find(b=>b!==5)
 state.foe=other;state.full=100;state.life=40;state.broken=false
 assert.ok(angry(),'a wounded boss should rage at the top rung')
 assert.equal(rageEdge(other),5,'and carry the borrowed attack')
 state.foe=5
 assert.equal(rageEdge(5),0,'the king must not be charged for it twice')
 state.life=90
 assert.equal(rageEdge(other),0,'an unwounded boss should not rage')
})

ok('rage never reaches an ordinary enemy',()=>{
 meta.ascension={0:ASC_MAX}
 newGame(false,'',0,7,'master',false,{asc:ASC_MAX})
 state.foe=2;state.full=100;state.life=10
 assert.equal(angry(),false)
 assert.equal(rageEdge(2),0)
})

ok('camp services cost more and heal less at the top',()=>{
 meta.ascension={0:ASC_MAX}
 newGame(false,'',0,7,'master',false,{asc:0})
 let soft={rest:cost('rest'),heal:restAmount()}
 newGame(false,'',0,7,'master',false,{asc:ASC_MAX})
 assert.ok(cost('rest')>soft.rest,'resting should cost more')
 assert.ok(restAmount()<soft.heal,'resting should restore less')
 assert.ok(restAmount()>=1,'resting should still do something')
})

ok('goal deadlines arrive earlier and bite harder',()=>{
 meta.ascension={0:ASC_MAX}
 newGame(false,'',0,7,'master',false,{asc:0})
 let soft=pressure(5,false)
 assert.equal(pressure(1,false),0,'Master should leave floor 1 as practice')
 newGame(false,'',0,7,'master',false,{asc:ASC_MAX})
 assert.ok(pressure(1,false)>0,'the top rung should put a deadline on floor 1')
 assert.ok(pressure(5,false)>soft,'and raise the penalty')
})

ok('repeating a spell costs more at the top',()=>{
 meta.ascension={0:ASC_MAX}
 newGame(false,'',0,7,'master',false,{asc:0})
 let soft=fatigue()
 newGame(false,'',0,7,'master',false,{asc:ASC_MAX})
 assert.ok(fatigue()>soft)
})

ok('a Study run is untouched by the ladder in every field',()=>{
 meta.ascension={0:ASC_MAX}
 newGame(false,'',0,7,'study',false,{asc:0})
 assert.equal(fatigue(),0,'Study has no repeat tax to add to')
 assert.equal(pressure(7,true),0,'Study has no deadlines')
 assert.equal(ascLevel(state),0)
})
`)

console.log('Ascension verified · '+pass+' checks · ladder shape, per-scholar unlocking, clamping and the Master lock')
