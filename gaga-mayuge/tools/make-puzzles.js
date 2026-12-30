// 問題を無作為に大量に作り、解き方を全部数えて、やさしい順に選ぶ → src/puzzles.js
const fs = require('fs'), path = require('path');
const GM = require('../src/engine.js');
let seed = +process.argv[2] || 11;
const rnd = m => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return Math.floor(seed / 4294967296 * m); };
const pc = x => { let c = 0; while (x) { x &= x - 1; c++; } return c; };

function make(n, walls, maxWorms) {
  const cells = Array(n * n).fill('.');
  (n === 5 ? [2] : [2, 3]).forEach(i => { cells[i] = 'P'; });
  const str = () => cells.join('').match(new RegExp(`.{${n}}`, 'g')).join('/');
  const z0 = GM.parse(str()), keep = [...z0.start, ...z0.goal];
  for (let k = 0; k < walls;) { const i = rnd(n * n); if (cells[i] !== '.' || keep.includes(i)) continue; cells[i] = '#'; k++; }
  const z = GM.parse(str());
  const L = GM.routes(z, 0, 1500), R = GM.routes(z, 1, 1500);
  if (!L.length || !R.length || L.length > 1500 || R.length > 1500) return null;
  const P = [];
  for (const a of L) for (const b of R) if (!(a.lo & b.lo) && !(a.hi & b.hi)) P.push([a.lo | b.lo, a.hi | b.hi]);
  if (P.length < 4 || P.length > 6000) return null;
  const has = (p, i) => i < 18 ? p[0] >> i & 1 : p[1] >> (i - 18) & 1;
  const s = P[rnd(P.length)];
  let C = P; const worms = [];
  while (worms.length < maxWorms && C.length > 1) {
    let bi = -1, bn = C.length;
    for (let i = 0; i < n * n; i++) {
      if (keep.includes(i) || !has(s, i)) continue;
      const c = C.reduce((t, p) => t + has(p, i), 0);
      if (c < bn) { bn = c; bi = i; }
    }
    if (bi < 0) break;
    worms.push(bi); C = C.filter(p => has(p, bi));
  }
  worms.forEach(i => { cells[i] = 'w'; });
  return { str: str(), sols: C.length, worms: worms.length, len: pc(s[0]) + pc(s[1]), cand: P.length, walls };
}
function pick(count, want, gen, ok) {
  const got = [];
  for (let t = 0; t < 8000 && got.length < want; t++) { const p = gen(); if (p && ok(p) && !got.some(q => q.str === p.str)) got.push(p); }
  console.log(`${got.length}/${want}問の候補`);
  if (got.length < count) throw new Error('条件が厳しすぎる');
  got.sort((a, b) => a.cand - b.cand || a.len - b.len);
  return Array.from({ length: count }, (_, i) => got[Math.round(i * (got.length - 1) / (count - 1))]);
}
const first = { str: '..P../...w./.w.../...../.....', sols: 0, worms: 2, len: 10, cand: 0 };  // 両方まっすぐ伸ばすだけ
const list = [
  first,
  ...pick(4, 20, () => make(5, 3 + rnd(3), 3), p => p.sols >= 2 && p.sols <= 6 && p.worms === 3 && p.len >= 11 && p.len <= 15),
  ...pick(5, 20, () => make(5, 2 + rnd(3), 5), p => p.sols === 1 && p.worms >= 3 && p.len >= 13 && p.cand >= 15),
  ...pick(5, 20, () => make(6, 6 + rnd(3), 5), p => p.sols === 1 && p.worms >= 3 && p.len >= 17 && p.cand >= 30 && p.cand <= 180),
  ...pick(5, 12, () => make(6, 5 + rnd(3), 6), p => p.sols === 1 && p.worms >= 4 && p.len >= 20 && p.cand >= 200),
];
fs.writeFileSync(path.join(__dirname, '../src/puzzles.js'),
  '// tools/make-puzzles.js が作ったファイル。5問ごとに舞台が変わる\nconst PUZZLES = [\n' + list.map(p => `  '${p.str}',`).join('\n') +
  "\n];\nif (typeof module !== 'undefined') module.exports = PUZZLES;\n");
list.forEach((p, i) => console.log(i + 1, p.str, `解${GM.solve(GM.parse(p.str)).length} ミミズ${p.worms} 長さ${p.len} 候補${p.cand}`));
