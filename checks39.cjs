// Verify real preview, rank, account, and repo functions with a request recorder.
const fs=require('node:fs'),assert=require('node:assert/strict')
const html=fs.readFileSync('assets/index.html','utf8')
const section=(a,b)=>{
 const start=html.indexOf(a),end=html.indexOf(b,start)
 assert(start>=0&&end>start,a)
 return html.slice(start,end)
}
const functions=[
 section('const surfaceCopy=', 'const offlinePackCopy='),
 section('const leaderboardCopy=', 'const newUiI18n='),
 "const displayLocale='zh-CN'",
 section('function projectText(', 'function measureExcerpt('),
 section('const mem=new Map()', '// Score only text'),
 section('let previews','const inlinePlans='),
 section('function rankBase(', 'function pumpRank('),
 section('function useProfile(', 'function tokenHelp('),
 section('function attachStar(', 'function render(')
].join('\n')
async function scenario(){
 const calls=[],net=async p=>{
  calls.push(p)
  if(p==='/active')return {linked:true,slot:'demo'}
  if(p.startsWith('/raw/'))throw Error('no README.md')
  if(p.startsWith('/star-state/'))return {status:404}
  return {stargazers_count:215}
 }
 const fetch=async(p,o)=>{assert.equal(o.headers['X-Star-Slot'],'demo');return {json:()=>net(p)}}
 const get=net,json=net,connect=()=>net('/user'),syncStars=()=>net('/stars')
 const items=[{n:'example/app',t:[],d:'',c:'安卓'}],seed=[],votes=[],manualInfo={},ls={removeItem(){}},offline={},node={isConnected:true,textContent:'',setAttribute(){},classList:{toggle(){}},parentElement:{after(){}}}
 const holder={...node,dataset:{i:'0'},querySelector:()=>null}
 const article={...holder,querySelector:id=>id==='.stage'?holder:node}
 const document={querySelectorAll:()=>[article],createElement:()=>({...node})}
 node.querySelector=()=>node; const sheet={open:true},accountReady=Promise.resolve(),$=()=>node
 let cb
 class IntersectionObserver {constructor(f){cb=f}observe(){}disconnect(){}}
 const aiMode=()=>false,sizeSummary={observe(){},disconnect(){}},excerptChanges=sizeSummary,scheduleNext=()=>{},cover=()=>{},refineCard=()=>{}
 const brief=s=>s||'',keyOf=r=>r.n.toLowerCase(),introFromReadme=()=>'',rankMeta=new Map(),target='zh-CN'
 const watchTags=()=>{},tagMarkup=()=>'',starred=()=>false,checkedStars=new Map(),restoreStars=()=>{},readList=()=>[]
 let accountPause=null,user='demo',linked=true,uid='',accountMessage='',readOnly=false,stars=[],hasMore=false,syncedStarsAt=0
 const pause=()=>new Promise(r=>setTimeout(r,10))
 preview();cb([{target:article,isIntersecting:true}]);await pause()
 assert.deepEqual(calls.filter(p=>p.startsWith('/repos/')||p.startsWith('/images/')),[],'preview on raw README miss')
 await completeRank(node,items[0]);await pause()
 assert.equal(calls.some(p=>/^\/(repos|summary|images)\//.test(p)),false,'rank enrichment')
 await reconnect()
 assert.deepEqual(calls.filter(p=>['/user','/stars'].includes(p)),[],'restoring login')
 calls.length=0
 const repoCard=items[0]
 attachStar(repoCard);await pause()
 assert.deepEqual(calls,[],'no personal star request on open')
 await Promise.all([stats(repoCard,node),stats({...repoCard},node)])
 assert.deepEqual(calls,['/repos/example/app'],'repository request coalescing')
 assert.equal(repoCard.s,215)
 await stats({n:repoCard.n},node)
 await stats({n:'other/project',s:550},node)
 assert.equal(calls.length,1,'warm or prepopulated star counts')
 await node.onclick({isTrusted:false})
 assert.equal(calls.length,1,'scripted click must not send an authenticated request')
 await node.onclick({isTrusted:true})
 assert.equal(calls[1],'/star-state/example/app')
 assert.equal(calls.length,2,'only explicit check, no mutation')
 console.log('0.39 checks passed: preview, ranking, account restore, detail, dedup, star intent')
}
assert(!/\/(?:images|summary)\//.test(section('async function cover(', "ls.removeItem('layout6')")),'cover must not load REST images')
new Function('assert',scenario.toString().replace('async function scenario(){','async function scenario(){\n'+functions+'\n')+'\nreturn scenario()')(assert).catch(e=>{console.error(e);process.exitCode=1})
