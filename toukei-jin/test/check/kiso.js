// 問題とは別の方法で答えを出す: 数え上げ、種を固定した乱数、密度の数値積分、計画行列の階数
const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const num = (x, d = 8) => String(+x.toFixed(d)), sum = a => a.reduce((x, y) => x + y, 0), least = o => Object.keys(o).sort((a, b) => o[a] - o[b])[0];
const gauss = R => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(2 * Math.PI * R());
const rank = M => { M = M.map(r => r.slice()); let k = 0; for (let c = 0; c < M[0].length && k < M.length; c++) { let p = k; for (let i = k; i < M.length; i++) if (Math.abs(M[i][c]) > Math.abs(M[p][c])) p = i; if (Math.abs(M[p][c]) < 1e-9) continue;[M[k], M[p]] = [M[p], M[k]]; for (let i = k + 1; i < M.length; i++) { const f = M[i][c] / M[k][c]; for (let j = c; j < M[0].length; j++) M[i][j] -= f * M[k][j]; } k++; } return k; };
const lg = k => { let s = 0; for (let i = 2; i <= k; i++) s += Math.log(i); return s; }, C = (n, k) => k < 0 || k > n ? 0 : Math.exp(lg(n) - lg(k) - lg(n - k));
// 乱数の標本と、密度（定数は数値積分で決める）の累積分布の、最大のずれ
const ks = (xs, f, lo, hi) => { const n = 4000, h = (hi - lo) / n, c = [0]; for (let i = 0; i < n; i++) c.push(c[i] + f(lo + (i + .5) * h) * h); const F = x => x <= lo ? 0 : x >= hi ? 1 : c[Math.round((x - lo) / h)] / c[n]; return Math.max(...xs.map((x, i) => Math.abs(F(x) - (i + .5) / xs.length))); };
const scene = { // 場面をそのまま乱数で再現する
  hyper: R => { const box = Array(20).fill(0).fill(1, 0, 5); let a = 0; for (let i = 0; i < 4; i++) a += box.splice(Math.floor(R() * box.length), 1)[0]; return a; },
  binom: R => { let a = 0; for (let i = 0; i < 8; i++) a += R() < .5; return a; },
  geo: R => { let a = 0; while (Math.floor(R() * 6) !== 0) a++; return a; },
  nb: R => { let a = 0, s = 0; while (s < 3) R() < .7 ? s++ : a++; return a; },
  pois: R => { let a = 0; for (let i = 0; i < 300; i++) a += R() < 2 / 300; return a; }, // 1か月を300に細かく区切る
};
module.exports = {
  'kakuritsu0-s2': v => { const P = Array.from({ length: 1000 }, (_, i) => ({ ill: i < v.n, pos: i < v.n ? i < v.a : i < v.n + v.b })).filter(p => p.pos); return num(P.filter(p => p.ill).length / P.length * 100) + '%'; },
  'kakuritsu2-s2': v => { let s = 0; for (let d = 0; d < 1000; d++) s += d < Math.round(1000 * v.p) ? v.a : v.b; return num(s / 1000) + '人'; }, // 1000日分を並べて平均する
  'bunpu0-s1': v => { // 1時間を細かく区切って「ちょうどk人」の確率を出し、式に入れて同じ値になる k と λ の組を探す
    const N = 6000, p = Array(12).fill(0); p[0] = 1; for (let i = 0; i < N; i++) for (let k = 11; k >= 0; k--) p[k] = p[k] * (1 - v.L / N) + (k ? p[k - 1] * v.L / N : 0);
    const g = {}; for (let k = 0; k < 12; k++) for (let l = 1; l <= 14; l++) for (const L of [l, 1 / l]) g[`$k=${k}$、$λ=${num(L)}$`] = Math.abs(Math.exp(k * Math.log(L) - L - lg(k)) - p[v.k]); return least(g); },
  'bunpu0-s2': v => { // 平均をそろえた5つの分布のうち、乱数の結果に最も近いもの
    const R = rng(7), x = Array.from({ length: 12000 }, () => scene[v.k](R)), m = sum(x) / x.length, e = k => x.filter(y => y === k).length / x.length;
    const n = { hyper: 4, binom: 8 }[v.k] || 10, r = 3, K = Math.max(1, Math.round(20 * m / n)), q = r / (r + m);
    const f = { 二項分布: k => C(n, k) * (m / n) ** k * (1 - m / n) ** (n - k), ポアソン分布: k => Math.exp(k * Math.log(m) - m - lg(k)), 幾何分布: k => (1 / (1 + m)) * (m / (1 + m)) ** k, 負の二項分布: k => C(k + r - 1, k) * q ** r * (1 - q) ** k, 超幾何分布: k => C(K, k) * C(20 - K, n - k) / C(20, n) };
    return least(Object.fromEntries(Object.keys(f).map(d => [d, sum(Array.from({ length: 30 }, (_, k) => Math.abs(f[d](k) - e(k))))]))); },
  'bunpu2-s1': v => {
    const R = rng(11), chi = n => sum(Array.from({ length: n }, () => gauss(R) ** 2)), draw = { chi: () => chi(5), t: () => gauss(R) / Math.sqrt(chi(8) / 8), F: () => (chi(3) / 3) / (chi(8) / 8) }[v.k], x = Array.from({ length: 40000 }, draw).sort((a, b) => a - b);
    return least({ カイ二乗分布: ks(x, t => t ** 1.5 * Math.exp(-t / 2), 0, 60), t分布: ks(x, t => (1 + t * t / 8) ** -4.5, -40, 40), F分布: ks(x, t => t ** .5 * (1 + 3 * t / 8) ** -5.5, 0, 80), 標準正規分布: ks(x, t => Math.exp(-t * t / 2), -9, 9) }); },
  'bunpu2-s2': v => { // 自由度は「平均からのずれ」を作る行列の階数。標準正規分布より裾が重いことは乱数で確かめる
    const n = v.n, d = rank(Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j) - 1 / n))), R = rng(5); let far = 0; const B = 20000;
    for (let b = 0; b < B; b++) { let s = 0, q = 0; for (let i = 0; i < n; i++) { const z = gauss(R); s += z; q += z * z; } const m = s / n; far += Math.abs(m / Math.sqrt((q - n * m * m) / (n - 1) / n)) > 1.96; }
    if (far / B < .055) throw Error('裾が重くない'); return `自由度${d}のt分布`; },
  'suitei2-s2': v => { const t = 10, r = Math.sqrt(v.V); return num(sum([t + v.b - r, t + v.b + r].map(e => (e - t) ** 2)) / 2); }, // 平均と分散が条件どおりの、2つの値をとる推定量
  'suitei4-s2': v => { const w = n => { let s = 0; for (let i = 0; i < n; i++) s += 1 / n / n; return 2 * 1.96 * Math.sqrt(s); }; let m = 1; while (w(10 * m) > w(10) / v.k + 1e-9) m++; return `${m}倍`; },
  'kentei2-s1': v => { const s = v.t.replace(/（.*?）/g, ''), two = /2台|A校とB校/.test(s); return /前と後/.test(s) ? '対応のあるt検定' : /分散/.test(s) ? two ? 'F検定' : 'カイ二乗検定' : two ? '2標本のt検定（対応なし）' : '1標本のt検定'; },
  'kentei2-s2': v => { // 測定値の個数から、モデルの計画行列の階数を引く
    const X = v.n ? Array.from({ length: 2 * v.n }, (_, i) => [i % 2, ...Array.from({ length: v.n }, (_, j) => +(j === i >> 1))]) : Array.from({ length: v.a + v.b }, (_, i) => [+(i < v.a), +(i >= v.a)]); return String(X.length - rank(X)); },
  'kentei3-s1': v => { const R = rng(3), B = 3000, E = v.N / v.k; let t = 0; for (let b = 0; b < B; b++) { const c = Array(v.k).fill(0); for (let i = 0; i < v.N; i++) c[Math.floor(R() * v.k)]++; t += sum(c.map(o => (o - E) ** 2 / E)); } return String(Math.round(t / B)); }, // カイ二乗分布の平均は自由度と同じ
  'kentei3-s2': v => { const n = v.r * v.c, M = [...Array.from({ length: v.r }, (_, i) => Array.from({ length: n }, (_, k) => +(Math.floor(k / v.c) === i))), ...Array.from({ length: v.c }, (_, j) => Array.from({ length: n }, (_, k) => +(k % v.c === j)))]; return String(n - rank(M)); }, // 行と列の合計を固定した後に残る自由度
};
