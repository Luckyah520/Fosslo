const fs=require('fs'),assert=require('node:assert/strict'),{chromium}=require('playwright-core')
const read=f=>fs.readFileSync('assets/'+f,'utf8')
const html=read('index.html'),lib=read('briefing.js')
const block=html.slice(html.indexOf('let aiTimer,'),html.indexOf('let aiDelay'))
async function summaries(){
 const api=new Function(lib+'\n'+block+'\n'+String.raw`
 const target='zh-CN',document={hidden:false},ls={aiDigest:'1'},aiReady=true
 let calls=0,output=''
 async function json(){calls++;return {text:output}}
 return {Briefing,checkDigest,groundedDigest,localJob,count:()=>calls,reload:()=>{aiResults.clear();loadDigests()},
  run:(r,raw,result)=>{output=result;return digest(r,raw,()=>true)}}
`)()
 const repo={n:'sample/Video','d':'An unofficial library for interacting with the Yandex VOT API.'}
 const raw='## Installation\nInstall with Node.js\n## Getting started\n~~~js\nconst output=await client.translateVideo({videoData}); // secretData\n~~~\n## Build\nBuild without updating proto files.\n## Tests\nThe library has minimal test coverage.'
 const evidence=api.Briefing.evidence(repo,raw)
 assert.match(evidence,/translate video/)
 assert.doesNotMatch(evidence,/secretData|Build without|Install with|test coverage/)
 assert.match(await api.run(repo,raw,'这是一个用于与 Yandex VOT API 交互的非官方库。'),/非官方库.*Yandex VOT.*翻译视频/)
 const link={n:'test/links',d:'A Chrome extension that opens Steam store links in the Steam desktop client.'}
 assert.match(await api.run(link,'','打开 Steam 链接。'),/Chrome.*Steam.*客户端/)
 assert.equal(api.count(),0,'exact operations should bypass cold inference')
 const price={n:'test/prices',d:'A Chrome extension for Steam.'}
 const doc='## Features\n- Compare prices and see the price history of Steam games in your browser.\n## Roadmap\n- Automatically buy games.'
 assert.doesNotMatch(api.Briefing.evidence(price,doc),/buy games/)
 assert.equal(api.groundedDigest(api.Briefing.evidence(price,doc)),'')
 assert.equal(await api.run(price,doc,'这是一个能提升效率的强大工具。'),'')
 assert.equal(await api.run(price,doc,'这个 Chrome 扩展可以查看 Steam 游戏的历史价格。'),'这个 Chrome 扩展可以查看 Steam 游戏的历史价格。')
 assert.equal(api.checkDigest('在 Windows 下载视频。','Download videos.','zh-CN'),'')
 const compiler=api.Briefing.make({n:'PerryTS/perry',d:''},'Perry compiles the TypeScript you already write into real machine-code executables. No Node.js to install.\nPerry removes the engine.\nRun the installation guide to verify your setup.',true)
 assert(compiler.grounded&&compiler.lead.includes('TypeScript')&&compiler.lead.includes('原生程序'))
 assert.match(compiler.detail,/不用另装 Node\.js/)
 assert.equal(api.checkDigest('佩里拆除了发动机。','Perry compiles TypeScript.','zh-CN'),'')
 await new Promise(done=>setTimeout(done,350))
 const before=api.count()
 api.reload()
 assert.match(await api.run(price,doc,'invalid cache miss'),/历史价格/)
 assert.equal(before,api.count(),'identical evidence should restore on next launch')
 await Promise.all([api.localJob('tr','Duplicate',()=>false),api.localJob('tr','Duplicate',()=>true)])
 assert.equal(api.count()-before,1)
 console.log('PASS summary evidence, separate use cases, unsupported claims, in-flight dedup')
}
async function gestures(){
 const browser=await chromium.launch({headless:true,channel:'msedge'})
 try{
  const page=await browser.newPage({locale:'zh-CN',viewport:{width:393,height:820},isMobile:true,hasTouch:true,serviceWorkers:'block'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/*',route=>{
   const {host,pathname:p}=new URL(route.request().url())
   if(host!=='browse.invalid')return route.abort()
   if(p==='/'||/^\/[\w.-]+\.js$/.test(p))return route.fulfill({path:'assets/'+(p==='/'?'index.html':p.slice(1))})
   return route.fulfill({body:'{}'})
  })
  await page.addInitScript(()=>Object.assign(localStorage,{auto:'0',seenTour:'1',legalAgreed59:'1',aiDigest:'0'}))
  await page.goto('https://browse.invalid/')
  await page.evaluate(async()=>{
   await accountReady;await aiInit;await packInit
   gen++;items=['first','second','third'].map(n=>({n:'sample/'+n,d:'说明',s:42}))
   exhausted=true;previewReadme=async()=>'';render()
  })
  await page.waitForFunction(()=>document.querySelector('#feed article[data-prepared]'))
  const content=page.locator('#feed article').first().locator('.excerpt')
  await content.evaluate(el=>{el.textContent='这里是一个比较长的项目说明，向上滑动可以继续阅读。\n'.repeat(36)+'最后一行'})
  await page.waitForSelector('#feed .stage[data-more-text]',{timeout:2000})
  const point=await content.boundingBox()
  assert(point.height>40)
  const swipe=async()=>{
   const x=point.x+65,y=point.y+point.height*.8
   await page.mouse.move(x,y);await page.mouse.down()
   await page.mouse.move(x,y-Math.min(point.height*.65,202),{steps:12});await page.mouse.up()
   await page.waitForTimeout(550)
  }
  await swipe()
  const state=()=>page.evaluate(()=>[deck.scrollTop,deck.querySelector('.excerpt').scrollTop,$('sheet').open,deck.clientHeight])
  let [top,inner,open]=await state()
  assert.equal(top,0);assert(inner>0);assert(!open)
  await page.waitForFunction(()=>!excerptFrame,null,{timeout:2000})
  await content.evaluate(el=>el.scrollTop=el.scrollHeight)
  await swipe()
  const after=await state()
  assert(Math.abs(after[0]-after[3])<2,JSON.stringify(after))
  assert(!after[2]);assert.deepEqual(errors,[])
  for(const [width,height] of [[393,820],[820,393]]){
   await page.setViewportSize({width,height})
   const frames=await page.evaluate(async()=>{
    $('legalOpen').click()
    const dialog=$('legalGate'),frames=[]
    for(const time of [0,50,120,240]){
     for(const a of dialog.getAnimations()){a.pause();a.currentTime=time}
     const r=dialog.getBoundingClientRect()
     frames.push([r.left+r.width/2-innerWidth/2,r.top+r.height/2-innerHeight/2,$('legalConfirm').getBoundingClientRect().bottom-r.bottom])
     await new Promise(requestAnimationFrame)
    }
    dialog.close()
    return frames
   })
   assert(frames.every(([x,y,b])=>Math.abs(x)<1&&Math.abs(y)<1&&b<=0),JSON.stringify(frames))
  }
  console.log('PASS portrait + landscape legal dialog centers, animation + footer')
  console.log('PASS long excerpt scroll, boundary paging, no accidental detail')
 }finally{await browser.close()}
}
summaries().then(gestures).catch(e=>{console.error(e);process.exitCode=1})

