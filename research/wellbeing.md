# 所得・資産・個人の幸福：シミュレーター用の研究メモ

調査日：2026-10-30。一次研究10件を対象にした論点別調査。系統的レビューや、世界の全研究を網羅した調査ではない。公開された論文本文・著者公開版・出版社の抄録を確認した。以下の数値は研究対象集団の結果であり、日本の将来予測係数ではない。

## 実装上の重要な区別

- **人生の評価（life evaluation / life satisfaction）と日々の感情（experienced / emotional well-being）を分ける。** 同じ資産増でも反応の大きさと持続性が異なりうる。
- **所得、消費、資産残高を同一視しない。** 多くの所得研究は世帯年収を測っている。ヤードセールの資産残高をそのまま所得研究の式に入れるなら、「資産から生活資源への仮想的な変換」と明記する。できれば資産、労働所得、資本所得、税引後所得、消費を別に計算する。
- **相関係数を政策効果にしない。** 回帰の傾き、国間比較、縦断予測は、税率や給付の因果効果ではない。
- **全員共通の『年収○円で幸福は頭打ち』は採用しない。** 2010年の米国7.5万ドルという結果を、現在の円へ換算して普遍法則にする根拠はない。
- **資産の集中と社会全体の幸福は別のモデル。** 資産取引の保存則や確率過程が正しくても、幸福の計算式は別途仮定を要する。

## 一次研究

### WB01 — 所得と幸福の二つの測り方

**Daniel Kahneman & Angus Deaton (2010). _High income improves evaluation of life but not emotional well-being._ PNAS 107(38), 16489–16493.**

原著：https://doi.org/10.1073/pnas.1011492107
著者公開全文：https://www.princeton.edu/~deaton/downloads/deaton_kahneman_high_income_improves_evaluation_August2010.pdf

- 設計：米国Gallup-Healthways調査、45万件超の回答。人生評価と前日の感情を別々に測定した観察研究。
- 結果：人生評価は対数所得とともに上昇。使用した感情指標では世帯年収約7.5万ドル以上で頭打ちが見られた。
- 限界：当時の米国、自己申告所得、感情の二値回答。因果推論ではない。WB03が測定の天井効果と個人差を再検討した。
- 実装：幸福を少なくとも二種類に分ける根拠。固定した所得上限の根拠としては使わない。
- 確認範囲：原著の著者公開PDF・出版社本文。

### WB02 — 平均では対数所得と連続して関連

**Matthew A. Killingsworth (2021). _Experienced well-being rises with income, even above $75,000 per year._ PNAS 118(4), e2016976118.**

原著：https://doi.org/10.1073/pnas.2016976118
公開抄録：https://pubmed.ncbi.nlm.nih.gov/33468644/

- 設計：就業中の米国成人33,391人、経験サンプリング1,725,994件。主解析は18–65歳、世帯所得1万ドル以上。
- 結果：人生評価とその場の感情の両方が対数所得と正に関連し、平均では7.5万ドルでの頭打ちは確認されなかった。
- 限界：所得を無作為に変更していない。参加者の選択、米国就業者への限定、所得帯の範囲。無限所得まで外挿できない。
- 実装：所得に対する逓減的な曲線の候補として対数形を用いる。ただし係数は説明用仮定と表示する。
- 確認範囲：原著公開抄録・PMC索引本文。

### WB03 — 『頭打ち』は全員共通ではない

**Matthew A. Killingsworth, Daniel Kahneman & Barbara Mellers (2023). _Income and emotional well-being: A conflict resolved._ PNAS 120(10), e2208661120.**

原著：https://doi.org/10.1073/pnas.2208661120
公開抄録：https://pubmed.ncbi.nlm.nih.gov/36857342/

- 設計：先行研究者同士の共同再解析。WB02の経験サンプリングデータについて幸福の分布に沿った非線形性を検討。
- 結果：頭打ちは幸福の低い集団に見られ、より幸福な集団では対数所得との上昇関係が続く。全体平均はこうした異質性を隠す。
- 限界：再解析であり所得の因果効果を新しく識別した実験ではない。幸福層は固定した生得的な人間タイプを意味しない。
- 実装：平均だけでなく分布・下位層を表示する。『全員の反応が同じ』という設定を選択可能な仮定にする。
- 確認範囲：原著公開抄録。

### WB04 — 長期の経済成長と幸福をめぐる論争の一方

**Richard A. Easterlin, Laura Angelescu McVey, Malgorzata Switek, Onnicha Sawangfa & Jacqueline Smith Zweig (2010). _The happiness–income paradox revisited._ PNAS 107(52), 22463–22468.**

原著：https://doi.org/10.1073/pnas.1015962107
公開本文：https://pmc.ncbi.nlm.nih.gov/articles/PMC3012515/

- 設計：複数国の長期時系列。主要な人生満足度比較は先進17、移行11、途上9か国。別に中南米17か国の分析。
- 結果：短期景気変動と幸福は連動する一方、長期成長率との有意な関係は確認できないと報告。
- 限界：集計観察データ、調査期間・尺度・トレンド抽出への依存。WB05とは解釈が対立し、普遍的なゼロ効果の証明ではない。
- 実装：短期と長期を区別し、適応・社会比較を変更したときに成長の幸福効果がどう変わるかを探索する。
- 確認範囲：原著抄録・PMC索引の本文と図説明。

### WB05 — 経済成長と幸福の正の関係を報告した反対側の研究

**Betsey Stevenson & Justin Wolfers (2008). _Economic Growth and Subjective Well-Being: Reassessing the Easterlin Paradox._ Brookings Papers on Economic Activity, Spring 2008, 1–87.**

論文掲載元：https://www.brookings.edu/articles/economic-growth-and-subjective-well-being-reassessing-the-easterlin-paradox/
著者ワーキングペーパー：https://www.nber.org/system/files/working_papers/w14282/w14282.pdf

- 設計：国間・国内・時系列を含む、複数の大規模調査データセットの再分析。
- 結果：平均幸福と一人当たり所得に正の関係があり、国内の経済成長と幸福の上昇にも関連があると報告。
- 限界：観察研究。WB04とデータ選択・期間・統計的解釈が異なる。経済制度や特定政策を無作為に比較したものではない。
- 実装：『成長しても幸福は絶対増えない』と決め打ちせず、成長から生活資源への効果と比較・適応を分ける。
- 確認範囲：論文掲載元の抄録・著者版PDF抄録。

### WB06 — 宝くじによる資産増と長期的な人生満足度

**Erik Lindqvist, Robert Östling & David Cesarini (2020). _Long-Run Effects of Lottery Wealth on Psychological Well-Being._ The Review of Economic Studies 87(6), 2703–2726.**

原著：https://academic.oup.com/restud/article/87/6/2703/5734654
DOI：https://doi.org/10.1093/restud/rdaa006

- 設計：スウェーデンの宝くじ参加者3,362人、当選後5–22年。条件内での賞金の無作為性を利用し、事前登録した解析。
- 結果：大きな賞金は持続的な人生満足度の向上と関連し、当選後の期間内で消失する証拠はなかった。感情面の幸福・精神健康の効果は小さく、ゼロと区別できなかった。
- 限界：当選者の追加資産の効果であり、全国的な再分配の財源・価格・労働市場の変化を推定するものではない。
- 実装：適応率を常に100%に固定しない。資産増の長期効果を人生評価と日々の感情で分ける。
- 確認範囲：出版社公開本文の設計・主要結果。

### WB07 — 所得の順位と社会的なつながり（2026）

**Edika Quispe-Torreblanca, Jan-Emmanuel De Neve & Gordon D. A. Brown (2026). _Social status and the relationship between income rank and well-being in 109 nations._ Nature Communications 17, 2962.**

原著：https://www.nature.com/articles/s41467-026-69729-x
全文PDF：https://www.nature.com/articles/s41467-026-69729-x.pdf

- 設計：109か国、9万人超のGallup World Poll個票。所得の順位、絶対所得、相対的剝奪を比較し、複数年で検証。
- 結果：80%の国で国内の所得順位との関連が相対的に強かった。社会関係資本が高い国では順位との関連が弱い。
- 限界：論文自身が因果効果ではないと明記。自己申告所得、国単位の比較集団、交絡・逆因果。所得順位の平均は原則固定で、再分配効果を順位だけから導けない。
- 実装：『他人との比較の強さ』を調整可能にする。Giniを幸福へ直結する確定係数は置かない。
- 確認範囲：公開PDFの抄録・限界・方法。公開2026-02-20、版記録2026-03-30。

### WB08 — 社会的つながりと所得の縦断比較（2026）

**Mohsen Joshanloo (2026; online 2025-12-17). _Social Capital vs. Financial Capital as Predictors of Future Subjective Well-being: A 22-Year Within-person Analysis._ Social Indicators Research 181, article 18.**

原著：https://link.springer.com/article/10.1007/s11205-025-03770-z

- 設計：オーストラリアの成人27,000人超、22年の縦断観察。ベイズ階層モデルで個人内の変化と翌年の幸福を解析。
- 結果：社会的つながりの変化は、所得の変化よりも翌年の人生満足度・感情の変化を強く予測。幸福から将来のつながりへの関連も見られた。
- 限界：時間順序は因果識別ではない。出版社の抄録のみを確認し、全文の係数・頑健性を精査していない。
- 実装：関係性を所得に還元しない独立した入力として用意する。『2–4倍』を任意尺度の重みにそのまま流用しない。
- 確認範囲：出版社の公開抄録・書誌情報。

### WB09 — 時間を買うことと幸福

**Ashley V. Whillans, Elizabeth W. Dunn, Paul Smeets, René Bekkers & Michael I. Norton (2017). _Buying time promotes happiness._ PNAS 114(32), 8523–8527.**

原著：https://doi.org/10.1073/pnas.1706541114
著者公開全文：https://www.hbs.edu/ris/Publication%20Files/buying-time-promotes-happiness_93388f5a-5f57-42c1-b9d8-63f50f473dd5.pdf

- 設計：米国・カナダ・デンマーク・オランダの調査計6,271人と、時間節約購入と物品購入を比較する別のフィールド実験。
- 結果：時間節約サービスへの支出は人生満足度と関連し、実験でも時間節約購入後の幸福が物品購入後より高かった。
- 限界：限定された購入・短期間の気分の結果であり、労働時間短縮の長期的・社会全体の効果を直接識別していない。
- 実装：可処分時間と所得のトレードオフを用意する。労働時間の係数や生産性反応は別の明示的仮定にする。
- 確認範囲：原著公開抄録・PMC索引本文。

### WB10 — 所得と教育を分離した日常生活の測定（2025）

**David B. Newman, Amie M. Gordon & Wendy Berry Mendes (2025). _Income and education show distinct links to health and happiness in daily life._ Nature Human Behaviour 9, 2299–2312.**

原著：https://www.nature.com/articles/s41562-025-02264-9

- 設計：10か国超の成人71,385人。うち29,567人が3週間の経験サンプリングに参加し、329,543件の日常測定。
- 結果：教育は健康指標、所得は幸福指標との関連が比較的一貫していた。個人と地域の社会経済状態も区別した。
- 限界：非実験。健康と幸福を単一スコアにまとめる根拠ではない。出版社の抄録のみを確認。
- 実装：所得、健康、教育・人的資本を一つの『豊かさ』変数に潰さない。人生評価だけでなく日常の状態を表示する。
- 確認範囲：出版社公開抄録・書誌情報。公開2025-08-08。

## 推奨する説明モデル（ここからは研究の推定式ではなく設計案）

例：各個人 i について、人生評価を次のような説明用の指数として計算する。

`L_i = baseline_i + b_income * log(1 + disposable_resources_i / needs_scale) + b_rank * (rank_i - 0.5) + b_social * social_i + b_time * free_time_i - b_insecurity * insecurity_i - adaptation_i`

この式、全係数、変数間の独立性、人口の初期値は仮定である。論文から推定・校正したモデルと表記してはいけない。`disposable_resources`を資産残高に置き換える場合は画面でその仮定を説明する。0–10へ表示変換しても実測のCantril ladder予測値にはならない。

日々の感情は別の係数・ノイズ・生活要因を持つ。時間や関係性は賃金と単純に比例させない。慣れは持続的な生活安定まで完全消去しない仕様を候補にする。資産の純増や税を二重計上しない。

表示したいもの：平均、中央値、下位20%の平均、分布、幸福が低い人の割合、個人追跡、開始時所得層ごとの推移、経済指標（Gini・上位資産シェア等）との対比。幸福に対する重みを変えたときの感度を確認できるようにする。

順位効果を対称な `rank - 0.5` にすると、その人口平均は同順位の中間順位処理を含め原則ゼロになる。順位の強さだけを変えて平均幸福が上がる設計にしない。平均幸福の変化を所得の逓減、生活保障、関係性などのどの仮定が生んだかを分解表示すると理解しやすい。

『最適政策』は研究の結論ではない。平均幸福、低幸福の人の改善、自由、格差、成長をどう重視するかは規範的な選択である。目的関数をユーザーが選べるようにし、同じ結果でも評価が変わることを見せる。
