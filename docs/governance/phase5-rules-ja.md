# Phase5の適用範囲と今回の委任

[共通正本](../../../4dgs-development-governance/README.md) → [Viewer共通規則](viewer-rules-ja.md) → 本書の順に適用する。GOV-AUTH-02・GOV-DOC-02に従い、ここにない親規則はそのまま継承する。技術内容は[統合計画](../phase5_research_and_scivis_plan.md)・[科学データ契約](../phase5_scientific_data_contract.md)・[評価計画](../phase5_evaluation_and_references.md)、進捗は[現在地](../phase3_current_state.md#phase5-status)に置く。

<a id="phase5-delegation"></a>
## 直接転送の範囲

| 対象 | 親規則と扱い | 具体化と理由 | 根拠と期限 |
|---|---|---|---|
| Step1の機能受入れに伴うDocSync2 | [GOV-ROLE-06](../../../4dgs-development-governance/00_GOVERNANCE_AND_ROLE_BOUNDARIES_JA.md#gov-role-06)を今回の依頼に限り適用。ADV-OPS-01・ADV-CMD-07・CEX-SCOPE-01を継承 | 実装・実機の根拠を同じ担当で結ぶため、相談役が /home/demo/work の[既存指定VS Code担当](../../../reports/webgpu-4dgs-viewer/phase5/step1/step1-docsync2/dispatch-target.json)へ[同期と文書確認](../../../reports/webgpu-4dgs-viewer/phase5/step1/step1-docsync2/step1-docsync2-instruction.txt)を直接依頼する。担当は報告・読戻しで停止し、相談役が結果を確認する | 2026-12-26 JSTの[本人の受入れと依頼](../../../reports/webgpu-4dgs-viewer/phase5/step1/step1-docsync2/user-acceptance.md)。この文書同期と相談役の結果確認で委任終了 |

[機能受入れ](../phase3_current_state.md#phase5-step1-acceptance)と完了処理を区別する。本人の研究Git反映・push、remote確認と進捗反映を含む完了処理は未了。Git手順とcommit範囲の整理は相談役が担う。Phase5全体の完了やStep2開始を含まない。

## 終了した委任

[統合時の承認](../../../reports/webgpu-4dgs-viewer/phase5/integration-docsync1/user-approval.md)による統合文書同期・Step1 Design1の直接委任は、[当時の結果レビューと現在地確認](../../../reports/webgpu-4dgs-viewer/phase5/step1/step1-design1/step1-design1-advisor-result-review.md#L43-L47)で終了した。Phase 3.5と旧受渡設計の委任も終了済み。

[メール・utatsu調査に基づく設計見直しの依頼](../../../reports/webgpu-4dgs-viewer/phase5-overall-design2/user-request.md)は、[指定担当](../../../reports/webgpu-4dgs-viewer/phase5/step1/step1-docsync1/dispatch-target.json)による全体方針・Step1詳細設計の改訂と文書反映が対象だった。2026-12-23 JST、相談役による[Design2の設計レビュー](../../../reports/webgpu-4dgs-viewer/phase5-overall-design2/phase5-overall-design2-advisor-review.md)と[DocSync1の文書レビュー](../../../reports/webgpu-4dgs-viewer/phase5/step1/step1-docsync1/step1-docsync1-advisor-review.md)をともに通過した。DocSync1の最終確認でこの委任は終了した。

[本人の別承認](../../../reports/webgpu-4dgs-viewer/phase5/step1/step1-implement1/user-approval.md)による実装・オフライン回帰・Fix1・V1は[実装結果レビュー](../../../reports/webgpu-4dgs-viewer/phase5/step1/step1-implement1/step1-implement1-final-advisor-review.md)、[本人確認依頼](../../../reports/webgpu-4dgs-viewer/phase5/step1/step1-validation2/user-approval.md)と[終了依頼](../../../reports/webgpu-4dgs-viewer/phase5/step1/step1-validation2/finish-user-request.md)によるV2は[終了・原本照合レビュー](../../../reports/webgpu-4dgs-viewer/phase5/step1/step1-validation2/step1-validation2-advisor-result-review.md)で各委任を終了した。各実機認可は終了済み。後続へ引き継がない。

## 今回の境界

実装・数値実験・新規取得・依存導入・solver・実機認可や実行・Git write・Redmine・メール送信は今回の対象外。研究Gitと各成果の最終受入れは本人が担う。旧repoは現役案内だけを同期し、旧成果・未受入れの旧Step4・WIPを現位置に保全する。

[失敗例と問い](phase5-failure-cases-ja.md)は設計とレビューの参考にする。
