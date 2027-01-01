// 問題とは別の方法で答えを出す: 固有値はべき乗法とヤコビ法、負荷量は共分散がちょうど合うデータを作って相関を測る
const mul = (A, w) => A.map(r => r.reduce((s, x, i) => s + x * w[i], 0));
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
// べき乗法。最大の固有値と、長さ1で成分が正の固有ベクトル
const top = A => { let w = A.map((_, i) => 1 + i / 7); for (let k = 0; k < 400; k++) { const u = mul(A, w), n = Math.sqrt(dot(u, u)); w = u.map(x => x / n); } return { l: dot(w, mul(A, w)), w }; };
// ヤコビ法。固有値を大きい順に返す
const jac = M => { const A = M.map(r => r.slice()), n = A.length; for (let s = 0; s < 40; s++) for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) { const t = 0.5 * Math.atan2(2 * A[p][q], A[q][q] - A[p][p]), c = Math.cos(t), d = Math.sin(t); for (let k = 0; k < n; k++) { const x = A[k][p], y = A[k][q]; A[k][p] = c * x - d * y; A[k][q] = d * x + c * y; } for (let k = 0; k < n; k++) { const x = A[p][k], y = A[q][k]; A[p][k] = c * x - d * y; A[q][k] = d * x + c * y; } } return A.map((r, i) => r[i]).sort((a, b) => b - a); };
// 平均0で、分散共分散行列がちょうど A になる4個のデータ（直交する±1の列を混ぜる）
const H = [[1, 1, -1, -1], [1, -1, 1, -1], [1, -1, -1, 1]];
const data = A => { const n = A.length, L = A.map(r => r.map(() => 0)); for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { let s = A[i][j]; for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k]; L[i][j] = i === j ? Math.sqrt(s) : s / L[j][j]; } return A.map((_, i) => H[0].map((_, t) => L[i].reduce((s, l, k) => s + l * H[k][t], 0))); };
const cov = (x, y) => { const m = a => a.reduce((s, t) => s + t, 0) / a.length, p = m(x), q = m(y); return m(x.map((t, i) => (t - p) * (y[i] - q))); };
const cor = (x, y) => cov(x, y) / Math.sqrt(cov(x, x) * cov(y, y));
const S = v => [[v.a, v.b], [v.b, v.d]];
const R3 = (a, b, c) => [[1, a, b], [a, 1, c], [b, c, 1]];
const share = A => { const e = jac(A); return 100 * e[0] / e.reduce((s, x) => s + x); };
const score = (X, w) => X[0].map((_, t) => w.reduce((s, c, i) => s + c * X[i][t], 0));
module.exports = {
  'tahen0-s4': v => { // 与えられた固有値をもつ行列を、回転で作ってから測り直す
    const c = 0.6, d = 0.8, Q = [[c, -d, 0], [d * c, c * c, -d], [d * d, c * d, c]], A = Q.map(a => Q.map(b => a.reduce((s, x, k) => s + x * b[k] * v.l[k], 0)));
    return Math.round(share(A)) + '%'; },
  'tahen0-s5': v => { const rest = (v.p - v.l) / (v.p - 1); return Math.round(share(Array.from({ length: v.p }, (_, i) => Array.from({ length: v.p }, (_, j) => i === j ? 1 : (v.l - rest) / v.p)))) + '%'; },
  'tahen0-s9': v => { let s = 0, k = 0; while (s < 80) s += v.r[k++]; return k + 'つ'; },
  'tahen0-j1': v => { const t = top(S(v)), P = 100 * t.l / (v.a + v.d); return { ans: P, steps: [null, null, jac(S(v))[0], P] }; },
  'tahen0-j2': v => { const t = top(S(v)), g = v.x.map((x, i) => x - v.m[i]), y = dot(t.w, g); if (Math.abs(t.l - v.L) > 1e-6 || Math.abs(t.w[0] / t.w[1] - v.w[0] / v.w[1]) > 1e-6) throw Error('固有値か固有ベクトルが違う'); return { ans: y, steps: [`$${v.w[0]}:${v.w[1]}$`, null, g[0], y] }; },
  'tahen0-j3': v => { const X = data(S(v)), t = top(S(v)), y = score(X, t.w), r = cor(X[1], y); return { ans: r, steps: [cov(y, y), cov(X[1], y), null, r] }; },
  'tahen0-j4': v => { let lo = 0, hi = 1; for (let k = 0; k < 50; k++) { const r = (lo + hi) / 2; if (share([[1, r], [r, 1]]) < v.p) lo = r; else hi = r; } return { ans: lo, steps: [null, null, null, lo] }; },
  'tahen0-j5': v => { const A = R3(v.r, v.r, v.r), X = data(A), t = top(A), r = cor(X[0], score(X, t.w)); return { ans: r, steps: ['$1:1:1$', t.l, share(A), r] }; },
  'tahen0-j6': v => { const X = data(S(v)), r = cor(X[0], X[1]), P = share(S(v)), Q = share([[1, r], [r, 1]]); return { ans: P - Q, steps: [top(S(v)).l, P, r, Q, P - Q] }; },
  'boss-tahen-1': v => { // 出力を消す前の相関行列から、全部計算し直す
    const A = R3(...v.R), t = top(A), e = jac(A), X = data(A), r = cor(X[2], score(X, t.w));
    if ([e[1] - v.l[0], e[2] - v.l[1], t.w[0] - v.w[0], t.w[1] - v.w[1]].some(x => Math.abs(x) > 0.00051)) throw Error('表の値が相関行列と合わない ' + e + ' / ' + t.w);
    return { ans: r * r, steps: [t.l, t.w[2], r, r * r] }; },
};
