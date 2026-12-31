const assert=require('node:assert/strict')
const fs=require('node:fs')
const {chromium}=require('playwright-core')
;(async()=>{
 const src=fs.readFileSync('assets/index.html','utf8')
 assert.match(fs.readFileSync('Main.java','utf8'),/pt-PT.*pt-BR|pt-BR.*pt-PT/,'Android target normalization missing')
 const browser=await chromium.launch({channel:'msedge',headless:true})
 try{
  const page=await browser.newPage()
  await page.route('**/*',route=>{
   const u=new URL(route.request().url())
   if(u.host!=='browse.invalid')return route.abort()
   if(u.pathname==='/'||/^\/[\w.-]+\.js$/.test(u.pathname))return route.fulfill({path:'assets/'+(u.pathname==='/'?'index.html':u.pathname.slice(1))})
   if(u.pathname==='/ai/state')return route.fulfill({json:{installed:false,supported:true,progress:-1}})
   if(u.pathname.startsWith('/raw/'))return route.fulfill({body:''})
   return route.fulfill({json:{items:[],total_count:0}})
  })
  await page.addInitScript(()=>!localStorage.translationV4&&Object.assign(localStorage,{auto:'1',chosenTarget:'zh-CN',translationV4:'1',legalAgreed59:'1',seenTour:'1',aiDigest:'0',mtMode:'offline'}))
  await page.goto('https://browse.invalid/')
  await page.evaluate(()=>Promise.all([accountReady,aiInit,packInit]))
  const result=await page.evaluate(()=>{
   const samples={
    en:'This tool can sync files with your server and run tasks.',
    es:'Hola, esta herramienta funciona y puede sincronizar archivos.',
    fr:'Bonjour, ceci est un outil simple avec une interface claire.',
    de:'Hallo, dies ist ein einfaches Werkzeug und es funktioniert.',
    pt:'Olá, isto é uma ferramenta simples para sincronizar arquivos.',
    it:'Ciao, questo strumento è semplice e funziona bene.',
    ru:'Это простой инструмент для работы с файлами.',
    ja:'これはファイルを管理するための簡単なツールです。',
    ko:'이 도구는 파일을 관리하는 간단한 프로그램입니다.',
    zh:'这是一个简单的文件管理工具。',
    nl:'Dit is een eenvoudig hulpmiddel voor bestanden.',
    tr:'Bu, dosyaları yönetmek için basit bir araçtır.',
    id:'Ini adalah alat sederhana untuk mengelola berkas.',
    vi:'Đây là một công cụ đơn giản để quản lý tệp.'
   }
   return {
    target,targetBase:targetLanguageBase('pt-PT'),
    query:aiLangQuery('pt-PT'),
    hints:Object.fromEntries(Object.entries(samples).map(([k,v])=>[k,sourceLanguageHint(v)])),
    skip:Object.fromEntries(Object.entries(samples).map(([k,v])=>[k,skipEnglishModel(v)])),
    scripts:{pt:validAiScript('Uma tradução simples.','pt-PT'),ar:validAiScript('هذه ترجمة بسيطة','ar'),hi:validAiScript('यह एक सरल अनुवाद है','hi'),el:validAiScript('Αυτή είναι μια μετάφραση','el')}
   }
  })
  assert.equal(result.target,'zh-CN')
  assert.equal(result.targetBase,'pt')
  assert.equal(result.query,'&lang=pt')
  for(const [lang,expected] of Object.entries({en:'en',es:'es',fr:'fr',de:'de',pt:'pt',it:'it',ru:'ru',ja:'ja',ko:'ko',zh:'zh',nl:'nl',tr:'tr',id:'id',vi:'vi'}))assert.equal(result.hints[lang],expected,lang+' source detection')
  for(const lang of ['es','fr','de','pt','it','ru','ja','ko','zh','nl','tr','id','vi'])assert.equal(result.skip[lang],true,lang+' must avoid English-only offline pack')
  assert.equal(result.skip.en,false)
  assert.deepEqual(result.scripts,{pt:true,ar:true,hi:true,el:true})
  const guard=await page.evaluate(()=>[
   validAiScript('可以在不同的房间分别调整播放音量。','zh-CN'),
   validAiScript('可以在不同的房間分別調整播放音量。','zh-TW'),
   validAiScript('Parfait 是一款开源无广告的第三方客户端，支持离线阅读。','ja'),
   validAiScript('このツールを使うと写真を整理できます。','ja'),
   validAiScript('This is a desktop app that allows you to use Apple Notes on Windows.','fr'),
   validAiScript('Cette application permet de gérer vos notes sur votre appareil.','fr'),
   polishMultilingual('Proyecto de retos semanales de la comunidad','Proyecto de retos semanales de la comunidad','fr')
  ])
  assert.deepEqual(guard,[true,true,false,true,false,true,''])
  await page.evaluate(()=>{ls.chosenTarget='fr';ls.aiDraft='1';ls.mtMode='offline'})
  await page.reload()
  const routing=await page.evaluate(async()=>{
   await Promise.all([accountReady,aiInit,packInit])
   const sent=[],out='Cette application vous permet de gérer vos fichiers.'
   aiReady=true
   localJob=async(kind,text)=>{sent.push(kind+aiLangQuery());return out}
   translateOffline=async()=>{sent.push('pack');return out}
   googleText=async()=>{sent.push('online');return out}
   cache.clear()
   const result=[]
   packInstalled=true
   result.push(await tr('This program helps you manage your files.'))
   result.push(await tr('Esta herramienta sirve para gestionar los archivos.'))
   result.push(await tr('このツールは写真を整理します。'))
   result.push(await tr('Diese Anwendung hilft dir mit den Dateien.'))
   const fr='Cette application est un outil pour les photos.'
   result.push((await tr(fr))===fr)
   packInstalled=false
   result.push(await tr('This program lets you browse your files.'))
   aiReady=false
   const es='Esta herramienta funciona para todos los usuarios.'
   result.push((await tr(es))===es)
   return {sent,ok:result.every(x=>x===true||x===out),mode:mtChoice}
  })
  assert.deepEqual(routing,{sent:['pack','tr&lang=fr','tr&lang=fr','tr&lang=fr','tr&lang=fr'],ok:true,mode:'offline'})
  console.log('PASS multilingual target normalization, source detection, offline routing and script validation')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})



