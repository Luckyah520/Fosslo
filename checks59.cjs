const fs=require('node:fs'),assert=require('node:assert/strict')
const h=fs.readFileSync('assets/index.html','utf8')
const j=fs.readFileSync('Main.java','utf8')
const m=fs.readFileSync('AndroidManifest.xml','utf8')
const b=fs.readFileSync('build.ps1','utf8')

// 1. Version sync 0.61
assert(h.includes('Fosslo · 0.70.1'),'index.html missing 0.69')
assert(j.includes('FossloAndroid/0.70.1'),'Main.java UA missing 0.69')
assert(m.includes('versionCode="71"')&&m.includes('versionName="0.70.1"'),'AndroidManifest missing 0.69')
assert(b.includes('Fosslo-0.70.1.apk'),'build.ps1 missing 0.69')

// 2. Multi-turn AI explain hist support in Main.java + UI thread in index.html + new Cool Silver Industrial adaptive icon
assert(j.includes('static String explain(Context ctx,String input,String ask,String hist)'),'Main.java multi-turn explain overload missing')
assert(j.includes('u.getQueryParameter("hist")'),'Main.java /ai/explain hist param missing')
assert(h.includes('id=aiExplainThread')&&h.includes('function formatExplainHist('),'index.html multi-turn explain thread missing')
assert(h.includes('stopReaderWork()'),'detail close must invoke stopReaderWork()')
assert(fs.existsSync('res/drawable/ic_bg.xml')&&fs.existsSync('res/drawable/mark_mono.xml'),'new adaptive icon background/monochrome missing')
const adaptXml=fs.readFileSync('res/drawable-v26/icon.xml','utf8')
assert(adaptXml.includes('@drawable/ic_bg')&&adaptXml.includes('@drawable/mark_mono'),'adaptive-icon must wire ic_bg and mark_mono')

// 3. Behavioral test: inlinePlans join /ai/trb batching & fallback cleanly on slot mismatch
const slice=(a,b)=>h.slice(h.indexOf(a),h.indexOf(b,h.indexOf(a)))
const batchTest=new Function('assert','return (async()=>{'+
 slice('function polishChinese(','function translatedParts(').split('\nfunction ')[0]+
 slice(' function translateVisible(','  watcher=new IntersectionObserver(entries=>').replace('function translateVisible','async function translateVisible')+`
  for(const el of nodes)queue.add(el)
  await run()
 }
 let rev=0,trAttempts=0,retryTimer,watcher,reading=true,epoch=1
 const updateSummary=()=>{},state={},$=()=>state,d={open:true},area={isConnected:true},useAI=()=>true,aiReady=true,target='zh-CN',common={},linkLabels=new Map()
 const readerLabel=()=>undefined
 const packInstalled=false,usePack=()=>false,revealed=()=>true,needs=()=>true,keepLiteral=()=>false,skipEnglishModel=()=>false
 const innerHeight=900,document={hidden:false},r={n:'example/repo'},aiFastMode=()=>true,modeEpoch=1
 const skippedAI=new WeakSet(),drafts=new WeakSet(),original=new Map(),inlinePlans=new Map(),fastCache=new Map()
 const translatedParts=(text,slots)=>text.includes('【1】')?[text]:null
 const el1={isConnected:true,dataset:{},childNodes:['orig1'],replaced:null,replaceChildren(...c){this.replaced=c},getBoundingClientRect:()=>({top:150,bottom:170})}
 const el2={isConnected:true,dataset:{},firstChild:{nodeType:3,data:'Install version 99 cleanly.',isConnected:true},getBoundingClientRect:()=>({top:180,bottom:200})}
 inlinePlans.set(el1,{src:'Run natively via 【1】 engine.',slots:['<strong>Photon</strong>']})
 const nodes=[el1,el2]
 let batches=0,singles=0,cache=new Map(),answer=['使用【1】引擎原生运行。','干净地安装版本 99。']
 async function localBatchTr(list){batches++;assert.equal(list.length,2);return answer}
 async function tr(s){singles++;return s.includes('【1】')?'通过【1】原生运行。':'安装版本 99。'}
 await translateVisible()
 assert.equal(batches,1,'inlinePlans + plain paragraph should batch into 1 call')
 assert.equal(singles,0,'valid inlinePlans batch should not fall back to single tr()')
 assert.deepEqual(el1.replaced,['使用 【1】 引擎原生运行。'])
 assert.equal(el2.firstChild.data,'干净地安装版本 99。')

 // Now test fallback when inline slot 【1】 is lost in batch output
 cache=new Map();original.clear();batches=singles=0;el1.replaced=null;el2.firstChild.data='Install version 99 cleanly.'
 answer=['丢失占位符的译文。','干净地安装版本 99。']
 await translateVisible()
 assert.equal(batches,1);assert.equal(singles,1,'corrupted inline slot must fall back to single tr() only for that element')
 assert.deepEqual(el1.replaced,['通过【1】原生运行。'])
 assert.equal(el2.firstChild.data,'干净地安装版本 99。')
 console.log('PASS 0.59 inlinePlans batching + slot fallback')
})()`)

// 4. Behavioral test: localExplain preempts active translation + stopReaderWork stops reader only
const preemptTest=new Function('assert','return (async()=>{'+
 slice('let aiTimer,','function digest(')+
 slice('function aiFastMode()','function stopJobs()')+`
 const aiReady=true,document={hidden:false},target='zh-CN',ls={}
 const log=[]
 let releaseFirst
 const json=async url=>{
  const p=url.split('?')[0]
  log.push(url)
  if(p==='/ai/trb')return new Promise(r=>{releaseFirst=()=>r({items:[]})})
  if(p==='/ai/stop'){releaseFirst&&releaseFirst();return {}}
  if(p==='/ai/explain')return {text:'1. 这是测试工具。'}
  return {text:'ok'}
 }
 const pBatch=localBatchTr(['Hello world one two.','Second line here.'],()=>true)
 await new Promise(r=>setTimeout(r,5))
 assert(activeLocal&&activeLocal.type==='trb','batch should be active')
 const pExp=localExplain('doc','怎么装？',()=>true,'总结：测试')
 const [bRes,eRes]=await Promise.all([pBatch,pExp])
 assert.equal(bRes.preempted,true,'interrupted batch must be flagged preempted')
 assert.equal(eRes,'1. 这是测试工具。')
 assert(log.some(u=>u==='/ai/stop'),'localExplain must send /ai/stop to preempt active batch')
 assert(log.some(u=>u.startsWith('/ai/explain?')&&u.includes('hist=')),'localExplain must pass hist parameter')

 // Test stopReaderWork only stops active reader tasks
 log.length=0
 activeLocal={type:'sum',reader:false,preempted:false}
 stopReaderWork()
 assert.equal(log.length,0,'stopReaderWork must not stop background home summary')
 activeLocal={type:'tr',reader:true,preempted:false}
 stopReaderWork()
 assert.deepEqual(log,['/ai/stop'],'stopReaderWork must stop active reader task')

 // Test stopExplainWork only stops active explain tasks, and localExplain preempts stale explain
 log.length=0
 activeLocal={type:'tr',reader:true,preempted:false}
 stopExplainWork()
 assert.equal(log.length,0,'stopExplainWork must not stop translation task')
 activeLocal={type:'explain',reader:true,preempted:false}
 stopExplainWork()
 assert.deepEqual(log,['/ai/stop'],'stopExplainWork must stop active explain task')
 log.length=0
 activeLocal={type:'explain',reader:true,preempted:false}
 await localExplain('doc','第二个追问',()=>true,'总结：测试')
 assert(log.includes('/ai/stop'),'localExplain must also preempt stale running explain')
 console.log('PASS 0.59 explain preemption, hist param, stopReaderWork & stopExplainWork')
})()`)

// 5. Surrogate-safe clipping in Main.java + abandoned explain bubble cleanup + legal agreement gate & notices
assert(j.includes('static String clipHead(')&&j.includes('static String clipTail('),'Main.java must guard UTF-16 surrogate pairs on clip')
assert(h.includes('if(!alive()){turn.remove()'),'runExplain must remove abandoned loading bubble on supersede')
assert(h.includes('id=legalGate')&&h.includes('id=legalOpen')&&h.includes('ls.legalAgreed59'),'index.html must include first-launch legal agreement gate and settings entry')
assert(fs.existsSync('DISCLAIMER.md')&&fs.existsSync('THIRD_PARTY_NOTICES.md'),'public repo legal disclaimer and third-party notices must exist')

Promise.all([batchTest(assert),preemptTest(assert)]).catch(e=>{console.error(e);process.exitCode=1})
