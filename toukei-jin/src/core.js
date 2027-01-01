// 実力・復習・占領・出題の計算。画面にも保存にも依存しない。
// 解答の記録（出来事）を最初から読み直して今の状態を作る。2台の記録は、出来事を合わせるだけでよい。
const Core = (() => {
  const INT = [1, 3, 7, 16, 35], WORD = [3, 10, 30], DIF = { 1: -1, 2: 0.2, 3: 1.1 };
  const sig = x => 1 / (1 + Math.exp(-x)), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  // 日の番号。午前4時で日が変わる
  const dayOf = t => { const d = new Date(+t - 4 * 36e5); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
  const list = (k, a) => Object.values(BANK.items).filter(q => q.k === k && (!a || q.a === a));
  // 土台の領地の s1 と s2 は、2級の確認問題。腕試しと、つまずいたときの土台の確認には、これだけを使う
  const kiso = a => list('s', a).filter(q => /-s[12]$/.test(q.id));
  // 問題が最低限（さくっと5、じっくり2）ある領地だけを公開中とする
  const open = a => list('s', a).length >= 5 && list('j', a).length >= 2;
  const START = a => (AREAS[a].base ? -1 : -1.8);
  const guess = q => (q.num === undefined ? 0.25 : 0);
  const graceOf = A => Math.max(7, INT[A.iv]);

  const mergeEv = (...ls) => { const m = new Map(); for (const l of ls) for (const e of l || []) if (e && e.i && e.t) m.set(e.i, e); return [...m.values()].sort((a, b) => a.t - b.t || (a.i < b.i ? -1 : 1)); };

  function replay(evs, now) {
    const S = { areas: {}, q: {}, rev: {}, words: {}, redo: {}, holds: {}, castles: {}, placed: false, n: 0, day: dayOf(now) };
    for (const a in AREAS) S.areas[a] = { th: START(a), n: 0, g: 0, gb: 0, own: false, lost: false, iv: 0, due: 0, back: 0, fail: null };
    const settle = (A, day) => { if (A.own && day - A.due >= graceOf(A)) { A.own = false; A.lost = true; A.back = 0; } };
    const up = (A, b, g, r, h, k) => {
      const p = g + (1 - g) * sig(A.th - b); let d = k * (A.n < 5 ? 0.9 : A.n < 15 ? 0.55 : 0.32) * ((r === 1 ? 1 : 0) - p);
      if (r === 1 && h) d *= 0.4; if (r === 2) d *= 0.5;
      A.th = clamp(A.th + d, -3, 3.5); A.n++;
    };
    const win = (A, day, ok, hint) => {       // 領地の守りと取り返し。ok は標準以上の問題での正解
      if (A.lost) { if (ok && ++A.back >= 2) { A.lost = false; A.own = true; A.iv = Math.max(0, A.iv - 1); A.due = day + INT[A.iv]; } }
      else if (A.own && day >= A.due) { A.iv = clamp(A.iv + (ok ? (hint ? 0 : 1) : -1), 0, 4); A.due = day + INT[A.iv]; }
    };
    const seen = (e, day, ok, all) => { const q = S.q[e.q] ||= { n: 0, ok: 0, day: 0, last: false, all: false, v: -1, okDay: -1 }; const same = q.okDay === day; q.n++; q.day = day; q.last = ok; q.v = e.v; if (ok) { q.ok++; q.okDay = day; } if (all !== undefined) q.all = all; return same; };

    for (const e of mergeEv(evs)) {
      const day = Math.min(dayOf(e.t), S.day), it = e.q && BANK.items[e.q];
      if (e.y === 't') { S.placed = true; continue; }
      if (e.y === 'w' && e.k) {
        const w = S.words[e.k] ||= { st: 0, due: day };
        if (e.r === 1) { w.st++; if (w.st > WORD.length) delete S.words[e.k]; else w.due = day + WORD[w.st - 1]; } else { w.st = 0; w.due = day; }
        continue;
      }
      if (e.y === 'u') { delete S.holds[e.k]; continue; }
      if (!it) continue;
      const A = S.areas[it.a]; if (!A) continue;
      settle(A, day);
      if (e.y === 's') {
        S.n++;
        const ok = e.r === 1, test = e.p === 't', same = seen(e, day, ok);
        up(A, DIF[it.lv], 0.25, e.r, e.h, test ? 1.3 : 1);
        if (ok && !same && !A.own && !A.lost) {
          const g = (it.lv > 1 ? 13 : 9) * (e.h ? 0.5 : 1), add = it.lv > 1 ? g : Math.min(g, 50 - A.gb);
          if (it.lv < 2) A.gb += add; A.g = Math.min(100, A.g + add);
        }
        if (it.lv > 1) win(A, day, ok, e.h);
        if (ok && e.h) S.rev[e.q] = day + 3; else if (ok) { if (day >= S.rev[e.q]) delete S.rev[e.q]; } else if (!test) S.rev[e.q] = day + 1;
      } else if (e.y === 'j' && Array.isArray(e.rs) && e.rs.length) {
        S.n++;
        const whole = !e.only && e.rs.length === 1, miss = e.rs.filter(r => r !== 1).length, good = whole || e.only ? !miss : miss <= 1, clean = good && !e.h;
        seen(e, day, !miss, e.only ? undefined : !miss && !e.h);
        for (const r of e.rs) up(A, DIF[it.lv] - (whole ? 0 : 0.5), 0.15, r, e.h, whole ? 1.3 : 0.5);
        if (!A.own && !A.lost) A.g = Math.min(100, A.g + (it.lv > 2 ? 35 : 30) * (1 - miss / e.rs.length) * (e.h ? 0.5 : 1) * (e.only ? 0.3 : 1));
        if (e.cap && !A.own && !A.lost) { if (clean && e.w !== 0) { A.own = true; A.iv = 0; A.due = day + 1; A.g = 100; A.fail = null; } else A.fail = e.q; }
        else if (!e.only) win(A, day, good, e.h);
        // 間違えた手は翌日、ヒントで解けた題は3日後にもう一度出す。通しで間違えた直後の見直しで全部合っても、翌日の分は残す
        const idx = whole ? [] : e.rs.map((r, i) => (r === 1 ? -1 : e.only ? e.only[i] : i)).filter(i => i >= 0), old = S.redo[e.q];
        if (miss) S.redo[e.q] = { only: idx, due: day + 1 }; else if (e.h && !e.only) S.redo[e.q] = { only: [], due: day + 3 }; else if (!e.only || !old || old.due <= day) delete S.redo[e.q];
      } else if (e.y === 'b') {
        S.n++; seen(e, day, e.r === 1);
        up(A, 0.8, 0, e.r, e.sp, 1.2);
        if (e.r === 1 && !e.sp) S.castles[AREAS[it.a].region] = day;
        delete S.redo[e.q];
      } else if (e.y === 'k') S.holds[e.i] = e;
    }
    for (const a in S.areas) settle(S.areas[a], S.day);
    return S;
  }

  function statusOf(S, a) {
    const A = S.areas[a];
    if (A.own) return S.day >= A.due ? 'warn' : 'mine';
    if (A.lost) return 'lost';
    if (!open(a)) return 'soon';
    return A.g > 0 ? 'part' : 'none';
  }

  // 段級位: 標準の問題を自力で解ける見込みの、39領地の平均。0.6で初段
  const NAMES = ['10級', '9級', '8級', '7級', '6級', '5級', '4級', '3級', '2級', '1級', '初段', '二段', '三段', '四段', '五段', '六段', '七段', '八段'];
  const LOW = 0.15, STEP = 0.045, lvOf = p => clamp(Math.floor((p - LOW) / STEP + 1e-9), 0, NAMES.length - 1);
  function rankOf(S) {
    const ids = Object.keys(AREAS), mean = f => ids.reduce((s, a) => s + f(a), 0) / ids.length;
    const p = mean(a => sig(S.areas[a].th)), lv = lvOf(p), cap = mean(a => (open(a) ? 0.92 : list('s', a).length ? 0.6 : sig(START(a))));
    return { p, lv, name: NAMES[lv], next: NAMES[lv + 1] || '', prog: clamp((p - LOW) / STEP - lv, 0, 1), cap: NAMES[lvOf(cap)], full: ids.every(open) };
  }

  const pick = (l, rnd) => l[Math.floor(rnd() * l.length)];
  const vOf = (S, id, rnd) => { const n = variants(id), last = S.q[id] ? S.q[id].v : -1; if (n < 2) return 0; let v; do v = Math.floor(rnd() * n); while (v === last); return v; };
  const hit = (S, q) => 0.25 + 0.75 * sig(S.areas[q.a].th - DIF[q.lv]);
  // 正解の見込みが75%に近いものから選ぶ。今日出したもの、最近正解したものは後回し
  function choose(S, cand, rnd, aim = 0.75) {
    const sc = q => { const s = S.q[q.id], A = S.areas[q.a]; return Math.abs(hit(S, q) - aim) + (s ? (s.day === S.day ? 2 : 0) + (s.last && S.day - s.day < 4 ? 0.5 : 0) + 0.08 * Math.min(4, s.n) : 0) + (q.lv < 2 && A.gb >= 50 && !A.own ? 0.4 : 0) + rnd() * 0.15; };
    return cand.map(q => [sc(q), q]).sort((a, b) => a[0] - b[0]).map(x => x[1])[0];
  }
  // 次に攻める順。奪われた領地 → 講座の順。目盛りが満ちた領地は、さくっとでは後回し
  function targets(S, forJ) {
    const ids = Object.keys(AREAS).filter(open), key = a => { const A = S.areas[a]; return (A.own ? 1e4 + A.th * 10 : 0) + (A.lost ? -500 : 0) + (A.g >= 100 && !A.own && !A.lost ? (forJ ? -300 : 200) : 0) + AREAS[a].ord; };
    return ids.sort((x, y) => key(x) - key(y));
  }

  function pickS(S, rnd, area) {
    const out = [], used = new Set(), put = (q, p) => { if (!q || used.has(q.id) || out.length >= 5) return false; used.add(q.id); out.push({ id: q.id, v: vOf(S, q.id, rnd), p }); return true; };
    const today = q => S.q[q.id] && S.q[q.id].day === S.day;
    const from = (a, p, min = 1, fresh) => { const A = S.areas[a]; return put(choose(S, list('s', a).filter(q => !used.has(q.id) && q.lv >= (A.lost ? 2 : min) && !(fresh && today(q))), rnd), p); };
    const due = Object.keys(AREAS).filter(a => statusOf(S, a) === 'warn' && (!area || a === area) && list('s', a).some(q => q.lv > 1)).sort((x, y) => S.areas[x].due - S.areas[y].due);
    due.slice(0, 2).forEach(a => from(a, 'd', 2));
    const rev = [...Object.entries(S.words).filter(([k, w]) => w.due <= S.day && BANK.terms[k]).map(([k, w]) => [w.due, { w: k, p: 'r' }]),
      ...Object.entries(S.rev).filter(([id, d]) => d <= S.day && BANK.items[id] && !used.has(id)).map(([id, d]) => [d, { id, p: 'r' }])].sort((a, b) => a[0] - b[0] || (b[1].w ? 1 : 0) - (a[1].w ? 1 : 0));
    if (rev.length) { const c = rev[0][1]; if (c.w) out.push(c); else put(BANK.items[c.id], 'r'); }
    const T = targets(S).filter(a => a !== area), main = area && list('s', area).length ? area : T[0];
    if (!area && main) { const weak = AREAS[main].pre.filter(a => kiso(a).some(q => S.q[q.id] && !S.q[q.id].last && S.q[q.id].day < S.day && !S.rev[q.id])); if (weak.length) put(choose(S, kiso(weak[0]).filter(q => !used.has(q.id)), rnd), 'a'); }
    // 同じ所ばかりにしない。攻める領地から3問まで、残りは次の2領地から。今日もう出した問題は、ほかの領地にまだの問題があるうちは出さない
    if (!area) {
      const other = T.filter(a => a !== main).slice(0, 2), per = {}, go = a => a && (per[a] || 0) < 3 && from(a, 'a', 1, true) && (per[a] = (per[a] || 0) + 1);
      for (const a of [main, other[0], main, other[1], main]) if (out.length < 5 && !go(a)) T.some(go);
    }
    while (out.length < 5) {
      if (main && from(main, 'a')) continue;
      const a = T.find(x => list('s', x).some(q => !used.has(q.id))); if (!a || !from(a, 'a')) break;
    }
    // 復習と守りを混ぜる
    for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
    return out;
  }

  // 次のじっくりの領地。占領に挑める領地 → つまずいた題の復習 → 攻める領地。今日もう1題解いた領地と、今日の挑戦に失敗した領地は後回し（領地を選べば、すぐ挑み直せる）
  function aimJ(S, area) {
    const held = new Set(Object.values(S.holds).map(h => h.q));             // 持ち帰り中の題は出さない
    const redo = Object.entries(S.redo).filter(([id, r]) => r.due <= S.day && BANK.items[id] && !held.has(id) && (!area || BANK.items[id].a === area)).sort((a, b) => a[1].due - b[1].due)[0];
    const T = targets(S, true), ripe = x => S.areas[x].g >= 100 && !S.areas[x].own && !S.areas[x].lost, today = id => S.q[id] && S.q[id].day === S.day, tired = x => !S.areas[x].lost && (ripe(x) ? S.areas[x].fail && today(S.areas[x].fail) : list('j', x).some(q => today(q.id)));
    const a = area && list('j', area).length ? area : T.slice(0, 3).find(x => !tired(x)) || T[0]; if (!a) return null;
    const cap = ripe(a); return { a: redo && !cap ? BANK.items[redo[0]].a : a, cap, redo: cap ? null : redo, held };
  }
  function pickJ(S, rnd, area) {
    const aim = aimJ(S, area); if (!aim) return null;
    const { a, cap, redo, held } = aim, A = S.areas[a];
    if (redo) { const q = BANK.items[redo[0]], v = vOf(S, q.id, rnd), n = (make(q.id, v).steps || []).length, only = redo[1].only.filter(i => i < n); if (only.length) return { id: q.id, v, mode: 'step', cap: false, only }; if (!redo[1].only.length) return { id: q.id, v, mode: n && !(S.q[q.id] && S.q[q.id].all) ? 'step' : 'whole', cap: false, only: null }; }
    let c = list('j', a).filter(q => q.lv > 1); for (const f of [c.filter(q => !held.has(q.id)), c.filter(q => !held.has(q.id) && !(cap && q.id === A.fail))]) if (f.length) c = f;
    const q = choose(S, c, rnd, 0.7), v = vOf(S, q.id, rnd), st = make(q.id, v).steps;
    return { id: q.id, v, mode: st && st.length && !(S.q[q.id] && S.q[q.id].all) ? 'step' : 'whole', cap, only: null };
  }

  function pickTest(S, rnd) {
    const shuf = l => l.map(x => [rnd(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]), one = (l, f) => pick(l.filter(f), rnd);
    const base = shuf(Object.keys(AREAS).filter(a => AREAS[a].base && kiso(a).length)).slice(0, 5).map((a, i) => one(kiso(a), q => q.lv === (i % 2 ? 2 : 1)) || one(kiso(a), () => true));
    const gate = shuf(Object.keys(AREAS).filter(a => open(a) && !AREAS[a].base)).slice(0, 5).map(a => one(list('s', a), q => q.lv === 1));
    return shuf([...base, ...gate].filter(Boolean)).map(q => ({ id: q.id, v: vOf(S, q.id, rnd), p: 't' }));
  }

  const bossesOf = r => list('b').filter(q => AREAS[q.a].region === r);
  const bossOpen = (S, r) => { const p = REGIONS[r].areas.filter(open); return p.length > 0 && bossesOf(r).length > 0 && p.filter(a => S.areas[a].own).length * 2 >= p.length; };
  const pickB = (S, rnd, r) => { const l = bossesOf(r).map(q => [S.q[q.id] ? S.q[q.id].day * 10 + S.q[q.id].n : 0, rnd(), q]).sort((a, b) => a[0] - b[0] || a[1] - b[1]); return l.length ? { id: l[0][2].id, v: vOf(S, l[0][2].id, rnd) } : null; };

  return { INT, dayOf, replay, statusOf, rankOf, pickS, pickJ, pickTest, pickB, bossOpen, bossesOf, mergeEv, open, list, kiso, graceOf, targets, aimJ };
})();
