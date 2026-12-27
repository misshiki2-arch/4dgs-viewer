# Phase5の失敗例とレビューの問い

[共通の判断質問](../../../4dgs-development-governance/ADVISOR_FAILURE_PREVENTION_CHECKLIST_JA.md) → [Viewerの適用例](viewer-failure-cases-ja.md) → 本書。[Phase5規則](phase5-rules-ja.md)のもとで設計判断に用いる。例の記録を再発防止の実績や実行時の停止条件にしない。

## 接続ができても研究計画が欠ける（F01・F02・F05）

[旧受渡の結果レビュー](../../../reports/sph-direct-conversion/viewer-interface/interface-design1/interface-design1-advisor-result-review.md)が扱ったのは最小接続の設計だった。[全体方針§9](../../../reports/webgpu-4dgs-viewer/phase5-overall-design1/phase5-overall-design1-overall-policy.md)と[相談役レビュー§5](../../../reports/webgpu-4dgs-viewer/phase5-overall-design1/phase5-overall-design1-advisor-review.md)は、接続を先に決め、研究全体の準備まで整ったと考えた問題を扱う。

- 基盤Cの問いから、どの[Stepの成果・完了条件](../phase5_research_and_scivis_plan.md#phase5-steps)へたどれるか。Step1で表示した値を原行へ戻せるか。どの条件で基準場とGaussian場を比較するか。
- 固定の三出力、全点表示、特定の索引や形式への移行を目的にしていないか。共通50・両README・現在地から同じ契約へ着くか。旧Step4のWIPが新Stepの前提になっていないか。

## 資料の有無から全体の可否を決める危険（F02・F09）

[SE原報](../../../reports/webgpu-4dgs-viewer/phase5-overall-design1/phase5-overall-design1-se-feasibility.md)・[追補](../../../reports/webgpu-4dgs-viewer/phase5-overall-design1/phase5-overall-design1-se-feasibility-addendum.md)が示した根拠不足と、[本人の追加条件](../../../reports/webgpu-4dgs-viewer/phase5/integration-docsync1/user-approval.md)を併読する。これは一律停止を避けるための反例で、停止が実際に起きたとの認定ではない。

- 阿蘇の圧力単位が分かり、物理秒が分からないとき、圧力の表示・原値照会や出力順の観察まで止める理由はあるか。逆に観測IDで永久同一性を、仮定した核で元ラン忠実性を宣言していないか。
- 条件既知の別系列を必須化していないか。後日判明した時間尺度を[新しい版](../phase5_scientific_data_contract.md#phase5-metadata)へ結び、影響を受ける結果だけを更新できるか。過去の条件付き結果と保存の意味は残るか。

### 既読記録だけで判断し、関係する資料を早く絞りすぎた例（F01・F02・F05・F09）

[メール再確認の訂正](../../../reports/webgpu-4dgs-viewer/phase5/source-survey/utatsu-backup-survey1/asai-mail-review1-report.md#L7-L13)では、本文を確認する依頼に対して過去の閲覧記録を取り上げ、歌津に直接関係するかどうかで先に範囲を絞った。そのため、番号の付替えや別系列の初期ID、既に照会した項目を設計判断に結び損ねた。[歌津の先行調査](../../../reports/webgpu-4dgs-viewer/phase5/source-survey/utatsu-backup-survey1/utatsu-backup-survey1-report.md#L74-L99)だけでは、固定時刻欄の説明と系列別材料の[後続訂正](../../../reports/webgpu-4dgs-viewer/phase5/source-survey/utatsu-backup-survey1/asai-mail-review1-report.md#L37-L52)も落ちる。

- 本文と訂正は、どの版・列・区間の判断を変えるか。阿蘇の資料にある8項目と、旧readerが21列から読む8列を対応付けられるか。別系列の初期IDや出力間隔を初回候補の不足に転用していないか。
- [12月10日の照会と11日の部分回答](../../../reports/webgpu-4dgs-viewer/phase5/step1/step1-design2/step1-design2-report.md#L21-L28)で何が分かり、どの具体回答が残ったか。照会済みの論点を未照会に戻したり、旧歌津・阿蘇の不足を一律に回答待ちにしたり、別例題の提供予定を受領済みにしていないか。
- [設計レビュー](../../../reports/webgpu-4dgs-viewer/phase5-overall-design2/phase5-overall-design2-advisor-review.md#L34-L47)の制約を保ち、[初回の方法評価と主実証](../phase5_research_and_scivis_plan.md#phase5-conditions)を分けたか。不足する情報がどの結論に必要か、回答を待たずに表示・照会できる範囲はどこか。

今回の追記は判断材料である。再発防止の有効性は今後の判断と証拠で確かめる。

## 研究上の評価を通常操作の依存にしてしまう（F03・E9）

[相談役レビュー§3・5](../../../reports/webgpu-4dgs-viewer/phase5-overall-design1/phase5-overall-design1-advisor-review.md)と[先行事例](phase35-failure-cases-ja.md)を参照する。科学側の検算や照会が遅れたとき、独立して回収できる提示画像や比較原本を失わないか。表示の意味と所有を決めた上で具体配置はSEに委ねたか。取得後に評価する差と、対象の喪失や誤保存につながる実際の依存を分けたか。本人に動作検査を転嫁していないか。

<a id="phase5-restore-case"></a>
## 数値が同じ零と保存語、初像と履歴を混同した例（F02・F05・E9）

[Implement1の不成立](../../../reports/webgpu-4dgs-viewer/phase5/step1/step1-implement1/step1-implement1-report.md#L78-L86)では、JSONを通した姿勢の負の零が正の零になり、再投影で語の一致を求めて正しい保存を拒否した。読込みで元語を残しても初像要求を作り直すと失われた。一方、選択の参照版や子の親の読込番号だけを替えた記録を受理する経路があった。

- 何を数値として照合し、何をそのまま渡すか。[Fix1](../../../reports/webgpu-4dgs-viewer/phase5/step1/step1-fix1/step1-fix1-report.md#L7-L12)は再投影値と元語がともに零の時だけ符号差を許し、非零は語の一致を保つ。[元の44語](../../demo/js/phase35_f/science_state.js#L140)を[復元初像](../../demo/js/phase35_f/science.js#L159)へ渡した。[V1](../../../reports/webgpu-4dgs-viewer/phase5/step1/step1-validation1/verification.json)で通常と別寸法の各復元対の投影語・RGBAを照合した。
- どの表示への選択か。初像と次希望、固定した親と未提示の子、過去の選択・未完状態と現在の応答を分けたか。[保存時の帰属](../phase5_scientific_data_contract.md#phase5-science-save)を読込み時に照合し、履歴を今の選択にしたり元値の再取得を初像の前提にしたりしない。

<a id="phase5-distance-case"></a>
## 見え方の説明と因果の切分け（F02・F09）

[本人の遠近に関する質問](../../../reports/webgpu-4dgs-viewer/phase5/step1/step1-validation2/finish-user-request.md)で示された画面は両方とも速度X。[V2で受領した2組](../../../reports/webgpu-4dgs-viewer/phase5/step1/step1-validation2/step1-validation2-advisor-result-review.md)は圧力と速度Xで、視点・世代も異なる。属性値と色域で決まる色と、投影・重なり・解像度・選別で変わり得る見え方を分けたか。手元にあるのは何を揃えた対か。各因子の寄与は未確定。説明だけで原因や修正の要否を決めず、本人へ対照試験を返さない。

<a id="phase5-step2-purpose"></a>
## Step2で技術確認を研究者の使いやすさに広げた例（F01・F02・F03・F05／E9）

[当時のV1レビュー](../../../reports/webgpu-4dgs-viewer/phase5/step2/step2-prepare-validation1/step2-validation1-advisor-result-review.md#L1-L3)では、数値の独立照合、照会中の通常操作、保存・復元が成立し、本人の最終操作感確認へ進めると判断した。相談役が方針を具体化してレビューする際、点・線をブラウザで計算できることに重きを置き、観察中の研究者がなぜ方式や任意XYZを入力するのかを確かめなかった。描画と計算を非同期に分けても、実験の操作を通常画面に置く理由にはならない。3D像は原属性のままで、方式切替が変えるのは別欄の評価条件だった。[改訂方針§3](../../../reports/webgpu-4dgs-viewer/phase5/step2/step2-design2/step2-design2-advisor-policy.md#L52-L58)でこの推薦を撤回した。原報と技術成果は残す。

[方針と詳細設計のレビュー](../../../reports/webgpu-4dgs-viewer/phase5/step2/step2-design2/step2-design2-advisor-policy.md#L132-L140)では、**問い → 必要な結果 → 配置 → 操作 → 解釈**を一続きで確かめる。

| 研究者の問い | 必要な結果 | 配置 | 操作 | 解釈 |
|---|---|---|---|---|
| 混合で圧力ピークを保てるか | 同じ線の位置・ピーク値・差と費用 | オフライン研究 | 固定した条件と比較図表を開く | 最大位置が同じでも値は違い得る。方式切替を観察の前提にしない |
| この粒子の圧力はいくつか | 出力・元記録・原値・単位 | 通常Viewer | 画面で選択し元値を読む | 選択行の値と合成色・その位置の場を区別する。番号の暗記や核のfitは不要 |
| 報告の大差はどこか | 評価位置と観察対象の対応 | 研究報告と既存の観察・選択 | 出力と場所をたどり、必要なら生成済み結果を参照する | 未計算点に近傍の結果を割り当てない。別位置はオフラインの追加照会とする |

実験用の欄を折り畳むだけで配置を正当化しない。[改訂条件](../phase5_research_and_scivis_plan.md#phase5-step2)に沿い、研究結論、操作の必要性、技術的成立を分ける。これらの問いを起動検査・取得停止条件・本人への動作試験に変えない。

<a id="phase5-step2-recheck"></a>
## Step2の欄幅修正後も本人の再操作を必須とした例（F02・F05・F09／E9）

相談役は[V3レビュー§4](../../../reports/webgpu-4dgs-viewer/phase5/step2/step2-prepare-validation3/step2-validation3-advisor-result-review.md)とその後の提案で、圧力上下限の見切れを直した後にも本人確認を次の必須工程とした。最終受入れを本人が決めることから、再操作も必要と判断した。提案を見直す際、[変更が欄幅のCSSだけ](../../../reports/webgpu-4dgs-viewer/phase5/step2/step2-fix2/incremental.diff)であることと、[V4で両幅の全桁と保存復元を確認済み](../../../reports/webgpu-4dgs-viewer/phase5/step2/step2-validation4/step2-validation4-advisor-result-review.md)であることを判断に反映しなかった。

[総括§7](../../../reports/webgpu-4dgs-viewer/phase5/step2/step2-validation4/step2-validation4-step2-acceptance-summary.md)で撤回した。今回の証拠で判断できる事項を本人に再検査させず、担当側の確認を新しい本人所見にもしない。[Viewerの追加確認の例](viewer-failure-cases-ja.md#viewer-support)と[Phase 3.5で復元検査を本人に課した例](phase35-failure-cases-ja.md#p35-step4-roles)が示すように、既存の分担で足りる。変更と証拠に照らし、再操作で変わる判断が残っているかを考える。今回の[機能受入れ](../../../reports/webgpu-4dgs-viewer/phase5/step2/step2-docsync4/user-acceptance.md)に追加試験・新しい停止条件を設けない。
