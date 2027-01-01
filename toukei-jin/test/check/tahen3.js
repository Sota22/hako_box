// 問題とは別の方法で答えを出す: モデルどおりのデータを作って相関を測る、反復計算で負荷量を求める、逆行列から偏相関を求める
const r2 = x => x.toFixed(2);
// 8個のデータの、互いに無相関で平均0、分散1の列（±1の直交する列）
const H = [0, 1, 2, 3, 4, 5, 6].map(k => Array.from({ length: 8 }, (_, t) => { let s = 1; for (let b = 0; b < 3; b++) if ((k + 1) >> b & 1 && t >> b & 1) s = -s; return s; }));
const mix = (...p) => H[0].map((_, t) => p.reduce((s, [c, x]) => s + c * x[t], 0));
const cov = (x, y) => { const m = a => a.reduce((s, t) => s + t, 0) / a.length, p = m(x), q = m(y); return m(x.map((t, i) => (t - p) * (y[i] - q))); };
const cor = (x, y) => cov(x, y) / Math.sqrt(cov(x, x) * cov(y, y));
const res = (x, z) => mix([1, x], [-cov(x, z) / cov(z, z), z]); // x を z に回帰した残差
// 分散共分散行列がちょうど A になるデータ
const data = A => { const n = A.length, L = A.map(r => r.map(() => 0)); for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { let s = A[i][j]; for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k]; L[i][j] = i === j ? Math.sqrt(s) : s / L[j][j]; } return L.map(l => mix(...l.map((c, k) => [c, H[k]]))); };
const inv = A => { const n = A.length, M = A.map((r, i) => [...r, ...r.map((_, j) => +(i === j))]); for (let i = 0; i < n; i++) { const d = M[i][i]; M[i] = M[i].map(x => x / d); for (let j = 0; j < n; j++) if (j !== i) { const f = M[j][i]; M[j] = M[j].map((x, k) => x - f * M[i][k]); } } return M.map(r => r.slice(n)); };
const bisect = (f, lo, hi) => { for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (f(m) > 0) hi = m; else lo = m; } return (lo + hi) / 2; };
const R3 = (a, b, c) => [[1, a, b], [a, 1, c], [b, c, 1]];
module.exports = {
  'tahen3-s3': v => { const a = Math.sqrt(v.h), f = H[0], d = H[1], s = bisect(t => cov(mix([a, f], [Math.sqrt(t), d]), mix([a, f], [Math.sqrt(t), d])) - 1, 0, 1); return r2(s); }, // 分散が1になる独自性を探す
  'tahen3-s5': v => r2(cor(mix([v.a, H[0]], [Math.sqrt(1 - v.a ** 2), H[1]]), mix([v.b, H[0]], [Math.sqrt(1 - v.b ** 2), H[2]]))),
  'tahen3-j1': v => { // 主因子法: 対角を共通性に置きかえ、固有ベクトルを求め直すことをくり返す
    const R = R3(+r2(v.a * v.b), +r2(v.a * v.c), +r2(v.b * v.c)); let h = [0.5, 0.5, 0.5], w;
    for (let t = 0; t < 3000; t++) { const A = R.map((r, i) => r.map((x, j) => i === j ? h[i] : x)); w = [1, 1, 1]; let l = 0; for (let k = 0; k < 30; k++) { const u = A.map(r => r.reduce((s, x, i) => s + x * w[i], 0)); l = Math.hypot(...u); w = u.map(x => x / l); } w = w.map(x => x * Math.sqrt(l)); h = w.map(x => x * x); }
    return { ans: 1 - h[0], steps: [null, null, w[0], 1 - h[0]] }; },
  'tahen3-j2': v => { // 回転の角度を実際に探し、軸を回した後の座標を読む
    const [x, y] = v.g, t0 = Math.atan2(y, x), th = bisect(u => v.k - (x * Math.cos(u) + y * Math.sin(u)), t0, t0 + Math.PI), q = Math.abs(y * Math.cos(th) - x * Math.sin(th)), col = [q, ...v.o.map(o => o[1])];
    return { ans: 100 * col.reduce((s, c) => s + c * c / col.length, 0), steps: [null, cov(mix([x, H[0]], [y, H[1]]), mix([x, H[0]], [y, H[1]])), q, 100 * col.reduce((s, c) => s + c * c / col.length, 0)] }; },
  'tahen3-j3': v => { // 問題文の相関をもつデータで、Y の影響を除いてから Z を X に回帰する
    const q = +(v.c + v.a * v.b).toFixed(4), r = +(v.b + v.a * v.c).toFixed(4), [X, Y, Z] = data(R3(v.a, q, r)), e = res(X, Y), c = cov(e, Z) / cov(e, e); return { ans: c, steps: [cov(X, Y) / cov(X, X), null, null, c] }; },
  'tahen3-j4': v => { // 2段階最小二乗法: x を z で予測し、その予測値に y を回帰する
    const [z, x, y] = data([[1, v.zx, v.zy], [v.zx, v.xx, v.xy], [v.zy, v.xy, 400]]), xh = mix([cov(z, x) / cov(z, z), z]), iv = cov(xh, y) / cov(xh, xh), ls = cov(x, y) / cov(x, x); return { ans: ls - iv, steps: [null, null, iv, ls - iv] }; },
  'tahen3-j5': v => { const A = R3(v.r, v.x, v.y), P = inv(A), [X, Y, Z] = data(A), a = res(X, Z), b = res(Y, Z), p = -P[0][1] / Math.sqrt(P[0][0] * P[1][1]); return { ans: p, steps: [null, cov(a, b), cov(a, a), p] }; },
  'tahen3-j6': v => { // 負荷量を1つ仮に決め、残りの負荷量を順に出して、r34 と合う係数を探す
    const r12 = +r2(v.a * v.b), r34 = +r2(v.c * v.d), r13 = +r2(v.a * v.g * v.c), r24 = +r2(v.b * v.g * v.d), a = 0.75, b = r12 / a, g = bisect(g => r34 - (r13 / a / g) * (r24 / b / g), 0.01, 3);
    const F1 = H[0], F2 = mix([v.g, F1], [Math.sqrt(1 - v.g ** 2), H[1]]), x = [[v.a, F1, H[2]], [v.b, F1, H[3]], [v.c, F2, H[4]], [v.d, F2, H[5]]].map(([c, f, e]) => mix([c, f], [Math.sqrt(1 - c * c), e]));
    if ([[0, 1, r12], [2, 3, r34], [0, 2, r13], [1, 3, r24]].some(([i, j, r]) => Math.abs(cor(x[i], x[j]) - r) > 1e-9)) throw Error('問題文の相関がモデルと合わない');
    return { ans: g, steps: [null, null, null, g] }; },
  'boss-tahen-2': v => { // 問題文の相関から係数をくり返し計算で求め、モデルどおりのデータを作って相関を測る
    const X1 = H[0], X2 = mix([v.a, X1], [Math.sqrt(1 - v.a ** 2), H[1]]), X3 = mix([v.b, X1], [Math.sqrt(1 - v.b ** 2), H[3]]), s = cor(X2, X3), p = +(v.c + v.a * v.b * v.d).toFixed(4), q = +(v.d + v.a * v.b * v.c).toFixed(4);
    let c = 0, d = 0; for (let k = 0; k < 200; k++) { c = p - d * s; d = q - c * s; }
    const m = mix([c, X2], [d, X3]), X4 = mix([1, m], [Math.sqrt(1 - cov(m, m)), H[6]]), A = [X1, X2, X3, X4].map((x, _, a) => a.map(y => cor(x, y))), P = inv(A);
    if (Math.abs(P[0][3]) > 1e-9 || Math.abs(P[1][2]) < 0.01) throw Error('条件付き独立の説明が合わない');
    return { ans: A[0][3], steps: [null, s, null, c, A[0][3]] }; },
};
