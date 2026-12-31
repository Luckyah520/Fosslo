const assert=require('node:assert/strict'),h=require('fs').readFileSync('assets/index.html','utf8')
const section=(a,b)=>h.slice(h.indexOf(a),h.indexOf(b,h.indexOf(a)))
const test=new Function('assert','return(async()=>{'+section('let aiTimer,','function digest(')+section(' const skippedAI=', ' function translateVisible(')+`
const readerLabel=()=>undefined
const packInstalled=true,target='zh-CN',original=new Map(),cache=new Map(),inlinePlans=new WeakMap()
const revealed=()=>true,skipEnglishModel=()=>false,needs=()=>true,polishChinese=(_,s)=>s
const translateOffline=async()=>'先显示本机初译。'
const node={nodeType:3,data:'Try drawing with the mouse.',isConnected:true}
const el={isConnected:true,firstChild:node,classList:{contains:()=>true}}
fastPreview(el,()=>true)
await new Promise(r=>setTimeout(r,1))
assert.equal(original.get(node),'Try drawing with the mouse.')
assert(drafts.has(node));assert.equal(node.data,'先显示本机初译。')
const document={hidden:false},aiReady=true,log=[]
const json=async u=>{log.push(u);return {text:'测试译文'}}
await Promise.all([localJob('tr','offscreen',()=>false),localJob('sum','feed',()=>true),localJob('tr','visible',()=>true,true)])
assert.deepEqual(log,['/ai/tr?q=visible','/ai/sum?q=feed'])
console.log('PASS local preview, source retention, reading priority, stale task skip')
})()`)
test(assert).catch(e=>{console.error(e);process.exitCode=1})
