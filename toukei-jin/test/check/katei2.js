// 問題とは別の方法で答えを出す: 漸化式のくり返し、起こりうる結果の総当たり、スペクトルの数値積分、残差の列の実物づくり
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const dot = (x, y) => x.reduce((s, t, i) => s + t * y[i], 0);
function rng(seed) { return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// 連立方程式（掃き出し法）
function solve(A, b) { const n = b.length, M = A.map((r, i) => [...r, b[i]]); for (let i = 0; i < n; i++) { let p = i; for (let k = i; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k; [M[i], M[p]] = [M[p], M[i]]; for (let k = 0; k < n; k++) if (k !== i) { const c = M[k][i] / M[i][i]; for (let j = i; j <= n; j++) M[k][j] -= c * M[i][j]; } } return M.map((r, i) => r[n] / r[i]); }
// 係数（1, ψ1, ψ2, …）から自己相関、そこから連立方程式で偏自己相関
const acfOf = psi => range(0, 8).map(h => dot(psi.slice(0, psi.length - h), psi.slice(h))).map((g, _, a) => g / a[0]);
const pacfOf = r => range(1, 8).map(k => solve(range(0, k - 1).map(i => range(0, k - 1).map(j => r[Math.abs(i - j)])), range(1, k).map(i => r[i]))[k - 1]);
const cutAt = x => { let c = 0; x.forEach((t, i) => { if (Math.abs(t) > 0.01) c = i + 1; }); return c; };
const psiAR = ph => { const y = []; for (let t = 0; t < 400; t++) y.push((t === 0 ? 1 : 0) + ph.reduce((s, p, i) => s + p * (y[t - 1 - i] || 0), 0)); return y; };
const psiMA = th => [1, ...th, ...Array(20).fill(0)];
// 起こりうる結果を全部並べる。大きさ n の ±1 の組
const signs = n => range(0, 2 ** n - 1).map(b => range(0, n - 1).map(i => (b >> i & 1 ? 1 : -1)));
const mean = x => x.reduce((a, b) => a + b, 0) / x.length, cov = (x, y) => { const a = mean(x), b = mean(y); return mean(x.map((t, i) => (t - a) * (y[i] - b))); };
const DW = e => { let s = 0; for (let t = 1; t < e.length; t++) s += (e[t] - e[t - 1]) ** 2; return s / dot(e, e); };

module.exports = {
  'katei2-s5': v => { // 候補のモデルのグラフを計算し、「切れる所」が問題文と合うものを探す
    const M = { 'AR(1)': psiAR([0.7]), 'AR(2)': psiAR([0.5, 0.3]), 'MA(1)': psiMA([0.8]), 'MA(2)': psiMA([0.6, 0.7]) };
    for (const k in M) { const r = acfOf(M[k]), p = pacfOf(r), a = cutAt(r.slice(1)), b = cutAt(p); if (v.k === 'AR' ? b === v.n && a > 4 : a === v.n && b > 4) return k; } },
  'katei2-s6': v => { // 自己共分散のフーリエ変換で、低い所と高い所の強さを比べる
    const r = acfOf(psiAR([v.f])).concat(range(9, 60).map(h => v.f ** h)), f = w => r.reduce((s, x, h) => s + (h ? 2 : 1) * x * Math.cos(w * h), 0), a = [0.1, 1, 2, 3].map(f);
    return a.every((x, i) => !i || x < a[i - 1] - 1e-6) ? '低い周波数ほど大きい' : a.every((x, i) => !i || x > a[i - 1] + 1e-6) ? '高い周波数ほど大きい' : 'どの周波数でも同じ大きさ'; },
  'katei2-s7': v => { // 周期の候補ごとに波を作り、実際にペリオドグラムの山が 1/n に来るものを探す
    const T = 840; for (const c of [5, 7, 8, 10, 12, 14, 24]) { const y = range(1, T).map(t => Math.cos(2 * Math.PI * t / c + 1)); let b = 0, k0 = 0; for (let k = 1; k <= T / 2; k++) { let p = 0, q = 0; for (let t = 1; t <= T; t++) p += y[t - 1] * Math.cos(2 * Math.PI * k * t / T), q += y[t - 1] * Math.sin(2 * Math.PI * k * t / T); if (p * p + q * q > b) b = p * p + q * q, k0 = k; } if (Math.abs(k0 / T - 1 / v.n) < 1e-9) return `${c}${v.u}を1周期とする、くり返しがある`; } },
  'katei2-s8': v => { // 3種類の並び方の残差を作り、DW比が最も近いものを選ぶ
    const g = rng(7), z = range(1, 4000).map(() => g() + g() + g() + g() - 2), mk = f => { let p = 0; return z.map(x => (p = f * p + x)); };
    const c = [['正の残差が続き、負の残差も続きやすい', mk(0.8)], ['正と負の残差が、交互に入れ替わりやすい', mk(-0.8)], ['正と負の残差が、規則なくばらばらに並ぶ', mk(0)]];
    return c.sort((a, b) => Math.abs(DW(a[1]) - v.d) - Math.abs(DW(b[1]) - v.d))[0][0]; },

  'katei2-j1': v => { // 空の水槽から始めて、平均と分散を1日ずつ進める
    let m = 0, s = 0; for (let t = 0; t < 400; t++) { m = m - (1 - v.f) * m + v.m; s = s * v.f * v.f + v.s2; } return { ans: Math.sqrt(s), steps: [null, m, null, Math.sqrt(s)] }; },
  'katei2-j2': v => { // 移動平均のフィルターのスペクトラムを数値積分して自己相関を出す
    const N = 2000, H = w => (Math.abs(w) < 1e-9 ? 1 : (Math.sin(v.k * w / 2) / Math.sin(w / 2) / v.k) ** 2), g = h => range(0, N - 1).reduce((s, i) => { const w = (i + 0.5) * Math.PI / N; return s + H(w) * Math.cos(h * w); }, 0) / N;
    return { ans: g(v.h) / g(0), steps: [null, range(0, v.k - 1).filter(d => d >= v.h && d < v.h + v.k).length, null, g(v.h) / g(0)] }; },
  'katei2-j3': v => { // 条件に合う残差の列を実際に作り、定義どおりに計算する
    const r = rng(v.n), e = range(1, v.n).map(() => r() * 4 - 2); e[0] = v.a; e[v.n - 1] = v.b;
    for (let it = 0; it < 500; it++) {
      const f = [dot(e, e) - v.S, dot(e.slice(1), e.slice(0, -1)) - v.P, e.reduce((a, b) => a + b)], J = [[], [], []];
      for (let i = 1; i < v.n - 1; i++) J[0].push(2 * e[i]), J[1].push(e[i - 1] + e[i + 1]), J[2].push(1);
      const c = solve(J.map(a => J.map(b => dot(a, b))), f); for (let i = 1; i < v.n - 1; i++) e[i] -= 0.5 * (J[0][i - 1] * c[0] + J[1][i - 1] * c[1] + J[2][i - 1] * c[2]);
    }
    if (Math.abs(dot(e, e) - v.S) > 1e-9 || Math.abs(dot(e.slice(1), e.slice(0, -1)) - v.P) > 1e-9) throw Error('条件に合う残差が作れない');
    return { ans: DW(e), steps: [null, dot(e.slice(1), e.slice(1)), DW(e) * dot(e, e), DW(e)] }; },
  'katei2-j4': v => { // ε を ±σ の2通りとして、2日後の値を全部並べる
    const y = signs(2).map(([a, b]) => { let x = v.x; x = v.f * x + v.s * a; return v.f * x + v.s * b; }); return { ans: Math.sqrt(cov(y, y)), steps: [null, mean(y), null, Math.sqrt(cov(y, y))] }; },
  'katei2-j5': v => { // 2つ前までの値での回帰（ユール・ウォーカー方程式）の最後の係数が、偏自己相関になる
    const R = [[1, v.a, v.b], [v.a, 1, v.a], [v.b, v.a, 1]], q = (x, y) => dot(x, R.map(r => dot(r, y))), b = R[0][1] / R[1][1], e = [1, -b, 0], f = [0, -b, 1], p = solve([[1, v.a], [v.a, 1]], [v.a, v.b])[1];
    return { ans: p, steps: [null, q(e, e), q(e, f), p] }; },
  'katei2-j6': v => { // 6つのノイズを ±標準偏差 として、水位を3日分動かした結果を全部並べる
    const d = signs(6).map(([a, b, x, y, z]) => { const e = Math.sqrt(v.e), o = Math.sqrt(v.o), m0 = 50, m1 = m0 + e * a, m2 = m1 + e * b, Y = [m0 + o * x, m1 + o * y, m2 + o * z]; return [Y[2] - Y[1], Y[1] - Y[0]]; }), A = d.map(x => x[0]), B = d.map(x => x[1]);
    return { ans: cov(A, B) / Math.sqrt(cov(A, A) * cov(B, B)), steps: [null, cov(A, A), cov(A, B), cov(A, B) / cov(A, A)] }; },
};
