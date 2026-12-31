// Search hardening checks. Uses the real search parser and UI with deterministic
// network fixtures. No account, network, or model files are used.
const assert=require('node:assert/strict')
const path=require('node:path')
const {chromium}=require('playwright-core')

;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true})
 try{
  const page=await browser.newPage({viewport:{width:390,height:780},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
  page.setDefaultTimeout(7000)
  const root=process.env.FOSSLO_ASSETS||path.join(__dirname,'assets')
  const queries=[],prompts=[]
  await page.route('**/*',route=>{
   const u=new URL(route.request().url()),p=u.pathname
   if(u.host!=='browse.invalid')return route.abort()
   if(p==='/'||/^\/[\w.-]+\.js$/.test(p))return route.fulfill({path:path.join(root,p==='/'?'index.html':p.slice(1))})
   const send=json=>route.fulfill({json})
   if(p==='/ai/state')return send({installed:true,supported:true,progress:-1})
   if(p==='/ai/explain'){prompts.push(u.searchParams.get('q'));return send({text:'Music'})}
   if(p==='/net/probe'||p.startsWith('/net/'))return send({direct:true,google:true,proxy:true})
   if(p==='/search'){
    const q=u.searchParams.get('q')||'';queries.push(q)
    if(/aurora\s+project/i.test(q))return send({total_count:1,items:[{full_name:'sample/aurora-project',description:'Aurora project',stargazers_count:7}]})
    return send({total_count:0,items:[]})
   }
   return send({items:[],total_count:0})
  })
  await page.addInitScript(()=>Object.assign(localStorage,{chosenTarget:'zh-CN',auto:'0',translationV4:'1',legalAgreed59:'1',seenTour:'1',aiDigest:'0',aiSearch:'1',mtMode:'ai'}))
  await page.goto('https://browse.invalid/')
  await page.evaluate(()=>Promise.all([accountReady,aiInit,packInit]))
  await page.click('#find')

  const exact=await page.evaluate(()=>({
   muse:searchIntent('搜 Muse 这个软件','Music'),
   google:searchIntent('搜索 Google Antigravity 软件','Music'),
   mixed:searchIntent('Google Antigravity 音乐播放器','Music'),
   path:searchIntent('https://github.com/foo/bar','Music')
  }))
  assert.equal(exact.muse.query,'Muse')
  assert.equal(exact.google.query,'Google Antigravity')
  assert.match(exact.mixed.query,/google antigravity/i)
  assert.match(exact.mixed.query,/music player/i)
  assert.equal(exact.path.query,'foo/bar')

  queries.length=0;prompts.length=0
  await page.fill('#term','Google Antigravity')
  await page.click('#search button[type=submit]')
  await page.waitForFunction(()=>searchPageNo===2)
  assert.deepEqual(prompts,[],'known multi-word names must not call the model')
  assert.equal(queries[0],'Google Antigravity')

  queries.length=0;prompts.length=0
  await page.fill('#term','Aurora project')
  await page.click('#search button[type=submit]')
  await page.waitForFunction(()=>document.querySelector('#results .result'))
  assert.deepEqual(prompts,['User request: Aurora project'])
  assert.ok(queries.some(q=>/aurora\s+project/i.test(q)),'zero-result search must rescue the raw query')
  assert.match(await page.locator('#results').innerText(),/aurora-project/)
  console.log('PASS protected multi-word names, repository paths, semantic terms and automatic raw rescue')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
