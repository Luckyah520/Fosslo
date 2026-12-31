const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const path=require('node:path')
async function check(browser,dir){
 const page=await browser.newPage({isMobile:true,viewport:{width:360,height:750}})
 page.setDefaultTimeout(12500)
 let ok=true,ai=true,pack=false,slow=false
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/*',route=>{
  const u=new URL(route.request().url()),p=u.pathname,send=json=>route.fulfill({json})
  if(u.host!=='browse.invalid')return route.abort()
  if(p==='/'||/^\/[\w.-]+\.js$/.test(p))return route.fulfill({path:path.resolve(__dirname,dir,p==='/'?'index.html':p.slice(1))})
  if(p==='/ai/state')return send({installed:ai,supported:true,progress:-1})
  if(p==='/mt/state')return send({installed:pack,busy:false})
  if(p==='/translate'&&slow)return new Promise(resolve=>setTimeout(resolve,3600)).then(()=>route.abort()).catch(()=>{})
  if(p==='/translate')return ok?send([[['你好','hello']]]):route.abort()
  if(p.startsWith('/raw/'))return route.fulfill({body:'# Sample\n\nThis is a sample project.'})
  return send({items:[],total_count:0,direct:true,google:ok,proxy:true})
 })
 await page.addInitScript(()=>!localStorage.translationV4&&Object.assign(localStorage,{chosenTarget:'zh-CN',auto:'0',translationV4:'1',legalAgreed59:'1',seenTour:'1',aiDigest:'0',aiDraft:'0'}))
 const record=async(label,expected,saved=expected)=>{
  await page.waitForFunction(()=>netEnv.checked&&!netProbing)
  const state=await page.evaluate(()=>({active:mtChoice,saved:localStorage.mtMode||'-',aiButton:$('aiMode').getAttribute('aria-pressed'),google:netEnv.gOk,pack:packInstalled,ai:aiReady}))
  console.log(dir,label,JSON.stringify(state))
  assert.equal(state.active,expected,label);assert.equal(state.saved,saved,label)
  assert.equal(state.aiButton,String(expected==='ai'))
 }
 await page.goto('https://browse.invalid/?locale=zh_CN')
 await record('default online','online','-')
 pack=true
 await page.reload()
 await record('default with language pack','offline','-')
 await page.evaluate(()=>$('offlineMode').click())
 pack=false
 await page.reload()
 await record('explicit offline when pack unavailable','offline')
 await page.evaluate(()=>$('onlineMode').click())
 pack=true;ok=false
 await page.reload()
 await record('Google selected + probe fails','online')
 assert.equal(await page.evaluate(()=>$('netStatus').dataset.state),'warn')
 ok=true
 await page.evaluate(()=>probeNetworkEnv())
 await record('network restored','online')
 await page.reload()
 await record('Google back + relaunch','online')
 slow=true
 await page.reload()
 await record('Google times out with both local engines installed','online')
 assert.equal(await page.evaluate(()=>netEnv.gOk),false)
 slow=false
 await page.evaluate(()=>$('offlineMode').click())
 ok=false
 await page.reload()
 await record('offline selected + probe fails','offline')
 for(const mode of ['offline','online','ai']){
  await page.evaluate(m=>$(m+'Mode').click(),mode)
  ai=false
  await page.reload()
  await record('before model install',mode)
  ai=true
  await page.evaluate(()=>aiState())
  await record('model newly installed',mode)
  assert.deepEqual(await page.evaluate(()=>[ls.auto,ls.aiDraft]),['0','0'])
  await page.reload()
  await record('restart after model install',mode)
 }
 assert.deepEqual(errors,[])
 await page.close()
 console.log('PASS translation preference persistence, slow probe, recovery and model installation')
}
;(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true})
 try{await check(b,process.env.FOSSLO_ASSETS||'assets')}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

