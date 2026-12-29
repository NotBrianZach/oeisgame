// Complexity gating. A tier must never expose a mechanic, sequence, goal, foe
// or reward above its grade, and must still be able to satisfy its own goals.
const fs=require('node:fs'),assert=require('node:assert')
const src=['engine','lessons','study','lens'].map(f=>fs.readFileSync('game/'+f+'.js','utf8')).join('\n')
eval(src+`
const T=(name,fn)=>{try{fn();console.log('  ok  '+name)}catch(e){console.error('  FAIL '+name+'\\n       '+e.message);process.exitCode=1}}
const start=(tier,mode='normal',seed=99)=>{
 meta={wins:0,best:0,known:[],sound:false,badges:{},records:{},grades:{},links:[],practiced:[]}
 newGame(false,'',jobPool(tier)[0],7,mode,false,{tier,seed})
 return state
}

// ---- Table alignment: a missing rating would silently read as undefined ----
T('every table is rated once per entry',()=>{
 assert.equal(seqGrade.length,seqs.length,'seqGrade vs seqs')
 assert.equal(opGrade.length,transforms.length,'opGrade vs transforms')
 assert.equal(goalGrade.length,disciplines.length,'goalGrade vs disciplines')
 assert.equal(perkGrade.length,pathsOfStudy.flat().length,'perkGrade vs pathsOfStudy')
 assert.equal(foeGrade.length,foes.length,'foeGrade vs foes')
 assert.equal(jobGrade.length,scholars.length,'jobGrade vs scholars')
 assert.equal(gradeHP.length,grades.length);assert.equal(gradeAtk.length,grades.length)
 assert.equal(gradeTax.length,grades.length)
 for(const t of [...seqGrade,...opGrade,...goalGrade,...perkGrade,...foeGrade,...jobGrade])
  assert.ok(t>=0&&t<grades.length,'rating '+t+' outside 0..'+(grades.length-1))
 for(const k in relicGrade)assert.ok(k in relics,'relicGrade names unknown relic '+k)
})

T('pools grow monotonically with complexity',()=>{
 for(let t=1;t<grades.length;t++){
  for(const [name,fn] of [['seq',seqPool],['goal',goalPool],['op',opPool],['foe',foePool],['job',jobPool],['boss',bossPool],['relic',relicPool]]){
   const small=fn(t-1),big=fn(t)
   for(const x of small)assert.ok(big.includes(x),name+' pool loses '+x+' going from '+(t-1)+' to '+t)
  }
 }
 assert.equal(seqPool(grades.length-1).length,seqs.length,'top tier must hold the whole catalogue')
 assert.equal(opPool(grades.length-1).length,transforms.length)
})

// ---- The headline rules the menu promises ----
T('Index is a College feature and Transform a High school one',()=>{
 for(let t=0;t<grades.length;t++){
  start(t)
  assert.equal(canIndex(),t>=2,grades[t][0]+' index')
  assert.equal(canLink(),t>=2,grades[t][0]+' atlas')
  assert.equal(canTransform(),t>=1,grades[t][0]+' transform')
  assert.equal(indexed(),t>=2,grades[t][0]+' starts indexed')
  assert.equal(indexAvailable(),t>=2,grades[t][0]+' index available')
  if(t<1)assert.equal(state.charges,0,'Elementary must have no transform charges')
  else assert.ok(state.charges>0,grades[t][0]+' must start with charges')
 }
})

T('a gated tier can never reach a gated mechanic',()=>{
 for(const t of [0,1]){
  const s=start(t)
  s.indexMode=true;s.preferIndex=true           // force it on the way the UI never can
  assert.equal(indexed(),false,'indexMode must not take effect at tier '+t)
  assert.equal(visibleHand()[0].rank,undefined,'hand must stay in Numbers at tier '+t)
  assert.deepEqual(transformChoices(visibleHand()).length&&t===0?0:0,0)
  if(t===0)assert.deepEqual(transformChoices(visibleHand()),[],'Elementary must offer no transforms')
  assert.equal(castPreview(visibleHand().slice(0,3),{op:4,target:6}),null,'out-of-tier transform must not preview')
 }
})

T('a transform never lands on a sequence above the tier or outside the lesson',()=>{
 const taught=[0,1,2,3,4,5,6,7,8]
 for(const t of [1,2,3])for(const lesson of [null,taught]){
  let seen=0,refused=0
  for(let seed=1;seed<=40;seed++){
   const s=start(t,'normal',seed*7919)
   if(lesson)s.lesson=lesson
   for(const n of [2,3,4]){
    const cards=visibleHand().slice(0,n),a=cards.map(c=>c.v).sort((x,y)=>x-y),casts=s.casts
    for(const m of transformChoices(cards)){seen++;assert.ok(inPool(m.trans.target),seqs[m.trans.target][0]+' offered at tier '+t)}
    // Asked for by name, it is refused as well.
    for(const op of opPool())for(const target of matches(transforms[op][3](a)).keys())if(!inPool(target)){
     refused++
     assert.equal(castPreview(cards,{op,target}),null)
     cast(cards.map(c=>c.id),{op,target});assert.equal(s.casts,casts,'a refused transform spent a cast')
    }
   }
  }
  assert.ok(seen>0,'no transforms offered at tier '+t)
  if(t<3||lesson)assert.ok(refused>0,'nothing out of reach was tried at tier '+t)
 }
})

T('no out-of-tier content reaches the player',()=>{
 for(let t=0;t<grades.length;t++){
  const s=start(t)
  assert.ok(s.patterns.every(i=>seqGrade[i]<=t),'equipped sequence above tier '+t)
  assert.ok(seqGrade[s.lens]<=t,'default lens above tier '+t)
  assert.ok(foeGrade[s.boss]<=t,'boss above tier '+t)
  assert.ok(jobGrade[s.job]<=t,'scholar above tier '+t)
  assert.ok(goalGrade[s.journey.id]<=t,'opening goal above tier '+t)
  assert.ok((s.journey.practice||[]).every(i=>goalGrade[i]<=t),'practice goal above tier '+t)
 }
})

// ---- Walk a whole climb per tier and assert nothing out of tier ever appears ----
T('a full climb stays inside its catalogue',()=>{
 for(let t=0;t<grades.length;t++){
  for(let seed=1;seed<=12;seed++){
   const s=start(t,'normal',seed*7919)
   let guard=0
   while(s.mode==='battle'&&guard++<400){
    assert.ok(foeGrade[s.foe]<=t,'foe '+foes[s.foe][0]+' above tier '+t)
    assert.ok(goalGrade[s.journey.id]<=t,'goal '+disciplines[s.journey.id][0]+' above tier '+t)
    const opts=options()
    for(const m of opts)assert.ok(m.hits.every(i=>seqGrade[i]<=t),'cast hits a sequence above tier '+t)
    if(t<2)for(const m of opts)assert.equal(m.link,-1,'link fired below College')
    if(s.casts&&opts.length)cast(opts[0].ids)
    else if(s.casts&&s.redraw&&s.hand.length>=2)redraw([])
    else if(s.mode==='battle')endTurn()
    if(s.mode==='reward'){
     assert.ok(s.gifts.filter(g=>g.type==='pattern').every(g=>seqGrade[g.id]<=t),'draft above tier '+t)
     assert.ok(s.gifts.filter(g=>g.type==='relic'&&g.id).every(g=>(relicGrade[g.id]??0)<=t),'relic draft above tier '+t)
     assert.ok(!s.shop||(relicGrade[s.shop]??0)<=t,'shop relic above tier '+t)
     reward(1)
     for(const id of skillOptions())assert.ok(perkGrade[id]<=t,'specialization '+id+' above tier '+t)
     if(skillOptions().length)studyPath(skillOptions()[0])
     if(s.event!=null)roadside(currentTrial()[3])
     assert.ok(s.relics.every(k=>(relicGrade[k]??0)<=t),'held relic above tier '+t)
     assert.ok(s.paths.every(f=>foeGrade[f]<=t),'offered path above tier '+t)
     assert.ok(s.paths.length>=1,'a camp must always offer a path')
     onward(0)
    }
   }
   assert.ok(guard<400,'run stalled at tier '+t+' seed '+seed)
  }
 }
})

T('every scholar is offered two usable specializations',()=>{
 for(let t=0;t<grades.length;t++)for(const job of jobPool(t))for(const floor of [2,4]){
  const s=start(t)
  s.job=job;s.mode='road';s.floor=floor;s.journey.skills=floor===4?[skillOptions()[0]]:[]
  if(floor===4)s.journey.skills=[0]
  const pair=skillOptions()
  assert.equal(pair.length,2,grades[t][0]+' '+scholars[job][0]+' floor '+floor+' offered '+pair.length)
  assert.equal(new Set(pair).size,2,'duplicate specialization offered')
  assert.ok(pair.every(id=>perkGrade[id]<=t),'specialization above tier')
 }
})

T('every tier can satisfy each goal it is offered',()=>{
 // A goal nobody can meet would silently become a permanent attack penalty.
 for(let t=0;t<grades.length;t++){
  const open=goalPool(t)
  for(const id of open){
   let met=false
   for(let seed=1;seed<=30&&!met;seed++){
    const s=start(t,'normal',seed*104729)
    s.journey.id=id;s.journey.done=false
    for(let turn=0;turn<8&&!met&&s.mode==='battle';turn++){
     const probe=()=>{
      for(const m of options())if(m.goal)return true
      if(canTransform()&&s.charges)for(const m of transformChoices(visibleHand()))if(m.goal)return true
      return false
     }
     met=probe()
     // Index goals need the lens dialled to a sequence and a starting term, which
     // no scan of the opening hand does by itself. Deepest sequences first, so
     // the search usually lands on its first try.
     if(!met&&indexAvailable()){
      const deep=seqPool().slice().sort((x,y)=>Math.max(...seqs[y][2])-Math.max(...seqs[x][2]))
      const lens=s.lens,page=s.page
      sweep: for(const i of deep)for(let pg=0;pg<seqs[i][2].length;pg++){
       if(!useLens(i,pg))continue
       if(probe()){met=true;break sweep}
      }
      if(!met)useLens(lens,page)
     }
     // Some goals only open after spending a Shift or a Double.
     for(const op of ['shift','double']){
      if(met)break
      for(let k=0;k<s.hand.length&&!met;k++){
       if(!s[op])break
       const card=s.hand[k],was=card.v
       if(!modify(card.id,op))continue
       met=probe()
       card.v=was;s[op]++;s.hand.sort((x,y)=>x.v-y.v)
      }
     }
     // Casting last, since it is what spends the casts the checks above need.
     while(!met&&s.casts&&s.mode==='battle'){
      const opts=options()
      if(!opts.length)break
      cast(opts[0].ids);s.journey.done=false
      met=probe()
     }
     if(!met){endTurn();s.journey.id=id;s.journey.done=false}
    }
   }
   assert.ok(met,grades[t][0]+' cannot satisfy goal "'+disciplines[id][0]+'"')
  }
 }
})

// ---- Complexity must not smuggle in difficulty ----
T('old saves keep College behaviour',()=>{
 meta={wins:0,best:0,known:[],sound:false}
 newGame(false,'',1,7,'normal')                   // the pre-complexity call shape
 delete state.tier                                // and a save written before it existed
 migrate()
 assert.equal(state.tier,GRADE_DEFAULT)
 assert.equal(grade(),2);assert.equal(canIndex(),true);assert.equal(canTransform(),true)
})

T('enemy scaling tracks complexity',()=>{
 const hp=[],atk=[]
 for(let t=0;t<grades.length;t++){const s=start(t);hp.push(s.full);atk.push(intent())}
 for(let t=1;t<grades.length;t++)assert.ok(hp[t]>=hp[t-1],'floor 1 HP must not fall as complexity rises: '+hp)
 assert.ok(hp[0]<hp[2],'Elementary must face less health than College')
 assert.ok(atk[0]<atk[2],'Elementary must face a smaller attack than College')
})
`)
