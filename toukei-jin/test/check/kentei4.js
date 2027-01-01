// 問題とは別の方法で答えを出す: 全部の並べ方の総当たり、値の大小の組の数え上げ、漸化式で作った正確な分布、数値積分
const sum = a => a.reduce((p, q) => p + q, 0), range = n => Array.from({ length: n }, (_, i) => i + 1);
const pick = (a, b) => a.filter((_, i) => b >> i & 1), rest = (a, b) => a.filter((_, i) => !(b >> i & 1)), pop = b => b.toString(2).split('1').length - 1;
const wins = (a, b) => sum(a.map(x => b.filter(y => y < x).length));                 // a の値が b の値より大きい組の数
const perms = a => { const o = [], p = [...a]; (function go(k) { if (k === p.length) return o.push([...p]); for (let i = k; i < p.length; i++) { [p[k], p[i]] = [p[i], p[k]]; go(k + 1); [p[k], p[i]] = [p[i], p[k]]; } })(0); return o; };
const upper = z => { let s = 0; const h = 1e-3; for (let x = z + h / 2; x < 9; x += h) s += Math.exp(-x * x / 2) * h; return s / Math.sqrt(2 * Math.PI); };
// 1..n の符号を1つずつ増やして作る、正の順位の合計の正確な分布
const signed = n => range(n).reduce((d, r) => { const e = Array(d.length + r).fill(0); d.forEach((c, i) => { e[i] += c / 2; e[i + r] += c / 2; }); return e; }, [1]);
const mv = d => { const m = sum(d.map((p, i) => p * i)); return [m, sum(d.map((p, i) => p * (i - m) ** 2))]; };
// 1..N から m 個を選ぶ合計の正確な分布
const rankDist = (N, m) => { const S = N * (N + 1) / 2, D = range(m + 1).map(() => new Float64Array(S + 1)); D[0][0] = 1; for (let r = 1; r <= N; r++) for (let k = Math.min(m, r); k > 0; k--) for (let s = S; s >= r; s--) D[k][s] += D[k - 1][s - r]; const t = sum([...D[m]]); return [...D[m]].map(x => x / t); };
const corr = (x, y) => { const a = sum(x) / x.length, b = sum(y) / y.length, c = (u, p, w, q) => sum(u.map((t, i) => (t - p) * (w[i] - q))); return c(x, a, y, b) / Math.sqrt(c(x, a, x, a) * c(y, b, y, b)); };
const tau = (x, y) => { let s = 0, k = 0; for (let i = 0; i < x.length; i++) for (let j = 0; j < i; j++) s += Math.sign((x[i] - x[j]) * (y[i] - y[j])), k++; return s / k; };

module.exports = {
  'kentei4-s2': v => (v.g === 1 ? 'スピアマンの順位相関係数' : v.g > 2 ? 'クラスカル・ウォリス検定' : v.pair ? '符号付き順位検定' : 'ウィルコクソンの順位和検定'),
  'kentei4-s5': v => { const t = v.x.find((a, i) => v.x.indexOf(a) !== i); return String(v.x.filter(a => a < t).length + v.x.filter(a => a === t).length / 2 + 0.5); },
  'kentei4-s6': v => { for (let b = 0; b < 2 ** v.n; b++) if (sum(pick(range(v.n), b)) === v.W) return String(sum(rest(range(v.n), b))); },
  'kentei4-s8': v => { // 平均順位のずれ（重み付きの合計が0）が動ける次元を、行列の階数で数える
    const P = range(v.k).map(i => range(v.k).map(j => (i === j ? 1 : 0) - 1 / v.k)); let r = 0;
    for (let c = 0; c < v.k; c++) { const p = P.slice(r).findIndex(x => Math.abs(x[c]) > 1e-9); if (p < 0) continue; [P[r], P[r + p]] = [P[r + p], P[r]]; for (let i = r + 1; i < v.k; i++) { const f = P[i][c] / P[r][c]; P[i] = P[i].map((x, j) => x - f * P[r][j]); } r++; }
    return `自由度${r}のカイ二乗分布`; },

  'kentei4-j1': v => { // 順位を使わず、「Aの値がBの値より大きい組の数」（マン・ホイットニーのU）で、全部の分け方を比べる
    const all = [...v.a, ...v.b], m = v.a.length, u = wins(v.a, v.b); let t = 0, c = 0;
    for (let b = 0; b < 2 ** all.length; b++) if (pop(b) === m) { t++; if (wins(pick(all, b), rest(all, b)) <= u) c++; }
    return { ans: c / t, steps: [u + m * (m + 1) / 2, t, c, c / t] }; },
  'kentei4-j2': v => { // 正確な分布を漸化式で作る
    const n = v.d.length, w = sum(v.d.filter(x => x < 0).map(x => v.d.filter(y => Math.abs(y) <= -x).length)), p = sum(signed(n).slice(0, w + 1)); return { ans: p, steps: [w, 1 / signed(n)[0], p / signed(n)[0], p] }; },
  'kentei4-j3': v => { // 720通りの並べ替えを全部作り、平均の差の絶対値をそのまま比べる
    const d = a => (a[0] + a[1] + a[2] - a[3] - a[4] - a[5]) / 3, P = perms([...v.a, ...v.b]), o = d([...v.a, ...v.b]), two = P.filter(a => Math.abs(d(a)) >= Math.abs(o) - 1e-9).length / 720, one = P.filter(a => d(a) <= o + 1e-9).length / 36;
    return { ans: two, steps: [P.length / 36, null, one, two] }; },
  'kentei4-j4': v => { // 順位の差の2乗の公式と、順位どうしの相関係数の両方で確かめる
    const rk = a => a.map(x => a.filter(y => y <= x).length), X = rk(v.x), Y = rk(v.y), r = 1 - 6 * sum(X.map((a, i) => (a - Y[i]) ** 2)) / (5 * 24);
    if (Math.abs(r - corr(X, Y)) > 1e-9) throw Error('2つの計算が合わない');
    return { ans: r, steps: [null, sum(X.map(x => x * x)) - 45, sum(X.map((a, i) => a * Y[i])) - 45, r] }; },
  'kentei4-j5': v => { // 教科書の計算式と、順位を並べ直した一元配置の平方和で確かめる
    const N = 12, all = v.g.flat(); if (new Set(all).size !== N || Math.max(...all) !== N) throw Error('順位が1から12になっていない');
    const H = 12 / N / (N + 1) * sum(v.g.map(r => sum(r) ** 2 / 4)) - 3 * (N + 1), T = sum(all.map(x => (x - 6.5) ** 2)), Wi = sum(v.g.flatMap(r => r.map(x => (x - sum(r) / 4) ** 2)));
    return { ans: H, steps: [sum(all) / N, T - Wi, T / (N - 1), H] }; },
  'kentei4-j6': v => { // 全部の並び方で、順位相関係数を定義どおりに計算する
    const a = range(v.p.length), t = tau(a, v.p), P = perms(a), c = P.filter(p => tau(a, p) >= t - 1e-9).length, G = a.length * (a.length - 1) / 2; return { ans: c / P.length, steps: [(1 - t) * G / 2, t, P.length, c, c / P.length] }; },

  'boss-kentei-1': v => { const [E, V] = mv(rankDist(v.m + v.n, v.m)), z = (v.W - E) / Math.sqrt(V); return { ans: 2 * upper(z), steps: [E, null, z, 2 * upper(z)] }; },
  'boss-kentei-2': v => { const n = v.d.length, neg = v.d.filter(x => x < 0).length; let c = 0; for (let b = 0; b < 2 ** n; b++) if (pop(b) <= neg) c++;
    const w = sum(v.d.filter(x => x > 0).map(x => v.d.filter(y => Math.abs(y) <= x).length)), [E, V] = mv(signed(n)); return { ans: (w - E) / Math.sqrt(V), steps: [c / 2 ** n, w, E, V, (w - E) / Math.sqrt(V)] }; },
};
