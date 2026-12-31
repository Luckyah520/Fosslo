const fs = require('node:fs'), assert = require('node:assert/strict')
const h = fs.readFileSync('assets/index.html', 'utf8')
const j = fs.readFileSync('Main.java', 'utf8')
const m = fs.readFileSync('AndroidManifest.xml', 'utf8')
const b = fs.readFileSync('build.ps1', 'utf8')

// 1. Version sync 0.62 + preserve Codex 0.61 fixes
assert(h.includes('Fosslo · 0.70.1'), 'index.html missing Fosslo · 0.70.1')
assert(j.includes('FossloAndroid/0.70.1'), 'Main.java UA missing 0.69')
assert(m.includes('versionCode="71"') && m.includes('versionName="0.70.1"'), 'AndroidManifest missing 0.69')
assert(['orientation','screenSize','screenLayout','smallestScreenSize','density','fontScale'].every(flag=>m.match(/android:configChanges="([^"]+)"/)[1].split('|').includes(flag)), 'AndroidManifest must preserve configChanges')
assert(b.includes('Fosslo-0.70.1.apk'), 'build.ps1 missing 0.69')
// Ensure static isAllowedProjectImage stays at Main class level (not inside anonymous WebViewClient)
assert(j.includes('static boolean isAllowedProjectImage(Uri u)'), 'Main.java missing isAllowedProjectImage')
assert(j.indexOf('static boolean isAllowedProjectImage(Uri u)') < j.indexOf('w.setWebViewClient(new WebViewClient()'), 'isAllowedProjectImage must stay outside anonymous WebViewClient')

// 2. Main.java 0.62 batch throughput, tolerant parseBatch & anti-calque prompts
assert(j.includes('int count=Math.min(8,rawItems.length);'), 'Main.java translateBatch must support up to 8 items')
assert(j.includes('s.length()>360') && j.includes('runChars+s.length()>1050'), 'Main.java translateBatch char limits must be raised to 360/1050')
assert(j.includes('<<\\\\s*(\\\\d+)\\\\s*>>'), 'Main.java parseBatch must tolerate <<n>> fallback markers')
assert(j.includes('拒绝直译机翻腔') && j.includes('repository译仓库'), 'Main.java prompt must include anti-calque terminology guidance')

// 3. index.html polishChinese: anti-calque, bracket recovery, smart numerals & negation
const slice = (a, b) => h.slice(h.indexOf(a), h.indexOf(b, h.indexOf(a)))
const polishChinese = new Function(slice('function polishChinese(', 'function markdown(') + ';return polishChinese')()

// 3a. Context-gated anti-calque fixes
assert.equal(
  polishChinese('How this open-source repository works under the hood.', '这个开放源码存储库在引擎盖下如何工作。'),
  '这个开源仓库在底层如何工作。'
)
assert.equal(
  polishChinese('A self-hosted daemon with batteries-included setup out of the box.', '一个自我托管恶魔，包含电池设置，在盒子外面即可使用。'),
  '一个自托管守护进程，开箱即用设置，开箱即用即可使用。'
)
assert.equal(
  polishChinese('Drop-in replacement for boilerplate wrapper in this library.', '这个图书馆中锅炉板包装纸的顺便拜访替换。'),
  '这个库中样板代码封装的无缝替代。'
)
assert.equal(
  polishChinese('AI agent prompt and token pipeline.', 'AI 特工迅速的与代币管道线。'),
  'AI 智能体提示词与 Token 流水线。'
)
// 3b. Natural phrasing cleanup
assert.equal(
  polishChinese('This tool allows you to easily sync files without setup.', '该工具使您能够轻松同步文件，而不需要配置。'),
  '该工具让你能轻松同步文件，无需配置。'
)
// 3c. False-rejection recovery: [1] bracket drift, Chinese numerals, i18n, natural negation
assert.equal(
  polishChinese('Read the 【1】 guide for details.', '详情请阅读 [1] 指南。'),
  '详情请阅读 【1】 指南。'
)
assert.equal(
  polishChinese('1-click deploy for 3rd-party i18n plugins without config.', '零配置一键部署第三方国际化插件。'),
  '零配置一键部署第三方国际化插件。'
)
// 3d. Real accuracy guards must still reject bad output
assert.equal(polishChinese('Install version 42 now.', '安装版本。'), '')
assert.equal(polishChinese('Do not remove the file.', '移除文件。'), '')
console.log('PASS 0.62 polishChinese anti-calque, recovery & accuracy guards')

// 4. Behavioral simulation: 8-item batching, non-blocking statusTr, scroll-safe keepBatch, auto-retry once
const sim = new Function('assert', 'return (async()=>{' +
  slice('function polishChinese(', 'function markdown(') +
  slice(' function translateVisible(', '  watcher=new IntersectionObserver(entries=>').replace('function translateVisible', 'async function translateVisible') + `
  for (const el of nodes) queue.add(el)
  await run()
 }
 let rev=0,trAttempts=0,retryTimer,watcher={observe(){},unobserve(){},disconnect(){}},reading=true,epoch=1
 const updateSummary=()=>{}
 const state={hidden:true,textContent:''}, toggle={textContent:'',dataset:{}}
 const $=id=>id==='statusTr'?state:id==='zh'?toggle:state
 const d={open:true},area={isConnected:true},useAI=()=>true,aiReady=true,target='zh-CN',languageName='中文',common={},linkLabels=new Map()
 const readerLabel=()=>undefined
 const packInstalled=false,usePack=()=>false,revealed=()=>true,needs=()=>true,keepLiteral=()=>false,skipEnglishModel=()=>false
 const innerHeight=900,document={hidden:false},r={n:'example/repo'},aiFastMode=()=>true,modeEpoch=1
 const skippedAI=new WeakSet(),aiSkippedNodes=new Set(),drafts=new WeakSet(),original=new Map(),inlinePlans=new Map(),fastCache=new Map()

 // 4a. 8 paragraphs (including short 10-char item) batch into 1 call, and statusTr stays hidden (non-blocking)
 let scrolledAway = false
 const texts = [
   'Quick run.',
   'Open-source server monitor.',
   'Works out of the box on Linux.',
   'Self-hosted daemon with low CPU.',
   'Zero boilerplate setup guide.',
   'Built for fast terminal access.',
   'Check status across 3 nodes.',
   'Supports custom pipeline hooks.'
 ]
 const nodes = texts.map((src, idx) => ({
   src,
   firstChild: { nodeType: 3, data: src, isConnected: true },
   dataset: {},
   isConnected: true,
   getBoundingClientRect: () => scrolledAway ? { top: -800, bottom: -750 } : { top: 100 + idx * 40, bottom: 130 + idx * 40 }
 }))
 let batches = 0, singles = 0, cache = new Map(), sawVisibleStatus = false
 const rawMap = new Map([
   ['Quick run.', '快速运行。'],
   ['Open-source server monitor.', '开放源码服务员监控。'],
   ['Works out of the box on Linux.', '在 Linux 上在盒子外面即可使用。'],
   ['Self-hosted daemon with low CPU.', '低 CPU 占用的自我托管恶魔。'],
   ['Zero boilerplate setup guide.', '零锅炉板安装指南。'],
   ['Built for fast terminal access.', '专为快速终点站访问打造。'],
   ['Check status across 3 nodes.', '检查三个节点的状态。'],
   ['Supports custom pipeline hooks.', '支持自定义管道线钩子。']
 ])
 async function localBatchTr(list, valid, keep) {
   batches++
   assert.equal(list.length, 8, '8 eligible items should batch into a single call')
   assert.equal(state.hidden, true, 'statusTr must stay hidden during batch')
   assert.equal(toggle.dataset.busy, '1', '#zh must indicate busy state during batch')
   assert.equal(valid(), true)
   // Simulate user scrolling far away mid-flight
   scrolledAway = true
   assert.equal(valid(), false, 'validBatch should be false after scrolling away')
   assert.equal(keep(), true, 'keepBatch must remain true while sheet is open')
   return list.map(s => rawMap.get(s) || '')
 }
 async function tr(s) { singles++; return '单段：' + s }
 await translateVisible()
 assert.equal(batches, 1, 'all 8 items must finish in 1 batch')
 assert.equal(singles, 0, 'no single fallback needed when batch succeeds')
 assert.equal(nodes[1].firstChild.data, '开源服务器监控。')
 assert.equal(nodes[2].firstChild.data, '在 Linux 上开箱即用即可使用。')
 assert.equal(nodes[3].firstChild.data, '低 CPU 占用的自托管守护进程。')
 assert.equal(nodes[4].firstChild.data, '零样板代码安装指南。')
 assert.equal(nodes[5].firstChild.data, '专为快速终端访问打造。')
 assert.equal(nodes[6].firstChild.data, '检查三个节点的状态。')
 assert.equal(nodes[7].firstChild.data, '支持自定义流水线钩子。')
 assert.equal(toggle.dataset.busy, undefined, '#zh busy state must clear when queue completes cleanly')
 console.log('PASS 0.62 8-item batching, scroll-safe apply & non-blocking statusTr')

 // 4b. Single-item transient failure auto-retries once before skipping
 scrolledAway = false; cache = new Map(); original.clear(); batches = singles = 0
 const retryNode = {
   src: 'Transient single paragraph failure test.',
   firstChild: { nodeType: 3, data: 'Transient single paragraph failure test.', isConnected: true },
   dataset: {},
   isConnected: true,
   getBoundingClientRect: () => ({ top: 150, bottom: 180 })
 }
 nodes.length = 0; nodes.push(retryNode)
 tr = async () => {
   singles++
   if (singles === 1) throw Error('no local translation')
   return '单段瞬时失败自动重试成功。'
 }
 await translateVisible()
 assert.equal(singles, 2, 'transient single failure must auto-retry once')
 assert.equal(retryNode.firstChild.data, '单段瞬时失败自动重试成功。')
 assert.equal(aiSkippedNodes.size, 0, 'recovered paragraph must not be marked skipped')
 console.log('PASS 0.62 transient AI failure auto-retry')
})()`)

// 5. Context switch & click-to-retry wiring checks
assert(h.includes("for(const n of aiSkippedNodes)skippedAI.delete(n);aiSkippedNodes.clear();if(useAI()){translateVisible(true);return}"), 'statusTr click must retry skipped AI paragraphs')
assert((h.match(/stopReaderWork\(\)/g) || []).length >= 3, 'stopReaderWork() must fire on close, section switch, and toggle-off')

// 6. Multilingual (zh-TW, ja, ko, fr, de, es, ru, pt, it) prompt, 0ms commonLabel, and polishMultilingual checks
assert(j.includes('static String langGuide(String lang)'), 'Main.java missing per-language langGuide')
for (const code of ['zh-TW', 'ja', 'ko', 'fr', 'de', 'es', 'ru', 'pt', 'it']) {
  assert(j.includes('case "' + code + '":'), 'Main.java langGuide missing ' + code)
}
const mlApi = new Function(
  slice('const common=', 'function languageTarget(') + '\n' +
  slice('function polishChinese(', 'function markdown(') + '\n' +
  slice('function polishMultilingual(', 'function aiMode(') +
  '\nreturn { commonLabel, polishMultilingual, polishOutput }'
)()
// 6a. 0ms deterministic README headings across all 10 languages
assert.equal(mlApi.commonLabel('installation', 'zh-CN'), '安装')
assert.equal(mlApi.commonLabel('installation', 'zh-TW'), '安裝')
assert.equal(mlApi.commonLabel('installation', 'ja'), 'インストール')
assert.equal(mlApi.commonLabel('installation', 'ko'), '설치')
assert.equal(mlApi.commonLabel('features', 'fr'), 'Fonctionnalités')
assert.equal(mlApi.commonLabel('features', 'de'), 'Funktionen')
assert.equal(mlApi.commonLabel('features', 'es'), 'Características')
assert.equal(mlApi.commonLabel('features', 'ru'), 'Возможности')
assert.equal(mlApi.commonLabel('features', 'pt'), 'Recursos')
assert.equal(mlApi.commonLabel('features', 'it'), 'Funzionalità')
// 6b. Anti-calque & natural phrasing across non-zh-CN languages
assert.equal(
  mlApi.polishOutput('This library works under the hood as a daemon.', '這個圖書館在引擎蓋下作為惡魔運行。', 'zh-TW'),
  '這個程式庫在底層作為常駐程式運行。'
)
assert.equal(
  mlApi.polishOutput('This library works out of the box and allows you to run under the hood.', '翻訳：この図書館は箱から出してすぐ動作し、ボンネットの下で実行することを可能にします。', 'ja'),
  'このライブラリはそのまま動作し、内部では実行できます。'
)
assert.equal(
  mlApi.polishOutput('This library works out of the box.', '번역: 이 도서관은 상자 밖에서 실행할 수 있게 해줍니다.', 'ko'),
  '이 라이브러리는 별도 설정 없이 바로 실행할 수 있습니다.'
)
assert.equal(
  mlApi.polishOutput('This library works out of the box.', 'Traduction: Cette librairie fonctionne hors de la boîte.', 'fr'),
  "Cette bibliothèque fonctionne prêt à l'emploi."
)
assert.equal(
  mlApi.polishOutput('This library works out of the box without bug.', 'Übersetzung: Diese Bücherei funktioniert aus der Schachtel ohne Käfer.', 'de'),
  'Diese Bibliothek funktioniert sofort einsatzbereit ohne Bug.'
)
assert.equal(
  mlApi.polishOutput('This library works out of the box.', 'Traducción: Esta librería funciona fuera de la caja.', 'es'),
  'Esta biblioteca funciona listo para usar.'
)
assert.equal(
  mlApi.polishOutput('Works out of the box without any bug.', 'Перевод: Работает вне коробки без жук.', 'ru'),
  'Работает из коробки без баг.'
)
assert.equal(
  mlApi.polishOutput('This library works out of the box.', 'Tradução: Esta livraria funciona fora da caixa.', 'pt'),
  'Esta biblioteca funciona pronto para uso.'
)
assert.equal(
  mlApi.polishOutput('This library works out of the box.', 'Traduzione: Questa biblioteca funziona fuori dalla scatola.', 'it'),
  "Questa libreria funziona pronto all'uso."
)
// 6c. Multilingual placeholder bracket recovery, number guard & negation guard
assert.equal(
  mlApi.polishOutput('See 【1】 for version 42.', 'バージョン 42 については [1] を参照してください。', 'ja'),
  'バージョン 42 については 【1】 を参照してください。'
)
assert.equal(mlApi.polishOutput('Install version 42 now.', '今すぐインストールしてください。', 'ja'), '')
assert.equal(mlApi.polishOutput('Do not remove the file.', 'ファイルを削除してください。', 'ja'), '')
assert.equal(mlApi.polishOutput('Do not remove the file.', 'Supprimez le fichier.', 'fr'), '')
// 6d. Deep performance optimizations: 512 Java LRU, dynamic tokenRatio, in-batch dedup, [n] fallback, 520 persistent cache, 45ms coalescing
assert(j.includes('return size()>512;'), 'Main.java LocalAI.CACHE must be raised to 512')
assert(j.includes('static double tokenRatio(String lang)'), 'Main.java missing per-language tokenRatio')
assert(j.includes('java.util.Map<String,Integer> dedup=new java.util.HashMap<>()'), 'Main.java translateBatch must deduplicate identical items in-batch')
assert(j.includes('java.util.regex.Matcher lb=') && j.includes('(?m)^\\\\['), 'Main.java parseBatch must include [n] line-start fallback')
assert(h.includes('while(aiPersist.size>520)') && h.includes('row[0].length>900'), 'index.html aiPersist must be raised to 520 entries / 900 chars')
assert(h.includes('coalesceTimer=setTimeout(()=>{if(alive())run()},45)'), 'index.html watcher must coalesce initial 1-item burst for 45ms')
console.log('PASS 0.62 multilingual 10-language prompts, 0ms headings, anti-calque & deep perf guards')

sim(assert).catch(e => { console.error(e); process.exitCode = 1 })
