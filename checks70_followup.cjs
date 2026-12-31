// Run from source with node checks70_followup.cjs. No device or external network required.
const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true})
 try{
  for(const lang of ['zh-CN','en','ja','zh-TW']){
   const page=await browser.newPage({viewport:{width:400,height:830},isMobile:true,hasTouch:true})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   await page.route('**/*',route=>{
    const {host,pathname:path}=new URL(route.request().url())
    if(host!=='browse.invalid')return route.abort()
    if(path==='/'||/^\/[\w.-]+\.js$/.test(path))return route.fulfill({path:'assets/'+(path==='/'?'index.html':path.slice(1))})
    if(path==='/ai/state')return route.fulfill({json:{installed:true,supported:true,progress:-1}})
    if(path.startsWith('/raw/'))return route.fulfill({body:''})
    return route.fulfill({json:{items:[],total_count:0}})
   })
   await page.addInitScript(l=>Object.assign(localStorage,{auto:'1',chosenTarget:l,translationV4:'1',legalAgreed59:'1',seenTour:'1',aiDigest:'0',mtMode:'online'}),lang)
   await page.goto('https://browse.invalid/')
   await page.evaluate(()=>Promise.all([accountReady,aiInit,packInit]))
   const sample=await page.evaluate(()=>{
    const row={n:'review/player',d:'An Android music player',t:['audio-player','content-filtering','innertube'],vote:1,c:'安卓',s:42,l:'Kotlin'}
    const el=document.createElement('div')
    el.innerHTML=slide(row,0)
    return {tags:[...el.querySelectorAll('.topics span')].map(x=>x.textContent),
     codeTags:['cplusplus','cpp','csharp','epic-game','nodejs'].map(labelForTopic),
     labels:['build-tool','android-tv','apple-tv','blu-ray','ad-free','anime','epic-games','oddbrand-kit'].map(labelForTopic),
     profile:buildTasteProfile([row],[],[],[]).summary}
   })
   assert(sample.tags.includes('InnerTube'))
   assert.deepEqual(sample.codeTags,['C++','C++','C#','Epic Games','Node.js'])
   assert.deepEqual(sample.labels.slice(-2),['Epic Games','oddbrand-kit'])
   if(lang==='zh-CN'){
    assert.deepEqual(sample.labels.slice(0,6),['构建工具','Android TV','Apple TV','蓝光','无广告','动漫'])
    assert(sample.tags.includes('音频播放器')&&sample.tags.includes('内容过滤'))
    assert(!sample.profile.includes('audio player'))
   }
   if(lang==='zh-TW')assert.deepEqual(sample.labels.slice(3,6),['藍光','無廣告','動漫'])
   if(lang==='en'||lang==='ja')assert(!/浏览器插件|框架|影音媒体/.test(sample.tags.join()))
   if(lang==='en')assert(!/\p{Script=Han}/u.test(sample.profile))
   if(lang==='zh-CN'){
    const cases=await page.evaluate(()=>{
     previews?.disconnect()
     const results=[]
     const lead='可以离线管理个人笔记，联网后同步内容。'
     const raw='# Notes\n\nSave your notes locally and sync them when a connection is available. Supports offline editing.'
     const r={n:'review/notes',d:'A simple way to manage personal notes online and offline.',t:['note-taking'],s:52,l:'Kotlin',c:'推荐'}
     for(const scenario of ['lead','both','off','language','mode','version']){
      ls.aiDigest=scenario==='off'?'0':'1'
      initialFeed=true
      ls.nextCards=JSON.stringify({target:scenario==='language'?'ja':target,mode:scenario==='mode'?'other':mtChoice,digestVersion:scenario==='version'?2:3,
       next:[{r,ai:true,lead,detail:scenario==='both'?'支持笔记全文搜索和离线编辑。':'',raw}]})
      items=takeNext()
      deck.innerHTML=slide(items[0],0)
      const card=deck.firstElementChild,read=()=>card.querySelector('.purpose').textContent===lead
      const first=read()
      refineCard(card,items[0],raw)
      results.push([scenario,first,read(),!!card.dataset.ai])
     }
     return results
    })
    for(const [name,...values] of cases)assert.deepEqual(values,Array(3).fill(['lead','both'].includes(name)),name)
   }
   await page.route('**/account/profile*',route=>route.fulfill({json:{linked:true,status:401}}))
   await page.evaluate(()=>{linked=true;uid='local-test';login()})
   await page.waitForFunction(()=>$('accountNote')?.textContent===accountT().invalidToken)
   assert.equal(await page.textContent('#profileBadge'),'!')
   await page.evaluate(()=>tokenHelp())
   assert.equal(await page.getAttribute('#linkNative','href'),'gitbrowse://account/link')
   assert.equal(await page.locator('input[type=password]').count(),0)
   assert.deepEqual(errors,[])
   await page.close()
  }
  console.log('PASS card labels, profile, partial/full AI resume, disabled and mismatched cache guards')
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})

