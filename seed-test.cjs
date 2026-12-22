// Seeded runs. The same seed must reproduce a run exactly, including after a
// save and reload, and an unseeded run must still use the system source so the
// balance harness can substitute its own.
const fs=require('node:fs'),assert=require('node:assert')
eval(fs.readFileSync('game/engine.js','utf8')+`
const T=(name,fn)=>{try{fn();console.log('  ok  '+name)}catch(e){console.error('  FAIL '+name+'\\n       '+e.message);process.exitCode=1}}
const blank=()=>{meta={wins:0,best:0,known:[],sound:false,badges:{},records:{},grades:{},links:[]}}

// Drive a deterministic slice of a run and fingerprint everything the seed
// is supposed to control.
function fingerprint(seed,tier=2,steps=160){
 blank()
 newGame(false,'',jobPool(tier)[0],7,'normal',false,{tier,seed})
 const s=state,marks=[s.boss,s.pile.join('')]
 let guard=0
 while(s.mode==='battle'&&guard++<steps){
  const opts=options()
  marks.push(s.foe+':'+s.turn+':'+s.life+':'+s.hp+':'+s.hand.map(c=>c.v).join(','))
  if(s.casts&&opts.length)cast(opts[0].ids)
  else if(s.casts&&s.redraw&&s.hand.length>=2)redraw([])
  else endTurn()
  if(s.mode==='reward'){
   marks.push('R'+JSON.stringify(s.gifts)+s.shop+s.paths)
   reward(1)
   if(s.event!=null){marks.push('P'+JSON.stringify(currentTrial()));roadside(currentTrial()[3])}
   if(skillOptions().length)studyPath(skillOptions()[0])
   marks.push('C'+s.relics.join(',')+'|'+s.paths.join(','))
   onward(0)
  }
 }
 return marks.join('|')+'#'+s.mode+s.floor
}

T('the generator is in range and does not repeat early',()=>{
 setSeed(12345)
 const xs=Array.from({length:20000},rnd)
 assert.ok(xs.every(x=>x>=0&&x<1),'value outside [0,1)')
 assert.equal(new Set(xs).size,xs.length,'a value repeated inside 20k draws')
 const mean=xs.reduce((a,b)=>a+b,0)/xs.length
 assert.ok(Math.abs(mean-0.5)<0.01,'mean '+mean.toFixed(4)+' is off centre')
 // Rough uniformity: ten buckets should each hold about a tenth.
 const buckets=Array(10).fill(0)
 for(const x of xs)buckets[Math.floor(x*10)]++
 for(const b of buckets)assert.ok(Math.abs(b-2000)<200,'bucket skew: '+buckets)
})

T('the same seed replays the same run',()=>{
 for(const seed of [1,2,999,0x7fffffff,4242424]){
  assert.equal(fingerprint(seed),fingerprint(seed),'seed '+seed+' is not reproducible')
 }
})

T('different seeds give different runs',()=>{
 const seen=new Map()
 for(const seed of [1,2,3,4,5,6,7,8]){
  const f=fingerprint(seed)
  assert.ok(!seen.has(f),'seeds '+seen.get(f)+' and '+seed+' produced identical runs')
  seen.set(f,seed)
 }
})

T('a seed replays identically at every complexity',()=>{
 for(let tier=0;tier<grades.length;tier++)
  assert.equal(fingerprint(77,tier),fingerprint(77,tier),grades[tier][0]+' is not reproducible')
})

T('a save and reload resumes the same stream',()=>{
 blank()
 newGame(false,'',1,7,'normal',false,{tier:2,seed:555})
 // Advance a little, then round-trip the save the way localStorage does.
 for(let i=0;i<5;i++){const o=options();if(state.casts&&o.length)cast(o[0].ids);else endTurn()}
 const snapshot=JSON.parse(JSON.stringify({state,meta}))
 const direct=Array.from({length:12},rnd)
 state=snapshot.state;meta=snapshot.meta
 setSeed(0)                       // forget the stream entirely
 migrate()                        // and let the save restore it
 const resumed=Array.from({length:12},rnd)
 assert.deepEqual(resumed,direct,'the stream did not resume where the save left it')
})

T('an unseeded run defers to the system source',()=>{
 blank()
 newGame(false,'',1,7,'normal',false,{tier:2})
 assert.equal(state.seed,0)
 // This is how balance.cjs pins a run, so it has to keep working.
 const real=Math.random
 try{
  let k=0;Math.random=()=>((k=(k*16807+7)%2147483647)/2147483647)
  const a=Array.from({length:8},rnd)
  k=0
  const b=Array.from({length:8},rnd)
  assert.deepEqual(a,b,'rnd() ignored a substituted Math.random')
 }finally{Math.random=real}
})

T('seed codes round-trip',()=>{
 for(const n of [1,36,1295,1296,999999,0xdeadbeef,0xffffffff]){
  const code=seedCode(n)
  assert.ok(/^[0-9A-Z]+$/.test(code),'code '+code+' is not plain base 36')
  assert.equal(parseInt(code,36)>>>0,n>>>0,'code '+code+' does not decode to '+n)
 }
})

T('text seeds are stable and spread out',()=>{
 assert.equal(seedOf('sequencebreaker/2026-12-22'),seedOf('sequencebreaker/2026-12-22'))
 const days=[]
 for(let d=1;d<=28;d++)days.push(seedOf('sequencebreaker/2026-02-'+String(d).padStart(2,'0')))
 assert.equal(new Set(days).size,days.length,'two dates collided')
 assert.ok(days.every(x=>x>0&&x<=0xffffffff),'seed outside uint32')
})

T('a seeded run is otherwise a normal run',()=>{
 // Seeding must not change the rules, only which stream they draw from.
 blank();newGame(false,'',1,7,'normal',false,{tier:2,seed:8080})
 const seeded={hp:state.hp,max:state.max,casts:state.casts,hand:state.hand.length,patterns:state.patterns.length,charges:state.charges}
 blank();newGame(false,'',1,7,'normal',false,{tier:2})
 assert.deepEqual({hp:state.hp,max:state.max,casts:state.casts,hand:state.hand.length,patterns:state.patterns.length,charges:state.charges},seeded)
})
`)
