'use strict'
importScripts('../game/engine.js','model.js')
onmessage = e => {
  let last=-1
  try {
    const result=BalanceLab.run(e.data.kind,e.data.options,f=>{
      const percent=Math.floor(100*f)
      if (percent!==last) postMessage({percent:last=percent})
    })
    postMessage({result})
  } catch (err) {postMessage({error:err.message})}
}
