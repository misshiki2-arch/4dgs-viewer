# Phase 3 Current State

更新基準 2026-12-27 JST。Step127と範囲変更後のPhase 3は[参照成果の範囲で完了](#step127-migration-reassessment)。**本人が[Phase 3.5全体を最終受入れ](#phase35-final-acceptance)し、対象範囲の成果は完了した。** [Step1](#phase35-accepted)・[Step2](#phase35-step2-completion)・[改訂Step3](#phase35-step3-completion)・[Step4](#phase35-step4-completion)は全て完了。Phase 3.5受入れ版はImplement3＋Fix2。現行の[通常入口](../README.md#standard-viewer)には、本人が[機能受入れしたPhase5 Step1](#phase5-step1-acceptance)の阿蘇観察を追加した。[統合Phase5の現在地](#phase5-status)（Step1完了・[Step2機能受入れ済み](#phase5-step2-acceptance)・Step3未着手）と[Phase 4・5への引継ぎ](viewer_phase_lifecycle_design.md#viewer-phase35-handoff)を参照。
現行の作業先: `/home/demo/work/GaussianSplats3D_phase35`、`phase35-webgpu-redesign`
Phase 3の参照・既存WIP保全先: `/home/demo/work/GaussianSplats3D`、`phase3-webgpu-compute-prototype`
履歴上の基準コミット: `c137ae4 Step121: complete 524288-record semantic parity`

採用B・Gates A–CとStep20完了を維持し、2026-10-25 JSTにStep21機能と今回bundleのGate D入力受入れが承認された。
[§24](#corrected-b-handoff)を受取側の実装・CPU/browser実績と使用範囲の正本とする。
文書レビュー・ユーザー研究Git/push・独立remote確認とStep21完了処理は済んでいる。
Correctedは採用範囲で完了。当時残っていた画像全体・全点・対話／性能の課題はViewerの担当であり、Correctedの残作業・進捗分母に含めない。
Viewer全般のfreezeは維持する。Step122の採用B固定65,536点は実装・CPU/実GPU検証・保存画像比較を経て、
2026-10-30 JSTにvalidation-onlyの数値・画像整合、2026-11-01 JSTに同じ固定profileの通常ON機能をユーザー受入れ済みとした。
[§24の限定受入れ・完了証拠・残課題](#step122-adopted-range)により、2026-11-02 JSTにStep122は採用範囲で完了した。
[Step123](#step123-interactive-scope)は、採用B固定65,536点を一姿勢ずつ確認する通常WebGPUの操作終了後描画として、2026-11-10 JSTにユーザー機能受入れ・文書review・研究Git/push・完了処理を終えた。撮影ワールド＋Zの小orbit・pan・dolly・reset、明示保存、共有合成の回帰と当時の待ち時間の根拠・限界は§25へ集約する。
[Step124](#step124-host-composite-scope)は2026-11-12 JSTに、同じ固定65,536点・reset条件で描画・保存の正しさを維持した合成命令削減と待ち短縮をユーザー機能受入れ済みとした。3対の提示待ち中央値は旧8.645秒→新3.266秒、完了待ちは旧8.645秒→新3.267秒。根拠と約3.2秒の終端待ち等の残条件は§26にまとめる。
Step124は同日に文書review・ユーザー研究Git/push・remote確認・完了処理を終えた（[§26の完了記録](#step124-host-composite-scope)）。その後続だった固定全点描画は、2026-11-17 JSTに[Step125](#step125-fixed-full-scope)として採用B全3,248,901点・view04・時刻16.6での描画・同世代保存・同条件全点CUDAとの画像整合をユーザー機能受入れ済みとした。
Step125は同日の[完了報告](../../reports/webgpu-4dgs-viewer/phase3/step125/step125-completion1/step125-completion-report.md)で、文書レビュー・ユーザーの研究Git反映・remote確認・進捗反映を終えた。
2026-12-01 JST、[Step126](#step126-full-manual-scope)は採用B全点の手動視点・時刻選択による通常描画と、同じ要求・世代の提示結果の明示保存をユーザー機能受入れ済みとし、文書review・ユーザー研究Git・remote確認・進捗／完了処理も終えた。実機4組の独立読戻し、固定カメラ3用途の全点CUDA比較、提示待ち約6.83〜6.91秒の根拠と残課題は§28に集約する。
2026-12-11 JST、[Step127と範囲変更後のPhase 3](#step127-migration-reassessment)は、参照成果の範囲でユーザー受入れ・文書レビュー・研究Gitと実remoteの確認・進捗反映まで完了した。通常操作・連続再生の実用性はPhase 3.5へ引き継いだ。[全4 Stepの実績と使用済みの実機枠](#phase35-validation-status)、[Phase 3.5の最終受入れ](#phase35-final-acceptance)を参照する。

### Corrected main統合後の参照先（2026-11-02）

Correctedの現行正本・標準sourceは
[main側計画書](../../4d-gaussian-splatting_main/docs/corrected_camera_intrinsics_retraining_plan.md#main-integration-and-reference-routing)
を参照する。main統合・README更新と旧A保存tagのpushは独立確認済み。
`/home/demo/work/4d-gaussian-splatting_corrected_v1` は保存済みBの実行由来確認用、
`/home/demo/work/4d-gaussian-splatting` は旧A保全用であり、今後の正本編集先ではない。
旧実行のmanifest・native origin・locators内のpathをmainへ一括置換しない。
採用checkpoint・SPL4・CUDA Referenceは既存の保存場所とidentityを維持する。

別チャットは[更新引継ぎv2](../../reports/webgpu-4dgs-viewer/corrected-completion-handoff-20261025/viewer-restart-handoff-v2.txt)
を読む。2026-10-25の旧引継ぎにあるfreeze・「次の課題」は当時の記録であり、
Viewerの現在地と認可範囲は本書および現行AGENTS・承認済み命令を優先する。
今回の参照先整理は、進行中のViewer作業・既存WIP・受入範囲を変更せず、
Correctedの完了やGate D入力受入れを取り消さない。

## 1. この文書の役割

この文書は、4DGS Viewer の WebGPU 化について「現在どこまで完了し、何をまだ主張していないか」を示す現在地の正本である。

- Phase 3の参照設計・各Stepの詳細は[バックエンド設計書](phase3_webgpu_backend_design.md)、移管先の目的と受入れ方針は[Phase 3.5計画](phase3_5_webgpu_redesign_plan.md)を参照する。
- WebGL2 で到達した自然な境界は `docs/phase2_webgl2_closure_summary.md` を参照する。
- 初期の責務分担案は `docs/phase3_backend_responsibility_plan.md` に履歴として残す。
- 上記文書の古い `Current` / `Next` / `current goal` 表記より、この文書の現在地を優先する。
- 次の Step の目的は、ユーザーが設計方針を確認してから別途確定する。この文書だけを根拠に実装へ進んではならない。

### 進捗管理・文書同期・Gitの参照（2026-09-20）

Stepの定義は[GOV-STEP](../../4dgs-development-governance/00_GOVERNANCE_AND_ROLE_BOUNDARIES_JA.md)、
機能受入れまでの設計と文書同期は[ADV-STEP / ADV-DOC](../../4dgs-development-governance/10_DESKTOP_ADVISOR_COMMAND_DESIGN_RULES_JA.md)、
Gitの契機は[USR-GIT-09/10](../../4dgs-development-governance/40_USER_GIT_AND_ACCEPTANCE_RUNBOOK_JA.md)、
全体・Phase進捗は[RM-PROGRESS](../../4dgs-development-governance/30_REDMINE_WORKFLOW_JA.md)を適用する。
既存Step番号は過去の成果・証拠への参照として維持し、全体進捗の分母や残り作業量へ換算しない。
過去の同期・Git記録を、今後の中間作業ごとの必須操作にしない。本追記は管理上の参照であり、
Section 23の履歴、§24の現行限定契約、各Phaseの技術的到達点・受入条件・正式な次Stepを、この管理参照だけで変更しない。
全体・Phaseの進捗率と実Redmineの管理表示が整備済みであることも意味しない。

### Issue #20: 受入済み外部調査の候補登録

Issue #19の[調査報告v2](../../reports/webgpu-4dgs-viewer/issue-19/issue-19-investigation-report-v2.md)は
受入済みである。Issue #20で[Phase 3の診断・resource点検候補](phase3_webgpu_backend_design.md#issue-19-diagnostic-candidates)と
[Phase 4のsort・限定領域診断候補](phase4_and_later_scalability_design.md#issue-19-scalability-candidates)へ
登録した。いずれも未採用・未実装・未実測であり、正式な次Step、Phase完了状態、Section 23の
freeze境界を変更しない。用途・適用条件・未確認事項は各設計書、根拠詳細は報告v2を参照する。

### Issue #40: 外部GS比較・scalability候補の追加登録

2026-09-19 JST、[Phase 3の補助比較候補](phase3_webgpu_backend_design.md#issue-40-comparison-candidates)と
[Phase 4の将来候補・評価条件](phase4_and_later_scalability_design.md#issue-40-scalability-candidates)へ
登録した。根拠の版・license確認範囲は[追加台帳](phase4_and_later_scalability_design.md#issue-40-source-ledger)を参照する。
方式は未採用・未実装・本Viewerで未実測であり、本Issueの最終acceptanceや完了を宣言しない。
Section 23のStep122途中のfreeze・解除条件、既存到達点・正式な次StepとSection 2の
LOD/streaming/compression再評価条件は不変である。

## 2. プロジェクト全体の大目的

研究者が場面を開き、要求時刻で真の4DGSを評価し、自由視点で対象を追って止め、見た世代の像と状態を保存できるViewerを目指す。計算と入出力の意味を保つ範囲は[Phase別の引継ぎ](viewer_phase_lifecycle_design.md#viewer-phases)に従う。旧tile referenceや固定CUDAとの整合は該当方式・採用条件での証拠である。

単に WebGPU canvas が nonblank になること、capture が成功すること、または一つの fixed frame が表示されることだけを最終目的としない。

Phase 2で把握したWebGL2のCPU依存とGPU処理・データ受渡しの制約を解消し、正しさを保って操作・再生・保存できるWebGPU Viewerを完成させる。移行の根拠と当初目的は[Phase 2のCPU計測と移行理由](phase2_webgl2_closure_summary.md#webgpu-migration-rationale)と[バックエンド設計§1–1.1](phase3_webgpu_backend_design.md#phase3-phase4-functional-boundary)にある。
採用条件での描画・手動操作・同世代保存と、通常経路の制約・原因分析は、範囲変更後のPhase 3の[完了済み参照成果](#step127-closure-conditions)である。[Phase 3.5](phase3_5_webgpu_redesign_plan.md)は、対応範囲を明示して通常描画経路全体を再設計し、軽量条件での操作・再生の実用性を保ちながら、[採用B全点での手動操作・描画・保存](#phase35-remaining)を標準経路に継承した。[Step4 Implement1](#phase35-step4-implement1)で既知入力・表示条件へ広げた。[当時版の実機記録](#phase35-step4-validation)、[Design3のGUI確認](#phase35-step4-implement2)、[Design4の方針](#phase35-step4-design4)と[実装後の結果](#phase35-step4-playback-results)を区別する。[Phase 3.5の最終受入れ](#phase35-final-acceptance)後、実測で規模・速度・効率に不足がある場合にPhase 4の追加対策を検討する。

この大目的はViewer project固有である。研究program全体の目的階層とprojectの役割は
[`50_4DGS_RESEARCH_PROGRAM_GOALS_JA.md`](../../4dgs-development-governance/50_4DGS_RESEARCH_PROGRAM_GOALS_JA.md)
を正本とする。統合Phase5では科学側が中心成果の直接変換と数値評価を、Viewerがその利用・表示・照会と保存を担う。

形式、manifest、由来、粒子・群、時刻、物理属性の意味は[科学データ契約](phase5_scientific_data_contract.md)による。新しい六Stepは統合Phase5固有で、旧直接変換・Correctedやprogram全体に流用しない。
LOD、streaming、compressionは現在の必須実装ではなく、real-time利用が実測上成立しない場合に限り、
別途認可する独立責務として再評価する。

[統合計画](phase5_research_and_scivis_plan.md)と[表示側の境界](phase4_and_later_scalability_design.md#viewer-phase5-scientific-visualization)を参照する。統合はPhase 3の完了条件、Phase 4の既存評価、Step124を含む受入れ記録を変えず、統合方針だけでは実装開始を認可しない。Step1・2の別途承認と実績は[現在地](#phase5-status)に記す。

## 3. 維持する責務分担

- 通常Fでは反復する4D評価・投影・選別・整列・合成・提示をWebGPUが担う。CPUは入力解釈、UI、時計、提出、明示保存を担当する。
- Phase 3でのWebGL2 fallback・回帰・比較の役割は当時の版に限る。[Step2の整理](phase3_5_webgpu_redesign_plan.md#phase35-cleanup)で旧分岐を通常Viewerから外した。
- WebGPU不成立やdevice lossを明示し、他の描画結果を混成・代用しない。
- Three.js / viewer shell は UI、camera 入力、runtime wiring を担当し、renderer semantics の owner にはしない。
- fixed CUDA reference camera と通常の interactive camera は別モードとして扱う。
- production runtime、capture tool、Summary tool、描画数式、camera / projection、性能改善は別責務として変更する。
- diagnostic observer は production ownership を変更しない。
- browser でユーザーが確認した事実を Summary や artifact より下位に扱わない。

## 4. Phase 2 の到達点と停止線

Phase 2 では WebGL2 で自然に成立する範囲を確定した。

主な到達点:

- GPU screen-coarse candidate generation
- validated-only promotion と CPU fallback
- raw 4DGS attribute texture と shader `texelFetch`
- Transform Feedback による fixed record 生成
- radius、conic、alpha、tile range を含む fixed-record 比較
- packed-like dry-run と差異分類
- display connection readiness の観測
- CPU post-candidate workload の計測

WebGL2 へ無理に持ち込まないと判断した範囲:

- variable-length compaction と prefix sum
- scalable depth sort
- GPU tile list / scatter
- per-tile ordering
- production tile compositor
- sorted production display connection

これらの処理をGPU内でつなぐためPhase 3はWebGPUへ進み、その成立まではWebGL2を独立した保険と比較先に使った。旧方式の維持はPhase移行後の共通条件にしない。

通常利用では、視点・時刻操作、再生、MaxVisible等による品質調整と一時的な軽量設定もPhase 2の再利用対象である。[動画と既存処理の再確認](phase2_webgl2_closure_summary.md#phase2-functional-migration-evidence)に機能上の根拠をまとめた。動画の記録FPS、旧入力・旧設定の結果を、採用B全点の性能値やWebGPU移行済みの証明にしない。

## 5. Phase 3 の進行概要

Phase 3 は次の責務を段階的に構築してきた。

1. common contract、WGSL、GPU buffer、compaction、ordering、tile list の基盤
2. frame lifecycle、runner、executor、uniform、bind group、output、handoff、`currentTexture` ownership
3. GPU-owned visible generation、4D state、attribute、footprint、tile input、tile list、depth ordering、tile compositor
4. time、camera、viewport、dirty scheduler、workload budget、resource lifecycle、work reduction
5. fixed CUDA reference、camera evidence、固定条件比較、orientation、projection、covariance / Jacobian / conic parity
6. capture lifecycle、diagnostic nonmutation、final-writer ownership、artifact / Summary の信頼性
7. viewer state から native WebGPU production frame を生成し presentation まで接続する data path

Phase 3参照版では、状態評価・タイル処理・ソート・合成のGPU経路が実装済みで、正しさの確認範囲は[§24–28](#step122-adopted-range)に記録する。[Step124](#step124-host-composite-scope)では同条件のWebGPU内で合成命令削減と待ち短縮を確認した。Phase 3の通常経路では実用性が未達だった。[§29](#step127-closure-conditions)の参照成果を起点にPhase 3.5へ移行した。[開発・実機評価の到達点](#phase35-validation-status)を参照する。

StepはPhaseの目的へ向けた意味のある機能・改善を設計から受入れまで扱う単位であり、番号はその参照子である。部品・file・試験ごとの細分化や、番号の大きさを完成度の根拠にしない（GOV-STEP／ADV-STEP-01）。

## 6. Step116 から Step118 の位置付け

### Step116

generic capture lifecycle verification を整備し、fresh production frame を対象に diagnostic JSON / PNG を生成して判定する経路を確立した。

### Step117

diagnostic ownership と capture artifact を再設計し、production final-writer、generation、request identity、last-valid output cache、presentation freshness を diagnostic observer から分離した。

### Step118

viewer state から次の native WebGPU production data path を接続した。

```text
viewer state
-> 4D state evaluation
-> attributes
-> projected footprint / tile payload
-> production tile input
-> GPU-owned tile references
-> bounded tile sort / compositor
-> output texture
-> currentTexture presentation
```

Step118 の browser 確認と machine-readable Summary では、同一 request / generation について production frame completion、compositor output、canvas write、presentation、fresh nonblank PNG、artifact identity が成立した。Step117 の ownership / presentation 契約も維持された。

## 7. Acceptance level

Phase 3参照版で `ready` の意味を混同しないため、当時の到達状態を次の段階に分けた。後続の通常Fの評価は[主計画§5](phase3_5_webgpu_redesign_plan.md#phase35-evaluation)に従う。

| Level | 意味 |
|---|---|
| 1 | mechanism ready: 個別機構が契約どおり動く |
| 2 | ownership / lifecycle ready: owner、generation、request、diagnostic 境界が成立する |
| 3 | native production data path ready: production 入力から final canvas まで native WebGPU 経路が通る |
| 4 | fixed-condition visual / semantic parity ready: 固定条件で CUDA 参照と意味的に整合する |
| 5 | interactive production acceptance ready: camera / time 操作を含む通常 runtime が成立する |
| 6 | performance / scalability ready: scene 規模と対話性能の目標を満たす |

Step118 完了時点の Level 3 は引き続き成立する。Step121は固定条件における
record-local semantic parityを閉じ、Step122 Impl1 Fix2はproduction tile-input alphaを実browserで
0 / 0 mismatchへ到達させた。Investigation7は次のRGB mismatchをexpected oracleとproductionの
独立した二問題へ分類し、Impl1 Fix3はexpected-oracle C2符号だけを修正して独立browser gateを
acceptedにした。Investigation8はproduction spatial SHに先立ってdiagnostic RGB / alpha validityを
分離すべき独立consumer不具合を確定し、Impl1 Fix4はその分離を実装して自動検証を完了した。
Step122 Impl3はproduction evaluatorへdegree-2 spatial SHを実装し、固定524,288 recordsの15-stage
browser semantic gateをalpha / RGBとも0 mismatchでacceptedにした。Validation2はpost-Impl3 fresh
PNGを当時のfixed CUDA Referenceと比較し、MAE / RMSE改善と未分類の残差を確認した。Investigation10は、
そのCUDA Referenceでfull projectionとfootprint rasterizerのintrinsicsが分裂していたことを確定した。
したがって13 / 15-stage gateはWebGPU actualとcurrent expected oracleの内部整合として維持する一方、
CUDA-direct screen / raster parityは再検証待ちである。fixed PNG parity、downstream sort / compositor /
final RGB、full-scene gateが残るため、Acceptance Level 4の完了とは扱わない。Investigation10の技術詳細は
Section 22、freeze判断の履歴はSection 23、現在の限定範囲と依存順は[§24](#step122-adopted-range)を正本とする。

## 8. Step118 が証明したこと

- native WebGPU production data path が viewer state から compositor / presentation まで接続された。
- bounded execution と overflow fail-closed contract が成立した。
- production tile-reference count の machine-readable 整合が確認された。
- production final-writer と diagnostic nonmutation の責務が維持された。
- request identity、production generation、presented generation が一致した。
- final canvas write が attempted / submitted / completed となった。
- capture PNG は fresh、nonblank で、browser に継続表示された内容と一致した。
- Step118 Summary の Step118 decision は `ready` である。

## 9. Step118 が証明していないこと

- CUDA reference PNG との最終的な画素または構造的一致
- Gaussian の位置、形状、色、opacity の最終正当性
- SH / color evaluation の最終 parity
- depth ordering と alpha blending の最終 parity
- scene 全体または全 visible population の完全処理
- time を変化させたときの 4D semantics
- interactive camera / time での通常 runtime acceptance
- production 性能と scalability
- LOD、streaming、early termination などの将来機能

Step118 browser 確認で得られた赤紫色の全面表示は、stable nonblank production presentation の証拠である。一方で、CUDA 参照と意味的に一致する Gaussian 表示の証拠ではない。この観察を Step118 の失敗とも visual parity の成功とも扱わない。

## 10. 現在残る作業分類

Step121は固定resident range `[524288, 1048576)`の全524,288 recordsについて、WebGPU actualと
current expected oracleの定義済み13 stageを比較するinfrastructureとinternal semantic matchを完了した。
Step122はfresh PNG比較を実行し、
comparisonを15 stageへ拡張してproduction tile-input alphaを修正した。Impl1 Fix2のbrowser artifactは
21,818 eligible recordsのalphaを0 records / 0 components mismatchとして受け入れ、RGBを最初の
semantic / downstream mismatchへ進めた。Investigation7はRGBについて、expected oracleのC2符号と
当時未実装だったproduction spatial SHを独立した問題として確定し、Impl1 Fix3は前者だけを修正してbrowser
acceptedとなった。詳細とartifactはSection 21を正本とする。

Investigation8は、canonical lower-only spatial SHが正当なRGB > 1を生成し得るのに、当時のconsumerが
RGBとalphaを共有`colorAlphaValid`で判定し、RGB全成分へ`0 <= rgb <= 1`を要求していたことを確認した。
Step122 Impl1 Fix4はImpl3に先立ってvalidityを分離し、実装・自動検証を完了した。Impl3はその後、
production degree-2 spatial SHと独立browser semantic gateを完了した。次はValidation2時点の履歴的な
依存順であり、freeze判断の履歴はSection 23、現在の限定範囲と依存順は[§24](#step122-adopted-range)を正本とする。

1. **完了済み**: Step122 Impl1 Fix3でcomparison expected oracleのdegree-2 C2符号だけをCUDA正本へ同期する。
2. **完了済み**: production sourceを変更せず、同じ固定524,288 recordsの15-stage browser comparisonでexpected-only変更を受け入れる。
3. **完了済み**: Step122 Investigation8でdiagnostic RGB / alpha validityの独立不具合を分類する。
4. **完了済み**: Step122 Impl1 Fix4でvalidityを分離し、52-case focused smokeと関連回帰を完了する。Fix4は独立browser gateを持たず、Impl3 gateで非干渉を確認する。
5. **完了済み**: Step122 Impl3でproduction evaluatorへfixed baselineのdegree-2 spatial SHとversioned candidate input layoutを実装する。
6. **完了済み**: Impl3の15-stage browser comparisonでproduction RGB / alpha semantic residual 0、完全coverage、diagnostic device分離を確認する。
7. **完了済み**: Step122 Validation2でpost-Impl3 fresh fixed-condition PNGを同じCUDA Referenceと比較し、改善した誤差と残る未分類差を記録する。
8. **当時の次候補（Investigation10により保留）**: productionとCUDAのtile-reference population / countを最初に比較し、その後はdepth key / sort、per-tile ordered reference list、compositor accumulation、final RGB / PNG encodingを最初の不一致stageが示す順に分類する。
9. fixed-range downstream parityの後、3,231,588 recordsのfull-scene correctness gateを設ける。device limit内のfull residency、または全source populationをsilent omissionなく扱うcorrectness-preserving chunk / streamingで、同条件のCUDA full-scene Referenceと比較する。
10. interactive camera / time、resource lifecycle、performance、scalabilityを後続の独立責務として確認する。

Fix3 browser acceptanceの目的はproduction改善またはvisual parityではなく、corrected expected oracleが
固定524,288件でcorrected baselineを生成することの独立確認である。accepted artifactではalpha 0 / 0、
upstream 13-stage semantic residual 0、RGB 21,030 records / 47,529 components、最大
`0.9841542530436316`、first mismatch srcIndex 659525 / Rで、first semantic / downstream mismatchは
`productionTileInputRgb`である。production sourceは不変で、ユーザーのViewer目視も正常だった。
Fix3ではPNGを保存していないため、PNG identityまたはvisual parityを主張しない。

上記は候補と依存関係の記録であり、新しいImpl / Fixまたはproduction変更をこの文書だけで認可しない。

## 11. 証拠と判定

Step の完了判定では、次を区別する。

- source / design contract
- static smoke / build
- production runtime evidence
- capture command contract
- Summary decision
- PNG と JSON artifact
- ユーザーの実 browser 観察

一つの `ready`、nonblank、error absence だけで上位の acceptance level を主張しない。Summary と browser 観察が矛盾する場合は、どちらかを捨てずに原因を調査する。

### CUDA Reference／fixed-condition visual comparisonのPython環境

CUDA Referenceの生成・再生成と再検証、CUDA Referenceに関係するfocused test、fixed-condition
PNG定量比較、pixel evidence生成では、既知正常のconda環境`4dgs310`を使用する。ユーザーが行う
関連testも同じ環境を使用し、再現可能な手順ではshellのactivation状態へ暗黙に依存せず、次の
absolute executableを正本とする。

`/home/demo/miniconda3/envs/4dgs310/bin/python`

現在read-onlyで確認したbaselineはPython 3.10.14、NumPy 2.2.6、Pillow 9.4.0である。これらは
現在のenvironment evidenceであり、永久固定するversion requirementではない。実際にCUDA
Referenceを生成したPython、PyTorch、CUDA、rasterizer等のversionとenvironment provenanceは、
各CUDA render-state manifestを実行ごとの正本とする。現行のStep119 Impl7 manifestは
`condaDefaultEnv: 4dgs310`と上記executableを記録している。

通常shellの`/usr/bin/python3`にNumPyがあるかどうかを、このworkflow全体の利用可否判定に
使用しない。version driftだけを理由に環境を変更せず、必要なimportまたは既存toolが失敗した場合は
そのerrorを報告して停止する。package install、new venv、interpreterまたは既存conda環境の変更には
別途認可が必要である。別用途のtoolが明示的に別environmentを要求する場合は、そのtool固有contractを
優先し、`4dgs310`を黙って置き換えない。

Step122 Validation1とImpl2のfixed-condition PNG比較でも、この既知環境を再利用した。この
environment確認や比較実行だけで、Step122完了またはCUDA/WebGPU visual parityを意味しない。

## 12. 設計文書の管理

現在地は設計、実装差分、原本と本人の観察を突き合わせて更新する。過去の設計と受入れの根拠は履歴に残す。
次のStepの目的・成功条件・維持契約と、個々の命令の範囲・停止点を分ける。命令設計と文書同期は
[共通正本](../../4dgs-development-governance/README.md)のADV-STEP・ADV-DOC・CEX-DOCに従い、[Viewer規則](governance/viewer-rules-ja.md)と該当Phaseの差分を参照する。実装と文書同期を混ぜない。

<a id="viewer-verification-cleanup"></a>
### 検証実装の維持と整理

各Step内の維持・整理判断には共通の[ADV-REVIEW-03](../../4dgs-development-governance/10_DESKTOP_ADVISOR_COMMAND_DESIGN_RULES_JA.md#adv-review-03)を適用する。
Step127の終了レビューで維持・退役を判断し、終了受入れ前の追加コード整理は不要と確認した。具体的な支援処理の扱いは[§29の終了成果](#step127-closure-conditions)に記録する。
歴代Stepをまたぐ事前横断整理は、Phase 3参照成果の受入れと詳細設計のレビューを経て、新backend実装前に完了した。Step127の詳細観測は標準から分離し、旧参照・独立reader・再現に必要な版と依存を保全した。事前整理時点では暫定の旧rendererを標準入口に残した。[事前横断整理の実施報告](../../reports/webgpu-4dgs-viewer/phase35-cleanup-implement1/phase35-cleanup-implement1-report.md)

Step2 Implement1で標準入口を通常Fに変え、旧帯版を撤去した。残った旧参照画面・配信・専用UI・診断・試験は[主計画§6](phase3_5_webgpu_redesign_plan.md#phase35-cleanup)に沿ってImplement2で整理した。現行の共有部と開発用の独立参照を残し、旧readerは当時の入力・ソース集合と組で保全した。[§29の移行後実機確認と本人の機能受入れ](#phase35-step2-acceptance)に実利用への影響と限界を示す。

## 13. Step119 の目的

Step119は、固定camera・固定time・同一source populationでCUDA Referenceとproduction WebGPUを比較できる最初のsemantic controlを成立させるStepである。PNG全体のvisual parityを先に主張せず、population、camera、time、temporal visibility、production completion、orientationを一致させてから、最初に異なる下流責務境界を確定する。

Step119では二つのcontiguous source rangeを使う。

- `[0, 524288)`はzero-visible controlであり、CUDA zero-visibleとWebGPU ready-zero / production blackをruntime failureから区別する。
- `[524288, 1048576)`はvisible controlであり、同じ524,288 recordsをCUDA Referenceとproduction WebGPUのresident worksetへ適用して、下流のfixed-condition visual / semantic comparisonを行う。

いずれもscene全体residencyを意味しない。元sceneは3,231,588 recordsである。このfixed-range比較は同じresident population内のsemantic parityには使用できるが、非resident recordsがcoverage、depth ordering、alpha accumulationへ与える影響を含まないため、full-scene visual parityを証明しない。fixed-range semantic parityの後には、full residencyまたはcorrectness-preservingなchunk / streamingにより全source populationをsilent omissionなく処理し、同条件のCUDA full-scene Referenceと比較する必須gateを置く。このgateを通過するまで、最終viewerのvisual parityまたはproduction acceptanceを宣言しない。LODを使う場合は完全population処理と自動的に同一視せず、近似内容とacceptance contractを別途定義する。interactive camera / time、performance / scalabilityも後続責務である。

## 14. Step119 の確認済み到達点

### Fix1 / Impl2 / Impl3: zero-visible populationとtemporal eligibility

checkpointとSPL4-v2のsource prefix `[0, 524288)`、524,288 records、136,314,880 bytesがbyte-exactに一致することをacceptedとした。checkpoint range SHA-256とasset range SHA-256はともに`67b72bcf2a307ea21ea4185ce95d54d426ff130e47726e19f147ff4be99b5633`であり、artifactは`/home/demo/work/json/phase3_step119_fix1_population_provenance.json`である。

accepted provenanceから同じsource prefixだけを既存CUDA production rasterizerへ入力した。camera `000151_v13`、time `23.2`でCUDAはzero-visibleとなる。Impl3はCUDA temporal marginal gateに対応するvisibility eligibilityをproduction WebGPU evaluatorへ追加し、ineligible rowをstate / attribute / footprintの各production payloadでnon-contributingにした。

### Impl4 / Impl5 / Impl6 / Validation1: zero-visible control accepted

Impl4はcanonical zero-work execution completionを実装し、positiveなresident inputからrequired / written / scattered / sorted / composited referenceがすべて0となる正常完了をfailureや未dispatchから分離した。Impl5はsuccessful production black / cached production blackをfallback / clear / failureから分離し、blackを同一identityのlast-valid production outputとして扱えるようにした。Impl6は明示的opt-in時だけzero-visible production-blackを受け入れるcapture policyを追加した。

Validation1ではbrowser観察とmachine-readable artifactが一致し、同一population / camera / timeのWebGPU ready-zero、production black、fresh black PNGをruntime failure、fallback、clear、stale outputから区別できた。zero-visible controlとImpl3のformal acceptanceは完了している。

### Impl7 / Impl8: CUDA-visible population control

Impl7はgeneric contiguous source range `[524288, 1048576)`、524,288 recordsをCUDA Reference generatorへ適用した。固定条件はcamera `000151_v13`、time `23.2`、1280 x 720である。canonical CUDA output directoryは`/home/demo/work/outputs/sph_scene_4dgs/cuda_reference_step119_impl7_population_0524288_1048576/iter_012000`であり、renderはnonblankである。

Impl8は同じrangeをproduction WebGPUのresident worksetへ適用した。scene count 3,231,588に対してresident count、state count、tile-input count、workset countはすべて524,288で一致し、resource lineageはproduction compositorまで維持される。これは一つの明示的resident rangeであり、full residency、streaming、LODの実装ではない。ユーザーのbrowser観察ではnonblank Gaussian表示が安定し、保存PNGと表示が一致した。

### Investigation6 Fix1 / Fix2: orientation contract accepted

Fix1のsame-index diagnosticはImpl7 CUDA direct evidenceと同じ8 recordsを比較し、temporal motion delta errorは0、camera-space最大誤差は`7.629e-6`、raw screen center最大誤差は`6.104e-5 px`であった。raw production outputとCUDA renderはいずれもtop-left / y-downで一致していたが、presentationとPNGだけがそれぞれ独立にvertical flipしていた。

Fix2はcommon presentation / capture orientation policyだけをtop-left / y-down、flipなしへ変更した。camera、projection、screen center、tile input、sort、compositor semanticsは変更していない。fixed条件のproduction / presented / captured generationはすべて3、captureはfresh、saved PNG SHA-256はBlobと一致し、RGB nonzero pixel countはFix1 / Fix2ともに174,968である。height 720に対しnonblack bounding boxはFix1 `[167, 53, 1021, 571]`からFix2 `[167, 148, 1021, 666]`となり、`y' = 719 - y`のexact vertical flip関係を満たす。file checkはrequired artifact present / JSON validで、WebGPU validation、queue submit、device lost errorはない。ユーザー確認でもviewer / PNGはCUDA / GTと同じ上下方向となり、Fix2はacceptedである。

### Validation2: fixed-visible RGB comparison accepted

Validation2はImpl7 CUDA renderとInvestigation6 Fix2 production WebGPU PNGを、source range `[524288, 1048576)`、524,288 records、camera `000151_v13`、frame `151`、time `23.2`、1280 x 720、top-left / y-downの固定条件でRGB 3 channelsとして比較した。input identityとcapture freshnessは成立し、runtime validation、Invalid CommandBuffer、queue submit、device lostの各failureはない。比較作業とartifact保存はacceptedだが、visual parityの成功ではない。

正式metricsはMAE `8.168661747685185`、RMSE `32.02683437269976`、max absolute error `255`、different pixel count `175123`、different pixel ratio `0.19002061631944445`である。normal orientationのRMSE `32.02683437269976`はvertical flipの`45.58795176589415`より低く、lower-error orientationはnormalである。CUDAのRGB nonblack count / bboxは`131093` / `[214, 157, 1031, 613]`、WebGPUは`174968` / `[167, 148, 1021, 666]`である。Validation2 artifactのcanonical classificationは`comparison-ready-difference-unclassified`であり、Y反転は残る差の原因ではない。artifact単独では未分類だった最初のsemantic stageは、後続のInvestigation7で分類した。

Canonical artifacts:

- `/home/demo/work/json/phase3_step119_validation2_000151_v13_fixed_visible_comparison.json`
- `/home/demo/work/json/phase3_step119_validation2_000151_v13_fixed_visible_absdiff.png`
- `/home/demo/work/json/phase3_step119_validation2_000151_v13_cuda_pixel_evidence.json`
- `/home/demo/work/json/phase3_step119_validation2_000151_v13_webgpu_pixel_evidence.json`

### Investigation7: first semantic mismatch分類完了

Investigation7は同じ8 srcIndexについて、既に一致していたraw screen centerより上流から順にsemantic stageを確認した。population / source identity、scale XYZ、scaleT、normalized left/right quaternion、Gaussian time、evaluated time、4D rotationと`Sigma_tt` / `Sigma_12` temporal coupling、raw screen centerは許容範囲内で一致する。

Investigation7で最初に確認された不一致は、4D Gaussianからconditional 3D covarianceをproduction footprintへ渡す境界だった。CUDA production rasterizerは左右quaternionとXYZT scaleから4D covarianceを生成し、`Sigma11 - Sigma12 Sigma12^T / Sigma_tt`を使用する。当時のWebGPUはtemporal meanでは左右quaternionとscaleTを使用する一方、production footprint covarianceでは左quaternionとscaleXYZだけから通常の3D covarianceを生成していた。この不一致は後続のStep120で解消済みである。

captured inputからCUDA式を再構成したconditional 3D covarianceは8/8でCUDA direct値へ`1e-5` tolerance内で一致し、当時のWebGPU qL-only式は8/8で同toleranceを超えた。CUDA covarianceはproduction rasterizer debug rowのdirect evidenceである一方、当時のWebGPU conditional world covariance自体はartifactへactual GPU intermediateとして直接保存されておらず、captured production inputと当時のWGSL式から再構成した。このevidence provenanceをdirect GPU evidenceとして扱わない。

Investigation7のfirst-mismatch停止時点では、camera-space covariance、projection Jacobian、screen covariance、conic、radius / footprint、opacity / SH color、tile coverage、depth sort、compositor accumulationは未判定だった。後続のStep120とStep121が確定した範囲は各完了節を正本とし、それ以外を一致済みまたは問題なしとは主張しない。

### `canonicalExecution.ready` field scope分類完了

Fix2 captureのpolicyは`production-nonblank`で、actual work classificationは`nonzero-reference`である。`captureExpectationContract.canonicalExecution.ready`はgeneric execution completion全体ではなく、zero-reference opt-in経路で使う`genericCanonicalZeroExecutionReady`を格納する。そのためFix2で`false`なのは期待どおりであり、runtime failure、stale execution evidence、またはFix2 orientation regressionではない。

同じcapture expectationは`readyBeforePng: true`、`ready: true`、`blockedReason: null`であり、runtime terminal contractの`executionCompletionReady: true`と整合する。既知のevidence inconsistencyとされていた項目は、field-scopeの分類により解消した。

## 15. Step119 Investigation4 で確定し、解消した設計不備

Investigation4時点では、execution completion、nonzero work、output write、pixel color、presentation path、acceptance policyが一つの`ready`または`success`へ重なっていた。そのため正常なzero-reference executionとproduction blackをfailureから区別できなかった。

Impl4からImpl6はこの不備を、canonical execution completion、work classification、output completion、presentation classification、pixel classification、acceptance policyへ分離した。Validation1で実artifactまで受入済みであり、この履歴課題を未実装の次作業として扱わない。

## 16. Canonical production outcome 設計

production outcomeは次の直交する事実として扱う。

1. **Execution completion**: pending / completed / failed。plan status、identity、static shape、compact offset readiness、stage count一致、overflowで判定し、reference数や画素色には依存しない。
2. **Work classification**: zero-reference / nonzero-reference。source population自体が0の場合は正常zero-workへ昇格させない。
3. **Output completion**: output passとtexture writeが完了したか。zero-referenceでも意図したblack outputを書けばcompletedである。
4. **Presentation classification**: production / cached production / fallback / clear / failure。event kindはwriter、path、causeから決め、画素色から決めない。
5. **Pixel classification**: black / nonblank / unknown。正常なproduction presentationとblackは両立する。
6. **Acceptance policy**: 既定policyはnonblank productionを期待し、明示的opt-in policyだけがzero-reference production blackを期待する。runtimeはfactsを公開し、capture / Summary consumerがpolicyと照合する。

last-valid outputの`valid`はnonblankではなく正常に完了したproduction outputを意味する。正常なproduction blackは同一identityのlast-valid sourceになり得るが、fallback、clear、failed / stale outputはcacheを置換しない。final-canvas boundaryはwrite completion、source identity、path、pixel result、persistence、overwrite、quiescenceをpolicy-neutralなfactsとして保持する。

## 17. Step119 の分類gate完了とStep120

### Validation2: read-only fixed-visible image comparison

このread-only比較はaccepted済みである。canonical targetはImpl7 CUDA `000151_v13_render.png`、actualはInvestigation6 Fix2 WebGPU `phase3_step119_investigation6_fix2_000151_v13_canvas.png`であり、comparison artifactと両入力のpixel evidence、absdiff PNGを保存した。固定条件とruntime / capture healthは比較可能だったが、約19.002%のRGB pixel差が残るためvisual parityではない。

### Investigation7: first downstream mismatch classification

分類は完了した。first semantic mismatchはconditional 4D-to-3D covariance production-footprint境界である。source/index、temporal inputs、4D temporal coupling、raw screen centerはその前段で一致し、camera covariance以降のstageは未判定である。

### Capture expectation field scope

`canonicalExecution.ready: false`はzero-reference専用predicateをnonzero-reference captureへ表示した結果であり、runtime completionとの不整合ではない。capture expectation全体とruntime terminal completionはともにreadyであるため、tool、schema、artifactの修正をStep119の残存gateにはしない。

### Step120（Investigation7時点のhistorical plan）

以下はStep119 Investigation7完了時点の計画記録である。Step120は後続のImpl1、Impl2、Impl2 Fix1-Fix4によって完了しており、現在の実装許可として読まない。完了内容と境界はSection 19を正本とする。

当時のproduction実装計画は、既存のCUDA-aligned 4D rotation / covariance vocabularyを利用してconditional 3D covarianceをproduction footprintへ接続する一責務に限定していた。camera transform、projection Jacobian、Y orientation、conic、radius、tile coverage、sort、compositor、opacity、SH/colorを同時に変更せず、修正後はcamera-space covarianceから比較を再開して次の最初のmismatchで停止する方針だった。Step120だけでvisual parity成功を予定事項として断定しない境界も維持された。

## 18. Step119 の到達点と非対象

Step119はfixed-population semantic controlとfirst-mismatch classificationの責務として閉じる。これはfixed-range visual parityまたはAcceptance Level 4の達成を意味しない。

完了済み:

- fixed visible comparison artifactが保存されている。
- CUDAとWebGPUでpopulation、camera、time、resolution、orientationが一致している。
- runtime / capture failureとrendering differenceが分離されている。
- screen centerより上流の一致と、最初のconditional covariance mismatchが分類されている。
- `canonicalExecution.ready`がzero-reference専用fieldであり、nonzero-reference runtime completionと矛盾しないことが分類されている。

Step119完了時点で未達だった項目（historical。先頭2項目の現在地はSection 19を参照）:

- conditional 4D-to-3D covarianceのproduction実装
- conditional covarianceより後段のsemantic comparison
- fixed-range visual parityとAcceptance Level 4
- 3,231,588 recordsのfull-scene correctnessとmatched full-scene CUDA comparison
- final production acceptance

Step119ではcamera、projection、temporal、tile、sort、compositorの変更を行わなかった。scene全体residency、streaming / LOD、interactive camera / time、performance、retry / RAF / heartbeat、大量trace、Step / camera / frame / time依存のproduction分岐も非対象だった。最初のmismatchに対する修正は後続Step120で一責務として完了した。

Step119 Investigation7ではfull-scene実装を別責務にした。当時の最終受入れ案では、52万件のfixed-range semantic parityの後に旧3,231,588 recordsのfull-scene correctnessを独立した必須gateとしていた。この未達は旧条件の履歴に残し、後の採用Bや通常Fへ適用しない。

## 19. Step120 Conditional 4D-to-3D Covariance Production Footprint

### 完了した実装責務

Step120はStep119 Investigation7で確定した最初のsemantic mismatchだけを対象にし、Impl1からImpl2 Fix4までを完了した。

- **Impl1 — production semantics**: production WebGPU footprint covarianceをqL-only / XYZの通常3D covarianceから、左右のnormalized quaternionとXYZT scaleで4D covarianceを構築して`Sigma11 - Sigma12 Sigma12^T / Sigma_tt`を評価するCUDA-aligned conditional covarianceへ変更した。temporal meanとfootprintは同じ4D covariance vocabularyを参照し、production evidenceは`sourceCode: 113`を使用する。camera transform、projection Jacobian、conic、radiusのdownstream式は変更していない。
- **Impl2 — diagnostic expected consumer**: expected側もraw asset/build configurationから同じqL/qR/XYZT conditional semanticsを独立に導出するよう同期した。actual GPU intermediateをexpected計算へ入力しておらず、diagnosticはproduction controlにならない。
- **Impl2 Fix1 — canonical serialization**: boundedなStep113 semantic evidenceをDesign C canonical diagnosticの`$.stageSummaries.tileCompositor.step113SemanticEvidence`へ直列化した。representative上限は16であり、production runtime、readback、artifact schemaを変更していない。
- **Impl2 Fix2 — representative identity**: canonical source indices `658947`, `771007`, `788034`, `826401`, `835183`, `852955`, `863505`, `906711`をevaluator rows `0..7`へauthoritativeに対応付けた。固定fraction由来のtemporal-ineligible選択を除去し、JS/WGSL row identityを一致させた。
- **Impl2 Fix3 — fail-closed classification**: missing/invalid readbackを有効値へ昇格させず、そのrowのerrorsをnullにする。required evidenceが揃うまで4分類を`missing`に保ち、error aggregateは有効値だけから計算する。canonical browser captureでは8件すべてvalidであり、missing/invalid branchはfocused smokeで確認済みである。
- **Impl2 Fix4 — fixed-record validity**: fixed-record actual producerはstate unavailable / temporal-invalid rowをraw source値から再びvalidへ昇格させない。raw reserved/direct evidenceは維持する一方、compared validにはstate availabilityを必須とした。production evaluator、resident workset、tile/sort/compositor、presentation、captureは変更していない。

### Fix4 browser acceptance

Fix4 browser captureはsource range `[524288, 1048576)`、524,288 resident records、camera `000151_v13`、frame 151、time 23.2、1280 x 720、top-left/y-downの固定条件で、Fix3と同じviewer表示・runtime baselineを維持した。required artifactはすべて存在してschema/loadが正常、capture command contractは`ready`、canonical diagnostic statusは`ok`、exception / fatal error、WebGPU validation error、invalid command、queue failure、device lossはなかった。PNGはfreshかつnonblankで、requested state、presented frame、captured imageのidentityおよびBlob/saved-file identityが一致する。SHA-256はFix3と同一の`f843845d62e2377352cd998b3a09a5a15da4afdc60c23498c51795f2e594fec0`である。

canonical Step113 semantic evidenceはrepresentative 8件、completed 8件、missing 0件、invalid 0件で、rows `0..7`と上記8 srcIndexが一致する。全件が`sourceCode: 113`、`firstMismatchStage: none`であり、conditional/rotation classificationは`cuda-conditional-4d-to-3d-covariance-matched`、Jacobianは`cuda-aligned-camera-jacobian`、conic/radiusは`cuda-aligned-partial`である。`actualEvidenceSameProductionDispatch`はtrue、`productionCalculationDependsOnDiagnosticReadback`はfalseである。

8件について確認されたstage別最大絶対誤差は次のとおりである。

| Stage | Maximum absolute error |
|---|---:|
| conditional world covariance | `7.315222377846098e-8` |
| camera covariance | `5.944491415776909e-8` |
| projection Jacobian | `2.4726137084485345e-6` |
| screen covariance | `3.6210082640764085e-5` |
| conic | `8.152026688135194e-7` |
| radius | `0` |

したがって、このcanonical 8件に限りconditional world covarianceからcamera covariance、Jacobian、screen covariance、conic、radiusまでをacceptedとする。opacity/SH、tile coverage、sort、compositor accumulationへこの判定を拡張しない。

### Generic fixed-record comparisonのscope

Fix4のgeneric fixed-record artifactはcandidate / computed / comparedが各65,536件、actual valid 8件、expected valid 8件、`anyMismatch: false`、`fieldMismatchCount: 0`、`mismatchClassification: none`、`firstMismatches: []`である。最大絶対誤差は0ではなく`9.1552734375e-5`で、tolerance `1e-3`内にある。Fix4前の256,736 field mismatchは、64,184 invalid rowsを4 field（valid / px / py / depth）で誤って比較した結果であり、Fix4で解消した。

この65,536件populationはresident range `[524288, 1048576)`の先頭65,536件ではない。canonical 8 srcIndexを先頭へ追加した後、CPU fallbackのstride-1 indicesをdeduplicateして埋めるため、rows `0..7`はcanonical 8件、row 8はsrcIndex 0、row 9はsrcIndex 1、最終row 65,535はsrcIndex 65,527である。したがって「65,536件中valid 8件」を「resident 524,288件中visible 8件」または「残りのproduction resident recordsは正しくculled」と読み替えてはならない。この比較が証明するのはdiagnostic expected/actual validityとfixed field比較の整合だけである。

### Summary boundary

Design Cの`diagnosticExecutionDecision`は`ready`、`comparisonDecision`は`match`、`captureArtifactDecision`と`detailDecision`とoverall `decision`は`ready`、`blockedReasons`は空である。一方、legacy `step113CovarianceJacobianConicParity`はhistoricalなStep113 phase/rootを要求するため`blocked`のままである。これはStep120 runtimeまたはcanonical Design C artifactのfailureではなく、Summary consumerがStep120の責務境界へ完全には同期していないという別責務である。このDocumentation1ではSummary toolを変更しない。

### 完了境界と非主張事項

Step120が完了したのは、conditional covarianceのproduction実装、独立expected consumer、bounded canonical evidence、canonical 8件のrepresentative identity/fail-closed classification、およびgeneric fixed-record validityである。Fix4 browser acceptanceによりViewer、production presentation、JSON/PNG captureへの回帰がないことも確認した。

次は未達であり、Step120完了から推論しない。

- 全524,288 resident recordsの全stage comparison
- 全524,288 recordsのconditional intermediate comparison
- fixed-range visual parityとAcceptance Level 4
- opacity/SH、tile coverage、sort、compositor accumulationのsemantic parity
- 全3,231,588 source recordsのfull-scene correctnessとmatched full-scene CUDA comparison
- interactive camera/time acceptance
- performance、scalability、LOD、streaming
- final production acceptance

このStep120時点の将来候補は、後続Step121でbounded eight-chunk comparisonとして
実装・acceptance済みである。現在のStep121完了境界と未達gateはSection 20を正本とする。

## 20. Step121 Population-Aligned Record-Local Semantic Parity

### 実装構成とbounded ownership

Step121は、Step120時点では未確認だったproduction resident interval全体を、同一population・
同一順序・同一固定条件で比較するbounded diagnostic経路として実装した。

- single-chunk producerは最大65,536 recordsを処理し、packed evidence length、safe-integer row identity、stage validity確定後のaggregate commit、missing / invalidのfail-closed処理、CPU expectedとGPU actualの独立性を検証する。
- orchestratorはresident range `[524288, 1048576)`を8 x 65,536 contiguous chunksへ固定し、同じcaller-owned diagnostic deviceでsequential-awaitする。mismatchでは全8 chunkを完走し、blocked / exception / identity driftでは停止する。
- overall resultはpopulation比例のraw evidence、typed array、GPU resourceを保持せず、全体first mismatchを最大16件、stage-local representativeを各stage最大4件に制限する。
- 完了済みproduction frameは、実際に使用したasset / SPL4 SHA-256 / record count、build configuration、44 projection values、camera / time / request / production / presentation identityをboundedでdeep-frozenな`productionEvaluationInputContract`としてpublishする。このobserver metadataはparent production readinessを変更しない。
- controllerは明示的one-shot debug APIだけから実行し、production snapshotをstrict preflightする。production deviceを入力として受け取らず、fresh diagnostic adapter / deviceを取得し、同時二重実行を拒否し、全経路でdeviceをcleanupする。RAF、scheduler、captureから自動実行しない。

single-chunk contractは`single-contiguous-resident-chunk-semantic-comparison`
（schema `phase3-population-aligned-semantic-comparison-v5`）、orchestration contractは
`full-production-resident-range-eight-chunk-semantic-comparison`
（schema `phase3-population-aligned-semantic-comparison-orchestration-v4`）、controller contractは
`phase3-population-semantic-comparison-controller-v1`である。

### 13-stage comparison contract

比較順序は次の13 stageで固定する。

1. `temporalEligibility`
2. `conditionalStatePosition`
3. `conditionalWorldCovariance`
4. `cameraSpaceCovariance`
5. `projectionJacobian`
6. `screenCovariance`
7. `conic`
8. `radius`
9. `productionRasterEligibility`
10. `projectedCenter`
11. `cameraDepth`
12. `webgpuInclusivePixelBounds`
13. `normalizedInclusiveTileBounds`

actualの最初の8 stageはfresh diagnostic dispatchのGPU evidenceを使用する。raster companionは、
同じfresh diagnostic device上で生成したnative production tile-input storage bufferをobserver WGSLが
読み、後半5 stageを追加する。これは元のproduction frameと同一dispatchのreadbackではなく、
`actualEvidenceSameProductionDispatch: false`である。CPU expectedはSPL4、applied build configuration、
projection / view contract、CUDA式から独立再構築する。production計算はdiagnostic readbackに依存せず、
`productionCalculationDependsOnDiagnosticReadback: false`を維持する。

temporalまたはraster eligibilityにより後続stageが適用不能なrecordは、missing / invalidではなく
`not-applicable`としてaccountする。N/A-only stageは全record accountingが成立すればcompleteであり、
chunk partition位置でaggregate結果を変えない。stage-local representativeは既存comparison evidenceの
bounded serializationであり、新しいproduction traceや追加readbackではない。

### Fix5 portable pixel boundaryとFix6 tile bounds

Fix5はWGSLで許容されるf32境界差についてraw mismatch、precision-aligned、semantic residualを分離した。
pixel boundsのsrcIndex `803621`, `817028`, `820164`, `833130`はraw 4 records / 4 componentsを保持する。
expected / actual双方のcenter、radius、viewport、bounds dependencyを検証し、actualをexpected生成へ
使わない独立expected envelope内の場合だけ`precision-aligned`とする。pixel toleranceは0のままであり、
global first mismatchにはsemantic residualだけを含める。

Fix5のcanonical baseline artifactは
`/home/demo/work/json/phase3_step121_impl2_fix5_000151_v13_population_semantic_comparison.json`
（SHA-256 `d36b95ce01d4a1c18c05cd53f26814ca338a3b27d211d9be181ffba5e26759a4`）である。
この時点のtile boundsは5,079 records / 5,434 componentsのsemantic residualを持ち、
内訳はminX 0、minY 0、maxX 2,706、maxY 2,728で、すべてmax側がexpectedより1 tile大きかった。
旧productionがinclusive pixel maximumをtileSizeで割っていたのに対し、
CUDA `getRect`はcenter / radiusからfloat-to-intのゼロ方向切り捨てでexclusive maximumを生成することが
原因だった。Fix6はproduction count / scatterとraster observerを同じCUDA-aligned common WGSL helperへ
接続した。min / maxExclusiveをexclusive gridへclampし、nonempty rectだけをinclusive maxへ変換し、
empty rectはloop前に終了する。pixel contract、CPU expected、tolerance、precision classificationは変更していない。

### Accepted Fix6 browser evidence

canonical artifactは
`/home/demo/work/json/phase3_step121_impl2_fix6_000151_v13_population_semantic_comparison.json`、
SHA-256は`db827a6741e4111f57a9469f2dd20535fdbdcee696fe459dd926017899d88a33`である。
固定条件はsource range `[524288, 1048576)`、camera `000151_v13`、frame 151、time 23.2、
1280 x 720、top-left / y-downである。

- controller / orchestration decisionは`match`、blocked reasonsは空、evidenceはcompleteである。
- diagnostic acquisitionは`ready`、cleanupは`destroyed`である。
- 8/8 chunks、524,288 processed / unique records、first srcIndex 524288、last srcIndex 1048575である。
- missing、extra、duplicate、out-of-range、order mismatch、gap、overlapはすべて0である。
- 全13 stageのmissing / invalid / semantic residualは0で、overall `firstMismatches`は空である。
- pixel boundsはraw 4 / 4、precision-aligned 4 / 4、semantic residual 0 / 0、classification `precision-aligned`であり、上記4 representativesを維持する。
- tile boundsはraw / precision-aligned / semantic residualがすべて0 / 0、maximum absolute error 0、classification `match`で、stage-local representativeは空である。

ユーザーの実browser目視ではViewerは正常かつnonblankで、明らかなcoverage hole、黒い欠落、
ちらつきは確認されなかった。Fix6では新しいPNGをcaptureしていないため、Fix5 PNGとのbyte identityや
CUDA Reference PNGとのvisual parityをこのevidenceから主張しない。

### Step121 completion boundary

Step121は、上記固定条件とresident rangeについて、全524,288 source recordsを欠落なく処理し、
portable pixel-boundary classificationを含む定義済み13 stageのrecord-local semantic parityを
実browser / 実WebGPU device上で成立させた限定scopeで完了する。これは全値のbitwise一致ではなく、
pixel boundsの4 raw differencesを明示的に保持したsemantic matchである。

次は未達であり、Step121完了から推論しない。

- Fix6後のfresh WebGPU PNGと同じfixed-range CUDA Reference PNGの定量的visual parity
- opacity / SH / color evaluation parity
- tile-reference population / count、depth key / global sort、per-tile ordered reference listのparity
- compositor alpha accumulationとfinal RGB pixel parity
- Acceptance Level 4
- 全3,231,588 source recordsのfull-scene correctnessとmatched full-scene CUDA comparison
- nonresident recordsがcoverage、ordering、accumulationへ与える影響
- 複数camera / time、interactive camera / time acceptance
- performance / scalability、LOD / streaming、final production acceptance

Step121完了時点の次候補は、Fix6後のfresh production PNGを同条件のCUDA Referenceと再比較し、
差が残れば最初の未比較downstream stageをread-onlyで分類することだった。後続Step122はこの比較と
alpha分類を実施した。現在地は[§24](#step122-adopted-range)、当時のfreeze判断はSection 23を参照する。
当時の全3,231,588 recordsに対するmatched full-scene gateは未達として残すが、旧点数を採用Bへ継承しない。
全点処理を主張する場合は欠落のない処理を示す。旧CUDA方式への同値性はその比較を主張する条件で評価する。

## 21. Step122 Fixed-Range Downstream Alpha/RGB Semantic Acceptance

本節はlegacy基準での実績・当時の未達を保全する。採用Bによる現行の限定受入れ・未達は[§24](#step122-adopted-range)を参照する。

Step122は、Step121で閉じた13-stage record-local semantic parityの下流について、fresh
fixed-condition PNG差を定量化し、production tile-input alpha / RGB evidenceを追加して、最初の
downstream mismatchを分類する作業である。Impl1 Fix2の実browser受入とInvestigation7のRGB分類まで
進んだ後、Impl1 Fix3のexpected-oracle C2修正とexpected-only browser gateを完了した。
Investigation8はImpl3前に必要なdiagnostic RGB / alpha validity分離を独立Fix4へ分類し、Impl1 Fix4は
その実装と自動検証を完了した。Step122 Impl3はproduction degree-2 spatial SHを実装し、固定
524,288 recordsの15-stage browser semantic gateをacceptedにした。Validation2はImpl3後のfresh
fixed-condition PNGを比較し、visual error magnitudeの改善と残る未分類差を正式baselineとして確定した。
Step122全体とfixed-condition PNG parityは未完了である。Section 14の
Step119 Investigation7はconditional covarianceのhistorical first mismatchであり、ここでいう
Step122 Investigation7とは別の調査である。

### Validation1: fresh fixed-condition PNG comparison

canonical comparison artifactは
`/home/demo/work/json/phase3_step122_validation1_000151_v13_fixed_visible_comparison.json`
（SHA-256 `c165adfd69a7e36a09869eff4f7045d10583b617ae5e24f9ee70464cd888eb12`）である。
source range `[524288, 1048576)`、camera `000151_v13`、frame 151、time 23.2、1280 x 720、
black background、top-left / y-down、RGB 3-channel比較はreadyで、normal orientationの誤差は
vertical flipより小さい。MAEは`7.347297815393518`、RMSEは`29.717332263813546`、最大絶対誤差は
255、different pixelsは152,988、ratioは`0.16600260416666668`である。旧baselineよりMAE、RMSE、
different pixel countは改善したが、classificationは
`comparison-ready-difference-unclassified`であり、exact visual parityではない。

### Impl1: 15-stage downstream evidence

Impl1 artifactは
`/home/demo/work/json/phase3_step122_impl1_000151_v13_population_semantic_comparison.json`
（SHA-256 `cf3a1fce992b57b6a898cd8ce70ce628870a45bcebd8d8cf3ed65cfedbbdaa4a`）である。
既存13 stageの後へ`productionTileInputAlpha`と`productionTileInputRgb`を追加した。actualはfresh
diagnostic device上のnative production tile-input GPU evidence、expectedはSPL4とCUDA式からの独立
再構築であり、production runtimeはdiagnostic readbackへ依存しない。alphaは3,472 records / 3,472
components、最大誤差`0.049190036767702866`、RGBは21,012 records / 47,469 componentsで、最初の
downstream mismatchはalphaだった。alphaの直接原因はrecord-local `[0.05, 0.99]` clampだった。

### Impl2 and Impl1 Fix1: production alpha semantics and bounded evidence

Impl2 artifactは
`/home/demo/work/json/phase3_step122_impl2_000151_v13_population_semantic_comparison.json`
（SHA-256 `a637f5c6caa9aacc89a4f67cfb8abd027a37125ce1419f328936e153f65ecf3f`）である。
production record-local alphaを`sigmoid(raw opacity logit) * temporal marginal`へ同期し、alpha
clampだけを除去した。temporal eligibility threshold `0.05`とineligible early returnは維持した。
既存13 stageのsemantic residualは0のまま、alpha mismatchは6 records / 6 components、最大誤差
`0.000010596700683596083`へ減少し、RGBは21,012 / 47,469のままである。ユーザーの実browser目視では
Viewer表示は正常だった。Impl2 PNG比較はMAE `7.344609013310185`、RMSE
`29.729211894334124`、different pixels 152,600、ratio `0.1655815972222222`で、小幅な変化に
とどまりvisual parityには達していない。

Impl1 Fix1 artifactは
`/home/demo/work/json/phase3_step122_impl1_fix1_000151_v13_population_semantic_comparison.json`
（79,394 bytes、SHA-256 `6e7149fea4ebc5b83943bafc9bc7573b13f70f151d24fed2e43d76e8eb973ee8`）
である。既存readbackを再利用してalpha stage-local representative上限を8へ広げ、srcIndex
`823750`、`826596`、`828798`、`829562`、`832266`、`870555`の6件を6 / 6、
`truncated: false`で保存した。8 / 8 chunks、524,288 recordsのcoverageはcompleteで、missing、
invalid、duplicate、gap等はない。diagnostic device取得と破棄も正常である。現行working-tree contractは
orchestration schema `phase3-population-aligned-semantic-comparison-orchestration-v5`、alpha
representative上限8、RGB上限1、global上限16、controller上限110,000 bytesである。

### Investigations3-6 and fixed CUDA Reference boundary

Investigation3-5は残る6件のinput、actual、旧JavaScript double expected、f32演算境界を切り分けた。
任意CUDA GPU、CUDA version、driver、compiler、PyTorch kernel、`__expf`実装をすべて包含するportable
CUDA envelopeは保証仕様が不足するためacceptance requirementにしない。比較対象のCUDA Referenceは、
canonical `4dgs310`環境、render-state manifest、asset / SPL4 identity、camera、time、range、生成済み
artifactで固定する。CUDA Reference／PNG比較用Pythonの正本は
`/home/demo/miniconda3/envs/4dgs310/bin/python`である。portability contractは、この再現可能なfixed
CUDA baselineに対するWebGPU / WGSL runtime側へ適用する。

Investigation6はactual GPU値から閾値を逆算せず、W3C WGSLのf32 accuracy、rounding、reassociation、
fusion、subnormal規則をoutward intervalとしてcanonical range全524,288 recordsへ伝播した。eligibleは
21,818 recordsで、nonfinite、subnormal、guard-dependent、eligibility threshold不確定はいずれも0。
最大alpha absolute envelopeは`0.000005513429641723633`（srcIndex `817431`）、最大ULP envelopeは
665 ULP（srcIndex `834848`）だった。tolerance `1e-5`を超えるrecordは0 / 21,818、安全余裕は
`0.000004486570358276368`である。既知6件のactualは全件interval内で、f32 central oracleとの差は
0または1 ULPだった。partition size 65,536、131,072、70,000で結果は不変である。

このintervalはWGSL仕様を安全側へ伝播した保守的外包であり、current GPUの実測誤差や許容結果の
tight supremumではない。結果は固定rangeだけに対する
`candidate-1-ready-under-fixed-cuda-reference`であり、全3,231,588 recordsへの一般化ではない。

### Accepted Impl1 Fix2 browser evidence

Impl1 Fix2のcanonical browser artifactは
`/home/demo/work/json/phase3_step122_impl1_fix2_000151_v13_population_semantic_comparison.json`
（SHA-256 `e4dd6c271603cc1a1436ac9010daf09e468c3b5e5950ff2f86e3f754141554ae`）である。
controller / orchestration decisionは`mismatch`、blocked reasonsは空で、8 / 8 chunks、524,288
processed / unique records、missing 0、invalid stage evidence 0、coverage completeである。upstream
13 stageのsemantic residualは0である。

`productionTileInputAlpha`は21,818 eligible recordsについて0 records / 0 components mismatch、
最大絶対誤差`2.682209014892578e-7`、classification `match`で、expected provenanceは
`phase3-production-tile-input-alpha-f32-central-v1`である。`productionTileInputRgb`は21,012 records /
47,469 components mismatch、最大絶対誤差`0.9877071223567659`で、最初のsemantic / downstream
mismatchである。ユーザーの実browser目視は正常だった。この受入はStep122、PNG parity、Acceptance
Level 4の完了を意味しない。

### Step122 Investigation7: independent RGB problems

Investigation7は固定range全524,288 recordsをread-only replayし、現行production式がartifactのRGB
aggregateとsrcIndex 659525のrepresentativeを再現することを確認した。原因分類3は
「productionとexpected oracleの双方に独立した問題がある」である。

expected oracleはcoefficient-major RGB triplet、`sh[0]`から`sh[8]`、original-position camera
direction、lower-only clampを使用する点ではCUDAと一致する。一方、degree-2 C2の`sh[5]` yz項と
`sh[7]` xz項を正符号としており、CUDAの`[+, -, +, -, +]`と異なる。現行oracleとcanonical oracleは
21,071 records / 48,691 components、最大`0.1586197858`異なる。JS doubleとsource-order f32 replayの
最大差は約`3.36e-7`で、tolerance `1e-5`におけるmismatchは0である。

production evaluatorは`clamp(f_dc + 0.5, 0, 1)`を使用する。CUDA spatial degree-2 contractに必要な
`SH_C0`、degree-1の3項、degree-2の5項、`f_rest`、original-position camera directionがなく、CUDAに
ないupper clampがある。actual RGBはnative production tile-input値をobserverが加工せず保存したもので、
observer差ではない。expected generationはactualへ依存せず、production calculationもdiagnostic
readbackへ依存しない。

Investigation7時点では、expected符号だけをCUDAへ直した場合、現行production actualとの差は
21,030 records / 47,529 components、最大`0.9841542530`、最初はsrcIndex 659525 / Rになると
予測した。これはoracleを正本へ同期した結果であり、productionの悪化を意味しないという受入境界だった。

### Accepted Impl1 Fix3 expected-only browser evidence

Impl1 Fix3はcomparison expected oracleのdegree-2 C2符号だけをcanonical CUDAの
`[+, -, +, -, +]`へ同期し、`sh[5]` yz項と`sh[7]` xz項を負符号へ修正した。single-chunk focused
smokeは、非零のXYZ方向を使うone-hot fixtureで`sh[0]`から`sh[8]`までのcoefficient-major RGB
tripletと各basisの数値結果を固定した。output schema / provenance vocabulary、expected / actual
独立性、production sourceは変更していない。

canonical browser artifactは
`/home/demo/work/json/phase3_step122_impl1_fix3_000151_v13_population_semantic_comparison.json`
（66,699 bytes、compact JSON 44,305 bytes、SHA-256
`af8056194704fe15cf48de08a042c0221f971f2d960c352b6fea280c8176f639`）である。controller /
orchestration decisionは意図どおり`mismatch`、blocked reasonsは空で、controller resultはboundedかつ
JSON serializableである。fresh diagnostic deviceは`ready`で取得され、cleanupは`destroyed` /
completedである。production deviceはinputとして受け取られず使用もされていない。expected生成は
actualへ依存せず、production calculationもdiagnostic readbackへ依存しない。

requested range `[524288, 1048576)`の8 / 8 chunks、524,288 processed / unique srcIndexを完了し、
first / last srcIndexは524,288 / 1,048,575である。missing、extra、duplicate、out-of-range、order
mismatch、gap、overlapはすべて0で、coverage completeである。全15 stageのmissing / invalid countは
0、upstream 13 stageのsemantic residualは0 records / 0 componentsである。既知の
`webgpuInclusivePixelBounds` raw差4件は`precision-aligned`でsemantic residual 0を維持する。

`productionTileInputAlpha`は21,818 recordsを比較し、mismatch / semantic residualともに0 records /
0 components、最大絶対誤差`2.682209014892578e-7`、tolerance `1e-5`、classification `match`である。
`productionTileInputRgb`は21,818 records / 65,454 componentsを比較し、21,030 records / 47,529
componentsのmismatch / semantic residual、最大絶対誤差`0.9841542530436316`、classification
`mismatch`である。最初はsrcIndex 659525のRで、expected `0.048680115709618554`、actual `0`、
absolute error `0.048680115709618554`である。first semantic / downstream mismatchは引き続き
`productionTileInputRgb`である。Fix2の21,012 / 47,469と最大`0.9877071223567659`はhistorical
baseline、Fix3の21,030 / 47,529がcurrent accepted baselineであり、この変化はproduction悪化ではない。

ユーザーの実browser目視は「見た目に支障なし」で、expected-only変更として期待どおりだった。
Fix3ではPNGを保存していないため、PNG identity、fixed-condition visual parity、production RGB parity、
Step122またはAcceptance Level 4の完了を意味しない。

### Step122 Investigation8 and completed Impl1 Fix4 validity separation

Investigation8時点のdiagnostic comparison consumerはnative tile-inputの`colorAlpha`を共有
`colorAlphaValid`で判定し、RGB全成分へfiniteかつ`0 <= value <= 1`、alphaへ`0 < alpha <= 1`を
同時に要求していた。canonical CUDA degree-2 spatial SHはlower-only clampで正当なRGB > 1を生成し得る
ため、当時のconsumerはRGB evidenceだけでなく正常alphaまでinvalidにしていた。この記述はFix4前の
historical defectであり、現在の実装状態ではない。

Impl1 Fix4は`demo/js/webgpu_population_aligned_semantic_comparison.js`で共有predicateを除去した。
`productionTileInputRgb`は3成分すべてfiniteかつ`>= 0`、上限なしでvalidとなる。RGB > 1は通常の
comparison対象で、expectedと一致すればmatch、toleranceを超えればmismatchになる。negativeまたは
nonfinite RGBはRGB stageだけをinvalidとしてfail closedにし、数値error / mismatch aggregateへ混入しない。
`productionTileInputAlpha`はRGBと独立してfiniteかつ`0 < alpha <= 1`を要求する。invalid RGBはalphaを、
invalid alphaはRGBを無効化しない。

変更はcomparison consumerと
`tools/smoke_step121_impl1_population_aligned_single_chunk.mjs`の2ファイルだけである。focused fixtureは、
RGB `[1.25, 0.5, 0.75]`のmatch、expected 1.25 / actual 1.0のvalid mismatch、negative / nonfinite
RGBのRGB-only invalid、alpha 1.25のalpha-only invalidを固定した。negative / nonfinite RGBではRGBが
`blocked-incomplete-evidence`、invalid 1、mismatch 0、max error nullとなる一方、alphaはvalid /
compared 1、classification `match`を維持する。invalid alphaでもRGBは同じくvalid / compared 1、
classification `match`を維持する。

single-chunk smokeは52 casesすべて成功した。変更JS / MJS syntax check、eight-chunk orchestration、
controller、alpha f32 central oracleを含むsingle-chunk回帰、`npm run build`、`git diff --check`、
trailing-whitespace確認も成功した。schema、provenance、stage名 / 順序 / tolerance、first mismatch、
bounded representative、公開return shapeは不変であり、production、observer、orchestrator、controller、
common comparison contract、capture、Summaryは変更していない。したがってFix4は実装・自動検証完了だが、
production RGB semantic変更またはbrowser acceptanceではない。

Fix4完了時点のproductionはRGBを`[0,1]`へclampし、Fix4単独ではactual RGB > 1 branchをbrowserで
生成できなかった。この限定理由によりstandalone browser gateは省略したが、一般のdiagnostic consumer変更へ
browser不要を拡張しない。後続Impl3の15-stage browser gateは実施済みで、更新後production RGBとalphaの
独立evidenceを0 mismatchで確認した。

### Implemented Impl3 RGB contract and fixed-range browser semantic acceptance

Step122 Impl3はproduction evaluatorへdegree-2 spatial SHを実装した。固定CUDA契約は、
`sh[0] = f_dc`、`sh[1..8] = f_rest[0..23]`の
coefficient-major RGB triplet、`SH_C0`、degree-1の3項、degree-2の5項、C2符号
`[+, -, +, -, +]`、original Gaussian positionからcamera world positionへのdirection、最後の`+0.5`、
lower-only clampである。conditional / temporally shifted positionとupper clampは使用しない。

Impl3はversioned common candidate-attribute layoutを正本とし、storage bindingを追加せず
既存binding 4を、`vec0 = (f_dc.rgb, meanScale)`、`vec1 = (scaleXYZ, sourceCode)`の既存配置を維持した
8 vec4 / 32 floats / 128 bytes per recordへ拡張する。
後続6 vec4へ`f_rest[0..23]`を連続packingするため、`f_rest`部分は96 bytes、layout全体は128 bytesで
あり、両者を混同しない。`renderAttributes`、native tile input、raster companionの既存strideは変更しない。
original xyzはbinding 0、camera world positionは既存projection / view contractから再構築する。
layout versionは`phase3-step122-production-candidate-attribute-input-layout-v1`、Gaussian attribute
evaluation contractは`phase3-step122-webgpu-gaussian-attribute-evaluation-contract-v2`である。
spatial degree 3以上とtemporal SHはdeferredで、`fullGaussianAttributeEvaluationInWgsl`はfalseを維持する。

Impl3は`activeShDegree === 2`だけを受理し、`fdcDim >= 3`、`frestDim >= 24`、typed-array長、全係数finite、
全srcIndex範囲、非負整数の`activeShDegreeT`をdispatch前に検査する。fallback zero、部分係数、degree downgradeは禁止し、unsupported
inputはbuffer allocation前にfail closedとする。`f_rest`部分だけなら65,536 / 524,288 /
3,231,588 recordsで6 MiB / 48 MiB / 310,232,448 bytes（約295.86 MiB）である。candidate layout全体は65,536 recordsで8 MiB、固定
524,288 recordsで64 MiB、全3,231,588 recordsで413,643,264 bytes（約394.48 MiB）になる。現行
fixed-range workset readinessは256 bytes / recordのcapacity契約を満たすdevice limitを前提にするため
固定rangeの64 MiBはその境界内だが、diagnostic pathはworkset ownerを通らない。共通layout builderが
実byte lengthを`maxStorageBufferBindingSize`と`maxBufferSize`へ照合し、allocation前にfail closedする。
production storage binding数8と`maxStorageBuffersPerShaderStage >= 8`を維持する。

productionではcandidate inputをsubmit完了後に破棄し、state / render / footprint出力だけをtile input /
compositorまで保持する。diagnosticでは入力・出力・readbackをcall-scopedで破棄する既存resource ownershipを
維持する。production計算はdiagnostic readbackへ依存しない。今回のbrowser bundleはproduction layoutと
device-limit preflightを直接serializeしていないため、実browser device-limit値はinconclusiveである。
約394.48 MiBのfull-scene単一bindingを前提にせず、全45 `f_rest` floats、Step / camera / frame / time /
srcIndex固有分岐も追加しない。

production compositorに残るper-splat RGBの`[0,1]` clamp、sample alphaの`0.98` clamp、`rgba8unorm`
量子化、ordered compositing / final RGBはImpl3とは別の下流責務である。Impl3はrecord-local
`productionTileInputRgb` parityだけを閉じ、これらを変更していない。

Impl3のbrowser acceptance bundleは
`/home/demo/work/json/phase3_step122_impl3_000151_v13_browser_acceptance.json`
（55,471 bytes、SHA-256
`3dd4706918191c46727dbf54d68c201524a6e28e8f690bed9cc24ce990282e4b`）である。固定条件はsource range
`[524288, 1048576)`、camera `000151_v13`、frame 151、view 13、time 23.2、1280 x 720、black
background、top-left / y-downである。ユーザーの実browser目視は「見た目に変化なし、支障なし」だった。

controller / orchestration decisionは`match`、blocked reasonsは空で、fresh diagnostic device acquisitionは
`ready`、cleanupは`destroyed`かつcompletedである。8 / 8 chunks、524,288 processed / unique records、
coverage completeで、missing、extra、duplicate、out-of-range、order mismatch、gap、overlapはすべて0である。
全15 stageにmissing / invalid evidenceはなく、upstream 13-stage semantic residualは0である。
`productionTileInputAlpha`は21,818 recordsを比較してmismatch 0 records / 0 components、最大絶対誤差
`2.682209014892578e-7`、tolerance `1e-5`、classification `match`である。
`productionTileInputRgb`は21,818 records / 65,454 componentsを比較してmismatch / semantic residualとも
0 records / 0 components、最大絶対誤差`3.3570440627350706e-7`、tolerance `1e-5`、classification
`match`である。first semantic / downstream mismatchはいずれもnullである。これによりImpl3の固定
524,288-record browser semantic gateはacceptedとする。

Console側の集約`accepted:false`はsemantic comparison failureではない。capture commandが
`getLastRenderResult()`のWebGPU-exclusive lifecycle wrapperへGaussian attribute contractとcandidate layoutの
direct publicationを期待した一方、そのwrapperは`webgpu-exclusive-frame-lifecycle-pending`としてWebGPUが
Viewer canvas lifecycleを所有しWebGL2 frameを抑止する正常境界だけを公開した。このbundleでは
`gaussianAttributeContractVersion`、`evaluationMode`、`candidateAttributeInputLayout`がnullであるため、
direct serialized production-layout evidenceはinconclusiveである。`nativeProductionFrameDataPathReady`はtrueで、
exact layoutの根拠は現行source、focused smoke、自動検証、およびreadyなproduction data pathである。
確認専用にcapture / Viewerへlayout publicationを追加するFixは不要であり、artifactがlayoutを直接証明したとは
扱わない。

### Step122 Validation2 post-Impl3 fresh PNG baseline

Validation2はsource range `[524288, 1048576)`、524,288 records、camera `000151_v13`、frame 151、
view 13、time 23.2、1280 x 720、black background、top-left / y-down、WebGPU production、fixed
CUDA Reference、RGB 3-channelの固定条件で、Impl3後のfresh production PNGを比較した。ユーザーの
実browser目視はnonblankで表示に問題なく、明らかなruntime failureはなかった。

capture command contractは`ready`、file checkは`OK`で、required filesはすべて存在し、JSONはすべて
validである。PNG statusは`success`、PNGは1280 x 720 RGBA、nonblankで、SHA-256は
`9fbacdaa328489494e44e87f8cb3e29d1ed435438174cd53684fa4c340f6793f`、RGB nonblack pixel countは
153,916である。capture freshnessはknown、stale detectionはfalseで、presented frameとrequested stateの
双方に一致する。production capture expectationとruntime healthはreadyで、WebGPU validation error、
Invalid CommandBuffer、queue submit failure、device lostはない。required / written / scattered / sorted /
composited reference countsはすべて229,328である。generic visible-record dry-runはstatus `ok`のcapture
health補助証拠であり、production 524,288-record semantic controllerまたはImpl3 15-stage gateの再実行証拠
ではない。

current canonical comparison artifactは
`/home/demo/work/json/phase3_step122_validation2_000151_v13_fixed_visible_comparison.json`である。
comparison conditionはready、classificationは`comparison-ready-difference-unclassified`で、CUDA PNG
SHA-256は`fc0cc07de5f708300e6971fcb35803fe9d9dd3bbf4643f86a677e31f540bcee9`、WebGPU PNG
SHA-256は上記`9fbacdaa...f6793f`、same SHA-256はfalse、same sizeはtrueである。CUDA / WebGPU
nonblack pixelsは131,093 / 153,916。MAEは`6.42220630787037`、RMSEは`27.03804631164564`、
maximum absolute errorは254、any-RGB-channel different pixelsは153,894、ratioは
`0.16698567708333334`である。normal MAE `6.42220630787037`はvertical-flip MAE
`14.722511574074074`より小さく、lower-error orientationは`normal-webgpu-png`である。上下反転を
残差原因として扱わない。

Validation1のMAE `7.347297815393518`、RMSE `29.717332263813546`、maximum error 255、different
pixels 152,988、ratio `0.16600260416666668`、WebGPU nonblack pixels 152,737に対し、Validation2は
MAE `-0.9250915075231481`（約12.6%改善）、RMSE `-2.6792859521679055`（約9.0%改善）、maximum
error `-1`である。一方、different pixelsは`+906`、ratioは`+0.0009830729166666607`、WebGPU
nonblack pixelsは`+1,179`である。Impl3 degree-2 spatial SHはvisual error magnitudeを明確に改善したが、
差分pixel populationを減らしておらず、exact parityまたは「ほぼ一致」を意味しない。

このPNG差は、WebGPU actualとcurrent expected oracleの固定524,288-record 15-stage internal matchを
否定しない。Validation2時点では差を15-stageより下流と仮置きし、Investigation9でproductionとCUDAの
tile-reference population / countを最初に確認する計画だった。後続Investigation10は、その前提より上流の
CUDA camera-to-rasterizer handoffでscreen / footprint contractが分裂していることを確定した。現在の
Investigation10の原因分類と当時の完了境界はSection 22、freeze判断の履歴はSection 23、現在の限定範囲と依存順は[§24](#step122-adopted-range)を正本とする。

CUDA manifestはtemporal SH degree 0を記録する一方、checkpoint restore後のruntime active temporal
degreeは2である。ただしCUDA temporal SH処理はspatial degree > 2の内側にあり、今回のspatial degree 2
ではtemporal coefficientの寄与は0で、このprovenance gapは今回のRGB分類を覆さない。
`convert_SHs_python=false`と`compute_cov3D_python=false`はcall pathから確定したが、manifestは両最終値を
直接保存していない。manifestのCUDA revisionは`b8712f36c68140dd105f4f022b02fed4466bcabb`、render時
repositoryはdirtyであり、現在のclean checkout `7663366f823b0beea9cedf76013840f20f7cd563`をrender時の
完全source identityとして扱わない。committed `auxiliary.h`のC2負符号との一致は補助根拠であり、
dirty patchの完全保存を意味しない。spatial degree > 2、temporal SH、CUDA再生成、full-scene一般化を
受け入れる前にこのprovenance gapを解消する必要がある。

### Validation2時点のremaining gates and dependency order

次はValidation2時点の履歴的な依存順であり、現在順は[§24](#step122-adopted-range)を正本とする。

1. **完了済み**: Step122 Impl1 Fix3でexpected oracleのC2符号だけをCUDA正本へ同期する。
2. **完了済み**: production sourceを変更せず、Fix3の15-stage browser comparisonで固定524,288件のcorrected baselineを独立して受け入れる。
3. **完了済み**: Step122 Investigation8でdiagnostic RGB / alpha validityの独立不具合を分類する。
4. **完了済み**: Step122 Impl1 Fix4でvalidityを分離し、52-case focused smokeと関連回帰を完了する。Fix4の非干渉はImpl3 browser gateで確認する。
5. **完了済み**: Step122 Impl3でproduction degree-2 spatial SHをversioned candidate-aligned resource contractへ実装し、自動検証を完了する。
6. **完了済み**: Impl3の15-stage browser comparisonでproduction RGB / alpha semantic residual 0、完全coverage、fresh diagnostic-device lifecycleを確認する。
7. **完了済み**: Step122 Validation2でpost-Impl3 fresh fixed-condition PNGを同じCUDA Referenceと比較し、MAE / RMSE改善と残る未分類差を記録する。
8. **当時の次候補（Investigation10により保留）**: productionとCUDAのtile-reference population / countを比較し、一致した場合だけdepth key / sort、per-tile ordered reference list、compositor accumulation、final RGB / PNG encodingへ順に進む。
9. 固定rangeとは独立して、全3,231,588 recordsをsilent omissionなく処理するmatched full-scene gateを完了する。

Fix3 expected-only gateはalpha 0 / 0、upstream 13-stage semantic residual 0、RGB 21,030 records /
47,529 components、最大`0.9841542530436316`、最初はsrcIndex 659525 / Rとしてacceptedになった。
Impl3 gateはproduction sourceをdegree-2 spatial SHへ変更した後、alpha / RGBとも0 mismatch、first semantic /
downstream mismatch nullとしてacceptedになった。Validation2はImpl3後のfresh PNGを比較し、MAE / RMSEを
改善したが、classificationは`comparison-ready-difference-unclassified`のままである。

次は未達であり、Step122やAcceptance Level 4の完了を主張しない。加えて、Investigation10により
CUDA-direct camera clamp / Jacobian / screen covariance / conic / radius / tile parityの再検証が先行gateとなった。

- fixed-condition PNG visual parity、opacity / SH / color全体のparity
- tile-reference populationの最終定量確認、depth key / sort、ordered per-tile reference listのparity
- compositor accumulationとfinal RGB parity
- Acceptance Level 4
- 全3,231,588 recordsのmatched full-scene correctness
- interactive camera / time acceptance
- performance / scalability、LOD / streaming、final production acceptance

## 22. Step122 Investigation10 CUDA Reference Camera/Raster Contract Reclassification

このSectionは、Step121 / Step122の既存実装・browser evidenceを取り消さず、13 / 15-stage gateの
CUDA-direct scopeとValidation2の位置付けを限定した当時の正本である。現行限定契約は[§24](#step122-adopted-range)を参照する。Investigation10はsourceと既存
artifactだけをread-onlyで照合し、production、CUDA、tool、test、artifactを変更していない。

### Source and artifact lineage

canonical CUDA Referenceは次の固定条件を持つ。

- output directory:
  `/home/demo/work/outputs/sph_scene_4dgs/cuda_reference_step119_impl7_population_0524288_1048576/iter_012000`
- run id: `cuda-reference-000151_v13-20260819T042655Z-80be91a3`
- source range: `[524288, 1048576)`、524,288 records
- camera `000151_v13`、frame 151、view 13、time 23.2、1280 x 720
- manifest camera publication: `fx = fy = 1777.7777777777778`、`tanFovX = 0.36`、
  `tanFovY = 0.2025`、positive FoV

CUDA source lineageでは、`scene/dataset_readers.py`がintrinsics cameraへ有効な`fl_x/fl_y/cx/cy`と
`FoVx = FoVy = -1.0`を設定する。`scene/cameras.py`は`cx > 0`の場合にfocal intrinsicsからfull
projectionを構築する。一方、`gaussian_renderer/__init__.py`はcamera種別を分けず
`tan(FoV / 2)`をrasterizer settingsへ渡し、`rasterizer_impl.cu`はそのtanFovからfocalを再計算する。
`forward.cu::computeCov2D`は同じtanFovでcamera-space x/yをclampし、そのfocalでJacobianを構築する。

この実行でfootprint側へ実際に渡った値は、`tanFovX = tanFovY = -0.5463024974`、
`focalX = -1171.512085`、`focalY = -658.975586`である。manifest builderは`FoV <= 0`を
`fl_x/fl_y`からpositive effective intrinsicsへ正規化して公開したため、canonical artifactは次の
split contractを持つ。

- projected screen center: valid `fl_x/fl_y/cx/cy`を使うfull projection
- footprint clamp / Jacobian / covariance / radius: `FoV=-1` sentinel由来のnegative tanFov / focal
- manifest publication: positive effective focal / tanFov / FoV

### Canonical-eight comparison

canonical srcIndexは
`658947, 771007, 788034, 826401, 835183, 852955, 863505, 906711`である。
CUDA direct evidenceとcurrent expected replayのstage結果は次のとおりである。

| stage | canonical-eight result |
| --- | --- |
| conditional world covariance | 8 / 8 match |
| camera-space position, unclamped | 8 / 8 match |
| camera depth | 8 / 8 match |
| camera-space covariance | 8 / 8 match |
| projected screen center | 8 / 8 match |
| camera-space position, clamped | 8 / 8 mismatch |
| projection Jacobian | 8 / 8 mismatch |
| screen covariance | 8 / 8 mismatch |
| conic | 8 / 8 mismatch |
| radius | 8 / 8 mismatch |
| tile rect | 6 / 8 mismatch |
| `tilesTouched` | 6 / 8 mismatch |

source-levelで最初に異なるのはcamera-space clampである。srcIndex 658947のclamped xはCUDA
`-60.285377502441406`、current expected `14.475767772032562`、absolute error
`74.76114527447396`である。現行15-stage vocabularyで最初に公開される不一致は同recordの
projection Jacobian `j00`で、CUDA `-13.801024436950684`、current expected
`20.943151606426603`、absolute error `34.74417604337729`である。差は

`camera clamp -> Jacobian -> screen covariance -> determinant/conic -> radius -> tile rect -> tilesTouched`

の順で伝播する。CUDA directの`tilesTouched`は`[4,6,16,30,4,6,2,6]`、current expectedは
`[4,16,25,49,4,12,4,12]`である。

### Cause classification and completion boundary

原因分類は`mixed-divergence`である。CUDA executionはraw `FoV=-1` sentinelをfootprint
rasterizerへ流し、manifest publicationは同じcameraをpositive effective intrinsicsとして公開する。
WebGPU expected / productionは公開されたpositive projection contractを使って相互に一致する。この差は
単なるf32 precision differenceでも、WebGPU productionだけの不具合でもない。

Step121では、single-chunk producer、eight-chunk orchestrator、one-shot controller、524,288-record
coverage、fresh diagnostic-device分離、bounded evidence、およびWebGPU actual対current expectedの
13-stage internal matchを完了済みとして維持する。Step122でもdiagnostic Fix群、central alpha f32
oracle、degree-2 spatial SH production、WebGPU actual対current expectedのalpha / RGB match、完全coverage、
device分離、およびValidation2の実測値を維持する。ただし両Stepの13 / 15-stage matchをCUDA-direct
camera clamp、Jacobian、screen covariance、conic、radius、tile bounds、tile-reference parityの証明には
使わない。coherent CUDA Referenceに対するscreen / raster parityは再検証待ちである。Step122 overall、
fixed PNG parity、Acceptance Level 4、full-scene correctnessは未完了である。

### Validation2 historical measurement

Validation2は実行済みであり、artifactを無効または未実行として扱わない。比較値はMAE
`6.42220630787037`、RMSE `27.03804631164564`、maximum absolute error 254、different pixels
153,894、different pixel ratio `0.16698567708333334`、WebGPU production reference count 229,328である。
これは当時実際に生成されたCUDA PNGとWebGPU PNGのhistorical measurementとして有効だが、CUDA側の
camera / raster intrinsicsがsplitしていたため、coherent camera/raster contractとの最終parity baselineでは
ない。修正後のCUDA Referenceで再比較する必要がある。

### Investigation10-time dependency order, superseded by Investigation11

The following list is retained as the historical Investigation10 disposition. It was superseded before implementation by the corrected-baseline decision in Section 23.

1. **完了済み**: Investigation10の原因・完了境界・依存順を正本文書へ同期する。
2. **historical candidate, not executed and no longer current**: intrinsics cameraのCUDA Reference camera-to-rasterizer handoffを修正する。
3. intrinsics cameraとlegacy FoV-only cameraをfocused testで検証する。
4. 実装報告を相談役がreviewする。
5. `/home/demo/miniconda3/envs/4dgs310/bin/python`を使い、既存outputを削除・上書きせず、新しいdirectoryへCUDA Referenceを生成する。
6. canonical eightのcamera clamp、Jacobian、screen covariance、conic、radius、tile rect、`tilesTouched`を再比較する。
7. canonical eightがreadyの場合だけ、固定524,288件のsemantic、tile-reference、PNG比較へ進む。
8. coherent Reference確立後、CUDA `num_rendered`とtile-reference population evidenceのpublicationを別責務として再検討する。
9. fixed-range downstream parity後、全3,231,588件をsilent omissionなく処理するmatched full-scene gateへ進む。

次候補ではintrinsics cameraのraw sentinelをrasterizer settingとして使用せず、`fl_x/fl_y`、width、heightから
effective tanFov / focalを一意に構築し、full projectionとfootprint rasterizerが同じeffective intrinsicsを
共有する必要がある。legacy FoV-only pathは維持し、manifestはraw camera inputと実際にrasterizerへ渡した
effective settingsを区別して保存する。これは設計境界の記録であり、実装方法、変更file、helper配置、
schema変更を認可または固定しない。

`num_rendered`総数だけではper-record `tilesTouched`や`(tile, Gaussian)` reference populationの一致を
証明できないため、camera handoffより先にpublicationへ進まない。direct evidenceのprovenanceには、JSON内
`artifact.sha256`の`5ec5a0af...`が最終bytesではなくpre-enrichment hashである一方、実file SHA-256は
`cbde9927bb625c228b0a119b1784a24b55c6592f43faf04c78e96828e6c6e2f5`である留保がある。また、現行
`ndc` fieldは実際には`T = W * J`の先頭成分、`clip` fieldは
`[focalX, focalY, tanFovX, tanFovY]`である。これらのrenameやfinal-bytes hash publicationはcamera
handoffの直接原因と分離し、必要性とschema影響を別責務として判断する。

## 23. Step122 Investigation11 Corrected-Baseline Freeze and Retraining Track

この節の原因・legacy証拠・依存順は履歴として維持する。採用baselineと現在の限定作業条件は
[§24](#corrected-b-handoff)に更新した。限定接続の機能と今回bundleのGate D入力受入れは承認済みだが、
Viewer全般のfreezeは維持し、以後のsource作業には別途明示認可を必要とする。

### Investigation10からInvestigation11への時系列と判断

Investigation10は、intrinsics cameraのfull projectionが正の`fl_x/fl_y/cx/cy`を使用する一方、
legacy CUDA footprint rasterizerがraw `FoVx = FoVy = -1` sentinelからnegative tanFov / focalを
構築していたsplit contractを確定した。Investigation11はtraining sourceと保存artifactのlineageを
追加確認した。既存artifactだけでは、各training iterationで実行されたrenderer bytesとruntime
settingsを暗号学的に一意に証明できないため、formal classificationは
`D: training-provenance-insufficient`である。ただし、legacy forkのsource、training output時刻、
checkpoint/config/camera identities、およびtraining loopが同じrenderer outputをloss、gradient、
visibility、radii、densification、clone/split/pruneへ使用する構造は、legacy checkpointがhistorical
negative footprint semanticsの影響下で最適化されたことを強く示す。

このためユーザーは、historical negative-sentinel semanticsをViewerへ互換実装する案を採用せず、
shared 4DGS rendererのcamera handoffを修正し、corrected rendererで初期状態から再学習する
corrected-baseline trackを選択した。ViewerはStep122途中で凍結する。この節は判断と依存順を記録する
ものであり、camera handoff Fix、diagnostic render、training、export、CUDA Reference生成、または
Viewerの新しいFixを開始・認可しない。

### Immutable legacy historical baseline

Legacy repository identityは次のとおりである。

- CUDA/training fork: `misshiki2-arch/4d-gaussian-splatting-sph`
- legacy CUDA/training HEAD: `7663366f823b0beea9cedf76013840f20f7cd563`
- official upstream base: `63725f21d4adc29669e565ae10e6b3ad6e0d1250`
- Viewer branch: `phase3-webgpu-compute-prototype`
- Viewer HEAD: `c137ae42abbd703994f26ac2c2326d2349021654`

Legacy dataset identityは次のとおりである。

- `transforms_train.json`: SHA-256
  `6c29326bc590774b534f0d334e5fd03f841101cfb23dced5dd18bcc2a13a6068`、5,146 frames
- `transforms_test.json`: SHA-256
  `c8e3ab9e45fa2e80d885a4610a78c77b8c813cda45c6a1b63c6ca5509e9c81fa`、166 frames
- `eval=False` combined camera count: 5,312
- camera intrinsics: `fl_x = fl_y = 1777.7777777777778`、`cx = 640`、`cy = 360`、
  1280 x 720

Legacy training output `/home/demo/work/outputs/sph_scene_4dgs`は次のidentityを持つ。

- `cfg_args`: SHA-256
  `7cbfc1a967be13bca1709bd74e475b73283d0babf5f27fd9c515f9fff9be5499`
- `cameras.json`: SHA-256
  `98193b7ae6b8c0da4b36b757b243c1492edae98cbe937173f5c265a41ee282a3`
- `chkpnt_best.pth`: SHA-256
  `bd44500c3474ef67cd4fe44f26a2c83b6953e30315d07220769002b61b74dcb4`、
  2,572,356,878 bytes、iteration 12,000、3,231,588 records、
  mtime 2026-03-27 13:30:15 JST

このcheckpoint、既存SPL4、CUDA Reference、Step119-122 JSON/PNG、およびValidation2 metricsは
legacy historical baselineとして保存する。削除、rename、move、上書き、またはcorrected output先としての
再利用は禁止する。Validation2のMAE `6.42220630787037`、RMSE `27.03804631164564`、maximum
absolute error 254、153,894 different pixels、ratio `0.16698567708333334`、production reference
count 229,328は実行済みhistorical measurementであるが、corrected baseline acceptanceへは継承しない。

### Confirmed camera handoff defect and corrected contract

Intrinsics camera inputは有効な`fl_x/fl_y/cx/cy`とraw sentinel `FoVx = FoVy = -1`を持つ。
Full projectionはpositive focal intrinsicsを使用する一方、legacy rendererはcamera modeを区別せず
`tan(FoV / 2)`をrasterizerへ渡した。このためlegacy executionは
`tanFovX = tanFovY = -0.5463024974`、`focalX = -1171.512085`、
`focalY = -658.975586`を使用した。Corrected intrinsics contractは
`tanFovX = 0.36`、`tanFovY = 0.2025`、
`focalX = focalY = 1777.7777777777778`である。Camera-space clampからJacobian、screen
covariance、conic、radius、tile bounds、`tilesTouched`までがこの差の影響を受ける。

Checkpointとrenderer semanticsは独立ではない。RendererのRGB/alpha outputはlossとbackward
gradientを決め、visibility/radiiはdensification statisticsとclone/split/pruneを決める。したがって
corrected rendererを正式baselineにする場合、legacy checkpointのcorrected-renderer renderは診断比較に
限定し、正式checkpointは初期状態からのretrainingで生成する。

### Viewer freeze boundary

凍結中も次の完了成果を維持する。

- Step118 native WebGPU production canvas presentationとresident workset/range infrastructure
- Step120 conditional 4D covariance
- Step121 single-chunk producer、sequential eight-chunk orchestrator、fresh diagnostic-device分離、
  bounded comparison
- Step122 central alpha f32 oracle、degree-2 spatial SH、candidate input layout
- Step117以降のgeneration/writer/currentTexture/last-valid ownershipとbrowser/capture/PNG infrastructure

これらは削除または全面失敗扱いにしない。状態は
`infrastructure completed / legacy-baseline acceptance retained / corrected-baseline revalidation pending`
であった。現在の§24の受入れ済み成果と[Step122の限定受入れ](#step122-adopted-range)は別に維持する。
historical CUDA footprintへの適合や旧reference count追跡を再開しない。限定設計外の新しいFix、tile-reference、sort/compositor、
full-scene、performance、LODは引き続き凍結し、限定設計内もsource作業・実行には別認可を要する。

Investigation11当時に定めたViewer凍結解除の依存条件は、corrected handoff implementationのreview、intrinsics cameraとlegacy FoV-only
cameraのfocused validation acceptance、from-scratch retraining完了、新checkpoint/SPL4/corrected CUDA
Reference identityの確定、およびnew population countとfixed-range baselineの設計である。
その後のCorrected側の成果、今回bundleのGate D入力・限定SH0接続、Step122固定範囲の画像・通常ON機能受入れと、全点等の未検証は§24で区別する。

### Corrected retraining dependency order

以下はInvestigation11時点の履歴上の依存順であり、完了済み工程の再実行命令ではない。
現在の採用工程・成果物はCorrected計画書、限定受取作業の順序は§24を参照する。

1. Investigation11の文書同期を完了する。
2. ユーザーがViewer/CUDA repositoryのGit checkpointを作成する。
3. CUDA/training repositoryでcamera intrinsics handoff Fixを一責務として実装する。
4. Intrinsics cameraとlegacy FoV cameraをfocused testで検証する。
5. Manifestへraw camera inputと実際のeffective rasterizer intrinsicsを区別して保存する。
6. Legacy checkpointをcorrected rendererで診断renderする。
7. 診断結果を比較するが、legacy checkpointをcorrected formal checkpointへ昇格しない。
8. 新しい非上書きoutput directoryで初期状態から再学習する。
9. GT、legacy checkpoint + legacy renderer、legacy checkpoint + corrected renderer、new checkpoint +
   corrected rendererを同一条件で比較する。
10. New checkpointからnew SPL4をexportする。
11. Corrected CUDA Referenceを新規directoryへ生成する。
12. New population provenance、record count、camera、timeを確定する。
13. Viewer凍結を解除する。
14. Canonical representative comparisonを行う。
15. New fixed-range semantic comparisonを行う。
16. Tile-reference、sort、compositor、PNG comparisonを行う。
17. New population countを正本とするcorrected full-scene gateを行う。
18. Interactive camera/time、performance、scalability、LODへ進む。

Investigation11時点のRetraining output候補は
`/home/demo/work/outputs/sph_scene_4dgs_corrected_intrinsics_v1`であるが、未作成・未確定であり、
当時は後続命令での確認対象だった。現在の採用出力と3,248,901点は§24の参照先で確定済みである。Legacyの3,231,588件、
fixed range `[524288, 1048576)`、canonical representatives、semantic thresholds、reference count、
PNG metricsを新baselineへ自動継承してはならない。

### Completion boundary after synchronization

以下はInvestigation11同期時点の完了／未完了記録である。現在の採用B・Step20完了を取り消さず、
新たな未達事項は§24で管理する。

Camera handoff defectの原因分類、training dependencyのread-only調査、corrected baselineを選択した
ユーザー判断、Viewer infrastructure、およびlegacy browser/artifact取得は完了済みである。Camera
handoff Fix、focused validation、corrected diagnostic render、from-scratch retraining、new checkpoint、
new SPL4、corrected CUDA Reference、new fixed-range parity、corrected PNG parity、Viewer凍結解除、
Acceptance Level 4、corrected full-scene correctness、interactive/performance/LODは未完了である。

<a id="corrected-b-handoff"></a>
## 24. 採用Bの引渡し・必要SH0接続と限定作業範囲

### 採用・owner・現在地

ユーザーは[Step21詳細設計](../../reports/corrected-4dgs/phase5/step21/step21-design1/step21-design1-design-report.md)と
[相談役レビュー](../../reports/corrected-4dgs/phase5/step21/step21-design1/step21-design1-advisor-review.txt)を採用済みである。
実装・必要Fix・CPU検証およびユーザー実行のValidation3を経て、
[相談役レビュー](../../reports/corrected-4dgs/phase5/step21/step21-validation3/step21-validation3-advisor-review.txt)と
[今回の承認・同期命令](../../reports/corrected-4dgs/phase5/step21/step21-docsync2/step21-docsync2-instruction.txt)に対応する
2026-10-25 JSTのユーザー判断により、Step21機能と今回採用bundleのGate D入力受入れは承認済みである。
文書レビュー・ユーザー研究Git/push・独立remote確認とStep21完了処理は済んでいる。
[進捗訂正記録](../../reports/corrected-4dgs/phase5/step21/step21-progress-correction/step21-progress-correction-report.txt)により、
Corrected全体・Phase5は今回採用範囲で100％・完了とする。旧95％／Phase5 50％はViewer残課題を混入した評価誤りとして訂正し、旧記録自体は保全する。
Viewer全体・Phase3の受入れや一般freeze解除を意味せず、この文書の残課題・使用限界は維持する。
今回の管理訂正文書は以前のpushに含まれるとは扱わず、追加の研究実行やpushを開始条件にしない。
旧レビューのユーザー受入れ待ち、一次JSONのfalse Gate flagsは当時の記録として保全し、現在の判断と分離する。

[Corrected計画書のStep21](../../4d-gaussian-splatting_main/docs/corrected_camera_intrinsics_retraining_plan.md#step21-handoff)
が採用baseline・引渡し成果・Gate/Phase依存を所有し、本節が受取側の契約・現在地・必要SH0接続・未達を所有する。
[Step20完了記録](../../reports/corrected-4dgs/phase4/step20/step20-completion-report.txt)により、機能・Gate C・文書レビュー・
ユーザー研究Git・完了処理は済んでいる。採用B E3 finalのSPL4-v2（採用Bの4D Gaussian総数3,248,901個）、14視点Reference、Gates A–Cは受入れ済みの範囲で維持する。
正式出力・使用限界はCorrected計画書を参照し、旧実行記録のfalse Gate flagsや失敗証跡は書き換えない。
Corrected Phase5/Step21は完了したproject間の引渡し識別であり、ViewerのPhase/Stepを再採番しない。
Correctedの完了根拠は同project計画書の採用範囲、Viewerの後続課題は本節とViewer進捗票が所有する。

### 実受取口とSH契約

既存file I/O・parser・manifest・評価器を再利用し、外部確定記録に結合したbundle照合から
strict parser、検証済みscene context、camera/time/range、production input snapshot、SH評価、
既存描画・captureへ接続する。外部checkerだけの成功を実consumerの機能完了としない。
P0-A3は実payloadの長さ・寸法・属性意味・値を検査し、P0-A4はcheckpoint/population/Reference/
camera/time・外部receipt/resultと実際のscene・frameを結合する。parseする同じbytesを照合し、
誤組合せ・古い由来・誤range・不正payloadをscene公開/dispatch前に拒否する。
pathの存在や任意のverifiedフラグだけを根拠にせず、旧単独SPL4を新bundleの検証済み入力へ昇格させない。

採用Bは最大次数表記3/2、有効空間/時間次数0/0、物理16係数/色である。保存配置と評価対象を分け、
inactive係数を有効化・削減・水増し・再学習しない。SH0はcorrected CUDAの成分別
`max(C0*f_dc + 0.5, 0)`であり、既存SH無効表示の代用や評価段階の独自upper clampを認めない。
方向を使わないSH0のためにlegacy SH2の元mean方向を変更しない。詳細な式・方向・時刻・clamp差は採用設計§2–4を参照する。

次の表と維持条件はPhase 3の受取版を記録する。当時の構成は既存128-byte stagingのSH0/legacy空間SH2共用である。物理16係数はsourceに保全し、
一時GPU packingと同一視しない。既存renderAttributes/tile stride・device-limit検査・cleanup、
production/diagnostic device分離・production readback-noneを維持する。

| 対象 | 構造を読める範囲 | profileとしての受理 | 実評価 | 独立検証済みの範囲 |
|---|---|---|---|---|
| 採用B active0/0・physical16・max3/2 | SPL4-v2 strict検査を実consumerへ接続済み | 外部確定記録と全点bundleの一致を実受取口で確認、今回bundleを受入れ済み | SH0分岐を実装、固定範囲でproduction描画完走 | CPUとValidation3の独立数値・接続確認を受入れ。全点画質・性能の受入れではない |
| legacy空間SH2・historical時間0/2・physical16 | 既存layout/経路を維持 | 明示legacyとして維持。採用Bへ昇格不可 | 元mean方向の既存SH2・128-byte stagingを維持 | focused CPU回帰成功、§21の旧固定範囲の数値証拠を維持。今回SH2の実browser再検証やcorrected高次数・時間SH検証を行ったとはしない |
| 空間SH1/3・時間0 | 係数数が揃えば構造表現可能 | 今回の採用profileでは未対応として拒否 | 今回有効化しない。SH3別layoutも新設しない | 未検証 |
| 空間3・時間SH1/2 | 32/48係数等を持つ別契約が必要 | 現profileでは拒否 | 未対応、黙殺しない | 未検証 |
| 未知次数・係数不足・未対応組合せ | 構造読取りだけでreadyにしない | 拒否 | downgrade/zero補完/fallbackなし | 成功扱いにしない |

### 新populationの選定と受入れ済み限定範囲

[設計証跡](../../reports/corrected-4dgs/phase5/step21/step21-design1/step21-design1-design-evidence.json)の保存radii/visibilityに基づき、
中央時刻・中央方向のview04（train index2588、`images/000118_v16.png`、time16.6）を初回の接続・独立SH数値検証用に選ぶ。
全populationを65,536点ごとに区切り、可視点数最大・同数なら最小startという規則で
`[524288,589824)`（65,536点、可視12,410点、最大radius67）を選び、Validation3でも同条件を使用した。view全体の可視点は39,821である。

| 役割 | 元source index | 保存radius |
|---|---:|---:|
| range先頭／不可視control | 524288 | 0 |
| range末尾 | 589823 | 0 |
| 可視先頭 | 524324 | 10 |
| 可視中央 | 572419 | 8 |
| 可視末尾 | 589817 | 27 |
| 可視最小radius | 529553 | 3 |
| 可視最大radius | 564754 | 67 |

7 unique点の元identityを保持し、sort後のrow番号へ置換しない。上限1を超えるSH0値と可視blackの候補も含む。
この固定範囲で実描画・独立数値確認は成功したが、全視点代表性・正式全点描画baselineの確認ではない。
旧固定範囲やStep20のhead/middle/tail各8192行のbyte照合範囲を描画受入れへ継承しない。
全点SPL4の入力受入れと限定範囲の描画確認を分け、容量都合で正式保存物・点数・必須検査を削減しない。
資源概算・capacity停止境界は採用設計§6を参照する。限定実行の成功を全点容量や絶対peak保証へ拡張しない。

### 限定作業条件・機能受入れ・後続境界

[Implement1](../../reports/corrected-4dgs/phase5/step21/step21-implement1/step21-implement1-report.md)、
[Fix1](../../reports/corrected-4dgs/phase5/step21/step21-fix1/step21-fix1-report.md)、
[Fix2](../../reports/corrected-4dgs/phase5/step21/step21-fix2/step21-fix2-report.md)は実parser/file I/O・由来結合・SH0・
既存SH2回帰、capture結合・描画完了待ち／失敗記録のCPU証拠を所有する。旧失敗を成功へ書き換えず、
必要Fix後のValidation3を受入根拠とする。全3,248,901点と14視点Reference一式のstrict受取・scene/production/capture結合により、
今回bundleのP0-A3/A4を閉じた。一般freezeは継続し、以後のsource作業は別途明示認可を要する。
Step21の受入れだけで旧Step122・Viewer Phase4、sort/compositor改修、全点/操作性能、LOD/streaming、高次数・時間SH有効化へ自動移行しない。
別途承認されたStep122限定設計は[以下の現在地](#step122-adopted-range)に区別する。

### Validation3の実績と証拠境界

[最終入力](../../reports/corrected-4dgs/phase5/step21/step21-validation3/step21-validation3-input.json)、
[一次browser結果](../../json/step21_validation3_000118_v16_browser_result.json)、
[実runtime](../../json/step21_validation3_000118_v16_gpu_candidate_runtime_summary.json)、
[PNG状態](../../json/step21_validation3_000118_v16_png_capture_status.json)、
[数値比較](../../json/step21_validation3_000118_v16_webgpu_visible_record_dryrun_compare.json)および
[レビュー証跡](../../reports/corrected-4dgs/phase5/step21/step21-validation3/step21-validation3-advisor-review-evidence.json)を根拠とする。
Fix2の未実行候補ではなく、実際のValidation3入力への対応である。

- view04、train frame2588、time16.6、1280×720、上記65,536点・7代表点を維持。全6 checks成功、
  failure/captureFailureはnull。実runtime完走、同一要求とgeneration4のproduction／提示／capture結合、
  実PNGの寸法・encoded hash／size一致、nonblank、staleなし、実行エラーなしを確認した。
- coverageは65,536点で欠落・重複等なし。eligibilityは全範囲、RGB等は適用12,410点／非適用53,126点。
  SH0 RGB最大絶対誤差は1.3752027894220475e-7（既存許容1e-5内）、不一致・意味的残差0。
  record/tile関連数値と実描画完走は確認済みであり、後続の画像全体受入れと混同して未検証へ戻さない。
- expectedはSPL4 DCから独立な `max(C0*DC+0.5,0)`。actualはfreshな別diagnostic deviceで同じproduction評価器・
  tile-input経路を実行した結果であり、同じproduction dispatchの直接readbackではない。
  expectedのactual非依存、productionのdiagnostic readback非依存、cleanup成功を確認した。
- pixel boundsの2点に1px差があり、既存分類precision-aligned、semanticResidual=0。
  全項目のbitwise一致ではなく、許容差変更・検査削除もない。active0/0分岐はレビューで確認済みで、
  旧degree-2ラベルを高次数検証済みや未解消失敗と読み替えない。
- ユーザーの実表示所見は「気になる表示異常・赤いエラーはなかった」。
  相談役の保存PNG目視・機械照合とは別の観測として扱う。今回の文書同期では再描画・再検証していない。

| 判定層 | 到達条件と残る境界 |
|---|---|
| Gate D入力受入れ | 今回bundleのP0-A3/A4、strict受理/拒否、新population/selection、camera/time/rangeとcapture identityを2026-10-25 JSTにユーザー受入れ済み |
| Step21の必要SH0接続 | 独立数値・実production描画接続・既存SH2 focused CPU回帰を含め機能受入れ済み。入力readyやnonblankのみの判定ではない |
| 後続Viewer描画acceptance | Step21の入力/SH0成功から画像受入れを推論しない。後続Step122の固定範囲の数値・画像整合／通常ON機能受入れと、全点・対話・性能の未検証を以下で区別する |

Step21受入れ時点で未準備だった同じview/time/rangeのCUDA画像は、後続Step122で生成・保存確認済みである。
全点14 Reference画像を部分populationの画像一致基準にせず、Step21受入れへ追加CUDA生成やcompositor修正を遡及的に要求しない。

<a id="step122-adopted-range"></a>
### Step122採用B固定範囲の限定受入れ・完了（2026-11-02）

[Design1](../../reports/webgpu-4dgs-viewer/phase3/step122/step122-design1/step122-design1-report.md)と
[Design2](../../reports/webgpu-4dgs-viewer/phase3/step122/step122-design2/step122-design2-report.md)、相談役reviewはユーザー承認済みである。
実装・検証・比較と相談役reviewを経て、[先行同期のユーザー承認](../../reports/webgpu-4dgs-viewer/phase3/step122/step122-docsync2/step122-docsync2-instruction.txt)により、
**固定65,536点のvalidation-only数値・画像整合は2026-10-30 JSTに機能受入れ済み**である。
続く[通常ON設計](../../reports/webgpu-4dgs-viewer/phase3/step122/step122-normal-on-design1/step122-normal-on-design1-report.md)の限定実装・取得・保存比較と
[結果review](../../reports/webgpu-4dgs-viewer/phase3/step122/step122-normal-on-cpu-compare-validation1/step122-normal-on-cpu-compare-validation1-advisor-result-review.json)を経て、
[今回の明示承認](../../reports/webgpu-4dgs-viewer/phase3/step122/step122-docsync3/step122-docsync3-instruction.txt)により、
**同じ固定profileの通常ON機能は2026-11-01 JSTにユーザー受入れ済み**となった。
先行報告の未達・review待ち・受入れ推奨は当時の履歴として残し、過去の生結果・Gate flagsは更新しない。
[2026-11-02の完了報告](../../reports/webgpu-4dgs-viewer/phase3/step122/step122-completion1/step122-completion-report.txt)により、
文書review、ユーザーの研究Git/push、独立remote確認と完了処理を終え、**Step122はこの採用範囲で完了済み**である。
以下の測定値・保存根拠は過去実績として保全し、完了に伴う再測定やraw flagsの更新はしない。
一般freezeは維持し、Step123の採用設計と現在地は[§25](#step123-interactive-scope)へ分離する。Phase4開始や全般的な実行認可ではない。
本節が範囲・成果・証拠・残課題・次の判断を、[backend契約](phase3_webgpu_backend_design.md#step122-adopted-compositing)が
数値意味・状態寿命・policy/Summary/frame結合・比較判定を所有する。AGENTSへ数式や受入表を複製しない。

受入れ範囲は採用B、view04（train2588、`images/000118_v16.png`）、time16.6、source range `[524288,589824)` の65,536点である。
1280×720、黒背景、既存scale/stride、active SH0/0・max3/2・physical16を、修正後の保存候補
[NEW-OFF](../../reports/webgpu-4dgs-viewer/phase3/step122/step122-sort-prepare-validation1/new-candidates/new-off/candidate.json)／
[NEW-ON](../../reports/webgpu-4dgs-viewer/phase3/step122/step122-sort-prepare-validation1/new-candidates/new-on/candidate.json)と比較記録へ結合する。
通常ONは同条件の[保存candidate](../../reports/webgpu-4dgs-viewer/phase3/step122/step122-normal-on-prepare-validation2/candidate/candidate.json)へ結合する。
有限profile `adopted-b-fixed-range`を通常起動入口で選び、最初の通常frameからnormal/NEW-ONで表示する実装であり、
全体の既定値を無条件ONへ変更したのではない。Step122ではprofileなしの通常OFF／legacy、明示validation-only OFF/ON、legacy SH2を維持した。
固定7代表点は5有効patch（各17×17）＋2 outside-or-invisibleのままであり、結果を見て選び直していない。
全3,248,901点・14視点Referenceの入力受入れとは別の部分範囲画像受入れであり、一般のraw/f32完全一致ではない。
一pixel一writerの確認範囲はこの固定viewportと16pixel tile（80×45）だけであり、任意viewport/scaleの正しさや一般resize対応へ拡張しない。

| 分類 | 現在の根拠・限定対応 |
|---|---|
| 比較参照 | 同範囲CUDA未準備は比較準備不足であり解消済み。既存strict reader・範囲選択・保存nativeを再利用し、全点14 Referenceを部分範囲画像の一次oracleにしていない。Correctedのsource変更・再学習は不要 |
| 承認済み数値整合 | alpha cap 0.98/0.99、合成前RGB上限clamp、sample位置を整合済み。微小alpha skip・early terminationはCUDAの近似／打切り意味へ揃えたもので、省略を一般的な数学誤りと断定しない。各変更の独立した実画像寄与は未測定 |
| 確認済みsort不具合と修正 | 正の前方depthを遠→近へ並べ、近→遠用C/T式へ渡す不整合はOLDから継続していた。限定Fixと修正後比較を完了。順序・同値順・padding・検査の契約はbackendをownerとする。固定画像の大残差の主因だったことを強く支持するが、普遍的な因果寄与率とはしない |
| 一般化していない範囲 | near tieの一般影響、conic保護・power cutoff等の一般等価性は未確認。追加Fix必須や受入れ済み固定条件の再検証条件へ格上げせず、未説明事項はreviewへ返す |

参照準備はfull checkpoint metadataを維持して既存range選択へ接続し、選択全行のSPL4対応と由来を確認した。
7代表点だけの一致や選択後の点数でfull metadataを書き換える方法では代替していない。native由来とViewer adapter由来を区別する。
既存bundle・現在保全されている旧成果物・失敗証跡・Gate flagsは上書きしない。修正前rawの欠損境界は下記に明示する。

承認済み数値条件と直接T/pixel終了状態、validation-only ONと通常ONの非循環gate、
NEW-ON対CUDAの一次候補基準とOFF/ON効果評価の違いはbackend契約に従う。
設計採用だけからruntime enable・発火・画像parityを推論せず、以下の実測証拠と後日の機能受入れを区別する。
Step122の対象版で既存入力・SH0・legacy SH2・128-byte staging・coverage・capture・device分離・production readback-noneを維持した。

#### 機能別の実績と証拠

| 機能 | 到達点・根拠 |
|---|---|
| 比較支援・参照 | 既存reader/range/native/CUDA参照・capture/comparisonを再利用。[CUDA保存検証](../../reports/webgpu-4dgs-viewer/phase3/step122/step122-cuda-reference-validation1/step122-cuda-reference-validation1-report.md)で同範囲の保存・独立読戻し・非上書き公開まで確認 |
| 数値・接続 | 数値整合、OLD helper互換、NEW保存比較・mode/frame結合とCPU回帰を完了。[数値Fix報告](../../reports/webgpu-4dgs-viewer/phase3/step122/step122-numerical-alignment-fix1/step122-numerical-alignment-fix1-report.md)と[sort Fix報告](../../reports/webgpu-4dgs-viewer/phase3/step122/step122-sort-alignment-fix1/step122-sort-alignment-fix1-report.md)を参照 |
| 配信・実GPU | [準備報告](../../reports/webgpu-4dgs-viewer/phase3/step122/step122-sort-prepare-validation1/step122-sort-prepare-validation1-report.md)でsource/配信・候補の結合を確認。旧13件39framesはcompositor-only、修正後21件63framesは追加8件で実production sort＋compositor経路を含む実GPU成功。CPU fake API/static確認とは別証拠 |
| capture・独立読戻し | [保存報告](../../reports/webgpu-4dgs-viewer/phase3/step122/step122-sort-browser-validation1/step122-sort-browser-validation1-save-report.md)と[独立保存確認](../../reports/webgpu-4dgs-viewer/phase3/step122/step122-sort-browser-validation1/collection-readback-evidence.json)。OFF/ON各7 JSON＋PNG、fixture/collectionの2 JSONを含む18保存物の同一実行・disk読戻しが成立 |
| 固定画像比較 | [CPU比較報告](../../reports/webgpu-4dgs-viewer/phase3/step122/step122-sort-cpu-compare-validation1/step122-sort-cpu-compare-validation1-report.md)、[比較JSON](../../reports/webgpu-4dgs-viewer/phase3/step122/step122-sort-cpu-compare-validation1/step122-sort-cpu-compare-validation1-comparison.json)、[独立読戻し証拠](../../reports/webgpu-4dgs-viewer/phase3/step122/step122-sort-cpu-compare-validation1/comparison-readback-evidence.json)で入力・保存値・全体/固定patch統計の対応を確認 |
| 通常入口・保存接続 | [通常ON実装](../../reports/webgpu-4dgs-viewer/phase3/step122/step122-normal-on-implement1/step122-normal-on-implement1-report.md)後の[保存入口Fix](../../reports/webgpu-4dgs-viewer/phase3/step122/step122-normal-on-fix1/step122-normal-on-fix1-report.md)・[残CPU回帰](../../reports/webgpu-4dgs-viewer/phase3/step122/step122-normal-on-fix2/step122-normal-on-fix2-report.md)により、通常profile、verified入力／実効scope、purpose/request、提示／保存を接続。取得支援は起動済みsceneを観測し、debug loadやvalidation policy注入で代替しない |
| PNG期待値・準備 | [PNG原因調査](../../reports/webgpu-4dgs-viewer/phase3/step122/step122-normal-on-png-investigation1/step122-normal-on-png-investigation1-report.md)で、raw URLの省略を0×0へ解釈した接続漏れを確定。candidate由来の独立expected接続と[API責務補修](../../reports/webgpu-4dgs-viewer/phase3/step122/step122-normal-on-png-fix2/step122-normal-on-png-fix2-report.md)、[CPU fixture時刻補修](../../reports/webgpu-4dgs-viewer/phase3/step122/step122-normal-on-png-fix3/step122-normal-on-png-fix3-report.md)後、[修正後準備](../../reports/webgpu-4dgs-viewer/phase3/step122/step122-normal-on-prepare-validation2/step122-normal-on-prepare-validation2-report.md)を完了。ユーザーの操作時刻や新しい描画数式の不具合ではない |
| 通常ON取得・保存比較 | [通常CPU比較報告](../../reports/webgpu-4dgs-viewer/phase3/step122/step122-normal-on-cpu-compare-validation1/step122-normal-on-cpu-compare-validation1-report.md)、[保存receipt](../../reports/webgpu-4dgs-viewer/phase3/step122/step122-normal-on-cpu-compare-validation1/browser-saved/save-receipt.json)、[収集読戻し](../../reports/webgpu-4dgs-viewer/phase3/step122/step122-normal-on-cpu-compare-validation1/collection-readback.json)、[比較読戻し](../../reports/webgpu-4dgs-viewer/phase3/step122/step122-normal-on-cpu-compare-validation1/comparison-readback.json)により、初回通常ON→fresh取得→同一実行7 JSON＋PNG→strict binding→独立読戻し→同範囲CUDA単独比較が成立 |

先行validation-onlyの実browser・Ubuntu対話terminalはユーザーが担当し、初期表示待ちと同一要求完了待ち、任意frameHashと必須identityを区別した。
OFF/ONは別request・generation4/5、両modeの6 checks成功。terminated pixelsはOFF 0、ON 23,863。
当時のユーザー目視所見は「目視上は特に問題ないと思います。」であり、この報告範囲を拡張しない。
各modeの生結果・失敗記録の保存、JS変更後のsource/配信依存一致確認は引き続き必要であり、旧Fix2の配信不要説明は流用しない。

今回の通常取得は65,536 unique records・coverage完了、6実行check成功、normal/NEW-ON実行、termination 23,863画素を確認した。
未計測counterはnullのまま。初回generation 1・fresh baseline 1→保存generation 2は今回の観測であり、恒久的な世代番号ではない。
ユーザー目視は「目視では問題なく、エラー表示もありませんでした。」の申告範囲で扱う。
CODEX／相談役の保存済み横並び画像の所見と実browser申告を区別し、FPS・対話／性能保証を追加しない。

#### 画像比較の確定結果と履歴の限界

単位は8bit RGBのLSB。母数は921,600画素／2,764,800 RGB値、1 LSB超はRGBのいずれかが超過した画素である。

| 保存比較 | MAE | 最大絶対差 | 1 LSB超の画素数 |
|---|---:|---:|---:|
| 通常 NEW-ON 対同範囲CUDA | 0.037462022569 | 1 | 0 |
| 先行validation-only NEW-ON 対同範囲CUDA | 0.037462022569 | 1 | 0 |
| 先行validation-only NEW-OFF 対同範囲CUDA | 0.037867838542 | 3 | 26 |
| 先行validation-only NEW-ON − NEW-OFF | 0.000405815972 | 2 | 6 |

通常ONの[主比較JSON](../../reports/webgpu-4dgs-viewer/phase3/step122/step122-normal-on-cpu-compare-validation1/step122-normal-on-cpu-compare-validation1-comparison.json)は
RMSE 0.193551085167 LSB、有効固定5patchも最大1 LSB・超過0、残る2代表点は既定のoutside-or-invisibleである。
先行sort後validation-only NEW-ONと全体／patchの保存統計・CUDA receiptが一致する。
旧ON画像の追加再計算や新GPU fixture一式の実行、内部f32/raw完全一致を意味しない。

NEW-ONは全RGBの一次候補基準を満たし、有効5patchも最大1 LSBである。OFFは意図的にterminationだけを無効化した比較条件であり、
OFF/ONへ無条件の1 LSBや完全一致を追加要求しない。pair最上位の`inconclusive`はOFF/ONの記述的判定で、
個別NEW-ONの`candidate-within-1LSB`と今回の固定機能受入れを打ち消す総合失敗ではない。
先行計測の`accepted=false`・`normal_on_accepted=false`、reviewの`user_final_acceptance=false`に加え、
通常ONのraw／CLI／scopeの`accepted=false`・`normalOnAccepted=false`、今回承認前reviewの`user_acceptance_granted=false`もそのまま保全する。
今回のユーザー承認は外側の判断記録であり、生成・実行時のflagを遡及更新しない。

[修正前NEW比較](../../reports/webgpu-4dgs-viewer/phase3/step122/step122-new-cpu-compare-validation1/step122-new-cpu-compare-validation1-report.md)の
保存NEW-ON統計はMAE 4.055313223380・最大255 LSBであり、修正後はMAE約99.08%減・最大1 LSBとなった。
[残差調査](../../reports/webgpu-4dgs-viewer/phase3/step122/step122-residual-investigation1/step122-residual-investigation1-report.md)で確定したsort不整合が
固定画像の大きな残差の主因だったことを強く支持する。各数値変更の独立寄与や全sceneへの普遍的因果寄与率は主張しない。

先行validation-only rawの正本は[修正後gpu-observed1](../../reports/webgpu-4dgs-viewer/phase3/step122/step122-sort-prepare-validation1/gpu-observed1/)である。
修正前NEW-OFF/ONのrawはユーザーのwork/jsonコピー時に各5ファイルが置換された。旧統計・比較JSON・sidecarは残るが、
旧原本一式が保全され完全再比較可能とは扱わない。前後比較は保存済み旧統計の参照、sort後ON対CUDAは保全済みrawに基づく
独立比較である。欠損を合成・再実行・上書きで補わず、旧報告内のwork/jsonリンクを修正前rawのauthorityにしない。

今回の通常ON raw正本は[CPU比較時のbrowser-saved](../../reports/webgpu-4dgs-viewer/phase3/step122/step122-normal-on-cpu-compare-validation1/browser-saved/)であり、可変のwork/jsonではない。
ユーザーのwork/json上書きは今回入力の保存操作として区別する。旧通常ON失敗7 JSON＋7 sidecarは
[旧失敗archive](../../reports/webgpu-4dgs-viewer/phase3/step122/step122-normal-on-prepare-validation2/old-failure-backup/)と
[receipt](../../reports/webgpu-4dgs-viewer/phase3/step122/step122-normal-on-prepare-validation2/old-failure-backup-receipt.json)で14件のidentity一致を確認済み。
旧失敗時のPNGは不存在であり補完しない。この保全を、さらに前の欠損rawを含む全履歴の完全再比較可能性へ一般化しない。

#### 残課題と次の判断

固定範囲の数値・画像整合に加え、通常ONの実装・取得・保存比較・ユーザー機能受入れは成立している。
この固定通常ONに追加Fixや再実測を未達として残さない。上記完了証拠によりStep122の完了判定も成立しており、Step123の未達を固定範囲へ戻さない。
全点描画、他camera/time、対話／性能、任意viewport/scaleは未検証。scalability・LOD/streaming/compression・高次/時間SH・
外部renderer・直接変換・追加学習・rot_4d=false等は対象外であり、全点/性能等を今回の成功条件へ追加しない。
Corrected採用範囲完了、採用B/SPL4/CUDA、Step21入力/SH0実績と既存安全契約は維持する。

次の限定操作契約と現在地は[Step123](#step123-interactive-scope)を参照する。
この同期は既存固定profileの完了記録とStep123改定契約の整合であり、新たなsource切替・実行、完了処理の再実行、Phase4・full-scene検証を認可しない。
本同期を追加commit/push要求へ変えず、研究GitはUSR-GIT-09/10に従う。

### 直接変換との境界

program-wide ownerは§2のPRGのまま。直接変換の物理属性・単位・粒子identity・時刻はSH外観係数と分ける。
学習済みBやSH2、属性ごとの再学習をdirect converterの必須条件にしない。SH0で基本色を受け取る際も、
線形RGBとDC係数の関係を明示し、物理属性を置換しない。converter・汎用属性基盤・色編集UI・高次数学習は別owner/別改良責務であり、今回追加しない。

<a id="step123-interactive-scope"></a>
## 25. Step123 固定populationの操作終了後描画 — 採用範囲完了

2026-11-10 JST、[ユーザー最終目視・機能受入れ記録](../../reports/webgpu-4dgs-viewer/phase3/step123/step123-docsync5/step123-user-functional-acceptance.md)により、採用範囲のStep123は機能完了となった。
初期構図・注視点を維持した撮影ワールド＋Z周回、pan・dolly・resetと提示／明示保存の結合、共有合成の必要な回帰を確認したうえで、既知の待ち時間を伴う一姿勢ずつの確認用途として受け入れられた。
最終目視を新しい計測・PNG保存試験として数えない。同日の[完了報告](../../reports/webgpu-4dgs-viewer/phase3/step123/step123-completion1/step123-completion-report.md)により、文書review・ユーザー研究Git/push・remote照合・進捗反映と独立読戻しも完了した。Phase 3全体の受入れとは区別する。
Design3／Docsync4時点の未実装・未検証記述、Prepare5の従来軸の成果、旧失敗と生JSONの当時のflagsは履歴として保全し、新軸の成功へ書き換えない。

目的は、採用Bの固定65,536点で、固定参照と操作modeを分離し、操作終了後の確定cameraを既存WebGPU productionへ正しく反映することである。
[Design1](../../reports/webgpu-4dgs-viewer/phase3/step123/step123-design1/step123-design1-report.md)の
別有限profile・canonical変換・既存描画再利用・fresh snapshot/revision構成に、
[Design2](../../reports/webgpu-4dgs-viewer/phase3/step123/step123-design2/step123-design2-report.md)の
初期pivot選定・resetを継承する。[Design3](../../reports/webgpu-4dgs-viewer/phase3/step123/step123-design3/step123-design3-report.md) §4–9と
[相談役review](../../reports/webgpu-4dgs-viewer/phase3/step123/step123-design3/step123-design3-advisor-result-review.md)を経て、
[当時のユーザー承認済み同期命令](../../reports/webgpu-4dgs-viewer/phase3/step123/step123-docsync2/step123-docsync2-instruction.txt)により、
無慣性の操作終了後描画・通常表示と診断の分離を採用契約へ改定した。
[Design4](../../reports/webgpu-4dgs-viewer/phase3/step123/step123-design4/step123-design4-report.md)と相談役reviewを経た
[承認済みDocsync4命令](../../reports/webgpu-4dgs-viewer/phase3/step123/step123-docsync4/step123-docsync4-instruction.txt)により、
初期構図・既存pivot・レンズを維持し、撮影ワールドに沿った水平周回を採用した。入力仕様はbackendへ集約する。
旧「fixed helperの距離1を操作距離として維持」および旧慣性中連続描画は今回の採用契約ではない。旧報告・失敗証跡は当時の記録として残す。

限定scopeは、採用B全3,248,901点中のsource range `[524288,589824)` の65,536点、time16.6、
1280×720、黒背景、active SH0/0・既存stride/scale。初期参照はview04/train2588/`images/000118_v16.png`。
固定なのは入力population等であり、操作による可視数・depth順の変化を禁止する意味ではない。
Step123の版では既存fixed profile・旧OFF/validation-only・legacy SH2・device分離・production readback-noneを維持し、
操作は別有限profile/別起動へ分離する。動的切替UI、全点化、時間再生、任意intrinsics/viewport、一般的な性能改善、Phase4は対象外。

技術のownerは[backendのStep123契約](phase3_webgpu_backend_design.md#step123-interactive-camera)とする。
初期viewを保つpivot、入力終了とsnapshot、通常表示／診断／coverage、frame/captureの寿命、拒否境界と検証契約をそこで定め、ここへ数式・技術表を複製しない。
helper/API・局所file構成を個別承認へ細分化せず、採用された意味と境界の内側はSE裁量に残す。
採用Bの座標来歴・空間の区別と軸選定で見落とした点は[座標系資料](phase3_coordinate_frames.md)へ分離した。
撮影水平の＋Zという来歴とDesign4の方式採用を結び付け、旧up規則・初期画面上固定案を新しい操作仕様として継承しない。
採用の範囲は当該データであり、SPL4共通の上軸やSPH重力・単位を確定しない。

| 到達点 | 現在の判定・残条件 |
|---|---|
| Step122 / Corrected | それぞれ採用範囲で完了済み。Step123の未達を旧成果の追加Fix/再実測条件にしない |
| 旧実装・CPU成果 | Design1/2以来のWIPを維持。[Prepare3](../../reports/webgpu-4dgs-viewer/phase3/step123/step123-prepare-validation3/step123-prepare-validation3-report.md)と[focus結果](../../reports/webgpu-4dgs-viewer/phase3/step123/step123-prepare-validation3/focus-result.json)に実データ初期化のCPU証拠がある。旧CPUモデルの収束は実機成功ではない |
| 旧初期取得・実機orbit | [初期取得を含むreceipt](../../reports/webgpu-4dgs-viewer/phase3/step123/step123-browser-validation2/orbit-stop-evidence1/evidence-receipt.json)と[限定調査](../../reports/webgpu-4dgs-viewer/phase3/step123/step123-orbit-cpu-investigation1/step123-orbit-cpu-investigation1-report.md)を保全。その実行のorbit後の有効提示・保存は未証明のままで、旧失敗を成功へ書き換えない |
| Step123設計・実装 | Design3の入力終了・通常完了と診断の分離・loader coverage、Design4の水平周回を実装。[Implement3 review](../../reports/webgpu-4dgs-viewer/phase3/step123/step123-implement3/step123-implement3-advisor-result-review.md)が独立幾何と接続を、[Design5 review](../../reports/webgpu-4dgs-viewer/phase3/step123/step123-design5/step123-design5-advisor-result-review.md)・[Implement4 review](../../reports/webgpu-4dgs-viewer/phase3/step123/step123-implement4/step123-implement4-advisor-result-review.md)が必要な計測接続を、[Design6 review](../../reports/webgpu-4dgs-viewer/phase3/step123/step123-design6/step123-design6-advisor-result-review.md)・[Implement5 review](../../reports/webgpu-4dgs-viewer/phase3/step123/step123-implement5/step123-implement5-advisor-result-review.md)・[Fix8 review](../../reports/webgpu-4dgs-viewer/phase3/step123/step123-fix8/step123-fix8-advisor-result-review.md)が共有合成・保存判定のCPU成果と当時の残条件を記録。実機成立は下表の後続証拠で確認 |
| Docsync2当時 | 恒久契約変更のためADV-DOC-02に従い4正本を実装前同期し、当時は文書review待ち。併記したPhase4参考候補は独立した未採用記録で、Step123の依存ではない |
| Design3同期時点の新方式 | 実装・検証・機能受入れは未実施だった。文書review後の別命令で限定実装・focused CPU、必要な小GPU／固定profile回帰、ユーザー操作・保存接続を確認する計画だった |
| 後続Prepare5の実機・保存 | [準備報告](../../reports/webgpu-4dgs-viewer/phase3/step123/step123-prepare-validation5/step123-prepare-validation5-report.md)と[実機原本の収集・独立照合](../../reports/webgpu-4dgs-viewer/phase3/step123/step123-orbit-axis-investigation1/step123-orbit-axis-investigation1-report.md)により、初期／小orbitの2状態提示、orbitのproduction／presented／capture世代2を確認。初期化→settled約27.16秒、orbit commit→settled約4.41秒。同名prepare4の保存名でもcandidate/member結合でPrepare5を識別し、旧候補・旧失敗と混同しない |
| Docsync4当時 | 新軸未実装・未検証として恒久契約を実装前同期した。[当時の文書review](../../reports/webgpu-4dgs-viewer/phase3/step123/step123-docsync4/step123-docsync4-advisor-result-review.md)を保全。以下の後続結果を当時の実績へ遡及しない |

### 採用範囲の実機根拠と比較対象

| 対象 | 成立した範囲・根拠 |
|---|---|
| Prepare6 初期／小orbit・保存 | [独立読戻し・調査](../../reports/webgpu-4dgs-viewer/phase3/step123/step123-orbit-latency-investigation1/step123-orbit-latency-investigation1-report.md)と[review](../../reports/webgpu-4dgs-viewer/phase3/step123/step123-orbit-latency-investigation1/step123-orbit-latency-investigation1-advisor-result-review.md)。撮影ワールド＋Zでの小orbit、要求・提示・明示保存PNGが同じ世代2に結合。初期構図・注視点の設計を維持し、方向・見え方をユーザー確認 |
| Prepare8 pan／dolly／reset | [独立読戻し・計測](../../reports/webgpu-4dgs-viewer/phase3/step123/step123-normal-operations-validation1/step123-normal-operations-validation1-report.md)と[review](../../reports/webgpu-4dgs-viewer/phase3/step123/step123-normal-operations-validation1/step123-normal-operations-validation1-advisor-result-review.md)。initial→pan→dolly→resetの要求と提示世代1～4を照合。panは位置と注視点の平行移動、dollyは注視点を保つ接近、resetは初期cameraへ復帰して新世代提示。各操作のPNGを新規取得した証拠ではない |
| Prepare10 共有合成の同版回帰 | [検証報告](../../reports/webgpu-4dgs-viewer/phase3/step123/step123-small-fixed-validation1/step123-small-fixed-validation1-report.md)と[review](../../reports/webgpu-4dgs-viewer/phase3/step123/step123-small-fixed-validation1/step123-small-fixed-validation1-advisor-result-review.md)。実入力7点の意味比較・合成3例、通常経路の有効／ゼロ参照、画素診断の有無、予定拒否と保存資格が成立。[通常経路の独立結果](../../reports/webgpu-4dgs-viewer/phase3/step123/step123-prepare-validation10/small-independent.json)の技術的な意味はbackendが所有 |
| Prepare10 固定Viewer対同範囲CUDA | [保存済み比較](../../reports/webgpu-4dgs-viewer/phase3/step123/step123-prepare-validation10/fixed-comparison.json)は固定profile・view 4・時刻16.6・1280×720で全RGB最大差1 LSB、1 LSB超0画素、有効5 patch基準内、既定除外2点のまま。操作姿勢や全点CUDAとの比較ではない |
| Viewer版間の固定PNG | 今回の[正式保存PNG](../../reports/webgpu-4dgs-viewer/phase3/step123/step123-prepare-validation10/fixed-saved/step122_normal_on_000118_v16_canvas.png)と[Step122受入済み固定Viewer PNG](../../reports/webgpu-4dgs-viewer/phase3/step122/step122-normal-on-cpu-compare-validation1/browser-saved/step122_normal_on_000118_v16_canvas.png)は同一bytes。CUDAとの差1 LSBとは別の照合であり、CUDAとの完全同値を主張しない |

### 待ち時間・用途上の受入れとPhase 3の残条件

Prepare6/8の保存時計では初期表示は約29秒、小orbitのcommit→settledは約4.35秒、
pan・dolly・resetは約4.49～4.72秒だった。Prepare8の後3操作の約89～91%は通常合成のホスト側区間で、
準備・命令構築・キュー投入を含む。GPU単体時間ではなく、個別API・driver等の寄与や改善量は未確定である。
初期ロード内部の費用も未分解であり、約29秒を特定処理の時間へ帰属させない。
この既知の待ちを伴う一姿勢ずつの確認用途は、上記ユーザー記録により受入れ済み。最終目視で新しい待ち時間・画像試験を得たとはしない。

Step123受入れ時には、連続操作・再生と全点・他時刻等の拡張が未確認だった。全点・有限な手動操作の後続成果は§27–28、現在の通常操作・再生の範囲は[backend §1.1](phase3_webgpu_backend_design.md#phase3-phase4-functional-boundary)を参照する。過去の残課題表記から高FPSや毎frame全点描画を現行の必須条件にしない。
Step123受入れ時の応答速度の優先候補は、Prepare8で支配的だった合成ホスト区間、特に確保容量に沿った命令構築・投入範囲の点検だった。
保存記録の有効最大tile chunk 21～22に対し、間接命令131,072件・chunk用queue.submit 32,768件という差が根拠となる。
この時点では最適化の採用や効果の実証ではなく、必須検査・同版回帰を保つ後続判断材料だった。その後の限定実装・同条件比較と受入れは[Step124](#step124-host-composite-scope)を参照する。上記の過去値を新しい同条件対照へ転用せず、GPU時間・主因・性能目標を推測で確定しない。
次Step番号・実装開始・Phase 3全体の完了・Phase4開始・研究全体の進捗率は決定しない。

通常の再確認入口と固定CUDA回帰入口は[backendのprofile案内](phase3_webgpu_backend_design.md#step123-entry-profiles)で区別する。
全姿勢の画素比較やPNG取得は要求せず、Prepare6の同世代保存とPrepare8の通常receipt、Prepare10の共有合成・固定回帰を各範囲で利用する。
過去の生JSONに残るaccepted=false等は当時の判定を示すため変更しない。機能受入れは別の承認記録による。

Docsync5当時はADV-DOC-01の一括同期後の文書review・研究Git・完了処理待ちだったが、上記完了報告で解消した。
Docsync2/3/4の途中同期・旧失敗・過去値を保全し、Step124の残条件をStep123の未完了へ戻さない。

<a id="step124-host-composite-scope"></a>
## 26. Step124 共有合成のホスト命令削減 — 固定条件の機能受入れ済み

2026-11-12 JST、[ユーザー機能受入れ記録](../../reports/webgpu-4dgs-viewer/phase3/step124/step124-docsync1/step124-user-functional-acceptance.md)により、描画・明示保存の正しさを維持した合成命令削減とreset要求確定から提示までの待ち短縮を受け入れた。
範囲は採用Bのsource range `[524288,589824)`、65,536点、時刻16.6、1280×720、同じreset姿勢・投影・27項目設定。Step123の操作・座標・保存契約を維持する。
実装契約と安全上限の根拠は[backend Step124](phase3_webgpu_backend_design.md#step124-host-composite-bound)が所有する。観測した最大区間数を上限として採用せず、入力数と容量から証明できる範囲だけホスト命令を削減した。

### 成果と証拠の対応

| 対象 | 確認済み成果と出典 |
|---|---|
| 設計・実装・CPU | [Design1](../../reports/webgpu-4dgs-viewer/phase3/step124/step124-design1/step124-design1-report.md)と[相談役方針](../../reports/webgpu-4dgs-viewer/phase3/step124/step124-design1/step124-design1-advisor-policy.md)、[Implement1](../../reports/webgpu-4dgs-viewer/phase3/step124/step124-implement1/step124-implement1-report.md)、[Fix1](../../reports/webgpu-4dgs-viewer/phase3/step124/step124-fix1/step124-fix1-report.md)。安全上限接続・計測版分離を実装し、既存CPU試験の検索対象の不備を限定修正。旧失敗を保全し、未到達回帰も後続成功で解消 |
| 発行量と入力維持 | 実機3対で間接命令131,072→1,024件、区間のqueue投入32,768→256回。必要参照121,073件を維持。描画数式・sort順・GPU側容量／完了検査は変更なし。件数の128分の1を速度128倍とは扱わない |
| 初回の描画・保存 | [初回報告](../../reports/webgpu-4dgs-viewer/phase3/step124/step124-paired-validation1/step124-paired-validation1-report.md)と[原本15件の対応](../../reports/webgpu-4dgs-viewer/phase3/step124/step124-paired-validation1/intake-plan.json)。変更版の小GPU診断（実入力7点・合成3例・通常経路N/O/ZとC/E/L予定拒否）、固定回帰、reset明示保存が成立 |
| 固定カメラ対同範囲CUDA | [固定比較結果](../../reports/webgpu-4dgs-viewer/phase3/step124/step124-prepare-validation1/new-support/fixed-comparison.json)は全RGB最大差1 LSB、1 LSB超0画素、有効5パッチ基準内・既定除外2点。raw完全一致・操作姿勢・全点の比較ではない |
| reset明示保存 | [読戻し結果](../../reports/webgpu-4dgs-viewer/phase3/step124/step124-prepare-validation1/new-reset/interactive-saved/binding-result.json)で提示要求・camera・production/presented世代に対応するPNGを確認。`fixedCudaComparable=false`、`imageAgreementVerified=false`を維持 |
| 追加待ち時間測定 | [追加4 JSONの対応・正式保存](../../reports/webgpu-4dgs-viewer/phase3/step124/step124-paired-validation2/intake-plan.json)と[比較報告](../../reports/webgpu-4dgs-viewer/phase3/step124/step124-paired-validation2/step124-paired-validation2-report.md)。各原本・保存コピーを結合し独立読戻し成功。追加4件は待ち時間反復測定であり、新しいPNG／小診断／固定比較の成功へ付け替えない |

初回旧→新を一度だけ含め、追加の第2対は新→旧、第3対は旧→新として3対を集計した。
数値のauthorityは[3対集計](../../reports/webgpu-4dgs-viewer/phase3/step124/step124-prepare-validation2/three-pair-comparison.json)と[独立確認](../../reports/webgpu-4dgs-viewer/phase3/step124/step124-paired-validation2/result-summary.json)。
以下は秒、小数第3位表示。提示は同一要求のqueue完了・検査後のreceipt時計であり、物理displayのscanout時計ではない。

| 主時計 | 旧中央値 | 新中央値 | 旧測定範囲 | 新測定範囲 | 中央値差（旧−新） |
|---|---:|---:|---|---|---:|
| 要求確定→提示 | 8.645 | 3.266 | 8.387–11.530 | 3.235–3.298 | 5.378 |
| 要求確定→完了 | 8.645 | 3.267 | 8.387–11.532 | 3.236–3.299 | 5.378 |

両時計とも全3対で短縮し、実行順を逆にした第2対でも成立。中央値差は旧・新それぞれの測定範囲幅を上回り、新版最大値は旧版最小値を厳密に下回る。初回の大きい旧値も除外・補正していない。
ユーザーの目視所見は「問題なし」。3対の運用判定であり、統計的有意差や一般の性能保証とはしない。
同じEdge設定で、[ユーザー補足](../../reports/webgpu-4dgs-viewer/phase3/step124/step124-paired-validation1/step124-paired-validation1-user-observation.md)により初回旧版のみvendor=nvidiaを確認した。初回新版と追加4回は未再照会で、明示観測の矛盾はないが全取得の実GPU同一性は未証明。
初回報告の当時の保留判断や、生JSON・集計の`accepted=false`等は書き換えない。[追加結果の相談役レビュー](../../reports/webgpu-4dgs-viewer/phase3/step124/step124-paired-validation2/step124-paired-validation2-advisor-result-review.md)を経た今回の受入れは、冒頭のユーザー承認記録に結ぶ。

### 残条件・後続候補・停止線

新版の終端キュー待ち約3.2秒は既知の残条件。合成host区間の短縮と終端待ちの増加が同時に観測されたが、GPU単体時間・支配する個別処理は未特定。入力終了→要求確定は未観測であり、初期ロード・他操作・連続操作への速度効果も未評価である。
Step124受入れ当時の後続第一候補は、固定視点・固定時刻での全3,248,901点の厳密描画と同条件全点参照による検証だった。今回の部分範囲CUDA参照を全点の正解へ転用せず、その後の全点描画・保存・比較の受入れは[Step125](#step125-fixed-full-scope)に結ぶ。Step124の待ち時間・操作実績は当時の部分範囲のまま扱い、全点の時刻変更・連続対話・一般応答性へ外挿しない。
座標・操作仕様、Phase 4/5、SPH直接変換の設計は不変。旧成果物・失敗証跡・既存WIPを維持する。
Docsync1当時の文書review・研究Git・完了処理待ちは、2026-11-12 JSTの[Step124完了報告](../../reports/webgpu-4dgs-viewer/phase3/step124/step124-completion1/step124-completion-report.md)で解消した。文書review、ユーザー研究Git/push、remote一致確認、Redmine管理票への反映・独立読戻しまで確認済みであり、残る性能課題をStep124未完了へ戻さない。旧報告・数値・当時の判定を保全し、この同期から追加実装・研究再実行・Git writeへ進まない。

<a id="step125-fixed-full-scope"></a>
## 27. Step125 固定全点描画・同世代保存・全点CUDA整合 — 機能受入れ済み

2026-11-17 JST、[ユーザー機能受入れ記録](../../reports/webgpu-4dgs-viewer/phase3/step125/step125-docsync1/step125-user-functional-acceptance.md)により、採用B全3,248,901点の固定カメラ・固定時刻での描画・同世代保存・全点CUDA整合を受け入れた。範囲はview04、時刻16.6、1280×720、黒背景、active SH0/0の通常描画。§26の固定全点候補が成立した範囲をここに集約する。
恒久的な分割評価・全区間の順序／合成・保存結合は[backend Step125](phase3_webgpu_backend_design.md#step125-fixed-full-contract)が所有する。全点同時常駐を要件にせず、同じ要求に属する全行の評価と提示結果の保存を確認した。

### 3系統の証拠と結果

| 系統 | 確認済み範囲・結果と根拠 |
|---|---|
| 小GPU診断4ケース | 区間をまたぐ深度順・同深度順・64参照境界の合成を共有処理で確認。C/T・RGBA最大差0。[比較報告](../../reports/webgpu-4dgs-viewer/phase3/step125/step125-small-validation1/step125-small-validation1-report.md)・[相談役レビュー](../../reports/webgpu-4dgs-viewer/phase3/step125/step125-small-validation1/step125-small-validation1-advisor-result-review.md)。全点入力の実績とは区別する |
| 固定65,536点回帰 | 元行 `[524288,589824)` の既存同範囲CUDAに対し、全画面・有効5領域でRGB最大差1 LSB、1 LSB超0画素。既定除外2点は維持。[比較報告](../../reports/webgpu-4dgs-viewer/phase3/step125/step125-fixed-validation1/step125-fixed-validation1-report.md)・[相談役レビュー](../../reports/webgpu-4dgs-viewer/phase3/step125/step125-fixed-validation1/step125-fixed-validation1-advisor-result-review.md) |
| 全点run1 | JSON・PNGを正式保存し、別processで独立読戻し。既存の同条件全点CUDA `references/04` と比較し、全画面RGB最大差1 LSB、1 LSB超0画素。物体・重なり・下部は最大1 LSB、物体矩形外の背景は差0。[比較報告](../../reports/webgpu-4dgs-viewer/phase3/step125/step125-full-validation1/step125-full-validation1-report.md)・[相談役レビュー](../../reports/webgpu-4dgs-viewer/phase3/step125/step125-full-validation1/step125-full-validation1-advisor-result-review.md) |

全点の保存・検査対応は[receipt](../../reports/webgpu-4dgs-viewer/phase3/step125/step125-prepare-validation3/full-validation1-saved/receipt.json) → [independent](../../reports/webgpu-4dgs-viewer/phase3/step125/step125-prepare-validation3/full-validation1-saved/independent.json) → [full-reader](../../reports/webgpu-4dgs-viewer/phase3/step125/step125-prepare-validation3/full-validation1-saved/full-reader.json)を参照する。取得時・独立検査時の`accepted=false`と旧報告は当時の証跡として維持し、後日の機能受入れを上記ユーザー承認へ結ぶ。

全点run1では全3,248,901行を7分割で評価し、重複・欠落・範囲外は各0、最大同時評価区間は524,288行だった。全点同時常駐ではない。production・presented・captured世代はいずれも1で、同じ要求・出力textureの保存結合が成立した。容量超過・順序違反・drop・unsorted fallbackは0、queue完了と提示検査を確認した。7分割は今回の実機結果であり、全device共通の固定値ではない。
部分範囲と全点の参照は混用せず、いずれも既存のRGB8基準で判定した。raw内部値の完全同一性を主張しない。タイル参照はViewer 371,480件、CUDA 371,483件で差3件の由来は未特定。全行coverageの欠落0と画像基準の成立とは別の内部差であり、未評価入力点3件とも、新しい受入れ追加条件とも扱わない。

### 目視所見・当時の限界・完了記録

ユーザーは従来と少し見え方が異なると感じ、ちらつきは観察しなかった。保存静止画の所見では全点Viewerと全点CUDAに目立つ位置ずれ・欠落は見えず、部分範囲CUDAの粒状・透けた見え方に対し全点CUDAは面と層がより密に見える。同条件の両CUDA参照にも範囲差による見え方の違いがあることは[visual-context](../../reports/webgpu-4dgs-viewer/phase3/step125/step125-full-validation1/visual-context.json)と全点比較報告に結ぶ。ユーザーが感じた差の全原因は断定しない。これらの目視所見と静止画RGBの数値判定は分離し、単一PNGから時間的なちらつきの不存在を保証しない。

Step125の固定条件では、全点での自由視点・複数時刻・連続操作の性能と時間的安定性は未評価だった。その後の全点手動操作と有限な時刻選択の到達点は[Step126](#step126-full-manual-scope)を参照する。Step123・124の部分範囲の操作・待ち時間実績を全点へ外挿しない。内部参照数差、一般性能・時間的安定性は後続検討材料として残る。採用B・既存SH2、座標・操作仕様、直接変換の責務は不変。

Step125は、機能受入れ後に一括同期、相談役文書レビュー、ユーザーの研究Git反映、remote確認と進捗反映を終え、2026-11-17 JSTに採用範囲で完了した。実績は[Step125完了報告](../../reports/webgpu-4dgs-viewer/phase3/step125/step125-completion1/step125-completion-report.md)に結ぶ。

<a id="step126-full-manual-scope"></a>
## 28. Step126 全点手動操作と同世代保存 — 採用範囲で完了

2026-12-01 JSTの[ユーザー機能受入れ記録](../../reports/webgpu-4dgs-viewer/phase3/step126/step126-docsync2/step126-docsync2-user-functional-acceptance.md)が対象とするのは、採用B全3,248,901点、1280×720、黒背景、active SH0/0、stride 1、`time_divisor=1`、duration 33の通常WebGPU描画。手動orbit・pan・dolly・resetとデータ時刻の選択をつなぎ、確定した状態を一つずつ提示して、その要求・世代の結果を明示保存できる。実GPU入力の由来、取消復元、計測と資源・保存の契約は[backend Step126](phase3_webgpu_backend_design.md#step126-manual-initial-camera-contract)が所有する。

### 実機の保存・比較と計測

Manual Validation1は4 JSON＋4 PNGを正式保存し、4組すべて別processの独立読戻しに成功した。全組で全3,248,901行を評価し、欠落・重複・範囲外、drop・overflow・unsorted fallback・sort違反は各0。描画前に独立保存した要求と実際の提示・保存、および画像の結合が成立した。[実機比較報告](../../reports/webgpu-4dgs-viewer/phase3/step126/step126-manual-validation1/step126-manual-validation1-report.md)と[正式収集receipt](../../reports/webgpu-4dgs-viewer/phase3/step126/step126-prepare-validation2/step126-manual-validation1-run1-collected/receipt.json)を参照する。

| 保存用途 | 選択データ時刻 | 要求予定・生成・提示・保存の世代 | 既存全点CUDAとの全画面RGB差 |
|---|---:|---:|---|
| `freepose` | 0 | 5 | 固定CUDA比較は対象外。自由視点で保存成立 |
| `initialcamera-time0` | 0 | 6 | `references/01`、最大1 LSB・1 LSB超0画素 |
| `initialcamera-time33` | 33 | 7 | `references/07`、最大1 LSB・1 LSB超0画素 |
| `initialcamera-time16_6` | 16.6 | 8 | `references/04`、最大1 LSB・1 LSB超0画素 |

初期カメラの3用途は、実際に渡したcanonical44・時刻・実効設定を独立参照と照合してから比較した。16.6の既存ROIは物体・重なり・下部で最大1 LSB、背景で差0。0/33は全画面比較を適用した。ユーザー目視は「問題なし」。取得時の `accepted=false` は原本・収集記録の当時値として保持し、受入れは別記録に結ぶ。取消・失効・回収や計測例外の異常系は[既存CPU回帰](../../reports/webgpu-4dgs-viewer/phase3/step126/step126-fix5/step126-fix5-report.md)が根拠であり、この4組は実機で確認した状態の範囲を示す。

要求確定→提示は約6.83〜6.91秒。初期化は約15.885秒、うちfocusは約15.884秒で、4記録が同じ初期化観測を保持する。初期化・描画・保存の実機計測は全4組で有効。これらは既存clockによるhost側区間で、GPU単体時間や物理画面のscanout計測を含まない。旧focusを再利用したCPU fixtureの初期化計測は別にinvalidのままである。部分範囲の既存待ち時間との同条件比較や、一般性能の合否はこの観測の範囲外。

GPUの8原本はFix6前のHTML配信版で取得した。作業名欄のpattern属性1か所の修正と既存命名の維持は[Fix6のCPU確認](../../reports/webgpu-4dgs-viewer/phase3/step126/step126-fix6/step126-fix6-report.md)に結ぶ。修正HTMLを使った別の入力欄確認で、ユーザー提示の実ブラウザ画像は `a/b` の `patternMismatch=true` と正負9例一致を示した。確認は入力制約に限られ、全点画像の再取得はない。[入力欄の結果と受入条件の訂正](../../reports/webgpu-4dgs-viewer/phase3/step126/step126-prepare-validation3/step126-prepare-validation3-advisor-result-review.md)を参照する。

### Step126受入れ時の残課題

全点での有限な手動選択・提示・保存までを受け入れた。任意姿勢・全時刻・全device・長時間への外挿は未確認。カメラ追従、連続再生／停止、既存の点数・画質調整を備えた通常操作の成立と応答性の確認は後続に残した。

移行の性能面では、既存計測から削減できた負荷・残る待ち・不足する比較条件を整理する。[Step124](#step124-host-composite-scope)の同条件3対ではWebGPU内の命令削減により提示待ち中央値8.645秒→3.266秒を確認したが、WebGL2との比較ではない。Step126の全点計測とPhase 2の旧CPU区間も条件・区間が異なり、直接の速度比較には使えない。機能成立と移行による性能改善の確認を両方扱い、未確認を性能改善済みへ読み替えない。必要な限定比較の範囲は後続設計で判断し、この文書同期だけで新しい計測実行・合格倍率を要求しない。

旧記述の「高FPSを含む通常操作」を必須条件とする解釈は、2026-12-01 JST承認の[Phase 3/4境界](phase3_webgpu_backend_design.md#phase3-phase4-functional-boundary)で訂正した。Step126の全点待ち約6.83〜6.91秒は有限な手動確認の実績であり、Phase 2相当の操作・再生が成立した証拠ではない。同時に、この全点設定を全ての操作frameへ固定する根拠にもならない。

当時の引継ぎにはfallback／SH契約の維持確認と[検証支援の整理方針](#viewer-verification-cleanup)が含まれた。現在は[要件の寿命と配置](viewer_phase_lifecycle_design.md#viewer-lifetimes)と[Step2の改訂](#phase35-step2)に従い、旧版の再現と現行保守を分ける。

Step126は2026-12-01 JSTに、上記の採用範囲で**完了**した。機能受入れ、文書レビュー、ユーザーの研究Git反映、remote確認と全体・Phaseの進捗反映を確認済み。[完了報告](../../reports/webgpu-4dgs-viewer/phase3/step126/step126-completion1/step126-completion-report.md)へ根拠をまとめた。Phase 3全体の完了や、今回追記した整理方針の実施完了は意味しない。
後続の[検証実装の横断整理](#viewer-verification-cleanup)は、この機能受入れとStep126の完了手続とは別に扱う。

<a id="step127-migration-reassessment"></a>
## 29. Step127の終了範囲とPhase 3.5への引継ぎ

2026-12-11 JST、終了整理に対する相談役レビューをユーザーが承認し、**Step127と範囲変更後のPhase 3の終了成果を受け入れた**。同日に文書レビュー・研究Git反映・実remote照合・進捗反映まで完了した。旧Step127の通常操作・連続再生の実用性は未達・未受入れであり、当初のWebGPU移行目的のうちこの部分はPhase 3.5で評価する。受入れの根拠は[ユーザー判断の記録（DocSync3命令§1）](../../reports/webgpu-4dgs-viewer/phase3/step127/step127-docsync3/step127-docsync3-command.md#1-今回の認可と目的)と[終了整理報告](../../reports/webgpu-4dgs-viewer/phase3/step127/step127-closure-design1/step127-closure-design1-report.md)にある。

- **接続と限定成果。** 連続入力、再生、MaxVisible・stride・renderScale、要求管理と同世代保存を既存経路へ接続し、縮小時のnative／提示寸法の結合とタイル端の画素割当を修正した。準備・限定検証の範囲と既存WIPは、[Implement1](../../reports/webgpu-4dgs-viewer/phase3/step127/step127-implement1/step127-implement1-report.md)、[Fix1](../../reports/webgpu-4dgs-viewer/phase3/step127/step127-fix1/step127-fix1-report.md)、[Fix2](../../reports/webgpu-4dgs-viewer/phase3/step127/step127-fix2/step127-fix2-report.md)、[Prepare2](../../reports/webgpu-4dgs-viewer/phase3/step127/step127-prepare-validation2/step127-prepare-validation2-report.md)を参照する。
- **確かめた成果と未達。** 6原本の正式保存、独立読戻しとCPU比較に成功した。小診断は独立CPU期待値に適合し、continuousのJSONとnative PNGは確定要求・世代・入力に結合した。固定全点の初期カメラ・時刻16.6では同条件CUDA画像とのRGB最大差1 LSB、1 LSB超0画素。ユーザーが指摘した通常操作の不成立は残る。数値と資格は[Investigation1](../../reports/webgpu-4dgs-viewer/phase3/step127/step127-investigation1/step127-investigation1-report.md)を参照する。
- **確認済みの待ちと未確定の主因。** 約12.647秒／8.368秒は停止中のbase／light品質比較2要求のsample→提示で、ドラッグ平均・FPS・GPU単体時間を測った値ではない。sort・合成・提示を含む長いhost区間と、可視制限後も候補数・参照容量に応じて残る仕事を確認した。CPUの構築／投入、GPU処理、queue待ち、pipeline準備の各寄与は未分離。Step126・Phase 2・Step124の値は各条件の実績として扱う。

- **Phase 3参照版の実機証拠。** Fix13 run1の4要求と最終世代の通常JSON／PNGは独立照合済み。入力から提示は11.09～11.29秒。計測ONの2要求でsortは5.54～5.69秒、合成は3.15～3.17秒。sortは計測したGPU区間の約64%で、計算自体と区間内の投入待ちの寄与は未分離。初回collectorは相対grant指定で失敗し、同じ保存入力の独立照合が後で成立した。初回のreceiptと既存の `accepted=false` は当時の記録として保全する。 [Validation2](../../reports/webgpu-4dgs-viewer/phase3/step127/step127-validation2/step127-validation2-report.md)・[計測証跡](../../reports/webgpu-4dgs-viewer/phase3/step127/step127-validation2/timing-analysis.json)
- **コードとCPU対照。** 予約容量に基づくsort発行を製品入口で再現した。834→576件の局所削減案は比較材料で、採用は未決定、時間短縮は未計測。固定checkoutのOSSコード比較も再設計の根拠であり、Step127終了時点では同一入力での実機性能・互換性は未検証だった。その後の隔離比較は[V20・V21](#phase35-v20-v21)を参照する。 [Investigation5](../../reports/webgpu-4dgs-viewer/phase3/step127/step127-investigation5/step127-investigation5-report.md)・[Phase 3.5の方式比較](phase3_5_webgpu_redesign_plan.md#phase35-options)

[2026-12-04の改訂方針v2](../../reports/webgpu-4dgs-viewer/phase3/step127/step127-docsync1/step127-docsync1-advisor-policy-v2.md)は、原因を切り分けて是正範囲を判断するまでの経緯として扱う。局所Fixを続けるかを判断する段階を経て、通常経路全体の構成変更を[Phase 3.5](phase3_5_webgpu_redesign_plan.md)へ移管する方針を承認した。Step125・126の限定受入れと、Step127の有用な修正・検証の依存を保全する。

<a id="step127-closure-conditions"></a>
### Step127の終了成果と反映順序

1. **参照実装と検証結果。** Step125・126の限定受入れと、Step127の限定接続・修正・保存検証を、各実行版・条件ごとの比較・再現用の参照として受け入れた。終了整理で当時の製品182ファイルとFix13の封印済み配信の一致を確認した。Step125・126とStep127 Prepare2の画像検証は別の保存版に属する。実装・依存・入力・候補・原本・readerと検証範囲は[参照対応記録](../../reports/webgpu-4dgs-viewer/phase3/step127/step127-closure-design1/reference-baseline.json)へ結ぶ。
2. **原因分析。** 処理・データ・待機の流れ、上記の実測区間と容量依存の発行構造、個々の時間寄与が未分離である点を終了成果に含める。追加GPU計測・再取得・局所性能Fixを終了の必須作業にしない。
3. **支援処理の維持・退役と移管。** 終了受入れ前の追加コード整理は不要と判断した。参照再現・独立読戻しに必要な版と依存を保持し、入力由来・tile領域・保存世代・取消・資源寿命などの回帰や明示診断を用途に応じて維持する。一回限りの候補配信・案内・収集入口は履歴に保全し、将来の標準取得手順には継承しない。初回collectorの失敗と独立読戻し成功は両方を保存する。共有経路をまたぐ整理は[§12](#viewer-verification-cleanup)、通常操作・再生の未達は[Phase 3.5計画](phase3_5_webgpu_redesign_plan.md)へ渡す。
4. **正本・受入れ・Git・進捗記録。** DocSync3の後、相談役の文書レビュー、ユーザーの研究Git反映、push後の実remote照合とViewer全体・Phase単位の進捗反映を終えた。原本・manifest・receipt・grantと旧報告の `accepted=false`、失敗・未確認の記録は当時の証拠として維持する。 [Step127・範囲変更後Phase 3の完了報告](../../reports/webgpu-4dgs-viewer/phase3/step127/step127-completion1/step127-completion-report.md)

「残りは操作接続中心でPhase 3はほぼ完了」という旧概算は当時の評価として残す。Phase 3の完了は受入れ済みの参照成果の範囲であり、通常操作・連続再生の実用性は[Phase 3.5計画](phase3_5_webgpu_redesign_plan.md)の対応範囲で評価した。以下に各版の実績と実機認可の履歴を残す。

<a id="phase35-validation-status"></a>
### Phase 3.5の現在地（2026-12-23 JST）

[最終受入れと適用範囲](#phase35-final-acceptance)を参照。以下の実績・失敗・訂正は、各版で実際に使った入力・設定と対応付けて読む。

**Step1「新WebGPU経路での通常利用の確立」は本人が機能受入れ済み。** [方式比較と選定](#phase35-v22)から[実装・初回V23・正式A/Bと保存・重畳V24](#phase35-f-results)、[最小接続V25・V26](#phase35-design29)、[正式Cの補完V27](#phase35-v27)、[通常版の本人確認V28](#phase35-v28)までが対象。[受入れの根拠と限界](#phase35-accepted)・[Step1完了とStep2の移行](#phase35-step2)・[Step2の完了](#phase35-step2-completion)・[Step3の版別実績と残課題](#phase35-remaining)を参照。運用は[Phase規則](governance/phase35-rules-ja.md)、Step1の評価目的・本人判断は[承認範囲](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-docsync1/step1-docsync1-instruction.txt#L8)と[主計画§5〜7](phase3_5_webgpu_redesign_plan.md#phase35-evaluation)、実機の取得原則は[検証設計§6.1](viewer_real_device_validation.md#viewer-evidence-first)を参照する。

#### 旧開発入口の履歴（帯別処理）

以下の起動指定と証拠は当時の配信版に属する。[V19の部分証拠](#phase35-v19)、[V20・V21の隔離比較](#phase35-v20-v21)、[Implement13・V22のF/C比較](#phase35-v22)も各版の実効条件で読む。

- **開発入口とCPU回帰。** 詳細設計と事前横断整理を経て、採用Bの `#phase35` に自前WebGPU backendを接続した。操作・再生・停止・時刻選択・保存の接続をCPUで検証した。明示評価用は `#phase35-eval`／`#phase35-eval-on`。[設計報告](../../reports/webgpu-4dgs-viewer/phase35-design1/phase35-design1-report.md)・[整理報告](../../reports/webgpu-4dgs-viewer/phase35-cleanup-implement1/phase35-cleanup-implement1-report.md)・[実装報告](../../reports/webgpu-4dgs-viewer/phase35-implement1/phase35-implement1-report.md)
- **入力とCPU対照。** 入力は採用Bの4D Gaussian総数3,248,901個。実ローダーで配信候補の163経路と入力の同一性を確認した。別のCPU小場面は保存画像の全230,400画素を独立照合し、RGB最大差0・alpha 255を確認した。stride 8では常駐候補406,113個、MaxVisible上限30,000個。実採用数は要求ごとに確認する。[入力総数の原記録](../../reports/corrected-4dgs/phase4/step20/step20-implement1/reference-run/bundle/population.json)・[ローダー照合](../../reports/webgpu-4dgs-viewer/phase35-prepare-validation1/cpu/logs/adopted-publication-verified/stdout.log)・[準備報告](../../reports/webgpu-4dgs-viewer/phase35-prepare-validation1/phase35-prepare-validation1-report.md)
- **環境の証拠。** [デスクトップ](../../reports/environment/edge-webgpu-desktop-validation1/edge-webgpu-desktop-validation1-report.md)と[VS Code](../../reports/environment/edge-webgpu-vscode-validation1/edge-webgpu-vscode-validation1-report.md)で確認した4,096画素の小試料は環境確認に限る。Viewerが実際に使った機器と配信は試行別に照合する。

**初回枠は使用済み。** `phase35-first` run 1の[本人認可原本](../../reports/webgpu-4dgs-viewer/phase35-validation1/browser-authorization.json)は発行時の `operator=user`、`authorized-not-executed`、`accepted=false` を維持する。[V2の委任認可](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation2/step1-validation2-authorization.json)と[開始印](../../reports/webgpu-4dgs-viewer/phase35/step1/phase35-first-run1.started)により同枠を一度使用した。[候補票取得でEdge起動前に停止](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation2/step1-validation2-advisor-result-review.md)。描画未到達でも初回枠は復活しない。

**合成の局所比較は終了。** [V13の隔離復像](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation13/step1-validation13-advisor-result-review.md)には値の取得と診断の複合差があった。[V17の正逆両巡](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation17/step1-validation17-advisor-result-review.md)で合成内診断なしの対は記述子側8語の先行保持（B1、変更X）で復像し、診断ありの別対は要求側7語の先行保持だけでは両方とも空だった。[Fix9](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-fix9/step1-fix9-advisor-result-review.md)はXだけを開発入口の合成に反映。オフラインで生成WGSLと実効配線、旧面保持、拒否・取消と保存を照合した。処理系内部の原因、変更の唯一性、方式の優位は未特定。[主計画§2.2の選択と確定](phase3_5_webgpu_redesign_plan.md#phase35-layers)を参照する。

**V18はG0まで。** [Implement10の実機結果](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation18/step1-validation18-advisor-result-review.md)は専用Edge・RTX 3080 Ti Laptop GPU、`#phase35-eval` direct、GPU計時OFF、採用Bの初期view04・停止16.60秒、通常品質。要求1・世代1・epoch 1で内部確定し、K＝406,113、V＝A＝4,941、R＝20,495、8帯、検査語340。[画面原本](../../reports/webgpu-4dgs-viewer/phase35-step1-validation18/G0.png)のUI外529,600画素で非黒55,408、V7の作業面を2倍にした画像およびV17 B1両巡の交換前主面と同じ露出域でRGB差0。UI下392,000画素、原寸全面・合成時alphaは未観測。[画素照合](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation18/pixel-analysis.json)

標識の上端が目標352に対し352.0062561035156 CSS pxで、[整数位置の検査](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-implement10/evidence.py#L383)がPNG保全後・復号前に停止した。混色444画素を含む標識から事後に緑・16.60・世代1を読めたが、当時の結果は維持する。Start以降の操作0、G1・4原本・実測sessionと独立readerは未到達。所有終了、[当時の判定](../../reports/webgpu-4dgs-viewer/phase35-step1-validation18/result.json)は `incomplete-requires-review`、終了値2、`accepted=false`、`performanceEligible=false`、[残枠0](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation18/entry-result.json)。

<a id="phase35-v19"></a>
#### V19の到達点と不足

[Design17](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design17/step1-design17-advisor-result-review.md)を受けた[Fix10](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-fix10/step1-fix10-advisor-result-review.md)は製品外接続を修正し、固定配信187件・入力163経路と製品版を維持した。V18のG0原本でStartを選ぶまでをオフラインで照合し、その先は模擬した。固定版を示す[候補票](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-fix10/seal.json)は実行権限を含まない。[固定版の実機手順](viewer_real_device_validation.md#viewer-step1-direct)

**V19は1系列を使用済み、残枠0。** [開始印](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-fix10-direct.started)・[実行報告](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation19/step1-validation19-report.md)・[相談役レビュー](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation19/step1-validation19-advisor-result-review.md)・[独立照合](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation19/step1-validation19-advisor-review-evidence.json)。専用Edge・RTX 3080 Ti Laptop GPU、Fix9を含む `#phase35-eval` direct、GPU計時OFF。採用Bの初期view04・停止16.60、通常品質の一条件で、以下を確認した。

| 対象 | 取得できた証拠 | 判定の限界 |
| --- | --- | --- |
| [初回G0](../../reports/webgpu-4dgs-viewer/phase35-step1-validation19/G0.png)・[停止再描画G1](../../reports/webgpu-4dgs-viewer/phase35-step1-validation19/G1.png) | 世代・epochは1→2、選択検査語340→681。両要求ともK＝406,113、V＝A＝4,941、R＝20,495、8帯。UI外529,600画素で保存PNGの2倍nearestとRGB差0 | UI下は未観測。標識は事後に緑・16.60と各世代を読めたが、小数座標と混色があり既定の厳密検査は両方不成立 |
| G1の[通常保存PNG](../../reports/webgpu-4dgs-viewer/phase35-step1-validation19/browser-originals/1/phase35-direct-run1-phase35-native.png)と[record](../../reports/webgpu-4dgs-viewer/phase35-step1-validation19/browser-originals/2/phase35-direct-run1-phase35-record.json) | 世代2の確定と同一textureの選択層2・物理添字1のコピー記録が整合。原寸640×360を独立復号し非黒18,060画素、全alpha 255、V7作業面と全RGB差0 | コピー元は提出時の製品記録。保存前の生alpha、独立GPUトレースは未取得。V7との一致だけでは4D数式全体の正しさを示せない |

[子ログ](../../reports/webgpu-4dgs-viewer/phase35-step1-validation19/edge.jsonl)941〜961行と[親ログ](../../reports/webgpu-4dgs-viewer/phase35-step1-validation19/timeline.jsonl)を照合した[Investigation6](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-investigation6/step1-investigation6-report.md)と[レビュー](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-investigation6/step1-investigation6-advisor-result-review.md)によると、保存2件の通知後、Fix10が追加ページ通知を共通異常として元Viewerの状態確認を打ち切った。通知の発生元と、その後も元の文書を安全に操作できたかは不明。終了開始時に2件とも書込み未決着で、終了処理中に完送した。Saveの正常応答は得られず、Finishは未発行。expected・seriesとGPU履歴は未取得で、4原本の共有・collector・系列の独立readerには進んでいない。

専用ブラウザの解放記録はある。終了照合で同じPIDを再使用した別のWindows個体1件の帰属が不明で、所有終了の総合確認は未成立。これは履歴欠測より後の別件である。[取得時の判定](../../reports/webgpu-4dgs-viewer/phase35-step1-validation19/result.json)は `incomplete-requires-review`、終了値2、`accepted=false`、`performanceEligible=false` のまま。旧Fix13停止Q0・18.89との速度比、純通常入口の実用性、連続再生は判定できない。

<a id="phase35-v20-v21"></a>
#### V20・V21　採用Bの隔離比較

[Design21](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design21/step1-design21-advisor-result-review.md)と[Design22](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design22/step1-design22-report.md)から、[Implement11](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-implement11/step1-implement11-report.md)・[Implement12](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-implement12/step1-implement12-report.md)で比較用の入口を開発入口から分離した。**V20は9入口、V21はBevy 5版を各1系列使用済み。いずれも残枠0、`accepted=false`、`performanceEligible=false`。** 以前の失敗記録は維持する。

- [V20開始印](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation20/v20.started)・[報告](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation20/step1-validation20-report.md)・[相談役レビュー](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation20/step1-validation20-advisor-result-review.md)。現行、Radix、WebSplatter、4dgaussianで時刻・視点変更による画像変化と復帰を確認。Bevy 5版は共通ホストが初回1更新目の未ロード通知各10件で準備を打ち切った。原寸と画面は黒、ガウシアン描画と3対の効果は未確認だった。
- [Fix11](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-fix11/step1-fix11-advisor-result-review.md)は同一要求内で対象の非同期準備を待つよう接続を修正し、[実ラベルによる事後照合](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-fix11/step1-fix11-scatter-report.md)も訂正した。[V21開始印](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation21/v21.started)・[報告](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation21/step1-validation21-report.md)・[相談役レビュー](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation21/step1-validation21-advisor-result-review.md)。5版とも初回に同じ通知があり、2更新目は整列15発行、3更新目に再び整列15発行と間接描画を確認した。接続変更の個別の寄与は未分離。記録40要求で最終更新の実発行と原寸・実画面を照合した。後巡・追従の733要求に命令列はなく、発行の有無を推定しない。

研究席の専用Edge・RTX 3080 Ti Laptop GPU。採用B、初期view04・停止16.60秒、黒、SH0/0、stride 8、内部640×360。同条件の再描画、16.50→16.70→16.60、水平＋3度と元姿勢を記録あり・診断コピーなしの順に比較し、10秒追従後に停止した。[時刻と件数の根拠](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design23/step1-design23-advisor-evidence.json)・[9方式の画像](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation21/step1-validation21-advisor-comparison.html)

| 実描画した系列 | 10秒内返却 | 全返却／追従入力 | 追従中央値 ms | 停止1回 ms | 後巡6操作中央値 ms | 初回／うち注視点 秒 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| V20 現行開発版 | 123 | 124／1,183 | 97.65 | 38.6 | 21.00 | 22.85／14.88 |
| V20 GPU 4D＋Radix | 554 | 555／1,183 | 23.00 | 24.3 | 8.85 | 23.66／14.97 |
| V20 GPU 4D＋WebSplatter | 388 | 389／1,196 | 28.50 | 40.0 | 8.35 | 22.96／15.10 |
| V20 4dgaussian＋係数変換 | 229 | 231／1,196 | 50.80 | 50.4 | 7.55 | 24.88／15.61 |
| V21 Bevy U | 144 | 145／1,143 | 78.00 | 69.6 | 28.85 | 25.97／15.37 |
| V21 M1 | 151 | 152／1,116 | 81.85 | 78.1 | 24.10 | 25.54／15.54 |
| V21 M1k | 147 | 148／1,136 | 79.45 | 52.5 | 25.25 | 25.93／15.74 |
| V21 M2 | 124 | 125／1,128 | 86.50 | 71.9 | 18.85 | 26.29／16.16 |
| V21 M3 | 132 | 133／1,143 | 82.10 | 74.7 | 22.80 | 26.13／16.08 |

返却はページでの処理完了。追従・停止・後巡は入力採取から返却まで、初回は起動呼出しから返却まで。全返却には10秒を越えた分を含む。入力の置換と採用時刻、後段仕事量、待ちと観測負担が異なる。GPU採用と提示完了を対応付けた実提示数、表示FPS、GPU単体時間、統合後の速度や実用性には換算できない。Radixは追従と停止に利点を示した一方、初回は現行より約0.81秒長かった。Radixの初回時間の約63%を全件の注視点計算が占めた。

- **選別と合成。** 初回の現行V＝A＝4,941、R＝20,495。Radixの圧縮後とWebSplatterの可視数は各4,693。差248から脱落行や両者の元行一致は決まらない。Radix比較版には元順上限の接続がない。4dgaussianは6,640件中、負時差3,193件の画素寄与が未確認。
- **原寸と保存。** 両比較で通常JSON／PNGを照合したのは[V20現行の停止epoch 14・世代139](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation20/same-generation.json)だけ。他方式の観測用コピーとは区別する。現行保存像に対する停止原寸のRGB差はRadix 7,914画素、WebSplatter 2,703画素、最大はともに8。WebSplatterの右端38列の帯は外部画面だけに現れた。現行を独立の正解像とは置かず、別条件の旧Fix13停止Q0の合否を推定しない。
- **Bevyの対照。** 初回はU→M1の共分散の積順で19,813画素、M1k→M2の整列中心で7,325画素、M2→M3の整列尺度で1,701画素が変わった。M1→M1kは配線差もある。Uでは直交回転なら積順により時空間交差項が消える。補正版も末尾31個を含む406,144個を全長整列・間接描画した。M3と現行の停止原寸の最大差は112。色・投影・合成等の寄与は未分離である。

[Design25の原本再照合](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design25/step1-design25-advisor-result-review.md)では、V20の現行とRadixの追従中、ページ内の要求番号が同じ65組のうち、実効時刻と投影44語の両方が一致した組は0だった。別々の採番なので、番号だけで同じ描画入力を特定できない。他の組合せの一致は不明で、新候補の結果も示さない。

#### Design25時点の比較方針（V22後の現方針は後述）

[Design23](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design23/step1-design23-advisor-adoption-policy.md)は固定混合を先に検討し、[Design24の全体設計](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design24/step1-design24-report.md)と[当時のレビュー](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design24/step1-design24-advisor-result-review.md)は打切り規則の差から互換合成を先に推した。**両方の優先順位を撤回した。** 全件注視点から4D評価、整列、提示・確定と同世代保存までの共通設計を継ぎ、合成後段は採用Bで実機比較してから選ぶ。[Design25改訂方針](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design25/step1-design25-advisor-comparison-policy.md)・[SE詳細設計](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design25/step1-design25-report.md)・[相談役レビュー](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design25/step1-design25-advisor-result-review.md)

<a id="phase35-v22"></a>
#### Implement13・V22　隔離比較まで完了

[Implement13](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-implement13/step1-implement13-report.md)で共通前段・二後段と取得・独立照合を隔離実装し、オフライン回帰と[レビュー](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-implement13/step1-implement13-advisor-result-review.md)を経た。[V22の認可](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation22/step1-validation22-authorization.json)で採用Bを専用Edge・RTX 3080 Ti Laptop GPUで比較した。詳細F→C、軽量F→C・C→Fの順で**各方式3系列を消費、残枠0**。標準・開発入口の変更はない。[実行・独立照合報告](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation22/step1-validation22-report.md)・[実測表](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation22/step1-validation22-tables.md)・[相談役レビュー](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation22/step1-validation22-advisor-result-review.md)

- **同じ整列済み列。** 軽量正逆の温間22対すべてでFの後段が短く、対内差の中央値は正順3.7 ms、逆順4.3 ms。旧Fix13停止Q0との原寸RGBはCが全画素一致、Fは1,548画素に差があり、うち1画素で2階調差。当時の最大1階調条件との不適合は原記録に残す。現方針では旧式互換性とF自身の式の精度を分ける。断面は統合後の正式な保存PNG試験を代替しない。
- **同じ操作。** 全3,642対で実入力が一致し、両側が提出した3,641対で実効語が一致した。軽量の提示間隔p95差は各姿勢で0.9 ms以内。事前表とカメラ値に差があり、固定readerは保存12対の照合を保留した。提示履歴・保存元・JSON／PNGから独立に全12対の世代とRGBを確認した。固定判定は維持し、通常入口の性能や本人の体感は未評価。

<a id="phase35-next"></a>
#### Design27の方針反映と当時の計画

利用者の「正本と全体設計・方針設計を更新し、その後詳細設計をCODEXにさせる命令文を作成」の指示に基づき、[DocSync7](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-docsync7/step1-docsync7-report.md)で[主計画](phase3_5_webgpu_redesign_plan.md)と依存文書へDesign27を反映した。真の4D評価＋固定Radix下位処理＋Fを新通常経路に選ぶ。旧全件注視点、163経路の監査、証明成功への依存を通常起動・提示・保存から外し、保持済み保存は後の世代更新だけで破棄しない。旧Q0一致は互換性指標、Fの実装精度は同式の独立参照で評価する。

[Design26](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design26/step1-design26-advisor-overall-policy.md)・[Design27原案](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design27/step1-design27-advisor-overall-design.md)・[V22後の推奨](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation22/step1-validation22-advisor-adoption-policy.md)は経緯として保全する。原案の「未採用」は当時の状態で、正式方針は主計画が所有する。失敗例は[各層の事例](governance/phase35-failure-cases-ja.md)へ結ぶ。方針反映は技術的解決・速度改善・再発防止の実証ではない。

DocSync7時点の[主計画§7](phase3_5_webgpu_redesign_plan.md#phase35-step1-pdca)に沿う計画を下記に残す。当時はV22各方式3系列を消費済みで、新規実機枠はなかった。現状は[Step1の受入れ記録](#phase35-accepted)を参照する。

1. VS Code担当による読込みから保存・研究用取得までの詳細設計と相談役の全体レビュー。当時の次の命令の範囲は詳細設計報告まで。
2. 別途命令による一方式の開発入口への実装・統合とオフライン回帰。その後、認可された[初回系列・正式三評価](viewer_real_device_validation.md#viewer-step1-selected)、通常入口での本人確認とStep1受入れ。
3. Step1受入れ・完了処理後に別途判断する[Step2の標準入口移行・旧実装の最終整理](phase3_5_webgpu_redesign_plan.md#phase35-cleanup)。

<a id="phase35-f-results"></a>
#### 開発入口の通常Fと実機で確認した範囲

[Design28](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design28/step1-design28-report.md)・[レビュー](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design28/step1-design28-advisor-result-review.md)で読込みから初提示、視点・再生、停止・選択、表示面と保存の寿命を詳細設計した。[Implement14](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-implement14/step1-implement14-report.md)・[レビュー](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-implement14/step1-implement14-advisor-result-review.md)で採用Bの `#phase35` に統合し、オフライン回帰を実施した。場面と表示状態から真の4D評価、固定Radixの下位処理と固定混合Fへつなぐ。操作距離の取得を初提示から分離し、表示した世代の像と状態を押下時に確保する。実機の記録はそれぞれの観測付き取得版に限る。

**初回V23** [1系列の報告](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation23/step1-validation23-report.md)・[レビュー](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation23/step1-validation23-advisor-result-review.md)。採用B、初期view04・停止16.60秒で初回表示、同条件の新要求による再描画、確定要求2からの通常保存を確認した。JSONの状態と実要求が対応し、PNG全230,400画素のRGBはコピー元・原寸と一致した。実画面はUIに覆われない範囲で照合した。初回1系列は使用済み。性能・連続操作の評価には使わない。

**正式三評価V24** [実機報告](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation24/step1-validation24-report.md)・[レビュー](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation24/step1-validation24-advisor-result-review.md)。1系列18枠の取得と所有終了、独立照合を終えた。**18枠使用済み・残り0。** 下表のA・B・Cは評価区分で、合成方式の符号とは別である。

| 対象 | 有効な証拠 | 限界・欠測 |
| --- | --- | --- |
| A　正しさ | 20断面で元行・選別、実キーの安定順、間接引数、原寸とcanvasの対応を確認。独立Fとの原寸RGB最大差は断面ごとに0または1階調。 | 新しい許容差は定めない。旧Q0は黒マスク一致、1,548画素に差、青1成分で差2（90→92）。旧互換の最大1階調条件は未達。 |
| A-q0　復元表示 | 場面交代で同じ面番号・z順となった。復元前後の画面、公開世代、実面とコピー元から実露出と保存元を別途支持する。 | 変更通知による裏付けは欠測。[固定readerの結果](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation24/step1-validation24-report.md#L94)は `confirmedSurface=false`・`within2s=null` を維持。コピー一致や露出の補足で時間資格を補わない。 |
| B　構成改善 | 温間停止Q0・同じ実効設定のOFF 2対。採取から対応queue完了まで旧13,444.3／10,913.4 msに対しF 18.5／19.2 ms。旧1,431提出からFは1提出。Fの測定要求は256 B、粒子再転送・後段発行用の件数読戻しなし。 | 定常の発行・転送・同期の改善を支持する。観測負担があり、起動倍率、無観測性能、連続FPSへ外挿しない。 |
| C　実用性 | 代表・近接各3回。観測できた停止・最終選択の確定と対応保存の両生成は個別時間条件内。独立の可視面切替記録も残った。 | 全6回で予定40入力中2件応答、3件目は待ち上限を超えて停止後に実着、37件未発行。回転・ズームの要求なし。履歴欠測もあり、正式な提示間隔・古さ・追従は判定できない。通常F自体の速度不足とは断定しない。 |
| 保存・重畳O | 保存10対で実要求とJSON、実コピー元とPNG全RGB、生成物と外部受信20件を照合。重畳時には元PNGの生成完了前に次世代を公開し、元面への次の描画も提出した。 | 元面の次の公開はPNG生成後。保存の成立だけで連続操作や全要求の提示を認定しない。 |

<a id="phase35-design29"></a>
#### 最小接続で確認した範囲と残課題

[Design29 v2](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design29/step1-design29-report-v2.md)の[設計レビュー](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design29/step1-design29-advisor-result-review.md)を経て、[Implement15（I15）](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-implement15/step1-implement15-report.md)で入力制御と原本回収を通常Fの外に実装し、[オフライン回帰](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-implement15/step1-implement15-advisor-result-review.md)を終えた。

<a id="phase35-v25"></a>
**V25の実機結果。** [近接1系列の報告](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation25/step1-validation25-report.md)・[結果レビュー](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation25/step1-validation25-advisor-result-review.md)。I15の最小接続で実施し、**1/1使用済み・残り0**。

- 再生中に予定40入力がすべて停止前に届き、視点が変化した。再生前と保存後の予定外移動2件とwheelの送出値・実着値の差があり、入力全列の厳密一致は偽。停止時の4.85秒と再選択した16.60秒はデータ時刻である。
- 保存押下時の確定面（scene 2、要求1266、epoch 5、write 422）に通常JSONと640×360のPNGが対応した。各1件を受領し、追加回収は0。停止時の撮影はwrite 421から422をまたぎ、最終撮影は先行撮影と競合して見送られた。保存付近の安定した同世代画面との比較は欠測。
- 最終撮影の見送りより後、JSONとPNGの通知の間に追加ページ通知があった。終了前の再確認でページが2件あり、旧条件が成立しなかった。終了値2と旧readerの `releaseConfirmed=false` を維持する。別途、Viewerと専用contextの終了を確認し、専用ブラウザ・profile・所有プロセス・待受の確認範囲で残留は観測されなかった。追加ページの生成原因は不明。

<a id="phase35-design30"></a>
**Design30と新版の到達点。** [設計](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design30/step1-design30-report.md)と[レビュー訂正](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design30/step1-design30-advisor-result-review.md)を[Implement16（I16）](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-implement16/step1-implement16-report.md)に反映し、[オフライン回帰のレビュー](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-implement16/step1-implement16-advisor-result-review.md)を終えた。2ページが残っても元対象で操作・保存・終了が進み、1ページでも元文書や主frameを失えば誤操作を防いだ。撮影を保留しても両原本の書込みが進んだ。保存まで進んだ模擬7条件のうち通常受領は6条件、1条件は不足PNGを既存リンクから回収した。この段階の模擬と、次の実機で観測できた事実を分ける。

<a id="phase35-v26"></a>
**V26での最小確認。** [I16による近接1系列](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation26/step1-validation26-report.md)・[結果レビュー](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation26/step1-validation26-advisor-result-review.md)。**1/1使用済み、残枠0、所有終了確認済み。** 再生中の40入力が届き、停止・16.60秒選択後の確定面（要求1206、write 396）と通常JSON／PNG各1件を照合した。追加ページ通知後もPNGを受領し、追加回収なしで最終画面を1枚取得した。ページの生成原因・存続時間は不明。表示世代は同じでも撮影前後のUI高が18 CSS px変わり、厳密な安定判定は偽。共通露出部の差214画素はx=760に集中した。wheelの値にも差がある。これだけで連続性・速度は判定しない。

<a id="phase35-v27"></a>
#### V27で補った正式Cの実用性

[Implement17（I17）](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-implement17/step1-implement17-report.md)でI16の操作・受領を再利用し、製品外の隔離版に計時を加えた。[実機報告](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation27/step1-validation27-report.md)・[固定読戻し](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation27/readback.json)・[結果レビュー](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation27/step1-validation27-advisor-result-review.md)。認可の時刻形式で開始印前に拒否された回は実機0枠。発行者の訂正後、**1系列6/6枠使用済み、残枠0、全枠の所有終了を確認。** V24のCは当時の未判定を維持する。

代表18.89秒・近接16.60秒の設定を各3回復元した。各回10秒以上の再生中に計画40入力の送出・応答・trusted実着と35回の視点変化を確認し、停止、時刻選択、確定面からの保存まで追った。計7,668要求のうち4,644件は提出前に置換し、3,024件を提出した。停止で失効した6件を除く3,018公開から初回・暖機・停止・選択を分け、再生区間内に採取し実際に公開した2,994件と隣接2,988間隔を照合した。

| 各回で求めた指標 | 6回中の最大値 | [既存目標](phase3_5_webgpu_redesign_plan.md#phase35-evaluation) |
| --- | ---: | ---: |
| 提示間隔p95 | 41.9 ms | 150 ms以内 |
| 両端を含む最長空白 | 79.2 ms | 500 ms以内 |
| 採取から公開までの古さp95 | 42.8 ms | 250 ms以内 |
| 停止から確定 | 43.1 ms | 500 ms以内 |
| 時刻選択から確定 | 6.3 ms | 500 ms以内 |
| 保存開始からJSON／PNG両生成 | 76.1 ms | 2,000 ms以内 |

**正式Cは指定条件で成立。** 固定readerは保存後のボタンなし移動8件も数え、全6回で `conditions=null`、`metricsMet=false`。取得報告の総合保留・`performanceEligible=false` も残す。相談役は全イベントを調べた[区間別照合](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation27/step1-validation27-advisor-result-review.md#L25)を採用した。全間隔と古さの独立再計算は保存済み集計と一致した。計画240入力は再生区間内で完結し、区間外8件の前後で姿勢・表示・再生状態の変化も新要求もなかった。wheelの送出値と実着値の差は残し、符号と実軌道を照合した。全列の厳密一致や無計時版のFPSを示すものではない。

通常保存6対は選択確定時の表示面と対応した。UI高の変化で `stable=false`、`sameAsPress=false` は維持した。共通露出部431,850画素で差は代表158・近接214画素、いずれもUI右端x=760の1列。UI下、全フレームや物理画面の走査までの一致は未証明。

<a id="phase35-v28"></a>
#### V28の通常版と本人確認

[専用Edgeの起動](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation28/step1-validation28-start-report.md)から[終了・独立照合](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation28/step1-validation28-completion-report.md)まで**専用1セッション使用済み、再起動なし、終了済み**。専用Edge・一時profile・Node・待受の残留なし。初期view04・16.60秒、stride 8・scale 0.5で開いた。計時接続・入力監視・自動操作・撮影はなく、端末とCDPの機種照合に限る。個別GPUDeviceや中間列は捕捉していない。

- **通常出力。** 本人の自由姿勢、32.34秒、stride 32、scale 0.25、原寸320×180、候補K＝101,529。確定した要求8375、write 4950の[JSON](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation28/scene1-frame4950-save1.json)と[PNG](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation28/scene1-frame4950-save1.png)を1対受領した。独立FとのRGB一致57,041／57,600画素、残る559画素は最大1階調差（黒・非黒の違いは15画素）。[終了レビュー](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation28/step1-validation28-completion-advisor-result-review.md)時点の画面欠測と、旧readerでのbinding・copy・nativeの未照合は残す。この対は正式計時の対象外。
- **本人所見。** 終了レビュー後に、見た目・操作感・速度とも問題なしとの評価を得た。[本人の発言と解釈](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation28/step1-validation28-step1-acceptance-summary.md#L40)は画像の自動照合と別の根拠である。

<a id="phase35-accepted"></a>
#### Step1の機能受入れと適用範囲

2026-12-18 JST、[Step1総括](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation28/step1-validation28-step1-acceptance-summary.md)と[Investigation7の相談役レビュー](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-investigation7/step1-investigation7-advisor-result-review.md)を踏まえ、[本人が今回の適用範囲と制約を前提にStep1を受け入れた](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-docsync10/step1-docsync10-user-acceptance.md)。方式比較・選定から開発入口への統合、三評価、本人確認までの機能成果に対する判断である。取得時・総括時の `accepted=false`、固定readerの否定、失敗・欠測と旧Q0の不一致は当時のまま保全する。

| 移行前の基準 | 確認範囲 |
| --- | --- |
| 版 | Design28／Implement14（I14）の通常F。`demo/4dgs_gpu_viewer.html?adoptedProfile=adopted-b-continuous#phase35`。[版照合](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation28/step1-validation28-step1-acceptance-evidence.json)で未コミット分を含む通常Fの38ファイルが固定配信と一致。[V24配信表](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation24/routes.json)・[V28候補](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation28/candidate.json)を併用し、HEADだけに依存しない。 |
| 機器・入力 | 研究席Windows 11 Pro、専用Edge 158.0.4370.61、RTX 3080 Ti Laptop GPU、driver 32.0.16.1742、AC（V28はBalanced）。採用B SPL4 v2、view04、黒背景、SH0/0、duration 33秒、divisor 1。 |
| 三評価の基本品質 | stride 8、MaxVisible上限30,000、scale 0.5、原寸640×360、提示1280×720 nearest。入力3,248,901 Gaussian、常駐406,113件。実効strideによる毎要求の候補K、上限前の可視V、元行順で上限まで採るAを区別。[調整範囲](phase3_5_webgpu_redesign_plan.md#phase35-evaluation)内の全組合せ・全時刻・全姿勢の性能保証はない。 |

<a id="phase35-limits"></a>
**起動・待ち・規模の制約。** [Investigation7報告](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-investigation7/step1-investigation7-report.md)・[検証記録](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-investigation7/step1-investigation7-verification.json)に基づく。

- V28の待受からreadyまでの外側の1例は2,053 ms。ページ準備、読込み、初提示、保存可能UI・機器確認を含む。開始印からの約12,894 msには先行する端末照合・配信準備・Edge起動等も含む。V24の初提示6.39〜6.69秒は機器照合と読込みが重なった。機器照合分を単純に引いて純起動時間や冷間倍率は算出できない。
- 定常はGPU内で真の4D評価・投影・選別・間接整列・描画・固定混合を行う。先行1件の完了と異常確認、公開または失効まで次は提出せず、未提出の最新1件を保持する。V27の完了通知→公開は各回p95が0.2〜0.3 ms。次要求が既にあった1,779区間の公開→次提出戻りは各回中央値0.2〜0.3 ms。提出戻り→通知にはGPU処理・queue・通知・JS再開が混在し、寄与は未分離。待ちゼロや最適稼働は保証しない。
- 正式C（V27）の再生中は最大V＝6,674で上限切捨てなし。V24の実GPU境界試料でV＝30,001から先頭A＝30,000の採用と整列を確認した。常時3万件・高被覆の再生性能、stride 1全点高速化は未実証。母列・固定容量・面寸法と[deviceの制約](phase4_and_later_scalability_design.md#viewer-phase-boundary)は当時の軽量構成についての知見。[Step3](#phase35-remaining)では当初全点用の配置を分け、改訂後のImplement2で共通化した。現範囲の意図しない欠落・誤保存・操作障害はPhase 3.5で扱う。

<a id="phase35-step2"></a>
#### Step1の完了とStep2の現在地

2026-12-18 JST、[相談役の文書レビュー](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-docsync10/step1-docsync10-advisor-result-review.md)後、本人の研究Git反映・push、実remoteとの照合、相談役による進捗反映まで終了した。[Step1完了報告](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-completion1/step1-completion-report.md)の完了版と[受入れ時の取得版・設定](#phase35-accepted)を移行前の基準とする。同報告の「Step2は未着手」は完了処理時点の記録である。

**Step2の旧案とその記録。** [Design1](../../reports/webgpu-4dgs-viewer/phase35/step2/step2-design1/step2-design1-report.md)に沿う[Implement1報告](../../reports/webgpu-4dgs-viewer/phase35/step2/step2-implement1/step2-implement1-report.md)・[全増分](../../reports/webgpu-4dgs-viewer/phase35/step2/step2-implement1/step2-implement1-incremental.diff)・[オフライン検証](../../reports/webgpu-4dgs-viewer/phase35/step2/step2-implement1/step2-implement1-verification.json)に残るDocSync1直前の未コミット変更は41件（変更16・新規11・削除14）。

- Implement1は無指定で通常Fを選び、開発指定との互換と明示評価の分岐を残した。採用B本体とcameraの配信、品質設定、先行選択の遅着対策、対応保存の復元、交換・終了を接続し、帯版本体8本と専用支援6本を除いた。
- [経路判定](../../reports/webgpu-4dgs-viewer/phase35/step2/step2-implement1/step2-implement1-incremental.diff#L3692)・[旧参照画面](../../reports/webgpu-4dgs-viewer/phase35/step2/step2-implement1/step2-implement1-incremental.diff#L3220)・[配信処理](../../reports/webgpu-4dgs-viewer/phase35/step2/step2-implement1/step2-implement1-incremental.diff#L4049)に旧機能への接続があった。旧固定範囲・全点・手動・連続・SH2・WebGL2、旧appと関連する共有部・試験・[手動保存reader](../../reports/webgpu-4dgs-viewer/phase35/step2/step2-implement1/step2-implement1-incremental.diff#L3207)を当時の研究版に残した。模擬での保存対や配信照合は当時の案に対する実績で、移行後の実機証拠ではない。

**改訂後の判断。** [当時の結果レビュー](../../reports/webgpu-4dgs-viewer/phase35/step2/step2-implement1/step2-implement1-advisor-result-review.md)は実装・オフライン回帰を確認した。[Design2](../../reports/webgpu-4dgs-viewer/phase35/step2/step2-design2/step2-design2-advisor-overall-policy.md)は、旧機能を現役で維持する方針とそのまま移行後実機準備へ進める判断を置き換えた。[判断の経緯](governance/phase35-failure-cases-ja.md#p35-step2-lifetime)と旧原本を保全する。

[DocSync1](../../reports/webgpu-4dgs-viewer/phase35/step2/step2-docsync1/step2-docsync1-report.md)で改訂方針を同期し、[Design2詳細設計](../../reports/webgpu-4dgs-viewer/phase35/step2/step2-design2/step2-design2-report.md)と[相談役レビュー](../../reports/webgpu-4dgs-viewer/phase35/step2/step2-design2/step2-design2-advisor-result-review.md)を経てImplement2へ進んだ。

**2026-12-19 JST、Implement2の実装・オフライン回帰は相談役レビュー通過。** [SE報告](../../reports/webgpu-4dgs-viewer/phase35/step2/step2-implement2/step2-implement2-report.md)のレビュー待ちは提出時点の記録。[結果レビュー](../../reports/webgpu-4dgs-viewer/phase35/step2/step2-implement2/step2-implement2-advisor-result-review.md)と[独立照合](../../reports/webgpu-4dgs-viewer/phase35/step2/step2-implement2/step2-implement2-advisor-review-evidence.json)で、Implement1とDocSync1のWIPからの[全増分](../../reports/webgpu-4dgs-viewer/phase35/step2/step2-implement2/step2-implement2-incremental.diff)307パス（変更20・削除287）の復元一致を確認した。

- **標準入口と配信。** [起動案内](../README.md#standard-viewer)の[標準HTML](../demo/4dgs_gpu_viewer.html)から[通常F](../demo/js/phase35_f/entry.js)だけを開く。Step2当時の専用 `build/viewer` は静的資材44件と別置の採用B・view04入力を使う。旧生成物260件を保全し、汎用demo側は17件へ整理した。旧app、旧参照ページと専用経路、詳細shader・計時・traceを外した。投影規約、実効品質と品質UIを共有し、真の4D評価、固定版Radix、固定混合F、通常WGSL 22本の計算条件と[適用範囲](#phase35-limits)を維持した。
- **確認できたこと。** [検証記録](../../reports/webgpu-4dgs-viewer/phase35/step2/step2-implement2/step2-implement2-verification.json)にある17件の実行記録はすべて終了値0。配信処理は同一プロセス内で実際のhandlerを呼んで確認した。旧指定26例の拒否、採用Bの全入力13窓、V28保存の復元条件、設定・交換・失効・終了をオフラインで確認した。押下時の世代1と同じ面を世代3で再利用したCPU模擬試験で、[保存PNG](../../reports/webgpu-4dgs-viewer/phase35/step2/step2-implement2/sim-release/scene1-frame1-save1.png)の独立復号と押下時原寸面のRGB差は640×360で0画素。実機での通常表示と保存受領は後続のValidation1・2で確認した。
- **訂正と保全。** 観測通知の撤去時に未捕捉GPUエラーの処理まで外した箇所は[同作業で訂正](../../reports/webgpu-4dgs-viewer/phase35/step2/step2-implement2/gpu-correction.diff)し、模擬注入で遅着公開・新規保存・意図しない再起動の抑止を確認した。旧Phase 3は旧作業先と該当Stepの固定版、開発F・帯版はStep1の各取得版、旧参照ページは[Implement1復元記録](../../reports/webgpu-4dgs-viewer/phase35/step2/step2-implement1/reconstruction.json)と当時のreaderへ戻る。旧失敗・欠測・否定値を保つ。

<a id="phase35-step2-acceptance"></a>
#### Step2の機能受入れと適用範囲

**2026-12-20 JST、[本人が今回の適用範囲と制約を前提にStep2を受け入れた](../../reports/webgpu-4dgs-viewer/phase35/step2/step2-docsync3/step2-docsync3-user-acceptance.md)。** 対象はDesign2に沿ってImplement2で行った標準入口への移行と旧実装の現役配信・保守の終了。[実装結果の文書レビュー](../../reports/webgpu-4dgs-viewer/phase35/step2/step2-docsync2/step2-docsync2-advisor-result-review.md)後、2026-12-19 JSTに[標準入口での実機確認](viewer_real_device_validation.md#viewer-step2-migration)を行い、下記の両結果が相談役レビューを通過した。

研究席のWindows・専用Edge・RTX 3080 Ti Laptop GPUで、query・hashなしの通常WebGPU Fを使用。採用B（3,248,901 Gaussian）、view04由来のカメラ、SH0/0・黒背景。初期は16.60秒、stride 8、母列406,113件、MaxVisible上限30,000、scale 0.5、原寸640×360、提示1280×720。以下の保存はすべて上限30,000で、各行は保存時の選択時刻と実効品質を示す。

| 確認と通常保存 | 選択時刻 | stride / scale | 原寸PNG | CPU参照とRGB差のある画素 |
|---|---:|---:|---:|---:|
| Validation1 採用B・視点操作後 | 16.60秒 | 8 / 0.5 | 640×360 | 2,383 / 230,400 |
| Validation1 [Step1 V28](#phase35-v28)の本人JSONを復元 | 32.34秒 | 32 / 0.25 | 320×180 | 559 / 57,600 |
| Validation1 ローカルSPL4・camera | 16.60秒 | 32 / 0.25 | 320×180 | 485 / 57,600 |
| Validation2 本人操作・自由視点 | 26.27秒 | 8 / 0.35 | 448×252 | 2,316 / 112,896 |

- **[Validation1の客観確認](../../reports/webgpu-4dgs-viewer/phase35/step2/step2-validation1/step2-validation1-advisor-result-review.md)。** 標準起動、回転・パン・ズーム、約10秒の再生と視点変更、停止・時刻選択、復元、ローカル入力と採用Bへの明示復帰を確認した。[停止直後の選択3.67秒](../../reports/webgpu-4dgs-viewer/phase35/step2/step2-validation1/step2-validation1-report.md#L19)は反映待ちで単独の確定は未観測。その後に選択した16.60秒は世代417で確定した。[3対の独立照合](../../reports/webgpu-4dgs-viewer/phase35/step2/step2-validation1/analysis.json)で押下時の表示世代と保存元が対応し、復元PNGはV28の本人PNGと全バイト一致。復帰後に第4の保存はしていない。ローカル保存の `projectionWords=false` はJSONで符号が落ちたゼロ2語による。数値は一致し、[元入力からの再構成](../../reports/webgpu-4dgs-viewer/phase35/step2/step2-validation1/step2-validation1-supplement.json)で44語すべてが一致した。
- **[Validation2の本人確認](../../reports/webgpu-4dgs-viewer/phase35/step2/step2-validation2/step2-validation2-completion-advisor-result-review.md)。** 計時接続のない通常版での[本人所見](../../reports/webgpu-4dgs-viewer/phase35/step2/step2-validation2/user-completion-request.md)は「特に問題はないと思います」。[通常保存1対と終了報告](../../reports/webgpu-4dgs-viewer/phase35/step2/step2-validation2/step2-validation2-completion-report.md)・[独立照合](../../reports/webgpu-4dgs-viewer/phase35/step2/step2-validation2/analysis.json)で、場面1、確定した書込み世代2333、保存1のJSONと原寸PNGが対応した。選択した26.27秒の実効時刻は26.270000457763672秒（f32）。所見から個々の操作回数や速度を補わない。
- **証拠の範囲。** 両系列とも追加ページ通知が各1件あった。元の対象を維持して保存を受領し、専用Edge、待受、一時profile等の所有終了を確認した。両認可とも使用・終了済みで残枠はない。CPU参照とのRGB差は4対とも最大1階調だった。新たな合否閾値は設けず、CPU件数をGPU実測へ読み替えない。全画面の露出やGPU内部履歴を推定しない。取得時の報告・認可・候補・解析の `accepted=false` 等の否定値、失敗・欠測を保全し、後日の本人判断と区別する。

[通常Fの設計](phase3_5_webgpu_redesign_plan.md#phase35-cleanup)では真の4D評価・投影・選別、固定版Radixの下位処理と固定混合をGPU内で行う。先行1件と最新要求を管理し、初回の操作中心と明示保存の読戻しを定常の描画から分け、毎要求の件数をCPUへ戻さない。[三境界](phase3_5_webgpu_redesign_plan.md#phase35-three-boundaries)は実効時刻と表示断面、描画番号と入力版・時点・元行、実表示面と保存状態の対応である。元行は出所を表し、SPH粒子IDは入力側の対応による。表示色と物理量を区別する。

<a id="phase35-step2-completion"></a>
#### Step2の完了

2026-12-20 JST、[文書レビュー](../../reports/webgpu-4dgs-viewer/phase35/step2/step2-docsync3/step2-docsync3-advisor-result-review.md)通過後、本人が研究版の変更335件（変更30・追加8・削除297）をcommit・pushした。相談役が[実remoteとの一致](../../reports/webgpu-4dgs-viewer/phase35/step2/step2-completion1/remote-verification.json)を確認し、[進捗反映と独立照合](../../reports/webgpu-4dgs-viewer/phase35/step2/step2-completion1/redmine-verification.json)まで終了した。[完了報告](../../reports/webgpu-4dgs-viewer/phase35/step2/step2-completion1/step2-completion-report.md)・[機械記録](../../reports/webgpu-4dgs-viewer/phase35/step2/step2-completion1/step2-completion-record.json)にあるPhase 3.5の概算95％と最終判断待ちは、全点機能の範囲見直し前の記録である。

[当時の整理](../../reports/webgpu-4dgs-viewer/phase35/step2/step2-docsync3/step2-docsync3-advisor-sync-policy.md)で追加Fixや三評価の全面再実行を求めなかった判断は、Step2の確認範囲に限る。Step2では性能を再測定していない。Step1・2の受入れと完了、旧版の再現先、否定値・欠測は維持する。

<a id="phase35-remaining"></a>
#### Step3　全点・任意設定・自動軽量化・保存の統合

[旧二モード版のValidation1](#phase35-step3-validation1)と、[改訂版の実装・オフライン回帰](#phase35-step3-implement2)、[Validation2の客観評価](#phase35-step3-validation2)、[Validation3の本人確認](#phase35-step3-validation3)を版別に読む。[本人の機能受入れ](#phase35-step3-acceptance)は改訂版に限る。

<a id="phase35-step3-validation1"></a>
##### 旧版の実機履歴　Implement1＋Fix1 と Validation1

**2026-12-20 JST、[見直し案](../../reports/webgpu-4dgs-viewer/phase35/phase35-full-population-design1/phase35-full-population-design1-advisor-policy.md)を[本人が承認した](../../reports/webgpu-4dgs-viewer/phase35/step3/step3-docsync1/step3-docsync1-user-approval.md)。** これは当初の全点手動利用に関する承認である。[Phase 3 Step126](#step126-full-manual-scope)で受け入れた全点の利用機能を、新しい通常Fに継承する方針だった。[Step2の旧実装整理](#phase35-step2)と[利用機能の継承先の見直し](governance/phase35-failure-cases-ja.md#p35-full-inheritance)を区別する。

**当時の到達点。** [Design1](../../reports/webgpu-4dgs-viewer/phase35/step3/step3-design1/step3-design1-report.md)に基づく[Implement1](../../reports/webgpu-4dgs-viewer/phase35/step3/step3-implement1/step3-implement1-report.md)と[Fix1](../../reports/webgpu-4dgs-viewer/phase35/step3/step3-fix1/step3-fix1-report.md)で、標準入口に二つのモードを実装した。[Validation1結果](../../reports/webgpu-4dgs-viewer/phase35/step3/step3-prepare-validation1/step3-validation1-report.md)・[独立照合](../../reports/webgpu-4dgs-viewer/phase35/step3/step3-prepare-validation1/step3-validation1-verification.json)・[相談役結果レビュー](../../reports/webgpu-4dgs-viewer/phase35/step3/step3-prepare-validation1/step3-validation1-advisor-result-review.md)で、指定1系列の客観的な機能確認は通過した。本人の使用感確認・Step3機能受入れは未了（accepted=false）。

| 区分 | 母集団と選別 | 表示・保存 |
|---|---|---|
| [旧軽量](../../reports/webgpu-4dgs-viewer/phase35/step3/step3-implement1/step3-implement1-report.md) | 採用Bの8行ごとの母列406,113件。基本stride 8〜256の8刻み、上限1,000〜30,000。操作／再生の上書き上限0は発動時1 | 原寸最大640×360を1280×720で提示。再生中の視点操作・停止・0秒選択、通常v1保存1対 |
| [旧全点・原寸](../../reports/webgpu-4dgs-viewer/phase35/step3/step3-prepare-validation1/step3-validation1-report.md) | 完全なB全3,248,901行、stride 1、予算切捨てなし。正当な時間・視錐台等の除外あり。[当時は品質設定と上書きが無効](../../reports/webgpu-4dgs-viewer/phase35/step3/step3-implement1/step3-implement1-report.md#L14-L20)。初回切替時に再読込み | 原寸1280×720。初回、手動変更、準備済み再選択、復元で通常v2保存4対。全点での自動軽量化・高速連続再生の実績には含めない |

研究席の専用Edgeでview04・16.60秒、黒、SH0/0から開始した。環境・CDP記録は指定RTX 3080 Ti Laptop GPUの使用を支持する。個々のGPUDeviceの直接捕捉はしていない。全点4対＋軽量1対、計5対の押下時の確定世代・面・保存通番・実条件とJSON／PNGが対応した。自由視点・19.90秒のv2から新場面へ復元し、元のPNGファイルと復号全RGBAが一致。最終画面はUI外710×720で保存像とRGB差0。同じ姿勢・0秒の全点像は軽量の単純2倍拡大と6,210画素で異なった。

[固定reader](../../reports/webgpu-4dgs-viewer/phase35/step3/step3-prepare-validation1/analysis.json)と[相談役による原本再照合](../../reports/webgpu-4dgs-viewer/phase35/step3/step3-prepare-validation1/step3-validation1-advisor-original-review.json)を、全行・元行・最大列の安定整列に関するオフライン根拠と併用した。独立CPU参照の可視列は初回39,821、手動変更・復元44,570。参照との差はRGB各成分で最大1階調だった。GPU内部の各行・順位を直接採取した値や、新しい合否閾値には使わない。

| 通常UIの外側観測 | 確定確認まで |
|---|---|
| 軽量起動／初回全点切替／v2復元 | 10,597／9,592／9,805 ms。この3回で入力本体を取得 |
| 準備後の全点手動変更／軽量復帰／軽量再生停止／全点再選択 | 513／232／233／225 ms。復帰・再選択で再取得なし |

約200 ms刻みの確認と入力配送を含む。初回切替と重なる配信区間9,241 msにはworker・転送・GPU処理も重なり得る。純I/O、GPU単独時間、FPS、改訂版の短縮量には換算できない。[従来の計測限界](#phase35-limits)も維持する。保存の受領とリンク処理の終端は別である。

[原本台帳](../../reports/webgpu-4dgs-viewer/phase35/step3/step3-prepare-validation1/originals.json)と[最終照合](../../reports/webgpu-4dgs-viewer/phase35/step3/step3-prepare-validation1/step3-validation1-advisor-verification.json)を保全した。専用資源は所有終了、**1系列使用・残枠0**。再試行・追加取得なし。旧レビューの「次は本人確認」は当時の提案である。

<a id="phase35-step3-implement2"></a>
##### 現行の標準F　改訂Step3 Implement2

[全体方針の本人承認](../../reports/webgpu-4dgs-viewer/phase35/step3/step3-docsync2/step3-docsync2-user-approval.md)は[全体設計](../../reports/webgpu-4dgs-viewer/phase35/phase35-architecture-design1/phase35-architecture-design1-advisor-overall-design.md)と[63項目](../../reports/webgpu-4dgs-viewer/phase35/phase35-architecture-design1/phase35-architecture-design1-feature-matrix.md)を対象とする。[旧判断と反例](governance/phase35-failure-cases-ja.md#p35-integration)を踏まえ、旧実績を新構成へ拡張しない。

[DocSync2の文書同期](../../reports/webgpu-4dgs-viewer/phase35/step3/step3-docsync2/step3-docsync2-advisor-result-review.md)と[改訂Step3の詳細設計（Design2）](../../reports/webgpu-4dgs-viewer/phase35/step3/step3-design2/step3-design2-advisor-result-review.md)は相談役レビューを通過した。[Implement2報告](../../reports/webgpu-4dgs-viewer/phase35/step3/step3-implement2/step3-implement2-report.md)の提出後、[実装・オフライン回帰の結果レビュー](../../reports/webgpu-4dgs-viewer/phase35/step3/step3-implement2/step3-implement2-advisor-result-review.md)も通過した。

- **通常操作。** 標準WebGPU Fは[真の4D評価と固定版Radixの下位処理](phase3_5_webgpu_redesign_plan.md#phase35-options)を使う。採用Bを場面ごとに一度読み、全元行の母列と条件別派生列を共有する。[基本設定](../README.md#standard-viewer)の任意整数Stride・可視予算・倍率は独立。全点も基本設定の一つで、操作中と再生中の上書きを合成し、両方が終われば最新の姿勢と時刻を基本値で描く。設定を変えても同じ入力を再取得しない。
- **保存と復元。** 押下時に提示中の世代を原寸PNGと通常v3 JSONに結ぶ。反映待ち、途中・確定・復元を区別する。旧通常v1/v2も保存時の実効像をまず停止表示し、次の明示操作から保存された基本設定と有効な上書きを使う。
- **費用。** [容量と寿命](phase3_5_webgpu_redesign_plan.md#phase35-capacity)のオフライン計算は初期軽量493,155,808 B、全点原寸705,157,680 BのGPU論理量。母列の初期転送311,894,496 Bと保持量は旧軽量より増加し、一度拡大した作業領域と面は再利用する。起動短縮・低メモリ化の実績はない。

**[オフライン検証記録](../../reports/webgpu-4dgs-viewer/phase35/step3/step3-implement2/step3-implement2-verification.json)の適用範囲**

| 対象 | 確認したこと |
|---|---|
| 採用B実入力・CPU | 844,714,388 B、3,248,901行を100窓で読み、入力値と元行を照合。16.6秒、Stride 3、予算30,001、1280×720のCPU模擬と独立NumPy参照で可視13,185行の集合・順位が一致。全候補規模の整列は合成深度キーで確認 |
| 標準入口の模擬 | 実HTML・Node workerと模擬GPUで、操作と再生の両終了順、確保中の最新要求、保存中の次提示・交換、片側失敗、遅着・終了を確認 |
| v3保存 | 合成32行の4対。1280×720、641×361、途中像、復元再保存で、[独立復号](../../reports/webgpu-4dgs-viewer/phase35/step3/step3-implement2/advisor-audit/independent-pairs.json)したPNGと押下時の模擬原寸面のRGBが全画素一致。αは255 |
| 旧保存互換 | v1の3対とv2の4対を版別に独立読取り。旧JSON 5件の設定復元を確認。v2復元から次の基本間隔8への遷移は描画を模擬した |

[数値差と試験の訂正経緯](../../reports/webgpu-4dgs-viewer/phase35/step3/step3-implement2/step3-implement2-report.md#L35)を保全した。元行2,381,170の派生列yyは、独立に倍精度で求めてf32に変換した値と1 ULP差。丸めが有力だが演算箇所は未確定。合成例の独立倍精度参照との差は2画素の青各1階調で、半精度中間面を通る丸めで説明できる。保存元とPNGの差はない。新しい画素差閾値や取得停止条件にしない。

<a id="phase35-step3-validation2"></a>
##### Validation2　改訂版の客観評価

[DocSync4の文書レビュー](../../reports/webgpu-4dgs-viewer/phase35/step3/step3-docsync4/step3-docsync4-advisor-result-review.md)後、2026-12-20 JSTに採用B・view04、研究席のRTX 3080 Ti Laptop GPU・専用Edgeで標準入口の1系列を実施した。[V2原報](../../reports/webgpu-4dgs-viewer/phase35/step3/step3-prepare-validation2/step3-validation2-report.md)・[検証記録](../../reports/webgpu-4dgs-viewer/phase35/step3/step3-prepare-validation2/step3-validation2-verification.json)・[結果レビュー](../../reports/webgpu-4dgs-viewer/phase35/step3/step3-prepare-validation2/step3-validation2-advisor-result-review.md)に基づく。OSとCDPの機器情報を確認し、通常描画と保存に実GPUを使用した。個別GPUDeviceやGPU内部の全行・採用数・順位は直接採取していない。

| 操作 | 実際の提示・通常保存から確認できたこと |
|---|---|
| 読込み・再設定 | Bとカメラの取得は初回と明示的な場面再選択で各1回。設定変更・操作・同じ場面での復元では追加取得なし。間隔3・予算30,001・倍率0.501で641×361を保存。全点を選ぶと間隔1・予算なしで倍率0.501を維持し、別操作の倍率1で1280×720に拡大した |
| 操作と再生 | 全点基本設定のまま再生とドラッグを重ねた。先に離すと再生だけ、先に停止すると操作だけの上書きが残った。双方の終了後は最新の視点・時刻で基本の全点・倍率1へ復帰し、順に25.05秒、30.89秒で確定。0秒選択後も確定した |
| 保存中の次操作 | 保存中に全点変更、場面交換、復元後の再描画へ進めた。通常v3のJSON／PNGは8対、欠測なし。重複中の押下では直前の観測29.15秒から進んだ29.18秒の途中像を保存した |
| 復元 | 旧軽量v1・旧全点v2・今回の途中像v3を保存時の実効条件で停止表示。3件とも再保存したPNGのファイル全体と復号RGBAが各元画像と一致。v2・v3の復元後は明示再描画で基本設定へ戻った |

[原本の最終照合（訂正版）](../../reports/webgpu-4dgs-viewer/phase35/step3/step3-prepare-validation2/step3-validation2-advisor-original-review-v2.json)では、提示通番とGPU書込み世代を区別し、押下時の要求・面・書込み・所有・時刻を照合した。最終画面と同世代PNGのRGB一致はパネル外511,200画素の範囲。任意予算30,001の保存ではCPU予測可視が13,185件で、30,000を超える実採用差は未確認。独立CPU参照との差は任意設定と0秒選択後の2例で最大1階調。個々の演算原因は未確定で、許容差には転用しない。

[V2の操作から提示確認までの時間](../../reports/webgpu-4dgs-viewer/phase35/step3/step3-prepare-validation2/step3-validation2-report.md#L17)は、遷移から初回提示の確認まで8,552 ms、任意設定5項目の変更326 ms、全点選択423 ms、倍率1への変更222 ms、上記の両終了順で最後の入力から復帰確認まで約212／206 ms、0秒選択228 ms、明示再選択7,693 ms。約200 ms周期のUI観測や入力配送を含む。配信・準備・保存も重なり得るため、純GPU時間、FPS、旧二モード版との同条件での改善量は求められない。

<a id="phase35-step3-validation3"></a>
##### Validation3　通常Viewerの本人確認

同じ研究席・標準版で計時列や自動操作を接続せず、本人が1セッション利用した。[本人の所見](../../reports/webgpu-4dgs-viewer/phase35/step3/step3-validation3/step3-validation3-completion-user-request.md)を原文で残す。

> 操作性は問題ないですし、軽量化しなくても行けそうなレベルでサクサクだった気はします。

[終了報告](../../reports/webgpu-4dgs-viewer/phase35/step3/step3-validation3/step3-validation3-completion-report.md)・[検証記録](../../reports/webgpu-4dgs-viewer/phase35/step3/step3-validation3/step3-validation3-completion-verification.json)・[原本照合](../../reports/webgpu-4dgs-viewer/phase35/step3/step3-validation3/step3-validation3-advisor-original-review.json)・[終了結果レビュー](../../reports/webgpu-4dgs-viewer/phase35/step3/step3-validation3/step3-validation3-completion-advisor-result-review.md)で通常v3保存1対を確認。自由視点25.43秒、全点3,248,901候補・予算なし・倍率1の確定像。要求3180、提示順2295、書込み世代2297、反映待ちなし。JSONの帰属・投影・実効条件と原寸1280×720のPNGが整合し、閲覧用コピーは各原本と全バイト一致した。

保存時の設定では再生上書きが有効で3項目とも「基本を継承」、操作上書きは有効で間隔8・予算30,000・倍率0.5。保存時点では操作・再生とも停止し、上書きは非活動だった。本人の良好な操作感を、常時軽量化を切った状態の実測や既定設定変更・自動軽量化廃止の根拠にはしない。通知から複製を含む非同期受領の完了まで約9.50／9.75秒で、描画や本人操作の待ち時間とは区別する。この1対は復元後の再保存ではなく、本人の復元操作の有無は不明。復元後の再保存の根拠はV2にある。

<a id="phase35-step3-acceptance"></a>
##### 改訂Step3の機能受入れ

**2026-12-20 JST、[本人が改訂Step3 Implement2を機能受入れ](../../reports/webgpu-4dgs-viewer/phase35/step3/step3-docsync5/step3-docsync5-user-functional-acceptance.md)。** 採用B・研究席のRTX 3080 Ti Laptop GPU・専用Edge、上記の設定と制約が適用範囲。実装とオフライン照合で元行対応・順序・資源寿命を、V2で統合後の通常利用を、V3で本人所見と全点保存を確認した。[入力欄の受理範囲](phase3_5_webgpu_redesign_plan.md#phase35-step3)すべての実測、他の入力・GPU、全点高FPSは保証しない。

実機で容量を拡大して描画・保存できたが、[論理量と単一binding・deviceの制約](phase3_5_webgpu_redesign_plan.md#phase35-capacity)は残る。実VRAM・個別のGPU処理時間は未測定。Fは旧CUDAの寄与前打切りと差があり、全画素同値を前提にしない。HTTPの入力・カメラ版欄はnullで、外側で固定した候補・配信とViewer内の版保証を区別する。

V2・V3とも専用資源の終了と原本保全を確認し、残枠は各0。支援は各報告先で再現・読戻し用に保全し、通常Viewerは依存しない。V1の当時の未受入れ、使用済み認可や記録の `accepted=false` はそのまま残す。

<a id="phase35-step3-completion"></a>
**改訂Step3完了（2026-12-20 JST）。** [DocSync5の文書レビュー](../../reports/webgpu-4dgs-viewer/phase35/step3/step3-docsync5/step3-docsync5-advisor-result-review.md)を経て本人が研究Gitへ反映・pushした。相談役が対象56件と[実remote](../../reports/webgpu-4dgs-viewer/phase35/step3/step3-completion1/remote-verification.json)を独立に照合し、進捗反映と確認まで[完了した](../../reports/webgpu-4dgs-viewer/phase35/step3/step3-completion1/step3-completion-report.md)。DocSync5報告時点の待ち状態は解消済み。

<a id="phase35-step4-handoff"></a>
##### 改訂Step3完了時の課題とStep4への引継ぎ

**2026-12-21 JST、Step4改訂方針を本人が承認。** [Design1報告](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-design1/step4-design1-report.md)と[当時の結果レビュー](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-design1/step4-design1-advisor-result-review.md)を保全する。相談役は、利用者の操作と表示・出力の解像度、端末密度、SHと色の関係について方針とレビューが不十分だったため、Design1のまま実装へ進める推薦を撤回した。[改訂方針](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-design2/step4-design2-advisor-policy.md)の「未承認」は提出時点の表示で、[後続の本人承認](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-design2/step4-design2-user-approval.md)に基づきDesign2へ進んだ。操作の配置と固定寸法については[Design3の方針](#phase35-step4-design3)へ更新した。

Step4 DocSync1・2で[主計画§9](phase3_5_webgpu_redesign_plan.md#phase35-profiles)と関連文書を同期し、[文書レビュー](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-docsync2/step4-docsync2-advisor-result-review.md)を通過した。[今回の判断例](governance/phase35-failure-cases-ja.md#p35-step4-usage)を踏まえ、[Design2の詳細設計報告](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-design2/step4-design2-report.md)ではDesign1の入力規約・数式・容量を改訂方針と照合して再利用した。

**2026-12-21 JST、Design2は[相談役の結果レビュー](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-design2/step4-design2-advisor-result-review.md)を通過した。** [共通部分と追加分](phase3_5_webgpu_redesign_plan.md#phase35-steps)に沿い、開く・見る・調整する・保存／復元する操作から、入力別の時刻・形状・色、実寸と投影、共有GPU資源・一枚出力の所有、交換と回収、旧保存の互換、採用Bへの回帰案まで具体化した。相談役は一括実装・オフライン回帰への引継ぎを推薦した。

<a id="phase35-step4-implement1"></a>
###### Step4 Implement1の到達点

**2026-12-21 JST、[実装・オフライン回帰の相談役レビュー](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-implement1/step4-implement1-advisor-result-review.md)を通過した。** [SE最終報告v3](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-implement1/step4-implement1-report-v3.md)、[検証記録v3](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-implement1/step4-implement1-verification-v3.json)、[相談役の照合記録](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-implement1/step4-implement1-advisor-verification.json)を参照。この時点では実機確認・本人確認・機能受入れは未了。Phase 3.5全体も未完了。

以下はImplement1の当時の操作である。[主計画§9.2](phase3_5_webgpu_redesign_plan.md#phase35-controls)の再設計を反映した現行版は[標準入口の使い方](../README.md#standard-viewer)を参照。

- **開く・動かす。** 採用Bの初期視点・時刻から操作できる。既知SPL4はカメラの有無と入力規約を区別する。操作・再生の一時設定が終わると最新の視点・時刻に基本設定で戻る。
- **寸法を選ぶ。** 自動では領域の物理画素、固定では指定した幅・高さを基にする。校正、倍率前の寸法、倍率適用後の原寸を分ける。
- **色と形状を調整する。** 保持係数を残して入力準拠または次数を選ぶ。入力の規約に沿って形状、時刻、時間色、背景を調整する。旧SH2は実係数で検算し、空間3次・時間色は人工係数例に限る。
- **表示中の像を保存する。** 押下時の提示面をコピーし、途中・確定・復元の別と実効条件を通常v4のJSONと原寸PNGに残す。
- **一枚出力する。** 画像出力の設定を開いた時の実提示を停止前に保持し、指定寸法で別に描く。export-v1で親の参照と出力自身の番号・投影を区別する。
- **復元・取消・交換する。** 旧v1/v2/v3も含めて最初は保存実効像で停止し、次の明示操作で基本設定と有効な上書きを使う。出力予約の取消と提出後の回収を分ける。

[確認方針と証拠の範囲](viewer_real_device_validation.md#viewer-step4-scope)の通り、通常v4の8対と一枚出力2対は模擬、旧v3の8対は既存実機原本の読戻しである。[再起動後の保全](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-implement1/step4-implement1-advisor-recovery-check.json)では退避202件が目録と一致し、現行で0バイトの31件は空の原本を残して退避版を別に保全した。退避・再取得の6対はPNGが同一で、JSONの差はセッションと対名に限る。重複加算しない。欠損の下位原因と解消は未確認。

<a id="phase35-step4-validation"></a>
###### Step4の実機記録と本人確認の分担（2026-12-22 JST）

[Validation1 resume1報告](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-prepare-validation1/step4-validation1-resume1-report.md)・[結果レビュー](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-prepare-validation1/step4-validation1-resume1-advisor-result-review.md)では、専用Edge・指定研究席で採用B、旧SH2、静的カルマン渦を表示し、通常保存9対と一枚出力2対を独立照合した。通常v4・旧v2の復元、旧SH2の空間2→0→2も確認した。別寸法1920×1080の出力はJSONが接続の待ち終了後に届き、原本は揃ったが、この系列では復元と再保存を行っていない。

本人用の[V2](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation2/session/end.json)は期限終了、保存なし。[V3](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation3/session/end.json)はウィンドウの誤閉鎖で終了し、JSON／PNG 1対を保全した。[V4](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation4/session/end.json)は分担を改めるため担当が終了、受領0件。[終了後の確認](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation5/validation4-stop.json)で所有資源の解放を確認した。[V4終了前の相談役の実画面記録](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation5/advisor-ui-initial-observation.md)で固定寸法の選択欄、適用ボタン、Bでの空間SH欄の無効状態を確認した。V4では選択・適用まで進んでいない。誤閉鎖や担当判断による終了は機能不合格に数えない。

**Validation5は専用資源の終了と原本照合を完了。[初報](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation5/step4-validation5-finish-report.md)と[実行手段の追補](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation5/step4-validation5-finish-boundary-report.md)を[相談役がレビュー済み](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation5/step4-validation5-advisor-result-review.md)。** [本人依頼](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation5/step4-validation5-user-approval.md)に沿って[分担](viewer_real_device_validation.md#viewer-step4-roles)を改めた。[失敗例](governance/phase35-failure-cases-ja.md#p35-step4-roles)を参照。VS Code担当から同じ専用Edgeを引き継いだ相談役が、自動寸法の追従、固定の「入力基準」の選択と適用、倍率、通常保存と一枚出力、Bの空間SH欄の無効状態を実画面で確認した。ファイル選択中に[操作権を返却](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation5/handoff-addendum.json)し、VS Code担当はPowerShellからUI Automation・Win32・キー送信を使った。返却後のexport3復元・通常保存と旧入力の規約指定・読込み・空間SH 2→0→2をsky／既存Playwrightの実績と扱わない。手段制約の継承不備は担当の失敗として保全する。動作評価は実画面記録・独立原本照合と既存resume1の根拠で行い、使用手段を変えた再実行を新しい受入条件にはしない。今回不足していた機能・案内の確認は担当側で閉じ、本人へ客観試験を依頼しない。

[原本照合](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation5/step4-validation5-finish-evidence.json)でV3は通常保存1対、V4は0対、V5は通常保存3対と一枚出力1対。採用Bの次の2例で時刻、視点、投影、実効条件と再保存時の由来が対応し、各1920×1080の復号RGBAは元の一枚出力と全画素一致した。

- 再生時のresume1 export2（親の書込303、出力306）をV3・V5が別々に復元し、各世代2で通常保存した。復元後は停止し、像には再生時の間隔8・予算30,000を維持した。V3の根拠は保存原本で、操作の全履歴は取得していない。
- 停止時のV5 save2（世代7、640×360）とexport3の親記録が一致した。間隔1・予算なしの出力（書込8）を開き、通常表示の世代10でsave4を得た。復元対象は一枚出力自身である。

復元像は「入力の版は未確認」と表示された。保存記録からGPU内部の個々の採用行、実割当、性能、画面上の全画素は確定できない。旧SH2の画素根拠はresume1。[本人向け案内](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation5/user-guide.md)を用意した。ここまでがV5の結果レビュー時点の記録である。

<a id="phase35-step4-design3"></a>
###### V6の本人確認とStep4 Design3の方針承認・設計レビュー通過（2026-12-22 JST）

[V6の起動報告](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation6/start-report.md)で確認したのは、専用Edgeで採用B・view04・16.6秒の初期表示が世代1、768×432で確定し、通常Viewerを本人へ引き渡したところまで。V6の終了はこの記録から判断しない。

本人はGUIが分かりにくいと指摘した。[相談役の方針原報](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-design3/step4-design3-advisor-gui-policy.md)は、観察・入力規約・校正・詳細調整が一列に混在した[設計とレビューの問題](governance/phase35-failure-cases-ja.md#p35-step4-usage)を整理した。提出時の「提案」に対し、本人が[GUI再設計方針と配置案を承認](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-design3/step4-design3-user-approval.md)した。

[観察画面と表示パネル](phase3_5_webgpu_redesign_plan.md#phase35-controls)を含む[設計原報](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-design3/step4-design3-report.md)と[優先する追補](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-design3/step4-design3-review1-response.md)が[相談役の結果レビュー](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-design3/step4-design3-advisor-result-review.md)を通過した。一時割合の基準、[任意設定JSON](phase3_5_webgpu_redesign_plan.md#phase35-settings)の項目名と読解は追補を優先する。[自動・固定](phase3_5_webgpu_redesign_plan.md#phase35-display-size)とも通常実寸に対する `normalRatio` を使い、旧上限と丸めの根拠は旧条件の再現用に保つ。Implement1の通常v4・出力v1とValidation1 resume1・V5の原本は当時版の記録である。

<a id="phase35-step4-implement2"></a>
###### Step4 Implement2＋Fix1と実機確認（2026-12-22 JST）

**Implement2＋Fix1当時の通常入口。** [Implement2レビュー](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-implement2/step4-implement2-advisor-result-review.md)で観察画面・表示パネル・入力情報と設定の分担を確認した。既知入力、全点・任意設定、操作／再生中の自動軽量化、空間SH・対応する時間色を維持する。固定指定は通常時の最終実寸。[任意の viewer-settings v1](phase3_5_webgpu_redesign_plan.md#phase35-settings)は入力説明と表示設定を分け、GUIからは受理した表示条件だけを書き出す。[通常save-v5と別寸法export-v2](phase3_5_webgpu_redesign_plan.md#phase35-image-output)は実効像と次の通常条件を分け、旧通常v1〜v4・出力v1も版別に読む。

旧v2由来の姿勢を再保存したv4の1件は、同次行末尾を倍精度で厳密に1とする判定で復元できなかった。[Fix1レビュー](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-fix1/step4-fix1-advisor-result-review.md)で、旧由来の自由姿勢に限り保存像の値を保って操作・取消用を単精度のアフィン表現にそろえたこと、再保存・復元後も投影44語が一致することを確認した。外部cameraの許容範囲は変更していない。

| 指定研究席での実績 | 確認した範囲と限界 |
|---|---|
| [V7結果レビュー](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-fix1/step4-validation7-advisor-result-review.md) | 設定1件とJSON／PNG 5対。灰128・固定800×450の再適用で時刻18と視点を維持。別出力1280×720と復元後、旧v4のPNGとv5再保存後はそれぞれ全バイト一致。旧像から通常条件への復帰を確認。小入力では間隔8で選んだ2行が時間条件で除外され、黒い2像からSHの描画差は判定できなかった |
| [V8結果・総合レビュー](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation8/step4-validation8-advisor-result-review.md) | 別出力復元後に通常800×450へ再描画し、視点変更、短い再生、停止後19.55秒の確定面保存を確認。16行入力で条件をそろえ、空間SHだけ0→2に変更。非黒位置は同じ62画素で、37画素のRGBに最大5階調の差。CPU概算36画素との違いの発生段階は未特定。全次数・物理量や一般性能の保証には広げない |

両系列は各1回使用し専用資源を終了。V7で残った操作・比較は担当側で補い、相談役は記録済み実画面と原本をレビューした。ライブ窓の取得不成立と製品の実績を分ける。[実機検証設計](viewer_real_device_validation.md#viewer-step4-roles)を参照。

<a id="phase35-step4-design4"></a>
###### V9の本人所見とStep4 Design4の方針（2026-12-22 JST）

[V9起動報告](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation9/start-report.md)はImplement2＋Fix1を専用Edgeで1回起動し、通常サンプル・view04・16.6秒、1074×604の初期確定を確認して本人へ渡した記録。起動枠は使用済み。[本人所見](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-design4/step4-design4-advisor-playback-policy.md#L5-L9)は「Viewerの現状としては満足いくものにはなっています。」。当時のGUIへの所見で、終了や受入れの表明はなかった。その後の[窓閉鎖記録](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation9/session/end.json)と[V14準備時の所有確認](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation14/preparation-ownership.json)では残存なし。当時の親側の事後確認記録はない。

**[本人承認](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-docsync7/user-approval.md)の[再生方針](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-design4/step4-design4-advisor-playback-policy.md)をDesign4で具体化した。** 旧時計の進み方は入力や区間に依存していた。Step4内で[入力換算・1×基準の倍率・独立した表示上限](phase3_5_webgpu_redesign_plan.md#phase35-playback)と[保存像・再開条件](phase3_5_webgpu_redesign_plan.md#phase35-resume-playback)を整合させた。詳細設計の起点は[方針検討時の参照版と作業状態](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-design4/step4-design4-reference-check.json)を参照。全4 Stepを維持し、Step1〜3の受入れ範囲は変えない。[Design4の詳細設計](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-design4/step4-design4-report.md)は[相談役の結果レビュー](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-design4/step4-design4-advisor-result-review.md)を通過した。

<a id="phase35-step4-playback-results"></a>
###### Design4の実装と通常の時刻入力

[Implement3](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-implement3/step4-implement3-report.md)で[再生速度と表示上限](phase3_5_webgpu_redesign_plan.md#phase35-playback)を分離し、設定v2・通常保存v6・一枚出力v3へ移行した。処理中の提示を生かし、次の発行で最新の視点と時刻を使う。[実装レビュー](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-implement3/step4-implement3-advisor-result-review.md)の単位換算・発行機会・保存互換の模擬結果と、以下の実機範囲を区別する。

| 版と記録 | 到達点と解釈 |
|---|---|
| Implement3　[V10](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation10/step4-validation10-advisor-result-review.md) | 設定の適用で観察時刻を維持した。通常800×450と一枚出力1280×720はそれぞれ停止復元後に元のRGBAと一致した。出力は生成時の2×ではなく、親を保持した時点の1×・上限60を記録。後続3区間は10秒への置換が成立せず、同一起点の比較には使えない |
| Implement3　[V11](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation11/step4-validation11-advisor-result-review.md) | クリック後の明示全選択で開始を10秒に統一。採用B・view04、800×450、Stride 8・上限30,000で、1×・上限30を基準に0.5×・30、1×・60、1×・自動を比較した。停止時刻は各操作の経過時間幅と整合。実提示fpsの測定や通常Tab進入の確認には使えない |
| Implement3　[V12](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation12/step4-validation12-advisor-result-review.md) | 通常Tab進入後にも元の全精度値への末尾追記が発生した。追記後も同じ倍精度値になり、その値が表示・保存された。V10・V11の「製品Fix不要」は[撤回済み](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation11/step4-validation11-advisor-review-correction-completed.md)。ブラウザ内部の単独原因は未特定 |
| Implement3＋[Fix2](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-fix2/step4-fix2-report.md)　[V13統合レビュー](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation13/step4-validation13-advisor-result-review.md) | Tab／Shift+Tabで時刻欄へ入ったときだけ全精度表示後に一度選択する。順逆Tab、イベント記録なし順Tab、無編集、部分編集、明示全選択の通常6例が成立。自動API `fill` は末尾追記のまま。基準を含む8保存対は各回の実際の確定時刻と整合した。自動代行の未達は[失敗例](governance/phase35-failure-cases-ja.md#p35-step4-tab)に残す |

<a id="phase35-step4-validation14"></a>
###### V14　修正版の本人確認と保存原本

[起動](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation14/start-report.md)は研究席の専用Edge・RTX 3080 Ti Laptop GPU、Implement3＋Fix2 run1、採用B・view04・16.6秒。通常画面での自由操作を本人へ渡し、担当は本人が保存した原本の受領、[専用資源の終了と独立照合](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation14/finish-report.md)を行った。追加の自動入力・撮影・計時なし。[相談役の結果レビュー](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation14/step4-validation14-advisor-result-review.md)でも終了と4原本・コピーの一致、2組のJSONとPNGの対応を確認した。

| 保存物 | 実表示と出力の帰属 |
|---|---|
| 通常v6　991×558 | 確定面の要求2020・提示1962・書込み1969。押下時の未反映なし |
| 一枚出力v3　1920×1080 | 親は次の確定面948×533（要求2021・提示1963・書込み1970）。指定実寸で書込み1971を新たに生成 |

同じ自由視点、約15.521519秒、Stride 1・予算なしで全3,248,901行が候補、実効SH0/0。再開条件は4×・上限自動。寸法変更の操作履歴は未取得で、両出力相互の画素一致は求めない。入力・カメラ版はnullで、固定配信の照合とは別に版未確認の制約を残す。原本から4×の実速度や画面全画素一致を推定しない。

本人の所見は「操作自体は問題ありませんでした」。左下の「1×で毎秒1 s」の常設注釈は軽微な表示整理候補。削除の指示や受入れ前の必須修正はなく、表示は維持した。

<a id="phase35-step4-acceptance"></a>
###### Step4機能受入れとPhase 3.5の判断根拠

**2026-12-22 JST、[本人がStep4の機能を適用範囲と制約付きで受け入れた](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-docsync8/user-approval.md)。** 研究席の専用Edge・指定GPU、採用Bと既知入力について、各版で確認した条件に限る。[標準入口](../README.md#standard-viewer)の `build/viewer` は[Fix2隔離版と一致](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-docsync8/step4-docsync8-delivery.json)。[旧共有版](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-docsync8/step4-docsync8-preservation.json)は再現用に保全した。Step1・2・改訂Step3の受入れとGit完了は維持する。

[63項目の継承・置換・終了](phase3_5_webgpu_redesign_plan.md#phase35-matrix)は利用要求R1〜R7に沿い、[Phase完了条件](phase3_5_webgpu_redesign_plan.md#phase35-completion)に対応付けた。各記録の成立範囲を現行版の全条件に広げない。

| 条件・要求 | 版別に使う根拠と残る境界 |
|---|---|
| C1　R1・R5 | [Implement1の既知入力](#phase35-step4-implement1)と[実機記録](#phase35-step4-validation)、[V7・V8](#phase35-step4-implement2)、Design4の時間解釈。Bの実効SH0/0、V8の小入力SH0/2と人工係数での空間3次・時間色を区別する。換算不明時の1×は観察用の毎秒1表示単位。物理時間・物理場の精度は保証しない |
| C2・C3　R2〜R4・R6 | [改訂Step3](#phase35-step3-acceptance)の全点・軽量化・復帰、V7・V8の旧保存と出力後の復帰、[V10〜V13](#phase35-step4-playback-results)の再生・設定・停止復元・入力、V14の二つの出力。保存像と次の明示操作の条件、旧版の丸めを区別する |
| C4・C5　各操作とR7 | [共有資源と回収](phase3_5_webgpu_redesign_plan.md#phase35-ownership)、容量・交換・取消、Implement3の最新要求集約、各版の終了記録を使う。製品に常時検算・全要求履歴を追加していない。論理量から実VRAMを推定せず、長時間・全負荷・全点高fpsや厳密な実提示頻度を保証しない |
| C6　全項目 | Step2の旧経路退役を維持。旧版・reader・原本・失敗記録は再現用に保全し、取得用処理を通常配信に戻さない。各版の差分レビューを引き継ぎ、[Step4の文書・通常配信と累積変更を確認した](#phase35-step4-completion) |
| C7　R1〜R7を通した利用 | V9は当時のGUI、[V14](#phase35-step4-validation14)は修正版の自由操作に限る。未確認事項を一律の追加試験や本人の動作検査へ移さない |

<a id="phase35-step4-completion"></a>
##### Step4完了（2026-12-22 JST）

[文書・通常配信の相談役レビュー](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-docsync8/step4-docsync8-advisor-result-review.md)後、本人が研究Gitへ40件（変更34・追加6）を反映してpushした。相談役は[対象ファイルとmode・親・件名の基準](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-user-git1/step4-user-git-manifest.json)と[本人Git後の照合結果](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-completion1/git-postpush-check.json)を確認し、[実remoteの照合](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-completion1/remote-verification.json)と[進捗反映・独立照合](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-completion1/step4-completion-report.md)まで完了した。DocSync8のGit待ちと、Step4完了報告にあるPhase全体の判断待ちは、それぞれの報告時点の記録である。

<a id="phase35-final-acceptance"></a>
### Phase 3.5 最終受入れ・成果完了（2026-12-23 JST）

**[本人が適用範囲と制約を前提にPhase 3.5全体を最終受入れした](../../reports/webgpu-4dgs-viewer/phase35/phase35-final-docsync1/user-approval.md)。** [Step1の方式選定と通常利用](#phase35-accepted)、[Step2の標準移行](#phase35-step2-completion)、[改訂Step3の全点と任意設定](#phase35-step3-completion)、[Step4の既知入力・観察・保存](#phase35-step4-completion)で全4 Stepを完了した。[C1〜C7と63項目の版別根拠](#phase35-step4-acceptance)が判断の範囲を示す。

- **通常の描画と操作。** [Implement3＋Fix2](#phase35-step4-playback-results)の標準WebGPU経路は、真の4D分布を指定時刻で評価し、固定版Radixの下位処理と固定混合Fを用いる。入力・派生列をGPU上で共有し、実件数で発行する。操作・再生の要求を最新の視点と時刻にまとめ、全点を含む基本設定に対する一時軽量化が終わるとその最新状態に戻る。通常操作は[取得後の解析](viewer_real_device_validation.md#viewer-evidence-first)を待たない。
- **表示と保存。** 入力が対応するSH次数・解像度を選び、時間付き入力では再生速度を表示上限とは独立に調整できる。設定v2で条件を再利用し、[通常保存v6と別寸法出力v3](#phase35-step4-validation14)で提示面と親から別に描いた像を区別する。[旧保存の読戻し](phase3_5_webgpu_redesign_plan.md#phase35-resume-playback)でも復元直後の停止像と次の明示再生の条件を分ける。
- **適用範囲。** 指定研究席のEdge・RTX 3080 Ti Laptop GPU、採用Bと各版で確認した既知入力・設定に限る。全点での高fps、全入力・機器・高次SH・長時間・全負荷での性能、厳密な実提示fpsや実VRAMは保証しない。[入力・カメラ版のnullと常設注釈の所見](#phase35-step4-validation14)、[自動API `fill` の未達と通常Tabの訂正](governance/phase35-failure-cases-ja.md#p35-step4-tab)を含め、当時の制約・失敗・訂正を保全する。受入れに一律の再試験や追加修正を課さない。

終了文書の作成後、[相談役レビュー](../../reports/webgpu-4dgs-viewer/phase35/phase35-final-docsync1/phase35-final-docsync1-advisor-result-review.md)を経て本人が文書をGitに反映し、pushした。[実remoteとの一致確認](../../reports/webgpu-4dgs-viewer/phase35/phase35-completion1/remote-verification.json)と進捗反映・独立読戻しまで[同日に完了した](../../reports/webgpu-4dgs-viewer/phase35/phase35-completion1/phase35-completion-report.md)。[Phase固有の委任設定](governance/phase35-rules-ja.md#phase35-closeout)は終了した。

<a id="sph-interface-status"></a>
### 先行したSPH受渡設計の記録（2026-12-23 JST）

以下は統合前の設計範囲。[現在の方針と作業範囲](#phase5-status)へ引き継いだ。

[本人が承認した](../../reports/sph-direct-conversion/viewer-interface/interface-docsync1/user-approval.md)[全体方針](../../reports/webgpu-4dgs-viewer/post-phase35-design1/post-phase35-advisor-overall-policy.md)により、2026-12-03に凍結した直接変換研究のうち、**最小受渡契約と研究再開範囲の設計だけ**を再開した。[変換側の現在地](../../sph-to-4d-gaussians/docs/phase1-current-state.md#research-freeze)ではStep 1〜3が受入れ・完了済み。Step 4は未受入れ・未完了で、WIPと証拠を保全する。Viewer完了から研究実行や旧表示の修正へは進まない。

[先行の文書同期](../../reports/sph-direct-conversion/viewer-interface/interface-docsync1/interface-docsync1-advisor-result-review.md)は相談役レビューを通過した。続いて、[共同詳細設計の原報](../../reports/sph-direct-conversion/viewer-interface/interface-design1/interface-design1-report.md)と[第一次追補](../../reports/sph-direct-conversion/viewer-interface/interface-design1/interface-design1-review1-response.md)を合わせた設計案が**[相談役の結果レビュー](../../reports/sph-direct-conversion/viewer-interface/interface-design1/interface-design1-advisor-result-review.md)を通過した**。表示範囲・選択方式・配信方法は追補を優先する。追補冒頭の表に原報の置換箇所を示した。

当時の初回候補は、阿蘇の保存済み出力0・50・100を選び、粒子の属性を表示して元値を照会し、提示した世代を保存・復元する接続だった。[変換側](../../sph-to-4d-gaussians/docs/data-contract.md#sph-viewer-producer)が属性の意味・由来と元行への対応を提供し、[Viewer](phase4_and_later_scalability_design.md#sph-viewer-receiver)が描画・選択照会・保存と復元を担う。

この旧三出力案は未実装で、配信、実機での選択画素と元行の対応、操作負荷は未確認。物理時刻やIDの継続性、元の物理場への近似精度も未確定である。

<a id="phase5-status"></a>
## 統合Phase5の現在地（2026-12-27 JST）

**[Step1完了](#phase5-step1-completion)。[Step2は機能受入れ済み](#phase5-step2-acceptance)。Phase5は継続中。** 現行版はImplement2＋Fix2。原属性の観察・選択・元値照会・保存復元には通常Fを、点・線の場の評価と比較には[オフラインの研究入口](phase5_scientific_data_contract.md#phase5-step2-query)を使う。[Step3](phase5_research_and_scivis_plan.md#phase5-step3)は未着手。

**B案を本人が承認。** [本人依頼](../../reports/webgpu-4dgs-viewer/phase5/integration-docsync1/user-approval.md)と[全体設計のレビュー](../../reports/webgpu-4dgs-viewer/phase5-overall-design1/phase5-overall-design1-advisor-review.md)を受け、基盤Cの物理量保持4D Gaussian直接変換・数値研究と科学可視化を[六Stepの計画](phase5_research_and_scivis_plan.md#phase5-steps)へ統合した。旧repoの受入れ・未受入れ・WIPは現位置で保全し、旧Step4や旧最小接続の単独実装を次工程としない。

- **統合と初期設計**　[統合文書同期](../../reports/webgpu-4dgs-viewer/phase5/integration-docsync1/integration-docsync1-report.md)は[相談役の文書レビュー](../../reports/webgpu-4dgs-viewer/phase5/integration-docsync1/integration-docsync1-advisor-result-review.md)を、[Step1詳細設計（Design1）](../../reports/webgpu-4dgs-viewer/phase5/step1/step1-design1/step1-design1-report.md)は[相談役の設計レビュー](../../reports/webgpu-4dgs-viewer/phase5/step1/step1-design1/step1-design1-advisor-result-review.md)を通過した。[前回の直接委任](../../reports/webgpu-4dgs-viewer/phase5/step1/step1-design1/step1-design1-advisor-result-review.md#L43-L47)は終了済み。
- **設計改訂**　[本人依頼](../../reports/webgpu-4dgs-viewer/phase5-overall-design2/user-request.md)に基づき、メールとutatsuの調査を[改訂方針](../../reports/webgpu-4dgs-viewer/phase5-overall-design2/phase5-overall-design2-advisor-policy.md)と[Step1 Design2](../../reports/webgpu-4dgs-viewer/phase5/step1/step1-design2/step1-design2-report.md)へ反映し、[相談役の設計レビュー](../../reports/webgpu-4dgs-viewer/phase5-overall-design2/phase5-overall-design2-advisor-review.md)を通過した。初回は阿蘇50の基底生成・条件付き場比較と0の零値対照。元run忠実性と粒子の時間対応は[裏付けのあるケース・区間](phase5_research_and_scivis_plan.md#phase5-conditions)で評価する。
- **未決**　原CSVの旧D側実体はDesign2で直接確認できず、旧監査・保存記録を参照した。2022年の阿蘇資料と現系列の対応、元の核・重み・境界、IDの非再利用・所有、物理時刻等は未確定。[科学根拠と照会状況](phase5_scientific_data_contract.md#phase5-metadata)を分け、後続資料は影響する版に限って適用する。12月10日の照会と部分回答は主にカルマン渦と今後の出力条件に関するもの。照会済みで回答待ちの項目と、旧阿蘇・歌津の個別照会や資料の適用根拠が不足する項目を分ける。
- **設計時の文書同期**　[DocSync1](../../reports/webgpu-4dgs-viewer/phase5/step1/step1-docsync1/step1-docsync1-report.md)も[相談役の文書レビュー](../../reports/webgpu-4dgs-viewer/phase5/step1/step1-docsync1/step1-docsync1-advisor-review.md)を通過した。設計改訂の委任は終了。続いて[本人の別指示](../../reports/webgpu-4dgs-viewer/phase5/step1/step1-implement1/user-approval.md)に基づき実装と検証へ進んだ。

<a id="phase5-step1-acceptance"></a>
### Step1　科学基準データと観察・元情報照会の機能受入れ

2026-12-26 JST、[Implement1・Fix1・V1の総括](../../reports/webgpu-4dgs-viewer/phase5/step1/step1-implement1/step1-implement1-final-advisor-review.md)と[V2の相談役レビュー](../../reports/webgpu-4dgs-viewer/phase5/step1/step1-validation2/step1-validation2-advisor-result-review.md)の後、[本人がこの範囲で受け入れた](../../reports/webgpu-4dgs-viewer/phase5/step1/step1-docsync2/user-acceptance.md)。[Step1の完了条件](phase5_research_and_scivis_plan.md#phase5-step1)と[評価計画](phase5_evaluation_and_references.md)に照らし、各原報の保留・失敗・未受入れは記録時点の判断として保持する。

- **科学基準**　[Implement1](../../reports/webgpu-4dgs-viewer/phase5/step1/step1-implement1/step1-implement1-report.md)で阿蘇の旧監査済み保存物0・50を各831,348行読み、50の基底を新規生成、0は旧基底を零値対照に使用した。旧50は生成後の比較用。原CSVの再監査は行っていない。[A0の固定134点](phase5_evaluation_and_references.md#phase5-a0-result)での圧力約8.17%・速度ベクトル差約9.20%はNRMSEによる条件付き方式差。数値計算の独立照合と元run忠実性の判断を分ける。
- **観察と保存**　[通常Fの阿蘇観察](../README.md#aso-observation)は原属性を色に写して合成する。必要な列を読み、要求時に元行を照会する。科学係数、指定位置での場、原値、合成画素は区別する。[初回の復元不成立](../../reports/webgpu-4dgs-viewer/phase5/step1/step1-implement1/step1-implement1-report.md#L78-L86)を受け、[Fix1](../../reports/webgpu-4dgs-viewer/phase5/step1/step1-fix1/step1-fix1-report.md)で投影の元44語、初像、親・選択の帰属を修正した。
- **実機V1**　[客観確認](../../reports/webgpu-4dgs-viewer/phase5/step1/step1-validation1/step1-validation1-report.md)で旧F、阿蘇の圧力と速度X、出力切替・送り・再生・停止、元行・観測ID、全行表示保存、設定JSONを確認。通常640×360と固定親の別寸法960×540は各復元後の再保存でRGBA差0。
- **本人確認V2**　[所見](../../reports/webgpu-4dgs-viewer/phase5/step1/step1-validation2/finish-user-request.md)は操作感に特に問題なし。[受領原本4件](../../reports/webgpu-4dgs-viewer/phase5/step1/step1-validation2/finish-report.md)は出力50の圧力と速度Xの通常保存各1組。ともに640×360で各提示・保存面との帰属が整合した。属性と視点が異なり、遠近だけの対照には使えない。[V1・V2の専用資源](viewer_real_device_validation.md#viewer-phase5-step1)は終了済み。
- **限界**　研究席1環境と固定観察版の機能が対象。物理秒、連続4D、元solverの精度、全機器・全設定、全行時の高FPS・長時間運転・ピークメモリ・詳細計時は未確認。座標単位、圧力基準、材料・Surfaceの対応等の不足は[適用できる根拠ごと](phase5_scientific_data_contract.md#phase5-metadata)に扱う。実装・検証と本人確認の委任はそれぞれの結果確認で終了。

本人添付の遠景・近景はともに速度Xだが、V2の保存2組は圧力と速度X。[白と赤の見え方の差](governance/phase5-failure-cases-ja.md#phase5-distance-case)について、投影・重なり・解像度・選別等の寄与は未切分けで、原因も修正の要否も未確定。

<a id="phase5-step1-completion"></a>
### Step1の完了処理

2026-12-26 JST、[受入れ文書のレビュー](../../reports/webgpu-4dgs-viewer/phase5/step1/step1-docsync2/step1-docsync2-advisor-review.md)を経て、本人の研究Git反映・push、両repoの実remote確認、進捗反映と独立読戻しまで[完了した](../../reports/webgpu-4dgs-viewer/phase5/step1/step1-completion1/step1-completion-report.md)。[当時の引継ぎ](../../reports/webgpu-4dgs-viewer/phase5/step1/step1-docsync2/step1-step2-handoff.md)のGit・進捗に関する記載は反映前の状態を示す。Step1の委任も終了した。科学上の制約と旧SPHの未受入れ作業は残る。

<a id="phase5-step2-handoff"></a>
### Step2「空間近似の適用条件と物理場の照会」の経緯

2026-12-26 JST、本人は[全体・方針設計](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-design1/step2-design1-advisor-policy.md)を[承認した](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-docsync1/user-approval.md)。原案冒頭の「承認前」は提案時点の記録。[DocSync1の文書レビュー](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-docsync1/step2-docsync1-advisor-review.md)を経て、同じ指定担当が[Design1原報](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-design1/step2-design1-report.md)と[追補](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-design1/step2-design1-addendum.md)を提出し、技術レビューを通過した。[相談役の最終確認](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-design1/step2-design1-advisor-result-review.md#L38-L40)で当時の設計委任は終了した。

- **実装と比較**　[Implement1](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-implement1/step2-implement1-report.md)で依存2件を隔離導入し、科学archive、点・線の照会、保存・復元を実装した。[Fix1](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-fix1/step2-fix1-report.md)で混合の積数の数え方と点・線の表示を修正し、関連回帰を実施した。初回不一致の記録、fit・比較値・評価点は維持した。[阿蘇50のA0・主64点と別枠の結果](phase5_evaluation_and_references.md#phase5-step2-results)では、圧力・速度の主NRMSEと方式別計算区間から単一等方を比較基準に保つ。異方化の局所差は物理量によって逆転する。
- **技術確認**　[V1の結果レビュー](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-prepare-validation1/step2-validation1-advisor-result-review.md)で一系列の保存7組、復元、照会中の通常操作と独立照合を確認した。[V2の本人確認準備](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-validation2/preparation-report.md)と[引渡し](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-validation2/step2-validation2-handoff-advisor-review.md)は別の記録。[各証拠の範囲](viewer_real_device_validation.md#viewer-phase5-step2)を超えて利用上の妥当性や受入れを推定しない。
- **方針の訂正**　[相談役はV1の本人最終確認へ進める推薦を撤回した](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-design2/step2-design2-advisor-policy.md#L52-L58)。技術成果・原報は保全する。[見逃した判断](governance/phase5-failure-cases-ja.md#phase5-step2-purpose)を踏まえ、本人が[改訂方針](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-design2/step2-design2-advisor-policy.md#L73-L130)を[承認した](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-docsync3/user-approval.md)。[Step2の完了条件](phase5_research_and_scivis_plan.md#phase5-step2)はオフラインでの比較・照会と再現、元情報への対応、通常Viewerでの観察・保存の維持を中心に置く。ブラウザ内再計算や新比較パネルは必須としない。
- **責務の分離**　[DocSync3と入口追補のレビュー](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-docsync3/step2-docsync3-advisor-review.md)を経て[Design2](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-design2/step2-design2-report.md)が[設計レビュー](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-design2/step2-design2-advisor-result-review.md)を通過。[Implement2の結果レビュー](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-implement2/step2-implement2-advisor-result-review.md)でオフラインの既存結果の読取りと追加照会、通常配信からの実験用の5依存と場の配信の退役、[科学用v1・v2の継承](phase5_scientific_data_contract.md#phase5-step2-save)を確認した。
- **実機の根拠**　[V3](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-prepare-validation3/step2-validation3-advisor-result-review.md)で旧保存の復元・固定親と参照鎖を確認。圧力上下限の末尾が見切れたため、[Fix2](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-fix2/step2-fix2-report.md)で欄幅のCSSだけを変更し、[V4](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-validation4/step2-validation4-advisor-result-review.md)で標準・狭幅表示と保存復元を確認した。[両系列の範囲と未確認事項](viewer_real_device_validation.md#viewer-phase5-step2)を保つ。

<a id="phase5-step2-acceptance"></a>
### Step2の機能受入れと残る処理

**2026-12-27 JST、[本人がStep2を受け入れた](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-docsync4/user-acceptance.md)。** [直前の総括](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-validation4/step2-validation4-step2-acceptance-summary.md)の適用範囲と制約を前提に、阿蘇の旧保存0・50に対する[条件付き空間比較](phase5_evaluation_and_references.md#phase5-step2-results)、点・線のオフライン照会と通常Viewerの観察・保存互換を対象とする。総括冒頭や各原報の未受入れは発行時点の記録。[追加の本人操作を必須とした提案](governance/phase5-failure-cases-ja.md#phase5-step2-recheck)は撤回済み。担当側の客観確認を新しい本人所見に含めない。

- **文書レビューと残る処理**　[受入れ文書同期（DocSync4）](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-docsync4/step2-docsync4-instruction.txt)の15文書は2026-12-27 JSTに[相談役の内容レビュー](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-docsync4/step2-docsync4-advisor-review.md)を通過した。本人の研究Git反映・push、実remote確認、進捗反映・完了処理は未了。今回の[委任](governance/phase5-rules-ja.md#phase5-delegation)は、相談役が[この状態反映](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-docsync4/step2-docsync4-supplement-instruction.txt)の文書レビューを終えた時点で終了する。
- **研究上の限界**　[資料の適用範囲](phase5_scientific_data_contract.md#phase5-metadata)を踏まえ、元runの核・h・重み・ownership・ghost・境界、原座標の物理単位、圧力基準、物理秒、IDの有効区間・再利用・付替えは未確定。用途別許容誤差、全域・全時刻、第二現象への一般化は未評価。
- **[Step3への引継ぎ](phase5_research_and_scivis_plan.md#phase5-step3)**　A0・I1と版、元行、領域別・局所の差と費用を渡す。観測と時間モデルの比較は後続の課題。詳細設計開始や方式採用の決定はしていない。
