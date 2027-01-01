// 問題データの検査。 node toukei-jin/test/bank.js [領地id …]
const fs = require('fs'), path = require('path'), load = require('./load');
const only = process.argv.slice(2);
const { BANK, AREAS, READ, make, variants, tx, numOk, tolOf } = load(only.length ? only : null);
const errs = [], E = (id, m) => errs.push(`${id}: ${m}`);
const check = {};
for (const f of fs.readdirSync(path.join(__dirname, 'check'))) if (!only.length || only.includes(path.basename(f, '.js'))) Object.assign(check, require('./check/' + f));
const plain = s => tx(s, true).replace(/<sup>/g, '^').replace(/<wbr>/g, '').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, '');
let long = 0, choice = 0, shown = 0;
const cnt = {};
// 仕上がりの目標まで作り終えた領地。ほかは、遊べる最低限の数を満たせばよい
const FULL = ['suitei1', 'kentei4', 'katei0', 'katei1', 'katei2', 'tahen0', 'tahen2', 'tahen3'];
const text = (id, where, s) => {
  if (typeof s !== 'string' || !s.trim()) return E(id, `${where} が空`);
  if ((s.match(/\$/g) || []).length % 2) E(id, `${where} の $ が閉じていない`);
  let h; try { h = tx(s); } catch (e) { return E(id, `${where}: ${e.message}`); }
  if (/undefined|NaN|Infinity|\[object/.test(h)) E(id, `${where} に undefined/NaN: ${plain(s)}`);
  if (/\d\.\d{7,}/.test(plain(s))) E(id, `${where} に桁の多すぎる数: ${plain(s)}`);
  if (/(^|[^\w])-\d/.test(plain(s))) E(id, `${where} の負号が半角: ${plain(s)}`);
  if (/[<>]/.test(s.replace(/\$[^$]*\$/g, '').replace(/<\/?(b|br|table|tr|td|th|sup|sub|p|dl|dt|dd|div|i|span)( [^<>]*)?>/g, ''))) E(id, `${where} に $ の外の < > がある: ${s.slice(0, 60)}`);
  for (const m of s.matchAll(/\[\[([^\]|]+)/g)) if (!BANK.terms[m[1]]) E(id, `カードのない言葉 [[${m[1]}]]`);
};
function answer(id, q, min, whole) {
  text(id, '問い', q.q);
  if (q.num !== undefined) {
    if (!Number.isFinite(q.num)) E(id, 'num が数でない');
    if (q.dp === undefined) E(id, 'dp がない');
    else {
      if (!numOk(q, +q.num.toFixed(q.dp))) E(id, `丸めた正解 ${q.num.toFixed(q.dp)} が不正解になる`);
      if (q.dp === 0 && Math.abs(q.num - Math.round(q.num)) > 1e-6) E(id, `整数で答える問いの正解が ${q.num}`);
      if (q.dp && !/小数第|整数|四捨五入|%/.test(q.q)) E(id, `丸め方が問いにない: ${q.q}`);
    }
    return;
  }
  const ng = q.ng || [];
  text(id, '正解', q.ok);
  if (ng.length < min) E(id, `誤答が ${ng.length} 個（${min} 個以上）`);
  ng.forEach((x, i) => { text(id, `誤答${i + 1}`, x[0]); text(id, `誤答${i + 1}の説明`, x[1]); });
  if ([q.ok, ...ng.map(x => x[0])].some(x => x.includes('[['))) E(id, '選択肢に [[言葉]] は入れない');
  const all = [q.ok, ...ng.map(x => x[0])].map(plain);
  if (new Set(all).size !== all.length) E(id, `選択肢が重複: ${all.join(' | ')}`);
  const L = all.map(s => s.length);
  choice++; if (L[0] > 9 && L[0] > Math.max(...L.slice(1)) + 1) long++;
}
const near = (q, a) => Math.abs(q.num - a) <= Math.max(tolOf(q) / 2, 1e-6);
for (const id in BANK.items) {
  const it = BANK.items[id], a = it.a;
  (cnt[a] ||= { s1: 0, s2: 0, j2: 0, j3: 0, st: 0, b: 0 });
  if (it.k === 's') cnt[a]['s' + it.lv]++; else if (it.k === 'j') cnt[a]['j' + it.lv]++; else cnt[a].b++;
  if (it.k === 'b' ? !/^boss-[a-z]+-\d$/.test(id) : !id.startsWith(a + '-' + it.k)) E(id, 'id の形が違う');
  if (it.v && it.v.length < 3) E(id, '変数が3通り未満');
  const seen = new Set();
  for (let v = 0; v < variants(id); v++) {
    const at = id + (it.v ? '#' + v : ''); let q;
    try { q = make(id, v); } catch (e) { E(at, '作れない: ' + e.message); continue; }
    shown++;
    const key = plain((q.c || '') + q.q); if (seen.has(key)) E(at, '同じ問題文の変数がある'); seen.add(key);
    if (q.c) text(at, '問題文', q.c);
    answer(at, q, it.k === 's' ? (it.v ? 4 : 5) : 4);
    text(at, '解説', q.ex);
    const nh = it.k === 's' ? 2 : it.k === 'j' ? 3 : 0;
    if ((q.h || []).length !== nh) E(at, `ヒントが ${(q.h || []).length} 個（${nh} 個）`);
    (q.h || []).forEach((h, i) => text(at, 'ヒント' + (i + 1), h));
    if (it.k !== 's') {
      if (!it.name) E(at, 'name がない');
      if (!v && q.steps) cnt[a].st++;
      if (it.k === 'b' && !q.steps) E(at, 'ボスに steps がない');
      (q.steps || []).forEach((s, i) => {
        const sid = `${at}/手${i + 1}`;
        answer(sid, s, 3); text(sid, '解説', s.ex); text(sid, 'log', s.log);
        if ((s.h || []).length !== nh) E(sid, `ヒントが ${(s.h || []).length} 個（${nh} 個）`);
        (s.h || []).forEach((h, k) => text(sid, 'ヒント' + (k + 1), h));
      });
      if (q.steps && (q.steps.length < 3 || q.steps.length > 5)) E(at, `手が ${q.steps.length} 個（3〜5手）`);
    }
    // 独立した計算との突き合わせ
    const c = check[id], needs = it.v || q.num !== undefined || (q.steps || []).some(s => s.num !== undefined);
    if (!c) { if (needs && !v) E(id, 'check に計算し直しがない'); continue; }
    const r = c(it.v ? it.v[v] : undefined);
    const cmp = (w, x, want) => { if (want === null || want === undefined) return; if (x.num !== undefined ? !near(x, want) : plain(x.ok) !== plain(String(want))) E(w, `計算し直しと不一致: 問題 ${x.num !== undefined ? x.num : plain(x.ok)} / 計算 ${want}`); };
    if (r !== null && typeof r === 'object') {
      cmp(at, q, r.ans); (r.steps || []).forEach((w, i) => q.steps && cmp(`${at}/手${i + 1}`, q.steps[i], w));
      if (q.num !== undefined && r.ans === undefined) E(at, '計算し直しの ans がない');
      (q.steps || []).forEach((s, i) => { if (s.num !== undefined && typeof (r.steps || [])[i] !== 'number') E(`${at}/手${i + 1}`, '計算し直しがない'); });
    } else cmp(at, q, r);
  }
}
// 解説。使える印が問題より多いので、それを除いてから文字を調べる
if (!only.length) for (const a in READ) READ[a].forEach((c, i) => {
  const id = `解説 ${a} の${i + 1}`; if (!AREAS[a] || !c.t) E(id, '領地か題がない');
  text(id, '本文', c.b.replace(/<\/?(h3|ul|ol|li|figure|figcaption)( [^<>]*)?>/g, ''));
  for (const m of c.b.matchAll(/data-fig="(\w+)"/g)) if (typeof c.figs[m[1]] !== 'function') E(id, '図がない: ' + m[1]);
});
for (const t in BANK.terms) { const w = BANK.terms[t], id = 'カード「' + t + '」'; text(id, '本文', w.b.replace(/<\/?[a-z][^>]*>/g, '')); if (!w.t || !w.q) { E(id, 't か q がない'); continue; } answer(id, w.q, 3); text(id, '解説', w.q.ex); if (w.fig) { const f = w.fig, xs = f.k === 'bars' ? f.xs : [f.lo, f.x0, f.hi]; xs.forEach(x => { if (!Number.isFinite(f.f(x))) E(id, '図の高さが数でない'); text(id, '図の説明', f.say(x)); }); } }
for (const a in cnt) {
  const c = cnt[a], A = AREAS[a]; if (!A) { E(a, '領地がない'); continue; }
  const want = FULL.includes(a) ? c.s1 >= 4 && c.s2 >= 5 && c.j2 >= 4 && c.j3 >= 2 && c.st >= 3
    : A.base && !(c.j2 + c.j3) ? c.s1 >= 1 && c.s1 + c.s2 >= 2 : c.s1 >= 2 && c.s2 >= 3 && c.j2 + c.j3 >= 2 && c.st >= 1;
  if (!want) E(a, `問題数が足りない ${JSON.stringify(c)}`);
  if (!(BANK.memo[a] || []).length) E(a, '要点メモがない');
  (BANK.memo[a] || []).forEach(m => text(a, '要点メモ', m));
}
const rate = choice ? long / choice : 0;
if (rate > 0.3) E('全体', `正解だけが目立って長い選択肢が ${(rate * 100).toFixed(0)}%（30%以下に）`);
console.log(JSON.stringify(cnt)); console.log(`確認した問題 ${shown}、正解が目立って長い割合 ${(rate * 100).toFixed(0)}%`);
if (errs.length) { console.log(errs.slice(0, 60).join('\n')); console.log(`問題あり ${errs.length} 件`); process.exit(1); }
console.log('問題なし');
