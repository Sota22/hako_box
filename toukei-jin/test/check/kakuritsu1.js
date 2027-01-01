const num = (x, d = 8) => String(+x.toFixed(d));
const integ = (f, a, b, n = 200000) => { let s = 0; const h = (b - a) / n; for (let i = 0; i < n; i++) s += f(a + (i + .5) * h); return s * h; };
module.exports = {
  'kakuritsu1-s3': v => { const a = v.p.flatMap((p, x) => Array(Math.round(10 * p)).fill(x)); return num(a.reduce((s, x) => s + x, 0) / a.length); }, // 10回分の枚数を並べて平均する
  'kakuritsu1-s4': v => { const M = t => Math.exp(v.m * t + v.h * t * t), h = 1e-4, m = (M(h) - M(-h)) / 2 / h, e2 = (M(h) - 2 + M(-h)) / h / h; return num(Math.round((e2 - m * m) * 100) / 100); }, // 積率母関数を0の近くで数値微分する
  'kakuritsu1-s5': () => { // 正方形を格子に分け、周辺密度の積と同時密度を比べる
    const n = 200, c = i => (i + .5) / n, f = (x, y) => x <= y ? 2 : 0, fx = [], fy = []; let gap = 0; for (let i = 0; i < n; i++) { fx[i] = fy[i] = 0; for (let j = 0; j < n; j++) fx[i] += f(c(i), c(j)) / n, fy[i] += f(c(j), c(i)) / n; }
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) gap = Math.max(gap, Math.abs(fx[i] * fy[j] - f(c(i), c(j)))); return (gap > 0.1 ? '独立でない。' : '独立。') + '$x$ によって $y$ の範囲が変わる'; },
  'kakuritsu1-j1': v => { // 母関数を使わず、密度から直接積分する
    const f = x => v.r * Math.exp(-v.r * x), T = 40 / v.r, m = integ(x => x * f(x), 0, T), e = integ(x => x * x * f(x), 0, T), V = integ(x => (x - m) ** 2 * f(x), 0, T); return { ans: V, steps: [null, null, m, e, V] }; },
  'kakuritsu1-j2': v => { let P = 0, Q = 0; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { if (a + b === 2) Q += v.p[a] * v.p[b]; for (let c = 0; c < 3; c++) if (a + b + c === 2) P += v.p[a] * v.p[b] * v.p[c]; } return { ans: P, steps: [null, null, Q, P] }; }, // 27通りを全部数える
  'kakuritsu1-j3': v => { // 正方形を細かい升目に分け、短いほうの寿命で振り分けて足す
    const n = 1000, h = 1 / n; let A = 0, B = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = (i + .5) * h, y = (j + .5) * h, T = Math.min(x, y), p = (x + y) * h * h; if (T > v.s) A += p; if (T > v.u) B += p; }
    const S = t => integ(x => (x + 1) ** 2 / 2 - (x + t) ** 2 / 2, t, 1, 2000), t = 0.3; if (Math.abs(S(t) - (1 - t) * (1 - t * t)) > 1e-6) return { ans: NaN }; return { ans: B / A, steps: [null, null, A, B / A] }; },
  'boss-kakuritsu-1': v => { // 母関数を使わず、人気の密度とポアソン分布の確率をかけて積分する
    const p = k => integ(a => { let q = Math.exp(-a); for (let i = 1; i <= k; i++) q *= a / i; return q * Math.exp(-a / v.m) / v.m; }, 0, 60); return { ans: p(v.k), steps: [null, null, p(0), p(v.k)] }; },
};
