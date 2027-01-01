// 問題とは別の方法で答えを出す。併合の手順は問題データから受け取らず、座標や距離の表から最初からやり直す
const L = 'ABCDEF', cl = g => g.length > 1 ? `{${g.split('').join(',')}}` : g, srt = g => g.split('').sort().join(''), lab = m => `${cl(m.a)}と${cl(m.b)}`, li = g => g.split('').join('、');
const d2 = (p, q) => p.reduce((t, x, i) => t + (x - q[i]) ** 2, 0), min = Math.min, max = Math.max;
// 距離の表を更新しながら併合する（ランス・ウィリアムズの更新式）。next(d(k,i), d(k,j), d(i,j), nk, ni, nj)
function merge(D, next) {
  let C = D.map((_, i) => L[i]), T = D.map(r => r.slice()); const H = [];
  while (C.length > 1) {
    const all = C.flatMap((_, i) => C.slice(i + 1).map((_, j) => [T[i][i + 1 + j], i, i + 1 + j])).sort((x, y) => x[0] - y[0]), [h, i, j] = all[0];
    if (all[1] && all[1][0] - h < 1e-6) throw Error('同じ距離が並んでいる');
    H.push({ h, a: C[i], b: C[j], before: C.slice(), T: T.map(r => r.slice()) });
    const keep = C.map((_, k) => k).filter(k => k !== j), new_ = C.map((c, k) => next(T[k][i], T[k][j], h, c.length, C[i].length, C[j].length));
    T = keep.map(p => keep.map(q => p === q ? 0 : p === i ? new_[q] : q === i ? new_[p] : T[p][q])); C = keep.map(k => k === i ? srt(C[i] + C[j]) : C[k]);
    const o = C.map((_, k) => k).sort((x, y) => C[x] < C[y] ? -1 : 1); T = o.map(p => o.map(q => T[p][q])); C = o.map(k => C[k]);
  }
  return H;
}
const single = (a, b) => min(a, b), complete = (a, b) => max(a, b), average = (a, b, _, k, i, j) => (i * a + j * b) / (i + j), ward = (a, b, h, k, i, j) => ((i + k) * a + (j + k) * b - k * h) / (i + j + k);
const mat = P => P.map(p => P.map(q => Math.sqrt(d2(p, q)))), at = (m, a, b) => m.T[m.before.indexOf(a)][m.before.indexOf(b)];
const wss = P => { const m = P[0].map((_, k) => P.reduce((t, p) => t + p[k], 0) / P.length); return P.reduce((t, p) => t + d2(p, m), 0); };
const round = x => String(+x.toFixed(6));
module.exports = {
  'tahen2-s5': v => { const H = merge([[0, v.d, v.a], [v.d, 0, v.b], [v.a, v.b, 0]], { 最短距離法: single, 最長距離法: complete, 群平均法: average }[v.n]); if (lab(H[0]) !== 'AとB') throw Error('先にまとまるのがA・Bでない'); return round(H[1].h); },
  'tahen2-s9': v => { let open = 0; const top = v.h.slice().sort((x, y) => y - x); for (const h of top) if (h > v.c) open++; return `${open + 1}つ`; }, // 上から見て、切り口より上の枝分かれを数える
  'tahen2-j1': v => { const H = merge(mat(v.P), complete); return { ans: H[1].h, steps: [`${H[0].a}と${H[0].b}`, at(H[1], srt(H[0].a + H[0].b), v.r), lab(H[1]), H[1].h] }; },
  'tahen2-j2': v => { const D = L.slice(0, 5).split('').map((_, i, a) => a.map((_, j) => i === j ? 0 : i > j ? v.D[i - 1][j] : v.D[j - 1][i])), H = merge(D, average); return { ans: H[3].h, steps: [lab(H[0]), lab(H[1]), H[2].h, H[3].a.length * H[3].b.length, H[3].h] }; },
  'tahen2-j3': v => { // 分け方を総当たりして平方和を直接計算。ウォードの更新式とも突き合わせる
    const H = merge(v.P.map(p => v.P.map(q => d2(p, q) / 2)), ward), pick = g => wss(g.split('').map(c => v.P[L.indexOf(c)]));
    const best = C => { let b = null; C.forEach((a, i) => C.slice(i + 1).forEach(c => { const w = pick(a + c) - pick(a) - pick(c); if (!b || w < b.w) b = { w, a, b: c }; })); return b; };
    const m1 = best(['A', 'B', 'C', 'D']), g = m1.a + m1.b, C2 = [g, ...'ABCD'.split('').filter(c => !g.includes(c))].sort(), m2 = best(C2), C3 = [srt(m2.a + m2.b), ...C2.filter(c => c !== m2.a && c !== m2.b)], W = C3.reduce((t, c) => t + pick(c), 0);
    if (Math.abs(H[0].h - m1.w) + Math.abs(H[1].h - m2.w) > 1e-9) throw Error('ウォードの更新式と合わない');
    return { ans: W, steps: [null, m1.w, pick(g + v.r) - pick(g), lab(m2), W] }; },
  'tahen2-j4': v => {
    let M = v.i.split('').map(c => v.P[L.indexOf(c)]), G = []; const mean = P => [0, 1].map(k => P.reduce((t, p) => t + p[k], 0) / P.length), cents = [];
    for (let t = 0; t < 20; t++) { const g = v.P.map(p => { const [a, b] = M.map(m => Math.hypot(p[0] - m[0], p[1] - m[1])); if (Math.abs(a - b) < 1e-9) throw Error('同じ距離'); return a < b ? 0 : 1; }); G.push(g); if (t && g.join() === G[t - 1].join()) break; M = [0, 1].map(k => mean(v.P.filter((_, i) => g[i] === k))); cents.push(M); }
    if (G.length !== 3) throw Error('更新の回数が違う'); const mv = [0, 1, 2, 3, 4].filter(i => G[0][i] !== G[1][i]), c = cents[0][0];
    return { ans: M[0][0], steps: [li(L.slice(0, 5).split('').filter((_, i) => G[0][i] === 0).join('')), `$(${c[0]}, ${c[1]})$`, `${mv.map(i => L[i]).join('と')}だけ`, M[0][0]] }; },
  'tahen2-j5': v => {
    const D = v.x.map(p => v.x.map(q => Math.abs(p - q))), s = merge(D, single), c = merge(D, complete), two = m => [m.a, m.b].sort().map(cl).join('と'), grp = m => m.a.includes('A') ? m.a : m.b, diff = L.split('').filter(x => grp(s[4]).includes(x) !== grp(c[4]).includes(x)), ans = diff.length > 1 ? diff.join('と') : diff[0] + 'だけ';
    return { ans, steps: [two(s[4]), null, c[3].before.slice().sort().map(cl).join('、'), c[3].h, ans] }; },
  'tahen2-j6': v => { // 人数・重心・平方和がそのとおりの点を実際に置いて、併合後の平方和を直接計算する
    const P = v.n.map((n, i) => { const r = Math.sqrt(v.w[i] / 2), [x, y] = v.g[i]; return [[x + r, y], [x - r, y], ...Array(n - 2).fill([x, y])]; }), pr = [[0, 1], [0, 2], [1, 2]], nm = ([i, j]) => `${L[i]}と${L[j]}`;
    const inc = pr.map(([i, j]) => wss([...P[i], ...P[j]]) - wss(P[i]) - wss(P[j])), dist = pr.map(([i, j]) => d2(v.g[i], v.g[j])), w = inc.indexOf(min(...inc)), c = dist.indexOf(min(...dist)), T = P.reduce((t, p, i) => t + (pr[w].includes(i) ? 0 : wss(p)), 0) + wss(pr[w].flatMap(i => P[i]));
    return { ans: T, steps: [dist[c], inc[c], `重心法は${nm(pr[c])}、ウォード法は${nm(pr[w])}`, T] }; },
};
