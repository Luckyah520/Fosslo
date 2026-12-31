const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true})
 try{
  const page=await browser.newPage({viewport:{width:345,height:780}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.stack||e.message))
  let mirror=null,attempts=0
  await page.route('**/*',route=>{
   const u=new URL(route.request().url())
   if(u.host!=='browse.invalid')return route.abort()
   if(u.pathname==='/'||/^\/[\w.-]+\.js$/.test(u.pathname))return route.fulfill({path:'assets/'+(u.pathname==='/'?'index.html':u.pathname.slice(1))})
   if(u.pathname==='/net/mirror')mirror=u.searchParams.get('allow')==='1'
   if(u.pathname.startsWith('/net/'))return route.fulfill({json:{direct:true,google:true,proxy:false,allowMirror:mirror}})
   if(u.pathname==='/ai/tr'){
    attempts++
    return route.fulfill({json:{text:u.searchParams.get('repair')==='1'?'Ne supprimez pas votre configuration avant la mise à jour.':'Désolé, veuillez fournir un texte.'}})
   }
   if(u.pathname==='/ai/state')return route.fulfill({json:{installed:true,supported:true,progress:-1,ramMB:8192}})
   if(u.pathname.startsWith('/raw/'))return route.fulfill({body:''})
   return route.fulfill({json:{items:[],total_count:0}})
  })
  await page.addInitScript(()=>{if(!localStorage.translationV4)Object.assign(localStorage,{auto:'0',chosenTarget:'fr',translationV4:'1',legalAgreed59:'1',seenTour:'1',aiDigest:'0',mtMode:'ai'})})
  await page.goto('https://browse.invalid/')
  assert.deepEqual(errors,[])
  await page.evaluate(()=>Promise.all([accountReady,aiInit,packInit]))
  await page.locator('#feed article').first().waitFor({timeout:3000})
  await page.click('#prefs',{timeout:2500})
  await page.locator('#preferences').waitFor({timeout:2500})
  assert.match(await page.locator('#aiStatus').textContent(),/8 GB RAM/)
  await page.click('#aiTryInline',{timeout:3000})
  await page.waitForFunction(()=>document.getElementById('aiSample').textContent.includes('Ne supprimez pas'),null,{timeout:3000})
  assert.equal(attempts,2)
  assert.equal(mirror,null)
  await page.evaluate(async()=>{await syncMirrorPref(true)})
  assert.equal(mirror,true)
  await page.evaluate(async()=>{await syncMirrorPref(false)})
  assert.equal(mirror,false)
  await page.click('#home',{timeout:2500})
  await page.evaluate(()=>checkNetRoute())
  await page.locator('#proxyTipClose').click({timeout:3000})
  await page.evaluate(()=>checkNetRoute())
  assert.equal(await page.isVisible('#proxyTip'),false)
  const key='fr\nowner/test\nThis utility sorts photographs into folders by date.'
  const value='Cet outil classe les photos par date dans des dossiers.'
  const result=await page.evaluate(([key,value])=>{
   const sample={n:'owner/test',vote:1,at:9,t:['web'],d:'日本語'}
   const data={v:1,votes:[sample],pickedTopics:[]}
   const ok=mergeBackupPayload(data)
   const bad=mergeBackupPayload({v:1,votes:[{n:'../bad',vote:1}]})
   const roundtrip=JSON.parse(fromBase64Utf8(toBase64Utf8(JSON.stringify(buildBackupPayload()))))
   rememberDigest(key,value);recentDocument('owner/test','# test')
   window.dispatchEvent(new Event('pagehide'))
   return [ok,bad,roundtrip.votes[0].d,localStorage.digestCache65.includes(value),alertHeading('[!IMPORTANT]','ja'),polishOutput('A file manager','申し訳ありません。翻訳できません。','ja')]
  },[key,value])
  assert.deepEqual(result,[1,-1,'日本語',true,'重要',''])
  await page.reload()
  await page.evaluate(()=>Promise.all([accountReady,aiInit]))
  assert.deepEqual(await page.evaluate(k=>[aiResults.get(k),aiResults.has(k.replace(/^fr/,'ja')),recentDocument('owner/test')],key),[value,false,'# test'])
  await page.evaluate(()=>sessionStorage.clear())
  await page.reload()
  await page.locator('#proxyTipNever').click({timeout:3000})
  await page.evaluate(()=>sessionStorage.clear())
  await page.reload()
  await page.evaluate(()=>checkNetRoute())
  assert.equal(await page.isVisible('#proxyTip'),false)
  assert.equal(await page.evaluate(()=>localizedTerms('Install the update.',"Avant l’installation de l'update, vérifiez le fichier.",'fr')),'Avant l’installation de la mise à jour, vérifiez le fichier.')
  const translations=await page.evaluate(()=>[
   multilingualPreset('Retos de código mensuales en 2025 de la comunidad CodeLab para practicar algoritmos.', 'fr'),
   localizedTerms('Cada semana se publica un nuevo reto y se corrige en directo desde 【1】 el reto de la semana pasada.', 'Chaque semaine, un nouveau défi est publié et corrigé en direct depuis 【1】 le défi de la semaine précédente.', 'fr'),
   polishOutput('CodeLab synchronizes all documents.', 'Codelab synchronise les documents.', 'fr')
  ])
  assert.deepEqual(translations,['Défis mensuels de code de 2025 proposés par la communauté CodeLab pour travailler l’algorithmique.','Chaque semaine, un nouveau défi est publié et celui de la semaine précédente est corrigé en direct sur 【1】.','CodeLab synchronise les documents.'])
  assert.deepEqual(errors,[])
  console.log('PASS boot, actual feed, preferences, proxy, mirror, backup, cache, refusal and locale isolation')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

