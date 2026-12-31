// Offline WebView DOM regression. Run in work with playwright-core and a local Edge installation.
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright-core')
const fixture='<p>Write components in C#.<br>Run natively via <strong>Photon</strong>, our own GPU engine on Metal and Vulkan — no WebView, no Skia.<br>Install with <code>dotnet</code> using <a href="https://example.invalid/docs">the guide</a>.</p>\n\n'+
 '<p><a href="https://example.invalid/stars">Stars</a> · <a href="https://example.invalid/rev">Version</a> · <a href="https://example.invalid/commits">Commits</a> · Twitter · Telegram</p>\n\n'+
 '<details><summary>Configuration</summary><p>Run the project with <b>Photon</b> on macOS.</p></details>'
;(async()=>{
 const browser=await chromium.launch({headless:true,channel:'msedge'})
 try{
  const page=await browser.newPage({locale:'zh-CN',viewport:{width:393,height:850},isMobile:true,hasTouch:true,serviceWorkers:'block'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/*',async route=>{
   const {host,pathname:p}=new URL(route.request().url())
   if(host!=='browse.invalid')return route.abort()
   if(p==='/'||/^\/[\w.-]+\.js$/.test(p))return route.fulfill({path:'assets/'+(p==='/'?'index.html':p.slice(1))})
   return route.fulfill({body:JSON.stringify(p==='/ai/state'?{installed:true,supported:true,progress:-1}:p==='/search'?{items:[],total_count:0}:{})})
  })
  await page.addInitScript(()=>Object.assign(localStorage,{aiCache54:JSON.stringify([['Photon uses Metal and Vulkan.','光子使用金属和 Vulkan。'],['Show 【1】 now.','立即显示。'],['Use GPU rendering.','使用 GPU 渲染。使用 GPU 渲染。']]),mtMode:'ai',chosenTarget:'zh-CN',auto:'1',seenTour:'1',legalAgreed59:'1',aiDigest:'0',aiFast:'0'}))
  await page.goto('https://browse.invalid/')
  await page.evaluate(async raw=>{
   await aiInit;await packInit;await accountReady
   window.calls=[]
   readme=async()=>raw
   localJob=async(type,s)=>{
    if(type!=='tr')return ''
    calls.push(s)
    if(s.includes('Run natively'))return '使用【1】原生渲染，GPU 引擎基于 Metal 和 Vulkan，不依赖 WebView 和 Skia。'
    if(s.startsWith('Install with'))return '按【2】中的说明使用【1】安装。'
    if(s.startsWith('Run the project'))return '在 macOS 上用【1】运行项目。'
    if(s==='Photon')return '光子'
    if(s==='Stars')return '星星'
    return '用 C# 编写组件。'
   }
   detail({n:'example/probe',d:'中文简介',s:4})
  },fixture)
  await page.waitForSelector('#content .md',{timeout:3000})
  await page.waitForTimeout(400)
  const content=page.locator('#content .md')
  const calls=await page.evaluate(()=>calls)
  console.log('local requests',calls)
  assert.deepEqual(errors,[])
  // Installation instructions must never replace a useful project description.
  assert.equal(await page.locator('#sum').textContent(),'中文简介')
  assert.equal(calls.length,3)
  assert.equal(new Set(calls).size,3)
  assert(!calls.some(s=>s.startsWith('Install with dotnet')))
  assert.equal(await content.locator('strong').textContent(),'Photon')
  assert.equal(await content.locator('br').count(),2)
  assert.equal((await content.textContent()).match(/Vulkan/g)?.length,1)
  assert.equal(await content.locator('code').textContent(),'dotnet')
  assert.equal(await content.locator('a').first().getAttribute('href'),'https://example.invalid/docs')
  assert.match(await content.textContent(),/Stars?.*版本.*提交/)
  assert(!calls.some(s=>/^(Stars|Photon|Commits|Version|Twitter|Telegram)$/i.test(s.trim())))
  assert(!calls.some(s=>s.startsWith('Run the project')))
  assert.deepEqual(await page.evaluate(()=>[
    aiPersist.get('Photon uses Metal and Vulkan.'),aiPersist.has('Show 【1】 now.'),aiPersist.has('Use GPU rendering.'),
    polishChinese('Photon energy is measured in eV.','光子能量以 eV 为单位。'),
    polishChinese('Keep all existing settings.','请保留所有现有的应用程序设置。请保留所有现有的应用程序设置。'),
    polishChinese('Use Metal or Vulkan.','使用 Metal 或 Vulkan。使用 Metal 或 Vulkan。'),
    polishChinese('Use Metal on Mac and Metal on iOS.','在 Mac 上使用 Metal，在 iOS 上使用 Metal。'),
    polishChinese('See 【1】 and 【2】.','参见【1】和【1】。')
  ]),['Photon 使用 Metal 和 Vulkan。',false,false,'光子能量以 eV 为单位。','','','在 Mac 上使用 Metal，在 iOS 上使用 Metal。',''])
  await content.locator('summary').click()
  await page.waitForFunction(()=>document.querySelector('#content details p')?.textContent.includes('运行项目'),null,{timeout:2000})
  await page.locator('#zh').click()
  assert.match(await content.textContent(),/Run natively via Photon, our own GPU/)
  assert.match(await content.textContent(),/Stars.*Version.*Commits/)
  assert.equal(await content.locator('b').textContent(),'Photon')
  await page.locator('#zh').click()
  await page.waitForFunction(()=>document.querySelector('#content .md')?.textContent.includes('原生渲染'),null,{timeout:2000})
  assert.deepEqual(errors,[])
  console.log('PASS line boundaries, product, link, code, labels, fold and original')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
