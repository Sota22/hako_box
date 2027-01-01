// 記録の保存。まず端末（localStorage）へ書き、アカウントの保存領域（db）が使えれば、そこにも写す。
// 端末ごとに自分の文書だけを書くので、2台で遊んでも互いの記録を消さない。
function makeStore({ ls, claude, now = Date.now, delay = 1500 }) {
  const PER = 150;
  const rd = (k, d) => { try { const s = ls.getItem(k); return s ? JSON.parse(s) : d; } catch { return d; } };
  const wr = (k, v) => { try { ls.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
  const rm = k => { try { ls.removeItem(k); } catch { /* 使えない環境では何もしない */ } };
  const canon = x => JSON.stringify(x, (_, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort((a, b) => (a[0] < b[0] ? -1 : 1))) : v));
  let ev = Core.mergeEv(rd('tj.ev', [])), dev = rd('tj.dev'), cnt = 0, hooks = [], state = 'local', col = null, off = null, ready = false, busy = false, again = false, timer = 0, sent = {};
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
        for (let n = 0; n * PER < m.length; n++) {
          const id = dev + '-' + n, body = m.slice(n * PER, (n + 1) * PER), sig = canon(body);
          if (sent[id] === sig) continue;
          await put(id, body); sent[id] = sig;
        }
      } while (again);
      set('ok');
    } catch (e) {
      if (e && (e.code === 'revoked' || e.code === 'not_granted')) { stop(); set('local'); } else { set('wait'); soon(6e4); }
    } finally { busy = false; }
  }
  const set = s => { if (s !== state) { state = s; tell(); } };
  const stop = () => { if (off) off(); off = null; col = null; ready = false; };

  async function connect() {
    if (col || !claude || !claude.use) return;
    try {
      const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
      const id = db && user && await user.id();
      if (!id || col) return;
      set('wait');
      col = db.collection('data/users/' + id);
      off = col.onSnapshot(snap => {
        const got = [];
        for (const d of snap.docs) { const l = (d.data() || {}).ev; if (!Array.isArray(l)) continue; got.push(l); if (!d.metadata || !d.metadata.hasPendingWrites) sent[d.id] = canon(l); }
        const all = Core.mergeEv(...got, ev), more = all.length > ev.length;
        ev = all; if (more) { save(); tell(); }
        if (!snap.metadata.fromCache) { ready = true; push(); }
      }, e => { stop(); set(e && e.code === 'unavailable' ? 'wait' : 'local'); });
    } catch { stop(); set('local'); }
  }
  // 画面に戻ったときや、電波が戻ったときに呼ぶ。隠れるときは、待たずに書く
  const wake = () => { if (!col && state === 'wait') connect(); else soon(0); };
  return { add, connect, wake, flush: push, on: f => hooks.push(f), get ev() { return ev; }, get state() { return state; }, get dev() { return dev; }, get: k => rd('tj.' + k, null), put: (k, v) => (v === null ? rm('tj.' + k) : wr('tj.' + k, v)) };
}
