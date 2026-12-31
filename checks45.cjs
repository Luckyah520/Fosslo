const assert=require('node:assert/strict'),html=require('fs').readFileSync('assets/index.html','utf8')
const block=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)))
const keep=new Function(block('function keepLiteral','async function translatePart')+'return keepLiteral')()
for(const s of ['SixLabors.ImageSharp','codecov','NuGet','API','.NET'])assert(keep(s))
assert(!keep('A graphics library for .NET'))
const check=new Function('assert','return (async()=>{'+block('let aiTimer,','function stopJobs()')+`
const ls={aiDigest:'1'},target='zh-CN',document={hidden:false},activePage='home',sheet={open:false},$=()=>sheet
let aiReady=true
const rows=[],offline={},calls=[],items=Array.from({length:7},(_,i)=>({n:'test/app'+i})),observer=null
const Briefing={similar:()=>false},deck={classList:{contains:()=>false},clientHeight:500,scrollTop:0,querySelector:s=>rows[Number(s.match(/\\d+/)[0])]}
let finish
const json=async url=>{calls.push(decodeURIComponent(url));if(calls.length===2)await new Promise(r=>finish=r);return {text:'把手机里的音乐同步到局域网内的音箱。'}}
for(const r of items){
 aiDocs.set(r,'This program syncs music from phones to speakers on your local network.')
 rows.push({dataset:{},isConnected:true,querySelector(){return {dataset:{}}}})
}
const wait=()=>new Promise(res=>setTimeout(res,150))
visibleDigest();await wait();assert.equal(calls.length,2)
deck.scrollTop=500;visibleDigest();await wait();finish();await wait()
assert(rows[1].dataset.ai);assert(rows[4].dataset.ai)
assert.equal(calls.length,5)
assert(calls.every((s,i)=>s.startsWith('/ai/sum?q=test/app'+i)))
console.log('PASS ImageSharp literals, in-flight swipe, no duplicated jobs or account API')
})()`)
check(assert).catch(e=>{console.error(e);process.exitCode=1})