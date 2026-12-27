// Test routing and Web Audio lifecycles without audio hardware.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const callbacks={},sources=[],requests=[]
const dom={
 hidden:false,addEventListener(key,fn){callbacks[key]=fn},getElementById(){return null}
}
const noop=()=>{}
class Context{
 currentTime=0
 createOscillator(){return {frequency:{},connect:noop,start(t){assert(t>=0)},stop:noop}}
 state='running'
 createGain(){return {connect:noop,gain:{setValueAtTime:noop,exponentialRampToValueAtTime:noop,cancelScheduledValues:noop,setTargetAtTime:noop}}}
 createBufferSource(){
  const source={connect:noop,start(_,offset){this.offset=offset;sources.push(this)},stop(){this.stopped=true}}
  return source
 }
 decodeAudioData(url){return {url,duration:32}}
}
const ctx=vm.createContext({document:dom,window:dom,location:{protocol:'https:'},AudioContext:Context,
 game:{querySelector:()=>({})},modal:{},save:noop,popup:noop,btn:noop,refreshHead:noop,settings:noop,
 fetch(url){
  requests.push(url)
  assert(fs.statSync('game/'+url).size>50000)
  return Promise.resolve({ok:true,arrayBuffer:async()=>url})
 }})
vm.runInContext(['engine','melody','music'].map(n=>fs.readFileSync('game/'+n+'.js','utf8')).join('\n')+
 '\nlet audio;newGame(false,"",1,7);Object.assign(globalThis,{score,castMusic,state,meta,getContext:()=>audio})',ctx)
const {state:s,score,meta}=ctx
const tick=()=>new Promise(r=>setImmediate(r))
async function test(){
 assert.deepEqual(fs.readdirSync('game/music').sort(),Object.keys(score.tracks).map(k=>k+'.mp3').sort())
 for(let [i,name] of ['garden','forest','forest','city','city','stars'].entries())
  assert.equal(score.cue({mode:'battle',floor:i+1,foe:1}),name)
 for(let [id,name] of [[5,'king'],[10,'meridian'],[11,'serpent']])
  assert.equal(score.cue({mode:'battle',floor:7,foe:id}),name)
 score.sync();assert.equal(requests.length,0)
 callbacks.click({});await tick()
 assert.equal(sources.length,1);assert(sources[0].loop)
 const cm=ctx.castMusic
 for(let [key,line] of Object.entries(cm.bars)){
  assert.equal(line.length,16,key)
  for(let chord of line)assert(cm.chords[chord])
 }
 let notes=cm.plan('garden',[1,4,9,16],31.94,32)
 assert.deepEqual(Array.from(notes,n=>n.pitch),[62,77,62,89,77,65,89])
 assert.equal(notes[4].offset-notes[0].offset,2)
 assert.deepEqual(Array.from(cm.terms({nums:[2,3,6],hits:[24]})),[3,6,2])
 assert(score.spell({trans:{out:[3,5,7]}}))
 score.action('castMusic');assert(!score.spell({trans:{out:[3,5,7]}}));score.action('castMusic')
 ctx.getContext().currentTime=5
 score.sync();assert.equal(sources.length,1)
 s.mode='reward';score.sync();await tick()
 assert(sources[0].stopped);assert.equal(sources.at(-1).buffer.url,'music/rest.mp3')
 s.mode='road';score.sync();assert.equal(sources.length,2)
 s.mode='battle';score.sync();await tick()
 assert.equal(sources.at(-1).offset,5);assert.equal(requests.length,2)
 score.action('track','city');score.action('track','king');await tick()
 assert.equal(sources.length,4);assert.equal(sources.at(-1).buffer.url,'music/king.mp3')
 score.leave();await tick()
 assert.equal(sources.at(-1).offset,5)
 dom.hidden=true;callbacks.visibilitychange();assert(sources.at(-1).stopped)
 dom.hidden=false;callbacks.visibilitychange();await tick()
 assert(!sources.at(-1).stopped)
 score.action('music');assert.equal(meta.music,false);assert(sources.at(-1).stopped)
 score.action('music');await tick()
 meta.sound=false;score.sync();assert(sources.at(-1).stopped)
 meta.sound=true;s.mode='won';score.sync();await tick()
 assert.equal(sources.at(-1).loop,false)
 sources.at(-1).onended()
 const count=sources.length;score.sync();await tick();assert.equal(sources.length,count)
 console.log('Music verified · ten cues, resume, scene changes, preview races, visibility, mute and endings')
}
test().catch(e=>{console.error(e);process.exitCode=1})
