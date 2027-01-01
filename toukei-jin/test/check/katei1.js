// 問題とは別の方法で答えを出す: 時間を細かく刻む、数値積分、全部の並びを数える、分布を数値で作る
const integ = (f, a, b, n = 20000) => { let s = 0; const h = (b - a) / n; for (let i = 0; i < n; i++) s += f(a + (i + .5) * h); return s * h; };
const phi = x => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI);
const tail = z => integ(phi, z, 10);
const pois = (L, n) => { let p = Math.exp(-L); for (let i = 1; i <= n; i++) p *= L / i; return p; };
const r = (x, d = 6) => String(+x.toFixed(d));
// 長さ1の動きを N(u, g^2) とし、区間 [a,b) と [c,d) の増分の共分散を、刻みごとに足す
const cov = (g, a, b, c, d, h = 0.01) => { let s = 0; for (let i = 0; i < Math.max(b, d) / h - 1e-9; i++) { const t = (i + .5) * h; if (t > a && t < b && t > c && t < d) s += g * g * h; } return s; };
module.exports = {
  'katei1-s5': v => { let p = { 0: 1 }; for (let i = 0; i < v.n; i++) { const q = {}; for (const k in p) for (const d of [1, -1]) q[+k + d] = (q[+k + d] || 0) + p[k] / 2; p = q; } let m = 0, s = 0; for (const k in p) m += k * p[k], s += k * k * p[k]; return r(Math.sqrt(s - m * m)) + '歩'; },
  'katei1-s6': v => { const L = 1 / v.m, f = x => L * Math.exp(-L * x), Z = integ(f, v.w, 60 * v.m, 200000); return r(integ(x => (x - v.w) * f(x), v.w, 60 * v.m, 200000) / Z, 3) + '分'; },
  'katei1-s7': v => r(integ(x => Math.exp(-v.a * x / 60) * Math.exp(-v.b * x / 60), 0, 3000, 300000), 3) + '分',
  'katei1-s8': v => r(cov(1, 0, v.s, 0, v.t), 4),
  'katei1-j1': v => { const L = 1 / v.m, P = integ(x => L ** 3 * x * x / 2 * Math.exp(-L * x), v.t, v.t + 80 * v.m, 200000); let m = 0; for (let k = 0; k < 60; k++) m += k * pois(v.t / v.m, k); return { ans: P, steps: [null, m, null, P] }; },
  'katei1-j2': v => { // 電話がアプリより先に来る確率を積分で出し、n 件の並びを全部数える
    const p = integ(x => v.a * Math.exp(-v.a * x) * Math.exp(-v.b * x), 0, 40, 200000); let P = 0; for (let b = 0; b < 1 << v.n; b++) { let k = 0, q = 1; for (let i = 0; i < v.n; i++) b >> i & 1 ? (k++, q *= p) : q *= 1 - p; if (k === v.k) P += q; }
    return { ans: P, steps: [1 / integ(x => Math.exp(-(v.a + v.b) * x), 0, 40, 200000), p, `$n=${v.n}$、$p=${r(p, 5)}$ の二項分布`, P] }; },
  'katei1-j3': v => { const c = cov(v.g, 0, v.s, 0, v.t), a = Math.sqrt(cov(v.g, 0, v.s, 0, v.s)), b = Math.sqrt(cov(v.g, 0, v.t, 0, v.t)); return { ans: c / a / b, steps: [null, c, b, c / a / b] }; },
  'katei1-j4': v => { const d = v.t - v.s, sd = Math.sqrt(cov(v.g, v.s, v.t, v.s, v.t)), M = integ(y => (v.x + y) * phi((y - v.u * d) / sd) / sd, v.u * d - 9 * sd, v.u * d + 9 * sd), P = integ(y => phi((y - v.u * d) / sd) / sd, v.c - v.x, v.u * d + 10 * sd); return { ans: P, steps: [null, M, sd, P] }; },
  'katei1-j5': v => { // 点差 −2〜2 の分布を1点ずつ進める
    let d = [0, 0, 1, 0, 0], two; for (let i = 0; i < 4000; i++) { d = [d[0] + (1 - v.p) * d[1], (1 - v.p) * d[2], v.p * d[1] + (1 - v.p) * d[3], v.p * d[2], d[4] + v.p * d[3]]; if (i === 1) two = d[2]; } return { ans: d[4], steps: [null, two, null, d[4]] }; },
  'katei1-j6': v => { // 強度を変えても同じになることを確かめながら、条件つき確率を定義どおりに出す
    const f = L => { let s = 0; for (let k = 1; k <= v.n; k++) s += pois(L * v.x, k) * pois(L * (v.T - v.x), v.n - k); return s / pois(L * v.T, v.n); }, A = f(0.01), B = f(0.2); if (Math.abs(A - B) > 1e-9) throw Error('強度で変わる'); return { ans: A, steps: [null, null, 1 - A, A] }; },
  'boss-katei-2': v => { // 1件の金額を m±s の2点分布とし、合計額の分布を1円も近似せずに作る
    const L = v.L * v.t; let m = 0, q = 0, n1 = 0; for (let n = 0; n < 400; n++) { const w = pois(L, n); n1 += n * w; let b = .5 ** n; for (let k = 0; k <= n; k++) { const x = k * (v.m + v.s) + (n - k) * (v.m - v.s); m += w * b * x; q += w * b * x * x; b *= (n - k) / (k + 1); } }
    const sd = Math.sqrt(q - m * m), P = tail((v.c - m) / sd); return { ans: P, steps: [n1, m, null, sd, P] }; },
};
