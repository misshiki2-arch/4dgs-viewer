# Viewer Phase 3.5の運用差分

[共通正本](../../../4dgs-development-governance/README.md) → [Viewer規則](viewer-rules-ja.md) → 本書の順に適用する。
対象はWebGPU 4DGS ViewerのPhase 3.5のみ。下表は承認範囲で実施した運用の記録であり、親規則の上書きはない。
省略事項は継承し、他Phase・他projectには適用しない。配置の変更による失効・再承認・枠の増減はない。

<a id="phase35-closeout"></a>
**適用の終了。** 2026-12-23 JSTに[本人がPhase 3.5を最終受入れ](../phase3_current_state.md#phase35-final-acceptance)した。直接転送の限定試行、問題解決のPDCA、実機委任先の採用設定は今回の終了処理をもって閉じる。Phase 4・5には共通正本とViewer共通規則を引き継ぎ、本Phaseの担当・設定・枠は自動継承しない。使用済みの認可原本を保全し、枠は再利用しない。

<a id="phase35-delegation"></a>
## 採用した運用

| 対象と親規則 | 扱い・適用内容 | 理由と承認根拠 | 有効範囲・終了 |
| --- | --- | --- | --- |
| 客観的実機検証　[GOV-ROLE-05](../../../4dgs-development-governance/00_GOVERNANCE_AND_ROLE_BOUNDARIES_JA.md#gov-role-05)、ADV-BROWSER、[CEX-RUN-04〜06](../../../4dgs-development-governance/20_VSCODE_CODEX_EXECUTION_CONTRACT_JA.md#cex-run-04) | 具体化。通常の委任先はVS Code上のCODEXを第一候補とする。既存の配信・実ブラウザ操作・実GPU取得・保存・独立照合・原因調査を一連で担当。相談役は評価方針、認可準備、結果レビューを担い、自身の独立実行は個別認可による | 定型操作の本人負担と担当ごとの二重実行を避ける。[委任の承認と同期](../../../reports/governance/real-device-delegation-docsync1/real-device-delegation-docsync1-report.md) | このPhase内で該当認可の対象版・担当・系列・上限・期限・停止点まで |
| 命令の直接転送　[GOV-ROLE-06](../../../4dgs-development-governance/00_GOVERNANCE_AND_ROLE_BOUNDARIES_JA.md#gov-role-06) | 具体化。本人が作業範囲と開始を承認したら、手動転送を指定した場合を除き、相談役が指定のVS Code上のCODEXの担当チャットへ直接送る。結果と証拠を確認して本人へ報告する | 命令・結果の本人中継を省く。[限定試行の承認記録](../../../reports/governance/phase35-direct-handoff-docsync1/phase35-direct-handoff-docsync1-report.md) | 本人の中止指定またはPhase 3.5終了で試行終了。手動指定の回は本人転送 |
| 問題解決のPDCA　GOV-FLOW-01〜03、ADV-REVIEW-01、CEX-SCOPE-04 | 具体化。承認された一責務について、相談役と指定SEが下記のレビューを通して解決まで進める | 部品の完走で終えず、本人の定型中継を省く。[Design3 §4〜6](../../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design3/step1-design3-advisor-pdca-policy.md)・[今回の移行範囲](../../../reports/governance/inheritance-docsync1/inheritance-docsync1-instruction.txt) | 当該承認範囲内。個々の命令の停止点を維持し、別責務・次Stepへ自動移行しない |

転送時の送達確認・不明時の扱いは[ADV-CMD-07](../../../4dgs-development-governance/10_DESKTOP_ADVISOR_COMMAND_DESIGN_RULES_JA.md#adv-cmd-07)、受領・重複時の扱いは[CEX-SCOPE-01](../../../4dgs-development-governance/20_VSCODE_CODEX_EXECUTION_CONTRACT_JA.md#cex-scope-01)による。命令作成だけの依頼は送信対象に含めない。

実機は本人の明示承認に基づく新規認可と別の実行命令による。事前定義した同目的の系列を一括認可しても各系列の上限を守る。使用済み枠の流用・自動再試行はしない。認可原本と使用済み印を保全し、[現在地§29](../phase3_current_state.md#phase35-validation-status)と突き合わせる。転送やツール許可は実行枠を与えない。

<a id="phase35-pdca"></a>
## 承認された問題を解く間の判断

1. 相談役は解決すべき利用上の問題と範囲を示し、指定SEの調査・詳細設計をレビューする。実装・回帰は設計レビュー後の命令で進める。
2. SEは停止点で結果と未達、原因の確度、影響、最小修正案と回帰案を返す。相談役は自案も再検討し、証拠に応じて調査・設計へ戻すか、範囲内のFixと回帰を命じるか判断する。各Fixを一律に本人の再承認へ戻さない。SEの局所訂正と自己判断による次のFixの境界はGOV-FLOW-03を維持する。
3. 実機の停止後も、安全に保全した証拠から認可内の分析を進める。別の取得が不可欠なら、足りない証拠、変わる判断と最小範囲を本人に示す。独立に進められる承認済み作業は続ける。
4. 本人には重要な発見と機能上の到達点を伝える。ユーザーは承認した試行を監督し、中止や再検討を求められる。研究方針、方式選定、仕様・数式の意味、対象範囲や受入条件に関する重要判断、範囲外の開始・新しい実機枠は、根拠・選択肢・影響・推奨を示して本人へ戻す。本人の利用確認、研究Git、最終受入れは委任に含まれない。

[主計画§7](../phase3_5_webgpu_redesign_plan.md#phase35-step1-pdca)が技術上の順序、[実機検証設計](../viewer_real_device_validation.md)が実行時の具体条件と事後照合を定める。[判断例](phase35-failure-cases-ja.md)と旧報告にある案・認可を今回の命令に読み替えない。
