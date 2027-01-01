// 問題とは別の方法で答えを出す: 選び方の全部の書き出しと、確率の足し算
const lc = (n, k) => { let s = 0; for (let i = 1; i <= k; i++) s += Math.log(n - k + i) - Math.log(i); return s; };
// 半分が +s、半分が −s の N 人（母分散は s²）から n 人を選ぶ。+s の人数は超幾何分布なので、標本平均の分散を足し算で出す
const seOf = (N, n, s) => { const H = N / 2; let p0 = 0, m = 0, q = 0; for (let k = Math.max(0, n - H); k <= Math.min(H, n); k++) { const p = Math.exp(lc(H, k) + lc(H, n - k) - lc(N, n)), x = (2 * k - n) * s / n; p0 += p; m += p * x; q += p * x * x; } return Math.sqrt(q / p0 - (m / p0) ** 2); };
const comb = (a, k) => (k === 0 ? [[]] : a.flatMap((x, i) => comb(a.slice(i + 1), k - 1).map(c => [x, ...c])));
const mean = a => a.reduce((p, q) => p + q, 0) / a.length, vr = a => { const m = mean(a); return mean(a.map(x => x * x)) - m * m; };
module.exports = {
  'jikken1-s1': v => ['層化抽出', 'クラスター抽出', '2段抽出', '系統抽出'][v.i],
  'jikken1-s2': v => { // 学校 a 校、各校 b 人の小さな県で、選ばれ方を全部数える
    let hit = 0, all = 0; for (let s = 0; s < v.a; s++) for (let t = 0; t < v.b; t++) { all++; if (s === 0 && t === 0) hit++; } return `$\\frac{${hit}}{${all}}$`; },
  'jikken1-j1': v => { // 人数を1人ずつ増やして、初めて条件を満たす所を探す
    let n = 1; while (seOf(v.N, n, v.s) > v.c) n++; let m = 1; while (v.s / Math.sqrt(m) > v.c + 1e-12) m++; return { ans: n, steps: [m, seOf(v.N, m, v.s), null, n] }; },
  'jikken1-j2': v => { // 層ごとに ±標準偏差 の復元抽出を考え、割り当てを1人ずつ変えて分散が最も小さい所を探す
    const T = v.N[0] + v.N[1], one = (n, s) => { let q = 0; for (let k = 0; k <= n; k++) q += Math.exp(lc(n, k) - n * Math.log(2)) * ((2 * k - n) * s / n) ** 2; return q; }, V = b => (v.N[0] / T) ** 2 * one(v.n - b, v.s[0]) + (v.N[1] / T) ** 2 * one(b, v.s[1]);
    let best = 1; for (let b = 1; b < v.n; b++) if (V(b) < V(best)) best = b; let pr = 1; while (Math.abs(pr / (v.n - pr) - v.N[1] / v.N[0]) > 1e-9) pr++; return { ans: V(best) / V(pr), steps: [pr, best, null, V(pr), V(best) / V(pr)] }; },
  'jikken1-j3': v => { // 6通りの班の選び方と、924通りの6人の選び方を、全部書き出す
    const V1 = vr(comb(v.x, 2).map(g => mean(g.flat()))), V2 = vr(comb(v.x.flat(), 6).map(mean)); return { ans: V1 / V2, steps: [null, vr(v.x.map(mean)), V1, V2, V1 / V2] }; },
};
