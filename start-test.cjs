// The start screen and the three saves, driven through the page's own clicks.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const scripts=[...fs.readFileSync('game/index.html','utf8').matchAll(/<script src="([^"]+)"/g)].map(m=>m[1])
const source=scripts.map(f=>fs.readFileSync('game/'+f,'utf8')).join('\n;')
function open(box={},full=false){
 const on={},nodes={}
 const node=()=>({innerHTML:'',className:'',style:{},dataset:{},open:false,classList:{add(){},remove(){},toggle(){}},
  addEventListener(){},querySelector:()=>null,querySelectorAll:()=>[],getBoundingClientRect:()=>({}),focus(){},
  showModal(){this.open=true},close(){this.open=false}})
 const document={hidden:false,activeElement:{tagName:'BODY'},body:node(),documentElement:node(),createElement:node,
  getElementById:id=>['game','modal','toast','live'].includes(id)?nodes[id]??=node():null,querySelector:()=>null,querySelectorAll:()=>[],
  addEventListener:(k,f)=>{(on[k]??=[]).push(f)}}
 const localStorage={getItem:k=>box[k]??null,setItem(k,v){if(full)throw new Error('full');box[k]=String(v)},removeItem(k){delete box[k]}}
 const ctx=vm.createContext({document,localStorage,location:{protocol:'https:'},console,setTimeout:()=>0,clearTimeout(){},requestAnimationFrame:()=>0,
  AudioContext:class{constructor(){throw new Error('silent')}},matchMedia:()=>({matches:false}),addEventListener(){},structuredClone})
 ctx.window=ctx
 vm.runInContext(source,ctx)
 const run=code=>vm.runInContext(code,ctx)
 return {box,run,html:()=>nodes.game.innerHTML,modal:nodes.modal,
  tap:cmd=>run('action('+JSON.stringify(cmd)+')'),
  key:key=>on.keydown.forEach(f=>f({key,preventDefault(){}}))}
}
const rows=html=>[...html.matchAll(/<li class="ssRow">([\s\S]*?)<\/li>/g)].map(m=>m[1].replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim())
const ok=(name,fn)=>{fn();console.log('  ok  '+name)}
console.log('start screen')
ok('it lists three saves with settings and the guide, and stores no run',()=>{
 const g=open()
 assert.deepEqual(rows(g.html()),['Save 1 New game','Save 2 New game','Save 3 New game'])
 assert.match(g.html(),/data-cmd="settings">Settings</);assert.match(g.html(),/data-cmd="manual:0">Game guide</)
 assert.deepEqual(Object.keys(g.box),['breaker.options'])
 g.key('1');g.key('e');assert.equal(g.run('onStart'),true,'game keys do nothing here')
})
ok('settings and the guide open without a save, and return to it',()=>{
 const g=open()
 g.tap('settings');assert.match(g.modal.innerHTML,/Soundtrack/);assert.doesNotMatch(g.modal.innerHTML,/New run/)
 g.tap('toggle');assert.equal(JSON.parse(g.box['breaker.options']).sound,false)
 g.tap('music');g.tap('close')
 g.tap('manual:0');assert.match(g.modal.innerHTML,/Field Guide/);assert.doesNotMatch(g.modal.innerHTML,/Facing/)
 g.tap('close');assert.equal(rows(g.html()).length,3)
})
ok('a run in one save leaves the others alone',()=>{
 const g=open()
 g.tap('slot:1');assert.equal(g.box['breaker.s2.v1'],undefined,'choosing a scholar is not progress yet')
 g.tap('begin');assert(g.box['breaker.s2.v1']);assert.equal(g.box['breaker.v1'],undefined)
 g.run('state.floor=3;meta.wins=2;save()');g.tap('start')
 const r=rows(g.html());assert.match(r[1],/^Save 2 · Today Floor 3 of 7 .*2 wins/);assert.match(r[0],/New game/)
 g.tap('slot:0');assert.equal(g.run('meta.wins'),0,'unlocks belong to a save');g.tap('start')
 g.tap('slot:1');assert.deepEqual([g.run('state.floor'),g.run('meta.wins')],[3,2])
 assert.match(rows(open(g.box).html())[1],/Floor 3/,'it is there after a reload')
})
ok('a save from before there were three is save 1, sound settings included',()=>{
 const old=open();old.tap('slot:0');old.tap('begin')
 const {state,meta}=JSON.parse(old.box['breaker.v1'])
 const g=open({'breaker.v1':JSON.stringify({state:{...state,floor:4},meta:{...meta,sound:false,musicVolume:12,wins:5}})})
 assert.match(rows(g.html())[0],/^Save 1 Floor 4 of 7 .*5 wins/)
 g.tap('slot:0');assert.deepEqual([g.run('state.floor'),g.run('meta.wins'),g.run('meta.sound'),g.run('meta.musicVolume')],[4,5,false,12])
 g.tap('start');g.tap('slot:2');assert.equal(g.run('meta.sound'),false,'every save uses the same sound settings')
})
ok('erasing asks first and takes one save',()=>{
 const g=open()
 for(const n of [0,2]){g.tap('slot:'+n);g.tap('begin');g.tap('start')}
 g.tap('wipe:2');assert.match(g.modal.innerHTML,/Erase save 3\?/);assert(g.box['breaker.s3.v1'])
 g.tap('burn:2');assert.equal(g.box['breaker.s3.v1'],undefined);assert(g.box['breaker.v1']);assert.match(rows(g.html())[2],/New game/)
})
ok('a damaged save does not block the others',()=>{
 const g=open({'breaker.v1':'{"state":{"floor":2,"mode":"battle"}}','breaker.s2.v1':'{oops'})
 assert.equal(rows(g.html()).length,3)
 const quiet=g.run('console.error');g.run('console.error=()=>{}');g.tap('slot:0');g.run('console').error=quiet
 assert.equal(g.run('onStart'),true);assert.equal(JSON.parse(g.box['breaker.v1']).state.floor,2,'it is left as it was')
 g.tap('slot:2');assert.equal(g.run('onStart'),false)
})
ok('with storage full, a run lasts until the tab closes',()=>{
 const g=open({},true);g.tap('slot:0');g.tap('begin');g.run('state.floor=2;save()');g.tap('start')
 assert.match(g.html(),/not storing progress/);assert.match(rows(g.html())[0],/Floor 2/)
 g.tap('slot:0');assert.equal(g.run('state.floor'),2)
})
console.log('Start screen verified · three saves, shared sound, nothing lost')
