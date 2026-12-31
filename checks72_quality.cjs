const assert=require('node:assert/strict')
const fs=require('node:fs')
const {chromium}=require('playwright-core')
;(async()=>{
 const src=fs.readFileSync('assets/index.html','utf8')
 assert.match(fs.readFileSync('Main.java','utf8'),/pt-PT.*pt-BR|pt-BR.*pt-PT/,'Android target normalization missing')
 const browser=await chromium.launch({channel:'msedge',headless:true})
 try{
  const page=await browser.newPage()
  await page.route('**/*',route=>{
   const u=new URL(route.request().url())
   if(u.host!=='browse.invalid')return route.abort()
   if(u.pathname==='/'||/^\/[\w.-]+\.js$/.test(u.pathname))return route.fulfill({path:'assets/'+(u.pathname==='/'?'index.html':u.pathname.slice(1))})
   if(u.pathname==='/ai/state')return route.fulfill({json:{installed:true,supported:true,progress:-1}})
   if(u.pathname.startsWith('/raw/'))return route.fulfill({body:''})
   return route.fulfill({json:{items:[],total_count:0}})
  })
  await page.addInitScript(()=>!localStorage.translationV4&&Object.assign(localStorage,{auto:'1',chosenTarget:'fr',aiDraft:'1',translationV4:'1',legalAgreed59:'1',seenTour:'1',aiDigest:'0',mtMode:'offline'}))
  await page.goto('https://browse.invalid/')
  await page.evaluate(()=>Promise.all([accountReady,aiInit,packInit]))
  const result=await page.evaluate(async()=>{
   aiReady=true;packInstalled=false
   const refusal='Désolé, je ne comprends pas ce que vous voulez que je traduise.'
   const bad=[
    ['Información importante',refusal,'fr'],
    ['How to run','申し訳ありませんが、翻訳する内容を教えてください。','ja'],
    ['Información adicional','Não posso traduzir esse texto.','pt'],
    ['Más detalles','Bitte geben Sie den zu übersetzenden Text ein.','de'],
    ['Tienes toda la información en','Tienes toda la información en français.','fr'],
    ['Each user can read the files','ファイルを読めます。Each user can read the files','ja'],
    ['Retos de programación semanales 2023','Retos de programación semanales 2023.','fr'],
    ['Esta ferramenta permite organizar seus arquivos','Esta ferramenta permite organiser vos fichiers','fr'],
    ['Este proyecto permite descargar archivos','Ce logiciel permet de télécharger archivos','fr'],
    ['Test 【1】 then 【2】','Tester 【1】','fr']
   ]
   bad.push(['This utility helps you move your local music and all your favourite playlists to another account without changing their original order.','Un outil.','fr'])
   bad.push(['more details','Voici les détails. Désolé, je ne peux pas vous aider.','fr'])
   const rejected=bad.map(([src,out,lang])=>polishOutput(src,out,lang))
   const good=[
    ['Con GitHub Actions puedes usar Docker.','Avec GitHub Actions, vous pouvez utiliser Docker.','fr'],
    ['Open 【1】 and 【2】','【1】と【2】を開きます。','ja'],
    ['Gérez vos fichiers locaux','Organize seus arquivos locais','pt'],
    ['We are sorry for the delay.','Nous sommes désolés du retard.','fr']
   ].map(([src,out,lang])=>!!polishOutput(src,out,lang))
   const el=markdown('### Para empezar con **[GitHub](https://github.com)** visita [Docs](https://example.com).',{n:'a/b',b:'main'})
   const plan=inlinePlans.get(el.querySelector('h3'))
   const examples=[
    directionLabel('Echo: NextCloud to DropBox sync','ja'),
    directionLabel('CSV to JSON conversion','fr'),
    polishOutput('Retos de programación semanales 2023','2023 - Retos de programmation hebdomadales','fr'),
    polishOutput('Retos semanales de la comunidad','Défis semanal de la communauté','fr'),
    checkDigest('Ce projet propose des exercices de code semanalement.','Ejercicios de código semanales.','fr'),
    checkDigest('リストをexportするツールです。','Export lists.','ja')
   ]
   const calls=[]
   localJob=async(...args)=>{calls.push(!!args[6]);return calls.length===1?refusal:'Vous pouvez gérer vos fichiers.'}
   const src='Puedes gestionar tus archivos.'
   const answer=await tr(src)
   localJob=async()=>refusal
   let fails=false
   const invalid='Puedes cambiar tus opciones.'
   try{await tr(invalid)}catch{fails=true}
   return {examples,rejected,good,answer,calls,fails,cached:cache.has(invalid)||aiPersist.has(aiCacheKey(invalid)),digest:checkDigest(refusal,src,'fr'),slots:plan?.slots.map(n=>n.textContent),label:commonLabel('información importante','fr')}
  })
  assert.deepEqual(result.rejected.filter(Boolean),[])
  assert.deepEqual(result.examples,['Echo: NextCloudからDropBoxへの同期','Conversion de CSV vers JSON','2023 - Défis de programmation hebdomadaires','Défis hebdomadaires de la communauté','Ce projet propose des exercices de code chaque semaine.','リストをエクスポートするツールです。'])
  assert.ok(result.good.every(Boolean))
  assert.deepEqual(result.calls,[false,true])
  assert.equal(result.answer,'Vous pouvez gérer vos fichiers.')
  assert.ok(result.fails&&!result.cached)
  assert.equal(result.digest,'')
  assert.deepEqual(result.slots,['GitHub','Documentation'])
  assert.equal(result.label,'Informations importantes')
  console.log('PASS language quality filters, retry, cache, marked links, headings')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
