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

const camp=s=>{s.life=0;win();reward(1);if(s.event!=null)roadside(-1);if(skillOptions().length)studyPath(skillOptions()[0])}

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

T('a floor offers two foes, and no route meets one twice in a row',()=>{
 let twoFoes=0
 for(let seed=1;seed<=120;seed++)for(const tier of [0,1,2,3]){
  let s=run(tier,seed)
  for(const r of routes(s))r.forEach((f,i)=>assert.notEqual(f,r[i+1],'tier '+tier+' seed '+seed+' repeats a foe back to back'))
  // Column 0 is the route of somebody who ignores the map. It never repeats a
  // foe where the pool holds enough of them for that.
  if(tier)assert.equal(new Set(s.map.slice(1).map(row=>row[0].f)).size,tier===1&&foePool(1).length<5?6:7)
  for(let r=2;r<finalFloor();r++)twoFoes+=+(new Set(s.map[r].map(n=>n.f)).size===2)
 }
 assert(twoFoes>120*4*5*.9,'most floors should hold two different foes, not '+twoFoes)
})

T('stops lie between floors, join both sides and never cross',()=>{
 for(let seed=1;seed<=120;seed++)for(const tier of [0,1,2,3]){
  let s=run(tier,seed),at='tier '+tier+' seed '+seed,chests=0
  for(let r=1;r<finalFloor();r++){
   let row=s.ways[r],next=s.map[r+1]
   assert(row.length>=2,at+' has no choice of stop after floor '+r)
   for(const [from,to,key] of [[s.map[r],row,'w'],[row,next,'e']]){
    let hi=0
    for(const n of from){
     let list=n[key],x=Math.min(...list),y=Math.max(...list)
     assert.equal(list.length,y-x+1,at+' has a gap in a window')
     assert(x>=hi,at+' crosses after floor '+r);hi=y
    }
    to.forEach((_,j)=>assert(from.some(n=>n[key].includes(j)),at+' strands a node after floor '+r))
   }
   for(const n of s.map[r])assert.deepEqual(n.e,[...new Set(n.w.flatMap(k=>row[k].e))].sort((x,y)=>x-y))
   for(const n of row)assert(stops[n.t]&&(n.t!=='mystery'||encounters[n.id]),at+' has an unknown stop')
   chests+=row.filter(n=>n.t==='chest').length
   for(const n of s.map[r]){
    assert(n.w.length>=2,at+' has a fight with no choice of stop')
    assert.equal(new Set(n.w.map(k=>row[k].t)).size,n.w.length,at+' offers the same stop twice')
   }
  }
  assert.equal(chests,1,at+' should hold one treasure')
  // Nobody walks into the last fight without the chance to rest.
  for(const n of s.map[finalFloor()-1])assert(n.w.some(k=>s.ways[finalFloor()-1][k].t==='rest'),at+' has no fire before the boss')
 }
})

T('two bosses hold the summit and the route decides between them',()=>{
 let met=new Set()
 for(let seed=1;seed<=60;seed++)for(const pick of [0,99]){
  let s=run(2,seed),pair=s.map[7].map(n=>n.f)
  assert.equal(new Set(pair).size,2);assert.equal(pair[0],s.boss)
  for(let f=1;f<7;f++){camp(s);onward(Math.min(pick,s.ahead.length-1))}
  assert(pair.includes(s.foe)||isSecret(s.foe));assert.equal(s.boss,s.foe);assert.equal(meta.lastBoss,isSecret(s.foe)?meta.lastBoss:s.foe)
  met.add(pair.indexOf(s.foe))
 }
 assert(met.has(0)&&met.has(1),'one of the two bosses is never met')
})

T('a stop is chosen once, used once, and narrows the fights ahead',()=>{
 for(let seed=1;seed<=60;seed++){
  let s=run(2,seed)
  for(let f=1;f<7;f++){
   camp(s)
   let list=roads(),[k,n]=list[seed%list.length]
   assert.equal(travel(77),false,'an unconnected stop was accepted')
   assert.equal(visit(0),false,'a stop was used before it was reached')
   s.gold=500;s.hp=s.max-20
   let deck=s.deck.length
   buy('rest');assert.equal(s.gold,500,'the market sold something on the road')
   assert(travel(k));assert.equal(travel(k),false,'a second stop was accepted')
   assert.deepEqual(s.ahead.map(x=>s.map[f+1].indexOf(x)),n.e)
   assert.deepEqual(s.paths,s.ahead.map(x=>x.f));assert.equal(s.journey.routes.length,s.paths.length)
   if(n.t==='market'){buy('rest');assert(s.gold<500);assert.equal(visit(0),false)}
   else{
    buy('rest');assert.equal(s.gold,500,'only a market sells')
    assert.equal(visit(9,s.deck[0].id),false,'an unknown choice was accepted')
    assert(visit(1,s.deck[0].id),'the '+n.t+' did nothing');assert(typeof s.visited==='string')
    assert.equal(visit(1,s.deck[0].id),false,'the '+n.t+' was used twice')
    if(n.t==='forge')assert.equal(s.deck.length,deck-1)
   }
   assert(reachable().has('w'+f+':'+k))
   onward(0);assert.equal(s.trod.length,f);assert.equal(s.trod[f-1],k)
  }
 }
})

T('every encounter pays what it says and never kills',()=>{
 encounters.forEach(([title,text,choices],id)=>{
  assert(title&&text&&choices.length===2,'encounter '+id+' is incomplete')
  assert(!choices[1][3],title+' has no choice that is always open')
  choices.forEach(([label,effect,apply,allowed],i)=>{
   for(let seed=1;seed<=20;seed++){
    let s=run(2,seed)
    camp(s);travel(roads()[0][0]);s.ways[1][s.way]={t:'mystery',id,e:s.ways[1][s.way].e}
    s.gold=100;s.hp=1;s.relics=[relicPool().find(k=>k!==s.shop)]
    assert(visit(i),title+' refused '+label)
    assert(s.hp>=1&&s.hp<=s.max&&s.gold>=0&&!/undefined|NaN/.test(s.visited),title+' · '+s.visited)
    assert(s.deck.every(c=>c&&c.v)&&s.relics.every(k=>relics[k])&&new Set(s.relics).size===s.relics.length)
    assert.equal(new Set(s.deck.map(c=>c.id)).size,s.deck.length,title+' duplicated a card id')
   }
  })
  if(choices[0][3]){
   let s=run(2,1);camp(s);travel(roads()[0][0]);s.ways[1][s.way]={t:'mystery',id,e:s.ways[1][s.way].e}
   s.gold=0;s.relics=[];s.max=20;s.hp=10;s.deck=s.deck.slice(0,12)
   assert.equal(visit(0),false,title+' sold something that could not be paid for')
  }
 })
})

T('reloading between floors keeps the route',()=>{
 for(let seed=1;seed<=40;seed++){
  let s=run(2,seed)
  for(let f=1;f<7;f++){
   camp(s)
   let k=roads().at(-1)[0]
   state=s=JSON.parse(JSON.stringify(s));travel(k)
   state=s=JSON.parse(JSON.stringify(s))
   let to=s.ways[f][k].e.at(-1)
   onward(s.ahead.length-1);assert.equal(s.at,to,'seed '+seed+' lost its column on floor '+(f+1))
  }
 }
})

T('a run saved before the stops existed keeps its market',()=>{
 for(let seed=1;seed<=20;seed++){
  let s=run(2,seed)
  delete s.ways;delete s.trod;delete s.way;s.map[7].length=1;s.map[6].forEach(n=>n.e=[0])
  for(let f=1;f<7;f++){
   for(const n of s.map[f])delete n.w
   camp(s);assert.equal(travel(0),false);s.gold=100;s.hp=1
   buy('rest');assert(s.gold<100&&s.hp>1);assert(reachable().size>1)
   state=s=JSON.parse(JSON.stringify(s));onward(s.ahead.length-1);assert.equal(s.floor,f+1)
  }
  assert.equal(s.foe,s.boss)
 }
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

console.log('Route map verified · reachability, planarity, stops, encounters, two bosses and seeded redraw')
`)
