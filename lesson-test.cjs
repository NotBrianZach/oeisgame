// Lesson catalogues — the teaching mode.
//
// A lesson narrows which sequences are in play without touching which mechanics
// exist. Two things have to hold and neither is obvious:
//
//  1. The code round-trips, and refuses anything it cannot decode exactly. A
//     lesson code is read off a board and typed back, so a near-miss that decodes
//     into a DIFFERENT lesson is the failure to design against — not a rejection.
//  2. A narrowed catalogue can still satisfy the goals it is offered. tier-test
//     is emphatic about why: a goal nobody can meet is not a hard goal, it is a
//     silent permanent attack penalty. Narrowing the catalogue is exactly the
//     thing most likely to cause it, which is why LESSON_MIN exists and why this
//     file probes real hands rather than trusting the floor.
const fs = require('node:fs'), assert = require('node:assert')
const src = ['engine', 'lessons', 'study', 'lens'].map(f => fs.readFileSync('game/' + f + '.js', 'utf8')).join('\n')
eval(src + `
const T=(name,fn)=>{try{fn();console.log('  ok  '+name)}catch(e){console.error('  FAIL '+name+'\\n       '+e.message);process.exitCode=1}}
const blank=()=>{meta={wins:0,best:0,known:[],sound:false,badges:{},records:{},grades:{},links:[],practiced:[]}}
const start=(tier,lesson,seed=99,mode='normal')=>{
 blank()
 newGame(false,'',jobPool(tier)[0],7,mode,false,{tier,seed,lesson})
 return state
}
// A deterministic lesson of n sequences at a tier, offset so successive calls
// walk different subsets rather than always the first n.
const pick=(tier,n,offset=0)=>{
 const pool=seqs.map((_,i)=>i).filter(i=>seqGrade[i]<=tier)
 return Array.from({length:n},(_,k)=>pool[(offset+k)%pool.length]).sort((a,b)=>a-b)
}

console.log('lesson catalogues')

T('a code round-trips for every tier and every size',()=>{
 let n=0
 for(let tier=0;tier<grades.length;tier++){
  const pool=seqs.map((_,i)=>i).filter(i=>seqGrade[i]<=tier)
  if(pool.length<LESSON_MIN)continue
  for(let size=LESSON_MIN;size<=pool.length;size++){
   const set=pool.slice(0,size)
   const back=lessonOf(lessonCode(tier,set))
   assert(back,'tier '+tier+' size '+size+' failed to decode')
   assert.equal(back.tier,tier)
   assert.deepEqual(back.set,set)
   n++
  }
 }
 assert(n>60,'expected many sizes, checked '+n)
})

T('a code is always one character wider than the catalogue needs',()=>{
 // Derived, not literal. The width was 8 for forty sequences and 9 for
 // forty-three; writing the number here is what broke when the catalogue grew,
 // and the property worth asserting is that every code is the SAME width.
 const expected=1+Math.ceil(seqs.length*Math.LN2/Math.log(36))
 assert.equal(LESSON_WIDTH+1,expected)
 const all=seqs.map((_,i)=>i)
 assert.equal(lessonCode(3,all).length,expected)
 assert.equal(lessonCode(0,pick(0,LESSON_MIN)).length,expected)
 assert.equal(lessonCode(3,pick(3,LESSON_MIN)).length,expected)
 // The full catalogue must still fit: a width that truncated would decode a
 // lesson missing its highest sequences.
 assert.deepEqual(lessonOf(lessonCode(3,all)).set,all,'the widest lesson does not round-trip')
})

T('a code from a narrower catalogue is refused, not reinterpreted',()=>{
 // Nine characters was the whole code when there were forty sequences. Its bits
 // meant different sequences then, so decoding it now would hand back a different
 // lesson -- the one failure the fixed width exists to prevent.
 assert.equal(lessonOf('3E13WU1OF'),null,'a code from the 40-sequence build was accepted')
})
T('a code that is not exactly right is refused, never reinterpreted',()=>{
 const W=LESSON_WIDTH
 for(const bad of ['','ABC',' ','4'+'0'.repeat(W),'4'+'Z'.repeat(W),'0'.repeat(W+2),'2'+'0'.repeat(W+1),'-'+'1'.repeat(W)]){
  assert.equal(lessonOf(bad),null,'accepted '+JSON.stringify(bad))
 }
 assert.equal(lessonOf('2'+'0'.repeat(LESSON_WIDTH)),null,'an empty set was accepted')
 assert.equal(lessonOf(lessonCode(3,[0,1,2])),null,'a lesson under the floor was accepted')
 // A pick the tier cannot reach would claim a sequence the run never shows.
 const deep=seqs.map((_,i)=>i).find(i=>seqGrade[i]===3)
 assert.equal(lessonOf(lessonCode(0,pick(0,LESSON_MIN).concat(deep))),null,'an out-of-tier pick was accepted')
})

T('a lesson narrows the catalogue and nothing else',()=>{
 const lesson=pick(3,12,5)
 const s=start(3,lesson)
 assert.deepEqual(seqPool(),lesson,'seqPool is not the lesson')
 assert(s.patterns.every(i=>lesson.includes(i)),'equipped a sequence outside the lesson')
 assert(seqs.map((_,i)=>i).filter(i=>!lesson.includes(i)).every(i=>!inPool(i)),'inPool admits a non-lesson sequence')
 // The mechanics are the tier's, untouched.
 assert.equal(grade(),3)
 assert(canTransform()&&canIndex()&&canLink(),'a lesson removed a tier mechanic')
})

T('a run inside a lesson never surfaces a sequence outside it',()=>{
 // The whole promise of the mode. A reward, a trial relic or a draft slot that
 // offered an unlisted sequence would quietly undo the teacher's choice.
 const lesson=pick(2,10,3)
 const s=start(2,lesson,4242)
 for(let f=1;f<finalFloor();f++){
  s.life=0;win()
  for(const g of s.gifts){
   if(g.type==='pattern')assert(lesson.includes(g.id),'floor '+f+' offered sequence '+g.id)
  }
  if(s.alt!=null)assert(lesson.includes(s.alt),'floor '+f+' offered alt '+s.alt)
  reward(1)
  if(s.event!=null)roadside(-1)
  if(skillOptions().length)studyPath(skillOptions()[0])
  onward(0)
  assert(s.patterns.every(i=>lesson.includes(i)),'floor '+f+' equipped outside the lesson')
 }
})

T('every goal a lesson is offered can still be met',()=>{
 // The reason LESSON_MIN is 8 rather than 2. Probed over real hands at the
 // floor size, because the floor is a claim about satisfiability and a claim is
 // worth testing.
 const unmet=[]
 for(const tier of [2,3]){
  for(const id of goalPool(tier)){
   let met=false
   for(let trial=0;trial<12&&!met;trial++){
    const lesson=pick(tier,LESSON_MIN,trial*3)
    const s=start(tier,lesson,1+trial*7919)
    s.journey.id=id;s.journey.done=false
    for(let turn=0;turn<8&&!met&&s.mode==='battle';turn++){
     const probe=()=>{
      for(const m of options())if(m.goal)return true
      if(canTransform()&&s.charges)for(const m of transformChoices(visibleHand()))if(m.goal)return true
      return false
     }
     met=probe()
     // The same lens sweep tier-test performs, and for the same reason it gives:
     // an Index goal needs the lens dialled to a sequence and a starting term,
     // which no scan of the opening hand does by itself. Without this the probe
     // reports Deep index and Alter a rank as unmeetable when they are merely
     // unreached — which is what it did on the first run of this file.
     if(!met&&indexAvailable()){
      const deep=seqPool().slice().sort((x,y)=>Math.max(...seqs[y][2])-Math.max(...seqs[x][2]))
      const lens=s.lens,page=s.page
      sweep: for(const i of deep)for(let pg=0;pg<seqs[i][2].length;pg++){
       if(!useLens(i,pg))continue
       if(probe()){met=true;break sweep}
      }
      if(!met)useLens(lens,page)
     }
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
     if(!met){if(s.casts&&options().length)cast(options()[0].ids);else endTurn()}
    }
   }
   if(!met)unmet.push(disciplines[id][0]+' (tier '+tier+')')
  }
 }
 assert.deepEqual(unmet,[],'goals unmeetable at the lesson floor: '+unmet.join(', '))
})

T('a lesson survives a save and reload',()=>{
 const lesson=pick(3,11,9)
 const s=start(3,lesson)
 const copy=JSON.parse(JSON.stringify({state,meta}))
 state=copy.state;meta=copy.meta
 migrate()
 assert.deepEqual(state.lesson,lesson,'the lesson did not survive')
 assert.deepEqual(seqPool(),lesson,'the pool did not survive')
})

T('an absent lesson leaves the game exactly as it was',()=>{
 const s=start(3,null)
 assert.equal(s.lesson,null)
 assert.equal(seqPool().length,seqs.length,'the full catalogue is not the default')
 const short=start(3,[1,2])
 assert.equal(short.lesson,null,'a sub-floor lesson was accepted into state')
})

console.log('Lesson catalogues verified · codes round-trip, codes refuse typos, goals stay meetable')
`)
