// Run against either extracted APK asset directory via FOSSLO_ASSETS.
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const path=require('node:path')
const root=process.env.FOSSLO_ASSETS||path.join(__dirname,'assets')
const sentence='Blood is in early pre-alpha.'
const raw='# Blood\n\n'+sentence+'\n\n**Blood** supports many platforms.\n\nInstall [Blood](https://github.com/anomalyco/blood) and '+String.fromCharCode(96)+'blood build'+String.fromCharCode(96)+'.\n\nUse blood samples for testing.\n\nBloodhound is unrelated.'
async function run(browser,mode){
 const page=await browser.newPage({viewport:{width:393,height:840},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
 page.setDefaultTimeout(6500)
 let requests=0,limited=mode!=='warm'
 const errors=[],translations=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/*',route=>{
  const u=new URL(route.request().url()),p=u.pathname,send=json=>route.fulfill({json})
  if(u.host!=='browse.invalid')return route.abort()
  if(p==='/'||/^\/[\w.-]+\.js$/.test(p))return route.fulfill({path:path.join(root,p==='/'?'index.html':p.slice(1))})
  if(p==='/search'){
   requests++
   if(mode==='empty')return send({items:[],total_count:0})
   if(mode==='restricted')return send({searchRestricted:true})
   if(limited)return send({status:429,group:'search',remaining:0,reset:Math.ceil(Date.now()/1000)+60})
   return send({total_count:200,items:Array.from({length:24},(_,i)=>({full_name:'team'+i+'/test',description:'A working example of a cached project.',stargazers_count:500+i,topics:['editor','desktop']}))})
  }
  if(p.startsWith('/ranking/'))return route.fulfill({body:JSON.stringify({n:'anomalyco/blood',gain:20,s:29000,d:'A very fast language.',l:'Rust',t:[]})+'\n'})
  if(p.startsWith('/raw/'))return route.fulfill({body:raw})
  if(p==='/translate'){
   const q=u.searchParams.get('q')
   translations.push(q)
   let out=q.replace(/Bloodhound/g,'猎犬').replace(/Blood/g,'血液').replace('is in early pre-alpha.','处于早期预览阶段。').replace('supports many platforms.','支持多个平台。').replace('Use blood samples for testing.','使用血液样本进行测试。').replace('is unrelated.','无关。')
   if(mode==='lost')out=out.replace(/【\d+】/g,'')
   return send([[[out,q]]])
  }
  if(p==='/ai/state')return send({installed:false,supported:false,progress:-1})
  return send({items:[],total_count:0,direct:true,google:true,proxy:true})
 })
 await page.addInitScript(()=>Object.assign(localStorage,{chosenTarget:'zh-CN',auto:'0',translationV4:'1',legalAgreed59:'1',seenTour:'1',aiDigest:'0',mtMode:'online'}))
 await page.goto('https://browse.invalid/?locale=zh_CN')
 await page.waitForFunction(()=>!loading&&$('msg').textContent&&!$('msg').textContent.includes('连接'))
 if(mode==='warm'){
  await page.waitForFunction(()=>publicPool.length===24)
  limited=true
  await page.reload()
 }
 await page.waitForFunction(empty=>empty?exhausted:/额度|受限/.test($('msg').textContent),mode==='empty')
 const stats=await page.evaluate(()=>({n:items.length,visible:document.querySelectorAll('#feed article').length,unique:new Set(items.map(keyOf)).size,builtin:items.every(r=>seed.some(s=>s.n===r.n)),cached:items.every(r=>r.s>400),untrusted:varied([{n:'bad/unknown',d:'unknown',c:'开发'},{n:'bad/zero',s:0,d:'poor',c:'安卓'}],3).length}))
 console.log(mode,stats,requests)
 if(mode==='reader'||mode==='lost'){
  await page.evaluate(s=>cache.set(s,'血液处于早期预览阶段。'),sentence)
  await page.click('#rankBtn')
  await page.locator('#rankList .result').first().click()
  await page.waitForSelector('#content .md p')
  const text=()=>page.locator('#content .md').innerText()
  const original=await text()
  assert.ok(original.includes(sentence))
  for(let pass=0;pass<2;pass++){
   await page.click('#zh')
   await page.waitForFunction(()=>!$('zh').dataset.busy&&$('content').innerText.includes('早期预览阶段'))
   const rendered=await text()
   assert.match(rendered,/Blood\s*处于早期预览阶段/,rendered)
   assert.match(rendered,/Blood\s*支持多个平台/)
   assert.ok(rendered.includes('血液样本')&&rendered.includes('猎犬')&&rendered.includes('blood build'))
   assert.equal(await page.locator('#content .md a').first().innerText(),'Blood')
   assert.equal(await page.locator('#content .md strong').first().innerText(),'Blood')
   await page.click('#zh')
   assert.equal(await text(),original)
  }
  const other=await page.evaluate(s=>markdown(s,{n:'another/project'}).querySelector('.translateText')?.textContent,sentence)
  assert.equal(other,sentence)
  assert.ok(!translations.some(s=>s.includes('【')&&s.includes('Bloodhound')))
 }else{
  assert.ok(stats.n>=3&&stats.n===stats.unique&&stats.n===stats.visible)
  assert.equal(stats.untrusted,0)
  assert.ok(mode==='warm'?stats.cached:stats.builtin)
  assert.equal(requests,mode==='warm'?2:mode==='empty'?3:1)
  if(mode==='cold'){
   const checks=await page.evaluate(()=>{
    const first=items[0],unknown={...first},low={...first,s:42},high={n:'company/high',s:560,d:'A complete application'}
    const foreign=varied([unknown,low],3,[],null,true)
    initialFeed=true
    ls.nextCards=JSON.stringify({next:[{r:low},{r:high}]})
    const resumed=openingCards()
    return [foreign.length,resumed.map(r=>r.n)]
   })
   assert.deepEqual(checks,[0,['company/high']])
  }
  await page.click('#feed article:first-child .read')
  await page.waitForSelector('#sheet[open] #sections button')
 }
 assert.deepEqual(errors,[])
 await page.close()
 console.log('PASS',mode)
}
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true})
 try{
  const results=await Promise.allSettled(['cold','restricted','empty','warm','reader','lost'].map(m=>run(browser,m)))
  for(const r of results)if(r.status==='rejected'){console.error(r.reason);process.exitCode=1}
 }finally{await browser.close()}
})()

