# Viewer Phase 1〜5の役割と要件の引継ぎ

2026-12-27 JST更新。[Phase 3.5 Step2 Design2](../../reports/webgpu-4dgs-viewer/phase35/step2/step2-design2/step2-design2-advisor-overall-policy.md)に続き、[承認済みの全体方針と機能別の担当](phase3_5_webgpu_redesign_plan.md#phase35-steps)を反映した。Viewer内の各Phaseが何を解き、どの要件をいつまで引き継ぐかを本書で定める。番号は実装順や工数を表さない。

## 1. 研究利用から決める責務

[共通50](../../4dgs-development-governance/50_4DGS_RESEARCH_PROGRAM_GOALS_JA.md)が研究目的とproject間の境界を定める。[統合Phase5](phase5_research_and_scivis_plan.md)では科学処理とViewerを同じ計画で管理する。SPH時系列の物理量、粒子と時刻の対応、由来を保つ直接変換研究のために、Viewerは変換結果を含む入力を利用・表示・検証する。研究者が場面を開き、任意時刻を選び、動く対象を自由視点で追い、止めて見た像と状態を保存できることを出発点にする。描画速度だけから物理場の精度や変換方式の優位性は判断できない。

採用Bでは時空間の結合を持つ4D分布を要求時刻で評価する。連番3DGSの交換はこの意味を満たさない。表示用の3D断面を作っても元の時間表現への対応を保つ。統合Phase5のStep3では科学側がID軌跡と時空間Gaussianの適用条件を比較する。Viewerから4×4共分散形式を一律に求めない。

[旧直接変換の実績](../../sph-to-4d-gaussians/docs/phase1-current-state.md#research-freeze)を当時の条件で参照し、今後の意味は[科学データ契約](phase5_scientific_data_contract.md)で定める。単一出力の表示・照会の実績から時系列の粒子対応は確定できない。例えば出力番号・rank・ファイル内点番号を含む元記録キーは、その時点の出所を特定する。並べ替えやrank移動を越える物理IDは入力側の対応による。未提供のIDや物理値を作らず、単位不明・未観測とゼロ、物理量と表示色を分ける。[条件が未提供の項目](phase5_scientific_data_contract.md#phase5-metadata)は影響する結論に限って保留する。

<a id="viewer-phases"></a>
## 2. 各Phaseの到達点と役割の終了

| Viewer Phase | 解く問題と到達点 | 引き継ぐもの | 役割の終わりと次への条件 |
|---|---|---|---|
| 1 | ブラウザで入力を解釈し、Gaussianを表示して視点を動かす基礎 | 入力・座標・投影の意味、操作経験、元データと表示の対応、再現資料 | 初期デモ・WebGL2構成を将来の配信方式に固定しない。受入れ範囲は当時の条件に限る |
| [2](phase2_webgl2_closure_summary.md)（完了） | WebGL2での成立範囲とCPU依存、GPU処理と受渡しの限界を確定 | GUIと操作の利用目的、数式・CPU参照、比較条件、制約の計測と原因 | 限界を確認して方式選定の役割を終えた。WebGL2用CPU処理、packed形式やstaging配置は新backendの要件にしない |
| [3](phase3_webgpu_backend_design.md#phase3-phase4-functional-boundary)（Step127で完了） | 実用的なWebGPU Viewerを目指した。範囲変更後、採用条件の描画、有限の手動操作、同世代保存と原因分析を参照成果にした | 数値の意味、カメラ、表示と保存の対応、比較可能な証拠。[Step126](phase3_current_state.md#step126-full-manual-scope)の全点描画・手動操作・保存と、未達だった通常操作・再生の実用性を3.5へ | WebGPU成立までの保険だったWebGL2、旧全点・手動renderer、証明工程と当時の内部配置は当時版で再現する |
| [3.5](phase3_5_webgpu_redesign_plan.md)（[最終受入れ・完了](phase3_current_state.md#phase35-final-acceptance)） | Phase 3から引き継いだ通常操作・再生の実用性を、受入れ範囲の標準WebGPU Fで確保した。全点と任意設定、操作・再生中の自動軽量化と復帰、表示調整、同世代保存・復元、別寸法の静止画出力を統合した | 利用能力、数値と全点の意味、[三つの対応](#viewer-lifetimes)、実効条件と計測の適用範囲 | Step2で旧描画器・診断用配信の現役維持を終了。改訂Step3で専用切替への依存を終了。[Step4までの証拠](phase3_current_state.md#phase35-step4-acceptance)は各版の条件に限る |
| [4](phase4_and_later_scalability_design.md#viewer-phase-boundary)（条件付き） | 必要な入力・設定・機器で実測した規模・速度・効率の不足に対し、追加高速化、LoD、streaming、out-of-core、圧縮等から必要な手段を選ぶ | 3.5の利用・意味・identity・保存対応、追加する近似と誤差・資源・速度の根拠 | 目的の規模で成立すれば不要な候補は実施しない。stride 8、上限30,000、固定面寸法を将来の上限にしない |
| [5 物理量保持4D Gaussian直接変換・科学可視化](phase5_research_and_scivis_plan.md)（[Step1機能受入れ](phase3_current_state.md#phase5-step1-acceptance)・[Step1完了](phase3_current_state.md#phase5-step1-completion)・[Step2機能受入れ](phase3_current_state.md#phase5-step2-acceptance)・[Step3への引継ぎ](phase5_research_and_scivis_plan.md#phase5-step3)・Phase継続中） | 変換・数値研究と観察・照会を六Stepで評価する | 原情報、時間・群の対応、場の誤差、実提示状態と保存、比較根拠 | 科学側が変換・誤差制御統合を、Viewer側が利用機能を担う。旧projectのStep順・試行形式・固定規模は継承条件にしない |

<a id="viewer-phase35-handoff"></a>
### Phase 3.5から何を引き継ぐか

[本人が受け入れた通常経路](phase3_current_state.md#phase35-final-acceptance)を出発点とする。対象内の欠落や誤保存を許す近似へ読み替えない。旧版の性能測定や資源の論理量から、現行の全点高fpsや実VRAMは導けない。

- **[Phase 4](phase4_and_later_scalability_design.md#viewer-phase4-handoff)**　必要な規模・速度・効率に不足がある場合に限り、実測した不足と改善の対象を対応付ける。数値・全点・提示世代と保存の対応を比較の基準とする。LoD等の再評価には共通50の条件を適用する。
- **[Phase 5](phase4_and_later_scalability_design.md#viewer-phase5-scientific-visualization)**　対象規模が足りればPhase 4を一括実施せず、利用可能な描画基盤と[三つの対応](phase3_5_webgpu_redesign_plan.md#phase35-three-boundaries)を使える。[Step1](phase5_research_and_scivis_plan.md#phase5-step1)で阿蘇0・50の原値・基底、観察・元情報照会・保存復元を結んだ。原属性splatと指定位置の物理場を区別し、版・対応・A0対照を[Step2の空間近似と場の照会](phase5_research_and_scivis_plan.md#phase5-step2)へ渡す。[Step2の有限比較](phase5_evaluation_and_references.md#phase5-step2-results)を受け、A0・I1、版と元行、局所差と費用を[Step3の時間比較](phase5_research_and_scivis_plan.md#phase5-step3)へ引き継ぐ。時系列の同一性や連続4Dは未確定。

2026-12-23 JSTの[本人承認](../../reports/webgpu-4dgs-viewer/phase5/integration-docsync1/user-approval.md)により、[先行の受渡設計](phase3_current_state.md#sph-interface-status)を参照成果として統合計画へ引き継ぐ。[Phase 3.5の完了](phase3_current_state.md#phase35-final-acceptance)と対象別の受入れを維持する。後続の進行は[現在地](phase3_current_state.md#phase5-status)で確認する。

物理場・時間対応の誤差を制御する適応統合はPhase5の科学側が扱う。表示負荷のためのLoD等は実測で必要になった範囲でPhase 4が扱う。科学評価はViewer完成を待たず、操作に必要な区間読込みもPhase 4待ちにしない。

<a id="viewer-lifetimes"></a>
## 3. 要件の寿命と配置

| 対象 | どこで何のために残すか | どこまでで役割を終えるか |
|---|---|---|
| 入力、計算、操作、保存 | 座標・時刻・投影・色の規約、真の4D評価、視点操作・再生・停止・時刻選択、実表示のJSON／PNGを通常経路で維持 | 旧CPU処理順、全件の倍精度展開、検算待ち、次世代提示だけで保持済み保存を取り消す条件は継承しない |
| 三つの対応 | 時間評価→表示用3D断面、描画番号→入力版・時点・元レコード、実表示面→その面を作った状態を保つ | 並列化・融合後に対応がたどれればよい。CPU向け全件表や毎frameの証明は不要。描画番号を物理IDに流用しない |
| 通常Fと共有部 | [Step1の比較・三評価・本人確認](phase3_current_state.md#phase35-accepted)に基づき固定混合F、固定版Radix下位処理、Three等と必要な出典・許諾を継続 | 現行用途で判断する。今回の方式再選定も将来の永久固定もしない |
| WebGL2 fallback、旧Phase 3 renderer・全点／固定範囲／手動／連続profile、帯版、旧参照画面 | 再現は当時の版、入力、配信候補、原本、reader、版記録へ戻る | 現行の配信・UI・保守・回帰義務から外す。WebGPU不成立やdevice lossは利用者へ事実と得られた情報を示す。旧版へ暗黙復帰しない |
| 既知入力と表示条件 | [Step4](phase3_5_webgpu_redesign_plan.md#phase35-profiles)で静的3D、時間付き非回転3D、真の4D、旧GPU SH2と旧CPUの空間0〜3・条件付き時間色1／2を規約別に扱う。形状・色、宣言・格納・有効・選択を分ける | 旧CPU色の意味をWebGPUへ継承する。旧rendererや共有128-byte staging、任意の式比較スイッチは当時版に置く。BのSH0/0や固定寸法を一般仕様にしない |
| [観察・入力準備・条件共有](phase3_5_webgpu_redesign_plan.md#phase35-settings) | Design3では観察中の調整を画面に残し、単位・校正・時刻換算・規約を入力に結ぶ。表示条件は任意の設定JSONで再利用し、提示の再現には保存JSONを使う | 場面交換で前の入力解釈を持ち越さない。[Design4](phase3_5_webgpu_redesign_plan.md#phase35-resume-playback)でも入力の秒換算を観察倍率・表示上限から分離する。開発診断を観察や設定ファイルの要件にせず、設定で復元直後の像を上書きしない |
| 表示と出力 | Step4で[画面に合わせる／固定](phase3_5_webgpu_redesign_plan.md#phase35-display-size)を選び、校正・提示・実寸を区別する。Design3の固定指定は通常時の最終実寸とする。[表示中の像の保存と別寸法の一枚出力](phase3_5_webgpu_redesign_plan.md#phase35-image-output)は押下世代のコピーと、出力設定を開く際に停止前の実提示を親として確保し、指定寸法で別に描く一枚を区別する。Implement1では通常v4・出力v1、Implement2＋Fix1は通常v5・出力v2、[現行](phase3_5_webgpu_redesign_plan.md#phase35-resume-playback)は通常v6・出力v3を書き、実提示像と再開条件を分ける | 旧保存の最初の実効像を維持する。自動表示での寸法更新を旧固定表示の挙動に縛らず、出力のために通常設定を上書きしない |
| 全点利用と数値互換 | [改訂Step3](phase3_5_webgpu_redesign_plan.md#phase35-step3)で採用B全3,248,901行のstride 1・予算なしと任意設定を統合。倍率を独立に選び、正当な除外、元行対応、大域順序・F合成、実表示の原寸保存と復元を保つ | 全点専用モードで品質欄と上書きを無効にする構成は終了した。Fの全層混合と旧CUDAの寄与前打切りへの互換性は別に判断する。今回のGPU常駐配置は将来の全入力の必須条件にしない |
| 参照・検証支援 | CPU数式参照、独立reader、回帰は判断に使うものを研究・開発側に限定。比較用C、他OSS、collector、過去認可は固定版・許諾・原本・失敗と保全 | 通常初期化や操作待ちから分離し、旧readerで新方式を一律に裁定しない。必要な出力から調査し、旧比較の二方式常設や枠の再使用をしない |
| upstreamライブラリ・汎用デモ | 現役Viewerが必要とする依存と出典を特定する | 不要な接続と配信を外す。無関係なライブラリ全体の削除や旧描画器維持を名前から決めない |

旧Phase 3作業先の既存変更はそのまま保全する。旧帯版はそこに含まれないため、Step1完了版と実際の取得版を参照する。旧入力をWebGL2で表示できた事実も当時の条件へ結ぶ。再現先を現行buildへ同梱する必要はない。

Step2 Implement2で標準を通常Fに一本化した。2026-12-19 JSTにValidation1の客観確認とValidation2の計時なし本人確認で、通常保存の受領・独立照合と所有終了が成立した。取得・照合の支援は通常起動に依存を残さず、各版の原本とともに保全する。2026-12-20 JSTに[Step2は完了](phase3_current_state.md#phase35-step2-completion)した。

[Step3 Validation1](phase3_current_state.md#phase35-step3-validation1)の全点4対と軽量1対はImplement1＋Fix1の実機履歴で、残枠はない。[改訂Step3 Implement2](phase3_current_state.md#phase35-step3-implement2)は、[実機での客観評価と本人確認](viewer_real_device_validation.md#viewer-step3-full)を経て、2026-12-20 JSTに[採用B・指定研究席の範囲で機能受入れ済み](phase3_current_state.md#phase35-step3-acceptance)。旧保存の実効像と次の明示操作用の設定を区別する。[Step4](phase3_5_webgpu_redesign_plan.md#phase35-steps)はSceneSpecと共通後段を継承し、入力別の解釈・追加色と形状条件・GUIを加えた。[改訂Step3完了](phase3_current_state.md#phase35-step3-completion)と[Step4完了](phase3_current_state.md#phase35-step4-completion)を各版の条件に結び付けて読む。

## 4. 参照先と適用範囲

[Viewer規則](governance/viewer-rules-ja.md#viewer-design-review)は設計・レビューの進め方、主計画は[Step2の整理](phase3_5_webgpu_redesign_plan.md#phase35-cleanup)と[全4 Step](phase3_5_webgpu_redesign_plan.md#phase35-steps)・[63項目の判断と担当](phase3_5_webgpu_redesign_plan.md#phase35-matrix)、[現在地](phase3_current_state.md#phase35-final-acceptance)は現物・取得実績、[将来設計](phase4_and_later_scalability_design.md)は拡張候補を所有する。共通の役割・権限を継承し、Phase固有の技術条件、実行枠、過去の受入れはそれぞれの適用範囲で読む。[Phase 3.5で採用した運用](governance/phase35-rules-ja.md#phase35-closeout)は後続へ自動継承しない。
