{
const $ = id => document.getElementById(id);
const KEY = 'gaga-mayuge-1', BX = 27, BY = 62, SIZE = 336, HEAD = [195, 482], SCALE = .74;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
// クリアしたときに、ミミズを差し出しながら言うこと（問題の順）
const GIFTS = [
  'ママ、今日のミミズどす。遠慮せんと食べなはれ。',
  '今のは準備体操どす。ミミズは本物どす。',
  'この眉毛、見とれてもええんどすえ。はい、ミミズどす。',
  'ペン太は隠すのが下手どすなあ。ママ、おかわりどす。',
  'ソファのミミズは全部いただいたどす。',
  '台所にミミズ。ペン太もなかなかの趣味どす。',
  'おみそ汁に入れたらよろしいどす。だしが出るどす。',
  'ダッキー星では、これを王子の朝ごはんと呼ぶどす。多分。',
  'むずかしかったどすか？ ワテは余裕どす。',
  'お鍋のふたは閉めといたどす。気がきく王子どす。',
  'とれたて、土つき、庭そだちどす。',
  '花より眉毛、眉毛よりミミズどす。',
  'ママのために、いちばん太いのを選んだどす。',
  'ペン太が泣いてたどす。笑いすぎただけどす。',
  '庭も制覇どす。次はペン太の家に乗りこむどす。',
  'さむいどす。ミミズもひんやり、夏向きどす。',
  '眉毛がこおりかけたどす。でも、ママのためどす。',
  'ペン太、お茶くらい出しなはれ。はい、ミミズどす。',
  'あと1問どす。ママも、なかなかやりますなあ。',
  'ミミズは全部とり返したどす。ぜんぶ、ママのもんどす。',
];
const IDLE = ['ワテにかかれば余裕どす。', '眉毛の手入れは毎朝どす。', 'ペン太、覚悟しなはれ。', 'ママ、よう見ときなはれ。', 'おなかすいたどす。'];

let save = { cur: 0, done: [], sailor: false, paths: null, on: '', told: false };
try { save = Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* 保存できない環境でも遊べる */ }
let z, paths, undo, ghost, over, drag = null, last = null, timer = 0;
const store = () => { save.paths = over ? null : paths; save.on = PUZZLES[save.cur]; try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* 同上 */ } };

const cell = () => SIZE / z.n;
const mid = i => [BX + cell() * (i % z.n + .5), BY + cell() * ((i / z.n | 0) + .5)];
const put = (i, art, s = 1) => { const [x, y] = mid(i); return `<g transform="translate(${x} ${y}) scale(${s * cell() / 56})">${art}</g>`; };
const say = t => { $('say').textContent = t; };

function open(n, restore) {
  clearTimeout(timer);
  save.cur = Math.max(0, Math.min(PUZZLES.length - 1, n | 0)); z = GM.parse(PUZZLES[save.cur]); undo = []; ghost = null; over = false; drag = null;
  paths = GM.fresh(z);
  // 途中まで伸ばした眉毛を、ルールどおりに伸ばし直して復元する
  if (restore && Array.isArray(restore)) restore.forEach((p, k) => { if (k < 2 && Array.isArray(p)) p.slice(1).forEach(c => GM.step(z, paths, k, c)); });
  const st = STAGES[save.cur / 5 | 0];
  $('bg').innerHTML = st.bg; document.body.style.background = st.color;
  $('stage').textContent = st.name; $('no').textContent = `${save.cur + 1}問目`;
  const s = cell(), pen = z.penta;
  $('floor').innerHTML = `<rect x="${BX - 8}" y="${BY - 8}" width="${SIZE + 16}" height="${SIZE + 16}" rx="20" fill="#cdbb8c"/>` +
    Array.from({ length: z.n * z.n }, (_, i) => { const [x, y] = mid(i); return pen.includes(i) ? '' : `<rect x="${x - s / 2 + 2}" y="${y - s / 2 + 2}" width="${s - 4}" height="${s - 4}" rx="10" fill="${z.goal.includes(i) ? '#c5dbe6' : (i + (i / z.n | 0) * (z.n + 1)) % 2 ? '#f6efdc' : '#ece2c6'}"/>`; }).join('') +
    `<rect x="${mid(pen[0])[0] - s / 2 + 2}" y="${BY + 2}" width="${s * pen.length - 4}" height="${s - 4}" rx="10" fill="#9fc3d6"/>` +
    z.wall.map((w, i) => w && !pen.includes(i) ? put(i, st.block) : '').join('');
  $('card').hidden = $('list').hidden = $('cut').hidden = true;
  say(save.cur === 0 ? '両方の眉毛を、ペン太まで伸ばすどす。' : save.cur === 1 ? 'ミミズは残さず集めるどす。' : save.cur % 5 === 0 ? `${st.name}に来たどす。` : IDLE[save.cur % IDLE.length]);
  draw(); store();
  $('finger').style.display = save.cur === 0 && !restore && !calm ? '' : 'none';
}

function draw() {
  const got = GM.caught(z, paths), s = cell(), wd = s * .34;
  $('count').textContent = `${got} / ${z.worms.length}`;
  $('gaga').innerHTML = gagaArt({ brow: false, sailor: save.sailor, happy: over });
  $('penta').setAttribute('transform', `translate(195 ${BY + s / 2 - 8}) scale(${z.n === 5 ? .72 : .84})`);
  $('penta-in').innerHTML = pentaArt(over); $('penta-in').setAttribute('class', over ? 'shake' : '');
  $('brows').innerHTML = paths.map((p, k) => {
    const x = k ? 1 : -1, [sx] = mid(p[0]), hx = HEAD[0] + 24 * x, hy = HEAD[1] - 38;
    const d = `M${hx} ${hy}Q${sx} ${hy - 6} ${sx} ${hy - 34}` + p.map(i => 'L' + mid(i).join(' ')).join('');
    const line = (c, w, extra = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
    const [tx, ty] = mid(GM.tip(p)), home = GM.reached(z, paths, k);
    return line('#4d111b', wd + 5) + line(C.brow, wd) + line('#b5606d', 3, `stroke-dasharray="${k ? '1 10' : '9 9'}"`) +
      (home ? '' : `<circle cx="${tx}" cy="${ty}" r="${wd * .3}" fill="#fff5ea" class="tip"/>`);
  }).join('');
  $('worms').innerHTML = z.worms.map(i => put(i, wormArt, paths.some(p => p.includes(i)) ? .8 : 1)).join('');
  $('ghost').innerHTML = !ghost ? '' : ghost.cells.filter(i => !paths[ghost.k].includes(i)).map(i => { const [x, y] = mid(i); return `<circle cx="${x}" cy="${y}" r="${s * .2}" fill="#fff5ea" stroke="${C.brow}" stroke-width="4" stroke-dasharray="6 5"/>`; }).join('');
  $('undo').disabled = !undo.length || over;
}

// 指の位置をマスに直す
const spot = e => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform($('game').getScreenCTM().inverse()); return [p.x, p.y]; };
const at = ([x, y]) => { const c = Math.floor((x - BX) / cell()), r = Math.floor((y - BY) / cell()); return c < 0 || r < 0 || c >= z.n || r >= z.n ? -1 : r * z.n + c; };
const copy = () => paths.map(p => p.slice());

function follow(to) {   // 眉毛の先を to のマスへ。斜めに動いたときは、通れる角を通る
  const p = paths[drag];
  if (to < 0 || to === GM.tip(p)) return false;
  if (GM.step(z, paths, drag, to)) return true;
  const n = z.n, a = GM.tip(p), dr = (to / n | 0) - (a / n | 0), dc = to % n - a % n;
  if (Math.abs(dr) !== 1 || Math.abs(dc) !== 1) return false;
  for (const via of [a + dc, a + dr * n]) {
    if (p.includes(via) || !GM.step(z, paths, drag, via)) continue;
    if (GM.step(z, paths, drag, to)) return true;
    p.pop();
  }
  return false;
}
$('game').addEventListener('pointerdown', e => {
  if (over || drag !== null) return;
  const q = spot(e), i = at(q);
  let k = paths.findIndex(p => p.includes(i));
  if (k < 0 && i >= 0) {   // 先っぽの隣を触ったら、そこから伸ばす
    const near = [0, 1].filter(j => GM.adjacent(z, GM.tip(paths[j]), i) && !GM.reached(z, paths, j));
    if (near.length) k = near.length === 1 ? near[0] : i % z.n < z.n / 2 ? 0 : 1;
  }
  const face = k < 0 && Math.abs(q[0] - HEAD[0]) < 80 && q[1] > BY + SIZE + 8 && q[1] < HEAD[1] - 10;
  if (face) k = q[0] < HEAD[0] ? 0 : 1;   // 顔の眉をタップしたら最初から
  if (k < 0) return;
  $('finger').style.display = 'none';
  undo.push(copy()); drag = k; last = q;
  $('game').setPointerCapture(e.pointerId);
  if (face) paths[k].length = 1; else follow(i);
  draw();
});
$('game').addEventListener('pointermove', e => {
  if (drag === null) return;
  const q = spot(e), n = Math.max(1, Math.ceil(Math.hypot(q[0] - last[0], q[1] - last[1]) / 8));
  let moved = false;
  for (let t = 1; t <= n; t++) moved = follow(at([last[0] + (q[0] - last[0]) * t / n, last[1] + (q[1] - last[1]) * t / n])) || moved;
  last = q;
  if (moved) draw();
});
const lift = () => {
  if (drag === null) return;
  drag = null;
  if (JSON.stringify(undo[undo.length - 1]) === JSON.stringify(paths)) undo.pop();
  if (ghost && ghost.cells.every(i => paths[ghost.k].includes(i))) ghost = null;
  const left = z.worms.length - GM.caught(z, paths), r = [0, 1].map(k => GM.reached(z, paths, k));
  if (GM.won(z, paths)) return win();
  if (r[0] && r[1]) say(`まだミミズが${left}匹残ってるどす。`);
  else if (r[0] || r[1]) say(left ? 'もう片方で、残りを集めるどす。' : 'あとは、もう片方を届かせるだけどす。');
  draw(); store();
};
$('game').addEventListener('pointerup', lift);
$('game').addEventListener('pointercancel', lift);

function win() {
  const n = save.cur, dressed = n === 4 && !save.done.includes(4), end = n === PUZZLES.length - 1;
  over = true; ghost = null; if (!save.done.includes(n)) save.done.push(n);
  say('くすぐりの刑どす！'); draw(); store();
  const show = () => {
    clearTimeout(timer); $('cut').hidden = true;
    if (dressed) { save.sailor = true; store(); }
    $('card-title').textContent = end ? '全部とり返した！' : 'ミミズをお届け';
    $('gift').textContent = GIFTS[n];
    $('extra').textContent = dressed ? 'ソファのすきまから、昔の青いセーラー服も出てきました。' : '';
    $('portrait').innerHTML = `<g transform="translate(160 118) scale(.78)">${gagaArt({ sailor: save.sailor, happy: true })}</g><g transform="translate(258 190) rotate(-14) scale(1.7)">${wormArt}</g>`;
    $('next').textContent = end ? 'お話のつづき' : 'つぎの問題';
    $('card').hidden = false; draw(); $('next').focus({ preventScroll: true });
  };
  // 眉毛が届いたのを見せてから、くすぐる場面へ。触れば飛ばせる
  timer = setTimeout(() => { $('cut-in').innerHTML = tickleArt(); $('cut').hidden = false; $('cut').onclick = show; timer = setTimeout(show, 2600); }, 450);
}

// お話を見せる。終わるか、とばしたら then へ
function tell(scenes, last, then) {
  let i = 0;
  const show = () => { $('scene').innerHTML = scenes[i].art(); $('line').textContent = scenes[i].text; $('turn').textContent = i === scenes.length - 1 ? last : 'つぎへ'; };
  const end = () => { $('story').hidden = true; then(); };
  $('turn').onclick = () => { if (++i < scenes.length) show(); else end(); };
  $('skip').onclick = end;
  show(); $('story').hidden = false; $('turn').focus({ preventScroll: true });
}

$('undo').onclick = () => { if (undo.length && !over) { paths = undo.pop(); draw(); store(); } };
$('reset').onclick = () => { if (over) return; undo.push(copy()); paths = GM.fresh(z); draw(); store(); say('仕切り直しどす。'); };
$('hint').onclick = () => {
  if (over) return;
  const h = GM.hint(z, paths);
  $('finger').style.display = 'none';
  if (h.wrong) { undo.push(copy()); h.keep.forEach((n, k) => { paths[k].length = n; }); }
  ghost = h; draw(); store();
  say((h.wrong ? 'ちがうところは戻しといたどす。' : '') + `${h.k ? '右' : '左'}の眉毛を、丸のほうへ伸ばすどす。`);
};
$('again').onclick = () => open(save.cur);
$('next').onclick = () => { if (save.cur === PUZZLES.length - 1) { $('card').hidden = true; tell(STORY.ending, 'おしまい', showList); } else open(save.cur + 1); };
function showList() {
  const top = save.done.length ? Math.max(...save.done) + 1 : 0;   // ここまで開いている
  $('grid').innerHTML = STAGES.map((s, a) => `<h3>${s.name}</h3><div class="row">` + [0, 1, 2, 3, 4].map(b => {
    const n = a * 5 + b, d = save.done.includes(n);
    return `<button type="button" data-n="${n}" ${n > top ? 'disabled' : ''} class="${d ? 'done' : ''}" aria-label="${n + 1}問目${d ? '（クリア済み）' : ''}">${n + 1}</button>`;
  }).join('') + '</div>').join('');
  $('wear').hidden = !save.done.includes(4);
  $('wear').textContent = save.sailor ? 'セーラー服を脱ぐ' : 'セーラー服を着る';
  $('tale2').hidden = !save.done.includes(PUZZLES.length - 1);
  $('list').hidden = false;
}
$('tale').onclick = () => tell(STORY.opening, 'もどる', () => {});
$('tale2').onclick = () => tell(STORY.ending, 'おしまい', () => {});
$('menu').onclick = showList;
$('close').onclick = () => { $('list').hidden = true; if (over) open(save.cur); };
$('wear').onclick = () => { save.sailor = !save.sailor; store(); draw(); showList(); };
$('grid').onclick = e => { const b = e.target.closest('button'); if (b) open(+b.dataset.n); };

$('finger').innerHTML = `<circle r="17" fill="#fff" stroke="${C.brow}" stroke-width="4" opacity=".9"/>`;
open(save.cur, save.on === PUZZLES[save.cur] ? save.paths : null);   // 問題が差し替わっていたら、伸ばしかけは捨てる
if (!save.told && !save.done.length) tell(STORY.opening, 'はじめる', () => { save.told = true; store(); });
}
