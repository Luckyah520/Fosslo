const fs = require('node:fs'), assert = require('node:assert/strict')
const h = fs.readFileSync('assets/index.html', 'utf8')
const d = fs.readFileSync('assets/discovery.js', 'utf8')
const j = fs.readFileSync('Main.java', 'utf8')
const m = fs.readFileSync('AndroidManifest.xml', 'utf8')
const b = fs.readFileSync('build.ps1', 'utf8')

// 1. Version sync 0.63
assert(h.includes('Fosslo · 0.70.1'), 'index.html missing Fosslo · 0.70.1')
assert(j.includes('FossloAndroid/0.70.1'), 'Main.java UA missing 0.69')
assert(m.includes('versionCode="71"') && m.includes('versionName="0.70.1"'), 'AndroidManifest missing 0.69')
assert(b.includes('Fosslo-0.70.1.apk'), 'build.ps1 missing 0.69')

// 2. Clean reader toolbar & de-bloated AI Explain panel
assert(!h.includes('id=trStateBtn') && !h.includes('class=zhWrap'), 'cryptic #trStateBtn / .zhWrap must be removed')
assert(!h.includes('explainChips'), 'bloated .explainChips capsule row must be removed')
assert(h.includes('placeholder="\'+esc(readerCopy().ask)+\'"') && h.includes("'zh-CN':'继续追问…|"), '#aiExplainInput must use minimal placeholder')
assert(!h.includes('我 8G 内存能跑吗'), 'wordy placeholder must be removed')

// 3. Pure Cool Silver & Jet Ink Monochrome editorial palette (zero cheap blue, zero AI-slop rainbow/beige)
assert(h.includes('--bg-canvas:#e9edf2') && h.includes('--accent:#1c222b') && !h.includes('#2563eb') && !h.includes('#f3f1ec'), 'pure monochrome editorial palette tokens missing or AI-slop color leaked')
assert(h.includes('.stage:has(img) .heroBanner{display:none}'), 'heroBanner must hide automatically when image loads')
assert(h.includes('function cardTone(') && h.includes('function repoInitials('), 'cardTone and repoInitials helpers missing')

const slice = (a, b) => {
  const s = h.indexOf(a)
  assert(s >= 0, 'missing anchor: ' + a)
  const e = h.indexOf(b, s)
  assert(e > s, 'missing end anchor: ' + b)
  return h.slice(s, e)
}

const cardHelperTest = new Function('assert',
  slice('function cardTone(', 'function slide(') +
  slice('function qualityBoost(', 'function varied(') + `
  assert.equal(cardTone({n:'a/b',c:'AI',l:'Python'}), 'violet')
  assert.equal(cardTone({n:'a/b',c:'安卓',l:'Kotlin'}), 'emerald')
  assert.equal(repoInitials('local-send'), 'LS')
  assert.equal(repoInitials('ComfyUI'), 'CO')
  const offline = {'demo/with-img': {raw: '![preview](shot.png)'}}
  const sImg = qualityBoost({n:'demo/with-img', c:'安卓', s:2000, d:'A great mobile tool for daily sharing.', t:['android','ui']})
  const sPlain = qualityBoost({n:'demo/plain', c:'开发', s:2000, d:'A great cli library for parsing text.', t:['parser','cli']})
  assert(sImg > sPlain + 0.2, 'image-bearing visual repos should get a noticeable qualityBoost')
`)
cardHelperTest(assert)
console.log('PASS 0.63 palette, heroBanner helpers & visual ranking boost')

// 4. Rank page overhaul: Top-3 medals, rankMeta, clean brief/introFromReadme/fallbackRankIntro
assert(h.includes('#rankList .result:nth-child(1) .place') && h.includes('#rankList .rankLang'), 'Rank podium medals & language pill CSS missing')
const rankHelperTest = new Function('assert',
  slice('function brief(', 'function rankBase(') + `
  const labelForTopic = t => ({rust:'Rust', cli:'命令行', ai:'AI'})[t] || t
  const p = 'https:' + '//'
  assert.equal(brief('🚀 **[Demo](' + p + 'demo.local)** — Fast tool! ' + p + 'foo.local website:'), 'Demo — Fast tool!')
  assert.equal(brief('暂无简介，点开查看'), '')
  const md = '# Title\\n[![build](' + p + 'badge.local/ok.svg)](' + p + 'ci.local)\\nEnglish | 简体中文\\nnpm install foo\\nA fast local-first markdown note workspace for engineers.\\n'
  assert.equal(introFromReadme(md), 'A fast local-first markdown note workspace for engineers.')
  assert(fallbackRankIntro({l:'Rust', t:['cli','ai']}).includes('基于 Rust 的开源项目'), 'fallbackRankIntro must synthesize readable Chinese summary')
`)
rankHelperTest(assert)
console.log('PASS 0.63 Rank description cleaner, README extractor & fallback intro')

// 5. Search #picks dynamic rotation & removal of confusing #androidNew
assert(!h.includes('id=androidNew') && h.includes('id=shufflePicks'), 'Search page must replace #androidNew with #shufflePicks')
assert(d.includes("if($('androidNew'))$('androidNew').onclick=showAndroid"), 'discovery.js must safely guard missing #androidNew')
assert(h.includes('function renderPicks('), 'dynamic renderPicks missing')

// 6. Dedicated Likes 2-column grid (#likesPage) with ZERO like/dislike buttons
assert(h.includes('<section id=likesPage class=fullpage hidden>'), '#likesPage section missing')
assert(h.includes('#likesGrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))'), '2-column #likesGrid CSS missing')
assert(h.includes('function renderLikesGrid()'), 'renderLikesGrid missing')
const likesBlock = slice('function renderLikesGrid()', "if($('likesDislikedBtn'))")
assert(likesBlock.includes('likeRemove') && likesBlock.includes('取消喜欢'), 'Likes tile must provide 取消喜欢 action')
assert(!likesBlock.includes('data-drag=like') && !likesBlock.includes('data-drag=pass'), 'Likes grid must not have swipe like/dislike buttons')
console.log('PASS 0.63 Search dynamic picks & dedicated 2-column Likes grid')
