const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const locales=['zh-CN','zh-TW','en','ja','ko','fr','de','es','ru','pt','pt-PT','it']
const periods=[1,7,30,365,0]
function gate(){
 let open
 const promise=new Promise(resolve=>{open=resolve})
 return {promise,open}
}
function fixtures(period){
 const item=(n,gain)=>({n,gain,s:800,l:'Rust',d:'A public project for testing.',t:['ad-free','anime']})
 return [
  item('team/runner'+period,3),item('team/winner'+period,16),
  item('TEAM/WINNER'+period,7),item('team/zero',0),item('not-a-repository',100)
 ].map(r=>JSON.stringify(r)).join('\n')+'\n'
}
async function run(browser,locale,index){
 const viewport=index%3===0?{width:780,height:360}:{width:index%3===1?320:360,height:568}
 const page=await browser.newPage({viewport,hasTouch:true,isMobile:viewport.width<600,reducedMotion:'reduce'})
 page.setDefaultTimeout(5000)
 const errors=[],calls=[],waiting=[]
 page.on('pageerror',e=>errors.push(e.message))
 let fail=false,restricted=false,holdDay,holdReadme
 const delay=()=>{const g=gate();waiting.push(g);return g}
 try{
  await page.route('**/*',async route=>{
   const url=new URL(route.request().url()),p=url.pathname
   if(url.host!=='browse.invalid')return route.abort()
   if(p==='/'||/^\/[\w.-]+\.js$/.test(p))return route.fulfill({path:p==='/'?'assets/index.html':'assets/'+p.slice(1)})
   if(p==='/ai/state')return route.fulfill({json:{installed:false,supported:false,progress:-1}})
   if(p.startsWith('/ranking/')){
    calls.push(p)
    if(p==='/ranking/1'&&holdDay)await holdDay.promise
    if(fail)return route.fulfill({status:503,body:''})
    return route.fulfill({body:fixtures(Number(p.split('/').pop()))})
   }
   if(p.startsWith('/snapshot/')){
    const old=Date.now()-Date.parse(p.split('/').pop())>180*86400000
    return route.fulfill({body:'1,2,year,'+(old?100:147)+',0,Go,https://github.com/team/year,team,0,0,Yearly sample\n'})
   }
   if(p==='/search'&&url.searchParams.get('q')==='stars:>1000'){
    if(restricted)return route.fulfill({json:{status:422,searchRestricted:true}})
    const item={full_name:'team/total',language:'Go',topics:['game-engine'],stargazers_count:1973}
    return route.fulfill({json:{items:[item,{...item,full_name:'team/private',private:true}],total_count:2}})
   }
   if(p==='/raw/team/total'){
    if(holdReadme)await holdReadme.promise
    return route.fulfill({body:''})
   }
   if(p.startsWith('/raw/'))return route.fulfill({body:'# Test\n\nA public project for testing.'})
   return route.fulfill({json:{items:[],total_count:0,direct:true,google:true,installed:false}})
  })
  // Emulate a prior release retaining Chinese copy in a fresh daily cache.
  await page.addInitScript(lang=>Object.assign(localStorage,{
   chosenTarget:lang,translationV4:'1',legalAgreed59:'1',seenTour:'1',auto:'0',aiDigest:'0',mtMode:'offline',mirrorConsentDone:'1',
   'rank20-1':JSON.stringify({rows:[{n:'team/cached',gain:4,s:120,l:'Go',t:['anime'],d:'A cached project.'}],
    time:Date.now(),note:'旧缓存说明',source:'旧缓存来源'})
  }),locale)
  await page.goto('https://browse.invalid/')
  await page.evaluate(()=>Promise.all([accountReady,aiInit,packInit]))
  assert.equal(await page.evaluate(()=>target),locale)
  const checkText=async stage=>{
   const s=await page.evaluate(()=>[
    document.querySelector('#rankPage').innerText,
    document.querySelector('#rankTabs').getAttribute('aria-label'),
    document.querySelector('#rankBtn').getAttribute('aria-label')
   ].join(' '))
   assert.doesNotMatch(s,/旧缓存|Invalid Date|\b(?:undefined|NaN)\b/,stage)
   if(!locale.startsWith('zh')&&locale!=='ja')assert.doesNotMatch(s,/\p{Script=Han}/u,stage+' leaked Chinese text: '+s)
   if(locale==='ja')assert.doesNotMatch(s,/正在|更新于|近 \d+ 天|刷新失败|缓存|暂不可用|公开搜索|累计|按账号|已加载|个仓库|排行周期|获取项目/,stage)
   if(locale.startsWith('zh'))assert.match(s,/\p{Script=Han}/u,stage)
  }
  const title=page.locator('#rankPeriodBtn'),menu=page.locator('#rankMenu'),tabs=page.locator('#rankTabs button')
  const label=page.locator('#rankPeriodLabel'),rows=page.locator('#rankList .result'),retry=page.locator('#rankRetry')
  const note=page.locator('#rankNote'),info=page.locator('#rankInfo')
  const switchTo=async index=>{
   await title.click()
   await menu.waitFor({state:'visible'})
   assert.equal(await title.getAttribute('aria-expanded'),'true')
   assert.equal(await tabs.count(),5)
   const names=await tabs.locator('span').allTextContents()
   assert.equal(new Set(names).size,5)
   assert.ok(names.every(n=>n.trim()))
   const descriptions=await tabs.locator('small').allTextContents()
   assert.ok(descriptions.length===5&&descriptions.every(n=>n.trim()))
   await checkText('menu')
   await tabs.nth(index).click()
   assert.equal(await menu.isVisible(),false)
   assert.equal(await title.getAttribute('aria-expanded'),'false')
   assert.equal(await label.textContent(),names[index])
   assert.equal(await page.locator('#rankTabs [aria-pressed=true]').count(),1)
   assert.equal(await tabs.nth(index).getAttribute('aria-pressed'),'true')
  }
  const expectRows=async (...names)=>{
   await rows.first().waitFor({state:'attached'})
   assert.deepEqual(await rows.locator('strong').allTextContents(),names)
   assert.deepEqual(await rows.locator('.place').allTextContents(),names.map((_,i)=>String(i+1)))
   assert.ok((await note.textContent()).trim())
   assert.ok((await info.textContent()).trim())
   await checkText('rows '+names.join(','))
  }
  await page.locator('#rankBtn').click()
  await page.locator('#rankPage').waitFor({state:'visible'})
  await expectRows('cached')
  assert.ok(!calls.includes('/ranking/1'),'fresh cache should not refetch')
  holdDay=delay()
  await page.locator('#rankRefresh').click()
  assert.equal(await rows.count(),0)
  assert.ok((await note.textContent()).trim())
  await checkText('loading')
  holdDay.open()
  holdDay=null
  await expectRows('winner1','runner1')
  assert.equal(await rows.first().locator('.gain').textContent(),'+16')
  for(const i of [1,2,3,4]){
   if(i===4)holdReadme=delay()
   await switchTo(i)
   if(i<3)await expectRows('winner'+periods[i],'runner'+periods[i])
   else if(i===3){
    await expectRows('year')
    assert.equal(await rows.first().locator('.gain').textContent(),'+47')
   }else{
    await expectRows('total')
    assert.match(await rows.first().locator('.gain').textContent(),/★/)
    assert.doesNotMatch(await rows.first().locator('.rankMeta').textContent(),/★/,'show total stars only once')
    holdReadme.open()
    await page.waitForFunction(()=>rankBusy===0)
    assert.ok((await rows.first().locator('.intro').textContent()).trim())
    await checkText('missing README')
   }
  }
  // Server failure with no cache -> retry succeeds. Second failure -> stale data.
  await page.evaluate(()=>localStorage.removeItem('rank20-7'))
  fail=true
  await switchTo(1)
  await retry.waitFor({state:'visible'})
  assert.equal(await rows.count(),0)
  await checkText('failure')
  fail=false
  await retry.click()
  await expectRows('winner7','runner7')
  assert.equal(await retry.isVisible(),false)
  const fresh=await info.textContent()
  fail=true
  await page.locator('#rankRefresh').click()
  await retry.waitFor({state:'visible'})
  await expectRows('winner7','runner7')
  assert.notEqual(await info.textContent(),fresh,'cached results should be identified')
  fail=false
  // Hold the older response until the monthly view has rendered from cache.
  holdDay=delay()
  const request=page.waitForRequest(r=>new URL(r.url()).pathname==='/ranking/1')
  await page.evaluate(()=>{window.lateRank=showRank(1,true)})
  await request
  await switchTo(2)
  await expectRows('winner30','runner30')
  holdDay.open()
  await page.evaluate(()=>window.lateRank)
  await expectRows('winner30','runner30')
  assert.equal(await page.evaluate(()=>rankPeriod),30)
  restricted=true
  await page.evaluate(()=>{searchMemory.clear();localStorage.removeItem('rank20-0');return showRank(0,true)})
  assert.equal(await retry.isVisible(),false)
  assert.equal(await rows.count(),0)
  assert.ok((await note.textContent()).trim())
  await checkText('restricted public search')
  assert.deepEqual(errors,[])
 }finally{
  waiting.forEach(g=>g.open())
  await page.close()
 }
}
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true})
 try{
  for(const [i,locale] of locales.entries()){
   try{await run(browser,locale,i)}catch(e){console.error('Leaderboard regression in',locale);throw e}
  }
  console.log('PASS leaderboard:',locales.length,'languages ×',periods.length,'periods, cache, retries, stale responses and restricted search')
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack||e);process.exitCode=1})
