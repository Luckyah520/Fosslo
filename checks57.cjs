const fs=require('fs'),assert=require('node:assert/strict')
const src=fs.readFileSync(process.argv[2]||'assets/index.html','utf8')
const slice=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)))
const run=new Function('assert','return (async()=>{'+
slice('function polishChinese(', 'function translatedParts(').split('\nfunction ')[0]+
slice(' function translateVisible(', '  watcher=new IntersectionObserver(entries=>').replace('function translateVisible','async function translateVisible')+
`
  for(const el of nodes)queue.add(el)
  await run()
 }
 let rev=0,trAttempts=0,retryTimer,watcher,reading=true,epoch=1
 const updateSummary=()=>{},state={},$=()=>state,d={open:true},area={isConnected:true},useAI=()=>true,aiReady=true,target='zh-CN',common={},linkLabels=new Map()
 const readerLabel=()=>undefined
const packInstalled=false,usePack=()=>false,revealed=()=>true,needs=()=>true,keepLiteral=()=>false,skipEnglishModel=()=>false
 const innerHeight=900,document={hidden:false},r={n:'example/repo'},aiFastMode=()=>enabled,modeEpoch=1
 const skippedAI=new WeakSet(),drafts=new WeakSet(),original=new Map(),inlinePlans=new Map(),fastCache=new Map()
 const nodes=['Install version 42 now.','Do not remove the file.'].map(src=>({src,firstChild:{nodeType:3,isConnected:true},dataset:{},isConnected:true,getBoundingClientRect:()=>({top:160,bottom:180})}))
 let batches,singles,enabled,answer,cache
 async function localBatchTr(){if(++batches>1){d.open=false;throw Error('repeat')}return answer}
 async function tr(s){singles++;return s.includes('42')?'安装版本 42。':'不要移除文件。'}
 for(const test of ['empty','bad','partial','off','ok']){
  enabled=test!=='off';cache=new Map();batches=singles=0;original.clear();d.open=true
  answer=test==='partial'?['安装版本 42。','']:test==='empty'?[]:test==='bad'?['安装版本。','移除文件。']:['安装版本 42。','不要移除文件。']
  for(const el of nodes)el.firstChild.data=el.src
  await translateVisible()
  console.log(test,batches,singles,nodes.map(el=>el.firstChild.data))
  assert.equal(batches,enabled?1:0);assert.equal(singles,test==='ok'?0:test==='partial'?1:2)
  assert.deepEqual(nodes.map(el=>el.firstChild.data),['安装版本 42。','不要移除文件。'])
  assert(![...cache.values()].includes(''))
 }
})()`)
run(assert).catch(e=>{console.error(e);process.exitCode=1})

const priority=new Function('assert','return (async()=>{'+slice('let aiTimer,','function digest(')+`
 const aiReady=true,document={hidden:false},log=[]
 const json=async url=>{log.push(url.split('?')[0]);return {text:'已处理'}}
 let resume
 const gate=new Promise(r=>{resume=r})
 const whenSwipeIdle=()=>gate
 const feed=localJob('sum','feed',()=>true)
 await Promise.resolve()
 const body=localJob('tr','body',()=>true,true)
 const ask=localJob('explain','question',()=>true,true)
 resume()
 await Promise.all([feed,body,ask])
 assert.deepEqual(log,['/ai/explain','/ai/tr','/ai/sum'])
 console.log('PASS question and reader over waiting prefetch')
})()`)
priority(assert).catch(e=>{console.error(e);process.exitCode=1})
