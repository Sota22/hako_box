// まゆげパズルのルールと、解き方の探索（ヒントと出題に使う）
// 盤は "行/行/…" の文字列。 . 空き  # 障害物  w ミミズ  P ペン太
const GM = (() => {
  function parse(str) {
    const rows = str.split('/'), n = rows.length, all = rows.join('');
    const wall = [...all].map(c => c === '#' || c === 'P');
    const worms = [], penta = [];
    [...all].forEach((c, i) => { if (c === 'w') worms.push(i); if (c === 'P') penta.push(i); });
    const right = n - 2;
    return { n, wall, worms, penta, start: [(n - 1) * n + 1, (n - 1) * n + right], goal: [1, right] };
  }
  const adjacent = (z, a, b) => {
    const n = z.n, dr = Math.abs((a / n | 0) - (b / n | 0)), dc = Math.abs(a % n - b % n);
    return dr + dc === 1;
  };
  const fresh = z => [[z.start[0]], [z.start[1]]];
  const tip = p => p[p.length - 1];

  // 眉毛 k（0=左, 1=右）の先を cell に動かす。通ったところに戻れば縮む。動いたら true
  function step(z, paths, k, cell) {
    const p = paths[k], at = p.indexOf(cell);
    if (at >= 0) { if (at === p.length - 1) return false; p.length = at + 1; return true; }
    if (tip(p) === z.goal[k] || !adjacent(z, tip(p), cell)) return false;
    if (z.wall[cell] || paths[1 - k].includes(cell) || cell === z.goal[1 - k]) return false;
    p.push(cell);
    return true;
  }
  const caught = (z, paths) => z.worms.filter(w => paths[0].includes(w) || paths[1].includes(w)).length;
  const reached = (z, paths, k) => tip(paths[k]) === z.goal[k];
  const won = (z, paths) => reached(z, paths, 0) && reached(z, paths, 1) && caught(z, paths) === z.worms.length;

  // 片方の眉毛の道をすべて数え上げる。lo/hi は通ったマスのビット（25マスずつ。7×7 まで）
  function routes(z, k, cap) {
    const out = [], n = z.n, seen = new Uint8Array(n * n), way = [];
    let lo = 0, hi = 0;
    const go = i => {
      if (out.length > cap) return;
      seen[i] = 1; way.push(i);
      if (i < 25) lo |= 1 << i; else hi |= 1 << (i - 25);
      if (i === z.goal[k]) out.push({ lo, hi, way: way.slice() });
      else {
        const c = i % n;
        for (const j of [i - n, c ? i - 1 : -1, c < n - 1 ? i + 1 : -1, i + n]) {
          if (j < 0 || j >= n * n || seen[j] || z.wall[j] || j === z.start[1 - k] || j === z.goal[1 - k]) continue;
          go(j);
        }
      }
      seen[i] = 0; way.pop();
      if (i < 25) lo &= ~(1 << i); else hi &= ~(1 << (i - 25));
    };
    go(z.start[k]);
    return out;
  }
  // 解き方をすべて返す: [[左の道, 右の道], …]
  function solve(z, cap = 6000) {
    let wl = 0, wh = 0;
    for (const w of z.worms) if (w < 25) wl |= 1 << w; else wh |= 1 << (w - 25);
    const R = routes(z, 1, cap), out = [];
    for (const a of routes(z, 0, cap)) for (const b of R) {
      if ((a.lo & b.lo) || (a.hi & b.hi)) continue;
      if (((a.lo | b.lo) & wl) === wl && ((a.hi | b.hi) & wh) === wh) out.push([a.way, b.way]);
    }
    return out;
  }
  // 今の形にいちばん近い解き方から、次の数マスを教える。keep は左右それぞれの正しい長さ
  function hint(z, paths, size = 3) {
    const same = (p, q) => { let i = 0; while (i < p.length && p[i] === q[i]) i++; return i; };
    let best = null;
    for (const s of solve(z)) {
      const keep = [same(paths[0], s[0]), same(paths[1], s[1])], score = keep[0] + keep[1];
      if (!best || score > best.score) best = { s, keep, score };
    }
    if (!best) return null;
    const wrong = [0, 1].map(k => best.keep[k] < paths[k].length);
    const k = wrong[0] ? 0 : wrong[1] ? 1 : best.keep[0] < best.s[0].length ? 0 : 1;
    return { k, keep: best.keep, wrong: wrong[0] || wrong[1], cells: best.s[k].slice(best.keep[k], best.keep[k] + size) };
  }
  return { parse, adjacent, fresh, tip, step, caught, reached, won, routes, solve, hint };
})();
if (typeof module !== 'undefined') module.exports = GM;
