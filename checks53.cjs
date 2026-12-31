const fs=require('fs'),vm=require('vm'),assert=require('assert')
const h=fs.readFileSync('assets/index.html','utf8'),part=(a,b)=>h.slice(h.indexOf(a),h.indexOf(b,h.indexOf(a)))
const items='ABCDE'.split('').map(n=>({n:'org/'+n})),ls={auto:'1'},target='zh-CN'
const deck={clientHeight:600,scrollTop:0,children:items.map(r=>({dataset:{loaded:'1',prepared:'1'},querySelector:s=>({dataset:{translated:target},textContent:s+r.n})}))}
const ctx={scheduleNext(){},ls,items,deck,target,query:'',names:['home'],tab:'home',mtChoice:'ai',keyOf:r=>r.n,fresh:r=>r.n!=='org/C',summaryFor:r=>r,cardSummaries:{get:r=>r},visualY:null,settleGoal:null,useAI:()=>true,packInstalled:true,modeEpoch:1,needs:()=>true,skipEnglishModel:()=>false,keepLiteral:()=>false,translateOffline:async s=>'译'+s,polishChinese:(s,t)=>t}
vm.runInNewContext(part('function localizedTerms(', 'function polishOutput(')+part('function targetLanguageBase(', 'function aiLangQuery(')+part('let initialFeed=',"let nextTimer")+part('const cardDrafts=', 'let draftObserver'),ctx)
assert.equal(ctx.saveNext(),1)
const next=ctx.takeNext()
assert.equal(next.map(r=>r.n).join(','),'org/B,org/D')
assert.equal(next[0].detail,'.excerptorg/B')
assert.equal(ctx.takeNext().length,0)
const els=['top','bottom','stale'].map(textContent=>({textContent,isConnected:true,dataset:{}}))
els.forEach(ctx.primeCard);els[2].textContent='new'
setImmediate(()=>{assert.deepEqual(els.map(e=>e.textContent),['译top','译bottom','new']);console.log('PASS ordered resume, vote filtering, translated text, both drafts, stale result')})
