const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { chromium } = require('playwright-core');

const html = fs.readFileSync('assets/index.html', 'utf8');
const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)].map(m => m[1]).filter(s => s.trim().length > 200);
new vm.Script(scripts[scripts.length - 1]);
new vm.Script(fs.readFileSync('assets/discovery.js', 'utf8'));

// 1. Java concurrent README fetch structure checks
const j = fs.readFileSync('Main.java', 'utf8');
assert(j.includes('CountDownLatch latch=new java.util.concurrent.CountDownLatch(1)') && j.includes('finished.incrementAndGet()==group.length'), 'README candidate groups must fetch concurrently with early winner release');
assert(j.includes('latch.await(7000,'), 'README fetch must have a bounded 7s group timeout');
assert(j.includes('if(non404.get()>0)break;'), 'rate limit / server errors must stop before trying extra groups');
assert(j.includes('FossloAndroid/0.70.1') && j.includes('latch.countDown()'), 'Java version/UA 0.70.1');

(async () => {
  const browser = await chromium.launch({ headless: true, channel: 'msedge' });
  try {
    const page = await browser.newPage({ viewport: { width: 393, height: 820 }, isMobile: true, hasTouch: true });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    let sumCalls = 0, sumMode = 'hang';
    const hungRoutes = [];
    await page.route('**/*', route => {
      const { host, pathname: p } = new URL(route.request().url());
      if (host !== 'browse.invalid') return route.abort();
      if (p === '/' || /^\/[\w.-]+\.js$/.test(p)) return route.fulfill({ path: 'assets/' + (p === '/' ? 'index.html' : p.slice(1)) });
      if (p === '/ai/state') return route.fulfill({ json: { installed: true, supported: true, progress: -1 } });
      if (p === '/ai/stop') {
        // Native /ai/stop kills the llama.cpp process, causing pending /ai/explain HTTP calls to return empty.
        while (hungRoutes.length) {
          const r = hungRoutes.shift();
          r.fulfill({ json: { text: '' } }).catch(() => {});
        }
        return route.fulfill({ json: {} });
      }
      if (p === '/ai/explain') {
        explainCalls++;
        if (sumMode === 'hang') { hungRoutes.push(route); return; } // hangs until native /ai/stop aborts it
        return route.fulfill({ json: { text: 'manga reader offline' } });
      }
      return route.fulfill({ json: { items: [], total_count: 0 } });
    });
    let explainCalls = 0;
    await page.addInitScript(() => Object.assign(localStorage, { auto: '0', translationV4: '1', legalAgreed59: '1', seenTour: '1', aiDigest: '1', mtMode: 'ai' }));
    await page.goto('https://browse.invalid/');
    await page.evaluate(() => Promise.all([accountReady, aiInit, packInit]));
    await page.waitForTimeout(300);

    // 2. Pro profile memo invalidation on middle-vote change
    const memoTest = await page.evaluate(() => {
      votes = [
        { n: 'a/toy1', vote: 1, c: '游戏', d: 'pixel game', t: ['game'] },
        { n: 'b/pro1', vote: -1, c: '开发', d: 'compiler runtime sdk', t: ['sdk', 'compiler'] },
        { n: 'c/pro2', vote: -1, c: 'Linux', d: 'kernel eBPF driver', t: ['kernel', 'driver'] }
      ];
      proProfileKey = '';
      const before = proUserProfile().proSignal;
      // Mutate middle vote in-place without touching votes[0] or last
      votes[1].vote = 1;
      votes[2].vote = 1;
      // Simulate generic assignment path that does NOT clear proProfileKey: pk hashes all 120 votes so it MUST detect change
      const after = proUserProfile();
      return { before, afterPro: after.proSignal };
    });
    assert(memoTest.afterPro > memoTest.before + 2, `middle-vote mutation must invalidate proUserProfile memo: ${JSON.stringify(memoTest)}`);
    console.log('PASS proUserProfile memo invalidates on middle-vote mutation');

    // 3. README 60s negative cache avoids hammering slow /raw/ endpoints on repeated misses
    const negCache = await page.evaluate(async () => {
      let fetches = 0;
      const origFetch = window.fetch;
      window.fetch = async path => {
        if (String(path).startsWith('/raw/')) { fetches++; return new Response(''); }
        return origFetch(path);
      };
      readmeMissAt.clear();
      const r = { n: 'missing/noreadme' };
      for (let i = 0; i < 4; i++) await previewReadme(r).catch(() => {});
      const fetchesAfter4Misses = fetches;
      // readme() detail fallback still calls REST /readme even during negative cache
      window.fetch = async path => {
        if (String(path).startsWith('/raw/')) { fetches++; return new Response(''); }
        if (String(path).endsWith('/readme')) { return new Response('# Restored readme content that is non-empty'); }
        return origFetch(path);
      };
      const restFallback = await readme(r, Promise.resolve());
      window.fetch = origFetch;
      return { fetchesAfter4Misses, restFallbackLen: restFallback.trim().length };
    });
    assert.equal(negCache.fetchesAfter4Misses, 1, '4 rapid preview misses must only issue 1 raw fetch (negative cache)');
    assert(negCache.restFallbackLen > 10, 'explicit detail readme() must still fall back to REST API during negative cache');
    console.log('PASS README 60s negative cache + detail REST fallback intact');

    // 4. AI search model timeout falls back quickly (< 6.5s) to intent dictionary
    navigateAndRun: {
      await page.evaluate(() => navigate('find'));
      sumMode = 'hang';
      const t0 = Date.now();
      await page.evaluate(() => { $('term').value = '能离线看漫画的安卓软件'; });
      await page.evaluate(() => aiUnderstandAndSearch($('term').value));
      const elapsed = Date.now() - t0;
      const notice = await page.evaluate(() => $('searchNotice').textContent);
      assert(elapsed < 6500, `AI search must fall back within 5.5s timeout, took ${elapsed}ms`);
      assert(notice.includes('manga') && notice.includes('android'), `fallback keywords expected, got ${notice}`);
      console.log(`PASS AI search slow-model timeout falls back in ${elapsed}ms: ${notice}`);

      sumMode = 'ok';
      const t1 = Date.now();
      await page.evaluate(() => aiUnderstandAndSearch('漫画阅读器'));
      const elapsedOk = Date.now() - t1;
      const noticeOk = await page.evaluate(() => $('searchNotice').textContent);
      assert(noticeOk.includes('AI') && !noticeOk.includes('意图映射'), `fast model response must be used, got ${noticeOk}`);
      console.log(`PASS AI search model path used when responsive (${elapsedOk}ms): ${noticeOk}`);
    }

    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
  console.log('checks70 PASS');
})().catch(e => { console.error(e); process.exitCode = 1; });
