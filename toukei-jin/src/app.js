// 画面。計算は Core、保存は store に任せる
const $ = i => document.getElementById(i), safe = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const store = makeStore({ ls: (() => { try { return window.localStorage; } catch { return null; } })(), claude: window.claude });
const ST = { mine: '自分の領地', warn: '自分の領地（奪われそう）', lost: '奪われた領地', part: '攻略中', none: '未攻略', soon: '準備中' };
// 地図に書いてある短い名前と、正式な名前。似ていないときは両方を見せる
const lab = a => AREAS[a].label.replace('|', ''), nm = a => (AREAS[a].name.includes(lab(a)) ? AREAS[a].name : `${lab(a)}（${AREAS[a].name}）`);
const isle = a => REGIONS[AREAS[a].region].name + 'の島', own = st => st === 'mine' || st === 'warn';
const shuf = l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
let S, s = null, shown = 'map', fresh = [], toastT;                 // S: 今の状態、s: いま開いている対局
const calcS = () => (S = Core.replay(store.ev, Date.now()));
// 画面が切り替わった直後は、押しても反応させない。続けて2回押したときに、次の画面のボタンまで押さないため
let hush = 0; const still = () => (hush = performance.now() + (window.TJ_HUSH === undefined ? 350 : window.TJ_HUSH));
document.addEventListener('click', e => { if (performance.now() < hush) { e.stopPropagation(); e.preventDefault(); } }, true);
const show = id => { if (id !== shown) still(); shown = id; for (const k of ['map', 'play', 'end', 'rec', 'read']) $(k).hidden = k !== id; scrollTo(0, 0); };
const toast = t => { $('toast').textContent = t; $('toast').hidden = false; clearTimeout(toastT); toastT = setTimeout(() => ($('toast').hidden = true), 3800); };
const close = id => { if ($(id).open) $(id).close(); };
const sheet = (h, kind = '') => { $('sheet').innerHTML = h; $('sheet').dataset.kind = kind; if (!$('sheet').open) $('sheet').showModal(); $('sheet').scrollTop = 0; };

/* ---------- 地図 ---------- */
// 島1つの小さな地図。a の領地だけ赤くする。big なら名前も書く
function spot(a, big) {
  const m = MAP.find(x => x.id === AREAS[a].region), n = m.coast.match(/[\d.]+/g).map(Number), xs = n.filter((_, i) => !(i % 2)), ys = n.filter((_, i) => i % 2), x = Math.min(...xs) - 3, y = Math.min(...ys) - 3;
  return `<svg class="spot" viewBox="${x} ${y} ${Math.max(...xs) - x + 3} ${Math.max(...ys) - y + 3}" role="img" aria-label="${isle(a)}の中の${lab(a)}の場所">${m.terr.map((t, i) => { const id = m.id + i, L = AREAS[id].label.split('|'); return `<path d="${t.d}" class="${id === a ? 'on' : ''}"/>${big ? `<text class="${id === a ? 'on' : ''}">${L.map((l, j) => `<tspan x="${t.x}" y="${t.y + (L.length > 1 ? -2.5 : 4.2) + j * 13}">${l}</tspan>`).join('')}</text>` : ''}`; }).join('')}</svg>`;
}
const ripe = a => { const A = S.areas[a]; return A.g >= 100 && !A.own && !A.lost; };            // 目盛りが満ちて、占領に挑める
const PLACE = { kakuritsu: '左上', bunpu: '上の真ん中', suitei: '右上', kentei: '左', kaiki: '真ん中', jikken: '右', tahen: '左下', katei: '下の真ん中', model: '右下' };
function drawMap(news = []) {
  const pin = { [Core.targets(S)[0]]: '次はここ' }; for (const a in AREAS) if (ripe(a)) pin[a] = '挑戦！';
  let d = '<defs><pattern id="wv" width="24" height="12" patternUnits="userSpaceOnUse"><g fill="none" stroke="#285f94" stroke-width="1"><circle cx="12" cy="12" r="11"/><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="3"/><circle cx="0" cy="18" r="11"/><circle cx="24" cy="18" r="11"/></g></pattern></defs><rect x="-240" width="840" height="462" fill="url(#wv)"/>';
  for (const m of MAP) {
    d += `<path d="${m.coast}" fill="#3d80ae" stroke="#3d80ae" stroke-width="9" stroke-linejoin="round"/><path d="${m.coast}" fill="#0f2c4a" transform="translate(0 5)"/>`;
    m.terr.forEach((t, i) => {
      const id = m.id + i, A = AREAS[id], st = Core.statusOf(S, id), L = A.label.split('|'), o = own(st), y = t.y + (o ? 7 : 0) + (L.length > 1 ? -2.5 : 4.2);
      d += `<g class="t ${st} ${news.includes(id) ? 'new' : ''}" data-id="${id}" role="button" tabindex="0" aria-label="${nm(id)}、${ST[st]}${pin[id] ? `、${pin[id]}` : ''}"><path d="${t.d}"/>`;
      if (st === 'part') { const h = (t.b - t.t) * S.areas[id].g / 100; d += `<clipPath id="c${id}"><path d="${t.d}"/></clipPath><rect class="pt" clip-path="url(#c${id})" x="${t.x - 50}" y="${t.b - h}" width="100" height="${h}"/><path d="${t.d}" style="fill:none"/>`; }
      if (o) d += `<g class="flag" pointer-events="none"><path d="M${t.x - 5} ${t.y - 5}v-15" style="stroke:#fff;stroke-width:1.8;fill:none"/><path d="M${t.x - 4} ${t.y - 20}h11v9h-11z" style="fill:${st === 'warn' ? '#f7bd34' : '#fff'};stroke:none"/></g>`;
      if (pin[id]) { const w = pin[id].length * 10 + 8, h = y - (L.length > 1 ? 26 : 26); d += `<g class="pin" pointer-events="none"><rect x="${t.x - w / 2}" y="${h}" width="${w}" height="14" rx="7"/><text x="${t.x}" y="${h + 10.5}">${pin[id]}</text></g>`; }
      else if (A.base && !o) d += `<path d="M${t.x} ${t.y - (L.length > 1 ? 22 : 15)}l3.4 3.4-3.4 3.4-3.4-3.4z" style="fill:var(--sea);stroke:none" pointer-events="none"/>`;
      d += `<text>${L.map((x, j) => `<tspan x="${t.x}" y="${y + j * 13}">${x}</tspan>`).join('')}</text></g>`;
    });
    const n = REGIONS[m.id].name;
    d += `<text class="isle" x="${m.x}" y="${m.y}">${n}</text>`;
    if (S.castles[m.id]) d += `<path class="castle" role="img" aria-label="ボス戦に勝った印の城" transform="translate(${m.x - n.length * 7.5 - 20} ${m.y - 12})" d="M0 14V8h2V5h-1l3-2h-1V1L8-2l5 3v2h-1l3 2h-1v3h2v6h-6V10H6v4z"/>`;
  }
  $('chart').innerHTML = d;
}
function goMap() {
  calcS(); const sts = Object.keys(AREAS).map(a => Core.statusOf(S, a)), n = k => sts.filter(x => x === k).length;
  drawMap(fresh); fresh = [];
  $('nm').textContent = n('mine') + n('warn'); $('nw').textContent = n('warn'); $('nwb').hidden = !n('warn');
  const day = S.day, today = store.ev.filter(e => 'sjb'.includes(e.y) && Core.dayOf(e.t) === day).length; $('today').textContent = today ? `今日 ${today}問` : '';
  const key = [['mine', '--mine', '自分の領地'], ['warn', '--mine', '奪われそう', '--warn'], ['lost', '--lost', '奪われた'], ['part', '--part', '攻略中'], ['none', '--land', '未攻略'], ['soon', '--soon', '準備中']];
  $('key').innerHTML = key.filter(k => n(k[0])).map(k => `<span style="--c:var(${k[1]})${k[3] ? `;--b:var(${k[3]})` : ''}">${k[2]}</span>`).join('') + '<span class="dia">2級の土台</span>';
  const r = Core.rankOf(S); $('rkn').textContent = '棋力 ' + r.name; $('rks').textContent = S.n ? (r.next ? `${r.next}まで あと${Math.max(1, Math.round((1 - r.prog) * 100))}%` : '最高位です') : 'まだ目安です'; $('rkb').style.width = r.prog * 100 + '%';
  const cs = load('s'), cj = load('j'), J = Core.aimJ(S), T = Core.targets(S)[0], at = cj && BANK.items[cj.q].a;
  $('bS').innerHTML = `さくっと<small>${cs ? `続きから（${cs.n + 1}問目）` : S.n && T ? `${lab(T)}など5問` : '5問・約3分'}</small>`;
  $('bJ').innerHTML = `じっくり<small>${cj ? `${lab(at)}の続きから` : J && J.cap ? `<span>${lab(J.a)}の</span><span>占領に挑戦</span>` : S.n && J ? `${lab(J.a)}の1題` : '書いて考える1題'}</small>`;
  const h = Object.keys(S.holds).length; $('bH').textContent = h ? `持ち帰り ${h}` : '持ち帰り'; $('bH').disabled = !h;
  show('map');
}
function lineOf(a) {
  const A = S.areas[a], st = Core.statusOf(S, a), ql = Core.list('s', a).length, left = A.due - S.day;
  return { mine: `いまは安全です。${left}日後に復習の時期が来ます。`, warn: 'さくっとで1問正解すれば守れます。', lost: `標準以上の問題にあと${2 - A.back}問正解すれば、取り返せます。`,
    part: A.g >= 100 ? '目盛りが満ちました。じっくりの1題で、占領に挑めます。' : `攻略の目盛り ${Math.floor(A.g)}%。満ちたら、じっくりの1題で占領に挑めます。`, none: 'まだ攻めていません。問題を解くと、攻略の目盛りが増えます。', soon: ql ? '2級の範囲の「土台」です。今は確認の問題だけがあり、準1級の問題は準備中です。' : '問題は準備中です。' }[st];
}
// 解いている問題の領地が、地図のどこにあるか
function where(a) {
  const A = S.areas[a], cap = s && s.cap;
  sheet(`<p class="state">${cap ? '占領に挑戦しています' : '解いている問題の領地'}</p><h2>${nm(a)}</h2><p>地図の${PLACE[AREAS[a].region]}にある「${isle(a)}」の、赤い所です。</p>${spot(a, true)}<p>${cap ? `この1題を、ヒントを使わずに${s.md === 'whole' ? '正解する' : 'ミス1手以内で解く'}と、占領できます。言葉の意味を調べたときは、最後にその意味も思い出してください。` : lineOf(a)}</p><div class="acts"><button class="x" data-act="x" style="flex:1">問題に戻る</button></div>`);
}
function openArea(a) {
  const A = S.areas[a], st = Core.statusOf(S, a), D = AREAS[a], ql = Core.list('s', a).length, line = lineOf(a);
  const qs = Object.values(BANK.items).filter(q => q.a === a).map(q => S.q[q.id]).filter(Boolean), n = qs.reduce((t, q) => t + q.n, 0), ok = qs.reduce((t, q) => t + q.ok, 0), memo = BANK.memo[a];
  sheet(`<p class="state">${isle(a)}・${ST[st]}</p><h2>${nm(a)}</h2><p>${line}</p>${st === 'part' ? `<div class="bar"><i style="width:${A.g}%"></i></div>` : ''}${n ? `<p>これまで ${n}問に答えて、${ok}問正解</p>` : ''}
    ${READ[a] ? `<button class="rdgo" data-act="rd:${a}">${store.get('rd.' + a) ? '解説の続きを読む' : '解説を読む'}<small>全${READ[a].length}ページ。図を動かしながら、初めから説明します</small></button>` : ''}
    ${memo ? `<div class="memo"><b>要点メモ</b><ul>${memo.map(x => `<li>${tx(x)}</li>`).join('')}</ul></div>` : ''}
    <p><a href="${D.link}" target="_blank" rel="noopener">${D.own ? 'とけたろうさんの記事を読む' : 'とけたろうさんの公式集を見る'}</a></p>
    <div class="dock">${ql ? `<div class="acts"><button class="go" data-act="s:${a}">さくっと<small>${st === 'soon' ? 'この土台を確かめる' : '5問'}</small></button>${Core.open(a) ? `<button class="go b" data-act="j:${a}">じっくり<small>${ripe(a) ? '占領に挑戦' : '1題'}</small></button>` : ''}<button class="x" data-act="x">閉じる</button></div>` : '<div class="acts"><button class="x" data-act="x" style="flex:1">閉じる</button></div>'}</div>`);
}
$('chart').addEventListener('click', e => { const g = e.target.closest('.t'); if (g) openArea(g.dataset.id); });
$('chart').addEventListener('keydown', e => { const g = e.target.closest('.t'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openArea(g.dataset.id); } });
$('sheet').addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) { if (e.target === $('sheet') && $('sheet').dataset.kind !== 'hello') close('sheet'); return; }
  const [k, v] = b.dataset.act.split(/:(.*)/); close('sheet');
  ({ s: () => startS(v), j: () => startJ(v), b: () => startB(v), t: startT, skip: () => { store.add({ y: 't' }); goMap(); }, h: () => startHold(v), rd: () => { const [a, n] = v.split(':'); openRead(a, n === undefined ? store.get('rd.' + a) || 0 : +n); }, drop: () => { store.add({ y: 'u', k: v }); goMap(); }, r: () => { const c = load('j'); if (c) resume(c); }, x: () => {} })[k]();
});
$('bS').onclick = () => { const c = load('s'); if (c) resume(c); else startS(); };
$('bJ').onclick = () => { const c = load('j'); if (c) resume(c); else startJ(); };
$('bB').onclick = () => sheet(`<h2>ボス戦</h2><p>本番と同じ長さの問題を、ヒントも言葉のカードもなしで解きます。メモと電卓は使えます。勝つと、島に城が建ちます。</p><ul class="list" style="margin-top:12px">${(c => (c && c.m === 'b' ? `<li><button data-act="r">途中のボス戦の続き<small>${BANK.items[c.q].name}</small></button></li>` : ''))(load('j'))}${Object.values(REGIONS).filter(r => Core.bossesOf(r.id).length).map(r => {
  const p = r.areas.filter(Core.open), need = Math.ceil(p.length / 2), on = Core.bossOpen(S, r.id);
  return `<li><button data-act="b:${r.id}" ${on ? '' : 'disabled'}>${r.name}の島${S.castles[r.id] ? '（城あり）' : ''}<small>${on ? '挑めます。目安は3分、長くかかっても続けられます' : `公開中の${p.length}領地のうち${need}つを占領すると挑めます`}</small></button></li>`; }).join('')}</ul><div class="acts"><button class="x" data-act="x" style="flex:1">閉じる</button></div>`);
$('bH').onclick = () => sheet(`<h2>持ち帰った問題</h2><p>メモごと残っています。スマホで持ち帰り、家のパソコンで続きを解くこともできます。</p><ul class="list" style="margin-top:12px">${Object.values(S.holds).reverse().map(e => `<li><button data-act="h:${safe(e.i)}">${BANK.items[e.q].name}<small>${e.ses && e.ses.m === 'b' ? 'ボス戦・' : ''}${nm(BANK.items[e.q].a)}・${S.day - Core.dayOf(e.t) ? `${S.day - Core.dayOf(e.t)}日前` : '今日'}</small></button></li>`).join('')}</ul><div class="acts"><button class="x" data-act="x" style="flex:1">閉じる</button></div>`);
const hello = () => sheet(`<h2>ようこそ、統計の陣へ</h2><p>準1級の範囲を39の領地に分けた、陣取りのゲームです。</p><div class="memo"><ul><li><b>さくっと</b>：書かずに答えられる5問。電車で3分。</li><li><b>じっくり</b>：メモに書いて考える1題。時間制限はありません。</li><li>放っておいた領地は、忘れたころに奪われそうになります。問題を解いて守ってください。</li></ul></div><p>はじめに10問の腕試しをすると、実力に合う問題から始まります。分からない問題は「わからない」で構いません。</p><div class="acts"><button class="go" data-act="t">腕試しを始める<small>10問・約5分</small></button><button class="x" data-act="skip">飛ばす</button></div>`, 'hello');

/* ---------- 対局 ---------- */
// s = { m: s さくっと / t 腕試し / j じっくり / b ボス, cards, n, looked: 調べた言葉, t0, sec, … } j と b は q・v・md・only・cap・ink も持つ
const slot = m => (m === 's' || m === 't' ? 's' : 'j');
// 別のタブで同じ対局が先へ進んだり、終わったりしていたら、古い内容で上書きしない。sid は対局の印、up は書いた時刻
const stale = () => { const c = s && s.up && store.get('cur.' + slot(s.m)); return !!(s && s.up) && (!c || c.sid !== s.sid || c.up > s.up); };
const keep = () => { if (!s || s.done || stale()) return; s.sid ||= Math.random().toString(36).slice(2); s.up = Math.max(Date.now(), (s.up || 0) + 1); store.put('cur.' + slot(s.m), s); };
const leave = () => { s = null; line = null; ['memo', 'calc', 'term'].forEach(close); goMap(); toast('この問題は、別の画面で先に進んでいます。'); };
// 問題を直した後でも、途中の対局を開けるようにする。選択肢の数や答え方が変わっていたら、配り直す
function fit(x) {
  for (const c of x.cards) {
    const q = qOf(c, x), n = q.ng ? q.ng.length : 0;
    if (q.num !== undefined ? !c.o : c.o && c.o.includes(0) && c.o.every(i => i <= n)) continue;
    if (q.num !== undefined) { delete c.o; if (c.r !== null) c.pick = ''; } else { c.o = shuf([0, 1, 2, 3].filter(i => i <= n)); if (c.r !== null) c.pick = c.r === 1 ? 0 : c.r === 0 ? 1 : null; }
  }
  return x;
}
const good = x => { try { return x && Array.isArray(x.cards) && x.cards.length > x.n && x.cards.every(c => c.k === 'w' ? BANK.terms[c.w] : c.k === 'q' ? BANK.items[c.id] : c.k === 'st' ? make(x.q, x.v).steps[c.i] : BANK.items[x.q]) ? fit(x) : null; } catch { return null; } };
const load = k => good(store.get('cur.' + k));
const drop = x => store.put('cur.' + slot(x.m), null);
const whole = (x = s) => make(x.q, x.v);
const qOf = (c, x = s) => (c.k === 'w' ? { ...BANK.terms[c.w].q, h: [] } : c.k === 'q' ? make(c.id, c.v) : c.k === 'st' ? whole(x).steps[c.i] : whole(x));
const deal = c => { const q = qOf(c); c.h = 0; c.r = null; if (q.num === undefined) c.o = shuf([0, ...shuf(q.ng.map((_, i) => i + 1)).slice(0, c.k === 'all' && s.m === 'b' ? 4 : 3)]); return c; };
const begin = x => { s = { n: 0, looked: [], t0: Date.now(), sec: 0, ...x }; s.cards.forEach(c => { if (c.r === undefined) deal(c); }); keep(); resume(s); };
const resume = x => { s = x; val = ''; show('play'); ask(); };
const steps = only => (only || whole().steps.map((_, i) => i)).map(i => ({ k: 'st', i }));
const cardS = c => (c.w ? { k: 'w', w: c.w, p: 'r' } : { k: 'q', id: c.id, v: c.v, p: c.p });

function startS(a) { calcS(); begin({ m: 's', a, cards: Core.pickS(S, Math.random, a || undefined).map(cardS) }); }
function startT() { calcS(); begin({ m: 't', cards: Core.pickTest(S, Math.random).map(cardS) }); }
// 途中のじっくりやボス戦があるときは、消さずに持ち帰りへ移す
function aside() { const c = load('j'); if (!c) return; toHold(c); toast('途中だった1題は、持ち帰りに移しました。'); drop(c); }
function startJ(a) { aside(); calcS(); const p = Core.pickJ(S, Math.random, a || undefined); s = { q: p.id, v: p.v }; begin({ m: 'j', ...s, md: p.mode, cap: p.cap, only: p.only, ink: [], cards: p.mode === 'step' ? steps(p.only) : [{ k: 'all' }] }); }
function startB(r) { aside(); calcS(); const p = Core.pickB(S, Math.random, r); begin({ m: 'b', q: p.id, v: p.v, md: 'whole', ink: [], cards: [{ k: 'all' }] }); }
const HOLD = ['m', 'q', 'v', 'md', 'cap', 'only', 'cards', 'n', 'looked', 'sec', 'pw', 'walk', 'hinted'];
// 手書きの線から、形に効かない点を省く（両端を結ぶ直線からのずれが t より小さい点は捨てる）
function thin(l, t) {
  const n = l.length / 2, on = new Uint8Array(n), todo = [[0, n - 1]]; on[0] = on[n - 1] = 1;
  while (todo.length) {
    const [a, b] = todo.pop(), ax = l[2 * a], ay = l[2 * a + 1], dx = l[2 * b] - ax, dy = l[2 * b + 1] - ay, L = dx * dx + dy * dy; let far = t, at = 0;
    for (let i = a + 1; i < b; i++) { const px = l[2 * i] - ax, py = l[2 * i + 1] - ay, k = L ? Math.max(0, Math.min(1, (px * dx + py * dy) / L)) : 0, d = Math.hypot(px - k * dx, py - k * dy); if (d > far) { far = d; at = i; } }
    if (at) { on[at] = 1; todo.push([a, at], [at, b]); }
  }
  return l.filter((_, i) => on[i >> 1]);
}
// 持ち帰りの手書きは約4万字まで。消した分を除き、形を保ったまま点を減らす。それでも多いときだけ、古い線から捨てる
function pack(ink) {
  const all = ink.slice(ink.lastIndexOf('c') + 1), size = l => JSON.stringify(l).length; let out = all;
  for (const t of [0.3, 0.4, 0.5, 0.6, 0.7, 0.85, 1, 1.25, 1.5]) { if (size(out) <= 4e4) break; out = all.map(l => thin(l, t)); }
  while (size(out) > 4e4) out = out.slice(Math.ceil(out.length / 20)); return out;
}
function toHold(x) { store.add({ y: 'k', q: x.q, v: x.v, ses: Object.fromEntries(HOLD.map(k => [k, x[k]])), ink: pack(x.ink || []) }); }
function startHold(i) { const e = S.holds[i]; if (!e) return; const x = good(JSON.parse(JSON.stringify({ m: 'j', t0: Date.now(), ink: e.ink || [], ...e.ses }))); if (!x) { store.add({ y: 'u', k: i }); toast('この問題は新しくなったため、開けませんでした。'); return goMap(); } aside(); store.add({ y: 'u', k: i }); s = x; keep(); resume(x); }

$('hold').onclick = () => { if (stale()) return leave(); toHold(s); drop(s); s = null; goMap(); toast('メモごと持ち帰りました。「持ち帰り」から、いつでも続けられます。'); };
$('quit').onclick = () => { keep(); s = null; goMap(); };

let val = '';
const KIND = { d: '守り', a: '攻め', r: '復習', t: '腕試し' };
const isJ = () => s.m === 'j' || s.m === 'b', plain = () => s.m === 'b' && !s.walk, areaOf = c => (c.k === 'q' ? BANK.items[c.id].a : BANK.items[s.q].a);
function caseHtml(c) {
  if (c.k === 'w') return c.chk ? 'この対局で確かめた言葉です。' : '前に確かめた言葉です。';
  const q = c.k === 'q' ? qOf(c) : whole(), t = q.c ? tx(q.c, plain()) : '';
  return c.k === 'st' ? `${t}<div class="want"><b>求めるもの：</b>${tx(q.q, plain())}</div>` : t;
}
function ask() {
  still();
  const c = s.cards[s.n], J = isJ(), it = c.k === 'w' ? null : BANK.items[c.k === 'q' ? c.id : s.q];
  $('fb').hidden = true; $('tools').hidden = false;
  const text = c.k === 'w' ? `${c.chk ? '思い出しチェック' : '言葉の復習'}　${BANK.terms[c.w].t}` : !J ? `${AREAS[it.a].base && c.p === 'a' && !Core.open(it.a) ? '土台' : KIND[c.p]}` : s.walk ? `一手ずつ見直し　${it.name}` : s.m === 'b' ? `ボス戦　${it.name}` : `${s.only ? 'つまずいた手の復習' : s.cap ? '占領に挑戦' : '攻め'}`, here = it && !s.walk && s.m !== 'b' ? it.a : '';
  $('kind').innerHTML = here ? `${spot(here)}<span>${text}<small>${isle(here)}「${lab(here)}」　›</small></span>` : text; $('kind').disabled = !here; $('kind').onclick = () => where(here);
  $('case').innerHTML = caseHtml(c); $('tip').hidden = !$('play').querySelector('.case .w') || c.k === 'w';
  $('hold').hidden = s.m !== 'j' || s.walk || c.k === 'w'; $('memob').hidden = $('calcb').hidden = !J || c.k === 'w'; $('hint').hidden = !qOf(c).h.length || s.m === 't';
  $('clock').hidden = s.m !== 'b' || s.walk; tick0();
  if (c.r !== null) { render(); feedback(c); } else render();
  scrollTo(0, 0);
}
function pips() {
  const l = s.cards; $('pips').innerHTML = l.length < 2 ? '' : l.map((c, i) => `<i class="${c.r !== null ? (c.r === 1 ? 'ok' : 'ng') : i === s.n ? 'now' : ''}" aria-label="${i + 1}問目${c.r !== null ? (c.r === 1 ? '、正解' : '、不正解') : ''}">${c.r !== null ? (c.r === 1 ? '○' : '×') : i + 1}</i>`).join('');
}
const optText = (q, i) => (i ? q.ng[i - 1][0] : q.ok), ansText = q => (q.num !== undefined ? F(q.num, q.dp) : tx(q.ok, true));
function render() {
  const c = s.cards[s.n], q = qOf(c), done = c.r !== null; pips();
  let b = '';
  if (c.k === 'st' && c.i) b += `<ol class="log">${whole().steps.slice(0, c.i).map((x, i) => `<li>${i + 1}手目　${tx(x.log, true)}</li>`).join('')}</ol>`;
  b += `<p class="q">${c.k === 'st' ? `<small class="log">${c.i + 1}手目</small><br>` : ''}${tx(q.q, plain())}</p>`;
  if (c.o) { const cut = c.h > 2 && q.h.length < 3 ? c.o.filter(i => i).slice(0, 2) : []; b += `<div class="opts">${c.o.map(i => `<button class="o ${done ? (!i ? 'ok' : i === c.pick ? 'ng' : '') : cut.includes(i) ? 'cut' : ''}" data-i="${i}" ${done || cut.includes(i) ? 'disabled' : ''}>${tx(optText(q, i), true)}</button>`).join('')}</div>`; }
  else if (done) b += `<div class="opts"><div class="o ok">${ansText(q)}</div>${c.r === 0 ? `<div class="o ng">あなたの答え　${safe(c.pick)}</div>` : ''}</div>`;
  if (c.h && !done) b += `<div class="hint" aria-live="polite">${q.h.slice(0, c.h).map(h => `<p>${tx(h, true)}</p>`).join('')}${c.h > 2 && q.h.length < 3 ? '<p>選択肢を2つ消しました。</p>' : ''}</div>`;
  if (!c.o && !done) b += `<div class="num"><output id="nv" aria-label="入力中の答え">${val || '　'}</output><button class="ok" id="nok" ${/\d/.test(val) ? '' : 'disabled'}>決定</button></div><div class="keys" id="nk">${['7', '8', '9', '⌫', '4', '5', '6', '−', '1', '2', '3', '.', '0'].map(k => `<button data-k="${k}" aria-label="${k === '⌫' ? '1文字消す' : k === '−' ? 'マイナス' : k}">${k}</button>`).join('')}</div>`;
  if (c.k === 'all' && !done) b += '<button class="alt" id="alt">一手ずつ解く</button>';
  $('body').innerHTML = b; $('hint').textContent = `ヒント ${c.h}/3`; $('hint').disabled = c.h >= 3;
}
$('hint').onclick = () => {
  const c = s.cards[s.n]; if (c.h >= 3) return; c.h++; keep(); render();
  const h = document.querySelector('.hint').getBoundingClientRect(), t = $('tools').getBoundingClientRect(); if (h.bottom > t.top - 8) scrollBy(0, h.bottom - t.top + 8);
};
const key = k => { val = k === '⌫' ? val.slice(0, -1) : k === '−' ? (val[0] === '−' ? val.slice(1) : '−' + val) : (k === '.' && val.includes('.')) || val.length > 9 ? val : val + k; $('nv').textContent = val || '　'; $('nok').disabled = !/\d/.test(val); };
const toNum = t => parseFloat(t.replace('−', '-'));
$('skip').onclick = () => answer(2, null);
$('body').addEventListener('click', e => {
  const o = e.target.closest('button.o'), k = e.target.closest('[data-k]');
  if (o && !o.disabled) answer(+o.dataset.i ? 0 : 1, +o.dataset.i);
  else if (k) key(k.dataset.k);
  else if (e.target.id === 'nok') submit();
  else if (e.target.id === 'alt') { if (s.m === 'b') { store.add({ y: 'b', q: s.q, v: s.v, r: 2, sp: 1 }); s.walk = true; toast('ボス戦は終わりにして、一手ずつ見直します。'); } if (s.cards[s.n].h) s.hinted = 1; s.md = 'step'; s.cards = steps().map(deal); s.n = 0; val = ''; keep(); ask(); }
});
const submit = () => answer(numOk(qOf(s.cards[s.n]), toNum(val)) ? 1 : 0, val);
addEventListener('keydown', e => {
  if (shown !== 'play' || document.querySelector('dialog[open]') || !$('nv') || e.ctrlKey || e.metaKey) return;
  const k = { Backspace: '⌫', '-': '−' }[e.key] || (/^[\d.]$/.test(e.key) ? e.key : ''); if (k) { e.preventDefault(); key(k); } else if (e.key === 'Enter' && !e.target.closest('button') && /\d/.test(val)) { e.preventDefault(); submit(); }
});
function answer(r, pick) {
  if (stale()) return leave();
  const c = s.cards[s.n]; if (c.r !== null) return; c.r = r; c.pick = pick; val = '';
  if (c.k === 'q') store.add({ y: 's', q: c.id, v: c.v, r, h: c.h ? 1 : 0, p: c.p });
  else if (c.k === 'w') store.add({ y: 'w', k: c.w, r: r === 1 ? 1 : 0 });
  else if (s.m === 'b' && c.k === 'all') store.add({ y: 'b', q: s.q, v: s.v, r, sp: 0, sec: s.sec });
  keep(); render(); feedback(c);
}
function feedback(c) {
  still();
  const q = qOf(c), all = c.k === 'all', why = c.r === 0 && c.o ? q.ng[c.pick - 1][1] : '', last = s.n + 1 >= s.cards.length, walk = all && c.r !== 1 && q.steps;
  const nx = !last ? (c.k === 'st' ? '次の一手へ' : '次へ') : newWords().length ? '調べた言葉を思い出す' : '結果を見る';
  $('tools').hidden = true; $('fb').className = 'fb' + (c.r === 1 ? '' : ' ng');
  $('fb').innerHTML = `<h2>${c.r === 1 ? '○ 正解' : c.r === 2 ? '大丈夫、ここで覚えましょう' : '× 不正解'}</h2>${why ? `<p><b>${tx(why, true)}</b></p>` : ''}<p>${tx(q.ex, true)}</p>${all && q.steps ? `<ol>${q.steps.map(x => `<li>${tx(x.log, true)}</li>`).join('')}</ol>` : ''}${walk ? '<button class="more" id="walk">一手ずつ見直す</button>' : ''}<button class="go" id="next">${nx}</button>`;
  $('fb').hidden = false; $('fb').scrollTop = 0; $('next').focus({ preventScroll: true });
  const k = $('body').querySelector('.o.ok').getBoundingClientRect(), f = $('fb').getBoundingClientRect(); if (k.bottom > f.top - 8) scrollBy(0, k.bottom - f.top + 8);
  $('next').onclick = next; if (walk) $('walk').onclick = () => { s.walk = true; s.cards.push(...steps().map(deal)); s.n++; keep(); ask(); };
}
const newWords = () => s.looked.filter(w => BANK.terms[w] && !s.cards.some(c => c.w === w));
function next() {
  if (stale()) return leave();
  s.n++;
  if (s.n >= s.cards.length) {                              // 調べた言葉は新しい3つまで確かめ、残りは次のさくっとに回す
    const w = newWords(); w.slice(0, -3).forEach(k => store.add({ y: 'w', k, r: 0 })); s.looked = w.slice(-3);
    s.cards.push(...s.looked.map(k => deal({ k: 'w', w: k, chk: 1 }))); s.looked = [];
    if (s.n >= s.cards.length) return finish();
  }
  if (s.m === 't') {                                      // 腕試しは、直前の答えに応じて次の難しさを変える
    const q = BANK.items[s.cards[s.n].id], lv = s.cards[s.n - 1].r === 1 ? 2 : 1, l = q ? (AREAS[q.a].base ? Core.kiso : a => Core.list('s', a))(q.a).filter(x => x.lv === lv) : [];
    if (q && q.lv !== lv && l.length) { const id = shuf(l)[0].id; s.cards[s.n] = deal({ k: 'q', id, v: Math.floor(Math.random() * variants(id)), p: 't' }); }
  }
  keep(); ask();
}

/* ---------- 結果 ---------- */
function finish() {
  const x = s, chk = x.cards.filter(c => c.chk), A = x.cards.filter(c => !c.chk);
  if (x.m === 'j' || x.walk) {
    const all = A.filter(c => c.k === 'all'), st = A.filter(c => c.k === 'st'), h = x.hinted || A.some(c => c.h) ? 1 : 0, w = chk.every(c => c.r === 1) ? 1 : 0, base = { y: 'j', q: x.q, v: x.v, h, w };
    if (x.m === 'j' && all.length) store.add({ ...base, rs: [all[0].r], cap: x.cap ? 1 : 0 });
    if (st.length) store.add({ ...base, rs: st.map(c => c.r), cap: !x.walk && x.cap ? 1 : 0, ...(x.walk || x.only ? { only: st.map(c => c.i) } : {}) });
  }
  if (x.m === 't') store.add({ y: 't' });
  drop(x); x.done = true;
  const B = Core.replay(store.ev.filter(e => e.t < x.t0), x.t0); calcS();
  const list = A.filter(c => c.k !== 'w'), ok = list.filter(c => c.r === 1).length, areas = [...new Set(list.map(areaOf))], F_ = [];
  let head = '', castle = false;
  for (const a of areas) {
    const p = B.areas[a], q = S.areas[a], n = nm(a), b0 = Core.statusOf(B, a), left = q.due - S.day;
    if (AREAS[a].base && !Core.open(a)) continue;
    if (!p.own && q.own) { fresh.push(a); head = `${lab(a)}、<br>${p.lost ? '奪還！' : '占領！'}`; F_.push([n, `${p.lost ? '取り返しました' : '占領しました'}<small>次の復習は${left}日後です。</small>`]); }
    else if (q.lost) F_.push([n, `${p.own ? '奪われていました<small>' : ''}取り返すまで、あと${2 - q.back}問${p.own ? 'です。</small>' : ''}`]);
    else if (b0 === 'warn') { const win = q.iv >= p.iv; if (q.due !== p.due || q.iv !== p.iv) F_.push(['守り　' + n, win ? `守りました<small>次の復習は${left}日後です。${q.iv === p.iv && p.iv < 4 ? 'ヒントを使ったので、間隔は変わりません。' : ''}</small>` : `守りが弱くなりました<small>まだ奪われてはいません。${Math.max(1, left)}日後にもう一度出ます。</small>`]); }
    else if (!q.own) {
      const why = x.cap && x.m === 'j' ? (x.walk ? '通しの1題は、正解すると占領できます。次は別の問題で挑めます。' : x.hinted || A.some(c => c.h) ? 'ヒントを使ったので、占領は次の機会に持ち越しです。' : A.filter(c => c.r !== 1).length > (x.md === 'whole' ? 0 : 1) ? (x.md === 'whole' ? '通しの1題は、正解すると占領できます。次は別の問題で挑めます。' : '占領の条件は、ミス1手以内です。次は別の問題で挑めます。') : 'まだ思い出せない言葉があったので、占領は次の機会に持ち越しです。') : q.g >= 100 && p.g < 100 ? '目盛りが満ちました。次は、じっくりの1題で占領に挑めます。' : '';
      if (q.g > p.g || why) F_.push(['攻め　' + n, `目盛り ${Math.floor(p.g)}% → ${Math.floor(q.g)}%<span class="bar"><i style="width:${q.g}%"></i></span>${why ? `<small>${why}${x.cap ? '今日もう一度挑むときは、地図でこの領地を押して「じっくり」を選んでください。' : ''}</small>` : ''}`]);
    }
  }
  if (x.m === 'b') { castle = A[0].r === 1 && A[0].k === 'all'; const r = REGIONS[AREAS[BANK.items[x.q].a].region]; head = castle ? `${r.name}の島に、<br>城が建った！` : ''; F_.unshift(['ボス戦', castle ? `勝ちました<small>かかった時間は${Math.floor(x.sec / 60)}分${x.sec % 60}秒、目安は3分です。</small>` : 'まだ勝てていません<small>次は、別の数字か別の問題が出ます。</small>']); }
  const r0 = Core.rankOf(B), r1 = Core.rankOf(S), up = r1.p - r0.p;
  F_.unshift([x.m === 't' ? '腕試し' : list.length > 1 ? '正解' : '結果', list.length > 1 ? `${list.length}${isJ() ? '手' : '問'}中 ${ok}${isJ() ? '手' : '問'}` : ok ? '正解' : '不正解']);
  if (x.m === 't') { const weak = [...new Set(list.filter(c => c.r !== 1).map(areaOf))].filter(a => AREAS[a].base); F_.push(['2級の範囲で、先に確かめたい所', weak.length ? weak.map(nm).join('、') + '<small>関係する領地を攻めるときに、先に出します。</small>' : '見つかりませんでした']); }
  F_.push(['棋力', x.m === 't' ? `${r1.name}から始めます<small>39領地すべてを合わせた目安です。領地を攻めると上がっていきます。</small>` : r1.lv > r0.lv ? `${r0.name} → ${r1.name}に昇級` : r1.lv < r0.lv ? `${r0.name} → ${r1.name}` : `${r1.name}<small>${Math.abs(up) < 2e-4 ? '変わりません' : up > 0 ? `${r1.next}に近づきました` : '少し下がりました'}</small>`]);
  if (chk.length) F_.push(['調べた言葉', chk.map(c => `${BANK.terms[c.w].t}　${c.r === 1 ? '思い出せました' : 'もう一度出ます'}`).join('<br>')]);
  $('et').innerHTML = head || (x.m === 't' ? '腕試し、完了' : ok / list.length >= 0.75 ? 'よい一局でした' : '次につながる一局');
  $('ef').innerHTML = F_.map(f => `<div><dt>${f[0]}</dt><dd>${f[1]}</dd></div>`).join('');
  $('er').innerHTML = `<p class="tip">問題を押すと、解説を読み直せます</p>${list.map(c => { const q = qOf(c); return `<details><summary>${c.r === 1 ? '○' : '×'}　${tx(q.q, true)}</summary><div>${c.k === 'q' && q.c ? `<p>${tx(q.c, true)}</p>` : ''}<p><b>答え：${ansText(q)}</b></p><p>${tx(q.ex, true)}</p></div></details>`; }).join('')}`;
  $('againb').textContent = x.m === 'j' || x.m === 'b' ? 'もう1題' : 'もう1局'; $('againb').onclick = () => (x.m === 'j' || x.m === 'b' ? startJ() : startS(x.a));
  show('end'); s = null;
}
$('back').onclick = goMap;

/* ---------- 言葉のカード ---------- */
let figNow = null;
function card(w, free) {
  const T = BANK.terms[w]; if (!T) return;
  if (s && !free && !s.looked.includes(w) && !s.cards.some(c => c.w === w)) { s.looked.push(w); keep(); }
  const f = T.fig; figNow = f || null;
  $('term').innerHTML = `<h2>${T.t}</h2>${tx(T.b, true)}${f ? `<figure class="fig"><figcaption>${tx(f.cap, true)}。${f.k === 'bars' ? '棒を押すと変わります' : 'つまみを動かすと変わります'}</figcaption>${f.k === 'bars' ? '<div class="bars" id="bars"></div>' : `<div id="crv"></div><input type="range" id="rng" min="${f.lo}" max="${f.hi}" step="${f.step}" value="${f.x0}" aria-label="横軸の値">`}<p class="ax">${tx(f.ax, true)}</p><p class="say" id="say" aria-live="polite"></p></figure>` : ''}${free ? '' : '<p class="ax" style="text-align:left;margin-top:12px">調べても減点はありません。対局の最後に、1問だけ思い出しましょう。</p>'}<div class="acts"><button class="go" data-x>${free ? '閉じる' : '問題に戻る'}</button></div>`;
  if (f) f.k === 'bars' ? bars(f.i) : curve(f.x0);
  $('term').showModal(); $('term').scrollTop = 0;
}
function bars(i) {
  const f = figNow, el = $('bars'), top = Math.max(...f.xs.map(f.f));
  if (!el.children.length) el.innerHTML = f.xs.map((x, j) => `<button data-b="${j}" aria-label="${x}、${f.f(x).toFixed(3)}"><i style="height:${f.f(x) / top * 84}px"></i><b>${x}</b></button>`).join('');
  [...el.children].forEach((b, j) => b.setAttribute('aria-pressed', j === i)); $('say').innerHTML = tx(f.say(f.xs[i]), true);
}
function curve(x) {
  const f = figNow, W = 300, H = 104, P = 3, N = 120, X = u => P + (u - f.lo) / (f.hi - f.lo) * (W - 2 * P), at = j => f.lo + (f.hi - f.lo) * j / N, ys = Array.from({ length: N + 1 }, (_, j) => f.f(at(j))), top = Math.max(...ys, 1e-9), Y = v => H - v / top * (H - 8);
  const line = (a, b) => { const p = []; for (let j = 0; j <= N; j++) { const u = a + (b - a) * j / N; p.push(`${X(u).toFixed(1)} ${Y(f.f(u)).toFixed(1)}`); } return p.join('L'); };
  const area = (a, b) => (b > a ? `<path d="M${X(a)} ${H}L${line(a, b)}L${X(b)} ${H}z" fill="#6f9fc2"/>` : '');
  $('crv').innerHTML = `<svg viewBox="0 0 ${W} ${H + 20}" role="img" aria-label="分布の形">${f.side === 'r' ? area(x, f.hi) : f.side === 'l' ? area(f.lo, x) : ''}<path d="M${line(f.lo, f.hi)}" fill="none" stroke="#1b4b7d" stroke-width="2"/><path d="M${P} ${H}H${W - P}" stroke="#8ba3b5"/><path d="M${X(x)} ${H}V${Y(f.f(x))}" stroke="#d8402a" stroke-width="2"/><g font-size="12" font-weight="700" fill="#4a6076"><text x="${P}" y="${H + 16}">${F(f.lo)}</text><text x="${W - P}" y="${H + 16}" text-anchor="end">${F(f.hi)}</text></g></svg>`;
  $('say').innerHTML = tx(f.say(x), true);
}
$('term').addEventListener('click', e => { const b = e.target.closest('[data-b]'); if (b) bars(+b.dataset.b); else if (e.target === $('term') || e.target.closest('[data-x]')) close('term'); });
$('term').addEventListener('input', e => { if (e.target.id === 'rng') curve(+e.target.value); });
document.addEventListener('click', e => { const w = e.target.closest('.w[data-w]'); if (w) card(w.dataset.w, !s); });
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.w[data-w]')) { e.preventDefault(); card(e.target.dataset.w, !s); } });

/* ---------- 解説 ---------- */
let rd = null;                                               // 開いている解説 [領地, ページ]
function openRead(a, n) {
  const l = READ[a], c = l[n = Math.max(0, Math.min(l.length - 1, n))]; rd = [a, n]; store.put('rd.' + a, n);
  $('rdp').innerHTML = l.map((_, i) => `<i class="${i === n ? 'now' : i < n ? 'ok' : ''}">${i + 1}</i>`).join('');
  $('rdk').textContent = `${nm(a)}の解説`; $('rdh').textContent = c.t; $('rdb').innerHTML = tx(c.b);
  $('rdb').querySelectorAll('[data-fig]').forEach(f => c.figs[f.dataset.fig](f));
  $('rd0').disabled = !n; $('rd1').textContent = n < l.length - 1 ? '次へ' : 'さくっとで確かめる';
  still(); show('read'); scrollTo(0, 0);
}
$('rd0').onclick = () => openRead(rd[0], rd[1] - 1);
$('rd1').onclick = () => { const [a, n] = rd; if (n < READ[a].length - 1) return openRead(a, n + 1); store.put('rd.' + a, 0); startS(a); };
$('rdx').onclick = () => { goMap(); openArea(rd[0]); };
$('rdt').onclick = () => sheet(`<h2>目次</h2><ul class="list" style="margin-top:12px">${READ[rd[0]].map((c, i) => `<li><button data-act="rd:${rd[0]}:${i}">${i + 1}　${c.t}</button></li>`).join('')}</ul><div class="acts"><button class="x" data-act="x" style="flex:1">閉じる</button></div>`);

/* ---------- メモ ---------- */
// 1本の線は [x, y, x, y, …]、'c' は全部消した印。描いたときの幅 pw を覚え、違う幅の画面では拡大・縮小する
let line = null; const ink = $('ink'), g2 = ink.getContext('2d');
const pen = k => { g2.strokeStyle = g2.fillStyle = '#10263d'; g2.lineWidth = 2.4 * k; g2.lineCap = g2.lineJoin = 'round'; g2.beginPath(); };
// 別の大きさの画面で書いたメモは、右端と下端まで入る倍率で見せる
let zoom = 1;
function fitInk(b) { let x = s.pw, y = 1; for (const o of s.ink.slice(s.ink.lastIndexOf('c') + 1)) for (let i = 0; i < o.length; i += 2) { if (o[i] > x) x = o[i]; if (o[i + 1] > y) y = o[i + 1]; } return Math.min(b.width / x, b.height / y); }
function paint() {
  const d = Math.min(devicePixelRatio || 1, 3), b = ink.getBoundingClientRect(); if (!b.width || !s) return;
  if (!s.pw || !s.ink.length) s.pw = b.width;
  const k = zoom = fitInk(b); ink.width = Math.round(b.width * d); ink.height = Math.round(b.height * d); g2.setTransform(d * k, 0, 0, d * k, 0, 0);
  for (const o of s.ink.slice(s.ink.lastIndexOf('c') + 1)) stroke(o); memoBtns();
}
function stroke(p) {
  pen(1); const n = p.length / 2, x = i => p[2 * i], y = i => p[2 * i + 1];
  if (n < 2) { g2.arc(x(0), y(0), 1.6, 0, 7); g2.fill(); return; }
  g2.moveTo(x(0), y(0)); for (let i = 1; i < n - 1; i++) g2.quadraticCurveTo(x(i), y(i), (x(i) + x(i + 1)) / 2, (y(i) + y(i + 1)) / 2); g2.lineTo(x(n - 1), y(n - 1)); g2.stroke();
}
function memoBtns() { const l = s.ink, on = l.length && l[l.length - 1] !== 'c'; $('mu').disabled = !l.length; $('mc').disabled = !on; $('ph').hidden = !!(on || line); }
const pt = e => { const b = ink.getBoundingClientRect(), k = zoom; const at = (v, max) => Math.round(Math.max(0, Math.min(max, v)) / k * 2) / 2; return [at(e.clientX - b.left, b.width), at(e.clientY - b.top, b.height)]; };
ink.addEventListener('pointerdown', e => { if (line || e.button > 0) return; e.preventDefault(); line = pt(e); line.id = e.pointerId; try { ink.setPointerCapture(e.pointerId); } catch { /* 取れなくても書ける */ } memoBtns(); });
ink.addEventListener('pointermove', e => {
  if (!line || e.pointerId !== line.id) return; const c = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
  for (const m of c.length ? c : [e]) { const [x, y] = pt(m), n = line.length, px = line[n - 2], py = line[n - 1]; if (Math.hypot(x - px, y - py) < 1.5) continue; line.push(x, y); pen(1); g2.moveTo(px, py); g2.lineTo(x, y); g2.stroke(); }
});
const lift = e => { if (!line || e.pointerId !== line.id) return; s.ink.push([...line]); line = null; paint(); };
ink.addEventListener('pointerup', lift); ink.addEventListener('pointercancel', lift); ink.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
$('memob').onclick = () => { const c = s.cards[s.n]; $('mq').innerHTML = `<p class="mk">${tx(qOf(c).q, plain())}</p><div>${caseHtml(c)}</div>`; $('mq').scrollTop = 0; line = null; $('memo').showModal(); paint(); };
$('mu').onclick = () => { s.ink.pop(); paint(); }; $('mc').onclick = () => { s.ink.push('c'); paint(); };
$('mb').onclick = () => close('memo'); $('mk').onclick = () => $('calcb').onclick(); $('memo').addEventListener('close', keep);
addEventListener('resize', () => { if ($('memo').open) paint(); });

/* ---------- 電卓（普通電卓と同じく、押した順に計算する） ---------- */
let acc = null, op = null, cur = '0', fr = true, got = false;      // fr: 次の数字で打ち直す、got: 計算に使う数が入っている
$('ck').innerHTML = ['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', '0', '.', '=', '+', '√', 'C'].map(k => `<button data-c="${k}">${k}</button>`).join('');
const fmt = x => (Number.isFinite(x) ? String(+x.toPrecision(10)).replace('-', '−') : 'エラー');
const calc = () => { const b = toNum(cur); return op === '+' ? acc + b : op === '−' ? acc - b : op === '×' ? acc * b : acc / b; };
$('ck').onclick = e => {
  const k = e.target.dataset.c; if (!k) return;
  if (/[\d.]/.test(k)) { got = true; if (fr) { cur = k === '.' ? '0.' : k; fr = false; } else if (!(k === '.' && cur.includes('.')) && cur.length < 11) cur = cur === '0' && k !== '.' ? k : cur + k; }
  else if (k === 'C') { acc = op = null; cur = '0'; fr = true; got = false; }
  else if (k === '√') { cur = fmt(Math.sqrt(toNum(cur))); fr = got = true; }
  else { if (op && got) cur = fmt(calc()); acc = toNum(cur); op = k === '=' ? null : k; fr = true; got = false; }
  $('cd').textContent = cur;
};
$('calcb').onclick = () => { const o = !!s.cards[s.n].o; $('cuse').hidden = o; $('cx').style.flex = o ? '1' : ''; $('calc').showModal(); };
$('cx').onclick = () => close('calc');
$('cuse').onclick = () => { if (/\d/.test(cur)) { const q = qOf(s.cards[s.n]), x = toNum(cur); val = fmt(+x.toFixed(Math.max(4, (q.dp || 0) + 2))).slice(0, 10); close('memo'); render(); } close('calc'); };

/* ---------- 記録 ---------- */
$('rank').onclick = $('bR').onclick = () => {
  const r = Core.rankOf(S), act = Object.keys(AREAS).filter(a => S.areas[a].n > 0), st = a => { const l = Object.values(BANK.items).filter(q => q.a === a).map(q => S.q[q.id]).filter(Boolean); return [l.reduce((t, q) => t + q.n, 0), l.reduce((t, q) => t + q.ok, 0)]; };
  const days = new Set(store.ev.filter(e => 'sjb'.includes(e.y)).map(e => Core.dayOf(e.t))).size, weak = act.filter(a => st(a)[0] > 2).sort((x, y) => S.areas[x].th - S.areas[y].th).slice(0, 4), rev = Object.values(S.rev).filter(d => d <= S.day + 1).length + Object.values(S.redo).length + Object.values(S.words).filter(w => w.due <= S.day + 1).length;
  $('recb').innerHTML = `<div class="big">棋力の目安<strong>${r.name}</strong><span class="bar"><i style="width:${r.prog * 100}%"></i></span><p style="margin-top:8px">39領地すべての、標準の問題を自力で解ける見込みから計算しています。初段が、合格に届く力の目安です。${r.full ? '' : `今は問題のない領地があるため、公開中の領地だけで届くのは${r.cap}までです。`}</p></div>
    <h3>これまで</h3><div class="big">${S.n}問を解き、${days}日遊びました<br>明日までに出る復習　${rev}件</div>
    ${weak.length ? `<h3>伸びしろのある領地</h3><ul class="list">${weak.map(a => `<li><button data-a="${a}">${nm(a)}<small>${st(a)[0]}問中 ${st(a)[1]}問正解・${ST[Core.statusOf(S, a)]}</small></button></li>`).join('')}</ul>` : ''}
    <h3>言葉のカード</h3><div class="chips">${Object.keys(BANK.terms).filter((k, i, l) => l.findIndex(x => BANK.terms[x].b === BANK.terms[k].b) === i).sort((a, b) => a.localeCompare(b, 'ja')).map(k => `<button data-t="${k}">${BANK.terms[k].t}</button>`).join('')}</div>
    <h3>記録の保存</h3><p>${{ ok: 'Claudeのアカウントに保存しています。スマホとパソコンのどちらで開いても、同じ記録で続けられます。', wait: 'いまはこの端末に保存しています。通信が戻ると、アカウントにも自動で保存します。', local: 'この端末にだけ保存しています。' }[store.state]}</p>
    <div class="acts col"><button class="wide" id="copy">記録の要約をコピー</button><button class="wide" id="retest">腕試しをもう一度する</button></div>
    <p style="margin-top:16px">領地の順番と用語は、<a style="color:#fff" href="https://note.com/tak661/n/n0e5d78f6563b" target="_blank" rel="noopener">とけたろうさんの準1級講座</a>に合わせています。問題と解説は、このゲームのために作ったものです。</p>`;
  $('retest').onclick = startT;
  $('copy').onclick = async () => {
    const t = `統計の陣の記録\n棋力 ${r.name}、${S.n}問、${days}日\n` + act.map(a => `${nm(a)}：${ST[Core.statusOf(S, a)]}、${st(a)[0]}問中${st(a)[1]}問正解`).join('\n') + '\n間違えたままの問題：' + Object.keys(S.rev).concat(Object.keys(S.redo)).map(id => id).join('、');
    try { await navigator.clipboard.writeText(t); toast('コピーしました。Claudeとの会話に貼ると、苦手な所を相談できます。'); } catch { toast('この画面ではコピーできませんでした。'); }
  };
  show('rec');
};
$('recx').onclick = goMap;
$('recb').addEventListener('click', e => { const a = e.target.closest('[data-a]'), t = e.target.closest('[data-t]'); if (a) openArea(a.dataset.a); if (t) card(t.dataset.t, true); });

/* ---------- 時計と保存 ---------- */
const tick0 = () => { if (s) $('clock').textContent = `${Math.floor(s.sec / 60)}:${String(s.sec % 60).padStart(2, '0')}（目安 3分）`; };
setInterval(() => { if (shown === 'play' && s && !document.hidden && $('fb').hidden) { s.sec++; if (s.m === 'b') tick0(); } }, 1000);
store.on(() => {                                            // 別の端末の記録が届いた
  if (shown !== 'map') return; const k = $('sheet').open && $('sheet').dataset.kind; goMap(); if (k === 'hello' && (S.placed || S.n)) close('sheet');
});
document.addEventListener('visibilitychange', () => { if (document.hidden) { keep(); store.flush(); } else { store.wake(); if (shown === 'map') goMap(); else if (shown === 'play' && stale()) leave(); } });
addEventListener('online', store.wake);
goMap(); if (!S.placed && !S.n && !load('s')) hello();
store.connect();
