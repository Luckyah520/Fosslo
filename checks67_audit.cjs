const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const dir = __dirname;
const html = fs.readFileSync(path.join(dir, 'assets/index.html'), 'utf8');
const disc = fs.readFileSync(path.join(dir, 'assets/discovery.js'), 'utf8');

// Extract inline <script> (the main app script)
const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)].map(m => m[1]).filter(s => s.trim().length > 200);
assert(scripts.length >= 1, 'main inline script not found');
const mainScript = scripts[scripts.length - 1];

// 1. V8 syntax check on both index.html inline script and discovery.js
new vm.Script(mainScript, { filename: 'index.html' });
new vm.Script(disc, { filename: 'discovery.js' });

// Helper to extract functions cleanly into an isolated VM sandbox
function extractBlock(src, startMarker, endMarker) {
 const a = src.indexOf(startMarker);
 assert(a >= 0, 'Missing marker: ' + startMarker);
 const b = src.indexOf(endMarker, a);
 assert(b >= 0, 'Missing end marker: ' + endMarker);
 return src.slice(a, b);
}

// 2. Test Fun-First Progressive Discovery & Adaptive Pro-User Pivot
const recCode =
 extractBlock(mainScript, 'const channels=', 'function syncDislikedUI()') + '\n' +
 extractBlock(mainScript, 'function qualityBoost(r){', 'function varied(');

const sandbox = {
 localStorage: {},
 ls: {},
 votes: [],
 stars: [],
 pickedTopics: [],
 topics: [],
 shuffle: arr => arr.slice(),
 Math, Number, String, Array, Set, Map, RegExp, Object, JSON, Date
};
sandbox.ls = sandbox.localStorage;
vm.runInNewContext(recCode + '\nthis.__api={isDryList,isToyOrFun,isExtensionOrUtility,isHeavyPro,proUserProfile,orderedChannelDeck,qualityBoost,recommend,readVotes};', sandbox);
const api = sandbox.__api;

const repoToy = { n: 'fun/pixel-pet', c: '游戏', d: 'A cute desktop pixel pet and retro shader playground game', t: ['game', 'toy', 'shader'], s: 3200 };
const repoExt = { n: 'util/tab-enhancer', c: '插件', d: 'Browser extension to enhance tabs with dark mode and shortcuts', t: ['browser-extension', 'productivity'], s: 3200 };
const repoPro = { n: 'corp/k8s-raft-sdk', c: '开发', d: 'Enterprise distributed consensus Kubernetes runtime SDK and gRPC telemetry middleware', t: ['kubernetes', 'sdk', 'grpc'], s: 3200 };
const repoDry = { n: 'list/awesome-interview', c: '开发', d: 'A curated list of awesome interview tutorials and cheatsheet roadmap', t: ['awesome', 'interview'], s: 3200 };

// Cold start: proRatio === 0
assert.strictEqual(api.proUserProfile().proRatio, 0, 'Cold-start proRatio must be 0');
const qToy0 = api.qualityBoost(repoToy);
const qExt0 = api.qualityBoost(repoExt);
const qPro0 = api.qualityBoost(repoPro);
const qDry0 = api.qualityBoost(repoDry);
assert(qToy0 > qExt0, `Cold-start: toy (${qToy0.toFixed(2)}) must beat extension (${qExt0.toFixed(2)})`);
assert(qExt0 > qPro0 + 0.8, `Cold-start: extension (${qExt0.toFixed(2)}) must strongly beat heavy pro (${qPro0.toFixed(2)})`);
assert(qPro0 > qDry0, `Cold-start: heavy pro (${qPro0.toFixed(2)}) should beat dry awesome list (${qDry0.toFixed(2)})`);

// Cold-start channel deck puts fun/extension channels first and 开发/Linux/更多 last
const deck0 = api.orderedChannelDeck();
assert(deck0.slice(0, 6).includes('游戏') && deck0.slice(0, 6).includes('插件'), 'Cold-start top tier must prioritize fun & extension channels');
assert(deck0.slice(-3).includes('开发') && deck0.slice(-3).includes('Linux'), 'Cold-start bottom tier must defer 开发/Linux');

// Simulate Pro-User Pivot: user skips fun/extensions and likes heavy pro repos
sandbox.ls.swipeVotes = JSON.stringify([
 { n: 'corp/k8s-raft-sdk', vote: 1, c: '开发', d: 'Kubernetes distributed runtime SDK', t: ['kubernetes', 'sdk'], s: 5000, at: Date.now() },
 { n: 'corp/llvm-compiler', vote: 1, c: '开发', d: 'High performance LLVM compiler and profiler', t: ['compiler', 'llvm'], s: 4100, at: Date.now() },
 { n: 'corp/ebpf-kernel', vote: 1, c: 'Linux', d: 'Linux kernel eBPF observability telemetry driver', t: ['ebpf', 'kernel'], s: 6200, at: Date.now() },
 { n: 'corp/grpc-mesh', vote: 1, c: '开发', d: 'Enterprise gRPC microservice orchestration framework', t: ['grpc', 'devops'], s: 3300, at: Date.now() },
 { n: 'fun/pixel-pet', vote: -1, c: '游戏', d: 'Cute desktop pixel pet game', t: ['game', 'toy'], s: 3200, at: Date.now() },
 { n: 'fun/anime-player', vote: -1, c: '创作', d: 'Anime music player and wallpaper toy', t: ['music', 'wallpaper'], s: 2500, at: Date.now() },
 { n: 'util/tab-enhancer', vote: -1, c: '插件', d: 'Browser extension for tabs', t: ['browser-extension'], s: 1800, at: Date.now() }
]);
vm.runInNewContext('votes = readVotes();', sandbox);

const profPro = api.proUserProfile();
assert(profPro.proRatio >= 0.75, `Pro-user pivot expected proRatio >= 0.75, got ${profPro.proRatio.toFixed(2)}`);
const qToy1 = api.qualityBoost(repoToy);
const qExt1 = api.qualityBoost(repoExt);
const qPro1 = api.qualityBoost(repoPro);
const qDry1 = api.qualityBoost(repoDry);
assert(qPro1 > qToy1 + 0.5, `Pro-pivot: heavy pro (${qPro1.toFixed(2)}) must beat toy (${qToy1.toFixed(2)})`);
assert(qPro1 > qExt1, `Pro-pivot: heavy pro (${qPro1.toFixed(2)}) must beat extension (${qExt1.toFixed(2)})`);
assert(qPro1 > qDry1 + 0.8, `Pro-pivot: heavy pro (${qPro1.toFixed(2)}) must still beat dry awesome list (${qDry1.toFixed(2)})`);

const deck1 = api.orderedChannelDeck();
assert(deck1.slice(0, 5).includes('开发') && deck1.slice(0, 5).includes('Linux'), 'Pro-pivot top tier must prioritize 开发 & Linux');
assert(deck1.slice(-2).includes('游戏') && deck1.slice(-2).includes('创作'), 'Pro-pivot bottom tier must defer 游戏 & 创作');

// 3. Test readVotes() null-safe legacy star count (never shows fake 0)
sandbox.ls.swipeVotes = JSON.stringify([
 { n: 'old/repo', vote: 1, c: '安卓', l: 'Kotlin', d: 'Old saved item', t: [] },
 { n: 'new/repo', vote: -1, c: '游戏', l: 'Rust', d: 'New skipped item', t: [], s: 420, at: 1700000000000 }
]);
const parsedVotes = api.readVotes();
assert.strictEqual(parsedVotes[0].s, null, 'Legacy vote without stars must parse s as null, not 0');
assert.strictEqual(parsedVotes[1].s, 420, 'New vote with stars must preserve numeric count');
assert.strictEqual(parsedVotes[1].at, 1700000000000, 'Timestamp must be preserved');

// 4. Verify render() & observe() draftObserver guards and refreshLocalViews() / auto toggle sync
assert(mainScript.includes("if(!useAI()&&(typeof aiDraftMode!=='function'||aiDraftMode())&&packInstalled&&target==='zh-CN')draftObserver.observe(el)"),
 'render() append path must gate draftObserver with !useAI()');
assert(mainScript.includes("if(typeof aiRefinedCache!=='undefined')aiRefinedCache.clear()"),
 'refreshLocalViews() must clear aiRefinedCache');
assert(mainScript.includes("if(activePage==='fav'&&typeof renderLikesGrid==='function')renderLikesGrid()"),
 'refreshLocalViews() and auto toggle must refresh likes grid');
assert(mainScript.includes("if($('dislikedSheet')?.open&&typeof renderDislikedPage==='function')renderDislikedPage()"),
 'refreshLocalViews() and auto toggle must refresh open disliked sheet');
assert(disc.includes("typeof qualityBoost==='function'?qualityBoost(r)*.45:0"),
 'Discovery.reranked() must incorporate qualityBoost(r)');

// 5. Verify 11-language i18n completeness for dislikedSheet & saved timestamps
const i18nBlock = extractBlock(mainScript, 'const newUiI18n={', 'function uiT(');
const i18nSb = {};
vm.runInNewContext(i18nBlock + '\nthis.dict = newUiI18n;', i18nSb);
const langs = ['zh-CN', 'zh-TW', 'en', 'ja', 'ko', 'fr', 'de', 'es', 'ru', 'pt', 'it'];
const reqKeys = ['dislikedTitle', 'dislikedBack', 'dislikedClear', 'dislikedRestore', 'dislikedEmptyTitle', 'dislikedEmptyDesc', 'savedEarly', 'savedToday', 'savedYest', 'skippedAt'];
for (const lang of langs) {
 assert(i18nSb.dict[lang], 'Missing language in newUiI18n: ' + lang);
 for (const k of reqKeys) {
  assert(typeof i18nSb.dict[lang][k] === 'string' && i18nSb.dict[lang][k].length > 0, `Missing ${lang}.${k}`);
 }
}

// 6. Monochrome Cool Silver & Jet Ink CSS audit (no garish legacy blue/purple AI-taste hexes in <style>)
const styleMatch = html.match(/<style>([\s\S]*?)<\/style>/i);
assert(styleMatch, 'Missing <style> block');
const css = styleMatch[1];
const forbiddenColors = [/#3b82f6/i, /#2563eb/i, /#6366f1/i, /#8b5cf6/i, /#007aff/i, /#0a84ff/i];
for (const re of forbiddenColors) {
 assert(!re.test(css), 'Found forbidden non-monochrome accent color in CSS: ' + re);
}
assert(css.includes('env(safe-area-inset-top)') && css.includes('env(safe-area-inset-bottom)'),
 'Disliked sheet must respect safe-area insets');
assert(css.includes('@media(max-width:380px){.likeTile'),
 'Narrow-screen responsive rule for .likeTileFoot must exist');

// 7. Verify smart network race + locale/language-aware onboarding & auto-config
const javaSrc = fs.readFileSync(path.join(dir, 'Main.java'), 'utf8');
assert(javaSrc.includes('hf-mirror.com') && javaSrc.includes('pickRouteOrder()') && javaSrc.includes('preferMirrorByLocale()'),
 'Main.java must include parallel network route race and locale fallback');
assert(javaSrc.includes('.put("source",LocalAI.source)'),
 'Main.java /ai/state must expose active download source');
assert(html.includes('id=tourAiInstall') && html.includes('id=tourAiTitle') && html.includes('id=tourAiDesc'),
 'Onboarding tour must include localized direct one-click AI install card');
assert.doesNotMatch(extractBlock(mainScript,'async function aiState(', 'async function startOrCancelAiDownload('),/switchMode\(|mtChoice\s*=|ls\.(?:mtMode|auto|aiDraft)\s*=(?!=)/,
 'Model installation must preserve the translation mode, auto-translation and refinement settings');
for (const lang of langs) {
 for (const k of ['tourAiTitle', 'tourAiDesc', 'tourAiBtn', 'tourAiDone', 'aiConfirm', 'aiAutoReady', 'srcProbing', 'srcGlobal', 'srcMirror', 'srcImport']) {
  assert(typeof i18nSb.dict[lang][k] === 'string' && i18nSb.dict[lang][k].length > 0, `Missing ${lang}.${k}`);
 }
}

console.log('checks67_audit PASS (fun-first ranking, pro-pivot, translation sync, 11-lang i18n, monochrome CSS, global+CN smart route AI setup)');
