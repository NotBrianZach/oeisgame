'use strict'
const fs = require('node:fs')
const path = require('node:path')
const read = p => fs.readFileSync(path.resolve(__dirname,p),'utf8')
const lab = Function(read('../game/engine.js')+'\n'+read('model.js')+'\nreturn BalanceLab')()
module.exports = lab
if (require.main===module) {
  const [kind='draft',...args]=process.argv.slice(2)
  try {
    const options={}
    for (const arg of args) {
      const pair=/^--(\w+)=(.+)$/.exec(arg)
      if (!pair) throw Error('Use --name=value')
      options[pair[1]]=pair[2]
    }
    console.log(JSON.stringify(lab.run(kind,options),null,2))
  } catch (e) {
    console.error(e.message+'\nUsage: node lab/run.cjs draft|overlap|campaign|search [--seed=42 --tier=3 --runs=20 --cap=2]')
    process.exitCode=1
  }
}
