// Exercise screen-reader names against the rendered UI, including the English
// interface fallback for devices whose translation target is not a UI language.
const assert = require('node:assert/strict')
const path = require('node:path')
const { chromium } = require('playwright-core')
const assets = process.env.FOSSLO_ASSETS || 'assets'
const cases = ['en-US','zh-CN','zh-Hant-HK','fr-CA','de-AT','ja-JP','ko-KR','es-MX','pt-BR','pt-PT','ru-RU','it-IT','ar-EG','nl-NL','hi-IN','tr-TR']
async function verify(page, locale) {
  await page.goto('https://browse.invalid/?locale='+locale)
  const fallback = /^(ar|nl|hi|tr)-/.test(locale)
  const lang = await page.evaluate(() => document.documentElement.lang)
  if (fallback) assert.equal(lang, 'en')
  await page.click('#find')
  const term = page.locator('#term')
  const name = await term.getAttribute('placeholder')
  assert.ok(name && name.length)
  assert.ok((await term.ariaSnapshot()).includes(name),locale+' search name differs from the localized hint')
  await page.click('#fav')
  const title = (await page.locator('#tasteCard .tasteLabel').textContent()).trim()
  assert.ok(title && (await page.locator('#tasteCard').ariaSnapshot()).split('\n')[0].toLowerCase().includes(title.toLowerCase()),locale+' profile name')
  await page.click('#prefs')
  const label = await page.locator('#themeHeading').textContent()
  assert.ok(label && (await page.locator('#themeGrid').ariaSnapshot()).split('\n')[0].toLowerCase().includes(label.toLowerCase()),locale+' theme name')
  const note = await page.innerText('#modeNote')
  assert.ok(note)
  if (fallback) {
    assert.match(note,/Google Translate/)
    assert.equal(await page.evaluate(()=>target),locale.split('-')[0])
  }
  if (!/^(zh|ja)-/.test(locale)) assert.doesNotMatch([name,title,label,note].join(' '),/[一-鿿]/)
  await page.click('#localeRow')
  const close = await page.locator('#langSheetClose').ariaSnapshot()
  if (!/^(zh|ja)-/.test(locale)) assert.doesNotMatch(close,/[一-鿿]/)
  await page.click('#langSheetClose')
  await page.click('#legalOpen')
  if (fallback) assert.match(await page.innerText('#legalGate h2'),/Terms of use/)
  await page.click('#legalConfirm')
}
;(async()=>{
  const browser = await chromium.launch({channel:'msedge',headless:true})
  try {
    const page = await browser.newPage({viewport:{width:360,height:760},reducedMotion:'reduce'})
    page.setDefaultTimeout(6000)
    await page.addInitScript(()=>Object.assign(localStorage,{legalAgreed59:'1',seenTour:'1',translationV4:'1',mtMode:'online',aiSearch:'0',auto:'0',mirrorConsentDone:'1'}))
    await page.route('**/*',route=>{
      const u=new URL(route.request().url()), p=u.pathname
      if(u.host!=='browse.invalid')return route.abort()
      if(p==='/'||/^\/[\w.-]+\.js$/.test(p))return route.fulfill({path:path.join(assets,p==='/'?'index.html':p.slice(1))})
      if(p.startsWith('/net/'))return route.fulfill({json:{direct:true,google:true,proxy:false,allowMirror:false}})
      return route.fulfill({json:{items:[],total_count:0,installed:false,progress:-1}})
    })
    for(const locale of cases) await verify(page,locale)
    console.log('PASS',assets,cases.length,'locale and accessibility checks')
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
