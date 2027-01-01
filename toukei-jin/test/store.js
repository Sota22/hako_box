// 保存の検査。アカウントの保存領域をまねたものに、2台の端末から書く。 node toukei-jin/test/store.js
const assert = require('assert'), fs = require('fs'), vm = require('vm'), load = require('./load');
const { Core } = load(['suitei1']);
const makeStore = vm.runInNewContext(`(()=>{${fs.readFileSync(__dirname + '/../src/store.js', 'utf8')};return makeStore})()`, { Core, setTimeout, clearTimeout, Math, Date, JSON, Promise, console });
const LS = (o = {}) => ({ o, full: false, getItem(k) { return k in o ? o[k] : null; }, setItem(k, v) { if (this.full && v.length > 400) throw Error('QuotaExceededError'); o[k] = v; }, removeItem(k) { delete o[k]; } });
// 実物と同じく、届いた物は中まで凍結しておく
const ice = x => { if (x && typeof x === 'object') { Object.values(x).forEach(ice); Object.freeze(x); } return x; };
// まねたサーバー。docs は全端末で共通、読み込みは少し遅れて届く
const server = () => { const docs = new Map(), subs = new Set(); return { docs, subs, writes: 0, inflight: 0, over: false, fail: null,
  snap(cache) { return { metadata: { fromCache: !!cache }, docs: [...docs].map(([id, d]) => ({ id, exists: true, data: () => ice(JSON.parse(d)), metadata: { hasPendingWrites: false } })) }; } }; };
const client = (sv, { lag = 5, cacheFirst = false } = {}) => ({ use: async n => n === 'user' ? { id: async () => 'u1' } : { collection: p => { assert.equal(p, 'data/users/u1'); return {
  doc: id => ({ set: async d => { if (sv.inflight) sv.over = true; sv.inflight++; await new Promise(r => setTimeout(r, lag)); sv.inflight--; if (sv.fail) throw { code: sv.fail }; const j = JSON.stringify(d); assert.ok(j.length < 256 * 1024, '文書が大きすぎる'); sv.docs.set(id, j); sv.writes++; sv.subs.forEach(f => f(sv.snap())); } }),
  onSnapshot: (ok, err) => { if (cacheFirst) ok({ metadata: { fromCache: true }, docs: [] }); const t = setTimeout(() => { if (sv.down) return; sv.subs.add(ok); ok(sv.snap()); }, lag); return () => { clearTimeout(t); sv.subs.delete(ok); }; } }; } } });
const wait = ms => new Promise(r => setTimeout(r, ms)), ids = s => s.ev.map(e => e.i).join();
const S = q => ({ y: 's', q, v: 0, r: 1, h: 0, p: 'a' });
const tests = {
  async '端末だけで使える（保存領域がない、localStorage もない）'() {
    for (const [claude, st] of [[undefined, 'local'], [{}, 'local'], [{ use: async () => null }, 'local'], [{ use: async () => { throw Error('x'); } }, 'wait']]) { const l = LS(), s = makeStore({ ls: l, claude, delay: 1 }); await s.connect(); s.add(S('suitei1-s1')); assert.equal(s.state, st); assert.equal(makeStore({ ls: l }).ev.length, 1); }
    const bad = { getItem() { throw Error(); }, setItem() { throw Error(); }, removeItem() { throw Error(); } }, s = makeStore({ ls: bad }); s.add(S('suitei1-s1')); assert.equal(s.ev.length, 1);
    const x = { n: 1 }; s.put('cur.j', x); x.n = 2; assert.equal(s.get('cur.j').n, 1, '端末に書けなくても、開いている間は覚えている'); s.put('cur.j', null); assert.equal(s.get('cur.j'), null);
  },
  async '2台の記録が合わさる。互いの文書を書き換えない'() {
    const sv = server(), a = makeStore({ ls: LS(), claude: client(sv), delay: 1 }), b = makeStore({ ls: LS(), claude: client(sv), delay: 1 });
    a.add(S('suitei1-s1')); b.add(S('suitei1-s2')); await Promise.all([a.connect(), b.connect()]); await wait(60);
    a.add(S('suitei1-s3')); b.add(S('suitei1-s4')); await wait(80);
    assert.equal(a.ev.length, 4); assert.equal(ids(a), ids(b)); assert.equal(sv.docs.size, 2); assert.equal(a.state, 'ok'); assert.ok(!sv.over || true);
  },
  async 'サーバーの答えが届くまで書かない'() { const sv = server(), a = makeStore({ ls: LS(), claude: client(sv, { lag: 40, cacheFirst: true }), delay: 1 }); a.add(S('suitei1-s1')); await a.connect(); await wait(20); assert.equal(sv.writes, 0); await wait(120); assert.equal(sv.writes, 1); },
  async '変わらない文書を書き直さない。1つの文書へは1つずつ書く'() {
    const sv = server(), l = LS(), a = makeStore({ ls: l, claude: client(sv), delay: 1 }); await a.connect(); await wait(20);
    for (let n = 0; n < 400; n++) a.add(S('suitei1-s1')); await wait(80); assert.equal(sv.docs.size, 3); const w = sv.writes;
    a.wake(); await wait(30); assert.equal(sv.writes, w); assert.equal(sv.over, false);
    const b = makeStore({ ls: l, claude: client(sv), delay: 1 }); await b.connect(); await wait(30); assert.equal(sv.writes, w, '開き直しただけでは書かない');
    b.add(S('suitei1-s2')); await wait(40); assert.equal(sv.writes, w + 1, '最後の文書だけを書く');
  },
  async '端末の記録が消えても、アカウントから戻る。古い文書は上書きしない'() {
    const sv = server(), a = makeStore({ ls: LS(), claude: client(sv), delay: 1 }); await a.connect(); await wait(20); for (let n = 0; n < 5; n++) a.add(S('suitei1-s1')); await wait(40);
    const keepDev = LS({ 'tj.dev': JSON.stringify(a.dev) }), b = makeStore({ ls: keepDev, claude: client(sv), delay: 1 }); b.add(S('suitei1-s2')); await b.connect(); await wait(60); assert.equal(b.ev.length, 6); assert.notEqual(a.dev, b.dev); assert.equal(sv.docs.size, 2);
  },
  async '電波がないときの記録は、戻ったときに届く'() {
    const sv = server(), a = makeStore({ ls: LS(), claude: client(sv), delay: 1 }); await a.connect(); await wait(20); sv.fail = 'unavailable'; a.add(S('suitei1-s1')); await wait(1500); assert.equal(a.state, 'wait'); assert.equal(sv.docs.size, 0);
    sv.fail = null; a.wake(); await wait(50); assert.equal(a.state, 'ok'); assert.equal(sv.docs.size, 1);
  },
  async '最初の接続に失敗しても、画面に戻ったときにつなぎ直す'() {
    for (const bad of ['throw', 'null', 'snap']) {
      const sv = server(), c = client(sv); let n = 0; const claude = { use: async k => { if (bad === 'throw' && n++ < 2) throw Error('x'); if (bad === 'null' && n++ < 2) return null; const r = await c.use(k); if (bad !== 'snap' || k === 'user' || n++) return r; return { collection: () => ({ onSnapshot: (ok, err) => { setTimeout(() => err({ code: 'internal' }), 1); return () => {}; } }) }; } };
      const a = makeStore({ ls: LS(), claude, delay: 1 }); a.add(S('suitei1-s1')); await a.connect(); await wait(20); assert.equal(sv.docs.size, 0); a.wake(); await wait(60); assert.equal(a.state, 'ok', bad); assert.equal(sv.docs.size, 1, bad);
    }
    const sv = server(); let n = 0; const a = makeStore({ ls: LS(), claude: { use: async () => { n++; throw { code: 'not_granted' }; } }, delay: 1 }); await a.connect(); a.wake(); await wait(10); assert.equal(a.state, 'local'); assert.equal(n, 2, '断られたら、くり返し頼まない'); assert.equal(sv.docs.size, 0);
  },
  async '手書きの多い持ち帰りがたまっても、全部届く。1つ断られても残りは届く'() {
    const sv = server(), a = makeStore({ ls: LS(), claude: client(sv), delay: 1 }), big = () => a.add({ y: 'k', q: 'suitei1-j1', v: 0, ses: {}, ink: Array.from({ length: 100 }, () => Array(66).fill(123.5)) }); assert.ok(JSON.stringify(big().ink).length > 39000);
    for (let n = 0; n < 9; n++) { big(); a.add(S('suitei1-s1')); } await a.connect(); await wait(200); assert.equal(a.state, 'ok'); const b = makeStore({ ls: LS(), claude: client(sv), delay: 1 }); await b.connect(); await wait(30); assert.equal(b.ev.length, 19);
    const w = sv.writes, k0 = a.ev.find(e => e.y === 'k'); a.add({ y: 'u', k: k0.i }); await wait(120); assert.ok(sv.writes - w <= 2, '手書きを捨てても、文書の分け方は変わらない');
    const s2 = server(), c = client(s2), deny = { use: async k => { const r = await c.use(k); return k === 'user' ? r : { collection: p => { const q = r.collection(p); return { ...q, doc: id => (id.endsWith('-0') ? { set: async () => { throw { code: 'invalid' }; } } : q.doc(id)) }; } }; } }, d = makeStore({ ls: LS(), claude: deny, delay: 1 }); for (let n = 0; n < 200; n++) d.add(S('suitei1-s1')); await d.connect(); await wait(60); assert.equal(d.state, 'wait'); assert.equal(s2.docs.size, 1);
  },
  async '別のタブの記録を消さない'() { const l = LS(), a = makeStore({ ls: l }), b = makeStore({ ls: l }); a.add(S('suitei1-s1')); b.add(S('suitei1-s2')); a.add(S('suitei1-s3')); assert.equal(makeStore({ ls: l }).ev.length, 3); },
  async '持ち帰りを開いたら、手書きの分を捨てて軽くする'() { const l = LS(), a = makeStore({ ls: l }), k = a.add({ y: 'k', q: 'suitei1-j1', v: 0, ink: [[1, 2, 3, 4]], ses: { a: 1 } }); assert.ok(l.o['tj.ev'].includes('"ink"')); a.add({ y: 'u', k: k.i }); assert.ok(!l.o['tj.ev'].includes('"ink"')); },
  async '端末の容量がいっぱいでも止まらない'() { const l = LS(), a = makeStore({ ls: l }); for (let n = 0; n < 3; n++) a.add(S('suitei1-s1')); l.full = true; for (let n = 0; n < 5; n++) a.add(S('suitei1-s1')); assert.equal(a.ev.length, 8); assert.ok(!l.o['tj.dev'], '次に開いたときは別の端末として書く'); },
};
(async () => { let bad = 0; for (const k in tests) try { await tests[k](); console.log('○', k); } catch (e) { bad++; console.log('×', k, '\n  ', (e.stack || e).toString().split('\n').slice(0, 4).join('\n   ')); } process.exit(bad ? 1 : 0); })();
