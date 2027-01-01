// 問題とは別の方法: 同時密度の数値積分、乱数（種を固定）、確率の数値積分で答えを出す
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const sum = (f, a, b, n = 4000) => { const h = (b - a) / n; let s = 0; for (let i = 0; i < n; i++) s += f(a + (i + .5) * h); return s * h; };
// 2変量正規分布の同時密度（定数は省く）。S = [V[X], Cov, V[Y]]
const joint = (m, [a, c, b]) => { const D = a * b - c * c; return (x, y) => { const p = x - m[0], q = y - m[1]; return Math.exp(-(b * p * p - 2 * c * p * q + a * q * q) / 2 / D); }; };
// 1次元の密度から、平均・標準偏差・k を超える確率
const sm = (f, a, b, k) => { const Z = sum(f, a, b), M = sum(x => x * f(x), a, b) / Z; return { M, sd: Math.sqrt(sum(x => (x - M) ** 2 * f(x), a, b) / Z), P: sum(f, k, b) / Z }; };
// 同時密度を格子に並べて、2変数の関数の平均を出す
const mean2 = (d, m, S, g, n = 240) => { const A = 7 * Math.sqrt(S[0]), B = 7 * Math.sqrt(S[2]); let z = 0, s = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = m[0] - A + 2 * A * (i + .5) / n, y = m[1] - B + 2 * B * (j + .5) / n, w = d(x, y); z += w; s += w * g(x, y); } return s / z; };
module.exports = {
  'bunpu1-s5': v => { const r = rng(7), N = 150000; let a = 0, b = 0; for (let i = 0; i < N; i++) { let t = 0; for (let k = 0; k < v.k; k++) t -= v.m * Math.log(1 - r()); a += t; b += t * t; } a /= N; b = b / N - a * a; return `α=${Math.round(a * a / b)}、β=${Math.round(b / a)}`; },
  'bunpu1-s6': v => { const f = () => 1 / v.w, M = sum(x => x * f(x), 0, v.w); return String(+sum(x => (x - M) ** 2 * f(x), 0, v.w).toFixed(3)); },
  'bunpu1-j1': v => { // X=x で切った断面の密度
    const c = v.r * v.sx * v.sy, d = joint([v.mx, v.my], [v.sx ** 2, c, v.sy ** 2]), q = sm(y => d(v.x, y), v.my - 60, v.my + 60, v.c), X = sm(x => Math.exp(-((x - v.mx) ** 2) / 2 / v.sx ** 2), v.mx - 60, v.mx + 60, 0); return { ans: q.P, steps: [(v.x - X.M) / X.sd, q.M, q.sd, q.P] }; },
  'bunpu1-j2': v => { // T=t となる線の上で同時密度を足して、T の密度を作る
    const d = joint(v.m, v.S), A = 8 * Math.sqrt(v.S[0]), f = t => sum(x => d(x, t - 2 * x), v.m[0] - A, v.m[0] + A, 300), q = (() => { const lo = -200, hi = 600, n = 3200, h = (hi - lo) / n, t = Array.from({ length: n }, (_, i) => lo + (i + .5) * h), y = t.map(f), Z = y.reduce((p, r) => p + r), M = t.reduce((p, x, i) => p + x * y[i], 0) / Z; return { M, V: t.reduce((p, x, i) => p + (x - M) ** 2 * y[i], 0) / Z, P: t.reduce((p, x, i) => p + (x > v.c ? y[i] : 0), 0) / Z }; })();
    const [a, c, b] = v.S, forms = { [`4×${a}+${b}+4×${c}`]: 4 * a + b + 4 * c, [`2×${a}+${b}+2×${c}`]: 2 * a + b + 2 * c, [`4×${a}+${b}`]: 4 * a + b, [`4×${a}+${b}+2×${c}`]: 4 * a + b + 2 * c };
    return { ans: q.P, steps: [q.M, Object.keys(forms).find(k => Math.abs(forms[k] - q.V) < 0.5), Math.sqrt(q.V), q.P] }; },
  'bunpu1-j3': v => { // k番目に終わる時刻が t を超える確率＝「t までに終わったのが k 人未満」を、二項確率で足して積分する
    const C = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return r; };
    const E = k => sum(t => { const p = 1 - Math.exp(-t / v.m); let s = 0; for (let i = 0; i < k; i++) s += C(v.n, i) * p ** i * (1 - p) ** (v.n - i); return s; }, 0, 40 * v.m, 20000);
    const one = E(1), t = 5; // 残り時間の平均: 1人の時間が t を超えた場合だけを集める
    const rest = sum(x => x * Math.exp(-(t + x) / v.m), 0, 60 * v.m, 40000) / sum(x => Math.exp(-(t + x) / v.m), 0, 60 * v.m, 40000);
    return { ans: E(v.n), steps: [null, one, `平均${+rest.toFixed(2)}分の指数分布`, E(2) - one, E(v.n)] }; },
  'boss-bunpu-1': v => { // 合計が s になる線の上で、同時密度を切り出す
    const d = joint(v.m, v.S), q = sm(x => d(x, v.s - x), v.m[0] - 200, v.m[0] + 200, v.k), ms = v.m[0] + v.m[1];
    return { ans: q.P, steps: [mean2(d, v.m, v.S, (x, y) => (x + y - ms) ** 2), mean2(d, v.m, v.S, (x, y) => (x - v.m[0]) * (x + y - ms)), q.M, q.sd, q.P] }; },
};
