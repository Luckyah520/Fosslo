const fs=require('fs'),assert=require('node:assert/strict')
const h=fs.readFileSync('assets/index.html','utf8')
const j=fs.readFileSync('Main.java','utf8')
const m=fs.readFileSync('AndroidManifest.xml','utf8')
const b=fs.readFileSync('build.ps1','utf8')

// 1. Version sync 0.61
assert(h.includes('Fosslo · 0.70.1'),'index.html missing 0.69')
assert(j.includes('FossloAndroid/0.70.1'),'Main.java UA missing 0.69')
assert(m.includes('versionCode="71"')&&m.includes('versionName="0.70.1"'),'AndroidManifest missing 0.69')
assert(b.includes('Fosslo-0.70.1.apk'),'build.ps1 missing 0.69')

// 2. Two-finger pinch-in HUD, touch-action:none, coalesced x-drag & math
assert(h.includes('touch-action:none'),'#feed must use touch-action:none so WebView does not hijack pinch-zoom')
assert(h.includes('id=pinchHud')&&h.includes('双指合拢换一批')&&h.includes('松开换全新一批'),'pinchHud markup/labels missing')
assert(h.includes('paintDragX')&&h.includes('dragXFrame'),'horizontal drag must be rAF-coalesced')
const pinchSlice=h.slice(h.indexOf('const bound='),h.indexOf('function clearDepth('))+h.slice(h.indexOf('function pinchProgress('),h.indexOf('function hidePinchHud('))
const {pinchProgress}=new Function(pinchSlice+';return {pinchProgress}')()
assert.equal(pinchProgress(40,20).progress,0,'narrow touch under 56px should not trigger pinch')
assert.equal(pinchProgress(240,240).progress,0,'no inward motion should be 0')
assert.equal(pinchProgress(240,290).progress,0,'pinch-out should not advance progress')
const mid=pinchProgress(240,195)
assert(mid.progress>0.4&&mid.progress<0.8&&!mid.ready,'partial pinch-in should be between 0 and 1 and not ready')
const done=pinchProgress(240,130)
assert.equal(done.progress,1,'full pinch-in should reach progress 1')
assert.equal(done.ready,true,'full pinch-in should be ready')

// 3. Gesture-idle deferral & incremental observer / image decode
assert(h.includes('whenSwipeIdle')&&h.includes('isGestureActive'),'swipe idle guard missing')
assert(h.includes('img.decode'),'loadPicture must pre-decode image off-frame')
assert(h.includes('pendingRender'),'render must defer append while actively gesturing')

// 4. LocalAI dynamic context, LRU cache & prompt upgrades
assert(j.includes('java.util.LinkedHashMap<String,String>(256'),'LocalAI LRU cache must be fully qualified for race44.py')
assert(j.includes('int ctxSize=')&&j.includes('512'),'LocalAI dynamic context sizing missing')
assert(h.includes('aiCache54')&&h.includes('clearPinchState'),'persistent AI cache and pinch state cleanup missing')
assert(h.includes('initialFeed=false')&&h.includes('delete ls.nextCards'),'remix must bypass stale nextCards cache for a fresh batch')

// 5. iOS & Dev categories (even 14-item 7x2 grid), category browse header, velocity+accel physics, tour+picker
assert(h.includes("'iOS':'ios'")&&h.includes("'开发':'developer-tools'"),'iOS or Dev channel missing')
const chObj=new Function(h.slice(h.indexOf('const channels='),h.indexOf('const names='))+';return channels')()
assert.equal((Object.keys(chObj).length-1)%2,0,'browseTopics 2-column grid must have even item count with zero orphan slot')
assert(h.includes('function openCategory(')&&h.includes('id=catBar')&&h.includes('id=catSwipe'),'dedicated category browse view missing')
assert(h.includes('g.accel=')&&h.includes('effVx')&&h.includes('fastFlick'),'vertical & horizontal acceleration physics missing')
assert(h.includes('<h2>双指合拢换一批</h2>'),'two-finger pinch tutorial page missing')
assert(h.includes('id=tourTopics')&&h.includes('pickedTopics54')&&h.includes('先选几个感兴趣的分类'),'first-run category interest picker missing')

// 6. Detail-page local AI plain-language explainer & follow-up Q&A
assert(j.includes('static String explain(')&&j.includes('"/ai/explain"'),'Main.java /ai/explain endpoint missing')
assert(h.includes('id=aiExplainBtn')&&h.includes('id=aiExplainBox')&&h.includes('function localExplain('),'detail AI explainer UI/wiring missing')

// 7. Pure-offline AI speedups: Flash Attention, Q8 KV cache, batch prefill threads, /ai/trb batching & offline hybrid switch
assert(j.includes('"-fa","on"')&&j.includes('"-ctk","q8_0"')&&j.includes('"-tb",'),'LocalAI Flash Attention / Q8 KV / batch threads missing')
assert(j.includes('static String[] translateBatch(')&&j.includes('"/ai/trb"'),'Main.java /ai/trb batch translation missing')
assert(h.includes('function localBatchTr(')&&h.includes('id=aiFast')&&h.includes('function aiFastMode('),'frontend batch translation & offline hybrid switch missing')

console.log('PASS 0.58 offline AI batch/FA/Q8 speedup, AI explainer, accel physics, 14-item grid, category browse view, pinch-in gesture, tour+picker, LocalAI cache/ctx, version sync')

const gestures=h.slice(h.indexOf('let pinch=null'),h.indexOf('function release(cancel)'))
const run=new Function('assert',`
let gesture=null,settleGoal=1,settleFrame=1,blockTap=0,activePage='home',turning=false,paging=true,refreshes=0
const card={matches:()=>true,querySelector:()=>null,style:{}}
const deck={children:[card,card],scrollTop:250,clientHeight:600,classList:{contains:()=>paging}}
const $=id=>id==='sheet'?{open:false}:null,canRemix=()=>true,reduced=()=>true
const bound=(x,a,b)=>Math.min(b,Math.max(a,x)),cancelAnimationFrame=()=>{},requestAnimationFrame=()=>1
function stopPaging(i){deck.scrollTop=i*600;paging=false;settleGoal=null;settleFrame=0}
function remix(){refreshes++}
`+gestures+`
for(const cancel of [true,false]){
 activePointers.set(1,{x:0,y:0});activePointers.set(2,{x:240,y:0})
 assert(startPinch());assert.equal(deck.scrollTop,600);assert(!paging)
 activePointers.set(2,{x:130,y:0});updatePinch();assert(pinch.ready)
 finishPinch(cancel);assert.equal(refreshes,cancel?0:1)
}
`)
run(assert)
console.log('PASS interrupted settle, pinch cancellation and single refresh')

const slice55=(start,end)=>h.slice(h.indexOf(start),h.indexOf(end,h.indexOf(start)))
new Function('assert',slice55('const channels=', 'const names=')+`
const ls={pickedTopics54:'["iOS","iOS","invalid","constructor"]'},stars=[],votes=[],names=Object.keys(channels)
let activePage='prefs',query='',initialFeed=true,lastFeed={},tab='喜欢',refresh=0
const navigate=id=>activePage=id,remix=()=>refresh++,dialog={close(){}},chosen=new Set(['AI','安卓'])
`+slice55('function loadPickedTopics()', 'function fresh(')+slice55('function finishTour(', "track.addEventListener('scroll'")+`
assert.deepEqual(pickedTopics,['iOS'])
assert.equal(weights().get('ios'),1.6)
finishTour(false);assert.deepEqual(pickedTopics,['iOS']);assert.equal(refresh,0)
finishTour(true);assert.deepEqual(loadPickedTopics(),['AI','安卓']);assert.equal(refresh,1)
assert.equal(activePage,'home');assert.equal(tab,'推荐');assert.equal(weights().get('android-app'),1.6)
finishTour(true);assert.equal(refresh,1)
`)(assert)
console.log('PASS topic filtering, skip, save, weighting and single home refresh')

new Function('assert',slice55('const channels=', 'const names=')+`
const target='zh-CN',uiT=()=>({aiSearchDefaultPh:'搜索 GitHub 项目'})
let searchSeq=0,searchPageNo=4,searchQuery='',calls=0
const nodes={},$=id=>nodes[id]??={blur(){},replaceChildren(){},querySelectorAll:()=>[]}
const moreResults=()=>calls++,drawRecent=()=>{}
`+slice55("let activeCategory=", "$('resetSearch').onclick")+slice55('function searchStatusCopy(', 'function localSearch(')+slice55('function openCategory(', "$('catBar')?.querySelectorAll")+`
openCategory('开发','updated')
assert.equal(searchQuery,'topic:developer-tools archived:false stars:>20')
assert.equal(categorySort,'updated');assert.equal(calls,1);assert.equal(searchPageNo,1)
resetSearch();assert.equal(activeCategory,'');assert.equal(nodes.catBar.hidden,true)
`)(assert)
new Function('assert',`
let aiGen=1,aiReady=true,localTasks=[],document={hidden:false},calls=0
const json=async path=>{calls++;assert(path.startsWith('/ai/explain?'));assert.equal(new URLSearchParams(path.split('?')[1]).get('ask'),'A&B?');return {text:'本地结果'}}
const pumpLocal=async()=>{const task=localTasks.shift();task.resolve(await task.execute())}
`+slice55('function localExplain(', 'function stopJobs(')+`
return (async()=>{assert.equal(await localExplain('readme','A&B?',()=>true),'本地结果')
assert.equal(await localExplain('readme','cancel',()=>false),'');assert.equal(calls,1)
console.log('PASS category navigation, local-only Q&A routing and cancellation')})()
`)(assert)
