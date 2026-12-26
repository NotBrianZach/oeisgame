'use strict'
const assert=require('node:assert/strict')
const {run}=require('./run.cjs')
const close=(x,y)=>assert.ok(Math.abs(x-y)<.005,x+' expected '+y)
const baseline=run('draft')
assert.equal(baseline.hands,18564)
assert.equal(baseline.rows.length,14)
assert.equal(baseline.rows.filter(r=>r.offered).length,12)
assert.equal(baseline.rows[0].rank,1)
close(baseline.rows[0].gain,11.60)
const one=baseline.rows.find(r=>r.rank===1)
close(one.gain,11.60)
close(one.triple*100,83.44)
const unity=run('draft',{build:'unity'})
assert.equal(unity.rows[0].rank,1)
close(unity.rows[0].gain,19.39)
close(unity.rows[0].capped,14.26)
for(const row of unity.rows) assert.ok(row.gain>=0 && row.capped>=0 && row.improves<=1)
const atlas=run('overlap')
assert.equal(atlas.size,63)
assert.equal(atlas.ones,47)
assert.equal(atlas.rows.find(r=>r.terms.join()==='1,1,2').count,13)
const settings={mode:'master',runs:5,seed:4294967295,build:'unity',cap:1}
const a=run('campaign',settings)
for(const r of a.rows) {
  assert.equal(r.outcomes[1].seed,1)
  assert.equal(r.wins+r.floors.reduce((t,f)=>t+f.deaths,0),5)
  assert.equal(r.floors[0].visits,5)
  if (r.cap) { assert.equal(r.maxStack,1); assert.equal(r.multi,0) }
}
for (const p of a.paired) {
  const [base,test]=a.rows.filter(r=>r.policy===p.policy)
  assert.equal(test.wins-base.wins,p.gained-p.lost)
}
const same=run('campaign',{compare:'card',left:1,right:1,runs:4,mode:'hard'})
for (let i=0;i<same.rows.length;i+=2) assert.deepEqual(same.rows[i],same.rows[i+1])
for(const tier of [0,1,2,3]){
  const d=run('campaign',{tier,policy:'adapt',runs:2,reward:1})
  assert.equal(d.rows.length,2)
  assert.equal(run('overlap',{tier}).size,[23,42,55,63][tier])
}
const search={seed:18,generations:2,runs:3,mode:'master'}
const b=run('search',search)
assert.equal(b.firstTest,22)
assert.equal(b.tested,20)
assert.ok(b.history[1]>=b.history[0])
for(const g of b.rows){
  assert.equal(new Set(g.extra).size,4)
  // Nothing the Analyst already opens with, and nothing only the others can draft.
  assert.ok(!g.extra.some(i=>[0,3,4,5,6,8,12,13,1,2,7,10,46].includes(i)))
  assert.equal(g.cards.length,2)
  assert.equal(Object.values(g.current.bosses).reduce((n,w)=>n+w.visits,0),3)
}
assert.deepEqual(run('campaign',settings),a)
assert.deepEqual(run('search',search),b)
assert.throws(()=>run('campaign',{runs:0}))
assert.throws(()=>run('draft',{job:1,tier:0}))
assert.throws(()=>run('campaign',{seed:0}))
assert.throws(()=>run('campaign',{bad:1}))
console.log('Balance Lab checks passed')
