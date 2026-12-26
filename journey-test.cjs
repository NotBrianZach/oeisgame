const assert=require('node:assert/strict'),fs=require('node:fs')
eval(fs.readFileSync('game/engine.js','utf8')+`
let seed=123
Math.random=()=>((seed=seed*16807%2147483647)/2147483647)
function roundTrip(){
 let snapshot=JSON.stringify({state,meta})
 ;({state,meta}=JSON.parse(snapshot))
 migrate()
 assert.equal(JSON.stringify({state,meta}),snapshot)
}
newGame(false,'',1,7)
let s=state,m=match(visibleHand().slice(0,3))
assert(m.goal)
let gold=s.gold
cast(m.ids)
assert.equal(s.gold,gold+4)
assert.equal(s.journey.answered,1)
assert(!options().some(x=>x.goal))
assert.equal(meta.badges[0],1)
roundTrip()
for(let i=1;i<=7;i++){
 s=state
 if(i<=4)assert.equal(s.journey.id,i-1)
 assert.equal(s.journey.until,i<=3?99999:2)
 s.life=0;win()
 if(i===7)break
 reward(1)
 roundTrip();s=state
 assert.equal(s.journey.routes[0]===s.journey.routes[1],false)
 if(i===2||i===4){
  assert.deepEqual(skillOptions(),i===2?[2,3]:[8,9])
  let [a,b]=skillOptions()
  studyPath(a);studyPath(b)
  assert.equal(s.journey.skills.length,i/2)
  assert.deepEqual(skillOptions(),[])
 }
 if(s.event!=null)roadside(currentTrial()[3])
 let goal=s.journey.routes[0];onward(0)
 assert.equal(s.journey.id,goal)
}
assert.equal(meta.records.normal.wins,1)
assert.equal(meta.records.normal.best,7)
let boss=s.boss
meta.badges={0:10,1:10,2:10,3:10,5:10}
newGame(false,'',2,7)
assert.notEqual(state.boss,boss)
assert.deepEqual(state.journey.practice.slice().sort((a,b)=>a-b),[7,8,9,11])
meta.wins=0
for(let i=0;i<lessonsOfRoad.length;i++)for(let j=0;j<200;j++){
 let [title,q,answers,right,why,r]=puzzle(i)
 assert(title&&q&&why&&r)
 assert.equal(new Set(answers).size,3)
 assert(answers[right])
 assert.equal(r,lessonsOfRoad[i][5])
}
for(let mode of Object.keys(levels)){
 newGame(false,'',1,7,mode);s=state
 assert.equal(s.hp,levels[mode][2])
 assert.equal(s.redraw,mode==='study'?2:1)
 s.floor=4;battle(6)
 assert.equal(danger()>0,mode==='master')
 let before=intent()
 if(mode==='normal'||mode==='hard'){
  turn()
  assert.equal(danger(),pressure())
 }
 let penalty=danger()
 s.journey.done=true
 assert.equal(danger(),0)
 if(mode==='master')assert.equal(intent(),before-penalty)
 let prior=s.journey.id
 turn()
 if(mode!=='study')assert.notEqual(s.journey.id,prior)
 s.lastHits=[6]
 let repeated={hits:[6],nums:[4,9],dmg:10,block:4,notes:[],fx:{}}
 journeyPreview(repeated,[])
 assert.equal(repeated.dmg,10-fatigue())
 assert.equal(repeated.block,Math.max(0,4-fatigue()))
}
newGame(false,'',1,7)
s=state;s.lastHits=[2]
const sample={hits:[1,3],nums:[2,3,4,100],link:1,counter:true,trans:{op:0}}
const cards=[{k:0,rank:1,base:2},{k:1},{k:2}]
for(let i=0;i<disciplines.length;i++){
 let example={...sample}
 if(i===11)example.nums=[1,3]
 assert(disciplines[i][3](example,cards),disciplines[i][0])
}
for(let i=0;i<12;i++){
 let x={...sample,fx:{reflect:1},notes:[],dmg:0,block:0}
 if(i===3){s.indexMode=false;x.trans=null}
 if(i===10)x.nums=[1,2]
 s.journey.skills=[i]
 journeyPreview(x,cards)
 assert(x.notes.includes(pathsOfStudy[i>>1][i%2][0]))
}
let checks=0
for(let f=1;f<=11;f++)for(let j=0;j<80;j++){
 newGame(false,'',j%3,7,j%2?'master':'normal')
 s=state;s.floor=isBoss(f)?7:5;battle(f)
 s.journey.skills=[2*s.job+j%2,6+2*s.job+j%2]
 if(j%3===1)turn()
 if(j%5===0)s.burn=3
 if(j%7===0)s.life=2
 else if(f===5)s.life=Math.floor(s.full/2)+1
 if(j%4===0)s.indexMode=false
 assert.equal(predictedLoss(),retaliation().loss)
 let choices=options().concat(transformChoices(visibleHand().slice(0,3)))
 let x=choices[j%choices.length]
 if(!x)continue
 let expected=predictedLoss(x)
 assert.deepEqual(cast(x.ids,x.trans),x)
 assert.equal(s.mode==='battle'?endTurn():0,expected,'Forecast vs foe '+f)
 checks++
}
assert(checks>500)
for(let stages of [5,7]){
 newGame(false,'',0,stages)
 delete state.journey;delete state.planning
 roundTrip()
 assert.equal(fatigue()+danger(),0)
 assert.equal(restAmount(),12)
 assert.equal(state.journey,undefined)
 assert.equal(health(1,1),42)
}
console.log('Verified progression, four modes, twelve goals and talents, 600 trials, replay, saves and '+checks+' damage previews.')
`)
