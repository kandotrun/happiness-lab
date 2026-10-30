# Model 1.0：数式と計算の契約

全ての金額は仮想資源単位。1期は現実の年月へ較正されていない。初期人数180、平均資産100、基準消費4。人物IDは固定。乱数はseedを使ったMulberry32。初期生産能力と資産に対数正規の乱数を使い、それぞれ平均1・100へ正規化する。毎期の乱数使用回数は政策に依存させない。

## 資産交換

毎期3N回、異なる2人を無作為に選ぶ。

```
stake = risk * min(w_i, w_j)
p(i wins) = 0.5 + advantage * (w_i-w_j)/(w_i+w_j)/2
w_i += sign * stake
w_j -= sign * stake
```

分母0なら勝率差は0。資産の総額は保存される。`advantage=0` なら公平なコイン。各人の条件付き期待増分は0。集中傾向は単一経路が常に単調に格差拡大するという意味ではない。

交換モードでは取引の後に `w_i'=(1-wealthTax)*w_i+wealthTax*mean(w)` とする。全税収を現金で等分。生産、消費、公共支出はゼロ。

## 生産と暮らし

毎期、以下を順に行う。

```
output = 6 * hours/40 * sum(skill) * (1+growth)^(t-1)
         * (1-incomeTax)^elasticity
laborPool = output * (1-capitalShare)
capitalPool = output * capitalShare
gross_i = laborPool * skill_i/sum(skill)
        + capitalPool * wealth_i/sum(wealth)
stockTax_i = wealthTax * openingWealth_i
revenue = sum(incomeTax*gross_i + stockTax_i)
public = revenue * publicShare
cash = revenue-public
income_i = gross_i*(1-incomeTax)+cash/N
available_i = wealth_i-stockTax_i+income_i
consumption_i = min(available_i,4+0.25*max(income_i-4,0))
wealth_i = available_i-consumption_i
```

全資産が0なら資本所得を均等配分する。その後に資産交換を行う。手取り所得は所得税後・給付込みだが、ストックから徴収する資産税を含まない。生活費不足では資産を取り崩す。借金を認めない。

生産への税反応は説明用仮定。`elasticity=0` で無効。成長率は外生的。幸福から生産へのフィードバック、企業、価格、インフレ、失業、環境、年齢、人口移動、相続はモデル化していない。

## 会計

毎期の確認式：

```
Δ totalWealth = output - sum(consumption) - public
revenue = cash + public
```

現金給付と徴税は社会内の移転。公共支出は消費され、資産としては蓄積しない。

## 人生評価

`clip` は0〜1への制限。各重みは0以上、合計1へ正規化。全重み0の場合は初期のバランス設定に戻す。

```
effective_i = consumption_i + 0.8 * public/N
material = clip(log(1+effective_i/4)/log(4))
security = clip(1-exp(-(wealth_i+6*public/N)/24))
leisure = clip((56-hours)/40)
social = clip(connections+individualOffset+0.15*(leisure-0.4))
relative = 0.5+0.5*tanh(log((income_i+0.01)/(medianIncome+0.01))/2)
comparisonTerm = comparison*0.15*(relative-0.5)
adaptationTerm = -adaptation*0.10*clip(log(max(reference_i/4,1))/log(4))
life = 10*clip(sum(weight_k*component_k)+comparisonTerm+adaptationTerm)
reference_next = 0.9*reference + 0.1*max(4,effective)
```

`individualOffset` は一様な−0.1〜+0.1、初期referenceは4。比較項は所得順位の推定式ではなく、中央値からの相対的な位置の仮想変換。ジニ係数を直接幸福から減算しない。

0期は消費フローがないのでeffectiveを資産/25で代用し、比較も資産を使い、慣れを0にする。交換モードでは全期間この代用を使う。交換モードのleisureは0.5、socialの基準も0.5。よって交換モードの幸福は資産からの仮想変換であり、実証的な所得効果ではない。

## 日々の気分

```
affect = 10*clip(0.15*material + 0.15*security + 0.30*leisure
                + 0.40*social + 0.4*comparisonTerm + 0.5*adaptationTerm)
```

固定の説明用重み。人生評価の重みスライダーはaffectを変えない。両指標とも実際のアンケートの尺度へ較正されていない。

## 指標

- meanLife：全員のlife平均。totalLifeは合計。
- lower20Life：その期の手取り所得下位20%のlife平均。交換モードは資産順。順位同点はID順。0期は所得が全員0なので所得順はIDで決まる。
- bottom20Wellbeing：その期のlife下位20%。上記とは異なる。
- minLife：その期の最小life。
- Gini：非負資産の通常のジニ。有限Nの最大値は(N−1)/N。全資産0では0。
- top10Share：資産順の上位10%が占める割合。
- relativePoverty：手取り所得が中央値の半分未満の割合。交換モードは資産。中央値0では未定義フラグを返し、数値スロットは0。
- incomeQuintiles：その期の所得順5分位ごとの平均life、所得、資産。

## 比較と感度分析

政策比較は5条件×12seed。seedは基準値に7919ずつ加算。各政策間で同じ初期人物と同じ乱数列を使う。平均と最小〜最大を表示し、信頼区間とは呼ばない。全比較は最終期で行う。

感度分析は同一seedで1項目を低い値と高い値に変更し、現在の最終平均lifeとの差を表示。政策・仮説間の相互作用、係数の統計的不確実性、モデル選択の不確実性はこの分析の対象外。
