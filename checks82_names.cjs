// Local integration check. Stub native model and GitHub responses, keep app code real.
const assert = require('node:assert/strict')
const path = require('node:path')
const {chromium} = require('playwright-core')
async function main() {
 const browser = await chromium.launch({channel:'msedge',headless:true})
 try {
  const page = await browser.newPage({viewport:{width:360,height:740},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
  const queries=[], prompts=[], errors=[]
  let reply='Music'
  page.setDefaultTimeout(6500)
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/*',route=>{
   const u=new URL(route.request().url()),p=u.pathname
   if(u.host!=='browse.invalid') return route.abort()
   if(p==='/' || /^\/[\w.-]+\.js$/.test(p))
    return route.fulfill({path:path.join(process.env.FOSSLO_ASSETS||path.join(__dirname,'assets'),p==='/'?'index.html':p.slice(1))})
   const send=json=>route.fulfill({json})
   if(p==='/ai/state')return send({installed:true,supported:true,progress:-1})
   if(p==='/ai/explain'){prompts.push(u.searchParams.get('q'));return send({text:reply})}
   if(p.startsWith('/net/'))return send({direct:true,google:true,proxy:true})
   if(p==='/search' && u.searchParams.get('per_page')==='20')queries.push(u.searchParams.get('q'))
   return send({items:[],total_count:0})
  })
  await page.addInitScript(()=>Object.assign(localStorage,{chosenTarget:'zh-CN',auto:'0',translationV4:'1',legalAgreed59:'1',seenTour:'1',aiDigest:'0',aiSearch:'1',mtMode:'ai'}))
  await page.goto('https://browse.invalid/')
  await page.evaluate(()=>Promise.all([accountReady,aiInit,packInit]))
  await page.click('#find')
  async function submit(input){
   prompts.length=queries.length=0
   await page.fill('#term',input)
   await page.click('#search button[type=submit]')
   await page.waitForFunction(()=>searchPageNo===2)
   const ui=await page.evaluate(()=>({input:$('term').value,notice:$('searchNotice').innerText,hidden:$('searchNotice').hidden,query:searchQuery}))
   assert.equal(ui.input,input)
   if(input==='Muse'&&queries.length)console.log(JSON.stringify({input,queries,prompts,ui}))
   return ui
  }
  for(const [input,expected=input] of [['Muse'],['muse'],['MUSE'],['Cider'],['Fosslo'],['Muse 这个软件','Muse'],['找一下 Muse 这个软件','Muse'],['幫我找一下 muse 這個軟體','muse'],['owner/Muse'],['Muse language:Kotlin'],['Muse-Player']]){
   const ui=await submit(input)
   assert.equal(ui.query,expected)
   assert.ok(queries.every(q=>q===expected))
   if(input==='Muse')assert.deepEqual(queries,['Muse'])
   assert.deepEqual(prompts,[])
   assert.equal(ui.hidden,false)
   assert.ok(ui.notice.includes(expected))
   assert.doesNotMatch(ui.notice,/music/i)
  }
  const plans=await page.evaluate(()=>['Muse','muse','找一下 Muse 这个软件','Muse 安卓版','Muse 音乐播放器','安卓离线听歌','kalender','traductor','Muse for Android','muse android'].map(q=>searchIntent(q,'Music')))
  for(const p of plans.slice(0,4))for(const q of [p.query,...p.retries]){
   assert.match(q,/\bmuse\b/i)
   assert.doesNotMatch(q,/\bmusic\b/i)
  }
  assert.match(plans[3].query,/\bandroid\b/)
  for(const q of [plans[4].query,...plans[4].retries])assert.match(q,/\bmuse\b/i)
  assert.match(plans[4].query,/\bmusic\b/)
  assert.match(plans[5].query,/\bmusic player android offline\b/)
  assert.match(plans[6].query,/calendar/)
  assert.match(plans[7].query,/translator/)
  for(const p of plans.slice(8))for(const q of [p.query,...p.retries]){
   assert.match(q,/\bmuse\b/i)
   assert.match(q,/\bandroid\b/)
   assert.doesNotMatch(q,/\bmusic\b/i)
  }
  const desc=await submit('安卓离线听歌')
  assert.match(desc.query,/music player android offline/)
  assert.deepEqual(prompts,['User request: 安卓离线听歌'])
  assert.ok(queries.length>=2)
  await submit('Muse')
  assert.deepEqual(prompts,[])
  await page.click('#searchNotice .aiEditBtn')
  await page.waitForFunction(()=>isAiSearch && searchPageNo===2)
  assert.deepEqual(prompts,['User request: Muse'])
  const again=await submit('Muse')
  assert.equal(again.query,'Muse')
  assert.deepEqual(prompts,[])
  await page.evaluate(()=>{aiReady=false;aiIntentCache.clear();searchMemory.clear()})
  const offline=await submit('Muse这个软件')
  assert.equal(offline.query,'Muse')
  assert.deepEqual(prompts,[])
  assert.deepEqual(queries,['Muse'])
  assert.deepEqual(errors,[])
  console.log('PASS project names, traditional/simplified Chinese wrappers, Android qualifiers, retries, explicit opt-in, cache isolation and no-model path')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
