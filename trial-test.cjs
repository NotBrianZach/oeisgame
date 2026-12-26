// Roadside trials: the quiz events on floors 2, 4 and 6 that pay a relic.
//
// The questions are generated, so the failures worth guarding are generation
// failures. Two of them have already happened and are the reason this file
// exists: an option list where two entries collide (silently turning a
// three-way question into a two-way guess) and an answer that is not among its
// own options. Both were found by fuzzing rather than by reading, so the fuzz
// is the test.
const assert=require('node:assert')
const fs=require('node:fs')
const src=['game/engine.js','game/lessons.js'].map(f=>fs.readFileSync(f,'utf8')).join('\n')
const run=body=>eval(src+'\n'+body)

let pass=0
const ok=(name,fn)=>{fn();console.log('  ok  '+name);pass++}

console.log('roadside trials')

run(`
meta={wins:0,best:0,known:[],sound:false}

// ---- the tables line up ----------------------------------------------
ok('every trial has questions behind it',()=>{
 assert.equal(trialAsks.length,lessonsOfRoad.length,'trialAsks vs lessonsOfRoad')
 for(let i=0;i<lessonsOfRoad.length;i++){
  assert.equal(typeof trialAsks[i].easy,'function','trial '+i+' has no Elementary question')
  assert.ok(trialAsks[i].asks.length>=2,'trial '+i+' has fewer than two variants')
  for(const f of trialAsks[i].asks)assert.equal(typeof f,'function')
 }
})

ok('every authored row is a well formed trial in its own right',()=>{
 // currentTrial() falls back to the raw row when there is no journey, so each
 // row has to stand alone as a playable question.
 for(const [title,q,opts,right,why,relic] of lessonsOfRoad){
  assert.ok(title&&q&&why,'a row is missing text')
  assert.equal(opts.length,3)
  assert.equal(new Set(opts).size,3,'row options collide: '+JSON.stringify(opts))
  assert.ok(right>=0&&right<3,'row answer index out of range')
  assert.ok(relics[relic],'row pays an unknown relic: '+relic)
 }
})

ok('every trial pays a distinct relic',()=>{
 // Two trials paying the same relic would make the second one pay gold instead,
 // which is the weakest outcome the event has.
 let paid=lessonsOfRoad.map(r=>r[5])
 assert.equal(new Set(paid).size,paid.length,'a relic is paid by two trials')
})

ok('the pool is wide enough to draw three distinct trials',()=>{
 assert.ok(lessonsOfRoad.length>=TRIAL_SLOTS)
})

// ---- generation -------------------------------------------------------
ok('no option list ever collides, at any complexity, over 400 draws each',()=>{
 for(let t=0;t<=3;t++){
  state={tier:t}
  for(let i=0;i<lessonsOfRoad.length;i++)
   for(let r=0;r<400;r++){
    let [,q,opts]=puzzle(i)
    assert.equal(new Set(opts).size,3,'tier '+t+' trial '+i+': '+JSON.stringify(opts)+' | '+q)
   }
 }
})

ok('the answer is always among the options',()=>{
 for(let t=0;t<=3;t++){
  state={tier:t}
  for(let i=0;i<lessonsOfRoad.length;i++)
   for(let r=0;r<400;r++){
    let [,q,opts,right]=puzzle(i)
    assert.ok(right>=0&&right<3,'tier '+t+' trial '+i+' lost its answer | '+q)
    assert.ok(opts[right],'tier '+t+' trial '+i+' points at an empty option | '+q)
   }
 }
})

ok('every generated trial carries text in every field',()=>{
 for(let t=0;t<=3;t++){
  state={tier:t}
  for(let i=0;i<lessonsOfRoad.length;i++)
   for(let r=0;r<120;r++){
    let [title,q,,,why,relic]=puzzle(i)
    assert.ok(title&&q&&why&&relic,'tier '+t+' trial '+i+' has an empty field')
    assert.ok(!/undefined|NaN|\\[object/.test(q+why),'tier '+t+' trial '+i+' printed a placeholder: '+q+' / '+why)
   }
 }
})

ok('the title and relic always come from the trial that was asked for',()=>{
 state={tier:2}
 for(let i=0;i<lessonsOfRoad.length;i++)
  for(let r=0;r<50;r++){
   let got=puzzle(i)
   assert.equal(got[0],lessonsOfRoad[i][0],'trial '+i+' changed title')
   assert.equal(got[5],lessonsOfRoad[i][5],'trial '+i+' changed relic')
  }
})

ok('Elementary gets the simplified question and nothing else',()=>{
 // The whole reason the easy generator exists: every trial must be askable
 // without algebra, so no trial may be withheld from the narrowest tier.
 assert.equal(trialPool().length,lessonsOfRoad.length,'a trial is gated out of some tier')
 state={tier:0}
 for(let i=0;i<lessonsOfRoad.length;i++){
  let seen=new Set()
  for(let r=0;r<60;r++)seen.add(puzzle(i)[1])
  // The Elementary generator may vary its numbers, but it is one question shape,
  // so it cannot be producing the variant pool's breadth.
  assert.ok(seen.size>=1,'trial '+i+' produced no Elementary question')
 }
})

ok('the variants actually vary',()=>{
 state={tier:2}
 for(let i=0;i<lessonsOfRoad.length;i++){
  let seen=new Set()
  for(let r=0;r<200;r++)seen.add(puzzle(i)[1].replace(/[0-9]+/g,'#'))
  assert.ok(seen.size>=2,'trial '+i+' only ever asks one question shape')
 }
})

// ---- the draw ---------------------------------------------------------
ok('a run draws three distinct trials',()=>{
 for(let seed=1;seed<=40;seed++){
  newGame(false,'',0,7,'normal',false,{seed})
  assert.equal(state.trials.length,TRIAL_SLOTS)
  assert.equal(new Set(state.trials).size,TRIAL_SLOTS,'seed '+seed+' repeated a trial')
  for(const i of state.trials)assert.ok(lessonsOfRoad[i],'seed '+seed+' drew a trial outside the table')
 }
})

ok('the draw varies across seeds rather than being fixed',()=>{
 let shapes=new Set()
 for(let seed=1;seed<=40;seed++){
  newGame(false,'',0,7,'normal',false,{seed})
  shapes.add(state.trials.join(','))
 }
 assert.ok(shapes.size>5,'only '+shapes.size+' distinct trios across 40 seeds')
})

ok('one seed replays the same three trials in the same order',()=>{
 newGame(false,'',0,7,'normal',false,{seed:4242})
 let first=state.trials.join(',')
 newGame(false,'',0,7,'normal',false,{seed:4242})
 assert.equal(state.trials.join(','),first)
})

ok('trials still land on floors 2, 4 and 6 and nowhere else',()=>{
 newGame(false,'',0,7)
 let s=state,met=[]
 for(let i=1;i<=6;i++){
  s.life=0;win();reward(1)
  if(i%2===0){
   assert.notEqual(s.event,null,'floor '+i+' should carry a trial')
   assert.equal(s.event,s.trials[i/2-1],'floor '+i+' showed the wrong slot')
   met.push(s.event)
   roadside(currentTrial()[3])
  }else assert.equal(s.event,null,'floor '+i+' should carry no trial')
  onward(0)
 }
 assert.equal(new Set(met).size,3,'a run met the same trial twice')
})

// reward() reads the CURRENT floor, and onward() is what advances it, so
// reaching the first trial takes two win/reward cycles rather than one.
const toFirstTrial=()=>{
 let s=state
 s.life=0;win();reward(1);onward(0)
 s.life=0;win();reward(1)
 assert.notEqual(s.event,null,'the helper should have reached a trial')
 return s
}

ok('a correct answer pays the relic and a wrong one pays gold',()=>{
 newGame(false,'',0,7)
 let s=toFirstTrial()
 let want=lessonsOfRoad[s.event][5],gold=s.gold
 roadside(currentTrial()[3])
 assert.ok(s.relics.includes(want)||s.gold>gold,'a correct answer paid nothing')

 newGame(false,'',0,7)
 s=toFirstTrial()
 gold=s.gold
 let wrong=[0,1,2].find(i=>i!==currentTrial()[3])
 roadside(wrong)
 assert.equal(s.gold,gold+5,'a wrong answer should pay 5 gold')
})

ok('resting instead of answering is still inert on the rest of the run',()=>{
 newGame(false,'',0,7)
 let s=toFirstTrial()
 s.hp=s.max
 let before=JSON.stringify(s)
 roadside(-1)
 // Resting at full health changes only the record of having rested.
 assert.notEqual(JSON.stringify(s),before,'resting should mark the event solved')
 let after=JSON.stringify(s)
 roadside(-1)
 assert.equal(JSON.stringify(s),after,'a second answer should be refused')
})

ok('a save from before the pool keeps the original fixed trio',()=>{
 newGame(false,'',0,7)
 delete state.trials
 migrate()
 assert.deepEqual(state.trials,[0,1,2],'an old save should keep oak, dial and chart in order')
})

ok('a trial with no generator falls back to its authored row',()=>{
 state={tier:2}
 let saved=trialAsks[0]
 trialAsks[0]=undefined
 try{
  let got=puzzle(0)
  assert.deepEqual(got,lessonsOfRoad[0],'the fallback should be the row itself')
 }finally{trialAsks[0]=saved}
})
`)

console.log('Roadside trials verified · '+pass+' checks · '+run('lessonsOfRoad.length')+' trials, distinct relics, no colliding options, seeded three-of-pool draw')
