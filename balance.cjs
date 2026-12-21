const fs=require("node:fs")
eval(fs.readFileSync("dist/engine.js","utf8")+`
for(let mode=0;mode<3;mode++){
 let wins=0,turns=0,loss=0
 for(let seed=1;seed<=150;seed++){
  let z=seed
  Math.random=()=>((z=z*16807%2147483647)/2147483647)
  newGame(false,'',mode,7)
  let s=state
  function score(m){return m?m.dmg+1.5*Math.min(m.block,Math.max(0,intent()-s.block))+(m.dmg>=s.life+s.armor?100:0):0}
  while(s.mode==='battle'){
   turns++
   while(s.casts&&s.mode==='battle'){
    let pick=options().sort((a,b)=>score(b)-score(a))[0]
    if(!indexed()&&!s.focusUsed){
     let trial
     for(let mask=3;mask<1<<s.hand.length;mask++){
      let cards=visibleHand().filter((_,i)=>mask>>i&1)
      for(let [i] of matches(cards.map(c=>c.v)))if(!s.patterns.includes(i)){
       s.focus=i
       let m=match(cards)
       if(score(m)>score(pick)){pick=m;trial=i}
      }
     }
     s.focus=trial
    }
    if(!pick)break
    cast(pick.ids)
   }
   if(s.mode==='battle')loss+=endTurn()
   if(s.mode==='reward'){
    reward(mode===2?1:0)
    if(s.hp<s.max-6)buy('rest')
    if(s.gold>=32)buy('shop')
    onward(0)
   }
  }
  if(s.mode==='won')wins++
 }
 console.log({mode,wins,turns:turns/150,loss:loss/150})
}
`)
