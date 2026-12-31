const {chromium}=require('playwright-core')
const locales=['zh-CN','zh-TW','en','ja','ko','fr','de','es','ru','pt','it','pt-PT']
const sizes=[[320,568],[360,780],[375,667],[412,915],[600,1024],[780,360]]
const cases=sizes.flatMap(([width,height])=>locales.map(locale=>({width,height,locale})))
const failures=[]
async function mock(route){
 const u=new URL(route.request().url()),p=u.pathname
 if(u.host!=='browse.invalid')return route.abort()
 if(p==='/'||/^\/[\w.-]+\.js$/.test(p))return route.fulfill({path:p==='/'?'assets/index.html':'assets/'+p.slice(1)})
 if(p==='/ai/state')return route.fulfill({json:{installed:false,supported:true,progress:-1}})
 if(p.startsWith('/net/'))return route.fulfill({json:{direct:true,google:true,proxy:false}})
 if(p.startsWith('/raw/'))return route.fulfill({body:'# Demo README\n\nA small project.'})
 return route.fulfill({json:{items:[],total_count:0,direct:true,google:true,installed:false}})
}
async function inspect(stage){
 const $=s=>document.querySelector(s)
 const root=stage==='advanced'?$('#advBackdrop'):stage==='language-sheet'?$('#langSheet'):$('#app')
 const issues=new Set()
 const bounds=el=>el.getBoundingClientRect()
 const visible=el=>el&&el.getClientRects().length&&bounds(el).width>0&&bounds(el).height>0&&getComputedStyle(el).visibility==='visible'&&!el.closest('[hidden],[inert],#screen.covered > #feed,#screen.covered > header')
 const name=el=>el.id?'#'+el.id:el.tagName+'.'+String(el.className).slice(0,28)
 const inBox=(r,b)=>r.left>=b.left-1&&r.top>=b.top-1&&r.bottom<=b.bottom+1&&r.right<=b.right+1
 const viewport={left:0,top:0,right:innerWidth,bottom:innerHeight}
 const checkButton=(el,label)=>{
  if(!visible(el)){issues.add(label+' hidden');return}
  const r=bounds(el)
  if(!inBox(r,viewport))issues.add(label+' outside viewport')
  for(let p=el.parentElement;p;p=p.parentElement){
   const css=getComputedStyle(p),b=bounds(p)
   if((css.overflowX!=='visible'&&(r.left<b.left-1||r.right>b.right+1))||
      (css.overflowY!=='visible'&&(r.top<b.top-1||r.bottom>b.bottom+1))){
    issues.add(label+' clipped by '+name(p))
    break
   }
  }
  if(!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))issues.add(label+' unreachable')
 }
 if(!root||!visible(root))return [stage+' missing']
 if(document.documentElement.scrollWidth>innerWidth+2)issues.add('document overflow')
 for(const el of root.querySelectorAll('*')){
  if(!visible(el))continue
  const r=bounds(el)
  if(r.left < -2 || r.right > innerWidth+2)issues.add(name(el)+' horizontal overflow')
  if(el.matches('button')&&!(el.textContent.trim()||el.getAttribute('aria-label')||el.getAttribute('aria-labelledby')||el.id))issues.add(name(el)+' unnamed')
 }
 if(!/^zh|^ja/.test(document.documentElement.lang)){
  const labels={advanced:'#advResetTopBtn,#advTabs',fav:'.likesTitle,#likesEmpty',find:'#shufflePicks,#picks .result p',prefs:'#packName,#packNote,#packText',home:'.by .num'}
  if(labels[stage])for(const el of root.querySelectorAll(labels[stage])){
   if(visible(el)&&/[一-鿿]/.test(el.innerText))issues.add(name(el)+' untranslated')
  }
 }
 if(stage==='prefs'||stage==='advanced'){
  for(const el of root.querySelectorAll('.themeName,#advHeadTitle'))if(visible(el)&&el.scrollWidth>el.clientWidth+1)issues.add(name(el)+' text clipped')
 }
 if(stage==='advanced'){
  const tabs=[...root.querySelectorAll('#advTabs button')]
  if(tabs.length!==5)issues.add('expected five advanced tabs')
  if(!inBox(bounds($('#advSheet')),viewport))issues.add('advanced sheet clipped')
  for(const tab of tabs){
   checkButton(tab,name(tab))
   if(tab.scrollWidth>tab.clientWidth+1||tab.scrollHeight>tab.clientHeight+1)issues.add(name(tab)+' text clipped')
  }
  for(const id of ['#advPeekBtn','#advCloseBtn'])checkButton($(id),id)
 }else if(stage==='language-sheet'){
  checkButton($('#langSheetClose'),'#langSheetClose')
 }else{
  for(const id of ['#home','#find','#fav','#prefs'])checkButton($(id),id)
  if(stage==='fav')checkButton($('#likesDislikedBtn'),'#likesDislikedBtn')
  if(stage==='find')checkButton($('#term'),'#term')
  if(stage==='home'){
   checkButton($('#rankBtn'),'#rankBtn')
   const cards=[...root.querySelectorAll('#feed article .paper')].filter(visible)
   if(!cards.length)issues.add('no feed cards')
   let active=0
   const feed=bounds($('#feed'))
   for(const card of cards){
    const box=bounds(card)
    const current=box.top<feed.top+feed.height/2&&box.bottom>feed.top+feed.height/2
    if(current)active++
    const rail=[...card.querySelectorAll('.rail button')]
    if(rail.length!==3)issues.add('expected three actions')
    const buttons=[card.querySelector('.bar .read'),...rail]
    buttons.forEach((b,i)=>{
     const label=['read','issues','releases','share'][i]
     if(!visible(b)){issues.add(label+' hidden');return}
     if(!inBox(bounds(b),box))issues.add(label+' clipped by card')
     if(current)checkButton(b,label)
     if(i&&(!b.getAttribute('aria-label')||!visible(b.querySelector('svg'))))issues.add(label+' missing icon or label')
    })
   }
   if(active!==1)issues.add('expected one centered card')
  }
 }
 return [...issues].slice(0,10)
}
async function probe(browser,{width,height,locale}){
 const context=await browser.newContext({viewport:{width,height},locale,isMobile:width<600,hasTouch:true,serviceWorkers:'block'})
 const key=locale+' '+width+'x'+height
 let step='startup'
 const record=(stage,issue)=>{
  const entry={key,stage,issue:String(issue).split('\n')[0].slice(0,130)}
  failures.push(entry)
  if(failures.length<=5)console.error(key,stage,entry.issue)
 }
 try{
  const page=await context.newPage()
  page.setDefaultTimeout(6000)
  page.on('pageerror',err=>record('pageerror',err.message))
  await context.route('**/*',mock)
  await page.addInitScript(lang=>{
   localStorage.clear()
   sessionStorage.clear()
   Object.assign(localStorage,{chosenTarget:lang,translationV4:'1',legalAgreed59:'1',seenTour:'1',auto:'0',aiDigest:'0',mtMode:'offline',mirrorConsentDone:'1'})
  },locale)
  await page.goto('https://browse.invalid/')
  await page.evaluate(()=>Promise.all([accountReady,aiInit,packInit,document.fonts.ready]))
  const translations=await page.evaluate(()=>{
   const issues=[]
   if(target!==localStorage.chosenTarget||!langChoices.some(c=>c.v===target))issues.push('missing locale')
   const notHan=!/^zh|^ja/.test(target)
   if(seed.length!==37||seed.some(r=>!r.d||notHan&&/[一-鿿]/.test(r.d)))issues.push('starter copy')
   const long='system-prompts-leaks'
   const displayed=repoTags({n:'demo/app',t:[long,'ad-free','anime',null,'no-ads']})
   for(const slug of [long,'ad-free','anime'])if(displayed.filter(x=>x===labelForTopic(slug)).length!==1)issues.push(slug)
   if(notHan&&[...profileDomains.keys()].some(k=>/[一-鿿]/.test(profileLabel(k,target))))issues.push('profile')
   return issues
  })
  for(const issue of translations)record('translations',issue)
  const check=async stage=>{
   step=stage
   for(const issue of await page.evaluate(inspect,stage))record(stage,issue)
  }
  for(const stage of ['fav','find','prefs']){
   step=stage
   await page.locator('#'+stage).click()
   await check(stage)
  }
  step='language-sheet'
  await page.locator('#localeRow').click()
  await page.locator('#langSheet[open]').waitFor()
  await check(step)
  await page.locator('#langSheetClose').click()
  await page.locator('#langSheet').waitFor({state:'hidden'})
  step='advanced'
  await page.locator('#openAdvBtn').click()
  await page.waitForFunction(()=>{
   const backdrop=document.querySelector('#advBackdrop'),sheet=document.querySelector('#advSheet')
   return backdrop.classList.contains('open')&&getComputedStyle(backdrop).opacity==='1'&&
    ![backdrop,sheet].some(el=>el.getAnimations().some(a=>a.playState==='running'||a.pending))
  })
  await check(step)
  await page.locator('#advCloseBtn').click()
  await page.waitForFunction(()=>document.querySelector('#advBackdrop').hidden&&!document.querySelector('#app').inert)
  step='home'
  await page.locator('#home').click()
  await page.locator('#feed article .rail').first().waitFor()
  await check(step)
  step='channels'
  await page.locator('#channelBtn').click()
  await page.locator('#channelPanel:not([hidden])').waitFor()
  const badChannels=await page.evaluate(()=>{
   const tabs=document.querySelector('#tabs')
   const labels=[...tabs.querySelectorAll('button')]
   const bad=labels.filter(b=>b.scrollWidth>b.clientWidth+2||b.scrollHeight>b.clientHeight+2)
   if(tabs.getBoundingClientRect().bottom>innerHeight+1)bad.push(tabs)
   return bad.map(el=>el.id||el.textContent.slice(0,40))
  })
  for(const name of badChannels)record(step,'clipped category '+name)
 }catch(e){record(step,e.message)}
 finally{await context.close()}
}
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true})
 const queue=cases.slice()
 try{
  const worker=async()=>{while(queue.length)await probe(browser,queue.shift())}
  await Promise.all([worker(),worker(),worker()])
 }finally{await browser.close()}
 if(failures.length){
  const groups=new Map()
  for(const {key,stage,issue} of failures){
   const tag=stage+' '+issue
   if(!groups.has(tag))groups.set(tag,[])
   groups.get(tag).push(key)
  }
  for(const [issue,keys] of [...groups].slice(0,20))console.error(issue,keys.length,keys.slice(0,8).join(', '))
  throw Error('UI matrix failed in '+new Set(failures.map(f=>f.key)).size+'/'+cases.length+' cases ('+groups.size+' issue types)')
 }
 console.log('PASS UI matrix',cases.length,'cases,',locales.length,'locales,',sizes.length,'viewports')
})().catch(e=>{console.error(e.message);process.exitCode=1})
