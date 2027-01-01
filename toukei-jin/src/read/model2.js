// ベイズ法とMCMCの解説。じゃんけんの例（グーが出る割合 θ）を、最初から最後まで使う
{
  const { W, path, norm, svg, axis, btns, part, gauss } = KIT, SEA = '#1b4b7d', RED = '#d8402a', SKY = '#6f9fc2', MUTE = '#4a6076';
  const X = t => 14 + t * (W - 28), pos = (x, a, b) => (x <= 0 || x >= 1 ? 0 : x ** a * (1 - x) ** b), T5 = [0, 0.2, 0.4, 0.6, 0.8, 1];
  const A = 8, B = 6, TOP = A / (A + B), post = t => pos(t, A, B) / pos(TOP, A, B), dens = norm(post), MEAN = 9 / 16;   // グー7回、グー以外3回の事後分布 Be(9, 7)。post は頂上を1とした高さ
  const say = (el, h) => { el.innerHTML = tx(h); };
  const txt = (x, y, s, c = MUTE, at = 'middle') => `<text x="${x}" y="${y}" font-size="12" font-weight="700" fill="${c}" text-anchor="${at}">${s}</text>`;
  // 0から1を30個に分けた棒グラフ
  const hist = (l, y0, top, h) => { const n = Array(30).fill(0); for (const v of l) n[Math.min(29, Math.floor(v * 30))]++; return n.map((k, i) => (k ? `<rect x="${(X(i / 30) + 0.5).toFixed(1)}" y="${(y0 - Math.min(1, k / l.length * 30 / top) * h).toFixed(1)}" width="${((W - 28) / 30 - 1).toFixed(1)}" height="${(Math.min(1, k / l.length * 30 / top) * h).toFixed(1)}" fill="${SKY}"/>` : '')).join(''); };
  const avg = l => l.reduce((a, b) => a + b, 0) / l.length;
  const walk = (x, w, n) => { const l = []; let ok = 0; for (let i = 0; i < n; i++) { const c = x + (2 * Math.random() - 1) * w; if (Math.random() * post(x) <= post(c) && post(c) > 0) { x = c; ok++; } l.push(x); } return { l, ok: ok / n }; };

  const figs = {
    // 1 結果を入れると、山が動く
    update(el) {
      let g = 0, o = 0; const box = part(el), s = part(el, 'say'), prior = norm(t => pos(t, 1, 3));
      const draw = () => {
        const f = norm(t => pos(t, 1 + g, 3 + o)), top = Math.max(3.2, ...Array.from({ length: 101 }, (_, i) => f(i / 100))), Y = v => 132 - v / top * 118, n = g + o;
        box.innerHTML = svg(168, `<path d="${path(f, 0, 1, X, Y)}L${X(1)} 132H${X(0)}z" fill="#cfe0ec"/><path d="${path(prior, 0, 1, X, Y)}" fill="none" stroke="${MUTE}" stroke-width="2" stroke-dasharray="5 4"/><path d="${path(f, 0, 1, X, Y)}" fill="none" stroke="${SEA}" stroke-width="2.5"/>${n ? `<path d="M${X(g / n)} 132v-9" stroke="${RED}" stroke-width="3"/>` : ''}${axis(132, X, T5, 'θ（グーが出る割合）')}`, '事前分布と事後分布の山');
        say(s, n ? `グー <b>${g}回</b>、グー以外 <b>${o}回</b>。データの割合は ${F(g / n, 2)}、事後分布の平均は <b>${F((2 + g) / (6 + n), 2)}</b> です。` : 'まだ結果がないので、事後分布は事前分布と同じ形です。');
      };
      const add = (a, b) => { if (g + o + a + b > 300) { g = o = 0; } else { g += a; o += b; } draw(); };
      btns(el, [['グーだった', () => add(1, 0), 1], ['グー以外', () => add(0, 1), 1]]);
      btns(el, [['10回まとめて', () => { let k = 0; for (let i = 0; i < 10; i++) k += Math.random() < 0.7; add(k, 10 - k); }], ['最初に戻す', () => { g = o = 0; draw(); }]]); draw();
    },
    // 2 高さどうしをかける
    times(el) {
      const box = part(el), r = document.createElement('input'), s = part(el, 'say'); Object.assign(r, { type: 'range', min: 0.02, max: 0.98, step: 0.01, value: 0.5 }); r.setAttribute('aria-label', 'θ の値'); box.after(r);
      const P = t => pos(t, 1, 3) / pos(0.25, 1, 3), L = t => pos(t, 7, 3) / pos(0.7, 7, 3), rows = [['事前分布', P, MUTE], ['尤度', L, SKY], ['かけ算した山', t => P(t) * L(t), SEA]];
      const draw = () => { const t = +r.value; box.innerHTML = svg(252, rows.map(([n, f, c], i) => { const y0 = 62 + i * 76, Y = v => y0 - v * 54; return `<path d="${path(f, 0, 1, X, Y)}L${X(1)} ${y0}H${X(0)}z" fill="${c}" fill-opacity=".22"/><path d="${path(f, 0, 1, X, Y)}" fill="none" stroke="${c}" stroke-width="2.5"/><path d="M${X(0)} ${y0}H${X(1)}" stroke="#8ba3b5"/><path d="M${X(t)} ${y0}V${Y(f(t))}" stroke="${RED}" stroke-width="2.5"/>${i === 1 ? txt(X(0), y0 - 42, n, '#10263d', 'start') : txt(X(1), y0 - 42, n, '#10263d', 'end')}`; }).join('') + axis(214, X, T5, 'θ'), '事前分布、尤度、2つをかけた山'); say(s, `$θ=${F(t, 2)}$ での高さ<br>事前分布 ${F(P(t), 2)}　×　尤度 ${F(L(t), 2)}　＝　<b>${F(P(t) * L(t), 2)}</b>`); };
      r.oninput = draw; draw();
    },
    // 4 山の上での、3つの値の場所
    points(el) {
      const Y = v => 118 - v * 92, mark = (v, n, c, y, at, dx) => `<path d="M${X(v)} 118V${y + 4}" stroke="${c}" stroke-width="2.5"/>${txt(X(v) + dx, y, n, c, at)}`;
      part(el).innerHTML = svg(152, `<path d="${path(post, 0, 1, X, Y)}L${X(1)} 118H${X(0)}z" fill="#cfe0ec"/><path d="${path(post, 0, 1, X, Y)}" fill="none" stroke="${SEA}" stroke-width="2.5"/>${mark(1 / 3, '事前分布の平均 0.33', MUTE, 62, 'end', 4)}${mark(MEAN, '事後分布の平均 0.56', SEA, 14, 'middle', 0)}${mark(0.7, '最尤推定値 0.70', RED, 46, 'start', -2)}${axis(118, X, T5, 'θ')}`, '事後分布の山と、事前分布の平均、事後分布の平均、最尤推定値の場所');
    },
    // 5 取り出した値で、平均や確率を調べる
    draws(el) {
      let l = []; const box = part(el), s = part(el, 'say'), one = () => { for (;;) { const t = Math.random(); if (Math.random() <= post(t)) return t; } };
      const draw = () => { const Y = v => 118 - v / 4 * 104; box.innerHTML = svg(152, `${l.length ? hist(l, 118, 4, 104) : ''}<path d="${path(dens, 0, 1, X, Y)}" fill="none" stroke="${SEA}" stroke-width="2.5"/>${axis(118, X, T5, 'θ')}`, '取り出した値の棒グラフと、本当の事後分布'); say(s, l.length ? `${l.length}個の平均は <b>${F(avg(l), 3)}</b>（本当は 0.563）。0.5より大きい値の割合は <b>${F(l.filter(v => v > 0.5).length / l.length, 3)}</b>（本当は 0.696）。` : '線が、本当の事後分布です。値を取り出してみましょう。'); };
      const add = n => { if (l.length >= 20000) l = []; for (let i = 0; i < n; i++) l.push(one()); draw(); };
      btns(el, [['10個', () => add(10)], ['100個', () => add(100), 1], ['1000個', () => add(1000)]]); btns(el, [['最初に戻す', () => { l = []; draw(); }]]); draw();
    },
    // 6 MH法の1歩
    step(el) {
      // 1歩ずつのときは、表示した数字だけで計算し直せるように、値は小数第2位、高さは有効数字3桁にそろえる
      const r2 = v => Math.round(v * 100) / 100, high = v => +post(v).toPrecision(3);
      let x = 0.3, c = null, l = [], last = ''; const box = part(el), s = part(el, 'say'), num = v => F(v, 2), STEP = 0.2;
      const draw = () => {
        const Y = v => 108 - v * 92, y0 = 226, dot = (v, col, n) => `<path d="M${X(v)} 108V${Y(post(v))}" stroke="${col}" stroke-width="2" stroke-dasharray="3 3"/><circle cx="${X(v)}" cy="${Y(post(v))}" r="7" fill="${col}" stroke="#fff" stroke-width="2"/>${txt(Math.min(W - 16, Math.max(16, X(v))), Math.max(12, Y(post(v)) - 12), n, col)}`;
        const bin = Array(30).fill(0); for (const v of l) bin[Math.min(29, Math.floor(v * 30))]++;
        const top = Math.max(4, Math.max(...bin) / (l.length || 1) * 30), S = v => y0 - v / top * 62;      // 記録が少ないうちは、いちばん多い所に高さを合わせる
        box.innerHTML = svg(260, `<path d="${path(post, 0, 1, X, Y)}" fill="none" stroke="#8ba3b5" stroke-width="2"/>${c === null || c <= 0 || c >= 1 ? '' : dot(c, RED, '') + txt(X(c), 123, '候補', RED)}${dot(x, SEA, '今の値')}<path d="M${X(0)} 108H${X(1)}" stroke="#8ba3b5"/>${txt(X(0), 148, l.length ? `記録した ${l.length}個の値` : 'ここに記録がたまります', MUTE, 'start')}${l.length ? hist(l, y0, top, 62) : ''}${l.length >= 100 ? `<path d="${path(dens, 0, 1, X, S)}" fill="none" stroke="${SEA}" stroke-width="2"/>` : ''}${axis(y0, X, T5, 'θ')}`, '山の上の今の値と候補、記録した値の棒グラフ');
        b1.textContent = c === null ? '候補を出す' : '移るか決める';
      };
      const rec = v => { if (l.length >= 20000) l = []; l.push(v); };
      const go = () => {
        if (c === null) {
          x = r2(x); do c = r2(x + (2 * Math.random() - 1) * STEP); while (c === x); const out = c <= 0 || c >= 1, r = high(c) / high(x);
          last = out ? `候補は ${num(c)} です。0から1の外なので高さは0で、$r=0$ になります。` : `今の値は ${num(x)}、候補は ${num(c)} です。高さの比は $r=${F(high(c))}÷${F(high(x))}≒$<b>${num(r)}</b>${r >= 1 ? ' で、1以上です。' : ' で、1より小さいので、乱数 $u$ と比べます。'}`;
        } else {
          const r = high(c) / high(x); let ok = r >= 1, why = '$r$ が1以上なので、必ず移ります。';
          if (!ok) { const u = Math.random(); ok = r > 0 && u <= r; const d = num(u) === num(r) ? 4 : 2; why = `乱数は $u=${F(u, d)}$。$r≒${F(r, d)}$ ${ok ? '以下なので、低いほうへでも移ります。' : 'より大きいので、移らずに残ります。'}`; }
          if (ok) x = c; c = null; rec(x); last = `${why}<b>${num(x)} を記録</b>しました。`;
        }
        draw(); say(s, last);
      };
      const many = n => { c = null; const w = walk(x, STEP, n); w.l.forEach(rec); x = w.l[n - 1]; draw(); say(s, `${n}歩進めました。記録は ${l.length}個で、平均は <b>${F(avg(l), 3)}</b>（本当は 0.563）です。`); };
      const [b1] = btns(el, [['候補を出す', go, 1]]); btns(el, [['100歩', () => many(100)], ['1000歩', () => many(1000)], ['最初に戻す', () => { x = 0.3; c = null; l = []; draw(); say(s, FIRST); }]]);
      const FIRST = '今の値は 0.30 です。まず「候補を出す」を押してください。'; draw(); say(s, FIRST);
    },
    // 7 歩幅を変えたときの足取り
    trace(el) {
      const box = part(el), s = part(el, 'say'), N = 600, CUT = 100, Xn = i => 30 + i / N * (W - 44), Y = v => 132 - v * 118, K = [['小さい', 0.02], ['ほどよい', 0.3], ['大きい', 3]];
      const run = k => {
        const [n, w] = K[k], { l, ok } = walk(0.02, w, N); bs.forEach((b, i) => b.setAttribute('aria-pressed', i === k));
        box.innerHTML = svg(166, `<rect x="${Xn(0)}" y="14" width="${Xn(CUT) - Xn(0)}" height="118" fill="#d5dde3"/>${txt(Xn(CUT / 2), 28, '捨てる')}<path d="M${Xn(0)} ${Y(MEAN)}H${Xn(N)}" stroke="${RED}" stroke-width="1.5" stroke-dasharray="5 4"/><path d="M${[0.02, ...l].map((v, i) => `${Xn(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('L')}" fill="none" stroke="${SEA}" stroke-width="1.5" stroke-linejoin="round"/><path d="M${Xn(0)} 14V132H${Xn(N)}" fill="none" stroke="#8ba3b5"/>${[0, 0.5, 1].map(v => txt(24, Y(v) + 4, F(v), MUTE, 'end')).join('')}${[0, 200, 400, 600].map(v => txt(Xn(v), 147, v)).join('')}${txt(Xn(N / 2), 162, '歩数（縦は θ の値）')}`, `歩幅が${n}ときの、値の動き`);
        say(s, `候補は「今の値 ± ${F(w)}」の範囲から選びました。移った割合は <b>${Math.round(ok * 100)}%</b>、101歩目からの平均は <b>${F(avg(l.slice(CUT)), 3)}</b>（本当は 0.563）です。`);
      };
      const bs = btns(el, K.map(([n], i) => [n, () => run(i)])); run(1);
    },
    // 8 ギブスサンプリング
    gibbs(el) {
      const R = 0.8, SD = Math.sqrt(1 - R * R), box = part(el), s = part(el, 'say'), Xa = v => 160 + v * 42, Yb = v => 122 - v * 34; let a = -2.6, b = 2.6, side = 0, tr = [[a, b]], dots = [];
      const clip = v => Math.max(-3.3, Math.min(3.3, v)), move = () => { if (side) b = clip(R * a + SD * gauss()); else a = clip(R * b + SD * gauss()); side = 1 - side; };
      const ell = k => { let d = ''; for (let i = 0; i <= 60; i++) { const t = i / 30 * Math.PI, u = k * Math.cos(t), v = k * Math.sin(t); d += `${i ? 'L' : 'M'}${Xa(u).toFixed(1)} ${Yb(R * u + SD * v).toFixed(1)}`; } return d; };
      const draw = () => { box.innerHTML = svg(252, `<path d="${ell(2.45)}z" fill="#e0ebf2"/><path d="${ell(1.55)}z" fill="#c3d8e6"/><path d="${ell(0.75)}z" fill="#a3c3d8"/>${dots.map(p => `<circle cx="${Xa(p[0]).toFixed(1)}" cy="${Yb(p[1]).toFixed(1)}" r="2.2" fill="${SEA}"/>`).join('')}<path d="M${tr.map(p => `${Xa(p[0]).toFixed(1)} ${Yb(p[1]).toFixed(1)}`).join('L')}" fill="none" stroke="${RED}" stroke-width="2"/><circle cx="${Xa(a)}" cy="${Yb(b)}" r="6" fill="${RED}" stroke="#fff" stroke-width="2"/><path d="M14 6V238H306" fill="none" stroke="#8ba3b5"/>${txt(160, 251, 'a')}${txt(6, 122, 'b')}`, '2つの母数の事後分布と、ギブスサンプリングの足取り'); };
      const go = () => { move(); tr.push([a, b]); tr = tr.slice(-9); draw(); say(s, side ? `$b=${F(b, 2)}$ に固定して、<b>$a$ を作り直しました</b>。点は横に動きます。次は $b$ の番です。` : `$a=${F(a, 2)}$ に固定して、<b>$b$ を作り直しました</b>。点は縦に動きます。次は $a$ の番です。`); if (!side) { dots.push([a, b]); dots = dots.slice(-1200); } };
      const many = () => { if (side) { move(); dots.push([a, b]); } for (let i = 0; i < 300; i++) { move(); move(); dots.push([a, b]); } dots = dots.slice(-1200); tr = [[a, b]]; draw(); say(s, '300周（$a$ と $b$ を300回ずつ）進めました。点の集まりが、色の濃い所ほど多くなっていきます。'); };
      const first = () => { a = -2.6; b = 2.6; side = 0; tr = [[a, b]]; dots = []; draw(); say(s, '色が濃い所ほど、事後分布の高い所です。点は、わざと外れた所から始めます。'); };
      btns(el, [['1つ動かす', go, 1]]); btns(el, [['300周', many], ['最初に戻す', first]]); first();
    },
  };
  const fig = (k, cap) => `<figure class="fig" data-fig="${k}"><figcaption>${cap}</figcaption></figure>`;

  READ.model2 = [
    { t: 'データを見て、考えを直す', b: `
<p>友だちとじゃんけんをします。この友だちがグーを出す割合を $θ$（シータ）とします。$θ$ は0から1までのどれかの値ですが、本当の値は分かりません。</p>
<p>10回のうち7回がグーだったら、[[最尤推定値|最尤法]]では $θ$ を $7÷10=0.7$ と1つに決めます。でも、たった10回で「0.7です」と言い切るのは、少し不安ですよね。</p>
<p>ベイズ法では、$θ$ を1つに決めません。<b>「$θ$ はこのあたりにありそうだ」という考えを、山の形で表します。</b>山が高い所ほど、ありそうな値です。</p>
<p>じゃんけんをする前にも、「手は3種類だから、3分の1くらいだろう」という考えはあります。これが[[事前分布]]です。結果を見て直した後の山が、[[事後分布]]です。</p>
${fig('update', '結果を入れて、山を動かしてみましょう。点線が事前分布、青い山が事後分布、赤い印がデータの割合です')}
<p>「10回まとめて」は、本当は7割グーを出す友だちと、10回じゃんけんした結果を入れます。何度か押すと、次の2つに気づきます。</p>
<ul><li>結果が増えるほど、山は細くなります。$θ$ の場所が、はっきりしてくるからです。</li><li>はじめは事前分布に引っ張られますが、結果が増えるほど、データの割合に近づきます。</li></ul>` },
    { t: '事後分布は、かけ算で作る', b: `
<p>山を直す計算は、次のかけ算1つだけです。</p>
<p class="fm">事後分布 ∝ 尤度 × 事前分布</p>
<dl class="defs"><dt>事前分布</dt><dd>データを見る前の、$θ$ の山</dd><dt>[[尤度]]</dt><dd>$θ$ がその値だとしたら、今のデータがどれくらい出やすいか</dd><dt>∝</dt><dd>「比例する」。高さの倍率だけが違い、形は同じという意味</dd></dl>
<p>友だちがグーを7回、グー以外を3回出したとします。そうなる確率は $θ^{7}(1−θ)^{3}$ に比例します。これが尤度です。事前分布は、平均が3分の1の山 $θ(1−θ)^{3}$ にします。</p>
${fig('times', 'つまみで $θ$ を動かすと、同じ場所の高さどうしのかけ算が見られます。事前分布と尤度は、それぞれの頂上を1とした高さです')}
<p>尤度の頂上は0.7ですが、かけ算した山の頂上は、それより左にあります。事前分布が「0.7は大きすぎる」と引き止めるからです。</p>
<h3>分母はどこへ行ったのか</h3>
<p>ベイズの定理には、本当は分母があります。データを $x$、尤度を $f(x|θ)$、事前分布を $π(θ)$ と書くと、事後分布は次の式です。</p>
<p class="fm">$\\frac{f(x|θ)π(θ)}{∫f(x|θ)π(θ)dθ}$</p>
<p>分母は、分子を $θ$ について全部足し合わせた（積分した）値なので、<b>$θ$ を含まない、ただの1つの数</b>です。山の面積を1にそろえるだけで、山の形は変えません。だから、形を知りたいだけなら無視できます。</p>` },
    { t: '指数を足すだけで済む組み合わせ', b: `
<p>前のページのかけ算を、式でやってみます。同じ文字のかけ算では、右上の数（指数）を足します。</p>
<p class="fm">$θ^{7}(1−θ)^{3}$ × $θ^{1}(1−θ)^{3}$<br>＝ $θ^{8}(1−θ)^{6}$</p>
<p>[[ベータ分布]] $Be(a, b)$ の山は $θ^{a−1}(1−θ)^{b−1}$ に比例します。指数に1を足したものが $a$ と $b$ なので、<b>事前分布は $Be(2, 4)$、事後分布は $Be(9, 7)$</b> です。</p>
<p>事前分布がベータ分布なら、事後分布もベータ分布になりました。このように、データで直しても分布の種類が変わらない事前分布を、[[共役事前分布]]といいます。まず覚えるのは、次の3組です。</p>
<div class="memo"><b>1　回数（二項分布）とベータ分布</b><p>$a$ に「起きた回数」、$b$ に「起きなかった回数」を足します。</p><p>例：$Be(2, 4)$ で、グーが7回、グー以外が3回なら、$Be(2+7, 4+3)=Be(9, 7)$</p></div>
<div class="memo"><b>2　件数（ポアソン分布）とガンマ分布</b><p>$a$ に「件数の合計」、$b$ に「調べた日数」を足します。</p><p>例：庭に来る猫が1日平均 $θ$ 匹で、事前分布が $Ga(3, 2)$ のとき。4日で合計10匹来たら、$Ga(3+10, 2+4)=Ga(13, 6)$ になり、平均は $13÷6≒2.17$ 匹です。</p></div>
<div class="memo"><b>3　測った値（正規分布）の平均と、正規分布</b><p>[[精度]]（分散の逆数）を足します。事後分布の平均は、精度を重みにした平均です。測った値の分散は、分かっているとします。</p><p>例：事前分布が平均10、分散4で、標本平均が16、その分散が2のとき。精度は $\\frac{1}{4}$ と $\\frac{1}{2}$ で、比は1：2です。事後分布の平均は $(10×1+16×2)÷3=14$、精度は $\\frac{1}{4}+\\frac{1}{2}=\\frac{3}{4}$、分散は $\\frac{4}{3}$ です。</p></div>
<h3>ガンマ分布の書き方に注意</h3>
<p>ガンマ分布の2つ目の数には、2つの流儀があります。このゲームでは「率」で書き、平均は $a÷b$ です。とけたろうさんの講座では、率の逆数の「尺度」で書きます。上の例の分布は $Ga(13, 1/6)$ となり、平均は2つの数のかけ算です。どちらも同じ分布です。</p>` },
    { t: '山を、1つの値にまとめる', b: `
<p>事後分布は山のままでも使えますが、「結局、$θ$ はいくつなのか」と聞かれることもあります。答え方は、主に2つです。</p>
<dl class="defs"><dt>平均</dt><dd>山の重心です。ベイズ推定値ともいいます。$Be(a, b)$ の平均は $\\frac{a}{a+b}$ なので、$Be(9, 7)$ では $9÷16≒0.563$ です。</dd><dt>頂上</dt><dd>[[MAP推定値]]といいます。$θ^{8}(1−θ)^{6}$ の頂上は、指数の割合で $8÷(8+6)≒0.571$ です。</dd></dl>
<p>頂上の式は、最尤法と同じ手順で出せます。対数をとって微分し、0とおきます。</p>
<p class="fm">$\\frac{8}{θ}−\\frac{6}{1−θ}=0$　より　$θ=\\frac{8}{14}$</p>
${fig('points', '事後分布の平均は、事前分布の平均と最尤推定値の間に入ります')}
<h3>区間で答える</h3>
<p>この事後分布では、$θ$ が0.32から0.79までに入る確率が95%です。この区間を<b>信用区間</b>（確信区間）といいます。ベイズ法では $θ$ を確率で表すので、「$θ$ がこの区間に入る確率は95%」とそのまま言えます。2級で習った信頼区間では、この言い方はできません。</p>
<h3>次の1回を予測する</h3>
<p>次もグーが出る確率は、$θ$ の値ごとの確率を、山の高さを重みにして平均したものです。この例では、事後分布の平均と同じ0.563になります。最尤推定値の0.7をそのまま使うより、控えめな予測です。</p>` },
    { t: 'MCMCは、なぜ要るのか', b: `
<p>ここまでは、共役な組み合わせなので、公式で平均が出ました。でも、実際に使うモデルでは、うまい組み合わせにならないことが多くあります。</p>
<p>分子の「尤度×事前分布」は、いつでも計算できます。<b>困るのは、分母の積分です。</b>平均や確率を出すには、山の面積が要るからです。</p>
<p>母数が1つなら、$θ$ を100個に細かく区切って足せば済みます。母数が10個あると、組み合わせは $100^{10}=10^{20}$ 通りです。1秒に1億通り計算しても、3万年ほどかかります。</p>
<h3>積分をやめて、値を取り出す</h3>
<p>そこで、事後分布に従う値を、乱数でたくさん取り出します。たくさんあれば、<b>その平均が、事後分布の平均の代わりになります。</b>0.5より大きい値の割合は、「$θ$ が0.5より大きい確率」の代わりになります。</p>
${fig('draws', '個数を増やすと、平均と割合が、本当の値に近づきます')}
<p>乱数を使って、計算の代わりにする方法を、モンテカルロ法といいます。</p>
<p>残る問題は1つです。面積が分からず、「尤度×事前分布」の高さしか計算できない山から、どうやって値を取り出すのか。その答えが[[MCMC]]（マルコフ連鎖モンテカルロ法）です。今いる場所だけを見て次の場所を決める[[マルコフ連鎖]]で、山の上を歩き回ります。</p>` },
    { t: 'MH法を、1歩ずつ動かす', b: `
<p>霧の中で、山を歩いていると想像してください。山の全体は見えません。分かるのは、<b>今いる所と、次に行く候補の、高さの比</b>だけです。次の規則で歩くと、記録した値の集まりが、山の形になっていきます。</p>
<ol><li>今の値の近くから、次の候補を乱数で1つ選ぶ。</li><li>高さの比 $r$＝候補の高さ÷今の高さ を計算する。</li><li>$r$ が1以上なら、候補へ移る。1より小さければ、0から1までの[[一様分布|一様乱数]] $u$ を出す。$u≤r$ なら移り、そうでなければ今の所に残る。</li><li>移っても残っても、今いる所の値を1回記録する。1に戻る。</li></ol>
${fig('step', 'じゃんけんの事後分布の上を、0.30から歩きます。高さは、頂上を1としています')}
<p>10歩ほど1つずつ動かして規則が分かったら、「1000歩」を何度か押してください。記録の棒グラフが、山の形（青い線）に近づきます。</p>
<h3>なぜ、比だけでよいのか</h3>
<p>比をとると、分母の定数は約分されて消えます。だから、高さは「尤度×事前分布」のままで構いません。<b>計算できなくて困っていた積分が、要らなくなりました。</b></p>
<h3>なぜ、低いほうへも移るのか</h3>
<p>高いほうへしか移らないと、頂上に着いたまま動けなくなります。それでは頂上の場所しか分からず、山の広がりが分かりません。</p>
<h3>なぜ、山の形になるのか</h3>
<p>場所がAとBの2つだけで、Aの高さがBの3倍だとします。Aに3000人、Bに1000人がいて、全員がもう一方を候補にします。</p>
<ul><li>AからBへ：$r=\\frac{1}{3}$ なので、3000人のうち約1000人が移る</li><li>BからAへ：$r=3$ なので、1000人全員が移る</li></ul>
<p>出る人数と入る人数が同じなので、3：1のまま変わりません。高さに比例した人数で、つり合います。これは、マルコフ連鎖の[[定常分布]]が、事後分布になっているということです。</p>
<h3>名前について</h3>
<p>候補を、今の値の左右から同じ出やすさで選ぶ方法を、メトロポリス法といいます。出やすさが違うときは、その違いを直す比もかけます。これが[[MH法]]（メトロポリス・ヘイスティングス法）です。今の値を $θ$、候補を $θ′$ とすると、次の式です。</p>
<p class="fm">$r=\\frac{π(θ′)}{π(θ)}$ × $\\frac{q(θ|θ′)}{q(θ′|θ)}$</p>
<p>ここでの $π(θ)$ は事後分布の高さ、$q(θ′|θ)$ は「今が $θ$ のとき、候補に $θ′$ が選ばれる出やすさ」です。左右対称なら、右の分数は1になって消えます。</p>` },
    { t: 'うまく歩けているかを見る', b: `
<p>MCMCは、歩き方が悪いと、答えが外れます。確かめるには、値の動きを折れ線で見ます。次の図は、わざと山から遠い0.02から始めています。</p>
${fig('trace', '候補を選ぶ範囲（歩幅）を変えてみましょう。赤い点線が、本当の平均です。同じボタンをもう一度押すと、乱数が変わります')}
<dl class="defs"><dt>小さい</dt><dd>ほとんど移れますが、少しずつしか進みません。山に着くまでが長く、着いた後も全体を回りきれません。</dd><dt>大きい</dt><dd>候補が山の外ばかりになり、断られ続けます。同じ値が並び、線が平らになります。</dd><dt>ほどよい</dt><dd>すぐに山へ着き、上下に細かく動き続けます。この形が、うまくいっている目印です。</dd></dl>
<h3>最初のほうは捨てる</h3>
<p>始めの値は、人が適当に決めたものです。その影響が残っている間の記録は、事後分布とは関係がないので捨てます。この期間を<b>バーンイン</b>といいます。図の灰色の部分です。</p>
<h3>となりどうしは似ている</h3>
<p>今の値の近くから次を選ぶので、続けて記録した値は似ています（[[自己相関]]）。1000個あっても、独立な1000個ほどの情報はありません。そのため、独立な場合よりも多くの個数が必要です。</p>` },
    { t: 'ギブスサンプリング', b: `
<p>母数が増えると、全部を一度に動かす候補は、断られやすくなります。そこで、<b>1つずつ順番に動かします。</b></p>
<p>[[ギブスサンプリング]]では、ほかの母数を今の値に固定し、残りの1つを[[条件つき分布]]から直接作ります。その分布から直接作るので、断ることがありません。</p>
${fig('gibbs', '母数が $a$ と $b$ の2つある事後分布です。横と縦に、交互に動きます')}
<p>$a$ を作り直したら、次に $b$ を作るときは、<b>作り直した後の新しい $a$</b> に固定します。古い値は使いません。</p>
<h3>MH法との使い分け</h3>
<table class="tb"><tr><th></th><th>MH法</th><th>ギブス</th></tr><tr><td>次の値</td><td>候補を出して、比で決める</td><td>条件つき分布から直接作る</td></tr><tr><td>断ること</td><td>ある</td><td>ない</td></tr><tr><td>必要なもの</td><td>山の高さの比</td><td>乱数を作れる条件つき分布</td></tr></table>
<h3>紙と電卓で計算できるのは</h3>
<p>何千歩も歩くのは、コンピューターの仕事です。手で計算できるのは、次の4つです。このゲームの「じっくり」でも、ここを練習します。</p>
<ul><li>尤度と事前分布をかけて、事後分布の形を出す</li><li>事後分布の平均と、頂上（MAP推定値）を出す</li><li>今の値と候補から、高さの比 $r$ を出す</li><li>乱数 $u$ と $r$ を比べて、次の値を決める</li></ul>
<p>ここまで読めたら、さくっとの5問で確かめてみましょう。</p>` },
  ].map(c => ({ ...c, figs }));
}
