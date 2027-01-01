// 9地方・39領地。ord は攻める順（とけたろう氏の講座の単元順）、pre は前提になる土台
const REGIONS = {}, AREAS = {};
{
  const N = 'https://note.com/tak661/n/', CHEAT = 'https://toketarou.com/quasi_1_cheatsheet/';
  // [地図の表示, 正式名, 記事, 前提] 記事が '' のものはチートシートへ。先頭に * があるものは2級の土台
  const R = {
    kakuritsu: ['確率', [['事象と|確率', '*事象と確率', ''], ['母関数', '確率分布と母関数', 'n66f128bc7d40', ['bunpu0', 'kakuritsu2']], ['特性値', '*分布の特性値', 'nd6273f8a73ac'], ['変数|変換', '変数変換', ''], ['極限|定理', '極限定理・漸近理論', '']]],
    bunpu: ['分布', [['離散型', '*離散型分布', ''], ['連続型', '連続型分布', 'n33bf30a5860d', ['kakuritsu2', 'bunpu2']], ['標本|分布', '*標本分布', '']]],
    suitei: ['推定', [['統計量', '統計量', ''], ['最尤法', '各種推定法', 'naa07701ea24a', ['bunpu0', 'suitei2']], ['点推定', '*点推定の性質', ''], ['漸近的|性質', '漸近的性質', ''], ['区間|推定', '*区間推定', '']]],
    kentei: ['検定', [['検定の|基礎', '*検定の基礎', ''], ['検定法|の導出', '検定法の導出', ''], ['正規の|検定', '*正規分布に関する検定', ''], ['一般の|検定', '*一般の分布に関する検定法', ''], ['ノン|パラ', 'ノンパラメトリック法', 'nbbd859cacb42', ['kentei0', 'kentei3']]]],
    kaiki: ['回帰', [['重回帰', '重回帰分析', 'n7bf83c37a091'], ['回帰|診断', '回帰診断法', ''], ['質的|回帰', '質的回帰', 'n40bf9f66e3c7', ['kakuritsu0', 'bunpu0']], ['生存|時間', '生存時間・ニューラルネットワーク', 'ne6bb95d2f83a', ['kakuritsu0']]]],
    jikken: ['実験と分割表', [['分散|分析', '分散分析と実験計画法', 'n394c0b4a747b', ['bunpu2', 'kentei2']], ['標本|調査', '標本調査法', 'nb8f0a38070f6', ['suitei2']], ['分割表', '分割表の解析', ''], ['対数|線形', '分割表のモデル', '']]],
    tahen: ['多変量', [['主成分', '主成分分析', 'n0dc36b0c7a5e', ['kakuritsu2']], ['判別', '判別分析', 'n44506a5f5c44'], ['クラス|ター', 'クラスター分析', 'n054a210d2823', ['kakuritsu2']], ['因子|分析', '因子分析と構造方程式モデル', 'n7d9cb044e5ce', ['kakuritsu2']], ['その他', 'その他の多変量解析手法', 'n8ec28b9bd83c']]],
    katei: ['過程と時系列', [['マルコ|フ連鎖', 'マルコフ連鎖', 'nea7a5eb582f4', ['kakuritsu0']], ['確率|過程', '確率過程の基礎', 'n6dffe92c9ac8', ['bunpu0', 'kakuritsu2']], ['時系列', '時系列解析', 'n740e58a3316c', ['kakuritsu2']]]],
    model: ['モデルと計算', [['欠測', '不完全データ', 'n48b574450d23'], ['モデル|選択', 'モデル選択', ''], ['ベイズ', 'ベイズ法', 'nf97da13b98f0', ['kakuritsu0', 'bunpu0']], ['乱数', 'シミュレーション・計算手法', ''], ['因果|推論', '統計的因果推論', 'n3faa8a0f47a6']]],
  };
  const ORD = ['suitei1', 'kentei4', 'katei0', 'katei1', 'katei2', 'tahen2', 'tahen0', 'tahen3',
    'jikken0', 'jikken1', 'kakuritsu2', 'kaiki2', 'kaiki3', 'kakuritsu1', 'model2', 'bunpu1', 'model0', 'kaiki0', 'jikken2', 'jikken3', 'model4', 'tahen4', 'tahen1'];
  for (const r in R) {
    REGIONS[r] = { id: r, name: R[r][0], areas: [] };
    R[r][1].forEach(([label, name, link, pre], i) => {
      const id = r + i, base = name[0] === '*', o = ORD.indexOf(id);
      AREAS[id] = { id, region: r, label, name: base ? name.slice(1) : name, base, pre: pre || [], ord: o < 0 ? 99 : o, link: link ? N + link : CHEAT, own: !!link };
      REGIONS[r].areas.push(id);
    });
  }
}
