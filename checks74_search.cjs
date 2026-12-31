// Run with node checks74_search.cjs (playwright-core and installed Edge).
// No network, device, or model downloads. Only the native responses are mocked.
const assert = require('node:assert/strict')
const path = require('node:path')
const {chromium} = require('playwright-core')

const requests = {
  fr:'lecteur de manga hors connexion pour Android',
  'zh-CN':'能离线看漫画的安卓开源软件',
  'zh-TW':'能離線看漫畫的安卓開源軟體',
  en:'offline manga reader for Android',
  ja:'オフラインで漫画が読めるAndroidアプリ',
  ko:'오프라인으로 만화를 볼 수 있는 안드로이드 앱',
  de:'Offline Manga Reader für Android',
  es:'lector de manga sin conexión para Android',
  ru:'офлайн читалка манги для андроида',
  pt:'leitor de mangá offline para Android',
  it:'lettore manga offline per Android'
}

function containsTerms(query, expected) {
  const tokens = query.toLowerCase().split(/\s+/)
  for(const term of expected.split(' ')) assert(tokens.includes(term), 'Missing '+term+' in '+query)
}

// Hit testing catches clipping by an ancestor with overflow:hidden even if
// getBoundingClientRect still reports the expected button position.
function inspectHeader() {
  const faults = []
  const channel = $('channelBtn'), rank = $('rankBtn'), account = $('account')
  const buttons = [channel, rank, account]
  const hit = (b,x,y)=>b.contains(document.elementFromPoint(x,y))
  let edge = 0
  for(const b of buttons) {
    const r = b.getBoundingClientRect()
    if(r.left < edge-1 || r.top < 0 || r.width < 32 || r.height < 32 ||
      r.right > innerWidth+1 || !hit(b,r.left+r.width/2,r.top+r.height/2))
      faults.push(b.id+' overlap or clipping '+JSON.stringify(r))
    edge = r.right
  }
  if(account.textContent.trim() !== projectText().stars) faults.push('account locale '+account.textContent)
  if(target==='fr' && !account.textContent.includes('Réglages')) faults.push('French label')
  if(account.scrollWidth > account.clientWidth+1 || account.scrollHeight > account.clientHeight+1)
    faults.push('account text clipped '+account.textContent+' '+account.scrollWidth+'/'+account.clientWidth)
  if(!rank.getAttribute('aria-label') || rank.querySelector('svg').getBoundingClientRect().width < 10)
    faults.push('rank icon or accessible name missing')
  channel.click()
  const options = [...document.querySelectorAll('#tabs button')]
  if(!options.length || channel.getAttribute('aria-expanded')!=='true') faults.push('channel list missing')
  for(const b of options) {
    const r=b.getBoundingClientRect()
    if(!r.width || !r.height || r.left<0 || r.right>innerWidth || r.bottom>innerHeight ||
       r.top<channel.getBoundingClientRect().bottom ||
       !hit(b,r.left+r.width/2,r.top+r.height/2) || !hit(b,r.left+r.width/2,r.bottom-4))
      faults.push('channel menu clipped '+b.textContent)
  }
  channel.click()
  if(!$('channelPanel').hidden) faults.push('channel list stayed open')
  return {lang:target, width:innerWidth, faults}
}

async function main(){
  const browser=await chromium.launch({channel:'msedge',headless:true})
  try {
    const page=await browser.newPage({viewport:{width:320,height:740},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
    page.setDefaultTimeout(4500)
    const errors=[], queries=[], prompts=[]
    let reply='',simulateTimeout=false
    page.on('pageerror',e=>errors.push(e.stack||e.message))
    await page.route('**/*',route=>{
      const u=new URL(route.request().url()), p=u.pathname
      if(u.host!=='browse.invalid') return route.abort()
      if(p==='/' || /^\/[\w.-]+\.js$/.test(p))
        return route.fulfill({path:path.join(__dirname,'assets',p==='/'?'index.html':p.slice(1))})
      const send=json=>route.fulfill({json})
      if(p==='/ai/state')return send({installed:true,supported:true,progress:-1})
      if(p==='/ai/explain'){
        prompts.push(u.searchParams.get('q'))
        return send({text:reply})
      }
      if(p.startsWith('/net/'))return send({direct:true,google:true,proxy:true})
      if(p==='/search' && u.searchParams.get('per_page')==='24')return send({total_count:1,items:[{
        full_name:'feed/active',description:'A mature open-source project with active maintainers.',topics:['drawing'],
        stargazers_count:5000,language:'JavaScript'
      }]})
      if(p==='/search' && u.searchParams.get('per_page')==='20'){
        queries.push(u.searchParams.get('q'))
        if(simulateTimeout && queries.length===1)return send({status:504})
        if(queries.length===2)return send({total_count:1,items:[{
          full_name:'test/manga',description:'Offline Android manga reader',topics:['android','manga'],
          stargazers_count:123,language:'Kotlin'
        }]})
      }
      return send({items:[],total_count:0})
    })
    await page.addInitScript(()=>{
      Object.assign(localStorage,{chosenTarget:new URL(location.href).searchParams.get('locale'),
        auto:'0',translationV4:'1',legalAgreed59:'1',seenTour:'1',aiDigest:'0',aiSearch:'1',mtMode:'ai'})
    })
    const faults=[]
    for(const lang of Object.keys(requests)){
      await page.goto('https://browse.invalid/?locale='+lang)
      await page.evaluate(()=>Promise.all([accountReady,aiInit,packInit]))
      await page.locator('#feed article').first().waitFor()
      for(const width of [320,360,393]){
        await page.setViewportSize({width,height:740})
        const stats=await page.evaluate(inspectHeader)
        assert.equal(stats.lang,lang)
        assert.equal(stats.width,width)
        for(const reason of stats.faults) faults.push(lang+' '+width+' '+reason)
      }
    }
    if(faults.length) console.error(faults)
    else console.log('PASS 11 locales × 3 header widths, account label, rank icon and channel menu')

    const scenarios=[
      ...Object.values(requests).map(q=>[q,'','manga reader offline android']),
      ['日本語の音声を文字にするアプリ','','japanese speech-to-text'],
      ['Je veux transférer des fichiers sans internet','','file transfer offline'],
      ['隐私友好的自托管密码管理器','','password manager privacy self-hosted'],
      ['安卓离线看漫画','manga reader ios','manga reader android offline'],
      ['帮我找个安卓离线看漫画的','Sorry, I cannot suggest projects','manga reader android offline'],
      ['安卓离线看漫画','Désolé, je ne connais pas ces projets','manga reader android offline'],
      ['安卓离线看漫画','language:Java music player','manga reader android offline'],
      ['安卓离线看漫画','music player','manga reader android offline']
    ]
    const plans=await page.evaluate(rows=>rows.map(([q,model])=>searchIntent(q,model)),scenarios)
    for(const [i,plan] of plans.entries()){
      const [q,model,required]=scenarios[i]
      for(const query of [plan.query,plan.retry]){
        containsTerms(query,required)
        assert.doesNotMatch(query,/\b(?:ios|ebook|lecteur|sorry|désolé|music|cannot)\b|language:/i,q+' -> '+query)
      }
      if(model && !model.startsWith('manga'))assert.equal(plan.usedAi,false,q+' '+model)
    }
    console.log('PASS multilingual search, refusal fallback and conflicting keywords')

    await page.click('#find')
    for(const answer of ['Sorry, I cannot help with that.','manga reader library']){
      queries.length=prompts.length=0
      reply=answer
      // Use distinct base queries so a cached empty first response cannot satisfy a retry.
      const q=answer.startsWith('Sorry')?'安卓离线看漫画':'Rust 安卓离线看漫画'
      await page.fill('#term',q)
      await page.click('#search button[type=submit]')
      try{
        await page.waitForFunction(text=>searchPageNo===2 && $('results').childElementCount===1 && $('term').value===text,q)
      }catch(err){
        console.error({queries,prompts,errors,context:await page.evaluate(()=>({searchPageNo,searchQuery,aiReady,aiSearchOn,activePage,notice:$('searchNotice').textContent,status:$('searchStatus').textContent}))})
        throw err
      }
      assert.deepEqual(prompts,['User request: '+q])
      assert.ok(queries.length>=2&&queries.length<=3)
      for(const sent of queries)containsTerms(sent,'android offline manga reader archived:false')
      if(answer.startsWith('Sorry')){
        assert.doesNotMatch(queries.join(' '),/sorry|cannot|help/i)
        assert.match(queries[queries.length-1],/in:[^ ]*readme/)
        for(const sent of queries.slice(1))containsTerms(sent,'manga reader')
      }else{
        // Rust is normalized to the GitHub qualifier `language:rust`.
        assert.match(queries[0],/\blanguage:rust\b/i)
        for(let qi=1;qi<queries.length;qi++){
          assert.match(queries[qi],/\blanguage:rust\b/i)
          assert.doesNotMatch(queries[qi],/\blibrary\b/)
        }
      }
      // The displayed query is the accepted retry (first tier with >=1 result), which must be one of the sent queries.
      const shownQuery=(await page.locator('#searchNotice strong').textContent()).replace(' archived:false','')
      assert.ok(queries.some(s=>s.replace(' archived:false','')===shownQuery),'shown query '+shownQuery+' not in '+JSON.stringify(queries))
    }
    console.log('PASS search submission, progressive retries preserving explicit constraints and displayed query')
    await page.goto('https://browse.invalid/?locale=fr')
    await page.evaluate(()=>Promise.all([accountReady,aiInit,packInit]))
    await page.click('#find')
    queries.length=0
    simulateTimeout=true
    reply='manga reader'
    await page.fill('#term',requests.fr)
    await page.click('#search button[type=submit]')
    await page.waitForSelector('.searchError')
    assert.match(await page.locator('.searchError').textContent(),/504.*Réessayer/)
    assert.doesNotMatch(await page.locator('#searchList').innerText(),/[一-龥]/)
    await page.click('.searchError button')
    await page.waitForSelector('#results .result')
    assert.equal(await page.locator('.searchError').count(),0)
    assert.match(await page.locator('#searchNotice strong').textContent(),/manga/)
    // Retry re-sends the same primary query first, then may relax constraints progressively.
    assert.ok(queries.length>=2&&queries.length<=4,'expected 2..4 queries after retry, got '+queries.length)
    assert.equal(queries[0],queries[1])
    assert.match(queries[0],/manga reader android offline/)
    console.log('PASS French 504 and retry without stale error')
    assert.deepEqual(errors,[])
    assert.deepEqual(faults,[])
  } finally {
    await browser.close()
  }
}
main().catch(err=>{console.error(err);process.exitCode=1})
