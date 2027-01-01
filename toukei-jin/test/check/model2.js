// 問題とは別の方法: 事前分布×尤度を細かい格子の上で直接計算し、合計・平均・最大の位置を数値で出す
const phi = (x, m, s2) => Math.exp(-((x - m) ** 2) / 2 / s2) / Math.sqrt(2 * Math.PI * s2);
const grid = (f, a, b, n = 20000) => { // 正規化定数、平均、分散、頂上
  const h = (b - a) / n; let Z = 0, M = 0, Q = 0, top = -1, at = 0;
  for (let i = 0; i < n; i++) { const x = a + (i + .5) * h, y = f(x); Z += y; M += x * y; Q += x * x * y; if (y > top) top = y, at = x; }
  return { Z: Z * h, mean: M / Z, var: Q / Z - (M / Z) ** 2, top: at };
};
const lik = (x, t) => x.reduce((p, y) => p * (y ? t : 1 - t), 1); // コインを1回ずつかける
const coin = (n, y) => Array.from({ length: n }, (_, i) => i < y);
module.exports = {
  // 対数尤度が、どの分布の密度の対数と同じ形（同じ関数の足し合わせ）で書けるかを、最小二乗の残差で調べる
  'model2-s4': v => {
    const Ldat = { pois: t => 7 * Math.log(t) - 4 * t, bin: t => 7 * Math.log(t) + 3 * Math.log(1 - t), norm: t => -[0.3, 1.1, -0.4].reduce((s, x) => s + (x - t) ** 2 / 2, 0), exp: t => 4 * Math.log(t) - 9 * t }[v.k];
    const fam = { ガンマ分布: [Math.log, t => t], ベータ分布: [Math.log, t => Math.log(1 - t)], 正規分布: [t => t, t => t * t] };
    const ts = Array.from({ length: 40 }, (_, i) => 0.02 + i * 0.024), fit = fs => { // 定数と2つの関数への回帰の残差平方和（グラム・シュミット）
      let r = ts.map(Ldat); const B = [];
      for (const f of [() => 1, ...fs]) { let b = ts.map(f); for (const q of B) { const c = b.reduce((s, x, i) => s + x * q[i], 0); b = b.map((x, i) => x - c * q[i]); } const n = Math.sqrt(b.reduce((s, x) => s + x * x, 0)); B.push(b.map(x => x / n)); }
      for (const q of B) { const c = r.reduce((s, x, i) => s + x * q[i], 0); r = r.map((x, i) => x - c * q[i]); }
      return r.reduce((s, x) => s + x * x, 0);
    };
    const hit = Object.keys(fam).filter(k => fit(fam[k]) < 1e-12);
    return hit.length === 1 ? hit[0] : '候補が ' + hit.join('と');
  },
  'model2-j1': v => { const x = coin(v.n, v.y), g = grid(t => t ** (v.a - 1) * (1 - t) ** (v.b - 1) * lik(x, t), 0, 1); return { ans: g.top, steps: [null, g.mean, null, g.top] }; },
  'model2-j2': v => { // 平均が y になるデータを作り、1個ずつ尤度をかける
    const x = Array.from({ length: v.n }, (_, i) => v.y + (i - (v.n - 1) / 2) * 1.5), g = grid(t => x.reduce((p, a) => p * phi(a, t, v.s) * 20, phi(t, v.m, v.t)), v.m - 60, v.m + 70);
    const flat = grid(t => x.reduce((p, a) => p * phi(a, t, v.s) * 20, 1), v.y - 60, v.y + 60), a = 1 / v.t, b = 1 / flat.var, k = Math.min(a, b), r = z => String(+(z / k).toFixed(4));
    return { ans: g.mean, steps: [flat.var, `${r(a)}：${r(b)}`, g.var, g.mean] }; },
  'model2-j3': v => { // 正規化した事後密度で比を出す
    const x = coin(v.n, v.y), f = t => 2 * t * lik(x, t), Z = grid(f, 0, 1).Z, d = t => f(t) / Z, a1 = Math.min(1, d(v.p) / d(v.t)), w = v.u <= a1 ? v.p : v.t, a2 = Math.min(1, d(v.r) / d(w)); return { ans: a2, steps: [null, a1, w, a2] }; },
  'boss-model-1': v => { const po = (k, t) => { let r = Math.exp(-t); for (let i = 1; i <= k; i++) r *= t / i; return r; }, f = t => t ** (v.a - 1) * Math.exp(-v.b * t) * v.y.reduce((p, k) => p * po(k, t), 1), g = grid(f, 0, 30), P = grid(t => f(t) * po(0, t), 0, 30).Z / g.Z; return { ans: P, steps: [null, g.mean, null, P] }; },
};
