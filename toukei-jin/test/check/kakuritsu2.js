const num = (x, d = 8) => String(+x.toFixed(d));
const avg = a => a.reduce((s, x) => s + x, 0) / a.length, vari = a => { const m = avg(a); return avg(a.map(x => (x - m) ** 2)); };
const integ = (f, a, b, n = 4000) => { let s = 0; const h = (b - a) / n; for (let i = 0; i < n; i++) s += f(a + (i + .5) * h); return s * h; };
module.exports = {
  'kakuritsu2-s2': v => { let s = 0; for (let d = 0; d < 1000; d++) s += d < Math.round(1000 * v.p) ? v.a : v.b; return num(s / 1000) + '人'; }, // 1000日分を並べて平均する
  'kakuritsu2-s3': v => { const a = [v.m - v.s, v.m + v.s, v.m + v.s, v.m - v.s]; return num(Math.sqrt(vari(a)) / avg(a)); }, // その平均と分散をもつデータを作って計算する
  'kakuritsu2-s4': () => { // 歪度2、尖度9の分布（指数分布）を −3倍して5を足し、数値積分で測り直す
    const E = g => integ(x => g(5 - 3 * x) * Math.exp(-x), 0, 60, 60000), m = E(y => y), s = Math.sqrt(E(y => (y - m) ** 2)), k = p => Math.round(E(y => ((y - m) / s) ** p) * 1000) / 1000;
    return `歪度は${k(3)}、尖度は${k(4)}`.replace('-', '−'); },
  'kakuritsu2-j1': v => { // 社員を1人ずつ並べて（各グループの半分は平均＋標準偏差、半分は平均−標準偏差）、全員の標準偏差を直接計算する
    const A = [], B = []; for (let i = 0; i < 10 * v.a; i++) A.push(v.m + (i % 2 ? v.s : -v.s)); for (let i = 0; i < 10 * v.b; i++) B.push(v.n + (i % 2 ? v.t : -v.t));
    const all = [...A, ...B], means = [...A.map(() => avg(A)), ...B.map(() => avg(B))], S = Math.sqrt(vari(all));
    return { ans: S, steps: [avg(all), null, vari(all) - vari(means), vari(means), S] }; },
  'kakuritsu2-j2': v => { // 目6通り×コイン6枚の出方64通りを全部並べ、先頭から目の数だけ見る
    const hit = []; for (let x = 1; x <= 6; x++) for (let c = 0; c < 64; c++) { let k = 0; for (let i = 0; i < x; i++) k += c >> i & 1; if (k === v.y) hit.push(x); }
    const six = hit.filter(x => x === 6).length; return { ans: avg(hit), steps: [null, six, six / hit.length, avg(hit)] }; },
  'kakuritsu2-j3': v => { // 正方形の格子の上で、三角形の中だけ足す
    const n = 1500, h = 1 / n, g = (x, y) => y <= x ? x ** v.a : 0; let Z = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) Z += g((i + .5) * h, (j + .5) * h) * h * h;
    const c = Math.round(Z ** -1 * 50) / 50, f = integ(x => c * g(x, v.y), 0, 1, 20000), E = integ(x => x * c * g(x, v.y), 0, 1, 20000) / f; return { ans: E, steps: [c, `${v.y}から1まで`, f, null, E] }; },
};
