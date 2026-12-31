const fs = require('node:fs'), assert = require('node:assert/strict')
const h = fs.readFileSync('assets/index.html', 'utf8')
const j = fs.readFileSync('Main.java', 'utf8')
const m = fs.readFileSync('AndroidManifest.xml', 'utf8')
const b = fs.readFileSync('build.ps1', 'utf8')

// 1. Version sync 0.66
assert(h.includes('Fosslo · 0.70.1'), 'index.html missing Fosslo · 0.70.1')
assert(j.includes('FossloAndroid/0.70.1'), 'Main.java UA missing 0.69')
assert(m.includes('versionCode="71"') && m.includes('versionName="0.70.1"'), 'AndroidManifest missing 0.69')
assert(b.includes('Fosslo-0.70.1.apk'), 'build.ps1 missing 0.69')

// 2. Pure Cool Silver & Jet Ink Monochrome (zero AI-slop rainbow stripes, warm beige, or cheap blue)
assert(h.includes('--bg-canvas:#e9edf2') && h.includes('--bg-surface:#ffffff') && h.includes('--accent:#1c222b'), 'pure monochrome tokens missing')
assert(h.includes('.paper::before{display:none}') && h.includes('#rankList .result::before{display:none}') && h.includes('.likeTile::before{display:none}'), 'rainbow top bars must be removed')
assert(!h.includes('#2563eb') && !h.includes('#f3f1ec') && !h.includes('#c84b31'), 'cheap blue and warm-beige/brick AI-slop tints must be removed')

const slice = (a, b) => {
  const s = h.indexOf(a)
  assert(s >= 0, 'missing anchor: ' + a)
  const e = h.indexOf(b, s)
  assert(e > s, 'missing end anchor: ' + b)
  return h.slice(s, e)
}

// 3. First-launch Usage Notice & Copyright Disclaimer: scroll to bottom + >= 5s wait
const legalGateState = new Function(slice('function legalGateState(', 'function syncLegalGate(') + ';return legalGateState')()
const s0 = legalGateState(false, 5, false)
assert.equal(s0.unlocked, false, 'must lock initially')
assert.equal(s0.btn, '我已了解 (5s)')
const sScrollOnly = legalGateState(true, 3, false)
assert.equal(sScrollOnly.unlocked, false, 'scrolling alone before 5s must NOT unlock')
assert(sScrollOnly.hint.includes('3 秒'))
const sTimeOnly = legalGateState(false, 0, false)
assert.equal(sTimeOnly.unlocked, false, 'waiting 5s without scrolling to bottom must NOT unlock')
assert(sTimeOnly.hint.includes('最底部'))
const sReady = legalGateState(true, 0, false)
assert.equal(sReady.unlocked, true, 'both scrolled and >= 5s must unlock')
assert.equal(sReady.btn, '我已了解')
const sReview = legalGateState(false, 5, true)
assert.equal(sReview.unlocked, true, 'review mode from Settings must unlock immediately')
console.log('PASS 0.66 first-launch legal gate (scroll-to-bottom + 5s countdown + review mode)')

// 4. All 10 supported languages: prompt coverage in Main.java + end-to-end polishChinese / polishMultilingual tests
const polishChinese = new Function(slice('function polishChinese(', 'function markdown(') + ';return polishChinese')()
const polishMultilingual = new Function(slice('function polishMultilingual(', 'function polishOutput(') + ';return polishMultilingual')()

// 4a. zh-CN
assert.equal(
  polishChinese('Ship native with zero-dependency Markdown and rock-solid performance.', '原产船舶，零依赖性减价，岩石般坚固性能。'),
  '原生运行，零依赖 Markdown，稳定可靠性能。'
)
// 4b. All 9 non-zh-CN languages tested thoroughly
const cases = [
  ['zh-TW', 'A blazingly fast Markdown library with low latency, sandbox, and ship native support.', '一個熾熱地快減價圖書館，潛伏期低、沙坑且原產船舶支援。', ['極快', 'Markdown', '程式庫', '延遲', '沙盒', '原生執行']],
  ['ja', 'A Markdown library in a sandbox with low latency and ship native binaries.', '砂場内の値下げ図書館で、潜伏期間が短くネイティブ船を配布します。', ['サンドボックス', 'Markdown', 'ライブラリ', 'レイテンシ', 'ネイティブ形式で配布']],
  ['ko', 'A Markdown library in a sandbox with low latency and ship native output.', '모래상자의 가격 인하 도서관이며 잠복기가 짧고 네이티브 선박을 지원합니다.', ['샌드박스', 'Markdown', '라이브러리', '지연 시간', '네이티브로 배포']],
  ['fr', 'A plug-and-play Markdown library in a sandbox with ship native builds.', 'Une librairie réduction de prix brancher et jouer dans une caisse à sable avec navire natif.', ['bibliothèque', 'Markdown', 'prêt à brancher', 'bac à sable', 'compiler en natif']],
  ['de', 'A plug-and-play Markdown library in a sandbox that can ship native.', 'Eine einstecken und abspielen Preisnachlass Bücherei im Sandkasten mit einheimisches Schiff.', ['Plug-and-Play', 'Markdown', 'Bibliothek', 'Sandbox', 'nativ ausliefern']],
  ['es', 'A plug-and-play Markdown library in a sandbox to ship native apps.', 'Una librería rebaja de precio enchufar y jugar en una caja de arena para barco nativo.', ['biblioteca', 'Markdown', 'conectar y usar', 'entorno aislado', 'compilar de forma nativa']],
  ['ru', 'A plug-and-play Markdown tool that fixes a bug and can ship native.', 'Инструмент подключи и играй для уценка исправляет жук и родной корабль.', ['готов к работе сразу', 'Markdown', 'баг', 'собирать в нативный код']],
  ['pt', 'A plug-and-play Markdown library in a sandbox to ship native apps.', 'Uma livraria remarcação de preço conectar e jogar na caixa de areia para navio nativo.', ['biblioteca', 'Markdown', 'pronto para usar', 'sandbox', 'compilar nativamente']],
  ['it', 'A plug-and-play Markdown library in a sandbox to ship native apps.', 'Una biblioteca ribasso di prezzo collega e gioca nella sabbiera per nave nativa.', ['libreria', 'Markdown', "pronto all'uso", 'sandbox', 'compilare in nativo']]
]
for (const [lang, src, bad, expectedTokens] of cases) {
  assert(j.includes('case "' + lang + '":'), 'Main.java langGuide missing language: ' + lang)
  const fixed = polishMultilingual(src, bad, lang)
  for (const tok of expectedTokens) {
    assert(fixed.includes(tok), `[${lang}] expected "${tok}" in "${fixed}"`)
  }
  // Bracket recovery (1) -> 【1】
  const brk = polishMultilingual('Use 【1】 without error.', 'Use (1) ' + (lang==='zh-TW'?'無錯誤':lang==='ja'?'エラーなし':lang==='ko'?'오류 없이':lang==='fr'?'sans erreur':lang==='de'?'ohne Fehler':lang==='es'?'sin error':lang==='ru'?'без ошибок':lang==='pt'?'sem erro':'senza errore'), lang)
  assert(brk.includes('【1】'), `[${lang}] failed to recover (1) -> 【1】`)
}
console.log('PASS 0.66 all 10 languages (zh-CN/zh-TW/ja/ko/fr/de/es/ru/pt/it) anti-calque, bracket recovery & Main.java coverage')

// 5. Taste / Interest Impression Profile (buildTasteProfile)
const tasteRunner = new Function('assert', `
  const channels = {AI:'ai', 安卓:'android-app', 效率:'productivity', 游戏:'game', 开发:'devtools'}
  const manualInfo = {}
  const signalRules = [[ 'ai', /\\b(?:ai|llm|agent)\\b/i ], ['productivity', /\\b(?:note|workflow|productivity)\\b/i], ['game', /\\b(?:game|unity|godot)\\b/i]]
  const keyOf = r => (r.n||'').toLowerCase()
  const votes = [], pickedTopics = [], stars = []
  const readInterest = () => []
` + slice('function signals(', 'function weights(')
  + slice('const tasteTagLabels=', 'let tasteAiCache=') + `
  const emptyP = buildTasteProfile([], [], [], [])
  assert.equal(emptyP.ready, false)
  assert.equal(emptyP.archetype, '等待画像生成')

  const sampleVotes = [
    {n:'org/ai-agent', c:'AI', l:'Python', d:'Local AI agent workflow', t:['ai','agent','productivity'], vote:1},
    {n:'org/fast-llm', c:'AI', l:'Python', d:'Fast LLM runner', t:['ai','llm'], vote:1},
    {n:'org/cli-note', c:'效率', l:'TypeScript', d:'Local note productivity app', t:['productivity','cli'], vote:1},
    {n:'org/rpg-engine', c:'游戏', l:'C#', d:'3D game engine', t:['game'], vote:-1},
    {n:'org/pixel-game', c:'游戏', l:'C#', d:'Retro game kit', t:['game'], vote:-1}
  ]
  const p = buildTasteProfile(sampleVotes, [{n:'org/ai-doc', c:'AI', l:'Python', d:'AI tool', t:['ai'], w:0.6}], ['AI'], [])
  assert.equal(p.ready, true)
  assert.equal(p.archetype, 'AI 与效率工具探索者')
  assert(p.topLangs[0] === 'Python', 'expected Python as top language, got ' + p.topLangs)
  assert(p.avoided.includes('游戏与引擎'), 'expected 游戏与引擎 in avoided, got ' + p.avoided)
  assert(p.summary.includes('AI') && p.summary.includes('游戏与引擎'), 'summary should mention top interests and avoided directions: ' + p.summary)
  assert.equal(p.likedCount, 3)
  assert.equal(p.dislikedCount, 2)
`)
tasteRunner(assert)
console.log('PASS 0.66 Taste / Interest Impression Profile (archetype, summary, dims, topLangs, avoided)')

// 6. User-controlled "Offline Draft -> AI Refine" switch (#aiDraft) + 3-mode clarity + custom monochrome #langSheet
assert(h.includes('id=aiDraft role=switch'), 'missing #aiDraft toggle in HTML')
assert(h.includes("typeof aiDraftMode!=='function'||aiDraftMode()))primeCard(e.target)"), 'draftObserver must gate primeCard with aiDraftMode()')
assert(h.includes("queue.add(el)/*pure-ai-no-jump*/"), 'pure AI mode in reader must not run fastPreview jump')
const draftTest = new Function('assert', `
  let aiReady = true
  const aiLangOk = () => true
  const ls = {}
  ${slice('function aiDraftMode()', 'async function aiState(')}
  assert.equal(aiDraftMode(), false, 'aiDraftMode must default to OFF (direct AI output without jumping text)')
  ls.aiDraft = '1'
  assert.equal(aiDraftMode(), true, 'aiDraftMode must be ON when ls.aiDraft === "1"')
  aiReady = false
  assert.equal(aiDraftMode(), false, 'aiDraftMode must be OFF when local AI is not ready')
`)
draftTest(assert)
assert(h.includes('#modeChoice button[aria-pressed=true]{background:#111318;color:#ffffff'), 'modeChoice active tab must use jet-ink monochrome highlight')
assert(h.includes('<button type=button id=localeRow class=setting>') && h.includes('<select id=languagePick hidden'), 'localeRow must open custom sheet while keeping hidden synced select')
assert(h.includes('<dialog id=langSheet') && h.includes('function openLangSheet()') && h.includes('const langChoices=['), 'custom monochrome language picker #langSheet missing')
console.log('PASS 0.66 #aiDraft toggle (default OFF), 3-mode monochrome switcher, and custom #langSheet picker')
