# 統計の陣 第1段階 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 地図・さくっと・じっくり・ボス戦・段級位・復習・記録の同期がすべて動き、最初の8領地と土台9領地の問題で遊べる「統計の陣」を、いまの試作と同じURLで遊べるようにする。

**Architecture:** 解答を「出来事の記録」として追記し、領地・目盛り・復習日・段級位はすべて記録を読み直して計算する（`core.js`、画面に依存しない）。問題は領地ごとのファイルに分け、数字を変えられる型は変数の一覧 `v` と組み立て関数 `m(v)` で書く。画面は試作を土台にする。

**Tech Stack:** 素の JavaScript・CSS・HTML、`build.js` で1ファイル化。確認は Node と、用意済みの Playwright。

**Spec:** docs/superpowers/specs/2027-01-01-toukei-jin-design.md

**実行方法:** 依頼者から「作り始めて」と承認済み。仕組みは本人（このセッション）が作り、問題は書き方の見本を1領地分作ってから、領地ごとに分担して並行に書く。書いた担当とは別の担当が、答えを見ずに解いて確かめる（設計書10章）。

## Global Constraints

- 外部ライブラリなし。数式は読み込み後に通信なしで表示でき、幅360pxからはみ出さない。
- 記事の本文・図・問題はリポジトリにもゲームにも載せない。問題・解説・カードはすべて新しく書く。受け取った要約の数値は検算してから使う。
- 範囲は2027年1月1日からの範囲表。画面では「棋力 3級」のように書き、「目安」と添える。
- さくっと: 5問、4択、書かずに答えられるものだけ。じっくり: 1題、時間制限なし。守りは最大2、復習は最大1。
- 復習の間隔 1→3→7→16→35日。奪われるまでの猶予は間隔と同じ日数（最低7日）。奪われた領地は合計2問の正解で戻る。
- 占領は、目盛りが満ちてから標準以上のじっくり1題を、ヒントなし・ミス1手以内で解き、調べた言葉を思い出せたとき。
- 基礎の問題で満たせる目盛りは半分まで。文章の問題の誤答は5つ以上、数字を変える問題は4つ以上、手の選択肢は3つ以上。
- 1領地: さくっと9（基礎4・標準5）、じっくり6（標準4・発展2、うち3題以上に一手ずつの形）。土台は各2問。ボスは公開中の領地がある地方に2題。

## Review Focus

- 日付が変わる前後（深夜の電車）に遊んだとき: 日の区切りは午前4時とし、復習日が二重に進まない。
- 2台で別々に遊んだ記録を合わせたとき: どちらの記録も残り、合わせる順番で結果が変わらない。
- 対局の途中で閉じて開き直したとき: 同じ問題・同じ選択肢の並び・メモのまま続く。問題データが更新されて消えた題は静かに捨てる。
- 保存機能が使えない、端末の保存が壊れている、または空のとき: 遊べるまま起動する。
- 数値入力で「−」「.」だけ、または桁違いの丸めを入れたとき: 固まらず、途中の丸めによる誤差は正解にする。

---

### Task 1: 問題の書式、数式の表示、問題の検査

**Files:** Create `toukei-jin/QUESTIONS.md`, `toukei-jin/src/bank.js`, `toukei-jin/src/areas.js`, `toukei-jin/src/q/suitei1.js`（見本）, `toukei-jin/test/load.js`, `toukei-jin/test/bank.js`, `toukei-jin/test/check/suitei1.js`

**Interfaces:**
- Produces: `bank({area, memo:[…], s:[…], j:[…], b:[…], terms:{…}})`／`BANK.items[id]`（`{id,a,k:'s'|'j'|'b',lv,v,m}`）／`BANK.terms[key]`／`BANK.memo[area]`／`make(id, vi) → 問題の中身`／`tx(s) → HTML`／`F(x, 桁) → 表示用の数`／`AREAS[id] → {id,region,name,label,base,ord,pre,link}`／`REGIONS`

- [ ] `test/bank.js`: 全問題・全変数で、正解と誤答に重複がない、誤答数が下限以上、ヒント数（さくっと2・じっくり3）、`[[語]]` のカードがある、`undefined`/`NaN` が出ない、領地ごとの問題数、正解だけがいちばん長い割合が45%以下、`check/*.js` の独立した計算と正解が一致することを調べる
- [ ] 見本の領地「各種推定法」で `node toukei-jin/test/bank.js suitei1` が通る
- [ ] コミット

### Task 2: 実力・復習・占領・出題の計算

**Files:** Create `toukei-jin/src/core.js`, Test `toukei-jin/test/core.js`

**Interfaces:**
- Consumes: Task 1 の `BANK`, `AREAS`
- Produces: `dayOf(t)`／`replay(events, now) → S`／`statusOf(S, id) → 'soon'|'none'|'part'|'mine'|'warn'|'lost'`／`rankOf(S) → {name, prog, cap}`／`pickS(S, rnd, area?)`／`pickJ(S, rnd, area?)`／`pickTest(S, rnd)`／`pickB(S, rnd, region)`／`bossOpen(S, region)`／`mergeEv(a, b)`
- 出来事: `{i,t,y:'s',q,v,r,h,p}` さくっと（r: 1正解 0不正解 2わからない、p: d守り a攻め r復習 t腕試し）、`{y:'j',q,v,rs,h,w,cap}` じっくり、`{y:'w',k,r}` 言葉、`{y:'b',q,v,r,sp}` ボス、`{y:'k',q,v,…}` 持ち帰り、`{y:'u',k}` 持ち帰りの終了

- [ ] `test/core.js`: 間隔の進み方（1→3→7→16→35、ヒントは据え置き、不正解は1段階戻る）、猶予と奪われる日、2問で戻る、基礎だけでは50で止まる、占領の条件4通り、「わからない」の下げ幅が不正解より小さい、さくっとの構成（守り≤2・復習≤1・残り攻め）、合成の順序によらない、午前4時の区切り、空の記録、未知の問題を含む記録
- [ ] 仮想の受験者（実力3通り）で60日分を自動で遊ばせ、正解率が7〜8割に近いことと、段級位が1局で2つ以上動かないことを確かめる
- [ ] コミット

### Task 3: 画面

**Files:** Create `toukei-jin/src/{template.html,style.css,map.js,app.js}`, `toukei-jin/build.js`, Test `toukei-jin/test/ui.js`

**Interfaces:** Consumes: Task 1・2 の全関数。Produces: `dist/toukei-jin.html`, `docs/toukei-jin/index.html`

- [ ] `test/ui.js`: 腕試し→地図→さくっと→じっくり（一手ずつ／通し／切り替え）→占領→ボス→持ち帰りと再開、途中で閉じて再開、メモ・電卓・カード、320/360/390px で横はみ出しなし、ページの例外0
- [ ] 画面を撮って目で確かめる
- [ ] コミット

### Task 4: 記録の保存と同期

**Files:** Create `toukei-jin/src/store.js`, Test `toukei-jin/test/store.js`

**Interfaces:** Produces: `Store.open() → events`／`Store.add(ev)`／`Store.sync()`／`Store.onchange`。端末: `localStorage['tj.ev']`, `['tj.cur']`, `['tj.dev']`。共有: `data/users/<id>/<端末>-<連番>` に `{ev:[…]}`、1文書150件まで

- [ ] `test/store.js`（偽の db）: 2台の交互の書き込みで両方残る、書き込み失敗後の再送、db なし、端末の保存が壊れている場合
- [ ] コミット

### Task 5: 残り7領地・土台・ボスの問題

**Files:** Create `toukei-jin/src/q/<領地>.js`, `toukei-jin/test/check/<領地>.js`

- [ ] 領地ごとに分担して書き、`node toukei-jin/test/bank.js <領地>` が通る
- [ ] 別の担当が正解を伏せた問題を解き、食い違いを1件ずつ直す
- [ ] 全文を読み、日本語の自然さと解説の正しさを直す
- [ ] コミット

### Task 6: 仕上げと公開

- [ ] 全テスト、README への追記、コミットとプッシュ
- [ ] db と user を宣言し、試作と同じURLを更新。実際の画面で保存されることを db_list で確かめる
