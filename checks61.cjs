const fs=require('node:fs'),assert=require('node:assert/strict')
const h=fs.readFileSync('assets/index.html','utf8')
const j=fs.readFileSync('Main.java','utf8')
const m=fs.readFileSync('AndroidManifest.xml','utf8')
const b=fs.readFileSync('build.ps1','utf8')

// 1. Version sync 0.61
assert(h.includes('Fosslo · 0.70.1'),'index.html missing Fosslo · 0.70.1')
assert(j.includes('FossloAndroid/0.70.1'),'Main.java UA missing 0.69')
assert(m.includes('versionCode="71"')&&m.includes('versionName="0.70.1"'),'AndroidManifest missing 0.69')
assert(b.includes('Fosslo-0.70.1.apk'),'build.ps1 missing 0.69')

// 2. Issue #1: Multi-turn ChatML follow-up isolation, raw ** cleanup, deterministic capacity math, background loading cleanup
assert(j.includes('static String buildFollowUpPrompt(')&&j.includes('static String cleanExplainOut('),'Main.java missing structured multi-turn follow-up prompt or markdown bold cleanup')
assert(h.includes('function cleanExplainText(')&&h.includes('function solveCapacityFollowUp('),'index.html missing cleanExplainText or solveCapacityFollowUp')
assert(h.includes('clearLoadingTurns()')&&h.includes("if(document.hidden){digestTicket++;explainTicket++;if(typeof stopExplainWork==='function')stopExplainWork();clearLoadingTurns()"),'onDetailVis must cancel explain and clear stuck loading bubble')

const slice=(a,b)=>h.slice(h.indexOf(a),h.indexOf(b,h.indexOf(a)))
const capTest=new Function('assert',`
 const target='zh-CN'
 `+slice(' function cleanExplainText(',' function buildExplainDoc(')+`
 assert.equal(cleanExplainText('**最低要求**：需要 __16 GB__ **RAM**'),'最低要求：需要 16 GB RAM')

 // Mference repro: 8GB RAM vs 16GB minimum
 const doc='项目：NeelM0906/Mference\\n简介：Minimum RAM: 16GB.'
 const ans1=solveCapacityFollowUp(doc,'My Mac has 8GB RAM. Can I run it',[])
 assert(ans1&&ans1.includes('16 GB')&&ans1.includes('8 GB')&&ans1.includes('仅核对'),'Turn 1 must state below 16 GB minimum, 8 GB short, and avoid guaranteeing other specs: '+ans1)
 const ans2=solveCapacityFollowUp(doc,'How many GB am I short. Just the number',[{q:'My Mac has 8GB RAM. Can I run it',a:ans1}])
 assert.equal(ans2,'8 GB','Turn 2 just-the-number must return exact 8 GB')

 // Dynamic values (no hardcoded 8/16) & multi-tier min/recommended
 const doc2='Minimum RAM: 16GB. Recommended RAM: 32GB.'
 assert.equal(solveCapacityFollowUp(doc2,'How many GB am I short. Just the number',[{q:'I have 12GB RAM',a:''}]),'4 GB')
 assert.equal(solveCapacityFollowUp(doc2,'How many GB am I short for recommended. Just the number',[{q:'I have 24GB RAM',a:''}]),'8 GB')
 assert.equal(solveCapacityFollowUp(doc2,'How many GB am I short. Just the number',[{q:'I have 24GB RAM',a:''}]),'0 GB')
 const okRun=solveCapacityFollowUp(doc2,'I have 24GB RAM. Can I run it',[])
 assert(okRun&&okRun.includes('已达到文档最低要求')&&okRun.includes('32 GB'),'24GB should meet 16GB min and note 32GB recommended: '+okRun)

 // Never confuse RAM with VRAM or Disk (including same-line mixed specs!)
 assert.equal(solveCapacityFollowUp('Requires 16GB VRAM GPU.','My Mac has 8GB RAM. Can I run it',[]),null,'must not confuse RAM with VRAM')
 assert.equal(solveCapacityFollowUp('Needs 20GB free disk space.','My Mac has 8GB RAM. Can I run it',[]),null,'must not confuse RAM with disk')
 assert.equal(solveCapacityFollowUp('Requires 16GB RAM and 20GB disk space.','How many GB am I short. Just the number',[{q:'My PC has 8GB RAM',a:''}]),'8 GB','same-line RAM + disk must bind 16GB to RAM')
 assert.equal(solveCapacityFollowUp('Requires 16GB RAM and 20GB disk space.','How many GB am I short. Just the number',[{q:'My PC has 10GB disk space',a:''}]),'10 GB','same-line RAM + disk must bind 20GB to disk, not 16GB RAM')
 assert.equal(solveCapacityFollowUp('最低需要 16G 内存。','还差几G，只给数字',[{q:'我电脑 8G 内存能跑吗',a:''}]),'8 GB','Chinese 8G/16G shorthand must compute cleanly')
 assert.equal(solveCapacityFollowUp('A fast lightweight CLI tool.','My Mac has 8GB RAM. Can I run it',[]),null,'missing requirement must return null')
 assert.equal(cleanExplainText('### 结论\\n**16 GB** __RAM__'),'结论\\n16 GB RAM','must strip markdown headings and bold')
 console.log('PASS 0.61 Issue #1: deterministic capacity math (same-line mixed & Chinese G), bold/heading cleanup, multi-turn isolation')
`)
capTest(assert)

// 2b. Upgraded AI Assistant UI & self-audit + polish checks
assert(h.includes('id=aiExplainMeta')&&h.includes('id=aiExplainStop')&&h.includes('id=aiExplainClear')&&h.includes('renderOverview')&&h.includes('aiDots'),'upgraded AI assistant UI elements missing')
assert(h.includes('restoreOverviewIfInterrupted')&&h.includes('execCommand')&&h.includes('收起速览')&&h.includes("retryBtn.textContent='重试'"),'AI assistant polish (interrupt restore, clipboard fallback, fold overview, failed-turn retry) missing')
assert(h.includes("setTrState('busy','正在翻译当前段落…')"),'active translation busy indicator missing')
assert(h.includes("toggledOriginal=false;$('statusTr').hidden=true;delete $('zh').dataset.busy"),'section switch must clear #zh busy state')
assert(h.includes("a.removeAttribute('src')")&&!h.includes("a.src='';a.src=href"),'imgRetry must avoid synchronous empty-src error loop')

// 3. Issue #2: Non-sticky #statusTr + clean #zh busy indicator (no cryptic #trStateBtn) + badgeRow
assert(!h.includes('#statusTr:not([hidden]){position:sticky'),'#statusTr must not be sticky')
assert(h.includes('#statusTr{position:fixed;')&&!h.includes('id=trStateBtn'),'floating #statusTr must exist without cryptic #trStateBtn')
assert(h.includes('.md .badgeRow{display:flex;flex-wrap:wrap;')&&h.includes('a.badgeLink'),'badgeRow pill layout CSS missing')
assert(h.includes(".closest('.translateText,pre,code,kbd,.badgeRow,.badgeLink,.noTr')"),'prepareInline must skip badgeRow/noTr')

// 4. Issue #3: Dual-layer ServerBox screenshot allowlist (Main.java + index.html) + non-destructive imgRetry
assert(j.includes('static boolean isAllowedProjectImage(Uri u)')&&j.includes('if(isAllowedProjectImage(u)&&!r.isForMainFrame()&&"GET".equals(r.getMethod()))return null;'),'Main.java missing strict project image allowlist')
assert(h.includes('function isAllowedProjectMedia(u)')&&h.includes("className='imgRetry noTr'"),'index.html missing project media allowlist or imgRetry fallback')

const mediaTest=new Function('assert',
 slice('const siteImages=','// Filter only card art.')+`
 const repo={n:'lollipopkit/ServerBox'}
 const host='cdn.'+'lollipopkit.com'
 const protoS='https:'+'//',protoH='http:'+'//'
 const ok1=mediaUrl(protoS+host+'/serverbox/screenshot/mac/home.jpg?v=20261208',repo)
 assert(ok1&&ok1.href===protoS+host+'/serverbox/screenshot/mac/home.jpg?v=20261208','valid ServerBox desktop screenshot with query must pass')
 const ok2=mediaUrl(protoS+host+'/serverbox/screenshot/iphone/home.jpg?v=20261208',repo)
 assert(ok2&&ok2.href===protoS+host+'/serverbox/screenshot/iphone/home.jpg?v=20261208','valid ServerBox mobile screenshot must pass')
 assert.equal(mediaUrl(protoH+host+'/serverbox/screenshot/mac/home.jpg',repo),null,'non-HTTPS must be rejected')
 assert.equal(mediaUrl(protoS+host+'.invalid/serverbox/screenshot/mac/home.jpg',repo),null,'lookalike domain must be rejected')
 assert.equal(mediaUrl(protoS+host+'/other/home.jpg',repo),null,'wrong path must be rejected')
 assert.equal(mediaUrl(protoS+host+'/serverbox/screenshot/../secret.jpg',repo),null,'path traversal must be rejected')
 assert.equal(mediaUrl(protoS+host+'/serverbox/screenshot/mac/bad.js',repo),null,'non-image extension must be rejected')
 console.log('PASS 0.61 Issue #3: dual-layer ServerBox screenshot allowlist & strict rejection')
`)
mediaTest(assert)
