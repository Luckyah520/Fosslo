const fs = require('node:fs'), assert = require('node:assert/strict')
const h = fs.readFileSync('assets/index.html', 'utf8')
const j = fs.readFileSync('Main.java', 'utf8')
const m = fs.readFileSync('AndroidManifest.xml', 'utf8')
const b = fs.readFileSync('build.ps1', 'utf8')

// 0. Version sync 0.67
assert(h.includes('Fosslo · 0.70.1'), 'index.html missing Fosslo · 0.70.1')
assert(j.includes('FossloAndroid/0.70.1'), 'Main.java UA missing 0.69')
assert(m.includes('versionCode="71"') && m.includes('versionName="0.70.1"'), 'AndroidManifest missing 0.69')
assert(b.includes('Fosslo-0.70.1.apk'), 'build.ps1 missing 0.69')

// 1. Bug #1 (High): Pure Local AI never hijacks feed .excerpt into offline draft, and append-card gates on aiDraftMode()
assert(
  h.includes("if(false&&useAI()&&aiFastMode()&&(typeof aiDraftMode!=='function'||aiDraftMode())&&packInstalled&&a.classList.contains('excerpt')&&!skipEnglishModel(src)){"),
  'Bug #1: observe() pure AI mode must not hijack feed .excerpt into offline draft'
)
assert(
  h.includes("if(!useAI()&&(typeof aiDraftMode!=='function'||aiDraftMode())&&packInstalled&&target==='zh-CN')draftObserver.observe(el)"),
  'Bug #1: append-card draftObserver.observe(el) must gate out pure AI and check aiDraftMode()'
)
console.log('PASS 0.67 Bug #1: Pure AI mode never hijacks feed .excerpt into offline draft')

// 2. Bug #2 (High): Main.java infer() ctxSize floor raised from 512 to 1024
assert(
  j.includes('int ctxSize=!translate?1024:(cleanInput.length()<=700?1024:2048);'),
  'Bug #2: Main.java infer() must use min ctxSize=1024 for single-paragraph translation'
)
assert(
  !j.includes('cleanInput.length()<=260?512'),
  'Bug #2: old 512 ctxSize branch must be removed'
)
console.log('PASS 0.67 Bug #2: Main.java single-paragraph translate ctxSize floor raised to 1024')

// 3. Bug #3 (High): tasteAiBtn uses localExplain queue, shows failure feedback, and adapts ask to target language
const slice = (a, b) => {
  const s = h.indexOf(a)
  assert(s >= 0, 'missing anchor: ' + a)
  const e = h.indexOf(b, s)
  assert(e > s, 'missing end anchor: ' + b)
  return h.slice(s, e)
}
const tasteClick = slice('aiBtn.onclick=async()=>{', 'function renderLikesGrid(){')
assert(tasteClick.includes("localExplain(doc,ask,()=>aiBtn.isConnected)"), 'Bug #3: tasteAiBtn must route through localExplain() queue')
assert(!tasteClick.includes("json('/ai/explain"), 'Bug #3: tasteAiBtn must not bypass localExplain() with direct json(/ai/explain)')
assert(tasteClick.includes('生成失败，请稍后重试或检查可用内存'), 'Bug #3: tasteAiBtn must display failure feedback in #tasteAiNote')
assert(tasteClick.includes("const isZh=target==='zh-CN'") && tasteClick.includes('open-source taste'), 'Bug #3: tasteAiBtn must adapt prompt language when target !== zh-CN')
console.log('PASS 0.67 Bug #3: tasteAiBtn routed via localExplain queue with error feedback & multilingual ask')

// 4. Bug #4 (Medium): landscape 792x360 #legalGate .legalBody min-height:0
assert(
  h.includes('@media(max-height:440px){#legalGate .legalHead,#legalGate .legalFoot{padding:8px 14px}#legalGate .legalFoot{gap:5px}#legalGate .legalBody{min-height:0;max-height:none;padding:10px 14px}}'),
  'Bug #4: @media(max-height:440px) must set #legalGate .legalBody min-height:0'
)
console.log('PASS 0.67 Bug #4: #legalGate .legalBody shrinks cleanly in 792x360 landscape')

// 5. Bug #5 (Medium): Taste profile column width, tampermonkey/alerts Chinese mapping, Top-2 archetype, no orphan footer wrap
assert(h.includes('grid-template-columns:minmax(72px,92px) minmax(0,1fr) 34px'), 'Bug #5: .tasteBarRow first column must widen to minmax(72px,92px)')
assert(h.includes('.tasteFoot{display:flex;flex-wrap:wrap;'), 'Bug #5: .tasteFoot must allow flex-wrap')
assert(h.includes('white-space:nowrap">仅本机计算</span>'), 'Bug #5: 仅本机计算 must not break into orphan char')

const tasteRunner = new Function('assert', `
  const channels = {AI:'ai', 安卓:'android-app', 效率:'productivity', 开发:'devtools', 脚本:'script'}
  const manualInfo = {}
  const signalRules = [['android-app', /\\bandroid\\b/i], ['devtools', /\\bdevtool/i]]
  const keyOf = r => (r.n||'').toLowerCase()
  const votes = [], pickedTopics = [], stars = []
  const readInterest = () => []
` + slice('function signals(', 'function weights(')
  + slice('const tasteTagLabels=', 'let tasteAiCache=') + `
  assert.equal(tasteLabel('tampermonkey'), '油猴脚本')
  assert.equal(tasteLabel('alerts'), '告警监控')
  const realDeviceVotes = [
    {n:'a/s1', c:'脚本', l:'JavaScript', d:'userscript', t:['script','tampermonkey','devtools'], vote:1},
    {n:'a/s2', c:'脚本', l:'JavaScript', d:'userscript', t:['script','tampermonkey','devtools'], vote:1},
    {n:'a/s3', c:'脚本', l:'JavaScript', d:'userscript', t:['script','devtools'], vote:1},
    {n:'a/a1', c:'安卓', l:'Kotlin', d:'android app', t:['android-app'], vote:1},
    {n:'a/bad', c:'开发', l:'Go', d:'alert tool', t:['alerts'], vote:-1}
  ]
  const p = buildTasteProfile(realDeviceVotes, [], [], [])
  assert.equal(p.archetype, '极客工作流打磨者', 'Top 2 script/tampermonkey must NOT be hijacked by rank #4 android-app, got: ' + p.archetype)
  assert(!p.summary.includes('tampermonkey') && !p.summary.includes('alerts'), 'summary must not leak raw English topic: ' + p.summary)
  assert(p.avoided.includes('告警监控'), 'alerts must map to 告警监控 in avoided: ' + p.avoided)
`)
tasteRunner(assert)
console.log('PASS 0.67 Bug #5: Taste profile width, Chinese topic mapping, Top-2 archetype & footer nowrap')

// 6. Bug #6 (Low): No-image summary natural height + shorter heroSub
assert(h.includes('.stage:not(:has(img)) .summary{flex:0 1 auto;max-height:100%;min-height:0;'), 'Bug #6: no-image .summary must use natural height flex:0 1 auto')
const labelsFor=new Function(h.slice(h.indexOf('function projectText('),h.indexOf('function measureExcerpt('))+';return projectText')()
assert.equal(labelsFor('zh-CN').docs,'点开查看文档')
assert.equal(labelsFor('fr').docs,'Lire la doc')
assert.equal(labelsFor('ja').docs,'資料を読む')
assert(h.includes("<div class=heroSub>@'+esc(owner)+' · '+ui.docs+'</div>"), 'Bug #6: .heroSub copy must be shortened to avoid truncation')
console.log('PASS 0.67 Bug #6: No-image .summary natural height & concise .heroSub')

// 7. Bug #7 (Low): Settings offline badge copy synced to 「可离线」 and stale ↓ removed from hidden select
assert(h.includes('选择带「可离线」标记的语言'), 'Bug #7: #packNote must reference 「可离线」 badge')
assert(!h.includes('带下载标记的语言'), 'Bug #7: old 带下载标记的语言 copy must be removed')
assert(!h.includes('<option value="zh-CN">简体中文 ↓</option>'), 'Bug #7: stale ↓ suffix must be removed from hidden #languagePick')
console.log('PASS 0.67 Bug #7: Settings copy synced to 「可离线」 & hidden <select> cleaned')

// 8. Background-resume no longer jumps deck.scrollTop to next card
assert(!h.includes('deck.scrollTop=resumeIndex*deck.clientHeight'), 'Background resume must NOT jump to next card')
console.log('PASS 0.67 Background resume stays on current card (no auto-skip)')

// 9. Redesigned translation modes: Google Online / Offline + optional AI Refine vs Pure Local AI (zero jump)
assert(h.includes('<button id=aiMode>仅本机 AI</button>'), 'aiMode label must be 仅本机 AI')
assert(h.includes('译后 AI 精翻（先初译再润色）'), 'aiDraft switch must be labeled 译后 AI 精翻（先初译再润色）')
const refineTest = new Function('assert', `
  let aiReady = true, mtChoice = 'online'
  const aiLangOk = () => true
  const useAI = () => mtChoice === 'ai'
  const ls = {}
  ${slice('function aiDraftMode()', 'async function aiState(')}
  assert.equal(aiRefineMode(), false, 'refine OFF by default')
  ls.aiDraft = '1'
  assert.equal(aiRefineMode(), true, 'refine ON for Google Online')
  mtChoice = 'offline'
  assert.equal(aiRefineMode(), true, 'refine ON for Offline Pack')
  mtChoice = 'ai'
  assert.equal(aiRefineMode(), false, 'refine OFF in Pure Local AI mode (direct zero-jump)')
`)
refineTest(assert)
console.log('PASS 0.67 Translation modes: Google/Offline + optional AI Refine vs Pure Local AI zero-jump')

// 10. Startup network probe & #netBar
assert(h.includes('id=netBar') && h.includes('async function probeNetworkEnv(') && h.includes('setTimeout(probeNetworkEnv,350)'), 'Startup network probe & #netBar missing')
console.log('PASS 0.67 Startup network environment probe & #netBar status')

// 11. Local AI Natural-Language Search ("AI 理解需求搜")
assert(h.includes('id=aiSearchToggle') && h.includes('async function aiUnderstandAndSearch('), 'AI natural-language search UI/logic missing')
const aiSearchTest = new Function('assert', `
  ${slice('const newUiI18n={', 'let netEnv=')}
  ${slice('function cleanAiSearchQuery(', 'async function aiUnderstandAndSearch(')}
  assert.equal(cleanAiSearchQuery('Keywords: "android manga reader offline"'), 'android manga reader offline')

  const locales = ['zh-CN','zh-TW','en','ja','ko','fr','de','es','ru','pt','it']
  const reqKeys = ['modeOnline','modeOffline','modeAi','refineLabel','netChecking','netOffline','netOk','netWarn','netBtn','aiSearchBtn','aiSearchPh','aiSearchHintOff','aiSearchHintReady','aiSearchHintFb','aiSearchWaitAi','aiSearchWaitFb','aiSearchPrefixAi','aiSearchPrefixFb','aiSearchTipFb','aiSearchEdit','aiSearchTitle']
  for (const loc of locales) {
    const u = uiT(loc)
    for (const k of reqKeys) assert(typeof u[k] === 'string' && u[k].trim().length > 0, '[' + loc + '] missing ' + k)
    assert(Array.isArray(u.demos) && u.demos.length === 3, '[' + loc + '] demos must have 3 items')
    assert(u.modeOnline.length <= 16 && u.modeOffline.length <= 16 && u.modeAi.length <= 18, '[' + loc + '] mode tab label too long')
    assert(u.netBtn.length <= 12 && u.aiSearchBtn.length <= 20 && u.aiSearchEdit.length <= 14, '[' + loc + '] action button label too long')
    if (!['zh-CN','zh-TW','ja'].includes(loc)) {
      for (const k of reqKeys) assert(!/[\\u4e00-\\u9fff]/.test(u[k]), '[' + loc + '] leaked Chinese in ' + k + ': ' + u[k])
    }
  }
  const tw = uiT('zh-TW')
  assert(!tw.netChecking.includes('网络') && !tw.modeOnline.includes('在线') && !tw.aiSearchHintOff.includes('精准'), 'zh-TW leaked Simplified Chinese')

  const intentCases = [
    ['zh-CN', '能离线看漫画的安卓开源软件', ['manga','android','offline']],
    ['zh-TW', '能離線看漫畫的安卓開源軟體', ['manga','android','offline']],
    ['en', 'offline manga reader for android', ['manga','android','offline']],
    ['ja', 'オフラインで漫画が読めるAndroidアプリ', ['manga','android','offline']],
    ['ko', '오프라인으로 만화를 볼 수 있는 안드로이드 앱', ['manga','android','offline']],
    ['fr', 'lecteur de manga hors ligne pour android', ['manga','android','offline']],
    ['de', 'Offline Manga Reader für Android', ['manga','android','offline']],
    ['es', 'lector de manga sin conexión para android', ['manga','android','offline']],
    ['ru', 'офлайн читалка манги для андроида', ['manga','android','offline']],
    ['pt', 'leitor de mangá offline para android', ['manga','android','offline']],
    ['it', 'lettore manga offline per android', ['manga','android','offline']]
  ]
  for (const [loc, q, must] of intentCases) {
    const out = expandIntentFallback(q)
    for (const tok of must) assert(out.includes(tok), '[' + loc + '] intent fallback "' + q + '" missing "' + tok + '" -> got "' + out + '"')
  }
`)
aiSearchTest(assert)

// 12. Self-audit bug fixes: probeNetworkEnv only reports status, aiState calls syncAiSearchUI, #aiDraft disabled in useAI(), #aiSearchRow wraps, refine len <= 760
assert.doesNotMatch(slice('async function probeNetworkEnv(', 'async function googleText('),/switchMode\(|ls\.mtMode|mtChoice\s*=/,'A network probe must not change translation mode')
assert(h.includes("if(typeof syncAiSearchUI==='function')syncAiSearchUI()"), 'aiState must refresh syncAiSearchUI when aiReady updates')
assert(h.includes("$('aiDraft').disabled=!aiReady||!aiLangOk()||useAI()"), '#aiDraft must be disabled in Pure Local AI mode')
assert(h.includes('#aiSearchRow{display:flex;flex-wrap:wrap;'), '#aiSearchRow must wrap cleanly on narrow screens / long languages')
assert(h.includes('src.length<=760') && h.includes('trim.length<=760'), 'background AI refine must cap length at <= 760')
console.log('PASS 0.67 11-language UI & intent search verification + all 8 self-audit bug fixes')
