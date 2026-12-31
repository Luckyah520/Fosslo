const fs=require('node:fs'),assert=require('node:assert/strict')
const h=fs.readFileSync('assets/index.html','utf8')
const j=fs.readFileSync('Main.java','utf8')
const m=fs.readFileSync('AndroidManifest.xml','utf8')
const b=fs.readFileSync('build.ps1','utf8')

// 1. Version & brand sync 0.61 (Fosslo)
assert(h.includes('Fosslo · 0.70.1'),'index.html missing Fosslo · 0.70.1')
assert(j.includes('FossloAndroid/0.70.1'),'Main.java UA missing 0.69')
assert(m.includes('android:label="Fosslo"')&&m.includes('versionCode="71"')&&m.includes('versionName="0.70.1"'),'AndroidManifest missing Fosslo 0.69')
assert(b.includes('Fosslo-0.70.1.apk'),'build.ps1 missing 0.69')

// 2. Main.java multilingual LocalAI support & cache isolation
assert(j.includes('static String normLang(String lang)')&&j.includes('static String langLabel(String lang)'),'Main.java missing multilingual lang helpers')
assert(j.includes('String lang=u.getQueryParameter("lang")'),'Main.java aiRoute must read lang param')
assert(j.includes('String key=(translate?"T:":"S:")+l+":"+input.trim()'),'Main.java run cache key must include lang')
assert(j.includes('String key="E:"+l+":"+cleanAsk'),'Main.java explain cache key must include lang')

// 3. Behavioral test: multilingual validAiScript, aiLangOk, and &lang= routing across ja/ko/es/ru/zh-CN/en
const slice=(a,b)=>h.slice(h.indexOf(a),h.indexOf(b,h.indexOf(a)))
const mlTest=new Function('assert','return (async()=>{'+
 slice('let aiTimer,','function digest(')+
 slice('function aiFastMode()','function stopJobs()')+`
 const aiReady=true,document={hidden:false},ls={aiDigest:'1',aiFast:'1'}
 let target='ja'
 const seenUrls=[]
 const json=async url=>{
  seenUrls.push(url)
  if(url.startsWith('/ai/tr?'))return {text:'高速なローカルAIツールです。'}
  if(url.startsWith('/ai/trb?'))return {items:['高速なツールです。']}
  if(url.startsWith('/ai/explain?'))return {text:'1. これはオープンソースツールです。'}
  return {text:''}
 }
 assert.equal(aiMode(),true,'Japanese should unlock aiMode')
 assert.equal(aiFastMode(),true,'Japanese should unlock aiFastMode')
 assert.equal(validAiScript('高速なツールです','ja'),true)
 assert.equal(validAiScript('빠른 로컬 도구입니다','ko'),true)
 assert.equal(validAiScript('Herramienta rápida local','es'),true)
 assert.equal(validAiScript('Быстрый локальный инструмент','ru'),true)
 assert.equal(validAiScript('Only English','ja'),false)
 assert.equal(aiLangOk('en'),false,'English source needs no AI translation')

 const trJa=await localJob('tr','Fast local tool',()=>true,true)
 assert.equal(trJa,'高速なローカルAIツールです。')
 const trbJa=await localBatchTr(['Fast tool'],()=>true)
 assert.deepEqual(trbJa,['高速なツールです。'])
 const expJa=await localExplain('doc','How to install?',()=>true,'')
 assert.equal(expJa,'1. これはオープンソースツールです。')
 assert(seenUrls.every(u=>u.includes('&lang=ja')),'all non-zh-CN AI calls must pass &lang=ja: '+seenUrls.join(', '))

 // zh-CN omits &lang= for clean backward compatibility
 seenUrls.length=0
 target='zh-CN'
 assert.equal(aiLangQuery(),'','zh-CN should omit &lang=')
 console.log('PASS 0.60 multilingual on-device AI routing & script validation')
})()`)

// 4. Behavioral test: upgraded recommendation engine (signals, implicit interest, qualityBoost, varied SNR & 8-card fatigue, recommend dampening)
const recTest=new Function('assert',
 slice('const channels=','const names=')+
 slice('const keyOf=r=>','function syncDislikedUI()')+
 slice('const hiddenGemCategory=', 'let initialFeed=true')+`
 const ls={},names=Object.keys(channels),stars=[],manualInfo={},recentFeed=[]
 let votes=[],tab=names[0],topics=[],query=''
 const shuffle=a=>a.slice()
 // 4a. Semantic keyword extraction when topics are sparse
 const sparse={n:'local/whisper-docker',d:'Self-hosted offline privacy speech to text with local LLM agent',t:[],c:'',l:'Python',s:2500}
 const sigs=signals(sparse)
 assert(sigs.includes('ai')&&sigs.includes('self-hosted')&&sigs.includes('privacy'),'signals must extract domain tokens from sparse-topic repos: '+sigs.join(','))
 assert.equal(signals({n:'alpha/blank',d:'',t:[],c:'',l:''}).length,0,'blank repo should not get spurious tags')

 // 4b. Intentional implicit interest learning (detail / AI explain) & explicit vote precedence
 recordInterest(sparse,.35)
 assert(weights().get('ai')>0.3,'recordInterest should boost weights')
 recordInterest(sparse,.45)
 assert(weights().get('ai')>0.5&&weights().get('ai')<=0.86,'repeated interest should strengthen smoothly with cap')
 votes=[{...sparse,vote:-1}]
 assert(weights().get('ai')<0,'explicit dislike vote must override implicit interest')
 votes=[]
 delete ls.interest60

 // 4c. Hidden-gem star sweet-spot qualityBoost
 const tiny=qualityBoost({d:'short',t:[],s:10})
 const gem=qualityBoost({d:'A super clean offline-first tool for daily workflows',t:['cli','notes'],s:2500})
 const mega=qualityBoost({d:'A super clean offline-first tool for daily workflows',t:['cli','notes'],s:150000})
 assert(gem>tiny&&gem>mega,'hidden-gem (~2.5k stars) should outscore tiny and over-exposed mega repos')

 // 4d. Signal-to-noise ratio in varied() on exploit slots
 votes=[{n:'u/liked1',t:['rust-tui','cli'],c:'工具',d:'terminal tool',l:'Rust',vote:1},{n:'u/liked2',t:['rust-tui'],c:'工具',d:'',l:'Rust',vote:1}]
 const targetRepo={n:'good/tui',t:['rust-tui','cli'],c:'工具',d:'Fast terminal UI for git',l:'Rust',s:3200}
 const neutralRepo={n:'other/plain',t:['cooking'],c:'效率',d:'Recipe book for home chefs',l:'JavaScript',s:3200}
 let wins=0
 for(let k=0;k<40;k++){
  const res=varied([neutralRepo,targetRepo],2,[],null)
  if(res[0].n==='good/tui')wins++
 }
 assert(wins>=36,'exploit slot SNR should strongly favor high-affinity repo (wins='+wins+'/40)')

 // 4e. 8-card rolling owner fatigue suppresses same-owner repetition beyond 3 cards
 votes=[]
 const prior=[
  {n:'sameorg/repo0',t:['a'],c:'工具',d:'',l:'',s:2000},
  {n:'org1/r1',t:['b'],c:'效率',d:'',l:'',s:2000},
  {n:'org2/r2',t:['c'],c:'AI',d:'',l:'',s:2000},
  {n:'org3/r3',t:['d'],c:'安卓',d:'',l:'',s:2000},
  {n:'org4/r4',t:['e'],c:'开源',d:'',l:'',s:2000}
 ]
 const repeatOrg={n:'sameorg/repo9',t:['z'],c:'开发',d:'Another repo from sameorg',l:'',s:2000}
 const freshOrg={n:'freshorg/repo9',t:['y'],c:'开发',d:'Fresh repo from freshorg',l:'',s:2000}
 let freshWins=0
 for(let k=0;k<30;k++){
  const res=varied([repeatOrg,freshOrg],1,prior,null)
  if(res[0].n==='freshorg/repo9')freshWins++
 }
 assert(freshWins>=27,'8-card rolling fatigue should suppress same-owner repeat at distance 5 (freshWins='+freshWins+'/30)')

 // 4f. Sublinear recommend() dampening: dominant tag does not starve secondary tag
 votes=[
  ...Array.from({length:12},(_,i)=>({n:'a/dom'+i,t:['dominant'],c:'',d:'',l:'',vote:1})),
  {n:'b/sec1',t:['emerging'],c:'',d:'',l:'',vote:1}
 ]
 let secHits=0
 for(let k=0;k<300;k++){
  const [tag,label]=recommend(false)
  if(label==='兴趣推荐'&&tag==='emerging')secHits++
 }
 assert(secHits>=12,'sublinear dampening should preserve emerging tag discovery (secHits='+secHits+'/300)')
 console.log('PASS 0.60 recommendation engine (signals, implicit interest, qualityBoost, varied SNR/fatigue, recommend dampening)')
`)

Promise.resolve().then(()=>mlTest(assert)).then(()=>recTest(assert)).catch(e=>{console.error(e);process.exitCode=1})
