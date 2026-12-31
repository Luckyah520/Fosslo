const assert=require('node:assert/strict'),html=require('fs').readFileSync('assets/index.html','utf8')
const block=html.slice(html.indexOf('let aiTimer,'),html.indexOf('function stopJobs()'))
const run=new Function('assert', 'return (async()=>{'+block+String.raw`
const ls={},target='zh-CN',document={hidden:false},activePage='home',sheet={open:false},$=()=>sheet
let aiReady=true
const rows=[],offline={},calls=[],items=Array.from({length:6},(_,i)=>({n:'test/app'+i})),observer=null
const Briefing={similar:()=>false},deck={classList:{contains:()=>false},clientHeight:500,scrollTop:0,querySelector:s=>rows[Number(s.match(/\d+/)[0])]}
const json=async url=>{calls.push(decodeURIComponent(url));return {text:'给开发者生成自动化测试用的样本。'}}
for(const r of items){
 aiDocs.set(r,'# Title\nA real description of the useful software for testing the generator.\n~~~js\nsecret42\n~~~')
 rows.push({dataset:{},isConnected:true,querySelector(){return {dataset:{}}}})
}
assert(!aiMode())
ls.aiDigest='1'
assert(aiMode())
const wait=()=>new Promise(res=>setTimeout(res,620))
visibleDigest();await wait()
assert.equal(calls.length,4)
assert(calls.every((s,i)=>s.startsWith('/ai/sum?q=test/app'+i)&&!s.includes('secret42')))
deck.scrollTop=500;visibleDigest();await wait()
assert.equal(calls.length,5)
assert(rows[3].dataset.ai)
const next=items[5],raw=aiDocs.get(next)
await Promise.all([digest(next,raw,()=>false),digest(next,raw,()=>true)])
assert.equal(calls.length,6)
assert(await digest(next,raw,()=>true))
assert.equal(calls.length,6)
document.hidden=true
assert.equal(await localJob('tr','Hello',()=>true),'')
assert.equal(calls.length,6)
console.log('PASS AI opt-in, visible + 3, Markdown filtering, cache, detail takeover, background pause')
})()`)
run(assert).catch(e=>{console.error(e);process.exitCode=1})
