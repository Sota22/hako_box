// 実力・復習・占領・出題の検査。 node toukei-jin/test/core.js
const assert = require('assert'), load = require('./load');
const X = load(['suitei1']), { Core, bank, BANK, AREAS } = X;
// ほかの領地は仮の問題で埋める
const PUB = ['kentei4', 'katei0', 'katei1', 'katei2', 'tahen2', 'tahen0', 'tahen3'];
const ng = [['a', ''], ['b', ''], ['c', ''], ['d', ''], ['e', '']];
for (const a of PUB) bank({ area: a, s: [1, 1, 1, 1, 2, 2, 2, 2, 2].map((lv, i) => ({ id: `${a}-s${i + 1}`, lv, q: 'q', ok: 'o', ng, h: ['', ''], ex: '' })),
  j: [2, 2, 2, 2, 3, 3].map((lv, i) => ({ id: `${a}-j${i + 1}`, lv, name: 'n', q: 'q', ok: 'o', ng, h: ['', '', ''], ex: '', steps: [1, 2, 3].map(() => ({ q: 'q', ok: 'o', ng, h: ['', '', ''], ex: '', log: '' })) })) });
for (const a in AREAS) if (AREAS[a].base) bank({ area: a, s: [1, 2].map(lv => ({ id: `${a}-s${lv}`, lv, q: 'q', ok: 'o', ng, h: ['', ''], ex: '' })) });
const A = 'katei0', DAY = 864e5, T0 = new Date(2027, 0, 4, 12).getTime();
let seq = 0; const ev = (d, o, min = 0) => ({ i: 'x' + String(seq++).padStart(5, '0'), t: T0 + d * DAY + min * 6e4 + seq, ...o });
const S = (q, r = 1, h = 0, p = 'a') => ({ y: 's', q, v: 0, r, h, p });
const J = (q, rs = [1, 1, 1], h = 0, w = 1, cap = 1) => ({ y: 'j', q, v: 0, rs, h, w, cap });
const at = (evs, d) => Core.replay(evs, T0 + d * DAY + 36e5);
const st = (evs, d) => Core.statusOf(at(evs, d), A);
const tests = {
  '日の区切りは午前4時'() {
    const d = (h, day = 5) => Core.dayOf(new Date(2027, 0, day, h, 30).getTime());
    assert.equal(d(3, 6), d(23, 5)); assert.equal(d(4, 6), d(23, 5) + 1); assert.equal(Core.dayOf(new Date(2027, 2, 1, 12)) - Core.dayOf(new Date(2027, 1, 28, 12)), 1);
  },
  '占領の条件'() {
    const own = o => at([ev(0, o)], 0).areas[A].own;
    assert.equal(own(J(A + '-j1')), true); assert.equal(own(J(A + '-j1', [1, 0, 1])), true, 'ミス1手までは占領');
    assert.equal(own(J(A + '-j1', [0, 0, 1])), false); assert.equal(own(J(A + '-j1', [1, 1, 1], 1)), false, 'ヒント');
    assert.equal(own(J(A + '-j1', [1, 1, 1], 0, 0)), false, '言葉を思い出せない'); assert.equal(own(J(A + '-j1', [1, 1, 1], 0, 1, 0)), false, '目盛りが足りない');
    assert.equal(own(J(A + '-j1', [0])), false, '通しで不正解'); assert.equal(own(J(A + '-j1', [1])), true);
  },
  '復習の間隔 1→3→7→16→35、ヒントは据え置き、不正解は1段階戻る'() {
    const e = [ev(0, J(A + '-j1'))]; let d = 0;
    for (const gap of [1, 3, 7, 16, 35, 35]) { assert.equal(st(e, d + gap - 1), 'mine'); assert.equal(st(e, d + gap), 'warn', `${gap}日後`); d += gap; e.push(ev(d, S(A + '-s5', 1, 0, 'd'))); }
    const f = [ev(0, J(A + '-j1')), ev(1, S(A + '-s5')), ev(4, S(A + '-s6'))];           // 次は7日後
    assert.equal(at([...f, ev(11, S(A + '-s7', 1, 1))], 11).areas[A].due - Core.dayOf(T0), 18, 'ヒントは7日のまま');
    assert.equal(at([...f, ev(11, S(A + '-s7', 0))], 11).areas[A].due - Core.dayOf(T0), 14, '不正解は3日へ');
    assert.equal(at([...f, ev(11, S(A + '-s1', 1))], 11).areas[A].due - Core.dayOf(T0), 11, '基礎の問題では守れない');
    assert.equal(at([...f, ev(6, S(A + '-s7', 1))], 6).areas[A].due - Core.dayOf(T0), 11, '早く解いても進まない');
  },
  '奪われるまでの猶予と、2問で戻る'() {
    const e = [ev(0, J(A + '-j1'))];
    assert.equal(st(e, 7), 'warn'); assert.equal(st(e, 8), 'lost');
    assert.equal(st([...e, ev(9, S(A + '-s5'))], 9), 'lost'); assert.equal(st([...e, ev(9, S(A + '-s5')), ev(10, S(A + '-s6'))], 10), 'mine');
    assert.equal(st([...e, ev(9, S(A + '-s5')), ev(9, S(A + '-s6', 0))], 9), 'lost');
  },
  '基礎だけでは目盛りは半分まで'() {
    const e = []; for (let d = 0; d < 20; d++) for (const i of [1, 2, 3, 4]) e.push(ev(d, S(`${A}-s${i}`)));
    assert.equal(Math.round(at(e, 20).areas[A].g), 50);
    for (let d = 20; d < 24; d++) for (const i of [5, 6, 7, 8]) e.push(ev(d, S(`${A}-s${i}`)));
    assert.equal(at(e, 24).areas[A].g, 100);
  },
  '同じ日に同じ問題をくり返しても、目盛りは増えない'() {
    const a = at([ev(0, S(A + '-s5'))], 0).areas[A].g, b = at([ev(0, S(A + '-s5')), ev(0, S(A + '-s5'))], 0).areas[A].g; assert.ok(a > 0); assert.equal(a, b);
  },
  'ヒントで正解した問題は、3日後にもう一度出る'() {
    const e = [ev(0, S(A + '-s5', 1, 1))]; assert.ok(!at(e, 2).rev[A + '-s5'] || at(e, 2).rev[A + '-s5'] > at(e, 2).day); assert.ok(at(e, 3).rev[A + '-s5'] <= at(e, 3).day); assert.ok(!at([...e, ev(3, S(A + '-s5'))], 3).rev[A + '-s5']);
  },
  'じっくりをヒントで解いた題は、守りは据え置きで、3日後にもう一度出る'() {
    const t = [ev(0, J(A + '-j1')), ev(1, J(A + '-j2', [1, 1, 1], 0, 1, 0))], a0 = at(t, 1).areas[A]; assert.equal(a0.iv, 1);
    const e = [...t, ev(4, J(A + '-j3', [1, 1, 1], 1, 1, 0))], s = at(e, 4); assert.equal(s.areas[A].iv, 1); assert.equal(s.redo[A + '-j3'].due, s.day + 3);
    assert.equal(Core.pickJ(at(e, 7), Math.random).id, A + '-j3'); assert.ok(!at([...e, ev(7, J(A + '-j3', [1, 1, 1], 0, 1, 0))], 7).redo[A + '-j3']);
  },
  '通しで間違えた直後の見直しで全部合っても、翌日にもう一度出る'() { const q = A + '-j1', e = [ev(0, J(q, [0], 0, 1, 0)), ev(0, { ...J(q, [1, 1, 1], 0, 1, 0), only: [0, 1, 2] })]; assert.ok(at(e, 0).redo[q]); assert.equal(Core.pickJ(at(e, 1), Math.random).id, q); },
  '同じ所ばかり出ない: 1局で同じ領地は3問まで、今日の問題は今日は出さない'() {
    for (let k = 0; k < 20; k++) { const e = [], seen = new Set(); for (let g = 0; g < 6; g++) { const by = {}; for (const c of Core.pickS(at(e, 0), Math.random)) { const a = BANK.items[c.id].a; by[a] = (by[a] || 0) + 1; assert.ok(!seen.has(c.id), '今日2回目: ' + c.id); seen.add(c.id); e.push(ev(0, S(c.id, k % 2), 60 + e.length)); } assert.ok(Math.max(...Object.values(by)) <= 3, JSON.stringify(by)); } }
    const q = Core.pickJ(at([ev(0, J(A + '-j1', [1, 1, 1], 0, 1, 0))], 0), Math.random), a0 = Core.targets(at([], 0), true)[0], r = Core.pickJ(at([ev(0, J(a0 + '-j1', [1, 1, 1], 0, 1, 0))], 0), Math.random); assert.ok(q); assert.notEqual(BANK.items[r.id].a, a0, '今日じっくりを解いた領地の次は、別の領地');
  },
  '占領に失敗した日は別の領地へ。領地を選べばすぐ挑み直せて、翌日はまた挑戦になる'() {
    const full = []; for (let d = 0; d < 9; d++) for (let i = 1; i < 10; i++) full.push(ev(d, S(`${A}-s${i}`, 1), i)); const f = [...full, ev(9, J(A + '-j1', [0, 0, 0], 0, 1, 1))];
    assert.equal(Core.aimJ(at(full, 9)).a, A); assert.equal(Core.aimJ(at(full, 9)).cap, true);
    assert.notEqual(Core.aimJ(at(f, 9)).a, A); assert.equal(Core.pickJ(at(f, 9), Math.random, A).cap, true); const n = Core.aimJ(at(f, 10)); assert.equal(n.a, A); assert.equal(n.cap, true);
  },
  '持ち帰り中の題は、じっくりに出ない'() { const q = A + '-j1', e = [ev(0, J(q, [1, 0, 1], 0, 1, 0)), ev(1, { y: 'k', q, v: 0, ses: {} })]; for (let n = 0; n < 60; n++) assert.notEqual(Core.pickJ(at(e, 1), Math.random, A).id, q); },
  '「わからない」は不正解より下がらず、ヒントつきの正解は伸びが小さい'() {
    const th = (r, h = 0) => at([ev(0, S(A + '-s5', r, h))], 0).areas[A].th, z = at([], 0).areas[A].th;
    assert.ok(th(0) < th(2) && th(2) < z); assert.ok(z < th(1, 1) && th(1, 1) < th(1));
  },
  'さくっとの構成'() {
    const e = ['katei0', 'katei1', 'katei2', 'tahen2'].map(a => ev(0, { ...J(a + '-j1'), q: a + '-j1' }));
    e.push(ev(0, S('kentei4-s5', 0)), ev(0, S('kentei4-s6', 0)), ev(0, { y: 'w', k: '尤度', r: 0 }));
    for (let n = 0; n < 200; n++) {
      const P = Core.pickS(at(e, 2), Math.random); assert.equal(P.length, 5); assert.equal(new Set(P.map(c => c.id || c.w)).size, 5, '重複なし');
      const c = k => P.filter(x => x.p === k).length; assert.equal(c('d'), 2); assert.ok(c('r') === 1); assert.ok(c('a') >= 2);
      P.filter(x => x.p === 'd').forEach(x => assert.ok(BANK.items[x.id].lv >= 2));
    }
    const P = Core.pickS(at([], 0), Math.random); assert.equal(P.length, 5); assert.ok(P.every(c => c.p === 'a'));
    const Q = Core.pickS(at(e, 2), Math.random, 'tahen0'); assert.ok(Q.filter(c => BANK.items[c.id]?.a === 'tahen0').length >= 4, '領地を選んだとき');
  },
  '土台の抜けを先に1問'() {
    const e = [ev(0, S('bunpu0-s1', 0, 0, 't')), ev(0, { y: 't' })];
    const P = Core.pickS(at(e, 1), Math.random); assert.equal(P.filter(c => BANK.items[c.id]?.a === 'bunpu0').length, 1);
  },
  'じっくりの選び方'() {
    const g = []; for (let d = 0; d < 9; d++) for (const i of [1, 2, 3, 4, 5, 6, 7]) g.push(ev(d, S(`${A}-s${i}`)));
    let p = Core.pickJ(at(g, 9), Math.random); assert.equal(BANK.items[p.id].a, A); assert.equal(p.cap, true); assert.equal(p.mode, 'step');
    const f = [...g, ev(9, J(A + '-j1', [0, 0, 0]))]; for (let n = 0; n < 50; n++) assert.notEqual(Core.pickJ(at(f, 9), Math.random, A).id, A + '-j1', '失敗した題は続けて出さない');
    p = Core.pickJ(at([], 0), Math.random); assert.equal(BANK.items[p.id].a, 'suitei1'); assert.equal(p.cap, false);
    const all = [1, 2, 3, 4, 5, 6].map(i => ev(0, J(`${A}-j${i}`, [1, 1, 1], 0, 1, 0))); assert.equal(Core.pickJ(at(all, 3), Math.random, A).mode, 'whole', '全手正解した型は通しで');
  },
  '間違えた手だけを復習に出す'() {
    const e = [ev(0, J('suitei1-j2', [1, 0, 1, 1], 0, 1, 0))]; const p = Core.pickJ(at(e, 1), Math.random);
    assert.equal(p.id, 'suitei1-j2'); assert.deepEqual([...p.only], [1]); assert.notEqual(Core.pickJ(at(e, 0), Math.random).only?.length, 1, '当日は出さない');
  },
  '準1級の問題が加わった土台でも、腕試しと土台の確認には2級の問題だけを使う'() {
    const Y = load(['suitei1']), a = 'kakuritsu2'; Y.bank({ area: a, s: [1, 2, 1, 2, 2, 2].map((lv, i) => ({ id: `${a}-s${i + 1}`, lv, q: 'q', ok: 'o', ng, h: ['', ''], ex: '' })), j: [2, 2].map((lv, i) => ({ id: `${a}-j${i + 1}`, lv, name: 'n', q: 'q', ok: 'o', ng, h: ['', '', ''], ex: '' })) });
    assert.ok(Y.Core.open(a)); const s = Y.Core.replay([], T0); for (let n = 0; n < 60; n++) for (const c of Y.Core.pickTest(s, Math.random)) if (c.id.startsWith(a)) assert.match(c.id, /-s[12]$/);
  },
  '腕試しは土台5問と入口5問'() {
    const P = Core.pickTest(at([], 0), Math.random); assert.equal(P.length, 10); assert.equal(P.filter(c => AREAS[BANK.items[c.id].a].base).length, 5); assert.equal(new Set(P.map(c => c.id)).size, 10);
  },
  'ボスは地方の半分以上で開く'() {
    bank({ area: A, b: [1, 2].map(i => ({ id: 'boss-katei-' + i, lv: 3, name: 'n', q: 'q', ok: 'o', ng, h: [], ex: '', steps: [] })) });
    const e = [ev(0, J('katei0-j1'))]; assert.equal(Core.bossOpen(at(e, 0), 'katei'), false); e.push(ev(0, J('katei1-j1'))); assert.equal(Core.bossOpen(at(e, 0), 'katei'), true);
    assert.equal(Core.bossOpen(at([], 0), 'model'), false); e.push(ev(0, { y: 'b', q: 'boss-katei-1', v: 0, r: 1, sp: 1 })); assert.ok(!at(e, 0).castles.katei, '一手ずつでは城は建たない');
    e.push(ev(0, { y: 'b', q: 'boss-katei-1', v: 0, r: 1, sp: 0 })); assert.ok(at(e, 0).castles.katei);
  },
  '合わせる順番で結果が変わらない'() {
    const e = [ev(0, J(A + '-j1')), ev(1, S(A + '-s5')), ev(1, S('suitei1-s1', 0)), ev(4, S(A + '-s6')), ev(5, { y: 'w', k: '尤度', r: 1 })], x = e.filter((_, i) => i % 2), y = e.filter((_, i) => !(i % 2));
    const j = s => JSON.stringify(s); assert.equal(j(at(Core.mergeEv(x, y), 6)), j(at(Core.mergeEv(y, x), 6))); assert.equal(Core.mergeEv(e, e).length, e.length); assert.equal(j(at(Core.mergeEv(x, y), 6)), j(at(e, 6)));
  },
  '空の記録、知らない問題、壊れた記録でも動く'() {
    const s = at([ev(0, S('nai-s1')), ev(0, J('nai-j1')), ev(0, { y: '??' }), null, {}, ev(0, { y: 'j', q: 'suitei1-j1' })], 1); assert.ok(Core.rankOf(s).name); assert.equal(Core.pickS(s, Math.random).length, 5); assert.ok(Core.pickJ(s, Math.random));
  },
  '持ち帰り'() {
    const k = ev(0, { y: 'k', q: 'suitei1-j1', v: 1 }); assert.equal(Object.keys(at([k], 0).holds).length, 1); assert.equal(Object.keys(at([k, ev(1, { y: 'u', k: k.i })], 1).holds).length, 0); assert.equal(at([k], 0).areas.suitei1.th, at([], 0).areas.suitei1.th);
  },
  '仮想の受験者を60日遊ばせる'() {
    const sig = x => 1 / (1 + Math.exp(-x)), D = { 1: -1, 2: 0.2, 3: 1.1 }; let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const out = [];
    for (const th of [-0.6, 0.4, 1.6]) {
      const e = []; let ok = 0, n = 0, jump = 0, last = null;
      const ans = (lv, g = .25) => rnd() < g + (1 - g) * sig(th + Math.min(1, e.length / 400) - D[lv]) ? 1 : rnd() < .3 ? 2 : 0;
      Core.pickTest(at([], 0), rnd).forEach((c, i) => e.push(ev(0, S(c.id, ans(BANK.items[c.id].lv), 0, 't'), i))); e.push(ev(0, { y: 't' }, 11));
      for (let d = 0; d < 60; d++) for (let g = 0; g < 4; g++) {
        const s = at(e, d);
        if (g < 3) for (const [i, c] of Core.pickS(s, rnd).entries()) { const r = c.w ? 1 : ans(BANK.items[c.id].lv); if (!c.w) { n++; ok += r === 1; } e.push(ev(d, c.w ? { y: 'w', k: c.w, r } : S(c.id, r, 0, c.p), 60 + g * 20 + i)); }
        else { const c = Core.pickJ(s, rnd), lv = BANK.items[c.id].lv, k = c.only ? c.only.length : 3; e.push(ev(d, { ...J(c.id, Array.from({ length: c.mode === 'whole' ? 1 : k }, () => ans(lv, .3)), 0, 1, c.cap ? 1 : 0), only: c.only }, 120)); }
        const r = Core.rankOf(at(e, d)).lv; if (last !== null) jump = Math.max(jump, Math.abs(r - last)); last = r;
      }
      const s = at(e, 60), c = { 実力: th, 正解率: +(ok / n).toFixed(2), 領地: PUB.concat('suitei1').filter(a => s.areas[a].own).length, 棋力: Core.rankOf(s).name, 上限: Core.rankOf(s).cap, 一局の最大変化: jump }; out.push(c);
      assert.ok(jump <= 1, '段級位が1局で動きすぎる');
    }
    console.table(out); assert.ok(out[1].正解率 > .65 && out[1].正解率 < .88); assert.ok(out[2].領地 >= out[0].領地);
  },
};
let bad = 0; for (const k in tests) try { tests[k](); console.log('○', k); } catch (e) { bad++; console.log('×', k, '\n  ', (e.stack || e).toString().split('\n').slice(0, 4).join('\n   ')); }
process.exit(bad ? 1 : 0);
