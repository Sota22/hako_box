// 問題とは別の方法で答えを出す: 対数尤度や平方和を、細かい格子の上で直接最大化・最小化する
const best = (f, lo, hi) => { for (let k = 0; k < 12; k++) { let b = lo, v = -Infinity; const h = (hi - lo) / 200; for (let i = 0; i <= 200; i++) { const x = lo + h * i, y = f(x); if (y > v) v = y, b = x; } lo = Math.max(1e-9, b - h); hi = b + h; } return (lo + hi) / 2; };
const lg = k => { let s = 0; for (let i = 2; i <= k; i++) s += Math.log(i); return s; };
const r = (x, d = 10) => String(+x.toFixed(d));
const integ = (f, a, b, n = 20000) => { let s = 0; const h = (b - a) / n; for (let i = 0; i < n; i++) s += f(a + (i + .5) * h); return s * h; };
module.exports = {
  'suitei1-s5': v => r(Math.sqrt(best(t => -50 * Math.log(t) - 50 * v.s ** 2 / t, 0.1, 100)), 4),
  'suitei1-s6': v => r(best(L => 30 * Math.log(L) - L * 30 * v.m, 0.001, 3), 5),
  'suitei1-s7': v => best(t => v.x.some(x => x > t + 1e-12) ? -Infinity : -v.x.length * Math.log(t), 0.1, 20).toFixed(1),
  'suitei1-j1': v => { const L = best(t => v.x.reduce((s, x) => s + x * Math.log(t) - t - lg(x), 0), 0.1, 20); return { ans: Math.exp(-L), steps: [null, L, null, Math.exp(-L)] }; },
  'suitei1-j2': v => { const L = best(t => v.x.reduce((s, x) => s + Math.log(t) - t * x, 0), 0.001, 3); let m = 0; for (let h = 0.0005, c = 0; c < 0.5; m += h) c += L * Math.exp(-L * (m + h / 2)) * h; return { ans: m, steps: [null, L, null, m] }; },
  'suitei1-j3': v => { // 候補を総当たり。平均と分散は密度から数値積分
    for (let a = 1; a <= 8; a++) for (let b = 1; b <= 8; b++) { const g = x => x ** (a - 1) * Math.exp(-x / b), Z = integ(g, 0, 60 * b), m = integ(x => x * g(x), 0, 60 * b) / Z, s = integ(x => x * x * g(x), 0, 60 * b) / Z - m * m; if (Math.abs(m - v.m) < 1e-3 && Math.abs(s - v.s) < 1e-2) return { ans: a, steps: [null, b, a] }; } },
  'suitei1-j4': v => { const b = best(t => -v.x.reduce((s, x, i) => s + (v.y[i] - t * x) ** 2, 0), 0.01, 10); return { ans: b, steps: [null, b * v.x.map(x => x * x).reduce((p, q) => p + q), b] }; },
  'suitei1-j5': v => { const L = best(t => v.x.reduce((s, x) => s + Math.log(t) - t * x, 0) + (v.n - v.x.length) * -t * v.T, 1e-4, 1); return { ans: L, steps: [null, v.x.length / L, null, L] }; },
  'suitei1-j6': v => { const SS = v.s2 * (v.n - 1), t = best(u => -v.n / 2 * Math.log(u) - SS / 2 / u, 1, 200), z = (v.c - v.m) / Math.sqrt(t), p = integ(x => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI), z, 9); return { ans: p, steps: [t, z, p] }; },
  'boss-suitei-1': v => { const ll = t => v.n * Math.log(t) - t * v.n * v.m, L = best(ll, 0.01, 20), h = 1e-3, se = 1 / Math.sqrt(-(ll(L + h) - 2 * ll(L) + ll(L - h)) / h / h); return { ans: L + 1.96 * se, steps: [L, null, se, L + 1.96 * se] }; },
  'boss-suitei-2': v => { const n = v.x.length, M = Math.max(...v.x), E = integ(x => 1 - x ** n, 0, 1); return { ans: M / E, steps: [M, null, null, M / E] }; },
};
