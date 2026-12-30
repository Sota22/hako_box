// 出題用とは別の素朴なやり方で全問を解き直し、ルール関数とヒントも確かめる
const assert = require('assert');
const GM = require('../src/engine.js'), PUZZLES = require('../src/puzzles.js');
assert.strictEqual(PUZZLES.length, 20);
assert.strictEqual(new Set(PUZZLES).size, 20);
function count(rows) {   // 左を伸ばし切ってから右を伸ばす。盤に直接書き込むだけの探索
  const n = rows.length, g = rows.map(r => [...r]), worms = rows.join('').split('w').length - 1;
  let total = 0;
  const go = (r, c, k, got) => {
    if (r < 0 || c < 0 || r >= n || c >= n || '#PX'.includes(g[r][c])) return;
    const was = g[r][c]; if (was === 'w') got++;
    g[r][c] = 'X';
    if (r === 0 && c === (k ? n - 2 : 1)) { if (k) total += got === worms; else go(n - 1, n - 2, 1, got); }
    else for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) go(r + a, c + b, k, got);
    g[r][c] = was;
  };
  go(n - 1, 1, 0, 0);
  return total;
}
PUZZLES.forEach((s, i) => {
  const z = GM.parse(s), sols = GM.solve(z), c = count(s.split('/'));
  assert(c > 0, `${i + 1}問目が解けない`);
  assert.strictEqual(sols.length, c, `${i + 1}問目の解の数が合わない`);
  if (i >= 1) assert.strictEqual(c, 1, `${i + 1}問目の解き方が1通りでない`);
  // でたらめに動かした後でも、ヒントどおりに進めれば必ず解ける
  const paths = GM.fresh(z);
  for (let t = 0; t < 60; t++) { const k = Math.random() * 2 | 0; GM.step(z, paths, k, Math.random() * z.n * z.n | 0);
    assert(!paths[0].some(x => paths[1].includes(x)) && ![...paths[0], ...paths[1]].some(x => z.wall[x])); }
  for (let t = 0; !GM.won(z, paths); t++) { assert(t < 80, `${i + 1}問目でヒントが堂々めぐり`);
    const h = GM.hint(z, paths); h.keep.forEach((n, k) => { paths[k].length = n; }); for (const x of h.cells) assert(GM.step(z, paths, h.k, x) || x === GM.tip(paths[h.k])); }
});
console.log('OK: 全20問が解け、2問目以降は解き方が1通り。ヒントだけでも全問クリアできる');
