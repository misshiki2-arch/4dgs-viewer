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
