// 記録の保存。まず端末（localStorage）へ書き、アカウントの保存領域（db）が使えれば、そこにも写す。
// 端末ごとに自分の文書だけを書くので、2台で遊んでも互いの記録を消さない。
function makeStore({ ls, claude, now = Date.now, delay = 1500 }) {
  const PER = 150, HEAVY = 50;                           // 1文書に150件まで。手書きを含む持ち帰り（1件約4万字まで）は50件分と数え、3件までにする。256KiB を超えないため
  const mem = {};                                         // 端末に書けないときの控え
  const rd = (k, d) => { try { const s = ls.getItem(k); return s ? JSON.parse(s) : d; } catch { return d; } };
  const wr = (k, v) => { try { ls.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
  const rm = k => { try { ls.removeItem(k); } catch { /* 使えない環境では何もしない */ } };
  const canon = x => JSON.stringify(x, (_, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort((a, b) => (a[0] < b[0] ? -1 : 1))) : v));
  let ev = Core.mergeEv(rd('tj.ev', [])), dev = rd('tj.dev'), cnt = 0, hooks = [], state = 'local', col = null, off = null, ready = false, busy = false, again = false, timer = 0, sent = {}, joining = false, dead = false, retry = 0;
  // 記録が消えたり書けなかったりした端末は、別の端末として書き始める。古い文書を上書きしないため
  if (!dev || !ev.length) { dev = Math.random().toString(36).slice(2, 8).padEnd(6, '0'); wr('tj.dev', dev); }
  const mine = e => e.i.startsWith(dev + ':');

  function save() {
    ev = Core.mergeEv(rd('tj.ev', []), ev);              // 別のタブが書いた分も残す
    const done = new Set(ev.filter(e => e.y === 'u').map(e => e.k));
    ev = ev.map(e => (e.y === 'k' && e.ink && done.has(e.i) ? { ...e, ink: undefined, ses: undefined } : e));
    if (!wr('tj.ev', ev)) { rm('tj.dev'); rm('tj.ev'); wr('tj.ev', ev.map(e => ({ ...e, ink: undefined }))) || rm('tj.ev'); }
  }
  const tell = () => hooks.forEach(f => f());
  function add(e) {
    const t = now(), x = { i: `${dev}:${t.toString(36)}${(cnt++ % 1296).toString(36).padStart(2, '0')}${Math.random().toString(36).slice(2, 4)}`, t, ...e };
    ev.push(x); save(); soon(); return x;
  }
  const soon = ms => { clearTimeout(timer); timer = setTimeout(push, ms === undefined ? delay : ms); if (timer.unref) timer.unref(); };

  async function put(id, body) {
    for (let n = 0; ; n++) try { await col.doc(id).set({ ev: body }); return; } catch (e) { if (n || e.code !== 'unavailable') throw e; await new Promise(r => setTimeout(r, 300 + Math.random() * 900)); }
  }
  async function push() {
    if (!col || !ready) return;
    if (busy) { again = true; return; }
    busy = true;
    try {
      do {
        again = false;
        const m = ev.filter(mine).map(e => JSON.parse(JSON.stringify(e)));
        const packs = []; let w = PER;
        for (const e of m) { const k = e.y === 'k' ? HEAVY : 1; if (w + k > PER) { packs.push([]); w = 0; } packs[packs.length - 1].push(e); w += k; }
        let fail = null;
        for (let n = 0; n < packs.length; n++) {
          const id = dev + '-' + n, sig = canon(packs[n]);
          if (sent[id] === sig) continue;
          // 1つの文書が断られても、残りは送る。つながらないときと、許可がなくなったときは、そこでやめる
          try { await put(id, packs[n]); sent[id] = sig; } catch (e) { fail = e || {}; if (['unavailable', 'revoked', 'not_granted'].includes(fail.code)) throw fail; }
        }
        if (fail) throw fail;
      } while (again);
      set('ok');
    } catch (e) {
      if (gone(e)) { stop(); set('local'); } else { set('wait'); soon(6e4); }
    } finally { busy = false; }
  }
  const set = s => { if (s !== state) { state = s; tell(); } };
  const stop = () => { if (off) off(); off = null; col = null; ready = false; };
  // 許可がなくなったときだけ、つなぐのをやめる。ほかの失敗は、時間をおいてやり直す
  const gone = e => (dead = !!e && (e.code === 'revoked' || e.code === 'not_granted'));
  const lost = e => { stop(); if (gone(e)) return set('local'); set('wait'); clearTimeout(retry); retry = setTimeout(connect, 6e4); if (retry.unref) retry.unref(); };

  async function connect() {
    if (col || joining || dead || !claude || !claude.use) return;
    joining = true; clearTimeout(retry);
    try {
      const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
      const id = db && user && await user.id();
      if (!id) return set('local');                        // この画面では使えない。次に画面へ戻ったときに、もう一度だけ確かめる
      set('wait');
      col = db.collection('data/users/' + id);
      off = col.onSnapshot(snap => {
        const got = [];
        for (const d of snap.docs) { const r = (d.data() || {}).ev; if (!Array.isArray(r)) continue; const l = JSON.parse(JSON.stringify(r)); /* 届いた物は凍結されているので写す */ got.push(l); if (!d.metadata || !d.metadata.hasPendingWrites) sent[d.id] = canon(l); }
        const all = Core.mergeEv(...got, ev), more = all.length > ev.length;
        ev = all; if (more) { save(); tell(); }
        if (!snap.metadata.fromCache) { ready = true; push(); }
      }, lost);
    } catch (e) { lost(e); } finally { joining = false; }
  }
  // 画面に戻ったときや、電波が戻ったときに呼ぶ。隠れるときは、待たずに書く
  const wake = () => { if (!col) connect(); else soon(0); };
  return { add, connect, wake, flush: push, on: f => hooks.push(f), get ev() { return ev; }, get state() { return state; }, get dev() { return dev; }, get: k => (k in mem ? JSON.parse(mem[k]) : rd('tj.' + k, null)), put: (k, v) => { delete mem[k]; if (v === null) rm('tj.' + k); else if (!wr('tj.' + k, v)) mem[k] = JSON.stringify(v); } };
}
