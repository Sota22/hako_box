// 問題を無作為に大量に作り、解き方を全部数えて選ぶ → src/puzzles.js
//   cand: ミミズを無視したときの、両方の眉毛の伸ばし方の数
//   near: ミミズを1匹だけ取り残す、おしい伸ばし方の数（多いほど引っかかりやすい）
const fs = require('fs'), path = require('path'), { Worker, isMainThread, workerData, parentPort } = require('worker_threads');
const GM = require('../src/engine.js');
let seed = 1;
const rnd = m => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return Math.floor(seed / 4294967296 * m); };

function make({ n, walls, worms: maxWorms, cand }) {
  const cells = Array(n * n).fill('.');
  for (let i = 2; i < n - 2; i++) cells[i] = 'P';
  const str = () => cells.join('').match(new RegExp(`.{${n}}`, 'g')).join('/');
  const z0 = GM.parse(str()), keep = [...z0.start, ...z0.goal], nw = walls[0] + rnd(walls[1] - walls[0] + 1);
  for (let k = 0; k < nw;) { const i = rnd(n * n); if (cells[i] !== '.' || keep.includes(i)) continue; cells[i] = '#'; k++; }
  const z = GM.parse(str()), L = GM.routes(z, 0, 2500), R = GM.routes(z, 1, 2500);
  if (!L.length || !R.length || L.length > 2500 || R.length > 2500) return null;
  const P = [];
  for (const a of L) for (const b of R) if (!(a.lo & b.lo) && !(a.hi & b.hi)) { P.push([a.lo | b.lo, a.hi | b.hi]); if (P.length > cand[1]) return null; }
  if (P.length < cand[0]) return null;
  const has = (p, i) => i < 25 ? p[0] >> i & 1 : p[1] >> (i - 25) & 1;
  let best = null;
  for (let t = 0; t < 6; t++) {   // 正解にする道をいくつか試す
    const s = P[rnd(P.length)], worms = [];
    let C = P;
    while (worms.length < maxWorms && C.length > 1) {
      let bi = -1, bn = C.length;
      for (let i = 0; i < n * n; i++) {
        if (cells[i] !== '.' || keep.includes(i) || !has(s, i)) continue;
        let c = 0; for (const p of C) c += has(p, i);
        if (c < bn) { bn = c; bi = i; }
      }
      if (bi < 0) break;
      worms.push(bi); C = C.filter(p => has(p, bi));
    }
    if (C.length !== 1 || worms.length < 3) continue;
    let near = 0; for (const p of P) { let m = 0; for (const w of worms) m += !has(p, w); near += m === 1; }
    if (!best || near > best.near) best = { worms, near };
  }
  if (!best) return null;
  best.worms.forEach(i => { cells[i] = 'w'; });
  return { str: str(), cand: P.length, near: best.near, worms: best.worms.length };
}
const FIRST = { str: '..P../...w./.w.../...../.....', cand: 0, near: 0, worms: 2 };   // 両方まっすぐ伸ばすだけ
const PLAN = [
  { count: 4, tries: 3000, n: 5, walls: [2, 5], worms: 5, cand: [16, 70] },
  { count: 5, tries: 5000, n: 6, walls: [5, 9], worms: 6, cand: [70, 300] },
  { count: 5, tries: 9000, n: 6, walls: [4, 7], worms: 7, cand: [300, 1500] },
  { count: 5, tries: 16000, n: 7, walls: [10, 15], worms: 8, cand: [600, 5000] },
];
if (!isMainThread) {
  const c = workerData; seed = c.seed;
  const got = [];
  for (let t = 0; t < c.tries; t++) { const p = make(c); if (p && !got.some(q => q.str === p.str)) got.push(p); }
  // 引っかかりやすい順に、似ていない問題を取り、やさしい順に並べる
  got.sort((a, b) => b.near - a.near);
  const top = [], differ = (a, b) => [...a].filter((x, i) => x !== b[i]).length;
  for (const p of got) if (top.length < c.count && top.every(q => differ(p.str, q.str) >= c.n + 1 && differ(p.str, q.str.split('/').map(r => [...r].reverse().join('')).join('/')) >= c.n + 1)) top.push(p);
  parentPort.postMessage({ total: got.length, top: top.sort((a, b) => a.cand * a.near - b.cand * b.near) });
} else {
  Promise.all(PLAN.map((c, i) => new Promise((ok, ng) => new Worker(__filename, { workerData: { ...c, seed: (+process.argv[2] || 11) + i } }).on('message', ok).on('error', ng)))).then(rs => {
    rs.forEach((r, i) => { console.log(`舞台${i + 1}: ${r.total}問から選んだ`); if (r.top.length < PLAN[i].count) throw new Error('条件が厳しすぎる'); });
    const list = [FIRST, ...rs.flatMap(r => r.top)];
    fs.writeFileSync(path.join(__dirname, '../src/puzzles.js'),
      '// tools/make-puzzles.js が作ったファイル。5問ごとに舞台が変わる\nconst PUZZLES = [\n' + list.map(p => `  '${p.str}',`).join('\n') +
      "\n];\nif (typeof module !== 'undefined') module.exports = PUZZLES;\n");
    list.forEach((p, i) => { const t = Date.now(), s = GM.solve(GM.parse(p.str)); console.log(i + 1, p.str, `解${s.length} ミミズ${p.worms} 長さ${s[0][0].length + s[0][1].length} 候補${p.cand} おしい${p.near} ${Date.now() - t}ms`); });
  });
}
