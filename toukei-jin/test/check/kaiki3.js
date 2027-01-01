// 問題とは別の方法で答えを出す: カプラン・マイヤーは打ち切りの重みを右へ配り直す方法、比例ハザードは微分方程式、部分尤度は格子の上での最大化
const best = (f, lo, hi) => { for (let k = 0; k < 14; k++) { let b = lo, v = -Infinity; const h = (hi - lo) / 100; for (let i = 0; i <= 100; i++) { const x = lo + h * i, y = f(x); if (y > v) v = y, b = x; } lo = Math.max(1e-6, b - h); hi = b + h; } return (lo + hi) / 2; };
module.exports = {
  'kaiki3-s2': v => /までの年数/.test(v.t) ? '比例ハザードモデル' : 'トービットモデル',
  'kaiki3-s5': v => { let a = 1; for (let t = 1; t < 99; t++) { const i = v.t.indexOf(t); if (i >= 0) a = v.S[i]; if (1 - a >= 0.5) return t + 'か月'; } },
  'kaiki3-j1': v => { // 全員に 1/n の重みを置き、打ち切りの人の重みを、その後ろの人に等しく配り直す
    const n = v.x.length, w = v.x.map(() => 1 / n); v.c.forEach((c, i) => { if (c && i < n - 1) { for (let j = i + 1; j < n; j++) w[j] += w[i] / (n - 1 - i); w[i] = 0; } });
    const S = t => v.x.reduce((s, x, i) => s + (x > t ? w[i] : 0), 0), ev = v.x.filter((_, i) => !v.c[i]), ct = v.x[v.c.indexOf(1)], K = ev.find(t => t > ct);
    return { ans: S(ev[3]), steps: [null, v.x.filter(x => x >= K).length, S(ev[2]), S(ev[3])] }; },
  'kaiki3-j2': v => { // 行列の形で、層ごとにまとめて計算する
    const layer = (W, x, f) => W.map(w => f([...x, 1].reduce((s, xi, i) => s + xi * w[i], 0))), h = layer([v.a, v.b], v.x, u => (u + Math.abs(u)) / 2), s = layer([v.o], h, u => u)[0];
    return { ans: (1 + Math.tanh(s / 2)) / 2, steps: [h[0], h[1], s, (1 + Math.tanh(s / 2)) / 2] }; },
  'kaiki3-j3': v => { // S′=−h(t)S を小さな刻みで解く
    const run = m => { const n = 20000, d = v.T / n; let S = 1, H = 0; for (let i = 0; i < n; i++) { const h = m * v.k * (i + 0.5) * d; H += h * d; S *= (1 - h * d / 2) / (1 + h * d / 2); } return { S, H }; };
    const a = run(1), b = run(Math.exp(v.b)), up = a.S > b.S; return { ans: b.S, steps: [a.H, a.S, `$S_1=S_0^{${+(b.H / a.H).toFixed(1)}}$`, up === v.r > 1 ? b.S : NaN] }; },
  'boss-kaiki-1': v => { // 記録から部分尤度の対数を直接計算して最大化する
    const part = (p, r) => p ** r[1] / v.d.filter(q => q[0] >= r[0]).reduce((s, q) => s + p ** q[1], 0), ev = v.d.filter(r => r[2]), phi = best(p => ev.reduce((s, r) => s + Math.log(part(p, r)), 0), 0.01, 20);
    return { ans: phi, steps: [null, null, part(phi, ev[2]), phi] }; },
};
