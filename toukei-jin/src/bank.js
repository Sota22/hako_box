// 問題データの登録と、数式の表示。書き方は QUESTIONS.md
const BANK = { items: {}, terms: {}, memo: {} };

function bank({ area, memo, s = [], j = [], b = [], terms = {} }) {
  const add = k => q => {
    if (BANK.items[q.id]) throw Error('同じidの問題があります: ' + q.id);
    BANK.items[q.id] = { ...q, k, a: q.a || area };
  };
  s.forEach(add('s')); j.forEach(add('j')); b.forEach(add('b'));
  if (memo) BANK.memo[area] = memo;
  for (const t in terms) {
    if (BANK.terms[t]) throw Error('同じ言葉のカードがあります: ' + t);
    BANK.terms[t] = terms[t];
  }
}

// 問題の中身を作る。vi は変数の番号（数字を変えない問題では 0）
function make(id, vi = 0) {
  const it = BANK.items[id];
  if (!it) return null;
  const body = it.m ? it.m(it.v[vi % it.v.length]) : it;
  return { ...body, id, a: it.a, k: it.k, lv: it.lv, name: it.name };
}
const variants = id => (BANK.items[id].v || [0]).length;

// 表示用の数。F(0.0498, 3) → "0.050"、F(-1.5) → "−1.5"
const F = (x, d) => (d === undefined ? String(+x.toFixed(10)) : (Math.abs(x) < 0.5 * 10 ** -d ? 0 : x).toFixed(d)).replace('-', '−');

// 数値入力の正誤。途中の丸めによる誤差は正解にする
const tolOf = q => q.tol !== undefined ? q.tol : q.dp ? 1.01 * 10 ** -q.dp : 0.001;
const numOk = (q, x) => Number.isFinite(x) && Math.abs(x - q.num) <= tolOf(q) + 1e-9;

const FN = /^(log|exp|sin|cos|max|min|arg|lim|Cov|Var|Corr|AIC|BIC|DW|tr|det|Po|Ga|Be|Exp|Bin|sgn|AR|MA|ARMA|ARIMA|RSS|SE|MSE|CV)(?![A-Za-z])/;
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// 数式 → HTML
function mx(s) {
  let i = 0, out = '', prev = '';           // prev: 直前が演算子なら '' にして、符号の前後を詰める
  const grp = () => {
    while (s[i] === ' ') i++;
    if (s[i] !== '{') return s[i] === '\\' ? cmdText() : s[i++];
    let d = 1, j = ++i;
    while (i < s.length && d) { if (s[i] === '{') d++; if (s[i] === '}') d--; i++; }
    if (d) throw Error('括弧が閉じていない数式: ' + s);
    return s.slice(j, i - 1);
  };
  const cmdText = () => { const j = i; i++; while (/[a-z]/i.test(s[i] || '')) i++; if (s[i] === '{') grp(); return s.slice(j, i); };
  const split = (t, c) => { const r = ['']; let d = 0; for (const ch of t) { if (ch === '{') d++; if (ch === '}') d--; if (ch === c && !d) r.push(''); else r[r.length - 1] += ch; } return r; };
  while (i < s.length) {
    const c = s[i];
    if (c === '\\') {
      const m = /^\\([a-zA-Z]+)/.exec(s.slice(i));
      if (!m) throw Error('読めない数式: ' + s);
      i += m[0].length;
      const n = m[1];
      if (n === 'frac') { const a = grp(), b = grp(); out += `<span class="fr"><span>${mx(a)}</span><span>${mx(b)}</span></span>`; }
      else if (n === 'sqrt') out += `<span class="rt">√<span>${mx(grp())}</span></span>`;
      else if (n === 'bar') out += `<span class="ba">${mx(grp())}</span>`;
      else if (n === 'hat') out += `<span class="ha">${mx(grp())}</span>`;
      else if (n === 'b') out += `<b class="v">${mx(grp())}</b>`;
      else if (n === 'text') out += `<span class="tx">${esc(grp())}</span>`;
      else if (n === 'mat') { const rows = split(grp(), ';').map(r => split(r, ',')); out += `<span class="mat" style="grid-template-columns:repeat(${rows[0].length},auto)">${rows.flat().map(x => `<span>${mx(x.trim())}</span>`).join('')}</span>`; }
      else throw Error('知らない数式の命令 \\' + n + ': ' + s);
      prev = 'x';
    } else if (c === '^' || c === '_') {
      i++; const g = mx(grp()).replace(/<wbr>/g, ''); out += c === '^' ? `<sup>${g}</sup>` : `<sub>${g}</sub>`; prev = 'x';
    } else if (/[a-z]/i.test(c)) {
      const m = FN.exec(s.slice(i));
      if (m) { out += `<span class="tx">${m[0]}</span>${/[({]/.test(s[i + m[0].length] || '') ? '' : ' '}`; i += m[0].length; } else { out += `<i>${c}</i>`; i++; }
      prev = 'x';
    } else if (/[-−+=≒≠≤≥<>×÷～∝≦≧→]/.test(c)) {
      i++; const o = c === '-' ? '−' : esc(c);
      if (/[−\-+]/.test(c) && !prev) out += o; else out += `<wbr><span class="op">${o}</span>`;
      prev = '';
    } else {
      i++; if (c === ' ') continue;
      out += esc(c) + (c === ',' || c === '，' ? ' ' : '');
      prev = /[([{,|]/.test(c) ? '' : 'x';
    }
  }
  return out;
}

// 本文 → HTML。$…$ は数式、[[鍵]] と [[鍵|表示]] は言葉のカード。plainTerms なら押せない文字にする
function tx(s, plainTerms) {
  // 数字と和文の間の空白は、書き手によって違うので、ここでなくす
  const tight = p => p.replace(/([ぁ-んァ-ヶ一-龥々ー」）、。：]) (?=[0-9−+])/g, '$1').replace(/([0-9%]) (?=[ぁ-んァ-ヶ一-龥々（「])/g, '$1').replace(/、(?=[−+])/g, '、<wbr>');
  // 割り切れる計算の「≒」は「=」にする（数字を変えられる問題では、割り切れる組と割り切れない組がある）
  const exact = p => p.replace(/(^|[=(、。 −ぁ-んァ-ヶ一-龥])([\d.]+) *÷ *([\d.]+) *≒ *[−-]?(\d+(?:\.\d+)?)/g, (m, a, x, y, r) => Math.abs(x / y - r) < 1e-9 ? m.replace('≒', '=') : m);
  // 短い数式（16文字まで）は、途中で改行しない
  const math = h => (h.replace(/<[^>]+>/g, '').replace(/&\w+;/g, '<').length > 16 ? `<span class="m">${h}</span>` : `<span class="m s">${h.replace(/<wbr>/g, '')}</span>`);
  return String(s).split('$').map((p, n) => n % 2 ? math(mx(exact(p))) : tight(exact(p)).replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, k, t) =>
    plainTerms ? t || k : `<span class="w" role="button" tabindex="0" data-w="${k}">${t || k}</span>`)).join('');
}
