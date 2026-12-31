// Offline smoke test of the generated compatibility bundle, not an emulator.
// Run node build-legacy.cjs first. All data and storage are disposable fixtures.
const fs=require('node:fs')
const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const acorn=require('acorn')
const path=require('node:path')
const root=process.env.FOSSLO_ASSETS||path.resolve('build-web/legacy')
const pageHTML=fs.readFileSync(path.join(root,'index.html'),'utf8')
const scripts=[...pageHTML.matchAll(/<script(?: src="\/([\w.-]+\.js)")?>([\s\S]*?)<\/script>/g)]
assert.equal(scripts.length,8)
for(const [,file,inline] of scripts)acorn.parse(file?fs.readFileSync(path.join(root,file),'utf8'):inline,{ecmaVersion:2018})
assert.doesNotMatch(fs.readFileSync('Main.java','utf8'),/window\.\w+\?\./)
console.log('PASS ES2018 grammar on all eight script blocks, no optional chaining in native callbacks')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true})
 try{
  const page=await browser.newPage({viewport:{width:360,height:640},deviceScaleFactor:2,isMobile:true,hasTouch:true,reducedMotion:'reduce'})
  page.setDefaultTimeout(9500)
  const errors=[],queries=[],prompts=[]
  page.on('pageerror',e=>{errors.push(e.stack);console.error(e.message.slice(0,160))})
  await page.route('**/*',route=>{
   const u=new URL(route.request().url()),p=u.pathname
   if(u.host!=='browse.invalid')return route.abort()
   if(p==='/'||/^\/[\w.-]+\.js$/.test(p))return route.fulfill({path:path.join(root,p==='/'?'index.html':p.slice(1))})
   const send=json=>route.fulfill({json})
   if(p==='/ai/state')return send({installed:true,supported:true,progress:-1})
   if(p==='/ai/explain'){prompts.push(u.searchParams.get('q'));return send({text:'Music'})}
   if(p.startsWith('/net/'))return send({direct:true,google:true,proxy:true})
   if(p==='/search'&&['20','24'].includes(u.searchParams.get('per_page'))){
    if(u.searchParams.get('per_page')==='20')queries.push(u.searchParams.get('q'))
    const feed=u.searchParams.get('per_page')==='24'
    return send({total_count:feed?3:2,items:feed?[
      {full_name:'sample/active',description:'A mature open-source project with active maintainers.',topics:['drawing'],stargazers_count:5000},
      {full_name:'sample/museum',description:'Other',stargazers_count:50},
      {full_name:'sample/Muse',description:'Sample application',stargazers_count:20}
    ]:[{full_name:'sample/museum',description:'Other',stargazers_count:50},{full_name:'sample/Muse',description:'Sample application',stargazers_count:20}]})
   }
   return send({items:[],total_count:0})
  })
  await page.addInitScript(()=>{
   for(const [obj,keys] of [[window,'globalThis queueMicrotask'],[Intl,'Locale DisplayNames'],[Object,'hasOwn fromEntries'],[Array.prototype,'at flat flatMap'],[String.prototype,'matchAll replaceAll'],[Element.prototype,'toggleAttribute replaceChildren'],[DocumentFragment.prototype,'replaceChildren']]){
    for(const key of keys.split(' '))delete obj[key]
   }
   Object.assign(localStorage,{auto:'0',translationV4:'1',aiDigest:'0',aiSearch:'1',mtMode:'ai',mirrorConsentDone:'1'})
  })
  await page.goto('https://browse.invalid/?locale=en_US')
  await page.locator('#legalGate[open]').waitFor()
  assert.equal(await page.evaluate(()=>target),'en')
  assert.equal(await page.isDisabled('#legalConfirm'),true)
  await page.locator('#legalBody').evaluate(el=>el.scrollTop=el.scrollHeight)
  await page.click('#legalConfirm')
  await page.click('#tourSkip')
  await page.locator('#feed article').first().waitFor()
  await page.evaluate(()=>Promise.all([accountReady,aiInit,packInit]))
  assert.ok(await page.evaluate(()=>document.querySelector('#feed article').textContent.trim().length>0))
  console.log('PASS fresh session, en_US, notice scroll and countdown, tour, nonempty home card')
  await page.click('#find')
  await page.fill('#term','Muse')
  await page.click('#search button[type=submit]')
  await page.waitForFunction(()=>searchPageNo===2&&$('results').childElementCount===2)
  assert.deepEqual(queries,['Muse'])
  assert.deepEqual(prompts,[])
  assert.match(await page.locator('#results .result').first().innerText(),/sample\/Muse|Muse/)
  assert.equal(await page.locator('#searchNotice strong').innerText(),'Muse')
  assert.deepEqual(errors,[])
  console.log('PASS Muse queried and displayed unchanged, exact repo above partial match, no JS errors')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
