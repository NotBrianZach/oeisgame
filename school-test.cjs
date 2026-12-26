// Schools: every scholar equips and drafts from sequences no other scholar can.
const assert=require('node:assert'),fs=require('node:fs')
const src=['engine','lessons','lens'].map(f=>fs.readFileSync('game/'+f+'.js','utf8')).join('\n')
let pass=0
const ok=(name,fn)=>{fn();console.log('  ok  '+name);pass++}
console.log('scholar schools')
eval(src+`
const fresh=()=>{meta={wins:0,best:0,known:[],sound:false}}
const start=(job,tier,opts={})=>{fresh();newGame(false,'',job,7,'normal',false,{tier,seed:77,...opts});return state}
const each=fn=>{for(let t=0;t<grades.length;t++)for(const j of jobPool(t))fn(j,t)}
const foreign=(i,j)=>schoolOf(i)>=0&&schoolOf(i)!==j

ok('one school per scholar, and no sequence in two',()=>{
 assert.equal(schools.length,scholars.length)
 const all=schools.flat()
 assert.equal(new Set(all).size,all.length)
 assert.ok(all.every(i=>seqs[i]))
 assert.deepEqual(seqs.map((_,i)=>i).filter(i=>schoolOf(i)<0),[0,3,4,5,6],'an unassigned sequence silently became common')
})
ok('every scholar opens with eight, three of them their own',()=>each((j,t)=>{
 const s=start(j,t)
 assert.equal(s.patterns.length,8)
 assert.equal(s.patterns.filter(i=>schoolOf(i)===j).length,3)
 assert.ok(!s.patterns.some(i=>foreign(i,j)||seqGrade[i]>t))
}))
ok('every scholar has something left to draft at every tier',()=>each((j,t)=>{
 const s=start(j,t),left=draftPool().filter(i=>!s.patterns.includes(i)).length
 assert.ok(left>=6,scholars[j][0]+' at tier '+t+' can draft only '+left)
}))
ok('a whole run never offers another scholar\\'s sequence, even one just cast',()=>each((j,t)=>{
 const s=start(j,t),theirs=seqs.map((_,i)=>i).filter(i=>foreign(i,j)&&seqGrade[i]<=t)
 for(let f=1;f<finalFloor();f++){
  s.tried=theirs[f%theirs.length];s.projected=theirs[(f+1)%theirs.length]
  s.life=0;win()
  for(const id of [s.alt,...s.gifts.filter(g=>g.type==='pattern').map(g=>g.id)])
   assert.ok(id==null||!foreign(id,j)&&!s.patterns.includes(id),'floor '+f+' offered '+id)
  reward(1)
  if(s.event!=null)roadside(-1)
  if(skillOptions().length)studyPath(skillOptions()[0])
  onward(0)
 }
}))
ok('trying one of your own still nominates it',()=>{
 const s=start(1,3);s.tried=40;s.life=0;win()
 assert.equal(s.gifts[1].id,40)
})
ok('the ninth sequence has to belong to the scholar',()=>{
 assert.ok(!start(0,3,{extra:40}).patterns.includes(40))
 assert.ok(start(1,3,{extra:40}).patterns.includes(40))
})
ok('Coprime strike blocks 2, 3, then 6 as complexity rises',()=>{
 for(const t of [0,1,2,3]){
  const s=start(0,t);s.indexMode=false
  const cards=[2,3].map((v,id)=>({v,k:0,p:0,id})),mine=match(cards).block
  s.job=2
  assert.equal(mine-match(cards).block,[2,3,6,6][t],'tier '+t)
 }
})
ok('block an ability promises is paid, by numbers and by transforms',()=>{
 const cards=nums=>nums.map((v,id)=>({v,k:0,p:0,id}))
 const without=(i,fn)=>{const keep=abilities[i][2];abilities[i][2]=()=>({});try{return fn()}finally{abilities[i][2]=keep}}
 let checked=0
 abilities.forEach(([name,,fx],i)=>{
  const hand=cards(seqs[i][2].slice(0,3)),due=fx(3,hand).block
  if(!due)return
  const s=start(0,3);s.indexMode=false;s.patterns=[i]
  const m=match(hand)
  assert.equal(m.block-without(i,()=>match(hand).block),due,name)
  const before=s.block;s.life=s.full=9999;s.hand=hand;const paid=match(hand);cast(hand.map(c=>c.id))
  assert.equal(s.block-before,paid.block,name+' was not paid exactly once')
  checked++
 })
 assert.ok(checked>=6,'expected at least six block abilities')
 // Doubling 2, 4, 6 gives 4, 8, 12.
 const s=start(0,3),hand=cards([2,4,6]),spec={op:5,target:58}
 assert.equal(castPreview(hand,spec).block-without(58,()=>castPreview(hand,spec).block),4)
})
ok('every effect an ability grants has a label',()=>{
 start(0,3)
 abilities.forEach(([name,,fx],i)=>{
  const hand=seqs[i][2].slice(0,3).map((v,id)=>({v,k:id%3,p:0,id}))
  assert.ok(!fxText(fx(3,hand)).includes('undefined'),name+' has an unlabelled effect')
 })
})
ok('Tessellation blocks 6 at High school and 4 elsewhere',()=>{
 for(const t of [0,1,2,3]){
  const s=start(2,t);s.indexMode=false
  const cards=[1,3].map((v,id)=>({v,k:0,p:0,id})),mine=match(cards).block
  s.job=null
  assert.equal(mine-match(cards).block,t===1?6:4,'tier '+t)
 }
})
ok('a lesson replaces the schools',()=>{
 const lesson=[1,7,8,9,12,13,20,22,23]
 for(const j of [0,1,2]){
  const s=start(j,3,{lesson})
  assert.deepEqual(s.patterns,lesson.slice(0,8))
  assert.deepEqual(draftPool(),lesson)
 }
})
ok('a scholar chosen late re-deals an unplayed run and leaves a played one',()=>{
 let s=start(null,2)
 adventurer(1);assert.equal(s.patterns.filter(i=>schoolOf(i)===1).length,3)
 s=start(null,2);const had=s.patterns.slice();s.castsMade=3
 adventurer(1);assert.deepEqual(s.patterns,had)
 assert.ok(!draftPool().some(i=>foreign(i,1)))
})
ok('a save from before schools keeps the whole catalogue',()=>{
 const s=start(1,2);delete s.school;migrate()
 assert.deepEqual(draftPool(),seqPool())
})
ok('every goal can be met from every scholar\\'s opening',()=>each((j,t)=>{
 for(const id of goalPool(t)){
  let met=false
  for(let seed=1;seed<=40&&!met;seed++){
   const s=start(j,t,{seed:seed*7919});s.journey.id=id;s.journey.done=false
   for(let turn=0;turn<8&&!met&&s.mode==='battle';turn++){
    const probe=()=>options().some(m=>m.goal)||canTransform()&&s.charges>0&&transformChoices(visibleHand()).some(m=>m.goal)
    met=probe()
    if(!met&&indexAvailable()&&turn<2){
     const deep=seqPool().sort((x,y)=>Math.max(...seqs[y][2])-Math.max(...seqs[x][2])),lens=s.lens,page=s.page
     sweep:for(const i of deep)for(let p=0;p<seqs[i][2].length;p++)if(useLens(i,p)&&probe()){met=true;break sweep}
     if(!met)useLens(lens,page)
    }
    for(const op of ['shift','double'])for(const card of s.hand.slice()){
     if(met||!s[op])break
     const was=card.v
     if(!modify(card.id,op))continue
     met=probe();card.v=was;s[op]++
    }
    if(!met){const o=options();if(s.casts&&o.length)cast(o[0].ids);else endTurn()}
   }
  }
  assert.ok(met,disciplines[id][0]+' unmeetable for '+scholars[j][0]+' at tier '+t)
 }
}))
`)
console.log('Schools verified · '+pass+' checks')
