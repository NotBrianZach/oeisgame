// Loaded alongside game/engine.js in a dedicated worker or a private Node scope.
// All trials are disposable. Disable the game's outbound discovery queue.
const BalanceLab = (() => {
  'use strict'
  exportLink = () => {}
  const ranks = [1,2,3,4,5,6,7,8,9,10,11,12,13,16]
  const offers = [1,2,3,4,5,6,8,9,11,12,13,16]
  const policies = ['strike','guard','adapt']
  const builds = {starter:[], unity:[13,15,16,18], shapes:[9,11,20,21], primes:[19,29,30,31]}
  const title = i => seqs[i][0]
  const average = a => a.reduce((x,y)=>x+y,0)/a.length
  const sum = m => m.dmg + m.block
  const nextSeed = (seed,i) => 1 + (seed - 1 + i) % 4294967295
  let limit = 0
  const original = match, allMatches = handMatches
  // Only cap scoring hits. Transform sources and other matching queries still
  // use the complete catalogue. Preserve the original order among survivors.
  function limited(cards) {
    const n = cards.length, found = allMatches(cards)
    const eligible = [...found.keys()].filter(i=>active(i) || (indexed() && i===state.lens))
    if (eligible.length <= limit) return found
    const value = i => indexed() && i===state.lens ? Infinity : sum(parts(i,n))
    const keep = new Set(eligible.sort((a,b)=>value(b)-value(a)).slice(0,limit))
    for (const i of eligible) if (!keep.has(i)) found.delete(i)
    return found
  }
  function capped(cards) {
    handMatches = limited
    try { return original(cards) } finally { handMatches = allMatches }
  }
  function start(c,seed,capSize,extra=[],relic='') {
    meta = {wins:0,best:0,known:[],sound:false}
    limit = capSize
    match = limit ? capped : original
    newGame(false,relic,c.job,7,c.mode,false,{tier:c.tier,seed})
    // A preset can name something this scholar already opens with.
    state.patterns.push(...extra.filter(i=>!state.patterns.includes(i)))
    return state
  }

  // A hand is a bit mask of physical starter cards. Cache each legal subset
  // once, then propagate maxima and availability flags up the subset lattice.
  function draft(c,progress) {
    const s = start(c,c.seed,0,c.extra)
    s.indexMode = false
    const cards = s.deck, size = 1 << cards.length, hands = [], masks = []
    const count = new Uint8Array(size), subsets = Array(size)
    subsets[0] = []
    for (let m=1; m<size; m++) {
      const b=m&-m, rest=m^b
      count[m]=count[rest]+1
      if (count[m]>6) continue
      masks.push(m)
      subsets[m]=[cards[31-Math.clz32(b)],...subsets[rest]]
      if (count[m]===6) hands.push(m)
    }
    function scores(v) {
      const full=new Uint16Array(size), test=new Uint16Array(size), flags=new Uint8Array(size)
      const card={id:cards.length,k:c.suit,v,base:v,p:4}
      for (const m of masks) {
        const list=v ? [...subsets[m],card] : subsets[m]
        const hit=original(list)
        if (hit) {
          full[m]=sum(hit)
          test[m]=hit.hits.length>limit ? sum(capped(list)) : full[m]
          flags[m]=(list.length>=3 ? 1 : 0) | (hit.hits.length>1 ? 2 : 0)
        }
        for (let b=m; b; b&=b-1) {
          const sub=m^(b&-b)
          full[m]=Math.max(full[m],full[sub])
          test[m]=Math.max(test[m],test[sub])
          flags[m]|=flags[sub]
        }
      }
      return {full,test,flags}
    }
    limit=c.cap
    const base=scores(0), best=new Uint16Array(hands.length), ties=new Uint8Array(hands.length)
    const gains=[], rows=[]
    for (const v of ranks) {
      const a=scores(v), gain=new Uint16Array(hands.length)
      let total=0, trial=0, improves=0, triple=0, multi=0
      hands.forEach((m,i)=>{
        const g=gain[i]=Math.max(0,a.full[m]-base.full[m])
        total+=g
        trial+=Math.max(0,a.test[m]-base.test[m])
        improves+=+(g>0)
        triple+=a.flags[m]&1
        multi+=(a.flags[m]>>1)&1
        if (offers.includes(v)) {
          if (g>best[i]) {best[i]=g;ties[i]=1}
          else if (g===best[i]) ties[i]++
        }
      })
      const n=hands.length
      rows.push({rank:v,offered:offers.includes(v),gain:total/n,capped:trial/n,
        improves:improves/n,triple:triple/n,multi:multi/n})
      gains.push(gain)
      progress(rows.length/ranks.length)
    }
    rows.forEach((r,k)=>{
      r.bestShare=r.offered ? gains[k].reduce((t,g,i)=>t+(g && g===best[i]?1/ties[i]:0),0)/hands.length : null
      r.gap=average(best)-r.gain
    })
    return {hands:hands.length,patterns:s.patterns.map(title),rows:rows.sort((a,b)=>b.gain-a.gain)}
  }

  function overlap(c) {
    start(c,c.seed,0)
    const pool=seqPool(), neighbours=seqs.map(()=>new Set()), rows=[]
    for (const [key,map] of windows) {
      const ids=[...map.keys()].filter(i=>pool.includes(i))
      if (ids.length<2) continue
      for (const a of ids) for (const b of ids) if (a!==b) neighbours[a].add(b)
      const terms=key.split(',').map(Number)
      rows.push({terms,count:ids.length,names:ids.map(title),starter:terms.every(v=>
        terms.filter(n=>n===v).length<=starter.filter(([n])=>n===v).length) && terms.length<=handSize()})
    }
    return {size:pool.length,ones:pool.filter(i=>seqs[i][2][0]===1).length,
      centrality:pool.map(i=>({name:title(i),oeis:seqs[i][1],degree:neighbours[i].size})).sort((a,b)=>b.degree-a.degree),
      rows:rows.sort((a,b)=>b.count-a.count||a.terms.length-b.terms.length)}
  }

  function chooseMove(policy) {
    const s=state, attack=Math.max(0,intent()-s.block)
    const moves=options()
    if (policy==='adapt') {
      const cards=visibleHand()
      if (indexed()) {
        s.indexMode=false
        for (const m of options()) {m.plain=true;moves.push(m)}
        s.indexMode=true
      }
      if (s.charges) for (const n of [3,4])
        if (cards.length>=n) moves.push(...transformChoices(cards.slice(0,n)).filter(m=>inPool(m.trans.target)))
    }
    let top=-Infinity, pick
    for (const m of moves) {
      const f=m.fx
      let score=m.loss
      if (policy!=='strike') score+=1.2*Math.min(attack,m.block)
      if (policy==='adapt') score+=4*(+!!m.counter)+3*(+!!m.goal)+(f.draw||0)*1.1+
        (f.weak||0)+(f.burn||0)*1.8+(f.echo||0)*.7+(f.bank||0)*.55+
        Math.min(s.max-s.hp,f.heal||0)*2+(f.reflect||0)*.6
      if (m.loss>=s.life) score+=1000
      if (score>top) {top=score;pick=m}
    }
    return pick
  }
  function fight(policy,stats) {
    const s=state
    while (s.mode==='battle') {
      if (s.turn>60) throw Error('Turn limit exceeded on seed '+s.seed)
      while (s.casts && s.mode==='battle') {
        const pick=chooseMove(policy)
        if (!pick) {
          if (s.redraw && s.hand.length) {redraw([]); continue}
          break
        }
        if (pick.plain) s.indexMode=false
        const spent=s.hand.filter(c=>pick.ids.includes(c.id))
        const m=cast(pick.ids,pick.trans)
        if (!m) throw Error('Illegal cast on seed '+s.seed)
        if (stats) {
          stats.casts++
          stats.multiple+=+(m.hits.length>1)
          stats.stacks=Math.max(stats.stacks,m.hits.length)
          for (const i of m.hits) stats.hits[i]++
          for (const card of spent) stats.played[card.v]=(stats.played[card.v]||0)+1
        }
      }
      if (s.mode==='battle') endTurn()
    }
  }

  function campaign(c,progress) {
    const rows=[], paired=[]
    const strategies=c.policy==='all'?policies:[c.policy]
    for (const policy of strategies) {
      const results=[]
      for (const variant of [0,1]) {
        const capSize = variant && c.compare==='cap' ? c.cap : 0
        const rank = c.compare==='card' ? (variant?c.right:c.left) : 0
        const label = c.compare==='card' ? (rank?'Rank '+rank:'No card') : (capSize?'Cap '+capSize:'Current')
        const stats={casts:0,multiple:0,stacks:0,hits:seqs.map(()=>0),played:{}}
        const floors=Array.from({length:7},(_,i)=>({floor:i+1,visits:0,deaths:0,turns:0,damage:0}))
        const bosses={}, outcomes=[], decks=new Set()
        let wins=0,linksMade=0,oneTurn=0
        for (let i=0; i<c.runs; i++) {
          const seed=nextSeed(c.seed,i), s=start(c,seed,capSize,c.extra)
          while (s.mode==='battle') {
            const f=floors[s.floor-1]
            f.visits++
            fight(policy,stats)
            f.turns+=s.turn
            f.damage+=s.journey.damage
            f.deaths+=+(s.mode==='lost')
            oneTurn+=+(s.turn===1 && s.mode!=='lost')
            if (s.mode==='reward') {
              reward(c.reward)
              // Add both interventions after the guided opening, before
              // the first fresh shuffle. Neither arm spends the actual reward.
              if (rank && s.floor===1) s.deck.push({id:s.serial++,v:rank,p:4,k:c.suit})
              const skills=skillOptions()
              if (skills.length) studyPath(skills[seed%skills.length])
              if (s.event!=null) roadside(-1)
              // A stop is picked by need: a rest when hurt, a market with money to spend,
              // otherwise the best free gain. Roads that force an elite come last.
              if(typeof travel==='function'&&s.ways){
               const worth=n=>{
                let soft=n.e.some(i=>s.map[s.floor+1][i].t!=='elite'),hurtNow=s.hp<s.max*.65
                return (soft?20:0)+({rest:hurtNow?10:3,chest:8,forge:6,market:s.gold>=32?7:s.gold>=18&&hurtNow?6:1,mystery:4})[n.t]
               }
               travel(roads().sort((a,b)=>worth(b[1])-worth(a[1]))[0][0])
               let here=stopHere(),low=s.deck.reduce((a,c)=>c.v<a.v?c:a)
               if(here.t==='mystery')visit(0)||visit(1)
               else if(here.t==='forge')visit(0,low.id)
               else if(here.t==='rest')visit(s.hp<s.max*.8?0:1)
               else visit(0)
              }
              if (s.hp<=s.max-8) buy('rest')
              if (s.gold>=32) buy('shop')
              onward(Math.max(0,s.ahead.findIndex(n=>n.t!=='elite')))
            }
          }
          const won=s.mode==='won'
          wins+=+won
          linksMade+=s.links.length
          if (s.floor===7) {
            const b=bosses[foes[s.foe][0]]??={visits:0,wins:0}
            b.visits++; b.wins+=+won
          }
          if (won) decks.add(JSON.stringify([s.patterns.slice().sort(),s.relics.slice().sort(),
            s.deck.slice(starter.length).map(x=>[x.v,x.k]).sort()]))
          outcomes.push({seed,won,floor:s.floor,foe:foes[s.foe][0],hp:s.hp})
          progress((rows.length+(i+1)/c.runs)/(strategies.length*2))
        }
        const n=c.runs, p=wins/n, z=1.96, offset=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))
        const interval=[-1,1].map(sign=>Math.max(0,Math.min(1,(p+z*z/(2*n)+sign*offset)/(1+z*z/n))))
        const activations=stats.hits.map((hits,i)=>({name:title(i),hits,rate:hits/stats.casts})).filter(x=>x.hits).sort((a,b)=>b.hits-a.hits)
        const row={policy,label,rank,cap:capSize,wins,rate:p,interval,distinctWinners:decks.size,oneTurn,links:linksMade/n,
          casts:stats.casts,multi:stats.multiple/stats.casts,maxStack:stats.stacks,played:stats.played,activations,
          floors,bosses,outcomes}
        results.push(row)
        rows.push(row)
      }
      const [base,test]=results
      const changed=base.outcomes.filter((o,i)=>o.won!==test.outcomes[i].won)
      paired.push({policy,lost:changed.filter(o=>o.won).length,gained:changed.filter(o=>!o.won).length,seeds:changed.map(o=>o.seed)})
    }
    return {rows,paired}
  }

  // Select on common training seeds, then evaluate the finalists exactly once
  // on an untouched block. A separate PRNG keeps mutation independent of play.
  function search(c,progress) {
    start(c,c.seed,0)
    let x=c.seed
    const pick=a=>{x=(Math.imul(1664525,x)+1013904223)>>>0;return a[Math.floor(x/4294967296*a.length)]}
    // Only what this scholar could really draft: their own school, less the opening.
    const pool=draftPool().filter(i=>!state.patterns.includes(i)), treasures=relicPool()
    function fill(genes) {
      while (genes.extra.length<Math.min(4,pool.length))
        genes.extra.push(pick(pool.filter(i=>!genes.extra.includes(i))))
      genes.extra.sort((a,b)=>a-b)
      return genes
    }
    function mutate(parent) {
      const genes=parent ? {...parent,extra:[...parent.extra],cards:[...parent.cards]} :
        {extra:[],cards:[pick(offers),pick(offers)],relic:pick(treasures),policy:pick(policies)}
      if (parent) {
        const k=pick([0,1,2,3,4,5,6,7])
        if (k<4) genes.extra.splice(k,1)
        else if (k<6) genes.cards[k-4]=pick(offers)
        else if (k===6) genes.relic=pick(treasures)
        else genes.policy=pick(policies)
      }
      fill(genes)
      genes.cards.sort((a,b)=>a-b)
      return genes
    }
    const width=10, train=4, test=c.runs, finalists=4
    let done=0
    const budget=c.generations*width*train+finalists*test*2
    function trial(g,from,n,capSize) {
      let score=0,wins=0,hp=0,turns=0
      const bosses={}
      for (let i=0;i<n;i++) {
        const s=start(c,nextSeed(c.seed,from+i),capSize,g.extra,g.relic)
        for (const v of g.cards) s.deck.push({v,k:2,p:4,id:s.serial++})
        s.floor=7;s.journey.pending=1;s.route=[]
        battle(s.boss)
        fight(g.policy)
        const won=+(s.mode==='won')
        wins+=won; hp+=s.hp; turns+=s.turn
        score+=100*won+50*(1-s.life/s.full)+25*s.hp/s.max+10/s.turn
        const b=bosses[foes[s.foe][0]]??={visits:0,wins:0}
        b.visits++;b.wins+=won
        progress(++done/budget)
      }
      return {score:score/n,wins,rate:wins/n,hp:hp/n,turns:turns/n,bosses}
    }
    const history=[], seen=new Set(), board=[]
    for (let generation=0;generation<c.generations;generation++) {
      const parents=board.slice(0,4)
      for (let k=0;k<width;k++) {
        let g,key,tries=0
        do {
          g=mutate(parents.length && k<8 && tries++<20 ? pick(parents).genes : null)
          if (!generation && !k && c.tier===3)
            g=fill({extra:builds.unity.filter(i=>pool.includes(i)),cards:[1,2],relic:'echo',policy:'adapt'})
          key=JSON.stringify(g)
        } while (seen.has(key))
        seen.add(key)
        board.push({genes:g,training:trial(g,0,train,0)})
      }
      board.sort((a,b)=>b.training.score-a.training.score)
      history.push(board[0].training.score)
    }
    const rows=board.slice(0,finalists).map(({genes:g,training})=>({
      ...g,names:g.extra.map(title),treasure:relics[g.relic][0],training,
      current:trial(g,train,test,0),capped:trial(g,train,test,c.cap)
    }))
    return {history,train,firstTest:nextSeed(c.seed,train),tested:seen.size,rows}
  }

  const experiments={draft,overlap,campaign,search}
  function run(kind,options={},progress=()=>{}) {
    if (!Object.hasOwn(experiments,kind)) throw Error('Unknown experiment')
    const c={tier:3,job:1,mode:'normal',seed:42,cap:2,suit:2,build:'starter',
      compare:'cap',left:1,right:3,runs:20,policy:'all',reward:0,generations:4}
    for (const [k,v] of Object.entries(options)) {
      if (!Object.hasOwn(c,k)) throw Error('Unknown option '+k)
      c[k]=typeof c[k]==='number'?Number(v):v
    }
    for (const [k,min,max] of [['tier',0,3],['job',0,2],['seed',1,4294967295],
      ['cap',1,4],['suit',0,2],['runs',1,10000],['reward',0,2],['generations',1,100]]) {
      if (!Number.isInteger(c[k])||c[k]<min||c[k]>max) throw Error(k+' must be an integer from '+min+' to '+max)
    }
    if (!['card','cap'].includes(c.compare) || ![c.left,c.right].every(r=>r===0||ranks.includes(r)))
      throw Error('Invalid campaign comparison')
    if (c.tier===0 && options.job==null) c.job=0
    if (!jobPool(c.tier).includes(c.job)) throw Error('Scholar unavailable at this tier')
    if (!Object.hasOwn(levels,c.mode)||!Object.hasOwn(builds,c.build)||![...policies,'all'].includes(c.policy))
      throw Error('Invalid difficulty, build or policy')
    c.extra=builds[c.build].filter(i=>seqGrade[i]<=c.tier)
    try {
      return {kind,config:c,tier:grades[c.tier][0],scholar:scholars[c.job][0],difficulty:levels[c.mode][0],
        extras:c.extra.map(title),...experiments[kind](c,progress)}
    } finally {match=original;handMatches=allMatches}
  }
  return {run}
})()
