// 領地ごとの「解説」。READ[領地] = [{ t: 題, b: 本文, figs: { 名前: 図を動かす関数 } }]。本文の <figure data-fig="名前"> に図が入る
const READ = {};
const KIT = {
  W: 320,
  // f を lo から hi まで、点 n 個でたどる折れ線
  path(f, lo, hi, X, Y, n = 120) { let d = ''; for (let i = 0; i <= n; i++) { const x = lo + (hi - lo) * i / n; d += `${i ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(f(x)).toFixed(1)}`; } return d; },
  // 0から1までの面積が1になるように、高さをそろえた関数
  norm(f, n = 2000) { let a = 0; for (let i = 0; i < n; i++) a += f((i + 0.5) / n) / n; return x => f(x) / a; },
  svg: (h, body, label) => `<svg viewBox="0 0 320 ${h}" role="img" aria-label="${label}">${body}</svg>`,
  // 横軸。目盛りの数は ts
  axis: (y, X, ts, name = '') => `<path d="M${X(ts[0])} ${y}H${X(ts[ts.length - 1])}" stroke="#8ba3b5" fill="none"/><g font-size="12" font-weight="700" fill="#4a6076" text-anchor="middle">${ts.map(t => `<text x="${X(t)}" y="${y + 15}">${F(t)}</text>`).join('')}${name ? `<text x="${X((ts[0] + ts[ts.length - 1]) / 2)}" y="${y + 30}">${name}</text>` : ''}</g>`,
  // 図の下のボタン。[名前, 動き, 目立たせるか]
  btns(el, list) { const d = document.createElement('div'); d.className = 'rbs'; for (const [t, f, main] of list) { const b = document.createElement('button'); b.textContent = t; if (main) b.className = 'p'; b.onclick = () => f(b); d.append(b); } el.append(d); return [...d.children]; },
  part(el, cls = '') { const d = document.createElement('div'); d.className = cls; el.append(d); return d; },
  gauss: () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random()),
};
