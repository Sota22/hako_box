// スマホの大きさのブラウザで、指の動きを再現して全20問を遊ぶ（舞台ごとに並行）。引数に出力先を渡すと画面を撮る
const { chromium, devices } = require('playwright'), assert = require('assert'), path = require('path');
const GM = require('../src/engine.js'), PUZZLES = require('../src/puzzles.js'), shots = process.argv[2];
async function stage(b, a) {
  const ctx = await b.newContext({ ...devices['iPhone 13'] }), p = await ctx.newPage(), errs = [];
  await ctx.route(/fonts\./, r => r.abort());
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.join(__dirname, '../../docs/gaga-mayuge/index.html'));
  if (a) { await p.evaluate(a => localStorage.setItem('gaga-mayuge-1', JSON.stringify({ cur: a * 5, done: Array.from({ length: a * 5 }, (_, i) => i), sailor: true })), a); await p.reload(); }
  const snap = n => shots && p.screenshot({ path: path.join(shots, n + '.png') });
  const pos = (z, i) => p.evaluate(([n, i]) => { const s = 336 / n, q = new DOMPoint(27 + s * (i % n + .5), 62 + s * ((i / n | 0) + .5)).matrixTransform(document.getElementById('game').getScreenCTM()); return [q.x, q.y]; }, [z.n, i]);
  const trace = async (z, way) => { await p.mouse.move(...await pos(z, way[0])); await p.mouse.down(); for (const i of way.slice(1)) await p.mouse.move(...await pos(z, i), { steps: 2 }); await p.mouse.up(); };
  if (!a) {   // 初めて開いた人には、はじめのお話が出る。2回目からは出ない
    for (let i = 1; i <= 4; i++) { await snap('0-open' + i); await p.click('#turn'); }
    assert(await p.isHidden('#story')); await p.reload(); assert(await p.isHidden('#story')); await snap('1-first');
  } else assert(await p.isHidden('#story'));
  for (let n = a * 5; n < a * 5 + 5; n++) {
    const z = GM.parse(PUZZLES[n]), [l, r] = GM.solve(z)[0];
    assert.strictEqual(await p.textContent('#no'), `${n + 1}問目`);
    if (n === 7) {   // ヒントを出す → 閉じて開き直しても続きから → 最初から
      await trace(z, r.slice(0, 4)); await p.click('#hint'); await snap('3-hint');
      const before = await p.innerHTML('#brows'); await p.reload(); assert.strictEqual(await p.innerHTML('#brows'), before);
      await p.click('#reset'); assert.notStrictEqual(await p.innerHTML('#brows'), before);
      await p.click('#undo'); assert.strictEqual(await p.innerHTML('#brows'), before); await p.click('#reset');
    }
    await trace(z, l);
    if (n % 5 === 4) await snap('4-play' + (n + 1));
    await trace(z, r);
    await p.waitForSelector('#cut:not([hidden])', { timeout: 6000 });
    if (n === 0) await snap('5-tickle'); else if (n % 5) await p.click('#cut');   // 最後まで見る場合と、触って飛ばす場合
    await p.waitForSelector('#card:not([hidden])', { timeout: 6000 });
    if (n === 4 || n === 19) await snap('2-clear' + (n + 1));
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (n < 19) await p.click('#next');
  }
  if (a === 3) { await p.click('#next'); for (let i = 1; i <= 3; i++) { await snap('7-end' + i); await p.click('#turn'); } assert.strictEqual(await p.locator('.row .done').count(), 20); await snap('6-list'); }
  assert.deepStrictEqual(errs, []);
}
(async () => {
  const b = await chromium.launch();
  await Promise.all([0, 1, 2, 3].map(a => stage(b, a)));
  await b.close(); console.log('OK: 全20問を指の操作でクリア。閉じても続きから再開');
})().catch(e => { console.error(e); process.exit(1); });
