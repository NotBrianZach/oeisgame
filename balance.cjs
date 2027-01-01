// Reproducible policy comparisons, never a prediction of human win rates.
// node balance.cjs [runs per policy] [mode, ...]  (ENGINE can point at a baseline)
// TIER=0..3 selects a complexity grade; the default is College.
// ASC=n runs every mode at ascension rung n. ASC=0,5,10,20 sweeps the ladder,
// which is the only way to see whether a rung is hard or merely impossible —
// `ascension-test` proves the ladder is monotonic, not that it is playable.
// ROUTE=plan (the default) reads the whole map and picks its road by health.
// ROUTE=safe is the earlier bot: the stop it needs now, then the first ordinary fight.
// POLICY=adapt runs one policy instead of all three.
const fs=require('node:fs')
const runs=Number(process.argv[2]||60),modes=process.argv.length>3?process.argv.slice(3):['normal','hard']
const tier=process.env.TIER==null?2:Number(process.env.TIER)
const route=process.env.ROUTE||'plan'
if(!['plan','safe'].includes(route))throw Error('ROUTE is plan or safe')
const policies=process.env.POLICY?process.env.POLICY.split(','):['strike','guard','adapt']
const rungs=(process.env.ASC||'0').split(',').map(Number)
eval(fs.readFileSync(process.env.ENGINE||'game/engine.js','utf8')+`
// Every road from here to the summit, scored in HP: what the stops and elites on it
// pay, less the danger of arriving hurt. The toll is what an ordinary fight has been
// costing this run, so a bot that is being hit hard stops looking for elites.
// Only what the map shows a player is used, never the contents of an unknown.
function planRoad(toll){
 let s=state,summit=finalFloor()
 const danger=hp=>hp<=0?200-hp*2:Math.max(0,s.max*.5-hp)*1.5
 function fights(r,edges,hp,gold){
  let best=null
  for(let i of edges){
   let n=s.map[r][i],after=hp-toll*(1+.15*(r-s.floor-1))*(n.t==='elite'?1.6:1)
   let value=(n.t==='elite'?14:0)-danger(after)
   if(r<summit)value+=stopsFrom(r,n,after,gold+(n.t==='elite'?36:18)).value
   if(!best||value>best.value)best={value,column:i}
  }
  return best
 }
 function stopsFrom(r,n,hp,gold){
  let best=null
  for(let k of n.w){
   let stop=s.ways[r][k],h=hp,g=gold,value=0
   if(stop.t==='rest'){if(h<s.max*.8)h=Math.min(s.max,h+campHeal());else value=6}
   else if(stop.t==='chest')value=12
   else if(stop.t==='forge')value=5
   else if(stop.t==='mystery')value=4
   else if(g>=cost('shop')){value=10;g-=cost('shop')}
   else if(g>=cost('rest')){h=Math.min(s.max,h+restAmount());g-=cost('rest')}
   let next=fights(r+1,stop.e,h,g)
   if(!best||value+next.value>best.value)best={value:value+next.value,stop:k,column:next.column}
  }
  return best
 }
 return {fork:()=>stopsFrom(s.floor,s.map[s.floor][s.at],s.hp,s.gold),fight:()=>fights(s.floor+1,stopHere().e,s.hp,s.gold)}
}
for(const asc of rungs)for(const mode of modes)for(const policy of policies){
 let losses=Array(7).fill(0),turns=losses.slice(),visits=losses.slice(),damage=losses.slice(),wins=0,one=0,casts=0,linksMade=0,escape=0
 let bossesFaced={},elites=0,stopsTaken={}
 for(let seed=1;seed<=runs;seed++){
  let z=(seed*2654435761)%2147483647
  Math.random=()=>((z=z*16807%2147483647)/2147483647)
  // The ladder is per-scholar and clamps to what that scholar has cleared, so
  // the harness grants every scholar the whole ladder before asking for a rung.
  meta={wins:0,best:0,known:[],sound:false,ascension:{0:99,1:99,2:99}}
  let jobs=typeof jobPool==='function'?jobPool(tier):[0,1,2]
  newGame(mode==='hard','',jobs[(seed-1)%jobs.length],7,mode,false,{tier,asc})
  let s=state,lost=[]
  while(s.mode==='battle'){
   let i=s.floor-1
   if(s.turn===1)visits[i]++
   turns[i]++
   if(s.turn>50)throw Error('Stalled run')
   while(s.casts&&s.mode==='battle'){
    let attack=intent()
    function score(m){
     let f=m.fx
     if(m.loss>=s.life)return 999
     let value=m.loss+(policy==='strike'?0:1.2*Math.min(m.block,Math.max(0,attack-s.block)))
     if(policy==='adapt')value+= (m.counter?4:0)+(f.draw||0)*1.1+(f.weak||0)+(f.burn||0)*1.8+(f.echo||0)*.7+(f.bank||0)*.55+(f.heal||0)*2+(f.reflect||0)*.6
     return value
    }
    let opts=options()
    if(policy==='adapt'){
     let a=visibleHand()
     if(indexed()){
      s.indexMode=false
      opts.push(...options().map(m=>({...m,plain:true})))
      s.indexMode=true
     }
     if(s.charges)for(let n of [3,4])if(a.length>=n)opts.push(...transformChoices(a.slice(0,n)))
    }
    let pick=opts.sort((a,b)=>score(b)-score(a))[0]
    if(!pick){
     if(policy==='adapt'&&s.redraw&&s.hand.length>=2){redraw([]);continue}
     break
    }
    if(pick.plain)s.indexMode=false
    if(!cast(pick.ids,pick.trans))throw Error('Invalid move')
    casts++
   }
   if(s.mode==='battle'){let hit=endTurn();damage[i]+=hit;lost[i]=(lost[i]||0)+hit}
   if(s.mode==='reward'||s.mode==='won'){
    if(s.turn===1)one++
    if(s.mode==='reward'){
     reward(0)
     if(process.env.TALENTS&&typeof skillOptions==='function'&&skillOptions().length)studyPath(skillOptions()[seed%2])
     // TRIALS=1 answers each roadside trial correctly instead of resting.
     // Without it the harness can never satisfy the Keeper's reveal, so the
     // secret boss gated on three correct answers would go unmeasured. Off by
     // default, because resting is the baseline every earlier run was measured
     // against and the relic count would otherwise shift.
     if(s.event!=null&&typeof roadside==='function')roadside(process.env.TRIALS?currentTrial()[3]:-1)
     // A stop is picked by need: a rest when hurt, a market with money to spend,
     // otherwise the best free gain. Roads that force an elite come last.
     // Recent floors count for more, and the first is practice, so assume some cost.
     let toll=Math.max(3,((lost[i]||0)*2+(lost[i-1]||0))/(i?3:2)),planned=route==='plan'&&typeof travel==='function'&&s.ways
     if(typeof travel==='function'&&s.ways){
      const worth=n=>{
       let soft=n.e.some(i=>s.map[s.floor+1][i].t!=='elite'),hurtNow=s.hp<s.max*.65
       return (soft?20:0)+({rest:hurtNow?10:3,chest:8,forge:6,market:s.gold>=32?7:s.gold>=18&&hurtNow?6:1,mystery:4})[n.t]
      }
      travel(planned?planRoad(toll).fork().stop:roads().sort((a,b)=>worth(b[1])-worth(a[1]))[0][0])
      let here=stopHere(),low=s.deck.reduce((a,c)=>c.v<a.v?c:a)
      stopsTaken[here.t]=(stopsTaken[here.t]||0)+1
      if(here.t==='mystery')visit(0)||visit(1)
      else if(here.t==='forge')visit(0,low.id)
      else if(here.t==='rest')visit(s.hp<s.max*.8?0:1)
      else visit(0)
     }
     if(s.hp<=s.max-8)buy('rest')
     if(s.gold>=32)buy('shop')
     // Planned again after the stop, because it may have healed or cost something.
     let next=planned?stopHere().e.indexOf(planRoad(toll).fight().column):Math.max(0,s.ahead.findIndex(n=>n.t!=='elite'))
     if(s.ahead[next].t==='elite')elites++
     onward(next)
    }
   }
  }
  if(s.mode==='won')wins++
  else losses[s.floor-1]++
  if(s.floor===7){let b=bossesFaced[s.foe]??=[0,0];b[0]+=+(s.mode==='won');b[1]++}
  linksMade+=s.links.length
 }
 const means=xs=>xs.map((x,i)=>+(x/(visits[i]||1)).toFixed(1))
 console.log(JSON.stringify({mode,asc,policy,route,tier,runs,wins,losses,meanTurns:means(turns),meanLoss:means(damage),oneTurn:one,bossesFaced,elitesPerRun:+(elites/runs).toFixed(2),stopsTaken,linksPerRun:+(linksMade/runs).toFixed(1)}))
}
`)
