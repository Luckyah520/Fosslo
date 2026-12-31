// Run from source with node checks74_back.cjs. Native Android dispatches
// backInApp() via evaluateJavascript; the browser driver calls that same entry.
const assert = require('node:assert/strict')
const {chromium} = require('playwright-core')

;(async () => {
 const browser = await chromium.launch({channel:'msedge', headless:true})
 try {
  const page = await browser.newPage({viewport:{width:360,height:820}, isMobile:true, hasTouch:true})
  const errors = []
  page.setDefaultTimeout(4000)
  page.on('pageerror', e => errors.push(e.stack || e.message))
  await page.route('**/*', route => {
   const u = new URL(route.request().url()), p = u.pathname
   if (u.host !== 'browse.invalid') return route.abort()
   if (p === '/' || /^\/[\w.-]+\.js$/.test(p)) return route.fulfill({path:'assets/'+(p === '/' ? 'index.html' : p.slice(1))})
   if (p === '/dl/start') return route.fulfill({json:{ok:true,id:42}})
   if (p === '/dl/status') return route.fulfill({json:{ok:true,status:2,cur:100,total:200}})
   if (p === '/ai/state') return route.fulfill({json:{installed:false,supported:true,progress:-1}})
   if (p.startsWith('/net/')) return route.fulfill({json:{direct:true,google:true,proxy:false}})
   if (p.endsWith('/contents')) return route.fulfill({json:[{type:'dir',name:'docs',path:'docs'}]})
   if (p.endsWith('/contents/docs')) return route.fulfill({json:[{type:'file',name:'sample.txt',path:'docs/sample.txt'}]})
   if (p.endsWith('/contents/docs/sample.txt')) return route.fulfill({json:{encoding:'base64',content:'YWJj',size:3}})
   if (p.startsWith('/raw/')) return route.fulfill({body:'# Demo'})
   return route.fulfill({json:{items:[],total_count:0}})
  })
  await page.addInitScript(() => Object.assign(localStorage,{
   chosenTarget:'fr',legalAgreed59:'1',seenTour:'1',translationV4:'1',
   auto:'0',aiDigest:'0',mirrorConsentDone:'1'
  }))
  await page.goto('https://browse.invalid/')
  await page.evaluate(() => Promise.all([accountReady,aiInit,packInit]))
  const touch = await page.context().newCDPSession(page)
  // Keep button clicks separate from emulated touch streams (including touchCancel).
  const tap = selector => page.locator(selector).click()
  const back = async () => assert.equal(await page.evaluate(() => backInApp()), true)
  async function drag(selector,dy,cancel=false) {
   const handle = page.locator(selector)
   await handle.waitFor()
   await handle.evaluate(el => Promise.all(el.parentElement.getAnimations().map(a => a.finished)))
   const rect = await handle.boundingBox()
   const x = rect.x + rect.width/2, y = rect.y + rect.height/2
   const send = (type,offset) => touch.send('Input.dispatchTouchEvent',{
    type, touchPoints:offset == null ? [] : [{x,y:y+offset}]
   })
   await send('touchStart',0)
   await send('touchMove',dy/2)
   await send('touchMove',dy)
   await send(cancel ? 'touchCancel' : 'touchEnd')
   await page.waitForFunction(sel => !document.querySelector(sel).parentElement.style.transform, selector)
  }
  async function studio(open) {
   await page.waitForFunction(expected => {
    const bd = $('advBackdrop')
    return bd.hidden !== expected && bd.classList.contains('open') === expected &&
     bd.getAttribute('aria-hidden') === String(!expected)
   }, open)
   assert.deepEqual(await page.evaluate(() => [activePage,$('app').inert]),['prefs',open])
  }
  await tap('#prefs')
  await tap('#guideOpen')
  await tap('#openAdvBtn')
  await studio(true)
  await page.evaluate(() => {window.answer = confirmDialog('Continue?')})
  await back()
  assert.equal(await page.evaluate(() => window.answer),false)
  await studio(true)
  await back()
  await studio(false)
  assert.equal(await page.evaluate(() => $('languageGuide').hidden),false)
  await back()
  assert.deepEqual(await page.evaluate(() => [activePage,$('languageGuide').hidden]),['prefs',true])
  await page.evaluate(() => {
   $('openAdvBtn').click()
   backInApp()
   $('openAdvBtn').click()
  })
  await page.waitForTimeout(270) // Wait out the previous close timer.
  await studio(true)
  await drag('.advHandle',18)
  await studio(true)
  await drag('.advHandle',118,true)
  await studio(true)
  await drag('.advHandle',125)
  await page.waitForTimeout(380) // end touch sequence before next independent tap
  await studio(false)
  await tap('#openAdvBtn')
  await studio(true)
  await tap('#advCloseBtn')
  await studio(false)
  await page.evaluate(() => {$('openAdvBtn').click();backInApp()})
  await studio(false)
  console.log('PASS studio back order, short/cancelled/long drags and rapid reopen')

  await page.evaluate(() => {window.mirrorAnswer = chooseMirror()})
  await back()
  await page.waitForFunction(() => !$('mirrorSheet').open && !mirrorDecision)
  assert.deepEqual(await page.evaluate(async () => [activePage,await window.mirrorAnswer]),['prefs',false])
  await page.evaluate(() => detail({n:'demo/example',d:'Demo'}))
  await tap('#aiExplainBtn')
  await page.evaluate(() => openExternalPrompt('https://example.org'))
  await back()
  assert.deepEqual(await page.evaluate(() => [$('extSheet').open,$('sheet').open,$('aiExplainBox').hidden]),[false,true,false])
  await back()
  assert.deepEqual(await page.evaluate(() => [$('sheet').open,$('aiExplainBox').hidden]),[true,true])
  await tap('#sections button:nth-child(2)')
  await tap('#content button:has-text("docs")')
  await tap('#content button:has-text("sample.txt")')
  await page.locator('#content pre').waitFor()
  await back()
  await page.locator('#content button:has-text("sample.txt")').waitFor()
  await back()
  await page.locator('#content button:has-text("docs")').waitFor()
  console.log('PASS mirror decision, external link over Q&A, nested file navigation')

  const download = () => page.evaluate(() => openDownloadSheet('https://github.com/demo/example/releases/download/v1/demo.apk','demo.apk',200))
  await download()
  await drag('.dlHandle',16)
  assert.equal(await page.evaluate(() => $('dlSheet').open),true)
  await drag('.dlHandle',125)
  await page.waitForTimeout(380)
  assert.deepEqual(await page.evaluate(() => [$('dlSheet').open,$('sheet').open]),[false,true])
  await download()
  await page.locator('#dlSheet').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)))
  await page.click('#dlPrimaryBtn')
  await page.waitForFunction(()=>$('dlPct').textContent==='50%')
  await page.evaluate(()=>document.activeElement.blur())
  await back()
  assert.deepEqual(await page.evaluate(()=>[$('sheet').open,$('dlSheet').open]),[true,false])
  await tap('#dlFab')
  await page.waitForFunction(()=>$('dlSheet').open)
  assert.equal(await page.evaluate(()=>$('dlSheet').open),true)
  await back()
  assert.deepEqual(await page.evaluate(() => [$('dlSheet').open,$('sheet').open]),[false,true])
  await back()
  assert.deepEqual(await page.evaluate(() => [$('sheet').open,activePage]),[false,'prefs'])
  await back()
  assert.deepEqual(await page.evaluate(() => [activePage,backInApp()]),['home',false])
  assert.deepEqual(errors,[])
  console.log('PASS download gestures, modal hierarchy, exit only from home')
 } finally {
  await browser.close()
 }
})().catch(e => {console.error(e);process.exitCode=1})

