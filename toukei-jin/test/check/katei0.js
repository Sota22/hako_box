// 問題とは別の方法で答えを出す: 行列を何度もかける、道すじを全部たどる、細かい格子で尤度を最大にする
const step = (p, Q) => Q[0].map((_, j) => p.reduce((s, x, i) => s + x * Q[i][j], 0));
const run = (p, Q, n) => { for (let i = 0; i < n; i++) p = step(p, Q); return p; };
const r = (x, d = 10) => String(+x.toFixed(d));
// 状態 i を出て、初めて i に戻るまでの平均の回数（まだ戻っていない確率を足していく）
const back = (Q, i) => { let p = Q[0].map((_, j) => +(j === i)), s = 0; for (let n = 0; n < 200000; n++) { const a = n ? p.reduce((t, x) => t + x, 0) : 1; if (a < 1e-14) break; s += a; p = step(p, Q); p[i] = 0; } return s; };
module.exports = {
  'katei0-s5': v => { const Q = [[v.p, 1 - v.p], [v.r, 1 - v.r]]; let s = 0; for (const a of [0, 1]) for (const b of [0, 1]) if (!a && !b) s += Q[0][a] * Q[a][b]; return s.toFixed(2); },
  'katei0-s6': () => { // 状態を離れて戻る確率を計算し、1より小さいものを探す
    const Q = [[.5, .5, 0], [0, .3, .7], [0, .6, .4]], f = i => { let p = Q[i].slice(), s = p[i]; p[i] = 0; for (let n = 0; n < 2000; n++) { p = step(p, Q); s += p[i]; p[i] = 0; } return s; };
    const t = [0, 1, 2].filter(i => f(i) < 1 - 1e-9); return `状態${t.map(i => i + 1).join('と状態')}だけ`; },
  'katei0-s7': () => { const c = [[[1, 0], [0, 1]], [[1, 0], [.3, .7]], [[.4, .6], [0, 1]], [[1, 0], [1, 0]], [[0, 1], [0, 1]], [[0, 1], [.5, .5]]].filter(Q => [0, 1].every(i => [0, 1].every(j => { let p = [+(i === 0), +(i === 1)], ok = false; for (let n = 0; n < 9; n++) { p = step(p, Q); if (p[j] > 0) ok = true; } return ok; }))); if (c.length !== 1) throw Error('既約なものが1つでない'); return `$\\mat{${c[0].map(x => x.join(',')).join(';')}}$`; },
  'katei0-s8': () => { const Q = [[0, 1], [1, 0]], a = run([1, 0], Q, 1000), b = run([1, 0], Q, 1001); return `$(${a})$ と $(${b})$ を、いつまでもくり返す`; },
  'katei0-s9': v => { // 定常分布が (p, …) になる連鎖を作って、カレーに戻るまでの平均を数える
    const w = [v.p, (1 - v.p) * .6, (1 - v.p) * .4], Q = w.map((a, i) => w.map((b, j) => i === j ? 0 : Math.min(1, b / a) / 3)); Q.forEach((row, i) => row[i] = 1 - row.reduce((s, x) => s + x, 0));
    if (Math.abs(run([1, 0, 0], Q, 5000)[0] - v.p) > 1e-9) throw Error('定常分布が違う'); return r(back(Q, 0), 6) + '日'; },
  'katei0-j1': v => { const p = run([1, 0], [[v.a, 1 - v.a], [v.b, 1 - v.b]], 500)[0]; return { ans: p, steps: [null, null, null, p] }; },
  'katei0-j2': v => { const Q = v.Q.map(a => a.map(x => x / 10)), P = run([1, 0, 0], Q, 2)[1], one = run([1, 0, 0], Q, 1); return { ans: P, steps: [null, `$(${one.map(x => r(x)).join(',')})$`, step([0, one[1], 0], Q)[1], P] }; },
  'katei0-j3': v => { const p = run([1, 0, 0], [[1 - v.a, v.a, 0], [v.b, 1 - v.b - v.c, v.c], [0, v.d, 1 - v.d]], 3000); return { ans: p[2], steps: [`$${r(v.a)}x=${r(v.b)}y$`, `$${r(v.c)}y=${r(v.d)}z$`, 1 / p[1], p[2]] }; },
  'katei0-j4': v => { const q = t => [[1 - t, t], [t, 1 - t]], id = c => +(c === 'B'); let b = 0, m = -1; for (let i = 1; i < 1000; i++) { const t = i / 1000, L = [...v.x].reduce((s, c, k) => k ? s * q(t)[id(v.x[k - 1])][id(c)] : 1, 1); if (L > m) m = L, b = t; }
    const P = run([1, 0], q(b), 2)[0]; return { ans: P, steps: [v.x.match(/A+|B+/g).length - 1, null, b, P] }; },
  'katei0-j5': v => { const p = v.p, Q = [[1 - p, p, 0], [1 - p, 0, p], [0, 0, 1]]; let d = [1, 0, 0], E = 0; for (let n = 0; n < 20000; n++) { E += d[0] + d[1]; d = step(d, Q); } return { ans: E, steps: [null, null, null, E] }; },
  'katei0-j6': v => { const Q = [[v.a, 1 - v.a], [v.b, 1 - v.b]], p = run([1, 0], Q, 2000)[0]; let n = 0; while (run([1, 0], Q, n)[0] - p >= 0.01) n++; return { ans: n, steps: [null, p, (run([1, 0], Q, 4)[0] - p) / (run([1, 0], Q, 3)[0] - p), n] }; },
  'boss-katei-1': v => { const Q = [[1 - v.a, v.a, 0], [0, 1 - v.b, v.b], [1, 0, 0]], p = run([1, 0, 0], Q, 5000), C = p[1] * v.r + p[2] * v.s; return { ans: C, steps: [null, back(Q, 2), p[2], C] }; },
};
