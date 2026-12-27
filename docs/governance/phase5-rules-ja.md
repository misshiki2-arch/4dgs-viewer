# Phase5の適用範囲と今回の委任

[共通正本](../../../4dgs-development-governance/README.md) → [Viewer共通規則](viewer-rules-ja.md) → 本書の順に適用する。GOV-AUTH-02・GOV-DOC-02に従い、ここにない親規則はそのまま継承する。技術内容は[統合計画](../phase5_research_and_scivis_plan.md)・[科学データ契約](../phase5_scientific_data_contract.md)・[評価計画](../phase5_evaluation_and_references.md)、進捗は[現在地](../phase3_current_state.md#phase5-status)に置く。

<a id="phase5-delegation"></a>
## 直接転送の範囲

| 対象 | 親規則と扱い | 具体化と理由 | 根拠と期限 |
|---|---|---|---|
| Step2 DocSync4 | [GOV-ROLE-06](../../../4dgs-development-governance/00_GOVERNANCE_AND_ROLE_BOUNDARIES_JA.md#gov-role-06)を本件に限り具体化。ADV-OPS-01・ADV-CMD-07・CEX-SCOPE-01を継承 | 既存成果と保存契約を継承するため、相談役が /home/demo/work の[同じ指定VS Code担当](../../../reports/webgpu-4dgs-viewer/phase5/step2/step2-docsync4/dispatch-target.json)に直接依頼する | [機能受入れ時の本人依頼](../../../reports/webgpu-4dgs-viewer/phase5/step2/step2-docsync4/user-acceptance.md)による[文書同期と必要な記載訂正](../../../reports/webgpu-4dgs-viewer/phase5/step2/step2-docsync4/step2-docsync4-instruction.txt)に限る。[状態反映の追補](../../../reports/webgpu-4dgs-viewer/phase5/step2/step2-docsync4/step2-docsync4-supplement-instruction.txt)に対する相談役の文書レビューをもって終了 |

[改訂方針](../../../reports/webgpu-4dgs-viewer/phase5/step2/step2-design2/step2-design2-advisor-policy.md#L73-L140)に従い、研究上の比較判断、通常Viewerでの作業、実装の成立を分けてレビューする。[Step2の完了条件](../phase5_research_and_scivis_plan.md#phase5-step2)と[保存・復元の意味](../phase5_scientific_data_contract.md#phase5-step2-save)を参照する。

## 終了した委任

[統合時の承認](../../../reports/webgpu-4dgs-viewer/phase5/integration-docsync1/user-approval.md)による統合文書同期・Step1 Design1の直接委任は、[当時の結果レビューと現在地確認](../../../reports/webgpu-4dgs-viewer/phase5/step1/step1-design1/step1-design1-advisor-result-review.md#L43-L47)で終了した。Phase 3.5と旧受渡設計の委任も終了済み。

[メール・utatsu調査に基づく設計見直しの依頼](../../../reports/webgpu-4dgs-viewer/phase5-overall-design2/user-request.md)は、[指定担当](../../../reports/webgpu-4dgs-viewer/phase5/step1/step1-docsync1/dispatch-target.json)による全体方針・Step1詳細設計の改訂と文書反映が対象だった。2026-12-23 JST、相談役による[Design2の設計レビュー](../../../reports/webgpu-4dgs-viewer/phase5-overall-design2/phase5-overall-design2-advisor-review.md)と[DocSync1の文書レビュー](../../../reports/webgpu-4dgs-viewer/phase5/step1/step1-docsync1/step1-docsync1-advisor-review.md)をともに通過した。DocSync1の最終確認でこの委任は終了した。

[本人の別承認](../../../reports/webgpu-4dgs-viewer/phase5/step1/step1-implement1/user-approval.md)による実装・オフライン回帰・Fix1・V1は[実装結果レビュー](../../../reports/webgpu-4dgs-viewer/phase5/step1/step1-implement1/step1-implement1-final-advisor-review.md)、[本人確認依頼](../../../reports/webgpu-4dgs-viewer/phase5/step1/step1-validation2/user-approval.md)と[終了依頼](../../../reports/webgpu-4dgs-viewer/phase5/step1/step1-validation2/finish-user-request.md)によるV2は[終了・原本照合レビュー](../../../reports/webgpu-4dgs-viewer/phase5/step1/step1-validation2/step1-validation2-advisor-result-review.md)で各委任を終了した。各実機認可は終了済み。後続へ引き継がない。

[Step1の機能受入れ](../phase3_current_state.md#phase5-step1-acceptance)に伴う[本人依頼](../../../reports/webgpu-4dgs-viewer/phase5/step1/step1-docsync2/user-acceptance.md)による[当時の指定担当](../../../reports/webgpu-4dgs-viewer/phase5/step1/step1-docsync2/dispatch-target.json)への[DocSync2](../../../reports/webgpu-4dgs-viewer/phase5/step1/step1-docsync2/step1-docsync2-instruction.txt)の委任は[相談役の文書レビュー](../../../reports/webgpu-4dgs-viewer/phase5/step1/step1-docsync2/step1-docsync2-advisor-review.md)で終了した。[完了処理](../phase3_current_state.md#phase5-step1-completion)も終了済み。過去の委任・実機認可は再使用しない。

[Step2方針の本人承認](../../../reports/webgpu-4dgs-viewer/phase5/step2/step2-docsync1/user-approval.md)に基づく[DocSync1](../../../reports/webgpu-4dgs-viewer/phase5/step2/step2-docsync1/step2-docsync1-instruction.txt)の[文書レビュー](../../../reports/webgpu-4dgs-viewer/phase5/step2/step2-docsync1/step2-docsync1-advisor-review.md)後、Design1原報と追補は技術レビューを通過した。文書同期と詳細設計の委任は2026-12-26 JSTの[相談役による最終文書確認](../../../reports/webgpu-4dgs-viewer/phase5/step2/step2-design1/step2-design1-advisor-result-review.md#L38-L40)で終了した。

[Step2の旧実装・評価の本人認可](../../../reports/webgpu-4dgs-viewer/phase5/step2/step2-implement1/user-approval.md)に基づく委任は、[Implement1・Fix1・有限比較・V1の結果レビュー](../../../reports/webgpu-4dgs-viewer/phase5/step2/step2-prepare-validation1/step2-validation1-advisor-result-review.md)で終了した。当時の専用Python 3.12へのh5py 3.13.0・NumPy 2.2.6の導入許可と実機認可は再使用しない。[V2の本人用接続依頼](../../../reports/webgpu-4dgs-viewer/phase5/step2/step2-validation2/user-approval.md)による直接転送も[準備・起動と引渡し](../../../reports/webgpu-4dgs-viewer/phase5/step2/step2-validation2/step2-validation2-handoff-advisor-review.md)の範囲に限る。引渡し後の資源状態や終了をこの委任から判断しない。

[GUI方針改訂の本人承認](../../../reports/webgpu-4dgs-viewer/phase5/step2/step2-docsync3/user-approval.md)による[DocSync3・入口追補](../../../reports/webgpu-4dgs-viewer/phase5/step2/step2-docsync3/step2-docsync3-advisor-review.md)と[Design2](../../../reports/webgpu-4dgs-viewer/phase5/step2/step2-design2/step2-design2-advisor-result-review.md)の委任は設計結果レビューで終了。別途依頼された[Implement2](../../../reports/webgpu-4dgs-viewer/phase5/step2/step2-implement2/step2-implement2-advisor-result-review.md)・[V3](../../../reports/webgpu-4dgs-viewer/phase5/step2/step2-prepare-validation3/step2-validation3-advisor-result-review.md)、[Fix2](../../../reports/webgpu-4dgs-viewer/phase5/step2/step2-fix2/step2-fix2-advisor-result-review.md)・[V4](../../../reports/webgpu-4dgs-viewer/phase5/step2/step2-validation4/step2-validation4-advisor-result-review.md)の結果レビューも終了した。これらの委任・実機認可を再使用しない。

## 今回の境界

2026-12-27 JST、本人が[Step2の機能を受け入れた](../phase3_current_state.md#phase5-step2-acceptance)。DocSync4はViewerの12文書と旧SPHのREADME・現在地・AGENTSの統合先案内に限る。計15文書は[相談役の内容レビュー](../../../reports/webgpu-4dgs-viewer/phase5/step2/step2-docsync4/step2-docsync4-advisor-review.md)を通過した。本人の研究Git反映・push、実remote確認と進捗反映は未了。Phase5は継続中で、[Step3への引継ぎ](../phase5_research_and_scivis_plan.md#phase5-step3)に詳細設計の開始は含まれない。

今回の委任に実装・Fix、追加数値実験、solver、依存導入、実機認可・実行、配信やブラウザの操作、Computer Use、Git write、Redmine操作、メール送信は含まれない。研究Gitと最終受入れは本人が担う。旧repoの成果・未受入れの旧Step4・WIPは現位置に保全する。

[失敗例と問い](phase5-failure-cases-ja.md)は設計とレビューの参考にする。
