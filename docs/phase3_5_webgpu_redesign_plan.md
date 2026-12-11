# Phase 3.5 WebGPU通常描画経路の再設計計画

2026-12-11 JST、ユーザーはStep127と範囲変更後のPhase 3の終了成果を受け入れた。Phase 3は終了記録の文書同期・完了処理中である。通常操作・連続再生の実用性は未達で、Phase 3.5はその再設計を担う計画段階にある。 [現在地と終了成果](phase3_current_state.md#step127-migration-reassessment)

## 1. 目的とPhaseの境界

Phase 3.5は、WebGL2で判明したCPU依存とGPU処理・データ受渡しの制約を解消するという当初の目的を引き継ぐ。通常描画経路全体を、実効仕事量に応じてGPUを使える構成へ再設計し、正しい描画・同世代の確定保存とともに操作・再生を実用的に成立させる。

- 受入れ済みのPhase 3参照成果を比較・再現に使う。参照は、採用条件の全点描画、有限な手動操作、同世代保存、Step127の限定成果と通常経路の制約・原因分析を含む。試験の適用範囲は参照版と実効条件に従う。 [参照成果の根拠](phase3_current_state.md#step127-closure-conditions)
- sort、culling、residencyなど、通常経路の成立に必要な構成変更はPhase 3.5が扱う。Phase 4は、その基盤が成立した後のLoD、streaming、out-of-core、圧縮、追加最適化による規模・効率向上を扱う。 [将来設計§3](phase4_and_later_scalability_design.md#viewer-phase-boundary)
- Phase 5は物理属性の表示、粒子照会、流跡線等の研究用途への実用化を扱う。SPH直接変換は別projectとして凍結を維持する。再開はViewerの利用可能性と明示的なデータinterfaceの整合を踏まえて別途判断する。 [Phase 5方針](phase4_and_later_scalability_design.md#viewer-phase5-scientific-visualization)・[研究programの目的と役割](../../4dgs-development-governance/50_4DGS_RESEARCH_PROGRAM_GOALS_JA.md)

## 2. 再設計の範囲と保持する契約

| 責務 | 後続設計で扱う範囲 | 保持する契約 |
| --- | --- | --- |
| 入力とscene資源 | 入力データの保持方法、GPU常駐の範囲、camera・時刻の変化に伴う更新と再生成 | 入力由来、source record・粒子identityとの対応、4Dパラメータと物理属性の意味 |
| GPU上の仕事量生成 | 状態評価・投影、可視判定、compaction、実件数と容量の扱い、後段への受渡し | 採用条件での全点coverage、容量不足時の明示的な失敗、実効品質の追跡 |
| 順序付けと合成 | GPU sort、タイルとsplatの扱い、合成方式、commandとsubmitの粒度 | 比較条件に対応する順序・合成・alphaの意味と画像の正しさ。方式によって意味や許容差に変更が必要なら後続設計で明示する |
| CPU／GPU同期と資源寿命 | 待機・readback、frame間の依存、資源再利用・解放 | 要求の取消、使用中資源の保全と回収、productionとdiagnosticの分離、production readback-none |
| 操作・提示・保存 | camera・時刻の要求、previewと確定、再生・停止、提示世代と保存、任意診断 | camera／撮影ワールド＋Z操作、同じ確定要求と提示世代に対応するJSON／PNG、入力・実効設定との対応 |

既存の4D数式、投影、保存、正確な全点比較の契約は[Phase 3バックエンド設計](phase3_webgpu_backend_design.md#phase3-phase4-functional-boundary)を参照する。fallbackは独立経路とし、採用範囲のSH・既存legacy SH2契約を保持する。Phase 3の受入れ証拠は再設計後の比較基準として使う。Investigation5の局所sort削減は比較材料であり、新構成の前提やStep127終了の必須作業に含めない。 [現在地§29](phase3_current_state.md#step127-migration-reassessment)

<a id="phase35-options"></a>
## 3. OSSとの比較方針

第一案は、OSS部品・設計を利用する自前backendである。WebSplatterの通常GPU経路とGPU上で得た件数の後段への受渡し、PERF-GSのordering構成等を参考にする。対立候補はRadixの公開拡張口を使うbackendである。4D状態評価・投影・保存世代の接続、粒子IDと物理属性の参照、精度・容量制約、内部forkの必要性と保守負担で比較する。PlayCanvas等の役割と依存負担は既存資料を参照する。

根拠は2026-12-10の固定checkoutを使ったコード比較である。同一データでの実機性能・画質・互換性は未検証。採用方式と移植範囲は後続設計で判断する。参照する取得版は機械記録のcheckout一覧を用いる。 [コード比較報告](/mnt/j/github/4dgs-viewer-review-20261210/review-report.md)・[checkout一覧](/mnt/j/github/4dgs-viewer-review-20261210/repositories.json)

## 4. 受入れ方針

- 同じ実効入力、camera、時刻、品質、比較可能な実行環境で、描画の正しさと時間を比較する。元データ・実効設定と提示結果の対応、入力から提示までの待ちと測った処理区間、保存世代、資源管理を確認する。
- 代表データで、操作、再生、停止後の時刻選択と確定保存が使えることを利用者が確認する。操作時の品質制御も通常機能として扱い、点数を削減した効果と経路変更の効果を別に評価する。exact全点比較と限定品質の表示・保存は各自の実効条件に従う。
- 具体的な試験条件、評価する待ち、操作上の成功基準、必要な検証範囲は実装前の詳細設計と相談役レビューで明確にし、ユーザー承認を得る。該当する数値閾値、必須試験、buffer／shader／APIは後続設計の対象である。

<a id="phase35-start"></a>
## 5. 開始条件と役割

Step127の終了整理・相談役レビューと終了成果のユーザー受入れは済んだ。現在の文書同期の後、相談役の文書レビュー、ユーザーの研究Git反映、push確認後の相談役によるPhase単位のRedmine反映が残る。 [現在地の終了手順](phase3_current_state.md#step127-closure-conditions)

参照成果の受入れにより実施契機が成立した[横断整理](phase3_current_state.md#viewer-verification-cleanup)は未着手である。別途設計・レビュー・認可を経て一つの移行作業として行う。認可した現行接続の除去・分離、旧参照と再現依存の保全、標準手順の切替を実態と照合し、確認後に別途認可を得てPhase 3.5の実装・新旧性能比較へ進む。方針・詳細設計は、別途認可を受けて保持／退役の境界を参照しながら先行できる。実機実行はその実行範囲の認可に従う。

相談役は目的、変更範囲、保持契約、受入条件と全体設計との整合をレビューする。CODEXは認可された段階で、比較候補の技術判断、既存処理の再利用、接続・整理方法、詳細設計、実装と検証を担当する。ユーザーは範囲・開始、重要な方針変更、実機の利用者確認と受入れを判断し、研究Git操作を担当する。 [適用規則](../../4dgs-development-governance/00_GOVERNANCE_AND_ROLE_BOUNDARIES_JA.md)
