const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict')
const h = fs.readFileSync('assets/index.html', 'utf8')
const j = fs.readFileSync('Main.java', 'utf8')
const m = fs.readFileSync('AndroidManifest.xml', 'utf8')

// 1. Android SDK range (API 28 Android 9 -> API 35 Android 15) + Edge-to-Edge WindowInsets & Cutout/IME adaptation
assert(m.includes('android:minSdkVersion="28"') && m.includes('android:targetSdkVersion="35"'), 'Manifest must target API 28-35')
assert(j.includes('WindowInsets.Type.systemBars()|android.view.WindowInsets.Type.displayCutout()|android.view.WindowInsets.Type.ime()'), 'API 30+ WindowInsets (systemBars|displayCutout|ime) missing')
assert(j.includes('WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS'), 'API 30+ WindowInsetsController missing')
assert(j.includes('getSystemWindowInsetLeft()') && j.includes('setSystemUiVisibility(dark?0:8208)'), 'API 28-29 legacy fallback must be preserved')
console.log('PASS Android 9-15 (API 28-35) WindowInsets, Cutout, IME & SystemBar compatibility')

// 2. RAM tier & 64-bit ABI detection in Main.java (4GB low / 6GB mid / 8GB+ high)
assert(j.includes('static boolean isArm64()') && j.includes('"arm64-v8a".equals(abi)'), 'arm64-v8a ABI check missing')
assert(j.includes('static int totalRamMB(Context ctx)') && j.includes('static String deviceTier(Context ctx)'), 'RAM tier detection missing')
assert(j.includes('int effCtx="low".equals(tier)?Math.min(ctxSize,1024):"mid".equals(tier)?Math.min(ctxSize,1536):ctxSize;'), 'RAM-adaptive ctxSize missing')
assert(j.includes('String batch="low".equals(tier)?"192":"mid".equals(tier)?"256":"512";'), 'RAM-adaptive batch size missing')
assert(j.includes('.put("ramMB",LocalAI.totalRamMB(c)).put("tier",LocalAI.deviceTier(c)).put("sdk",Build.VERSION.SDK_INT)'), '/ai/state must expose ramMB, tier, sdk')
console.log('PASS Hardware RAM tier (low/mid/high) & arm64-v8a ABI adaptation in Main.java')

// 3. Simulate old Android 9-11 stock WebView (Chrome 80: no Object.hasOwn, no String.replaceAll, no Array.at)
const polyMatch = h.match(/<script>\r?\n([\s\S]*?)\r?\nconst /)
assert(polyMatch, 'polyfill block missing at top of inline script')
const sandbox = {
  Object: { prototype: Object.prototype },
  String: function S(v){ return String(v) },
  Array: function A(){},
  RegExp
}
sandbox.String.prototype = { replace: String.prototype.replace, split: String.prototype.split }
sandbox.Array.prototype = {}
vm.runInNewContext(polyMatch[1], sandbox)
assert.equal(typeof sandbox.Object.hasOwn, 'function', 'Object.hasOwn polyfill failed')
assert.equal(sandbox.Object.hasOwn({ a: 1 }, 'a'), true)
assert.equal(sandbox.Object.hasOwn({ a: 1 }, 'b'), false)
assert.equal(typeof sandbox.String.prototype.replaceAll, 'function', 'String.prototype.replaceAll polyfill failed')
assert.equal(sandbox.String.prototype.replaceAll.call('zh_CN_test', '_', '-'), 'zh-CN-test')
assert.equal(typeof sandbox.Array.prototype.at, 'function', 'Array.prototype.at polyfill failed')
assert.equal(sandbox.Array.prototype.at.call([10, 20, 30], -1), 30)
console.log('PASS Old Android 9-11 WebView (Chrome 80) polyfill simulation: Object.hasOwn / replaceAll / Array.at')

// 4. CSS vh fallback before dvh + RAM tier status hint in UI
assert(h.includes('max-height:82vh;max-height:82dvh'), '#langSheet must include vh fallback before dvh')
assert(h.includes('max-height:84vh;max-height:84dvh'), '#legalGate must include vh fallback before dvh')
assert(h.includes("const ramGB=info.ramMB?") && h.includes("ramGB+' GB RAM'") && h.split('\n').some(line=>line.includes("$('aiStatus').textContent=")&&line.includes("ramShort")), 'UI #aiStatus must surface device RAM')
console.log('PASS CSS vh/dvh fallback & Settings RAM capacity')
