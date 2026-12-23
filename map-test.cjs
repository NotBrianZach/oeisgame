// The route map. A run is a path through a graph that exists before it is
// walked, so the properties worth asserting are the ones a player can see:
// no column is drawn that cannot be entered, no edge crosses another, choosing
// one route shuts others, and the same seed draws the same map.
const fs=require('node:fs'),assert=require('node:assert')
eval(fs.readFileSync('game/engine.js','utf8')+`
const T=(name,fn)=>{try{fn();console.log('  ok  '+name)}catch(e){console.error('  FAIL '+name+'\\n       '+e.message);process.exitCode=1}}
const blank=()=>{meta={wins:0,best:0,known:[],sound:false,badges:{},records:{},grades:{},links:[]}}
const run=(tier,seed)=>{blank();newGame(false,'',jobPool(tier)[0],7,'normal',false,{tier,seed});return state}
// Every root-to-boss route, as the list of foes it meets.
const routes=s=>{
 let out=[]
 ;(function walk(r,i,acc){
  let n=s.map[r][i];acc=[...acc,n.f]
  if(r===finalFloor())return void out.push(acc)
  n.e.forEach(j=>walk(r+1,j,acc))
 })(1,0,[])
 return out
}

T('every column can be entered and every node leads somewhere',()=>{
 for(let seed=1;seed<=120;seed++)for(const tier of [0,1,2,3]){
  let s=run(tier,seed)
  for(let r=1;r<finalFloor();r++){
   let here=s.map[r],next=s.map[r+1]
   here.forEach((n,i)=>assert(n.e.length,'tier '+tier+' seed '+seed+' floor '+r+' column '+i+' is a dead end'))
   next.forEach((_,j)=>assert(here.some(n=>n.e.includes(j)),
    'tier '+tier+' seed '+seed+' floor '+(r+1)+' column '+j+' cannot be entered'))
  }
 }
})

T('no two edges cross',()=>{
 // Non-crossing is exactly "both bounds non-decreasing across the row". It is
 // what lets a player read a column's destination off the drawing.
 for(let seed=1;seed<=120;seed++)for(const tier of [0,1,2,3]){
  let s=run(tier,seed)
  for(let r=1;r<finalFloor();r++){
   let lo=-1,hi=-1
   for(const n of s.map[r]){
    let a=Math.min(...n.e),b=Math.max(...n.e)
    assert(a>=lo&&b>=hi,'tier '+tier+' seed '+seed+' floor '+r+' crosses: '+JSON.stringify(s.map[r].map(x=>x.e)))
    lo=a;hi=b
   }
  }
 }
})

T('every route meets seven distinct foes once the pool allows it',()=>{
 // foePool() holds seven at its widest and six regular floors precede the boss,
 // so the row has to own the foe. Elementary has five and repeats; that was true
 // before the map existed and the test says so rather than pretending otherwise.
 for(let seed=1;seed<=120;seed++)for(const tier of [1,2,3]){
  let s=run(tier,seed)
  for(const r of routes(s))assert.equal(new Set(r).size,7,'tier '+tier+' seed '+seed+' repeats a foe on one route')
 }
 assert(foePool(0).length<6,'Elementary is expected to be too narrow for six distinct foes')
})

T('a map offers more than one route, and the same seed draws the same map',()=>{
 let widths=new Set()
 for(let seed=1;seed<=120;seed++){
  let a=run(2,seed),shape=JSON.stringify(a.map)
  assert(routes(a).length>1,'seed '+seed+' offers a single route')
  widths.add(a.map.slice(1).map(r=>r.length).join(''))
  assert.equal(JSON.stringify(run(2,seed).map),shape,'seed '+seed+' redrew a different map')
 }
 assert(widths.size>4,'120 seeds produced only '+widths.size+' map shapes')
})

T('walking the map shuts the columns it leaves behind',()=>{
 // The claim the whole feature rests on: somewhere in a run, a node that was
 // reachable at the start is not reachable any more.
 let everShut=false
 for(let seed=1;seed<=60&&!everShut;seed++){
  let s=run(2,seed)
  let all=s.map.reduce((a,r)=>a+(r?r.length:0),0)
  for(let f=1;f<finalFloor();f++){
   s.life=0;win();reward(1)
   if(s.event!=null)roadside(-1)
   if(skillOptions().length)studyPath(skillOptions()[0])
   onward(s.ahead.length-1)
   if(reachable().size+s.floor<all)everShut=true
  }
 }
 assert(everShut,'no route in 60 seeds ever cut off a node')
})

T('onward only ever moves along an edge',()=>{
 for(let seed=1;seed<=40;seed++){
  let s=run(2,seed)
  for(let f=1;f<finalFloor();f++){
   // s.ahead is filled when the camp opens, so the fight has to resolve first.
   let from=s.map[s.floor][s.at]
   s.life=0;win();reward(1)
   if(s.event!=null)roadside(-1)
   if(skillOptions().length)studyPath(skillOptions()[0])
   let pick=f%s.ahead.length,want=s.map[s.floor+1].indexOf(s.ahead[pick])
   assert(from.e.includes(want),'seed '+seed+' floor '+f+' offered a node it does not connect to')
   onward(pick)
   assert.equal(s.at,want,'seed '+seed+' floor '+f+' landed on the wrong column')
  }
  assert.equal(s.foe,s.boss)
 }
})

console.log('Route map verified · reachability, planarity, distinct foes and seeded redraw')
`)
