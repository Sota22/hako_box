// 問題とは別の方法で答えを出す: 逆関数や式の変形を使わず、方程式を二分法で解き、確率は密度の数値積分で求める
const solve = (f, lo, hi) => { const up = f(hi) > f(lo); for (let k = 0; k < 90; k++) { const m = (lo + hi) / 2; if ((f(m) > 0) === up) hi = m; else lo = m; } return (lo + hi) / 2; };
const integ = (f, a, b, n = 4000) => { let s = 0; const h = (b - a) / n; for (let i = 0; i < n; i++) s += f(a + (i + .5) * h); return s * h; };
const prob = z => solve(p => Math.log(p) - Math.log(1 - p) - z, 1e-9, 1 - 1e-9);           // 対数オッズが z になる確率
const pois = L => { let s = 0, t = Math.exp(-L); for (let k = 1; k < 200; k++) { t *= L / k; s += k * t; } return s; };   // ポアソン分布の確率から平均を出す
const r = x => String(+x.toFixed(6));
module.exports = {
  'kaiki2-s1': v => /件数/.test(v.t) ? 'ポアソン回帰' : /かどうか/.test(v.t) ? 'ロジスティック回帰' : '',
  'kaiki2-s3': v => r(solve(x => prob(-v.a + v.b * x) - 0.5, 0, 200)) + '時間',
  'kaiki2-j1': v => { const p = (a, b) => prob(v.a + v.b * a + v.c * b), od = q => q / (1 - q), p0 = p(0, 1), p1 = p(1, 1); return { ans: p1 - p0, steps: [null, p0, od(p(1, 0)) / od(p(0, 0)), p1, p1 - p0] }; },
  'kaiki2-j2': v => { const mu = (A, x) => pois(solve(m => Math.log(m) - Math.log(A) - v.a - v.b * x, 1e-6, 100)); return { ans: mu(v.A, 1) + mu(v.B, 0), steps: [null, mu(1, 0), mu(v.A, 1), mu(v.A, 1) + mu(v.B, 0)] }; },
  'kaiki2-j3': v => { // u の分布を直接積分して、買う確率を出す
    const nd = (u, m, s) => Math.exp(-((u - m) ** 2) / 2 / s / s) / s / Math.sqrt(2 * Math.PI), buy = x => { const m = v.a + v.b * x; return integ(u => nd(u, m, v.s), v.c, Math.max(m, v.c) + 9 * v.s); };
    const q = p => { let lo = -8, hi = 8; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (integ(u => nd(u, 0, 1), -9, m) > p) hi = m; else lo = m; } return (lo + hi) / 2; };
    const at = P => solve(x => buy(x) - P, 0, 40); return { ans: at(v.P), steps: [null, q(buy(3)) - q(buy(2)), at(0.5), at(v.P)] }; },
};
