// Regression test against the bundled, isolated WebView fixtures used by checks79.
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const locales=['zh-CN','zh-TW','en','ja','ko','fr','de','es','ru','pt','pt-PT','it']
const root=process.env.FOSSLO_ASSETS||'assets'
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true})
 const errors=[]
 try{
  for(const lang of locales){
   const page=await browser.newPage({viewport:{width:320,height:700},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
   page.on('pageerror',e=>errors.push(String(e)))
   await page.route('**/*',route=>{
    const u=new URL(route.request().url()),p=u.pathname
    if(u.host!=='browse.invalid')return route.abort()
    if(p==='/'||/^\/[\w.-]+\.js$/.test(p))return route.fulfill({path:root+'/'+(p==='/'?'index.html':p.slice(1))})
    if(p.startsWith('/ranking/'))return route.fulfill({body:JSON.stringify({n:'team/example',gain:100,s:600,d:'Test row.',l:'Rust',t:[]})+'\n'})
    if(p==='/ai/state')return route.fulfill({json:{installed:false,supported:false,progress:-1}})
    if(p.startsWith('/raw/'))return route.fulfill({body:'# Example\n\nA sample README.'})
    return route.fulfill({json:{items:[],total_count:0,direct:true,google:true,proxy:true}})
   })
   await page.addInitScript(l=>Object.assign(localStorage,{chosenTarget:l,translationV4:'1',legalAgreed59:'1',seenTour:'1',auto:'0',aiDigest:'0',mtMode:'offline'}),lang)
   await page.goto('https://browse.invalid/?locale='+lang)
   await page.evaluate(()=>Promise.all([accountReady,aiInit,packInit]))
   for(const width of [320,340,360,412]){
    await page.setViewportSize({width,height:700})
    const data=await page.evaluate(()=>{
     const b=document.querySelector('#rankBtn'),box=b.getBoundingClientRect(),a=document.querySelector('#account').getBoundingClientRect()
     return {width:innerWidth,label:b.innerText,font:parseFloat(getComputedStyle(b).fontSize),left:box.left,right:box.right,account:a.left,channel:document.querySelector('#channelBtn').offsetWidth,overflow:b.scrollWidth-b.clientWidth}
    })
    assert.ok(data.font>=12&&data.label.trim()&&data.overflow<=1&&data.left>=0&&data.channel>=35&&data.right<=data.account+1&&data.account<width,JSON.stringify({lang,data}))
   }
   if(lang==='en'||lang==='zh-CN'){
    await page.setViewportSize({width:320,height:700})
    await page.click('#rankBtn')
    await page.locator('#rankList .result').first().click({timeout:4000})
    await page.waitForSelector('#sheet[open] #content')
    await page.waitForSelector('#content .md',{timeout:4500})
    const metrics=await page.evaluate(()=>{
     const prose='手机端比较多个不同项目的功能，长句需要适当换行而不能排成一列。'
     const row='<tr><td>Muse</td><td>'+prose+'</td><td>Android</td><td>Desktop</td><td>Supported</td><td>Windows</td></tr>'
     const image='<img src="https://raw.githubusercontent.com/team/example/HEAD/shot.png" alt="Screenshot">'
     const html='<table>'+row.repeat(40)+'</table><table>'+row.replace('Muse',image)+'</table><table><tr><td>'+image+'</td><td>'+image+'</td></tr></table>'
     const content=document.querySelector('#content')
     content.replaceChildren(markdown(html,{n:'team/example'},'',true))
     const tables=Array.from(content.querySelectorAll('table'))
     const data=tables.map(t=>{
       const cell=t.rows[0].cells[1];t.scrollLeft=130
       return {available:t.clientWidth,width:t.scrollWidth,left:t.scrollLeft,cell:cell.offsetWidth,height:cell.offsetHeight,layout:getComputedStyle(t).tableLayout}
     })
     const toggle=content.querySelector('.tableToggle'),t=tables[0]
     const visible=()=>Array.from(t.rows).filter(r=>r.offsetHeight).length
     const states=[visible()]
     toggle.click();states.push(visible());toggle.click();states.push(visible())
     return {data,states,sheetOverflow:document.querySelector('#sheet').scrollWidth-document.querySelector('#sheet').clientWidth}
    })
    console.log(lang,JSON.stringify(metrics))
    for(const t of metrics.data.slice(0,2))assert.ok(t.left>0&&t.width>t.available&&t.cell>145&&t.height<140)
    assert.equal(metrics.data[2].layout,'fixed')
    assert.deepEqual(metrics.states,[6,40,6])
    assert.ok(metrics.sheetOverflow<=1)
   }
   await page.close()
  }
  assert.deepEqual(errors,[])
  console.log('PASS '+root+' 12 locales x 4 widths, narrow README data, mixed and gallery tables')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
