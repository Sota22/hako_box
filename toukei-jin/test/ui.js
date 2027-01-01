// 実際の画面で遊ばせる検査。先に build.js を動かす。 node toukei-jin/test/ui.js [検査名の一部]
const { chromium } = require('playwright'), assert = require('assert'), path = require('path'), load = require('./load');
const { BANK, READ, make, variants, tx, F, Core, AREAS } = load(), PAGE = path.join(__dirname, '../dist/toukei-jin.html'), SHOT = process.env.SHOT;
const T0 = new Date(2027, 0, 20, 12).getTime(), DAY = 864e5;
let n = 0; const ev = (d, o) => ({ i: 'seed00:' + String(n++).padStart(5, '0'), t: T0 + d * DAY + n, ...o });
const FULL = a => ['5', '6', '7', '8', '9', '1', '2', '3', '4'].flatMap(k => [ev(-3, { y: 's', q: `${a}-s${k}`, v: 0, r: 1, h: 0, p: 'a' })]), TAKE = (a, d = 0) => ev(d, { y: 'j', q: a + '-j1', v: 0, rs: [1, 1, 1], h: 0, w: 1, cap: 1 });
const seed = e => ({ 'tj.ev': JSON.stringify(e), 'tj.dev': '"seed00"' });
let browser, URL_;                                           // file:// では、開き直したときに端末の記録が消えることがあるので、手元のサーバーから開く
async function open(ls = {}, { w = 375, h = 700, claude, url, hush = 0, ctx } = {}) {
  const c = ctx || await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: w < 600 }), p = await c.newPage(); p.setDefaultTimeout(4000); p.errs = [];
  p.on('pageerror', e => p.errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/fonts\.g|ERR_/.test(m.text()) && p.errs.push(m.text()));
  await p.route(/fonts\.g/, r => r.abort()); await p.clock.install({ time: T0 + 36e5 });
  await p.addInitScript(o => { if (!localStorage.getItem('seeded')) { localStorage.setItem('seeded', 1); for (const k in o) localStorage.setItem(k, o[k]); } }, ls); await p.addInitScript(h => { window.TJ_HUSH = h; }, hush); if (claude) await p.addInitScript(claude);
  await p.goto(url || URL_); return p;
}
const get = (p, k) => p.evaluate(k => JSON.parse(localStorage.getItem('tj.' + k)), k), evs = async p => (await get(p, 'ev')) || [];
const fits = async (p, where) => assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '横にはみ出した: ' + where);
const cardQ = (s, c) => c.k === 'w' ? BANK.terms[c.w].q : c.k === 'q' ? make(c.id, c.v) : c.k === 'st' ? make(s.q, s.v).steps[c.i] : make(s.q, s.v);
// いまの問題に答える。ok が false なら間違える
async function reply(p, slot, ok = true) {
  const s = await get(p, 'cur.' + slot), c = s.cards[s.n], q = cardQ(s, c);
  if (q.num === undefined) await p.click(`.o[data-i="${ok ? 0 : c.o.find(i => i)}"]`);
  else { for (const ch of (ok ? F(q.num, q.dp) : '98765')) await p.click(`#nk [data-k="${ch}"]`); await p.click('#nok'); }
  assert.match(await p.textContent('#fb h2'), ok ? /正解/ : /不正解/); assert.equal(/^○/.test(await p.textContent('#fb h2')), ok);
}
const rest = async (p, slot, ok = () => true) => { let k = 0; while (await p.isVisible('#play')) { await reply(p, slot, ok(k++)); await p.click('#next'); assert.ok(k < 40); } return k; };
const done = async p => { assert.deepEqual(p.errs, []); await p.context().close(); };
// 書き込みがほかのプロセスに届くまで少し待ってから開き直す
const reload = async p => { await p.waitForTimeout(250); await p.reload(); };
const draw = async p => { const b = await (await p.$('#ink')).boundingBox(); await p.mouse.move(b.x + 40, b.y + 40); await p.mouse.down(); for (let i = 1; i < 12; i++) await p.mouse.move(b.x + 40 + i * 12, b.y + 40 + (i % 3) * 20); await p.mouse.up(); };
const inked = p => p.evaluate(() => { const c = document.getElementById('ink'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let k = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) k++; return k; });
const tests = {
  async '腕試しから地図へ'() {
    const p = await open(); await p.click('[data-act=t]'); let k = 0; while (await p.isVisible('#play')) { if (k % 3) await reply(p, 's', k % 2 > 0); else await p.click('#skip'); await p.click('#next'); k++; }
    assert.equal(k, 10); assert.equal(await p.textContent('#et'), '腕試し、完了'); await p.click('#back'); assert.equal(await p.isVisible('#sheet'), false); assert.equal((await evs(p)).length, 11); await reload(p); assert.equal(await p.isVisible('#sheet'), false); await done(p);
  },
  async 'さくっと: 中断、開き直し、続きから'() {
    const p = await open(seed([ev(-1, { y: 't' })])); await p.click('#bS'); await reply(p, 's'); await p.click('#next'); await reply(p, 's', false); const q = await p.textContent('.q'); await reload(p); assert.match(await p.textContent('#bS'), /続きから（2問目）/);
    await p.click('#bS'); assert.equal(await p.textContent('.q'), q); assert.ok(await p.isVisible('#fb'), '答えた後の画面に戻る'); await p.click('#next'); await rest(p, 's'); assert.equal((await evs(p)).filter(e => e.y === 's').length, 5); assert.match(await p.textContent('#ef'), /5問中 4問/); assert.equal(await get(p, 'cur.s'), null); await done(p);
  },
  async 'さくっとのヒント: 3つ目で選択肢が2つ消える'() {
    const p = await open(seed([ev(-1, { y: 't' })])); await p.click('#bS'); for (let i = 0; i < 3; i++) await p.click('#hint'); assert.equal(await p.$$eval('.o:disabled', l => l.length), 2); assert.equal(await p.isDisabled('.o[data-i="0"]'), false); assert.ok(await p.isDisabled('#hint')); await reply(p, 's'); assert.equal((await evs(p)).pop().h, 1); await done(p);
  },
  async 'じっくり: 言葉、メモ、持ち帰り、占領'() {
    const a = 'suitei1', p = await open(seed([ev(-9, { y: 't' }), ...FULL(a)])); assert.match(await p.textContent('#bJ'), /占領に挑戦/); await p.click('#bJ'); assert.match(await p.textContent('#kind'), /占領に挑戦/);
    await p.click('.case .w'); assert.ok(await p.isVisible('#term')); await p.click('#term [data-x]'); await p.click('#memob'); await draw(p); const px = await inked(p); assert.ok(px > 100); await p.click('#mb');
    await reply(p, 'j'); await p.click('#next'); await p.click('#memob'); assert.equal(await inked(p), px, '次の手でもメモが残る'); await p.click('#mc'); assert.equal(await inked(p), 0); await p.click('#mu'); assert.equal(await inked(p), px); await p.click('#mb');
    await p.click('#hold'); assert.ok(await p.isVisible('#map')); assert.match(await p.textContent('#bH'), /1/); await reload(p); await p.click('#bH'); await p.click('[data-act^="h:"]'); await p.click('#memob'); assert.equal(await inked(p), px, '持ち帰ってもメモが残る'); await p.click('#mb');
    await rest(p, 'j'); assert.match(await p.textContent('#et'), /占領/); const l = await evs(p); assert.equal(l.filter(e => e.y === 'w').length, 1); const j = l.pop(); assert.deepEqual([j.y, j.cap, j.h, j.w], ['j', 1, 0, 1]);
    await p.click('#back'); assert.equal(await p.textContent('#nm'), '1'); assert.ok(await p.$('.t.mine.new[data-id=suitei1]')); await done(p);
  },
  async 'どの領地の問題か分かる: 地図の目印、対局の小さな地図、場所の案内'() {
    const p = await open(seed([ev(-9, { y: 't' }), ...FULL('suitei1')])); assert.match(await p.textContent('#bJ'), /最尤法の占領に挑戦/); assert.match(await p.textContent('.t[data-id=suitei1] .pin'), /挑戦/); assert.match(await p.textContent('.t[data-id=kentei4] .pin'), /次はここ/); assert.match(await p.textContent('#bS'), /ノンパラなど/);
    await p.click('#bJ'); assert.match(await p.textContent('#kind'), /占領に挑戦推定の島「最尤法」/); assert.equal(await p.$$eval('#kind .spot .on', l => l.length), 1); await p.click('#kind'); const t = await p.textContent('#sheet'); assert.match(t, /最尤法（各種推定法）/); assert.match(t, /右上/); assert.match(t, /ミス1手以内/); await p.click('#sheet [data-act=x]'); assert.ok(await p.isVisible('#play'));
    await p.click('#quit'); await p.click('#bS'); for (let k = 0; k < 5; k++) { assert.match(await p.textContent('#kind'), /島「/); await p.click('#skip'); await p.click('#next'); } await done(p);
  },
  async 'ヒントを使うと占領は持ち越し'() { const p = await open(seed([ev(-9, { y: 't' }), ...FULL('suitei1')])); await p.click('#bJ'); await p.click('#hint'); await rest(p, 'j'); assert.match(await p.textContent('#ef'), /ヒントを使ったので、占領は/); await p.click('#back'); assert.equal(await p.textContent('#nm'), '0'); await done(p); },
  async '通しの1題: 途中で一手ずつに切り替える、間違えたら見直す'() {
    const all = [1, 2, 3, 4].map(i => ev(-5, { y: 'j', q: 'suitei1-j' + i, v: 0, rs: [1, 1, 1], h: 0, w: 1, cap: 0 })), p = await open(seed([ev(-9, { y: 't' }), ...all, ev(-5, { y: 'j', q: 'suitei1-j5', v: 0, rs: [1, 1], h: 0, w: 1, cap: 0 }), ev(-5, { y: 'j', q: 'suitei1-j6', v: 0, rs: [1, 1], h: 0, w: 1, cap: 0 })]));
    await p.click('#bJ'); assert.ok(await p.isVisible('#alt')); await reply(p, 'j', false); await p.click('#walk'); await rest(p, 'j', k => k !== 1); const l = await evs(p); assert.deepEqual(l.slice(-2).map(e => [e.rs.length, !!e.only]), [[1, false], [l[l.length - 1].rs.length, true]]); assert.match(await p.textContent('#ef'), /今日もう一度挑むときは/); await p.click('#back');
    assert.doesNotMatch(await p.textContent('#bJ'), /最尤法/, '失敗した日の次は、別の領地'); await p.click('.t[data-id=suitei1]'); assert.match(await p.textContent('#sheet [data-act="j:suitei1"]'), /占領に挑戦/); await p.click('#sheet [data-act="j:suitei1"]'); assert.match(await p.textContent('#kind'), /占領に挑戦/); await p.click('#alt'); await rest(p, 'j'); assert.ok(!(await evs(p)).pop().only); await done(p);
  },
  async 'ボス戦: 勝つと城が建つ。負けると見直し'() {
    const b = Object.values(BANK.items).find(q => q.k === 'b' && AREAS[q.a].region === 'suitei'), p = await open(seed([ev(-9, { y: 't' }), TAKE('suitei1')])); assert.ok(b);
    await p.click('#bB'); await p.click('[data-act="b:suitei"]'); assert.equal(await p.$('.case .w'), null, '言葉は押せない'); assert.equal(await p.isVisible('#hint'), false); await p.clock.runFor(5000); assert.match(await p.textContent('#clock'), /0:0[45]/);
    await reply(p, 'j', false); await p.click('#walk'); await rest(p, 'j'); assert.match(await p.textContent('#ef'), /まだ勝てていません/); await p.click('#back'); assert.equal(await p.$('.castle'), null);
    await p.click('#bB'); await p.click('[data-act="b:suitei"]'); await reply(p, 'j'); await p.click('#next'); assert.match(await p.textContent('#et'), /城が建った/); await p.click('#back'); assert.ok(await p.$('.castle')); await done(p);
  },
  async '守り・奪われた・取り返し'() {
    const p = await open(seed([ev(-9, { y: 't' }), TAKE('suitei1', -2), TAKE('katei0', -9)])); assert.equal(await p.textContent('#nw'), '1'); assert.ok(await p.$('.t.warn[data-id=suitei1]')); assert.ok(await p.$('.t.lost[data-id=katei0]'));
    await p.click('[data-id=katei0]'); await p.click('[data-act="s:katei0"]'); await rest(p, 's'); assert.match(await p.textContent('#et'), /奪還/); await p.click('#back'); await p.click('#bS'); await rest(p, 's'); await p.click('#back'); assert.equal(await p.textContent('#nm'), '2'); assert.ok(await p.$('.t.mine[data-id=suitei1]')); await done(p);
  },
  async '電卓の値を答えに入れる。キーボードでも答えられる'() {
    const p = await open(seed([ev(-9, { y: 't' })])); let ok = false;
    for (let i = 0; i < 12 && !ok; i++) { await p.click('[data-id=suitei1]'); await p.click('[data-act="j:suitei1"]'); for (let k = 0; k < 6 && await p.isVisible('#play'); k++) { if (await p.isVisible('#nv')) { await p.click('#calcb'); for (const c of '7÷4=') await p.click(`#ck [data-c="${c}"]`); await p.click('#cuse'); assert.equal(await p.textContent('#nv'), '1.75'); await p.keyboard.press('Backspace'); await p.keyboard.press('Backspace'); await p.keyboard.type('-9'); assert.equal(await p.textContent('#nv'), '−1.9'); ok = true; break; } await reply(p, 'j'); await p.click('#next'); } if (!ok) await p.click('#back'); }
    assert.ok(ok); await p.click('#quit'); await p.click('[data-id=suitei1]'); await p.click('[data-act="j:suitei1"]'); await p.click('#quit'); assert.match(await p.textContent('#bH'), /1/, '途中の1題は持ち帰りに移る'); await done(p);
  },
  async '電卓: 途中で√を使っても、前の計算が残る'() {
    const p = await open(seed([ev(-9, { y: 't' })])); await p.click('#bJ'); await p.click('#calcb');
    for (const [k, v] of [['1.96×0.04√=', '0.392'], ['2×9√=', '6'], ['5+9√=', '8'], ['16√√', '2'], ['7÷4=×2=', '3.5'], ['2+3×4=', '20'], ['5×−2=', '3'], ['9√+1=', '4'], ['0.5×0.5÷100=√', '0.05']]) { await p.click('#ck [data-c="C"]'); for (const c of k) await p.click(`#ck [data-c="${c}"]`); assert.equal(await p.textContent('#cd'), v, k); } await done(p);
  },
  async '続けて2回押しても、次の画面のボタンは押されない。Enterでも解説が出る'() {
    const p = await open(seed([ev(-9, { y: 't' })]), { hush: 350 }), w = () => p.waitForTimeout(450), two = s => p.evaluate(s => { document.querySelector(s).click(); const b = [...document.querySelectorAll('#skip,#next,#hint,#back,#againb')].filter(x => x.offsetParent); b.forEach(x => x.click()); }, s);
    await w(); await p.click('#bS'); await w(); for (let n = 1; n <= 5; n++) { await two('#skip'); assert.ok(await p.isVisible('#fb')); await w(); await two('#next'); if (n < 5) { const s = await get(p, 'cur.s'); assert.deepEqual([s.n, s.cards[n].r, s.cards[n].h], [n, null, 0]); } await w(); } assert.ok(await p.isVisible('#end')); await p.click('#back'); await w();
    const ses = { n: 0, looked: [], t0: 0, sec: 0, m: 'j', q: 'tahen0-j1', v: 0, md: 'whole', cap: 0, ink: [], cards: [{ k: 'all', h: 0, r: null }] }; await p.evaluate(s => localStorage.setItem('tj.cur.j', s), JSON.stringify(ses)); await p.click('#bJ'); await w(); await p.keyboard.type('72.7'); await p.keyboard.press('Enter'); assert.match(await p.textContent('#fb h2'), /○ 正解/); await done(p);
  },
  async '別のタブで先に進んだ対局を、古い内容で上書きしない'() {
    const a = await open(seed([ev(-9, { y: 't' })])); await a.click('#bS'); await reply(a, 's'); await a.click('#next'); await a.waitForTimeout(250); const b = await open({}, { ctx: a.context() }); await b.click('#bS'); await rest(b, 's'); await a.waitForTimeout(250);
    await a.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); assert.equal(await get(a, 'cur.s'), null); await a.evaluate(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); assert.ok(await a.isVisible('#map')); assert.match(await a.textContent('#toast'), /別の画面/); assert.equal((await evs(a)).filter(e => e.y === 's').length, 5); assert.deepEqual(b.errs, []); await done(a);
  },
  async '途中のボス戦は消えない。端末に書けなくても続きができる'() {
    const p = await open(seed([ev(-9, { y: 't' }), TAKE('suitei1')])); await p.click('#bB'); await p.click('[data-act="b:suitei"]'); await p.click('#memob'); await draw(p); const px = await inked(p); await p.click('#mb'); await p.click('#quit'); await p.click('#bB'); assert.match(await p.textContent('#sheet'), /途中のボス戦の続き/); await p.click('[data-act="b:suitei"]'); await p.click('#quit'); await p.click('#bH'); assert.match(await p.textContent('#sheet'), /ボス戦・/); await p.click('[data-act^="h:"]'); assert.match(await p.textContent('#kind'), /ボス戦/); await p.click('#memob'); assert.equal(await inked(p), px); await p.click('#mb'); await reply(p, 'j'); await p.click('#next'); assert.match(await p.textContent('#et'), /城が建った/); await done(p);
    const q = await open({}, { claude: () => { Object.defineProperty(window, 'localStorage', { get() { return { getItem: () => null, setItem() { throw Error('x'); }, removeItem() {} }; } }); } }); await q.click('[data-act=skip]'); await q.click('#bJ'); await q.click('#memob'); await draw(q); const m = await inked(q); await q.click('#mb'); await q.click('#quit'); assert.match(await q.textContent('#bJ'), /続きから/); await q.click('#bJ'); await q.click('#hold'); await q.click('#bH'); await q.click('[data-act^="h:"]'); await q.click('#quit'); await q.click('#bJ'); await q.click('#memob'); assert.equal(await inked(q), m); await done(q);
  },
  async '大量の手書きも形を保って持ち帰れる。低い画面でも下まで見える'() {
    const ink = []; for (let r = 0; r < 20; r++) for (let c = 0; c < 20; c++) { const l = []; for (let i = 0; i <= 28; i++) { const t = i / 28 * 2 * Math.PI; l.push(Math.round((20 + c * 17 + 6 * Math.sin(t)) * 2) / 2, Math.round((20 + r * 29 + 10 * Math.sin(2 * t)) * 2) / 2); } ink.push(l); }
    const ses = { n: 0, looked: [], t0: 0, sec: 0, m: 'j', q: 'tahen0-j1', v: 0, md: 'whole', cap: 0, pw: 375, ink: [...ink, 'c', ...ink], cards: [{ k: 'all', h: 0, r: null }] }, p = await open({ ...seed([ev(-9, { y: 't' })]), 'tj.cur.j': JSON.stringify(ses) }, { w: 1100, h: 620 }); await p.click('#bJ'); await p.click('#hold'); const k = (await evs(p)).pop(), n = JSON.stringify(k.ink).length; assert.ok(n <= 4e4, String(n)); assert.equal(k.ink.length, 400, '線は1本も捨てない'); assert.ok(k.ink.every(l => l.length >= 14), '形が残る ' + Math.min(...k.ink.map(l => l.length)) + ' ' + n);
    await p.click('#bH'); await p.click('[data-act^="h:"]'); await p.click('#memob'); const low = await p.evaluate(() => { const c = document.getElementById('ink'), g = c.getContext('2d'), row = y => g.getImageData(0, Math.round(y), c.width, 1).data.some(v => v); let y = c.height - 1; while (y > 0 && !row(y)) y--; return y / c.height; }); assert.ok(low > 0.9 && low < 1, '下の線まで見える ' + low); if (SHOT) await p.screenshot({ path: SHOT + '/memo-pc.png' }); await done(p);
  },
  async '通しでヒントを使ってから一手ずつに切り替えると、占領は持ち越し。長く空けた対局の結果'() {
    const all = [1, 2, 3, 4, 5, 6].map(i => ev(-5, { y: 'j', q: 'suitei1-j' + i, v: 0, rs: [1, 1, 1], h: 0, w: 1, cap: 0 })), p = await open(seed([ev(-9, { y: 't' }), ...all])); await p.click('#bJ'); assert.match(await p.textContent('#kind'), /占領に挑戦/); await p.click('#hint'); await p.click('#alt'); await rest(p, 'j'); assert.match(await p.textContent('#ef'), /ヒントを使ったので、占領は/); await done(p);
    const q = await open(seed([ev(-9, { y: 't' }), TAKE('suitei1', -2)])); await q.click('[data-id=suitei1]'); await q.click('[data-act="s:suitei1"]'); await reply(q, 's', false); await q.click('#next'); await q.clock.setSystemTime(T0 + 12 * DAY); while (await q.isVisible('#play')) { await q.click('#skip'); await q.click('#next'); } assert.match(await q.textContent('#ef'), /奪われていました/); assert.doesNotMatch(await q.textContent('#ef'), /まだ奪われてはいません/); await done(q);
  },
  async '問題を直した後でも、途中の対局を開ける'() {
    const c = (id, o, r = null, pick) => ({ k: 'q', id, v: 0, p: 'a', h: 0, r, o, pick }), p = await open({ ...seed([ev(-9, { y: 't' })]), 'tj.cur.s': JSON.stringify({ m: 's', n: 0, looked: [], t0: 0, sec: 0, cards: [c('tahen0-s1', [9, 0, 2, 3], 0, 9), c('tahen0-s2', [7, 8, 9, 0]), c('tahen0-s3')] }) }); await p.click('#bS'); assert.match(await p.textContent('#fb h2'), /不正解/); await p.click('#next'); await rest(p, 's'); await done(p);
  },
  async '2台で同じ記録になる'() {
    const c = await browser.newContext({ viewport: { width: 375, height: 700 } }), docs = new Map(), pages = [], push = () => Promise.all(pages.map(p => p.evaluate(d => window.__got && window.__got(d), [...docs])));
    const mk = async () => { const x = await browser.newContext({ viewport: { width: 375, height: 700 } }), p = await x.newPage(); p.setDefaultTimeout(4000); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await p.route(/fonts\.g/, r => r.abort()); pages.push(p);
      await p.exposeFunction('__set', async (id, j) => { docs.set(id, j); setTimeout(push, 5); }); await p.exposeFunction('__all', () => [...docs]);
      await p.addInitScript(() => { const snap = l => ({ metadata: { fromCache: false }, docs: l.map(([id, j]) => ({ id, exists: true, data: () => ice(JSON.parse(j)), metadata: {} })) }), ice = x => { if (x && typeof x === 'object') { Object.values(x).forEach(ice); Object.freeze(x); } return x; }; window.TJ_HUSH = 0; window.claude = { use: async n => n === 'user' ? { id: async () => 'me' } : { collection: () => ({ doc: id => ({ set: d => window.__set(id, JSON.stringify(d)) }), onSnapshot: ok => { window.__got = l => ok(snap(l)); window.__all().then(window.__got); return () => {}; } }) } }; }); await p.goto(URL_); return p; };
    const a = await mk(); await a.click('[data-act=skip]'); await a.click('#bS'); await reply(a, 's'); await a.click('#next'); await rest(a, 's'); await a.waitForTimeout(1900); assert.ok(docs.size >= 1);
    const b = await mk(); await b.waitForTimeout(300); assert.equal(await b.isVisible('#sheet'), false, '記録が届いたら、初めての案内は消える'); assert.equal((await evs(b)).length, (await evs(a)).length); await b.click('#bS'); await rest(b, 's'); await b.waitForTimeout(1900); assert.equal((await evs(a)).length, (await evs(b)).length); await a.click('#back'); await a.click('#bR'); assert.match(await a.textContent('#recb'), /アカウントに保存しています/); await a.click('#recx'); await a.click('#bJ'); await a.click('#memob'); await draw(a); const px = await inked(a); await a.click('#mb'); await a.click('#hold'); await a.waitForTimeout(1900); await b.click('#back'); await b.click('#bH'); await b.click('[data-act^="h:"]'); await b.click('#memob'); assert.equal(await inked(b), px, '別の端末で、メモごと続きができる'); await b.click('#mb'); await rest(b, 'j'); await done(a); await done(b); await c.close();
  },
  async '幅320pxと大きい画面で、はみ出さない'() {
    for (const [w, h] of [[320, 568], [1024, 700]]) {
      const p = await open({}, { w, h }); await fits(p, '案内'); if (SHOT) await p.screenshot({ path: `${SHOT}/w${w}hello.png` }); await p.click('[data-act=skip]'); await fits(p, '地図'); if (SHOT) await p.screenshot({ path: `${SHOT}/w${w}map.png`, fullPage: true });
      for (const a of ['suitei1', 'bunpu0', 'kaiki3']) { await p.click(`[data-id=${a}]`); await fits(p, a); await p.click('#sheet [data-act=x]'); }
      await p.click('#bJ'); await fits(p, '対局'); await p.click('#memob'); await fits(p, 'メモ'); if (SHOT) await p.screenshot({ path: `${SHOT}/w${w}memo.png` }); await p.click('#mb'); await p.click('#calcb'); await fits(p, '電卓'); await p.click('#cx'); await rest(p, 'j', k => k % 2 > 0); await fits(p, '結果'); await p.click('#back'); await p.click('#bR'); await fits(p, '記録'); await done(p);
    }
  },
  async '解説: 図を動かし、続きから読み、最後はさくっとへ'() {
    const p = await open(seed([ev(-9, { y: 't' })]), { w: 320 }), N = READ.model2.length, wide = () => p.$$eval('#rdb *', l => l.filter(e => !e.closest('svg') && getComputedStyle(e).display !== 'inline' && e.scrollWidth > e.clientWidth + 2).map(e => e.tagName + e.textContent.slice(0, 20))); await p.click('[data-id=model2]'); await p.click('.rdgo');
    for (let n = 1; n <= N; n++) {
      assert.match(await p.textContent('#rdb'), /./); assert.equal(await p.$$eval('#rdb [data-fig]', l => l.filter(f => !f.querySelector('svg')).length), 0);
      for (const b of await p.$$('#rdb .rbs button')) for (let i = 0; i < 4; i++) await b.click(); await fits(p, '解説' + n); assert.deepEqual(await wide(), []); assert.doesNotMatch(await p.textContent('#rdb'), /NaN|undefined/);
      if (n === 6) for (let i = 0; i < 40; i++) {                 // 画面の数字だけで、高さの比を計算し直せる
        await p.click('#rdb .rbs .p'); const t = await p.textContent('#rdb .say'), m = /r=([\d.]+)÷([\d.]+)≒([\d.]+)/.exec(t.replace(/\s/g, '')); if (m) assert.ok(Math.abs(m[1] / m[2] - m[3]) <= 0.00501, t);
        const u = /u=([\d.]+)。r≒([\d.]+)(以下|より大きい)/.exec(t.replace(/\s/g, '')); if (u) assert.equal(+u[1] <= +u[2], u[3] === '以下', t);
      }
      if (n === 6) { for (let i = 0; i < 12; i++) await p.click('#rdb .rbs button:text-is("1000歩")'); const m = +/平均は ([\d.]+)/.exec(await p.textContent('#rdb .say'))[1]; assert.ok(Math.abs(m - 0.5625) < 0.03, 'MH法の記録の平均 ' + m); }
      if (n === 3) { await p.click('#rdb .w'); assert.match(await p.textContent('#term .acts'), /閉じる/); await p.click('#term [data-x]'); await reload(p); await p.click('[data-id=model2]'); assert.match(await p.textContent('.rdgo'), /続き/); await p.click('.rdgo'); assert.equal(await p.textContent('#rdp .now'), '3'); await p.click('#rdx'); assert.ok(await p.isVisible('.rdgo')); await p.click('.rdgo'); await p.click('#rdt'); await p.click('[data-act="rd:model2:2"]'); }
      await p.click('#rd1');
    }
    assert.ok(await p.isVisible('#play')); await rest(p, 's'); await done(p);
  },
  async 'どの問題とカードの文字も、幅320pxに収まる'() {
    const p = await open({ }, { w: 320 }), L = [], add = (id, w, h) => h && L.push([id, w, h]);
    for (const id in BANK.items) for (let v = 0; v < variants(id); v++) { const q = make(id, v), one = (q, t) => { add(t, 288, tx(q.q)); if (q.ok) [q.ok, ...q.ng.map(x => x[0])].forEach(x => add(t, 252, tx(x))); (q.ng || []).forEach(x => add(t, 288, tx(x[1]))); (q.h || []).forEach(x => add(t, 260, tx(x))); add(t, 288, tx(q.ex)); if (q.log) add(t, 264, '1手目　' + tx(q.log)); }; add(id, 288, q.c && tx(q.c)); one(q, id + '#' + v); (q.steps || []).forEach((s, i) => one(s, `${id}#${v}/手${i + 1}`)); }
    for (const t in BANK.terms) { const T = BANK.terms[t]; add('カード ' + t, 284, tx(T.b)); add('カード ' + t, 252, tx(T.q.ok)); if (T.fig) add('カード ' + t, 260, tx(T.fig.say(T.fig.k === 'bars' ? T.fig.xs[T.fig.i] : T.fig.x0)) + tx(T.fig.cap)); } for (const a in BANK.memo) BANK.memo[a].forEach(m => add('メモ ' + a, 242, tx(m)));
    const bad = await p.evaluate(L => { const d = document.createElement('div'); d.style.cssText = 'font-size:16px;font-weight:700;position:absolute'; document.body.append(d); const r = []; for (const [id, w, h] of L) { d.style.width = w + 'px'; d.innerHTML = h; if (d.scrollWidth > w + 1) r.push(`${id}: ${d.scrollWidth}px > ${w}px　${d.textContent.slice(0, 60)}`); } d.remove(); return [...new Set(r)]; }, L);
    console.log(`   文字の幅を見た数 ${L.length}`); assert.deepEqual(bad.slice(0, 30), []); await done(p);
  },
};
(async () => {
  const sv = require('http').createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(require('fs').readFileSync(PAGE)); }); await new Promise(r => sv.listen(0, '127.0.0.1', r)); URL_ = `http://127.0.0.1:${sv.address().port}/`;
  browser = await chromium.launch(); const only = process.argv[2], ks = Object.keys(tests).filter(k => !only || k.includes(only)); let bad = 0, i = 0;
  await Promise.all([1, 2, 3, 4].map(async () => { while (i < ks.length) { const k = ks[i++]; try { await tests[k](); console.log('○', k); } catch (e) { bad++; console.log('×', k, '\n  ', String(e.stack || e).split('\n').filter(x => !/node_modules|node:/.test(x)).slice(0, 9).join('\n   ')); } } }));
  await browser.close(); process.exit(bad ? 1 : 0);
})();
