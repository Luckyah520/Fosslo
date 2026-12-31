// Keep real WebView DOM, observers and AI queue. Only replace network/model results.
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({headless:true,channel:'msedge'})
 try{
  const page=await browser.newPage({viewport:{width:393,height:820},isMobile:true,hasTouch:true,locale:'zh-CN',serviceWorkers:'block'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/*',route=>{
   const {host,pathname:p}=new URL(route.request().url())
   if(host!=='browse.invalid')return route.abort()
   if(p==='/'||/^\/[\w.-]+\.js$/.test(p))return route.fulfill({path:'assets/'+(p==='/'?'index.html':p.slice(1))})
   if(p==='/ai/state')return route.fulfill({json:{installed:true,supported:true,progress:-1}})
   return route.fulfill({json:{}})
  })
  await page.addInitScript(()=>Object.assign(localStorage,{auto:'0',translationV4:'1',legalAgreed59:'1',seenTour:'1',aiDigest:'0',mtMode:'ai'}))
  await page.goto('https://browse.invalid/')
  await page.evaluate(async()=>{
   await Promise.all([accountReady,aiInit,packInit])
   window.calls=[]
   const native=json
   json=async url=>{
    if(!/^\/ai\/(tr|sum)\?/.test(url))return native(url)
    calls.push(decodeURIComponent(url))
    await new Promise(r=>setTimeout(r,30))
    return {text:url.startsWith('/ai/sum')?'把手机里的音乐同步到局域网内的音箱。':'可以在不同的房间分别调整播放音量。'}
   }
   previewReadme=async r=>'# Music\nSync your songs between speakers over the local network.\n## Features\n- Adjust volume in separate rooms with '+r.n
   refineCard=(a,r)=>{
    const el=a.querySelector('.excerpt')
    el.textContent='Adjust the volume separately in each room with this audio player.'
    delete el.dataset.translated
    observer?.observe(el)
   }
  })
  for(const view of ['prefs','find','fav','rank','reader','disabled']){
   await page.evaluate(view=>{
    if($('sheet').open)$('sheet').close()
    navigate('home')
    gen++;exhausted=true
    ls.auto=ls.aiDigest=view==='disabled'?'0':'1'
    items=Array.from({length:6},(_,i)=>({n:view+'/Music'+i,s:52,d:'Sync your music to speakers over the local network.'}))
    render()
    if(view==='reader')modal('<div id=content>README</div>')
    else navigate(view==='disabled'?'prefs':view)
   },view)
   if(view==='disabled')await page.waitForTimeout(350)
   else await page.waitForFunction(()=>Array.from(deck.querySelectorAll('article')).slice(0,4)
    .every(a=>a.dataset.ai&&a.querySelector('.excerpt').textContent.includes('音量')),null,{timeout:3500})
    .catch(async e=>{throw Error(view+' '+JSON.stringify(await page.evaluate(()=>Array.from(deck.querySelectorAll('article')).map(a=>[a.dataset.ai,a.querySelector('.excerpt').textContent])))+' '+e.message)})
   const state=await page.evaluate(()=>({view:$('sheet').open?'reader':activePage,scroll:deck.scrollTop,
    rows:Array.from(deck.querySelectorAll('article')).map(a=>[!!a.dataset.ai,a.querySelector('.excerpt').textContent.includes('音量')])}))
   assert.equal(state.view,view==='disabled'?'prefs':view)
   assert.equal(state.scroll,0)
   assert.equal(state.rows.length,6)
   state.rows.forEach(([sum,tr],i)=>assert.deepEqual([sum,tr],Array(2).fill(view!=='disabled'&&i<4)))
   console.log('PASS feed work behind',view)
  }
  const interrupted=await page.evaluate(async()=>{
   const order=[]
   let release,started
   const ready=new Promise(r=>started=r)
   const prev=json
   json=async url=>{
    const kind=url.split('?')[0]
    order.push(kind)
    if(kind==='/ai/stop'){release();return {}}
    if(kind==='/ai/explain')return {text:'可以按房间单独设置音量。'}
    if(order.length===1){
     await new Promise(r=>{release=r;started()})
     return {text:''}
    }
    return {text:'把音乐同步到不同房间的音箱。'}
   }
   ls.aiDigest='1';activePage='home'
   deck.querySelectorAll('article').forEach((a,i)=>{delete a.dataset.ai;delete a.dataset.waiting;delete a.dataset.noDigest;aiDocs.set(items[i], 'Sync your music to speakers over the local network.')})
   aiResults.clear();aiJobs.clear()
   visibleDigest()
   await ready
   const answer=await localExplain('music','如何调音量？',()=>true)
   await new Promise(r=>setTimeout(r,200))
   json=prev
   const firstCard=deck.querySelector('article[data-i="0"]')
   return {order,answer,ai:firstCard?.dataset.ai,waiting:firstCard?.dataset.waiting,noDigest:firstCard?.dataset.noDigest,jobsLeft:aiJobs.size}
  })
  assert.deepEqual(interrupted.order.slice(0,4),['/ai/sum','/ai/stop','/ai/explain','/ai/sum'])
  assert(interrupted.order.length>=4)
  assert(interrupted.answer)
  assert.equal(interrupted.ai,'1')
  assert.equal(interrupted.waiting,undefined)
  assert.equal(interrupted.noDigest,undefined)
  assert.equal(interrupted.jobsLeft,0)
  console.log('PASS explicit AI question takes priority, then interrupted feed digest recovers')
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
