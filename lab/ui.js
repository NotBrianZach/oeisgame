'use strict'
const el=id=>document.getElementById(id)
const fields=el('fields'), report=el('report'), meter=el('meter'), go=el('go')
const tabs=[...document.querySelectorAll('[data-kind]')]
const defaults={tier:3,job:1,mode:'master',build:'unity',cap:2,seed:42,runs:20,
  generations:4,reward:0,policy:'all',suit:2,compare:'cap',left:1,right:3}
const values={...defaults}
const details={
  draft:['Every six-card draw from the 18 physical starter cards gets one extra power-4 card. We compare the best single Numbers cast before and after, allowing the player to ignore the new card.',
    'Points count damage plus block on floor one. Healing, draw, deferred effects, enemy HP and wasted block are excluded. Real play also has transformations, Index and later turns.'],
  campaign:['Each arm starts fresh on the same series of seeds. For a card test, add a power-4 card after the first reward. Later draws can diverge. A build adds its sequences from floor one.',
    'Strike maximizes immediate damage. Guard values useful block too. Adaptive also scores goals, counters and effects, tries Numbers alongside the default Index lens, and tests transforms on the first 3 or 4 visible cards.',
    'Bots take the left route, rest at trials, alternate skills by seed, buy healing when down 8 HP and shop when affordable. All redraw on a dead hand. They skip Shift, Double and borrowing.'],
  overlap:['Catalogue windows contain two to eight consecutive terms, in any card order. Each sequence counts once per window. The same terms can appear at different offsets.',
    'Starter checks the available ranks, copies and hand size. It ignores equipped spells, Index and transforms. Connectivity counts distinct other sequences sharing any window.'],
  search:['Each generation tests ten builds against the same four training seeds. The strongest four can pass on their sequences, cards, relic and policy. Doctorate includes an initial build designed around 1, 1, 2.',
    'Each trial starts at full health against the seeded final boss with up to four extra sequences, two power-4 flames and one relic. These are hypothetical combinations. No climb or upgrades are simulated.',
    'Score gives 100 for a win, up to 50 for boss HP removed, up to 25 for HP retained and 10 divided by turns. The top four are then tested on fresh seeds under both rules.']
}
const capText='The experimental cap preserves the Index lens first, then keeps the highest damage + block sequences, breaking ties in catalogue order. Removed hits also lose their effects.'
const choices={
  tier:['Complexity',['Elementary','High school','College','Doctorate']],
  job:['Scholar',['Arithmetician','Analyst','Geometer']],
  build:['Starting build',{starter:'Starter only',unity:'Unity · 1, 1, 2',shapes:'Shapes',primes:'Prime & composite'}],
  mode:['Difficulty',{study:'Study',normal:'Expedition',hard:'Expert',master:'Master'}],
  cap:['Experimental limit',{1:'1 sequence per cast',2:'2 sequences per cast',3:'3 sequences per cast',4:'4 sequences per cast'}],
  suit:['Card suit',['Sword','Shield','Flame']],
  policy:['Play style',{all:'All three',strike:'Strike',guard:'Guard',adapt:'Adaptive'}],
  reward:['Reward priority',['Relics','Sequences','Cards']],
  compare:['Comparison',{cap:'Current vs. hit cap',card:'Card vs. card'}]
}
const rankOptions=Object.fromEntries([0,1,2,3,4,5,6,7,8,9,10,11,12,13,16].map(v=>[v,v?'Rank '+v:'No card']))
choices.left=['First arm',rankOptions]
choices.right=['Second arm',rankOptions]
const number={seed:['First seed',4294967295],runs:['Seeds per arm',10000],generations:['Generations',100]}
const pct=x=>(x*100).toFixed(1)+'%', fixed=x=>x.toFixed(2)
const styles={adapt:'Adaptive',strike:'Strike',guard:'Guard'}
let kind='draft', worker
function controls(){
  if (+values.tier===0 && +values.job===1) values.job=0
  if (+values.tier===0 && ['unity','primes'].includes(values.build)) values.build='starter'
  const card=values.compare==='card'
  const keys={
    draft:['build','tier','job','suit','cap'],
    campaign:['compare',...(card?['left','right','suit']:['cap']),'build','tier','job','mode','policy','reward','seed','runs'],
    overlap:['tier'],
    search:['tier','job','mode','cap','generations','seed','runs']
  }[kind]
  fields.innerHTML=keys.map(k=>{
    if(number[k]) return '<label>'+number[k][0]+'<input required type="number" name="'+k+'" min="1" max="'+number[k][1]+'" value="'+values[k]+'"></label>'
    const [name,items]=choices[k]
    return '<label>'+name+'<select name="'+k+'">'+Object.entries(items).map(([v,text])=>{
      const disabled=+values.tier===0 && (k==='job'&&v==='1'||k==='build'&&['unity','primes'].includes(v))
      return '<option value="'+v+'" '+(disabled?'disabled ':'')+(v===String(values[k])?'selected':'')+'>'+text+'</option>'
    }).join('')+'</select></label>'
  }).join('')
  el('notes').innerHTML=[...details[kind],...(kind==='overlap'||kind==='campaign'&&card?[]:[capText])].map(x=>'<p>'+x+'</p>').join('')
}
function stop(message=''){
  worker?.terminate()
  worker=null
  go.textContent='▶  Run simulation'
  fields.disabled=false
  meter.hidden=true
  el('status').textContent=message
}
function launch(){
  if(worker){stop('Cancelled');report.textContent='Simulation stopped. Adjust the settings or start another run.';return}
  if (!el('controls').reportValidity()) return
  const options=Object.fromEntries(new FormData(el('controls')))
  report.innerHTML='<div class="panel caption" role="status">Running experiment…</div>'
  if(location.protocol==='file:'){
    report.innerHTML='<div class="panel caption">Serve the repository over HTTP to use browser workers. Run <code>python3 -m http.server 8000 --bind 127.0.0.1</code> and open <a href="http://127.0.0.1:8000/lab/">localhost:8000/lab/</a>.</div>'
    return
  }
  let current
  try {current=worker=new Worker('worker.js')} catch(e){report.textContent=e.message;return}
  fields.disabled=true
  go.textContent='Cancel run'
  meter.hidden=false;meter.value=0
  el('status').textContent='Running…'
  function error(text){stop('Run failed');report.textContent=text}
  current.onerror=e=>{if(worker===current)error(e.message||'Worker failed to load. Reload the page and retry.')}
  current.onmessage=({data})=>{
    if(worker!==current)return
    if(data.error)return error(data.error)
    if(data.result){
      stop()
      render(data.result)
    } else {
      meter.value=data.percent
      el('status').textContent=data.percent+'% complete'
    }
  }
  worker.postMessage({kind,options})
}
el('controls').onsubmit=e=>{e.preventDefault();launch()}
fields.oninput=e=>{
  const k=e.target.name
  values[k]=e.target.value
  if(k==='compare'||k==='tier'){controls();fields.elements[k].focus()}
  el('status').textContent='Run to apply changes'
}
function openTab(tab){
  stop()
  kind=tab.dataset.kind
  for(const t of tabs)t.setAttribute('aria-pressed',t===tab)
  controls()
  if (kind==='draft'||kind==='overlap') launch()
  else report.innerHTML=box(kind==='campaign'?'Compare two climbs':'Evolve a boss build',
    '<p class="paragraph">'+details[kind][0]+'</p><p class="paragraph">'+details[kind][1]+'</p><p class="caption">Set your experiment, then choose Run simulation.</p>')
}
tabs.forEach(t=>t.onclick=()=>openTab(t))
const box=(name,body,extra='')=>'<div class="panel box"><div class="boxhead"><h3>'+name+'</h3>'+extra+'</div>'+body+'</div>'
const note=t=>'<p class="caption">'+t+'</p>'
const legend=c=>'<div class="legend"><span>Current</span><span>Cap '+c+'</span></div>'
const table=(headers,rows)=>'<div class="scroll" tabindex="0"><table><thead><tr>'+headers.map(h=>'<th scope="col">'+h+'</th>').join('')+
  '</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td'+(String(v).startsWith('<i ') ? ' class="bars"':'')+'>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
const metrics=items=>'<div class="metrics">'+items.map(([k,v,s])=>'<div class="panel metric"><span class="label">'+k+'</span><strong>'+v+'</strong><small>'+s+'</small></div>').join('')+'</div>'
function headline(title,sub){
  return '<div class="heading"><div><h2>'+title+'</h2><p>'+sub+'</p></div><button id="export" class="export">↓ JSON</button></div>'
}
const bars=(a,b)=>'<i style="width:'+100*a+'%"></i>'+(b==null?'':'<i style="width:'+100*b+'%"></i>')
const detail=(name,body)=>'<details class="detail"><summary>'+name+'</summary>'+body+'</details>'
function draftView(d,c){
  const one=d.rows.find(x=>x.rank===1), best=d.rows[0]
  const max=Math.max(...d.rows.flatMap(x=>[x.gain,x.capped]))
  const diff=one.capped-one.gain
  return headline('Card value',d.hands.toLocaleString('en-US')+' hands · '+choices.build[1][c.build]+' · '+d.scholar+' · '+d.tier+' · '+choices.suit[1][c.suit]+' +4')+
    metrics([['Best rank',best.rank,'+'+fixed(best.gain)+' average points'],['Rank 1 gain','+'+fixed(one.gain),'#'+(d.rows.indexOf(one)+1)+' of '+d.rows.length+' ranks'],['Rank 1 at cap '+c.cap,'+'+fixed(one.capped),(diff>=0?'+':'')+fixed(diff)+' point change']])+
    box('Average gain per hand',table(['Rank','Damage + block','Current','Cap '+c.cap,'Improves','3+ terms','Best pick'],d.rows.map(r=>[
      '<span class="rank">'+r.rank+'</span>'+(r.offered?'':' *'),bars(r.gain/max,r.capped/max),
      '<span class="mint">'+fixed(r.gain)+'</span>','<span class="iris">'+fixed(r.capped)+'</span>',
      pct(r.improves),pct(r.triple),r.offered?pct(r.bestShare):'—'
    ]))+note('The two bars compare gains against each rule’s own baseline. Improves counts hands where the added card raises the best score. 3+ terms counts hands where it can join a cast of that length. Best pick splits ties among improving reward ranks. * Ranks 7 and 10 are comparison cards outside the draft pool.'),legend(c.cap))+
    box('Equipped sequences', '<p class="paragraph">'+d.patterns.join(' · ')+'</p>'+note('Only additions available at this complexity are equipped. This is a single-cast test. Use Campaigns to measure wins.'))
}
function campaignView(d,c){
  const a=d.rows[0],b=d.rows[1],count=d.rows.length*c.runs
  return headline('Campaign results',d.tier+' · '+d.difficulty+' · '+d.scholar+' · Seed '+c.seed)+
    metrics([['Climbs',count,c.runs+' per arm & style'],['Wins gained',d.paired.reduce((n,x)=>n+x.gained,0),b.label+' only'],['Wins lost',d.paired.reduce((n,x)=>n+x.lost,0),a.label+' only']])+
    box('Win rate',table(['Style','Arm','Wins','Rate','95% interval','Multi-hit','Peak hits'],d.rows.map(r=>[
      styles[r.policy],r.label,r.wins+'/'+c.runs,pct(r.rate),r.interval.map(pct).join(' – '),pct(r.multi),r.maxStack
    ]))+note('Wilson intervals describe each bot’s win rate. Paired changes count the same seed and style switching outcomes. Extra sequences · '+(d.extras.join(', ')||'none')+'.'))+
    box('Run breakdown',d.paired.map(p=>detail(styles[p.policy]+' · '+p.gained+' gained, '+p.lost+' lost',
      '<p>Changed seeds · '+(p.seeds.slice(0,40).join(', ')||'none')+(p.seeds.length>40?' …':'')+'</p>'+
      d.rows.filter(x=>x.policy===p.policy).map(r=>'<p>'+r.label+' · '+r.casts+' casts · '+r.distinctWinners+' distinct winning loadouts · '+fixed(r.links)+' links per run</p>'+
        '<p>Cards spent by rank · '+Object.entries(r.played).map(([v,n])=>v+' × '+n).join(' · ')+'</p>'+
        table(['Floor','Visits','Deaths','Avg turns','Avg HP lost'],r.floors.map(f=>[f.floor,f.visits,f.deaths,f.visits?fixed(f.turns/f.visits):'—',f.visits?fixed(f.damage/f.visits):'—']))+
        '<p>Boss wins · '+(Object.entries(r.bosses).map(([name,v])=>name+' '+v.wins+'/'+v.visits).join(' · ')||'none reached')+'</p>'+
        '<p>Most frequent hits per cast · '+r.activations.slice(0,6).map(x=>x.name+' '+pct(x.rate)).join(' · ')+'</p>').join(''))).join(''))
}
function overlapView(d){
  const a=d.rows[0]
  const windows=list=>table(['Terms','Matches','Sequences'],list.map(w=>[w.terms.join(', '),w.count,'<div class="wraptext">'+w.names.join(', ')+'</div>']))
  return headline('Sequence overlap',d.tier+' · All catalogue windows of length 2–8')+
    metrics([['Start with 1',d.ones+'/'+d.size,'catalogue entries'],['Top window',a.terms.join(', '),a.count+' sequences'],['Shared windows',d.rows.length,d.rows.filter(x=>x.starter).length+' fit starter cards']])+
    box('Shared by starter cards',windows(d.rows.filter(x=>x.starter)))+
    box('Connectivity',table(['Sequence','Shared neighbours','Count'],d.centrality.map(x=>[x.name,bars(x.degree/(d.size-1)),x.degree]))+
    detail('Other shared windows',windows(d.rows.filter(x=>!x.starter))))
}
function searchView(d,c){
  return headline('Boss trials',d.tier+' · '+d.difficulty+' · '+d.scholar+' · Seed '+c.seed)+
    metrics([['Builds tested',d.tested,c.generations+' generations'],['Training seeds',d.train,'per candidate'],['Fresh seeds',c.runs,'starting at '+d.firstTest]])+
    box('Finalists by training score',table(['Build','Train','Test wins','Cap '+c.cap+' wins','HP left','Turns'],d.rows.map((r,i)=>[
      (i+1)+'. '+r.treasure,fixed(r.training.score),pct(r.current.rate),pct(r.capped.rate),fixed(r.current.hp),fixed(r.current.turns)
    ]))+note('HP and turns are current-rule means on fresh seeds. Best training score by generation · '+d.history.map(fixed).join(' → ')))+
    box('Loadouts',d.rows.map((r,i)=>'<div class="detail">'+(i+1)+'. '+r.treasure+' · '+styles[r.policy]+' · Flames '+r.cards.join(' and ')+
      '<p>'+r.names.join(' · ')+'</p><p>Boss wins · '+Object.entries(r.current.bosses).map(([name,v])=>name+' '+v.wins+'/'+v.visits).join(' · ')+'</p></div>').join(''))
}
function render(d){
  report.innerHTML=({draft:draftView,campaign:campaignView,search:searchView,overlap:overlapView})[d.kind](d,d.config)
  el('export').onclick=()=>{
    const link=document.createElement('a')
    link.download='sequencebreaker-'+d.kind+'-'+d.config.seed+'.json'
    link.href=URL.createObjectURL(new Blob([JSON.stringify(d,null,2)],{type:'application/json'}))
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),3000)
  }
}
openTab(tabs[0])
