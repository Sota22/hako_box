// 問題とは別の方法で答えを出す: 1件ずつのデータから計画行列を作り、最小二乗の残差平方和と階数だけで分散分析をする
const solve = (X, y) => { // 掃き出しで正規方程式を解き、残差平方和、階数、係数を返す（係数は階数が足りるときだけ使う）
  const p = X[0].length, A = Array.from({ length: p }, (_, i) => [...Array.from({ length: p }, (_, j) => X.reduce((s, r) => s + r[i] * r[j], 0)), X.reduce((s, r, k) => s + r[i] * y[k], 0)]); let rank = 0; const b = Array(p).fill(0), piv = [];
  for (let c = 0; c < p; c++) { let k = -1; for (let i = rank; i < p; i++) if (Math.abs(A[i][c]) > 1e-8 && (k < 0 || Math.abs(A[i][c]) > Math.abs(A[k][c]))) k = i; if (k < 0) continue; [A[rank], A[k]] = [A[k], A[rank]]; const t = A[rank][c]; A[rank] = A[rank].map(x => x / t); for (let i = 0; i < p; i++) if (i !== rank) { const u = A[i][c]; A[i] = A[i].map((x, j) => x - u * A[rank][j]); } piv.push(c); rank++; }
  piv.forEach((c, i) => { b[c] = A[i][p]; }); return { rss: y.reduce((s, t, k) => s + (t - X[k].reduce((u, x, j) => u + x * b[j], 0)) ** 2, 0), rank, b };
};
const ind = (k, n) => Array.from({ length: n }, (_, i) => +(i === k)), N1 = x => x.toFixed(1), near = x => Math.round(x * 1e6) / 1e6;
// 自由度 (a,b) のF分布の上側確率（角度に置きかえて数値積分）と、上側5%点（二分法）
const lg = z => { let s = 0; while (z < 12) { s -= Math.log(z); z++; } return s + (z - .5) * Math.log(z) - z + .5 * Math.log(2 * Math.PI) + 1 / (12 * z) - 1 / (360 * z ** 3); };
const tail = (x, a, b) => { const th = Math.asin(Math.sqrt(b / (b + a * x))), n = 2000, h = th / n, c = 2 * Math.exp(lg((a + b) / 2) - lg(a / 2) - lg(b / 2)); let s = 0; for (let i = 0; i < n; i++) { const t = (i + .5) * h; s += Math.sin(t) ** (b - 1) * Math.cos(t) ** (a - 1); } return c * s * h; };
const memo = {}, crit = (a, b) => memo[a + ',' + b] ||= (() => { let lo = 0, hi = 50; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; tail(m, a, b) > .05 ? lo = m : hi = m; } return lo; })();
const sig = p => (p < .05 ? '有意' : '有意でない');
// L8 の列を、a, b, c の水準（±1）から作る
const col = w => Array.from({ length: 8 }, (_, i) => [...w].reduce((s, ch) => s * ((i >> 'abc'.indexOf(ch)) & 1 ? -1 : 1), 1));
module.exports = {
  'jikken0-s1': v => ['無作為化', '反復', '局所管理'][v.i],
  'jikken0-s3': v => { // 交互作用のない式 μ+光+水 を3つのマスに当てはめて、4つ目を予測する
    const { b } = solve([[1, 0, 0], [1, 0, 1], [1, 1, 0]], [v.b, v.b + v.w, v.b + v.l]); return String(near(b[0] + b[1] + b[2])); },
  'jikken0-s6': v => { const A = col(v.A), B = col(v.B); return ['a', 'b', 'ab', 'c', 'ac', 'bc', 'abc'].find(w => col(w).every((x, i) => x === A[i] * B[i])); },
  'jikken0-j1': v => { const y = v.x.flat(), G = v.x.flatMap((g, i) => g.map(() => ind(i, 3))), r0 = solve(y.map(() => [1]), y), r1 = solve(G, y), d = y.length - r1.rank, SA = r0.rss - r1.rss, f = SA / (r1.rank - r0.rank) / (r1.rss / d); return { ans: f, steps: [r0.b[0], SA, r1.rss, `群間は${r1.rank - r0.rank}、群内は${d}`, f] }; },
  'jikken0-j2': v => { // 平方和が表の値になるデータを、枕・人・誤差の直交する形から作り、計画行列で分析し直す
    const { a, r } = v, N = a * r, ix = Array.from({ length: N }, (_, k) => [k % a, Math.floor(k / a)]), one = ix.map(() => [1]), P = ix.map(([i]) => ind(i, a)), R = ix.map(([, j]) => ind(j, r)), PR = P.map((p, k) => [...p, ...R[k]]);
    const dE = N - solve(PR, ix.map(() => 0)).rank, ST = v.SA + v.SR + v.VE * dE;
    const res = (X, y) => { const { b } = solve(X, y); return y.map((t, k) => t - X[k].reduce((s, x, j) => s + x * b[j], 0)); }, to = (y, S) => { const s = y.reduce((p, t) => p + t * t, 0); return y.map(t => t * Math.sqrt(S / s)); };
    const wild = ix.map(([i, j]) => Math.sin(3 * i + 7 * j * j + i * j * 2.3)), e = to(res(PR, wild), v.VE * dE), fp = to(res(one, ix.map(([i]) => Math.cos(2 * i + 1))), v.SA), fr = to(res(one, ix.map(([, j]) => Math.sin(5 * j + 2))), v.SR), y = e.map((t, k) => t + fp[k] + fr[k] + 50);
    const full = solve(PR, y), noP = solve(R, y), d = N - full.rank, SA = noP.rss - full.rss, k = full.rank - noP.rank, f = SA / k / (full.rss / d), t = sig(tail(f, k, d));
    if (Math.abs(solve(one, y).rss - ST) > 1e-6 || Math.abs(crit(k, d) - v.c[0]) > .006 || Math.abs(crit(k, N - a) - v.c[1]) > .006 || Math.abs(crit(r - 1, d) - v.c[2]) > .006) return { ans: '問題文の総平方和か5%点が違う', steps: [] };
    return { ans: `F値は${N1(f)}で、${t}`, steps: [d, full.rss, SA, f, `自由度(${k},${d})の${v.c[0].toFixed(2)}と比べて、${t}`] }; },
  'jikken0-j3': v => { // 2日分の8回に、μ・A・B・A×B・C・日 の式を当てはめる
    const L = [[0, 0, 0], [0, 1, 1], [1, 0, 1], [1, 1, 0]], z = [[0, 0, 0], [0, 1, 0], [1, 0, 0], [1, 1, 0]], f = (a, b, c, d) => v.m + v.a * a + v.b * b + v.g * (a !== b) + v.c * c + v.d * d, runs = [...L.map(t => [...t, 0]), ...z.map(t => [...t, 1])], y = runs.map(t => f(...t));
    const r = solve(runs.map(([a, b, c, d]) => [1, a, b, a * b, c, d]), y), ab = -r.b[3] / 2; // a×b の係数は「違う−同じ」の −2倍
    const only = solve(L.map(([a, b, c]) => [1, a, b, c]), y.slice(0, 4)).b[3]; return { ans: near(r.b[4]), steps: [near(only), null, near(ab), near(r.b[4])] }; },
  'boss-jikken-1': v => { // 組み合わせの平均 ±s の12個のデータに戻して、段階的に式を当てはめる
    const s = Math.sqrt(v.SE / 12), D = [], y = []; for (const i of [0, 1]) for (const j of [0, 1, 2]) for (const e of [-s, s]) { D.push([i, j]); y.push(v.m + (i ? 1 : -1) * (v.a - v.g[j]) + v.b[j] + e); }
    const A = D.map(([i]) => ind(i, 2)), B = D.map(([, j]) => ind(j, 3)), AB = A.map((a, k) => [...a, ...B[k]]), C = D.map(([i, j]) => ind(i * 3 + j, 6)), [a, b, ab, c] = [A, B, AB, C].map(X => solve(X, y)), d = 12 - c.rank, VE = c.rss / d;
    const eff = [[b.rss - ab.rss, ab.rank - b.rank], [a.rss - ab.rss, ab.rank - a.rank], [ab.rss - c.rss, c.rank - ab.rank]], on = eff.map(([S, k]) => tail(S / k / VE, k, d) < .05), nm = ['粉の主効果', '温度の主効果', '交互作用'].filter((_, i) => on[i]);
    if (Math.abs(crit(1, 6) - 5.99) > .006 || Math.abs(crit(2, 6) - 5.14) > .006 || Math.abs(crit(1, 8) - 5.32) > .006 || Math.abs(crit(2, 8) - 4.46) > .006) return { ans: '5%点が違う', steps: [] };
    const w = nm.length === 3 ? '3つとも有意' : nm.length === 1 ? nm[0] + 'だけ' : nm.length ? nm.join('と') : 'どれも有意でない'; return { ans: w, steps: [eff[0][0], eff[1][0], eff[2][0], VE, w] }; },
};
