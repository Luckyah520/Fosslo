// Regression checks for local Likes across Search, Rankings and Repo Detail.
// Offline deterministic fixtures only; asserts zero remote GitHub Star write calls.
const assert=require('node:assert/strict')
const path=require('node:path')
const {chromium}=require('playwright-core')

const locales=['zh-CN','zh-TW','en','ja','ko','fr','de','es','ru','pt','pt-PT','it']
const root=process.env.FOSSLO_ASSETS||path.join(__dirname,'assets')

function gate(){
 let open
 const promise=new Promise(resolve=>{open=resolve})
 return {promise,open}
}

function overlaps(a,b){
 if(!a||!b)return false
 return a.x<b.x+b.width-0.5&&a.x+a.width>b.x+0.5&&a.y<b.y+b.height-0.5&&a.y+a.height>b.y+0.5
}

;(async()=>{
 const launchOpts=process.env.PLAYWRIGHT_CHROME?{executablePath:process.env.PLAYWRIGHT_CHROME,headless:true}:{channel:'msedge',headless:true}
 const browser=await chromium.launch(launchOpts)
 try{
  // 1. Core functional flow: Search Muse, Rankings case-insensitive dedup + slow redraw + scroll + reload,
  // Detail sync from both entries, GitHub Star imported hide/unhide, local dislike upgrade, unlinked mode,
  // storage write failure rollback, keyboard interaction, zero nested buttons, zero Star write API calls.
  const page=await browser.newPage({viewport:{width:360,height:780},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
  page.setDefaultTimeout(7000)
  const errors=[],starWrites=[]
  page.on('pageerror',e=>errors.push(e.message))
  let linkedMode=true,holdReadme=null

  await page.route('**/*',async route=>{
   const req=route.request(),u=new URL(req.url()),p=u.pathname
   if(u.host!=='browse.invalid')return route.abort()
   if(req.method()!=='GET'&&/star/i.test(p))starWrites.push([req.method(),p])
   if(p==='/'||/^\/[\w.-]+\.js$/.test(p))return route.fulfill({path:path.join(root,p==='/'?'index.html':p.slice(1))})
   if(p==='/ai/state')return route.fulfill({json:{installed:false,supported:false,progress:-1}})
   if(p==='/active')return route.fulfill({json:linkedMode?{linked:true,slot:'A',login:'mock',avatar:'https://avatars.githubusercontent.com/u/1'}:{linked:false}})
   if(p==='/account/starred'){
    const pg=Number(u.searchParams.get('page')||1)
    return route.fulfill({json:{status:200,more:false,items:pg===1?[{full_name:'star/imported',language:'Rust',topics:['audio'],description:'Imported GitHub star project',stargazers_count:321,private:false}]:[]}})
   }
   if(p==='/search'){
    const q=(u.searchParams.get('q')||'').toLowerCase()
    if(q.includes('muse')){
     return route.fulfill({json:{total_count:4,items:[
      {full_name:'muse-org/Muse',language:'TypeScript',topics:['music','player'],description:'Open source Muse audio tool',stargazers_count:1420,private:false},
      {full_name:'star/imported',language:'Rust',topics:['audio'],description:'Imported GitHub star project',stargazers_count:321,private:false},
      {full_name:'team/disliked',language:'Go',topics:['cli'],description:'Previously skipped CLI tool',stargazers_count:88,private:false},
      {full_name:'very-long-organization-name/super-long-repository-name-for-mobile-layout-verification',language:'Kotlin',topics:['android','ui'],description:'Long name layout verification repo',stargazers_count:987654,private:false}
     ]}})
    }
    return route.fulfill({json:{total_count:0,items:[]}})
   }
   if(p==='/ranking/1'){
    const rows=[
     {n:'Team/Alpha',gain:12345,s:45678,l:'Rust',d:'Daily top rising project.',t:['rust','cli']},
     ...Array.from({length:12},(_,idx)=>({n:'org/daily-'+idx,gain:500-idx*10,s:1000+idx,l:'Go',d:'Filler daily repo '+idx,t:['tool']}))
    ]
    return route.fulfill({body:rows.map(x=>JSON.stringify(x)).join('\n')+'\n'})
   }
   if(p==='/ranking/7'){
    const rows=[
     {n:'team/alpha',gain:54321,s:45678,l:'Rust',d:'Weekly top rising project.',t:['rust','cli']},
     {n:'very-long-organization-name/super-long-repository-name-for-mobile-layout-verification',gain:99999,s:987654,l:'Kotlin',d:'Long ranking repo for overlap check.',t:['android']}
    ]
    return route.fulfill({body:rows.map(x=>JSON.stringify(x)).join('\n')+'\n'})
   }
   if(p==='/raw/Team/Alpha'||p==='/raw/team/alpha'){
    if(holdReadme)await holdReadme.promise
    return route.fulfill({body:'# Alpha\n\nDetailed README for Alpha.'})
   }
   if(p.startsWith('/raw/'))return route.fulfill({body:'# Demo\n\nSample project README.'})
   return route.fulfill({json:{items:[],total_count:0,direct:true,google:true,proxy:true,installed:false}})
  })

  await page.addInitScript(()=>{
   const nativeStorage=window.localStorage
   Object.defineProperty(window,'localStorage',{configurable:true,value:new Proxy(nativeStorage,{
    get:(target,key)=>{const value=Reflect.get(target,key,target);return typeof value==='function'?value.bind(target):value},
    set:(target,key,value)=>{if(window.__fossloFailStorageKey===key)throw new Error('QuotaExceededError');return Reflect.set(target,key,value)}
   })})
   if(localStorage.seeded90)return
   Object.assign(localStorage,{
    seeded90:'1',chosenTarget:'zh-CN',auto:'0',translationV4:'1',legalAgreed59:'1',seenTour:'1',aiDigest:'0',mtMode:'offline',mirrorConsentDone:'1',
    swipeVotes:JSON.stringify([{n:'team/disliked',vote:-1,at:Date.now()-5000,l:'Go',t:['cli'],c:'开发',d:'Previously skipped CLI tool',s:88}])
   })
  })

  await page.goto('https://browse.invalid/')
  await page.evaluate(()=>Promise.all([accountReady,aiInit,packInit]))
  await page.waitForFunction(()=>starStatus==='ok')

  // Search "Muse" and click heart directly
  await page.click('#find')
  await page.fill('#term','Muse')
  await page.click('#search button[type=submit]')
  await page.locator('#results .result').first().waitFor({state:'visible'})
  assert.equal(await page.evaluate(()=>document.querySelectorAll('button button').length),0,'must never nest buttons')

  const rowFor=(list,key)=>page.locator(list+' .result').filter({has:page.locator('.likeToggle[data-like-key="'+key+'"]')})
  const museRow=rowFor('#results','muse-org/muse')
  const museHeart=museRow.locator('.likeToggle')
  assert.equal(await museHeart.getAttribute('aria-pressed'),'false')
  await museHeart.click()
  assert.equal(await museHeart.getAttribute('aria-pressed'),'true')
  assert.equal(await page.evaluate(()=>activePage),'find','clicking heart must keep user on search page')
  assert.equal(await page.evaluate(()=>$('sheet').open),false,'clicking heart must not open detail sheet')

  // Check Likes page contains muse-org/muse exactly once
  await page.click('#fav')
  const likesAfterMuse=await page.evaluate(()=>allLikes().map(keyOf))
  assert.equal(likesAfterMuse.filter(k=>k==='muse-org/muse').length,1)
  assert.ok(likesAfterMuse.includes('star/imported'))

  // Back to Search: test imported GitHub Star local hide/unhide + local dislike upgrade
  await page.click('#find')
  const starHeart=rowFor('#results','star/imported').locator('.likeToggle')
  assert.equal(await starHeart.getAttribute('aria-pressed'),'true','imported GitHub star starts liked')
  await page.evaluate(()=>window.__fossloFailStorageKey='starHidden76')
  await starHeart.click()
  assert.equal(await starHeart.getAttribute('aria-pressed'),'true','failed imported-star hide must restore its heart')
  assert.equal(await page.evaluate(()=>hiddenStars.has('star/imported')),false,'failed imported-star hide must roll back memory state')
  await page.evaluate(()=>window.__fossloFailStorageKey='')
  await starHeart.click()
  assert.equal(await starHeart.getAttribute('aria-pressed'),'false','imported star hidden locally')
  assert.equal(await page.evaluate(()=>allLikes().map(keyOf).includes('star/imported')),false)
  assert.equal(await page.evaluate(()=>votes.some(x=>keyOf(x)==='star/imported')),false,'imported star hide must not pollute swipeVotes')
  await starHeart.click()
  assert.equal(await starHeart.getAttribute('aria-pressed'),'true','imported star restored locally')

  const dislikedHeart=rowFor('#results','team/disliked').locator('.likeToggle')
  assert.equal(await dislikedHeart.getAttribute('aria-pressed'),'false','disliked repo must not show as liked')
  await dislikedHeart.click()
  assert.equal(await dislikedHeart.getAttribute('aria-pressed'),'true')
  assert.equal(await page.evaluate(()=>choice({n:'team/disliked'})),1)
  await dislikedHeart.click()
  assert.equal(await dislikedHeart.getAttribute('aria-pressed'),'false')
  assert.equal(await page.evaluate(()=>choice({n:'team/disliked'})),0,'unliking must never turn into dislike (-1)')

  // Enter Detail from Search, toggle #detailLike, close, verify search row syncs
  await museRow.locator('.resultMain').click()
  await page.locator('#detailLike').waitFor({state:'visible'})
  assert.equal(await page.locator('#detailLike').getAttribute('aria-pressed'),'true')
  await page.locator('#detailLike').click()
  assert.equal(await page.locator('#detailLike').getAttribute('aria-pressed'),'false')
  await page.locator('#sheet .sheet-close').click()
  assert.equal(await museHeart.getAttribute('aria-pressed'),'false','search row heart must sync after detail close')

  // Keyboard toggle on search heart
  await museHeart.focus()
  await page.keyboard.press('Enter')
  assert.equal(await museHeart.getAttribute('aria-pressed'),'true','Enter key should toggle heart')

  // Rankings: daily Team/Alpha with slow README, scroll preservation, switch to weekly team/alpha, detail sync, reload persistence
  holdReadme=gate()
  await page.click('#home')
  await page.click('#rankBtn')
  await page.locator('#rankList .result').first().waitFor({state:'visible'})
  assert.equal(await page.evaluate(()=>document.querySelectorAll('button button').length),0,'rank must never nest buttons')

  // Scroll down a bit, click heart on a lower row, ensure scrollTop does not jump back to 0
  await page.evaluate(()=>{$('rankPage').scrollTop=220})
  const beforeScroll=await page.evaluate(()=>$('rankPage').scrollTop)
  const fifthRankHeart=page.locator('#rankList .rankLike[data-like-key="org/daily-3"]')
  await fifthRankHeart.click()
  assert.equal(await fifthRankHeart.getAttribute('aria-pressed'),'true')
  assert.ok(Math.abs((await page.evaluate(()=>$('rankPage').scrollTop))-beforeScroll)<=4,'scroll position must stay in place')

  // Like Team/Alpha before slow README finishes, then resolve README and verify state & single-bind
  await page.evaluate(()=>{$('rankPage').scrollTop=0})
  const alphaRankHeart=page.locator('#rankList .rankLike[data-like-key="team/alpha"]')
  await alphaRankHeart.click()
  assert.equal(await alphaRankHeart.getAttribute('aria-pressed'),'true')
  holdReadme.open();holdReadme=null
  await page.waitForFunction(()=>rankBusy===0)
  assert.equal(await alphaRankHeart.getAttribute('aria-pressed'),'true','async completeRank redraw must preserve liked state')

  // Switch to weekly ranking where repo is lowercase team/alpha
  await page.click('#rankPeriodBtn')
  await page.locator('#rankTabs button').nth(1).click()
  await page.locator('#rankList .result').first().waitFor({state:'visible'})
  const weeklyAlphaHeart=page.locator('#rankList .rankLike[data-like-key="team/alpha"]')
  assert.equal(await weeklyAlphaHeart.getAttribute('aria-pressed'),'true','case-insensitive dedup across daily/weekly')

  // Enter Detail from Ranking, unlike via #detailLike, close, verify weekly rank heart syncs & choice is 0
  await page.locator('#rankList .rankRow').filter({has:page.locator('.rankLike[data-like-key="team/alpha"]')}).locator('.rankMain').click()
  await page.locator('#detailLike').waitFor({state:'visible'})
  assert.equal(await page.locator('#detailLike').getAttribute('aria-pressed'),'true')
  await page.locator('#detailLike').click()
  assert.equal(await page.locator('#detailLike').getAttribute('aria-pressed'),'false')
  assert.equal(await page.evaluate(()=>choice({n:'Team/Alpha'})),0,'unlike from detail must not set -1')
  await page.locator('#sheet .sheet-close').click()
  assert.equal(await weeklyAlphaHeart.getAttribute('aria-pressed'),'false','rank row heart must sync after detail close')

  // Re-like weeklyAlphaHeart and verify persistence across reload
  await weeklyAlphaHeart.click()
  assert.equal(await weeklyAlphaHeart.getAttribute('aria-pressed'),'true')
  await page.reload()
  await page.evaluate(()=>Promise.all([accountReady,aiInit,packInit]))
  await page.click('#rankBtn')
  await page.locator('#rankList .result').first().waitFor({state:'visible'})
  assert.equal(await page.locator('#rankList .rankLike[data-like-key="team/alpha"]').getAttribute('aria-pressed'),'true','like persists across reload')

  // Storage write failure rollback check (must not show fake success or flip heart)
  const failedState=await page.evaluate(()=>{
   window.__fossloFailStorageKey='swipeVotes'
   try{
    const btn=document.querySelector('#rankList .rankLike[data-like-key="org/daily-0"]')
    const before=btn.getAttribute('aria-pressed')
    btn.click()
    return {before,after:btn.getAttribute('aria-pressed'),inVotes:votes.some(x=>keyOf(x)==='org/daily-0')}
   }finally{window.__fossloFailStorageKey=''}
  })
  assert.equal(failedState.before,'false')
  assert.equal(failedState.after,'false','storage failure must restore original heart state')
  assert.equal(failedState.inVotes,false,'storage failure must not mutate votes')

  // Unlinked (logged-out) mode check
  linkedMode=false
  await page.reload()
  await page.evaluate(()=>Promise.all([accountReady,aiInit,packInit]))
  await page.click('#find')
  await page.fill('#term','Muse')
  await page.click('#search button[type=submit]')
  await page.locator('#results .result').first().waitFor({state:'visible'})
  const unlinkedHeart=rowFor('#results','muse-org/muse').locator('.likeToggle')
  assert.equal(await unlinkedHeart.getAttribute('aria-pressed'),'true')
  await unlinkedHeart.click()
  assert.equal(await unlinkedHeart.getAttribute('aria-pressed'),'false')
  assert.deepEqual(starWrites,[],'must NEVER call remote GitHub Star/Unstar write endpoints')
  assert.deepEqual(errors,[])
  await page.close()

  // 2. Multi-device (320, 360, landscape 780x360, tablet 820x1180) + Light/Dark + 12 locales geometry check
  const viewports=[
   {name:'narrow-320',width:320,height:568,theme:'default'},
   {name:'mobile-360-dark',width:360,height:780,theme:'obsidian'},
   {name:'landscape-780',width:780,height:360,theme:'default'},
   {name:'tablet-820-dark',width:820,height:1180,theme:'obsidian'}
  ]
  for(let idx=0;idx<locales.length;idx++){
   const locale=locales[idx],vp=viewports[idx%viewports.length]
   const p2=await browser.newPage({viewport:{width:vp.width,height:vp.height},isMobile:vp.width<600,hasTouch:true,reducedMotion:'reduce'})
   const p2Err=[]
   p2.on('pageerror',e=>p2Err.push(e.message))
   await p2.route('**/*',async route=>{
    const u=new URL(route.request().url()),pn=u.pathname
    if(u.host!=='browse.invalid')return route.abort()
    if(pn==='/'||/^\/[\w.-]+\.js$/.test(pn))return route.fulfill({path:path.join(root,pn==='/'?'index.html':pn.slice(1))})
    if(pn==='/ai/state')return route.fulfill({json:{installed:false,supported:false,progress:-1}})
    if(pn==='/search')return route.fulfill({json:{total_count:2,items:[
     {full_name:'very-long-organization-name/super-long-repository-name-for-mobile-layout-verification',language:'Kotlin',topics:['android','ui'],description:'Long name layout verification repo',stargazers_count:987654,private:false},
     {full_name:'muse-org/Muse',language:'TypeScript',topics:['music'],description:'Muse audio workspace',stargazers_count:1420,private:false}
    ]}})
    if(pn==='/ranking/1')return route.fulfill({body:JSON.stringify({n:'very-long-organization-name/super-long-repository-name-for-mobile-layout-verification',gain:123456,s:987654,l:'Kotlin',d:'Long ranking repo for layout verification.',t:['android','ui']})+'\n'})
    if(pn.startsWith('/raw/'))return route.fulfill({body:'# Long Repo\n\nVerification README.'})
    return route.fulfill({json:{items:[],total_count:0,direct:true,google:true,proxy:true,installed:false}})
   })
   await p2.addInitScript(({lang,theme})=>Object.assign(localStorage,{chosenTarget:lang,theme,translationV4:'1',legalAgreed59:'1',seenTour:'1',auto:'0',aiDigest:'0',mtMode:'offline',mirrorConsentDone:'1'}),{lang:locale,theme:vp.theme})
   await p2.goto('https://browse.invalid/')
   await p2.evaluate(()=>Promise.all([accountReady,aiInit,packInit]))

   // Search geometry check
   await p2.click('#find')
   await p2.fill('#term','Muse')
   await p2.click('#search button[type=submit]')
   await p2.locator('#results .result').first().waitFor({state:'visible'})
   const sGeo=await p2.evaluate(()=>{
    const row=document.querySelector('#results .result:has(.likeToggle[data-like-key="very-long-organization-name/super-long-repository-name-for-mobile-layout-verification"])')
    const main=row.querySelector('.resultMain').getBoundingClientRect()
    const heart=row.querySelector('.rowLike').getBoundingClientRect()
    return {main,heart,label:row.querySelector('.rowLike').getAttribute('aria-label')||''}
   })
   assert.equal(sGeo.label,await p2.evaluate(()=>likesT().add),locale+' search heart must use the localized add label')
   assert.ok(sGeo.heart.width>=30&&sGeo.heart.height>=30&&Math.abs(sGeo.heart.width-sGeo.heart.height)<=4,locale+' '+vp.name+' search heart must stay square')
   assert.equal(overlaps(sGeo.main,sGeo.heart),false,locale+' '+vp.name+' search heart must not overlap row main')

   // Rank geometry check
   await p2.click('#home')
   await p2.click('#rankBtn')
   await p2.locator('#rankList .result').first().waitFor({state:'visible'})
   const rGeo=await p2.evaluate(()=>{
    const row=document.querySelector('#rankList .result:has(.rankLike[data-like-key="very-long-organization-name/super-long-repository-name-for-mobile-layout-verification"])')
    const heart=row.querySelector('.rankLike').getBoundingClientRect()
    const gain=row.querySelector('.gain').getBoundingClientRect()
    const title=row.querySelector('strong').getBoundingClientRect()
    const desc=row.querySelector('.rankDescBox').getBoundingClientRect()
    return {heart,gain,title,desc,label:row.querySelector('.rankLike').getAttribute('aria-label')||''}
   })
   assert.equal(rGeo.label,await p2.evaluate(()=>likesT().add),locale+' rank heart must use the localized add label')
   assert.ok(rGeo.heart.width>=30&&rGeo.heart.height>=30&&Math.abs(rGeo.heart.width-rGeo.heart.height)<=4,locale+' '+vp.name+' rank heart must stay square')
   assert.equal(overlaps(rGeo.heart,rGeo.gain),false,locale+' '+vp.name+' rank heart must not overlap gain badge')
   assert.equal(overlaps(rGeo.heart,rGeo.title),false,locale+' '+vp.name+' rank heart must not overlap repo title')
   assert.equal(overlaps(rGeo.heart,rGeo.desc),false,locale+' '+vp.name+' rank heart must not overlap description box')

   // Detail header geometry check
   await p2.locator('#rankList .rankRow').filter({has:p2.locator('.rankLike[data-like-key="very-long-organization-name/super-long-repository-name-for-mobile-layout-verification"]')}).locator('.rankMain').click()
   await p2.locator('#detailLike').waitFor({state:'visible'})
   const dGeo=await p2.evaluate(()=>{
    const heart=document.querySelector('#detailLike').getBoundingClientRect()
    const close=document.querySelector('#sheet .sheet-close').getBoundingClientRect()
    const title=document.querySelector('.sheet-head .sheet-title').getBoundingClientRect()
    const total=document.querySelector('#total').getBoundingClientRect()
    return {heart,close,title,total,label:document.querySelector('#detailLike').getAttribute('aria-label')||''}
   })
   assert.equal(dGeo.label,await p2.evaluate(()=>likesT().add),locale+' detail heart must use the localized add label')
   assert.ok(dGeo.heart.width>=30&&dGeo.heart.height>=30&&Math.abs(dGeo.heart.width-dGeo.heart.height)<=4,locale+' '+vp.name+' detail heart must stay square')
   assert.equal(overlaps(dGeo.heart,dGeo.close),false,locale+' '+vp.name+' detail heart must not overlap close button')
   assert.equal(overlaps(dGeo.heart,dGeo.title),false,locale+' '+vp.name+' detail heart must not overlap title')
   assert.equal(overlaps(dGeo.heart,dGeo.total),false,locale+' '+vp.name+' detail heart must not overlap star total')

   assert.deepEqual(p2Err,[],locale+' '+vp.name+' had page errors')
   await p2.close()
  }

  console.log('PASS checks90_likes_entry: search, rank, detail, sync, dedup, storage rollback, zero Star writes, 4 viewports x light/dark x 12 locales')
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack||e);process.exitCode=1})
