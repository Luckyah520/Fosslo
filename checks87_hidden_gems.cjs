// Hidden Gems recommendation checks. Uses the real feed ranking function.
const assert=require('node:assert/strict')
const path=require('node:path')
const {chromium}=require('playwright-core')

;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true})
 try{
  const page=await browser.newPage({viewport:{width:390,height:780},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
  page.setDefaultTimeout(7000)
  const root=process.env.FOSSLO_ASSETS||path.join(__dirname,'assets')
  await page.route('**/*',route=>{
   const u=new URL(route.request().url()),p=u.pathname
   if(u.host!=='browse.invalid')return route.abort()
   if(p==='/'||/^\/[-\w.]+\.js$/.test(p))return route.fulfill({path:path.join(root,p==='/'?'index.html':p.slice(1))})
   if(p==='/ai/state')return route.fulfill({json:{installed:true,supported:true,progress:-1}})
   if(p==='/net/probe'||p.startsWith('/net/'))return route.fulfill({json:{direct:true,google:true,proxy:true}})
   return route.fulfill({json:{items:[],total_count:0}})
  })
  await page.addInitScript(()=>Object.assign(localStorage,{chosenTarget:'zh-CN',auto:'0',translationV4:'1',legalAgreed59:'1',seenTour:'1',aiDigest:'0',aiSearch:'0',mtMode:'ai'}))
  await page.goto('https://browse.invalid/')
  await page.evaluate(()=>Promise.all([accountReady,aiInit,packInit]))
  const result=await page.evaluate(()=>{
   const high=Array.from({length:24},(_,i)=>({n:`high/repo-${i}`,d:'A mature open-source project with a complete README and active maintainers.',c:'开发',t:['opensource','developer'],l:'JavaScript',s:5000+i}))
   const gems=Array.from({length:10},(_,i)=>({n:`gem/repo-${i}`,d:'A polished Android application with an active community and a useful daily workflow.',c:'安卓',t:['android','app','opensource'],l:'Kotlin',s:40+i}))
   const poor=Array.from({length:10},(_,i)=>({n:`poor/repo-${i}`,d:'short',c:'其他',t:['misc'],l:'JavaScript',s:60+i}))
   const rows=[...high,...gems,...poor]
   const out=varied(rows,24,[],null)
   const hidden=out.map(r=>isHiddenGem(r)).map(Boolean)
   const generic={n:'generic/tool',d:'A complete command-line tool with active maintainers and useful documentation.',c:'开发',t:['cli','database'],l:'Rust',s:35}
   const malformed={n:'bad/tool',d:'short',c:'开发',t:['cli'],l:'Rust',s:35}
   return {out:out.map(r=>({n:r.n,s:r.s})),hidden,hiddenCount:hidden.filter(Boolean).length,generic:isHiddenGem(generic),malformed:isHiddenGem(malformed)}
  })
  assert.equal(result.out.length,24)
  assert.equal(result.hiddenCount,3)
  assert.equal(result.generic,true)
  assert.equal(result.malformed,false)
  assert.deepEqual(result.hidden.slice(0,3),[false,false,false])
  for(let i=1;i<result.hidden.length;i++)assert.ok(!(result.hidden[i]&&result.hidden[i-1]),'hidden gems must not be adjacent')
  const hiddenAt=result.hidden.map((v,i)=>v?i:-1).filter(i=>i>=0)
  for(let i=1;i<hiddenAt.length;i++)assert.ok(hiddenAt[i]-hiddenAt[i-1]>=8,'at most one hidden gem per eight cards')
  assert.equal(result.out.filter(r=>r.s<=400&&!result.hidden[result.out.findIndex(v=>v.n===r.n)]).length,0)
  const source=await require('node:fs').promises.readFile(path.join(root,'index.html'),'utf8')
  // ES2018 output uses double quotes and spaces around operators.
  assert.match(source,/stars:["']\s*\+\s*gemMin\s*\+\s*["']\.\.400 pushed:>["']\s*\+\s*gemDays/)
  assert.match(source,/page\s*%\s*4\s*===\s*3/)
  assert.match(source,/attempt\s*<\s*2\s*&&\s*!gemRecall/)
  console.log('PASS hidden-gem quality gate, first-three guard, 15% quota, cooldown, and low-star active recall')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
