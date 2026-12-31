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

// 2. README screenshot grid & table alignment + translation protection
assert(h.includes(".md table:has(img){display:table;table-layout:fixed;width:100%}"), 'image table fixed grid CSS missing')
assert(h.includes("'colspan','rowspan','align'"), 'DOMPurify must preserve colspan/rowspan/align for screenshot grids')
assert(h.includes("(el.tagName==='TD'||el.tagName==='TH')&&el.querySelector('img,picture')&&el.textContent.trim().length<12"), 'prepareInline must skip image-grid cells')
assert(j.includes('if(rawItems.length>8){') && j.includes('Arrays.copyOfRange(rawItems,from,to)'), 'translateBatch must preserve later items by chunking oversized requests')
// 3. Expanded anti-calque & natural Chinese translation polish
const slice = (a, b) => {
  const s = h.indexOf(a)
  assert(s >= 0, 'missing anchor: ' + a)
  const e = h.indexOf(b, s)
  assert(e > s, 'missing end anchor: ' + b)
  return h.slice(s, e)
}
const polishChinese = new Function(slice('function polishChinese(', 'function markdown(') + ';return polishChinese')()
assert.equal(polishChinese('A blazingly fast vanilla Markdown editor with low latency and zero overhead.', '一个炽热地快、香草减价编辑器，潜伏期低且零头顶开销。'), '一个极快、原生 Markdown 编辑器，延迟低且零开销。')
assert.equal(polishChinese('State-of-the-art plug-and-play sandbox with one-click setup.', '艺术状态、插入并播放沙箱子，支持一次点击安装。'), '业界领先、即插即用沙盒，支持一键安装。')
assert.equal(polishChinese('First-class drag-and-drop workflow.', '头等舱拖动并放下工作流。'), '一流拖拽工作流。')
console.log('PASS 0.66 README image-grid alignment & stronger anti-calque polish')

// 4. Rank page: Gold/Silver/Bronze distinct from borderless #4+, tactile pill switcher + swipe, Short Card .rankDescBox, HTML README extraction & inferred tags
assert(h.includes('.place{width:30px;height:30px;border-radius:10px;background:transparent;border:0;'), '#4+ rank numerals must be borderless so Silver #2 stands out')
assert(h.includes('#rankList .result:nth-child(2) .place{background:linear-gradient(135deg,#f8fafc 0%,#cbd5e1 100%)'), '#2 Silver medal gradient missing')
assert(!h.includes('#rankTabs:before'), 'flat white segmented slider bar must be replaced by tactile pills')
assert(h.includes('class=rankSubBar') && h.includes('左右滑切榜'), 'rankSubBar & swipe hint missing')
assert(h.includes('class=rankDescBox'), 'Rank short card description box missing')

const rankTest = new Function('assert',
  slice('function brief(', 'function rankBase(') + `
  const htmlReadme = '<div align="center"><h1>SuperTool</h1><p>A fast local-first desktop app for organizing videos and notes.</p></div>'
  assert.equal(introFromReadme(htmlReadme), 'A fast local-first desktop app for organizing videos and notes.', 'introFromReadme must split HTML block tags cleanly')
  const nav='中文 · 日本語 · 한국어 · Español · Français · Português · Türkçe · Русский · Українська'
  assert.equal(introFromReadme(nav+'\\n\\nManage your projects and track changes.'),'Manage your projects and track changes.')
  assert.equal(brief(nav),'','ignore language selectors already stored as descriptions')

  const meta = inferMetaFromReadme('Install with cargo install supertool. Built for terminal and docker self-hosted AI agent workflows.', {n:'org/supertool', d:'', t:[], l:''})
  assert.equal(meta.l, 'Rust', 'should infer Rust from cargo install')
  for(const hint of ['Supports macOS, Windows and Linux', 'Open in Xcode', 'Run npm install', 'Gradle build', 'Android Studio']){
   assert.equal(inferMetaFromReadme(hint,{n:'org/demo'}).l,'',hint+' is not a language claim')
  }
  assert.equal(inferMetaFromReadme('Written in Go. Supports macOS.',{n:'org/demo'}).l,'Go')
  assert.equal(inferMetaFromReadme('Built with SwiftUI',{n:'org/demo'}).l,'Swift')
  assert.equal(inferMetaFromReadme('Written in Swift',{n:'org/demo',l:'Rust'}).l,'Rust')
  assert.deepEqual(inferMetaFromReadme('[![badge](https://test/agent/android)](https://docker.example.org) A small tool.',{n:'org/demo'}).t,[])

  assert(meta.t.includes('cli') && meta.t.includes('docker'), 'should infer cli and docker topics from README')
`)
rankTest(assert)
console.log('PASS 0.66 Rank short cards, distinct Gold/Silver/Bronze medals, pill+swipe switcher & README tag/intro extraction')
