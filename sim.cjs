const fs=require('fs')
eval(fs.readFileSync('game/engine.js','utf8')+`
function assert(ok){if(!ok)throw Error(JSON.stringify(state))}
newGame()
console.log(options().slice(0,8))
for(let smart=0;smart<3;smart++){
let result=[0,0,0,0,0,0],lost=0,turns=0
for(let run=0;run<100;run++){
 newGame()
 let s=state
 while(s.mode==='battle'){
  turns++
  while(s.casts&&s.mode==='battle'){
   let o=options()
   function score(m){return m?m.dmg+(smart?1.7:0)*Math.min(m.block, Math.max(0,intent()-s.block))+(m.dmg>=s.life+s.armor?100:0):0}
   let pick=o.sort((a,b)=>score(b)-score(a))[0]
   if(smart===2){
    let best=score(pick),mod
    for(let c of s.hand)for(let op of ['shift','double'])if(s[op]){
      let last=c.v;c.v=op==='shift'?c.v+1:c.v*2
      for(let m of options())if(score(m)>best){best=score(m);pick=m;mod=[c.id,op]}
      c.v=last
    }
    if(mod)modify(...mod)
   }
   if(!pick&&s.redraw&&s.hand.length){redraw([]);continue}
   if(!pick)break
   assert(cast(pick.ids))
  }
  assert(new Set([...s.used,...s.pile,...s.hand.map(c=>c.id)]).size===s.deck.length)
  if(s.mode==='battle'){let l=endTurn();lost+=l}
  if(s.mode==='reward'){
    reward(0);if(s.hp<s.max-6)buy('rest')
    if(s.gold>=32)buy('shop')
    onward(0)
  }
 }
 result[s.mode==='won'?5:s.floor-1]++
}
console.log(smart,result,lost/100,turns/100)
}`)
