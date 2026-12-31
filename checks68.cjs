// Exercise real dialog focus, scrolling and replay in an isolated mobile browser.
const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')

async function verify(browser,viewport,seen){
 const page=await browser.newPage({viewport,locale:'zh-CN',hasTouch:true,isMobile:true,
  reducedMotion:'reduce',serviceWorkers:'block'})
 const errors=[]
 let installed=false,downloads=0
 page.setDefaultTimeout(3000)
 page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/*',route=>{
  const {host,pathname:p}=new URL(route.request().url())
  if(host!=='browse.invalid')return route.abort()
  if(p==='/ai/download')downloads++
  if(p.startsWith('/ai/'))return route.fulfill({json:{installed,supported:true,progress:-1}})
  if(p==='/'||/^\/[\w.-]+\.js$/.test(p))return route.fulfill({path:'assets/'+(p==='/'?'index.html':p.slice(1))})
  return route.fulfill({body:'{}'})
 })
 await page.addInitScript(seen=>{
  Object.assign(localStorage,{translationV4:'1',auto:'0',legalAgreed59:'1',aiDigest:'0',aiDraft:'0',aiSearch:'0',mtMode:'offline'})
  if(seen)localStorage.seenTour='1'
 },seen)
 const closed=async()=>{
  const state=await page.evaluate(()=>{
   const tour=document.getElementById('tour')
   return {open:tour.open,display:getComputedStyle(tour).display,
    focused:tour.contains(document.activeElement),scroll:window.scrollY,
    top:document.getElementById('app').getBoundingClientRect().top}
  })
  assert.deepEqual(state,{open:false,display:'none',focused:false,scroll:0,top:0})
 }
 const visible=async()=>{
  await page.waitForSelector('#tour[open]')
  assert(await page.evaluate(()=>{
   const track=document.getElementById('tourPages')
   const action=document.getElementById('tourNext').getBoundingClientRect()
   return track.clientHeight>40&&action.bottom<=innerHeight&&action.top>=0
  }),'Tour content and next button must fit the screen')
 }
 try{
  await page.goto('https://browse.invalid/')
  if(!seen){
   await visible()
   await page.click('#tourSkip')
   assert.equal(await page.evaluate(()=>localStorage.seenTour),'1')
  }
  await closed()
  await page.click('#prefs')
  await page.click('#tourOpen')
  await visible()
  const count=await page.locator('#tourPages > div').count()
  for(let i=0;i<count;i++){
   await page.waitForFunction(i=>document.querySelector('#tourPages').children[i].getAttribute('aria-hidden')==='false',i)
   if(i===3){
    await page.click('#tourAiInstall')
    await page.waitForSelector('#confirmSheet[open]')
    assert.deepEqual(await page.evaluate(()=>[backInApp(),$('confirmSheet').open,$('tour').open]),[true,false,true])
    assert.equal(downloads,0)
   }
   await page.click('#tourNext')
  }
  await closed()
  await page.click('#tourOpen')
  await visible()
  await page.keyboard.press('Escape')
  await closed()
  await page.click('#home')
  const prefs=()=>page.evaluate(async()=>{
   await aiInit
   return ['auto','aiDigest','aiDraft','aiSearch','mtMode'].map(k=>localStorage[k])
  })
  installed=true
  await page.evaluate(()=>aiState())
  assert.deepEqual(await prefs(),['0','1','0','1','offline'],'new model must preserve translation preferences')
  await page.reload()
  assert.deepEqual(await prefs(),['0','0','0','0','offline'],'existing model must respect saved preferences')
  await closed()
  assert.deepEqual(errors,[])
  console.log('PASS tour focus, viewport, skip/replay, completion and reload',viewport)
 }finally{await page.close()}
}
;(async()=>{
 const browser=await chromium.launch({headless:true,channel:'msedge'})
 try{
  await verify(browser,{width:393,height:820},true)
  await verify(browser,{width:792,height:360},false)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
