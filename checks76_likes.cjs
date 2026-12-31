// Offline integration checks for profile reset, Star sync, privacy and cache isolation.
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true})
 try{
 const page=await browser.newPage({viewport:{width:360,height:780},isMobile:true,hasTouch:true})
 const errors=[],calls=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(4800)
 let slot='A',fail=false
 const row=name=>({full_name:name,language:'Rust',topics:['systems'],description:'Public project',stargazers_count:10,private:false})
 await page.route('**/*',async route=>{
  const req=route.request(),url=new URL(req.url()),p=url.pathname
  if(url.host!=='browse.invalid')return route.abort()
  if(p==='/'||/^\/[\w.-]+\.js$/.test(p))return route.fulfill({path:'assets/'+(p==='/'?'index.html':p.slice(1))})
  let json={items:[],total_count:0,installed:false}
  if(p==='/active')json={linked:true,slot,login:'mock',avatar:'https://avatars.githubusercontent.com/u/1'}
  if(p==='/account/starred'){
   const n=Number(url.searchParams.get('page'))
   calls.push([slot,n,req.method(),req.headers()['x-star-slot']])
   json=fail&&n===2?{status:503}:{status:200,more:n<3,items:n===1?[row('A/liked'),row('A/skipped'),row('star/one'),{...row('hidden/private'),private:true}]:n===2?[]:[row('STAR/ONE'),row('star/two')]}
  }
  return route.fulfill({json})
 })
 await page.addInitScript(()=>{
  if(localStorage.seeded)return
  const vote=(n,vote)=>({n,vote,at:Date.now()-1000,l:'Rust',t:['rust'],c:'开发'})
  Object.assign(localStorage,{seeded:'1',chosenTarget:'zh-CN',auto:'0',translationV4:'1',legalAgreed59:'1',seenTour:'1',aiDigest:'0',mirrorConsentDone:'1',
   swipeVotes:JSON.stringify([vote('a/liked',1),vote('a/skipped',-1)]),pickedTopics54:'["AI"]',starSignals39:'["A",[{"n":"a/older","newStar":true,"l":"Rust","t":["rust"]}]]',interest60:'[{"n":"a/read","w":0.5,"t":["photo"]}]'})
 })
 const open=async status=>{
  await page.goto('https://browse.invalid/')
  await page.waitForFunction(expect=>starStatus===expect,status)
  await page.click('#fav')
 }
 const list=()=>page.evaluate(()=>allLikes().map(keyOf))
 await open('ok')
 assert.deepEqual(calls,[1,2,3].map(n=>['A',n,'GET','A']))
 assert.deepEqual(await list(),['a/liked','star/one','star/two'])
 const old=await page.evaluate(()=>localStorage.swipeVotes)
 await page.click('#tasteClear');await page.click('#confirmCancel')
 assert.equal(await page.evaluate(()=>weights().size>0),true)
 await page.click('#tasteClear');await page.click('#confirmOk')
 await page.waitForFunction(()=>!$('tasteClear'))
 const check=async()=>assert.deepEqual(await page.evaluate(()=>[weights().size,buildTasteProfile().ready,proUserProfile().proRatio,localStorage.swipeVotes,choice({n:'a/skipped'}),pickedTopics.length,stars.length,activePage,$('fav').classList.contains('on')]),[0,false,0,old,-1,0,0,'fav',true])
 await check()
 await open('ok');await check()
 assert.deepEqual(await list(),['a/liked','star/one','star/two'])
 await page.locator('.likeRemove').nth(1).click()
 assert.deepEqual(await list(),['a/liked','star/two'])
 await page.evaluate(()=>refreshStarLikes(true))
 assert.deepEqual(await list(),['a/liked','star/two'])
 fail=true
 await open('error')
 await page.waitForFunction(()=>allLikes().length===2)
 assert.deepEqual(await list(),['a/liked','star/two'])
 slot='B'
 await open('error')
 assert.deepEqual(await list(),['a/liked'])
 assert.equal(await page.evaluate(()=>{recordInterest({n:'new/project',t:['art']});return weights().get('art')>0}),true)
 assert.equal(await page.evaluate(()=>{localStorage.removeItem('interest60');storeVotes(Array.from({length:15},(_,i)=>({n:'game/g'+i,c:'游戏',t:['toy'],at:Date.now(),vote:-1})));return proUserProfile().proRatio}),0)
 assert.deepEqual(errors,[])
 console.log('PASS profile clear, cancel, restart, relearn, no inverse bias, paginated Star sync, deduplication, exclusions, local hide, offline rollback and account isolation')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
