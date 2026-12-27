# Phase 4以降のscalability・streaming・科学可視化設計

更新日 2026-12-27 JST。[Phaseの引継ぎと役割終了](viewer_phase_lifecycle_design.md#viewer-phases)を適用する。本書はPhase 4の技術候補・評価と統合Phase5で引き継ぐ表示側の境界を扱う。
Phase 4は必要時のみ。Phase5は[全体計画](phase5_research_and_scivis_plan.md)を本人承認済み。阿蘇の[Step1機能受入れ](phase3_current_state.md#phase5-step1-acceptance)は対象入力と確認した条件に限る。[Step1完了](phase3_current_state.md#phase5-step1-completion)後、[Step2](phase5_research_and_scivis_plan.md#phase5-step2)の条件付き空間比較、オフライン照会、通常観察と保存互換を[本人が2026-12-27 JSTに機能受入れ](phase3_current_state.md#phase5-step2-acceptance)。[Step3](phase5_research_and_scivis_plan.md#phase5-step3)へ時間対応の課題を渡す。Phase5は継続中。データの扱いは[科学データ契約](phase5_scientific_data_contract.md)を参照。

Phase 4・5はそれぞれ[Viewer共通規則](governance/viewer-rules-ja.md)を継承し、[Viewerの失敗例](governance/viewer-failure-cases-ja.md)を参照する。 統合Phase5には[固有の設定](governance/phase5-rules-ja.md)と[失敗例](governance/phase5-failure-cases-ja.md)を適用する。
技術的な依存があっても、[Phase 3.5の実機委任・直接転送の試行とPDCAの設定](governance/phase35-rules-ja.md#phase35-closeout)や実行枠は自動継承しない。各Phaseの採用設定はその対象と承認範囲で判断する。

## 1. この文書の目的

この文書は、次の共有チャットから、4DGS ViewerのPhase 4以降に
応用できる可能性がある設計要素を抽出し、現在のrepository設計と整合する形で
整理したものである。

- [4DGS Viewer 引継ぎ](https://chatgpt.com/share/6a86a655-5848-83e9-b5a8-815fd2be820c)
- [Casberry 3D調査結果](https://chatgpt.com/share/6a86a684-70f8-83e8-9c8c-e7b70e3e5db6)
- [Splat.js調査](https://chatgpt.com/share/6a8d2d56-faf4-83ee-8141-379ab0e249c7)

- [10月のGaussian Splatting研究・実装情報](https://chatgpt.com/share/6ae03407-6d90-83ec-b094-365f1265546d)

共有チャットは調査履歴と設計候補のsourceであり、そこに含まれるSNS投稿、
製品性能、未公開研究の主張を、そのまま採用済み要件とは扱わない。採用前には
公式仕様、paper、repository、license、再現benchmarkを個別に確認する。

現在地の正本は `docs/phase3_current_state.md`、Phase 3の長期設計は
`docs/phase3_webgpu_backend_design.md` である。通常描画経路の再設計は[Phase 3.5計画](phase3_5_webgpu_redesign_plan.md)が所有する。

研究program全体の目的階層とprojectの役割は
[`50_4DGS_RESEARCH_PROGRAM_GOALS_JA.md`](../../4dgs-development-governance/50_4DGS_RESEARCH_PROGRAM_GOALS_JA.md)
を正本とする。Viewerは直接変換結果の利用・検証基盤であり、統合Phase5の科学処理が変換・数値評価を所有する。

本書のPhase 4は、このViewer project内のscalability、streaming、GPU resource、
compression、LODだけに属する。別projectのPhase番号、ticket、設計はViewerの
現在地や実装認可へ持ち込まない。以下の外部方式も、read-only investigationまたは
将来のdesign spike候補であり、採用済みcontractではない。

## 2. 共有チャットから確認した固定方針

### 2.1 Viewerの責務

4DGS Viewerは、入力元に依存しない汎用的なブラウザ表示基盤である。

- WebGPUがproduction renderingを所有する。
- WebGL2はPhase 2・3当時の制約と比較を調べるための再現先に置く。将来のfallback、通常配信、回帰経路として常設する義務はない。
- Three.jsはUI、camera、viewer shellのadapterであり、4DGS renderer semanticsの
  ownerにはしない。
- CUDAはreference、先行手法の評価、将来のオフライン変換に利用できるが、
  WebGPU Viewerの表示責務をCUDAへ移さない。
- SPH / VTUからの直接生成・数値評価はPhase5の独立したオフライン科学処理が担い、通常のブラウザ描画から分離する。

[科学データ契約](phase5_scientific_data_contract.md)が形式・由来・粒子や群の対応・時刻・物理属性を定める。計画・Step・受入れを統合し、旧projectやCorrectedの採番とは区別する。

### 2.2 Phase 4へ持ち込む対象

Phase 4以降で優先して検討する対象は、次の通りである。

- 大規模sceneのchunkingとout-of-core処理
- network streamingとprogressive loading
- GPU residency、cache、eviction、prefetch
- 空間LODと時間LOD
- payload compressionとformat adapter
- WebGPU向けsort、culling、overdraw削減
- device、GPU memory、network bandwidthに応じたbudget制御
- 採用方式に応じた参照（旧CUDA互換を調べる場合は対応するCUDA、全点基準なら該当方式の全点結果）による性能・品質・物理量誤差評価

ゲーム物理、衝突判定、AIによる未観測領域生成、アバター、影、一般的な
image-to-3D生成は、Viewerのscalability責務とは別である。

<a id="viewer-phase-boundary"></a>
## 3. 最重要のPhase境界

Phase 3の原目的は実用的なWebGPU Viewerだった。Step127と範囲変更後のPhase 3は、採用条件のWebGPU描画・有限な手動操作・同世代保存、通常経路の制約・原因分析を参照成果として2026-12-11 JSTに完了した。Phase 3では通常操作・連続再生の実用性が未達だった。 [現在地§29](phase3_current_state.md#step127-migration-reassessment)

[Phase 3.5の最終受入れ](phase3_current_state.md#phase35-final-acceptance)により、研究席のEdge・RTX 3080 Ti Laptop GPU、採用Bと各版で確認した既知入力・設定の範囲で、読込みから操作・再生・停止、保存・復元までの通常WebGPU基盤が成立した。[数値・設定と出力の継承範囲](viewer_phase_lifecycle_design.md#viewer-lifetimes)に従う。

[Phase 3.5 Step1](phase3_current_state.md#phase35-accepted)は2026-12-18 JSTに採用B・研究席・指定品質の範囲で本人受入れと完了処理を終えた。開発入口の通常Fは真の4D評価・固定版Radix下位処理・固定混合を使う。§9の外部候補、未採用表記や旧bitonic・tile構成との比較は各調査時点のもの。

[Step2の改訂方針](phase3_5_webgpu_redesign_plan.md#phase35-cleanup)に従い、Implement2で標準入口を通常Fに一本化し、旧参照画面・旧描画器とその専用UI・専用試験を現役から外した。旧版の再現手段を保全し、2026-12-19 JSTの移行後実機確認・本人確認と通常保存の照合を経て、[2026-12-20 JSTに本人がStep2の機能を受け入れた](phase3_current_state.md#phase35-step2-acceptance)。同日、[研究Git・実remote確認・進捗反映まで完了した](phase3_current_state.md#phase35-step2-completion)。

[Step3 Validation1](phase3_current_state.md#phase35-step3-validation1)の全点手動描画・原寸1280×720保存と軽量への往復は旧二モード版に限る。[改訂Step3 Implement2](phase3_current_state.md#phase35-step3-implement2)は採用Bを一度読み、共有母列・派生列で任意設定、全点基本設定での一時軽量化と復帰、提示世代のv3保存と旧v1/v2復元を実装した。実機での客観評価と本人確認を経て、[本人が2026-12-20 JSTに採用B・指定研究席の範囲で機能を受け入れた](phase3_current_state.md#phase35-step3-acceptance)。[改訂Step3の完了](phase3_current_state.md#phase35-step3-completion)後、[Step4 Implement1](phase3_current_state.md#phase35-step4-implement1)は[自動／固定表示と一枚出力](phase3_5_webgpu_redesign_plan.md#phase35-display-size)を含め実装・オフライン回帰のレビューを通過した。[Implement1の実機実績](phase3_current_state.md#phase35-step4-validation)と[V6の本人指摘](phase3_current_state.md#phase35-step4-design3)を経て、[Implement2＋Fix1](phase3_current_state.md#phase35-step4-implement2)でDesign3を実装した。[V9の本人所見](phase3_current_state.md#phase35-step4-design4)は当時のGUIに限る。[Design4の再生速度と表示上限](phase3_5_webgpu_redesign_plan.md#phase35-playback)をImplement3で実装し、Fix2とV14を経て本人が[Step4の機能を範囲付きで受け入れた](phase3_current_state.md#phase35-step4-acceptance)。[Step4完了](phase3_current_state.md#phase35-step4-completion)時の通常版はImplement3＋Fix2。30／60fpsは表示上限であり、実提示頻度を保証しない。

<a id="viewer-phase4-handoff"></a>
**Phase 4への引継ぎ。** 研究に必要な入力・視点・時刻・品質設定と使用機器をそろえ、実測で規模・速度・効率の不足が判明した場合に対象を選ぶ。採用した[数値規約と全点処理](#viewer-exact-full-scene-gate)、表示世代と保存の対応を基準に、分割だけで結果を保てる場合と近似を伴う場合を区別する。旧Stride 8・上限30,000や当時の固定寸法を将来上限にしない。

追加高速化・LoD・streaming・out-of-core・圧縮は候補にとどまる。選ぶ際は、何を近似しどの時点で省くか、画質と物理量の誤差、粒子・時刻の対応と由来、転送量・保持量・実測時間への影響を分けて評価する。これまでの論理容量から実VRAMや全負荷時の性能は決められない。

**規模を広げるときの基準。** [起動・待ち・規模の調査](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-investigation7/step1-investigation7-report.md#L127)では、正式再生の最大可視6,674件と、実GPUで30,001件から30,000件を採用した境界試料を区別した。常時3万件・高被覆での性能は未実証。時間評価・投影の候補数、採用数と重なり、解像度、単一bindingがどの程度制約するかを必要な入力・品質に沿って判断する。

- Step2完了版はstride 8以上、常駐母列406,113件（採用B）、上限30,000、原寸最大640×360だった。[当時計算](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-investigation7/step1-investigation7-report.md#L155)の64,300,888 Bはこの軽量条件の定常論理量。全行分の係数311,894,496 BはV24のdevice条件を超える。改訂Step3では初期の軽量設定でも全行を共有し、ヘッダーから最大設定に必要なlimitを要求する。
- [改訂Step3の容量](phase3_5_webgpu_redesign_plan.md#phase35-capacity)は採用Bの初期軽量493,155,808 B、全点原寸705,157,680 BのGPU論理量。母列初期転送は311,894,496 B。設定変更時の再読取りをなくす一方、旧軽量より初期転送・保持量が増え、拡大した領域は縮小後も再利用する。[V2](phase3_current_state.md#phase35-step3-validation2)で実際に容量を拡大して利用できたが、低メモリ化や起動高速化は結論できない。単一binding、総割当、実VRAM、実時間を分ける。分割しても全体の採用・深度順とF合成を保つ。単一列の制限から直ちにout-of-coreの必要性は導けない。

[三つの境界](phase3_5_webgpu_redesign_plan.md#phase35-three-boundaries)は時刻評価と3D断面、描画番号と入力版・時点・元レコード、表示面と実表示状態を結ぶ。採用Bの元行から物理粒子IDを推定しない。統合Phase5では[阿蘇の原属性表示と照会](#viewer-phase5-scientific-visualization)を実装した。観測IDの継続性と元SPH場への忠実性は未確定。LoD・streaming等は必要性に応じて判断する。

<a id="viewer-exact-full-scene-gate"></a>
### 3.1 Phase 3の参照成果とexact full-scene gate

本節制定時のproduction resident worksetは一つの連続rangeを選択し、device capacityを
超えるrecordを明示的なnon-resident recordとして扱っていた。そのbounded ownershipだけでは
scene全体を処理したことにならないため、以下のexact gateを設けた。
Phase 3の記録では[Step125](phase3_current_state.md#step125-fixed-full-scope)の採用B固定全点と
[Step126](phase3_current_state.md#step126-full-manual-scope)の有限な手動操作・同世代保存で、
各採用条件の全点処理・CUDA比較が成立している。これは任意入力・全時刻・全deviceへの保証ではない。

**全点処理の主張。** 対象の入力版・時刻・実効条件と全母集団を明示し、全source recordsを扱った根拠を次のいずれかで示す。過去の3,231,588件や[採用B](phase3_current_state.md#step122-adopted-range)の件数を他入力の定数にしない。

1. device limit内で全recordを同時residentにする。
2. correctness-preservingなchunk処理により、全recordを欠落なく処理する。

exact chunkingは全点の正しさを成立させるための方式であり、近似LODとは受入条件が異なる。
device limitを越えるsceneで全点の正しさを主張する場合は、対象経路で上記gateを満たす。
採用条件のPhase 3参照成果と同Phaseの終了条件は[現在地§29](phase3_current_state.md#step127-closure-conditions)に従う。

**合成の正しさ。** 各chunkを独立に最終画像へ合成するとchunkをまたぐ深度順が失われ得る。採用した数値方式の大域順序と合成を成立させる。次はPhase 3のCUDA互換を主張する場合の具体例である。

- 全chunkが生成したtile referenceを統合し、同一のglobal per-tile orderingと
  compositorへ渡す。
- chunk間のdepth intervalが非交差で、front-to-backの合成順序を証明できる。
- 別方式を使う場合は、CUDA full-scene結果と同値であることをartifactで証明する。

silent omission、chunk単位の不正な合成、fixed resident rangeだけによる
full-scene完了宣言は禁止する。

Step3の全点条件では全母集団の処理を示し、時間・投影・画素寄与に基づく正当な除外と予算による欠落を区別する。軽量条件では点数制限・間引き・解像度調整を使える。改訂Step3では全点の基本設定も保持し、有効な操作・再生上書きの間だけ一時調整する。表示・保存に実効条件を結び付け、終了後は最新状態を基本設定で描く。
旧全点経路の数値・保存契約は当時版で再現する。現行Fの全層混合と旧CUDAの寄与前打切りへの互換性を分け、旧全点rendererの常設や全方式のCUDA同値を要求しない。

### 3.2 Phase 4のapproximate scalability

Phase 4では対象方式の受入れ済みの意味と適用範囲を基準にperformanceとscalabilityを検討する。
LOD、opacity-aware culling、early termination、quantizationなど、結果を近似する
可能性がある機能は、exact full-scene modeと別のacceptance contractを持つ。

LOD、streaming、compressionは現在の必須実装ではない。real-time利用が実測上成立しない場合に
限り、必要性と影響を独立責務として再評価する。以下の記述はその場合に備えた将来候補と
技術契約の記録であり、この再評価条件または別途の実装認可を置き換えない。

したがってruntime modeは、少なくとも概念上、次を区別する。

| mode | 目的 | 完了条件 |
|---|---|---|
| exact full-scene | 対象方式での全source populationの正しさを証明する | 欠落・重複なし、大域順序・合成を確認。旧CUDA互換を主張する場合は対応するfull-scene比較に合格 |
| progressive exact | 表示途中は不完全でも、最終的にexactへ収束する | missing / inflightを明示し、収束後にexact gate合格 |
| budgeted LOD | device / network budget内で対話性能を得る | 近似内容、品質誤差、物理量誤差、poppingを別評価 |

<a id="viewer-phase5-scientific-visualization"></a>

### 3.3 統合Phase5における科学可視化の責務

[2026-12-23 JSTの本人承認](../../reports/webgpu-4dgs-viewer/phase5/integration-docsync1/user-approval.md)に基づき、[統合計画](phase5_research_and_scivis_plan.md)の観察側で[通常WebGPU F](phase3_current_state.md#phase35-final-acceptance)を継承する。対象入力・操作・機器で追加の規模や効率が実測上の制約になった場合だけ§3.2に戻る。科学評価は表示機能の完成を待たない。

<a id="sph-viewer-receiver"></a>
#### SPH受渡しの受取側（receiver）

受取側は[科学データ契約](phase5_scientific_data_contract.md)に従って入力を解釈し、描画・選択照会・保存復元を担う。阿蘇の出力0・50・100は[旧受渡設計](phase3_current_state.md#sph-interface-status)の候補で、この三出力案は未実装。現行の[Step1の参照版](phase5_scientific_data_contract.md#phase5-step1-profile)は0・50の二出力。形式方針は[決定済み](phase5_scientific_data_contract.md#phase5-formats)であり、必須規模、照会APIやGPU配置を旧案から固定しない。

| 研究者の操作 | Viewerが対応付ける内容 |
| --- | --- |
| 時刻・視点・属性を選ぶ | 入力版に基づく座標変換と単位、出力順・記録時刻・物理時刻と評価時刻を区別する。粒子属性の着色と空間での再構成場を明示し、表示範囲・伝達関数・凡例を結ぶ。観察倍率から物理秒を補わない |
| 表示中の対象を調べる | 実際に提示した時刻・採用集合から選択対象を識別する。重なりや統合がある場合の候補、統合単位と構成粒子の対応、原値・統合値・再構成値のどれを返すかを明らかにする。単位が不明でも元行と原値を確認できる範囲は残す |
| 見た結果を保存し再現する | 実提示世代の像に入力版・時刻・視点・物理属性・伝達関数と採用集合を結ぶ。遅着した照会や次の提示で保存元を差し替えない。科学参照の拡張は版を分け、設定v2、通常保存v6、別寸法出力v3と旧保存の復元直後の像を保つ |

**対話照会と資源。** [旧研究用の独立照合](../../sph-to-4d-gaussians/docs/data-contract.md#aso-observation-series)は1 IDの追跡でも全101本の原CSV約12.1 GBを読む。これを選択のたびに実行せず、版を確認できる保存原値と索引から必要な対象を読む。原本総量や保存一式の容量からGPU所要量を推定しない。対象時刻の描画用データ、照会用の原値・索引、転送量、表示・保存・照会が重なる間の最大常駐集合と解放時点を各Stepの詳細設計で区別する。全時刻・全属性の常駐を前提にしない。

**照会へつなぐ三つの対応。** [時間評価から3D断面、描画番号から入力版・時点・元レコード、表示面から実表示状態](phase3_5_webgpu_redesign_plan.md#phase35-three-boundaries)をたどれるようにする。元行はその入力での位置を示す。時刻を越える物理粒子IDには使えない。例えば一つのGaussianが複数の粒子を代表する場合、照会で返すのが元の各粒子の値か統合値かを決め、統合単位・ID対応・物理量・単位・時刻・由来を変換側と明示する。入力版がnullの記録から未提供の対応を作らない。
<a id="viewer-scientific-color"></a>
**外観の色と物理量の表示。** [Phase 3.5 Step4](phase3_5_webgpu_redesign_plan.md#phase35-profiles)では既知入力の色を扱う。Implement1の空間3次・時間色の検算は人工係数例に限る。SH0でも高彩度RGBを表せる。視線依存の外観、時間色、背景・α合成後の画素と元の物理値を区別する。カルマン渦の符号別、阿蘇のゼロ／非ゼロの色分けは静的な表示例に限る。圧力コンターの規約、真の4DGSへの直接変換の成立、変換器の恒久形式をここから導かない。

閾値やカラーマップを用いる場合も、物理値の色がカメラ方向だけで変わらないよう外観用SHと分ける。Phase 3.5 Step4では入力版・時刻・元行と提供された外部ID・属性参照を保ち、未知の値を補わない。[Design3の任意設定JSON](phase3_5_webgpu_redesign_plan.md#phase35-settings)はViewerで入力を解釈し表示条件を共有するために使う。直接変換の恒久形式や物理属性の供給契約を定めず、物理量選択・凡例・粒子照会をStep4に加えない。

[変換側の旧Step 4](../../sph-to-4d-gaussians/docs/phase1-current-state.md#next-display-candidates)で希望された二色表示、速さ配色、約10 IDの観測軌跡は、分類根拠・速さと色の関係・欠測を伴う観測区間を確認する用途として引き継ぐ。旧Viewerコピー、固定カメラや新規の背景地形を受渡条件にしない。

#### 評価範囲と根拠

観察側では対象入力・属性・時刻を定め、表示解釈、元値照会と保存・復元を[科学側の評価](phase5_evaluation_and_references.md)と区別する。 [Step1の実機確認](viewer_real_device_validation.md#viewer-phase5-step1)では通常FのGPUで原属性を配色・投影・選別・整列・合成し、同時に書く番号面で最後に有効な色を書いた行を照会した。元値の取得は要求時に限る。全行の表示保存から再生性能やPhase 4の必要性を推定しない。

[Step2の通常版](viewer_real_device_validation.md#viewer-phase5-step2)は原属性の観察を引き継いだ。科学側の[場の点・線照会](phase5_scientific_data_contract.md#phase5-step2-query)は表示上限と独立に全元行を対象とし、従来の実験用配信を必要としない。旧照会を読むために保存原本を残すことと、全方式の科学archiveをGPUへ常駐させることは別である。[時間対応の比較](phase5_research_and_scivis_plan.md#phase5-step3)でも入力・出力・元行を保ち、裏付けのある区間でID対応を扱う。
既存の近似誤差評価とStep124の限定受入れは、その採用条件に従う。

program全体の目的とownerは§1で参照するPRG-GOAL／ROLE／IFACE／PHASE／REALTIMEに従う。
[六Step](phase5_research_and_scivis_plan.md#phase5-steps)の下で次の責務を分担する。物理誤差を制御する統合はPhase5の科学側に属し、表示側のLoDと区別する。
受渡時のデータ保護には[§8の科学属性・identity・由来の扱い](#8-compressionと科学データの保護)を用いる。

| 評価のowner | 評価する対象 |
|---|---|
| Phase5 科学側 | 元のSPH場と変換後に再構成した物理場の同一位置・時刻での誤差、粒子・時刻の対応、データ効率。画像の見た目を物理誤差の代用にしない |
| Phase5 Viewer側 | 選んだ物理量が伝達関数に従って色・不透明度に対応すること、重要時刻・領域の候補を自由視点で確認できること、表示箇所から元の粒子・時刻・値を照会し、保存した表示状態を再現できること |

Viewerの表示・照会評価を、重要候補を抽出する手法の精度や物理場の再構成誤差評価と混同しない。
Phase 4のLOD・圧縮等が加える近似誤差の評価は§3.2／§10のまま維持する。
[§11 Stage 6](#stage-6-evaluation-and-scientific-interaction)の属性選択、閾値、断面、probe、時刻比較等は
この目的に使える将来の手段であり、列挙したすべてを必須機能にはしない。

**流跡線（pathline）の表示候補:** 物理的な同一性と時刻の裏付けがある粒子の位置を順に結び、例えば各時刻の圧力をその位置に沿って
色で示す。ID別の観測線、瞬間の速度場の流線、集約されたGaussianの中心軌跡とは区別する。
元粒子との対応と時系列位置を利用できることが前提であり、採否・描画手法・詳細な合格値は未決。
Spaghetti Splatting等の外部方式の採用・実装や、Phase 3・4の完了条件を意味しない。

**根拠と決定の区別:** 科研費基盤研究（C）研究計画調書 `s-14_20260831_isshiki_v4.pdf` の本文1–2頁は
1粒子1 Gaussianを基準とする直接変換の目的と、表示側LOD・streaming・描画高速化をその研究範囲外とする境界、
本文3–4頁は物理場の評価、粒子・時刻の逆引き、物理量と伝達関数による表示、重要時刻・領域候補の自由視点確認を根拠とする。
これは[Phase 5命名時の同期命令](../../reports/webgpu-4dgs-viewer/phase5-scivis-docsync1/phase5-scivis-docsync1-instruction.txt)に記された
相談役の原本照合（`G:/マイドライブ/work/研究/科研費/R8/基盤C/`）による。CODEXはWSLから原本を直接読めておらず、
原本をrepositoryへ転載しない。**Viewer Phase 5の命名と流跡線候補は当時のユーザー決定**であり、申請書の記載と区別する。
具体実装・新Step・機能受入れは当時の承認に含まれない。

## 4. 推奨するdata-plane architecture

共有チャットで比較されたSOG、Streamed SOG、RAD、SPZ、LCC2、3D Tiles等は、
一つの拡張子で優劣を決めるのではなく、次の四軸に分解する。

1. hierarchy: 空間と時間をどのように階層化するか。
2. payload: Gaussian属性をどのprecision、layout、codecで格納するか。
3. fetch: network / storageから何を一回の取得単位にするか。
4. semantics: source identity、time、物理属性、誤差情報をどう保持するか。

Viewer内部の推奨境界は次である。

```text
format-specific index / payload
-> decoder adapter
-> canonical scene + chunk contract
-> camera/time demand estimator
-> scheduler
-> fetch/cache
-> GPU residency owner
-> selected 4D evaluation / projection / selection / ordering / composition
```

rendererがSOG、SPZ、RAD、LCC等の形式名で分岐しないようにする。形式固有処理は
decoder adapterまでに閉じ、scheduler以降は共通contractを消費する。

Pascal Editorから参考にするのはrenderer codeそのものではなく、core state、
viewer、UI/editorを分け、dirtyな対象だけを更新する責務分離である。入力・操作・描画の責務を分け、
streaming UIやload statusをproduction mathへ混ぜない。旧モジュールの分割・内部配置は固定しない。

## 5. canonical chunk contract候補

将来のchunk contractは、少なくとも次の情報を持つ。

### Scene manifest

- schema / contract version
- canonical source formatとsource record count
- spatial boundsとtime range
- coordinate system、unit、orientation
- available attributesと各attributeのprecision
- hierarchy rootとchunk index location
- codec、checksum、byte rangeまたはURL
- exact / progressive / LODの対応mode
- dataset全体のsource identity

### Chunk descriptor

- stable chunk identity
- spatial node、temporal window、LOD level
- source index rangeまたは明示的source index mapping
- record count、compressed bytes、decoded bytes、GPU bytes estimate
- spatial bounds
- temporal bounds
- dynamic Gaussianのswept boundsまたは保守的4D bounds
- parent / child / neighbor relation
- payload checksumとdecode contract
- quantization scale、error bound、attribute omission policy
- persistent particle / Gaussian identityの有無

### Runtime residency state

- requested、queued、fetching、decoded、uploading、resident、evicting、failed
- missing record countとinflight record count
- last used frame / time
- GPU buffer identityとgeneration
- resident bytesとbudget contribution
- exact coverageかLOD coverageか
- fallback利用の有無

現在の `production-resident-workset-v1` が持つscene identity、original source
index space、resident row space、capacity、non-resident明示、fail-closed方針は、
この将来contractでも維持する。

## 6. 4D固有のhierarchy設計

静的3DGSの空間treeをそのまま採用するだけでは不十分である。4DGSではcameraに
加えてtimeが需要を決める。

推奨する選択keyは、概念上次の組である。

```text
(spatialNode, temporalWindow, lodLevel, attributeSet)
```

時間方向については、少なくとも次を検討する。

- 現在時刻を含むwindowを優先する。
- 再生方向の隣接windowをprefetchする。
- scrub時は古いprefetchをcancelまたは低優先度化する。
- window境界で同一recordが二重表示または欠落しないidentity規則を持つ。
- temporal LOD切替によるflicker、motion discontinuity、物理量jumpを評価する。

Gaussianが時間とともに空間nodeを移動する場合は、次の候補を比較する。

- reference timeの位置でpartitionし、swept boundsでvisibilityを保守的に判定する。
- temporal windowごとに空間partitionを作る。
- 4D boundsを用いてspatial / temporal selectionを同時に行う。

最初から複雑な4D treeを採用せず、実データのmotion、time count、fetch patternを
計測して選択する。

## 7. schedulerとGPU residency

schedulerの入力は次の通りとする。

- camera frustum、screen-space contribution、viewport
- current time、play direction、scrub velocity
- requested exactness / LOD quality
- device limits、GPU memory budget、record / tile-reference capacity
- network bandwidth、latency、cache状態
- chunk decode / upload cost
- attribute表示要求

schedulerの出力は、desired chunk setと優先順位であり、rendererへ直接recordを
注入しない。fetch/cacheとGPU residency ownerがgeneration付きresourceを作り、
既存production frame data pathへhandoffする。

evictionでは、camera距離だけでなく次を考慮する。

- 現在時刻と隣接時刻
- parent LODを残すか
- 再取得cost
- GPU tile-reference pressure
- last-valid presentationを壊さないこと
- exact modeでまだ未処理のchunkを欠落扱いにしないこと

load / evictのhysteresisを設け、cameraやtimeの小さな変化によるthrashingを防ぐ。

Issue #40の[Spark 2.2.0変更履歴](https://github.com/sparkjsdev/spark/blob/main/CHANGELOG.md)は、
scene変更後の旧scene chunkのfetch/decode継続と、不要な初回GPU uploadの修正を報告する。
ここからのViewerへの応用判断として、将来の評価時にはscene切替/disposeで不要処理を止めること、
停止不能な処理は古いgenerationの結果を破棄すること、再利用可能な常駐dataを不要に再転送しないことを
確認候補に加える。これは上流の修正内容とViewer側の評価条件を区別した補足であり、具体API、
buffer/schema、取消方式を決めない。既存のscrub時prefetch取消とresource handoffは変更しない。

## 8. compressionと科学データの保護

共有チャットにあるSOG / Streamed SOG、SPZ、RAD、LCC系は、主にphotorealistic
display payloadを小さくする。4DGS Viewerがシミュレーション結果を扱う場合、
画像品質だけでcodecを選んではならない。

データを次の二層へ分ける。

### Render payload

- position、scale、rotation、opacity、color / SH、time parameters
- GPU uploadと描画を優先したlayout
- quantizationやcodecを許容できるが、error boundを記録する

### Scientific payload

- particle / group / source ID
- time identity
- velocity、pressure、density、vorticity等の物理属性
- coordinate / unit metadata
- original sourceへの対応とprovenance

Scientific payloadは、用途に応じてlosslessまたは明示的error-boundedとする。
表示用SHを削減したことと、物理量を欠落・量子化したことを同じ扱いにしない。
直接変換結果は[科学データ契約](phase5_scientific_data_contract.md)の下で、物理属性・単位・座標・粒子／群ID・時刻・由来を参照できる観察用派生として[Viewer](#sph-viewer-receiver)へ渡す。

SPL4 v2は現在、record-majorの全属性を一括parseする。将来形式では、SPL4の
semantic recordを直ちに捨てず、manifest / index / chunk payloadを外側へ加える
案を第一候補とする。既存SPL4をcanonical source、配信用payloadを派生artifactと
することで、圧縮codecの変更とrenderer semanticsを分離できる。この案は既存SPL4の配信を対象とし、SPHの恒久科学形式を決めるものではない。

## 9. 参考にする技術と優先度

### 9.1 外部一次資料台帳

次表の確認日は2026-09-04 JSTである。paper、project page、code repository、
paper license、code licenseを別のsourceとして扱い、固定できないidentityは
「未確認」と記録する。

| 候補 | source / paper version | code availability | commit / release | license | Viewerで調査する責務 | 想定Stage | 現時点で証明していないこと |
|---|---|---|---|---|---|---|---|
| WebSplatter | [project page](https://websplatter.github.io/) / [arXiv:2602.03207v1](https://arxiv.org/abs/2602.03207)（2026-02-03） / [repository](https://github.com/websplatter/WebSplatter) | 公式repositoryを公開 | [`16bb06e86b8fb12193d4bb4cd2b0b3d4f3ab62be`](https://github.com/websplatter/WebSplatter/commit/16bb06e86b8fb12193d4bb4cd2b0b3d4f3ab62be)（2026-08-29）、releaseは未確認 | paper: arXiv non-exclusive distribution license、code: MIT | cross-device WebGPU execution、sort、rasterization、overdraw、temporary / peak memory | Stage 0、freeze解除後の明示的design spike | current parity、true 4D compatibility、device portability、local performance |
| KISS-GS | [project page](https://fraunhoferhhi.github.io/KISS-GS/) / [arXiv:2608.26948v1](https://arxiv.org/abs/2608.26948)（2026-08-27） / project-linked [ffsplat repository](https://github.com/w-m/ffsplat) | repositoryは公開。ただしpaper固有code releaseとの対応は未確認 | [`3fb6444c5faed6de9aa55fa2313df6c2a4104193`](https://github.com/w-m/ffsplat/commit/3fb6444c5faed6de9aa55fa2313df6c2a4104193)（2025-07-10）、paper対応releaseは未確認 | paper: arXiv non-exclusive distribution license、code: Apache-2.0 | post-training payload compression、decoder adapter、random access、GPU upload | Stage 0、将来のStage 5候補 | true 4D / time semantics、source identity、4D属性、error boundの保持 |
| SplatStream | [arXiv:2607.25971v2](https://arxiv.org/abs/2607.25971)（v1: 2026-07-28、v2: 2026-07-29） | arXivから公式project / repositoryを確認できず、code availabilityは未確認 | commit / release未確認 | paper: arXiv non-exclusive distribution license、code license未確認 | dynamic sceneのnetwork streaming、quality / resolution layer、temporal prediction、progressive packetization、bandwidth adaptation | Stage 0、将来のStage 4 / 5候補 | paper-level設計の実装可能性、final exact convergence、Viewer formatとの整合 |
| GPU-friendly Graphics Texture Coding | [arXiv:2607.14513v1](https://arxiv.org/abs/2607.14513)（2026-07-16） | arXivから公式project / repositoryを確認できず、code availabilityは未確認 | commit / release未確認 | paper: CC BY 4.0、code license未確認 | Gaussian attribute、特にSHのGPU向けcodec、random access、decode / upload | Stage 0、将来のStage 5候補 | WebGPU全deviceのformat対応、true 4D / time metadataの保持、local quality / performance |

paperが報告する数値性能は、本Viewerでの再現結果ではない。dataset、camera、time、
device、browser、driver、format、quality条件を固定して再測定するまで、設計採用条件や
本Viewerの性能値として扱わない。

<a id="issue-19-source-ledger"></a>

#### Issue #19 v2からの追加台帳（確認日: 2026-09-11 JST）

[受入済み報告v2](../../reports/webgpu-4dgs-viewer/issue-19/issue-19-investigation-report-v2.md)
第3節の固定版を登録する。release/commitと固定source URLは
[provenance-v2.json](../../reports/webgpu-4dgs-viewer/issue-19/provenance-v2.json)
から機械転記・照合した。特定paperの再現ではなく、paper versionは該当なしである。

| 対象 | 固定release / commit | code availability | license確認範囲 | Viewerでの候補責務 |
|---|---|---|---|---|
| SuperSplat | v3.0.0 / [`12398f7f6997bd59bdd82876fd90fc87a6ec6f68`](https://github.com/playcanvas/supersplat/tree/12398f7f6997bd59bdd82876fd90fc87a6ec6f68) | 公開source | [root LICENSE](https://github.com/playcanvas/supersplat/blob/12398f7f6997bd59bdd82876fd90fc87a6ec6f68/LICENSE): MIT | Phase 3 resource所有権・寿命・sourceRow点検、Phase 4 sort/indirect比較 |
| PlayCanvas Engine | v2.22.0 / [`b2c5d42bfb98e334b60cc1214c63c763046a07d7`](https://github.com/playcanvas/engine/tree/b2c5d42bfb98e334b60cc1214c63c763046a07d7) | 公開source | [root LICENSE](https://github.com/playcanvas/engine/blob/b2c5d42bfb98e334b60cc1214c63c763046a07d7/LICENSE): MIT | Phase 4 portable GPU radix/indirect比較 |
| fVDB-core | v0.5.1 / [`316639f1adea4f09cde41f61954c399538cc1b88`](https://github.com/openvdb/fvdb-core/tree/316639f1adea4f09cde41f61954c399538cc1b88) | 公開source | [root LICENSE](https://github.com/openvdb/fvdb-core/blob/316639f1adea4f09cde41f61954c399538cc1b88/LICENSE): Apache-2.0（読んだkernelのSPDXも確認） | Phase 3限定pixel寄与診断、Phase 4指定pixel/active tile診断 |

SuperSplat独自のProjectedSplatRendererと、そこから利用するEngine ComputeRadixSortを
根拠とする。Engineの一般的なhybrid rendererと同一構成とは扱わない。license確認は
上記rootと報告で読んだsourceの範囲であり、splat-transformやPyTorch/CUDA/CUB等の
依存全体・再配布条件は未監査である。移植・再配布の承認ではなく、将来利用時に表示保持、
適用NOTICE、変更表示等を確認する。記事の著者側測定やGTC sessionの紹介を本Viewerの
実測または固定kernelの説明へ読み替えない。根拠詳細は報告第3節を参照する。

<a id="issue-40-source-ledger"></a>

#### Issue #40の追加台帳（確認日: 2026-09-19 JST）

指定一次資料と公式version/licenseリンクだけを確認した。仕様、公開Issueの報告、論文abstractの
主張とViewerへの応用判断を区別する。以下は候補登録であり、未採用・未実装・本Viewerで未実測である。
既存台帳の固定版は変更せず、今回取得した現行ページを過去版のsource監査として扱わない。

| 候補 | 一次資料・paper版 | release / commit確認範囲 | license / code確認範囲 | 用途・未確認境界 |
|---|---|---|---|---|
| Three.js GaussianSplat | [公式仕様](https://threejs.org/docs/pages/GaussianSplat.html) / [公開Issue #34527](https://github.com/mrdoob/three.js/issues/34527)。paper該当なし | Issueはr186を明記。現行docsとr186実装の同一性・commitは未確認 | [r186 root LICENSE](https://github.com/mrdoob/three.js/blob/r186/LICENSE): MIT。依存全体は未監査 | Phase 3の補助比較。更新API不足は公開報告であり、source確認済み仕様としない |
| Gaussian Splat Lite | [開発者の1.0紹介](https://discourse.threejs.org/t/gaussian-splat-lite-1-0-webgpu-streaming-lod-and-depth-rendering-for-three-js/94234) / [公式repository](https://github.com/WilliamLiu-1997/Gaussian-Splat-Lite)。paper該当なし | [CHANGELOG](https://github.com/WilliamLiu-1997/Gaussian-Splat-Lite/blob/main/CHANGELOG.md)の1.0.0（09-09）と1.1.0（09-17）を区別。固定commit未確認 | 公開code。[root LICENSE](https://github.com/WilliamLiu-1997/Gaussian-Splat-Lite/blob/main/LICENSE): Apache-2.0。NOTICE・third-party全体は未監査 | Phase 3比較 / Phase 4 streaming・LOD・residency。1.1.0のfastSort既定有効は精度trade-offを伴うとの変更履歴であり、1.0の比較条件へ混ぜない |
| Spark | [CHANGELOG 2.2.0](https://github.com/sparkjsdev/spark/blob/main/CHANGELOG.md)。paper該当なし | 2.2.0（2026-09-11）の記載確認。固定commit未確認 | [main root LICENSE](https://github.com/sparkjsdev/spark/blob/main/LICENSE): MIT。2.2.0全code・Rust/依存のlicense対応は未監査 | Phase 4の取消・residency評価条件。上流修正は本Viewerの不具合・改善実績を意味しない |
| MoQSplat | [arXiv v1](https://arxiv.org/abs/2609.18624v1)（2026-09-16）、abstract / metadata | code公開先の案内あり。code release / commit未確認 | paper: [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)。code license未確認 | 空間・品質階層と配信優先度。true 4D、exact convergence、Viewerでの効果は未確認 |
| DecoGS | [arXiv v1](https://arxiv.org/abs/2609.17230v1)（2026-09-15）、abstract / metadata | code availability / release / commit未確認 | paper: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。code license未確認 | 選択的最適化から更新量削減への着想。GPU buffer分離はViewer側の未検証応用 |
| PanoGS-SLAM | [arXiv v1](https://arxiv.org/abs/2609.17387v1)（2026-09-15）、abstract / metadata | abstractはcode公開予定と記載。release / commit未確認 | paper license・code license未確認 | パノラマ入力・姿勢推定の低優先・保留資料。投影一致の根拠にしない |

版・licenseの未確認を埋めるための追加探索や移植は行っていない。将来利用時の版固定・license確認は
別途必要であり、この台帳は導入・再配布の許諾判断ではない。Phase 3の比較条件は
[比較候補節](phase3_webgpu_backend_design.md#issue-40-comparison-candidates)を参照する。

<a id="phase4-common-evaluation"></a>

### 9.2 採用前の共通評価軸

- true 4D attributeとtime semanticsへの適用可能性
- exact modeとの分離
- CUDAまたはaccepted WebGPU referenceに対する画質・semantic error
- device matrixとoptional WebGPU feature
- encoded bytes、decoded bytes、temporary memory、GPU resident bytes
- decode、upload、sort、raster、compositor時間
- random access、partial fetch、cache、evictionとの整合
- code licenseとformat specification
- deterministic behaviorおよびfail-closed behavior

### 9.3 優先度A: Phase 4 design spike対象

#### WebSplatter

[WebSplatter](https://github.com/websplatter/WebSplatter) はWebGPU nativeな
3DGS pipelineであり、cross-device WebGPU executionのdesign spike候補とする。
wait-free radix sort、dispatch間同期、hardware rasterizationの使い方、
opacity-aware処理、sort cost、temporary / peak memory、device portabilityを、
当時のglobal-storage bitonic orderingおよびrenderer責務と比較する。

現行sortまたはcompositorへ直ちに移植しない。accepted parity成立前のalgorithm
置換を認可せず、semantic mismatch修正とsort / rasterization変更を同じStepへ
混ぜない。freeze中は一次資料のread-only investigationに限定する。

<a id="issue-19-scalability-candidates"></a>

#### SuperSplat / Engine: portable GPU radixとindirect接続（未採用・未実測）

Issue #19 v2のS2/S3・P4-Aを、上記WebSplatter等と同じsort比較の候補として登録する。
用途は大量tile参照のsort時間、dispatch数、一時容量の改善可能性の評価である。現行には
GPU count/scan/scatter、compact tile span別global-storage bitonic、indirect compositorが
既にあり、追加価値はGPU化自体ではなくsort方式、key/payload配置、可変件数indirect接続にある。
portable 4-bit radixを比較基準候補とし、OneSweep 8-bitはsubgroups、lane、forward-progress等の
前提を確認できるGPU/backendに限る追加候補とする。20-bit depth量子化、8-bit alpha保存、
外部の投影・weight式やstochastic modeを一括採用しない。

別途比較を認可する場合は、同じtile参照入力とViewerのfull-precision key/tie契約を固定し、
欠落・余分な重複ゼロ、tile所属・depth/tie順序・payload ID・合成結果の一致を先に検証する。
同一Gaussianの異なるtileへの正当な参照は保持する。tile別radixとtile/depth結合key案は
key幅、pass数、tie保持、一時bytesで比較し、参照件数とtile偏りを変えてsort時間と総frame時間、
peak容量を測る。高速化、損益分岐規模、device portabilityは未確認であり、小規模での優位も
仮定しない。外部rendererの完成画像との一致は、方式活用の条件にしない。

#### fVDB: 指定pixel / active tileによる診断の大規模化（未採用・未実測）

Issue #19 v2のF1–F4・P4-Bを、
[Phase 3の限定pixel寄与診断候補](phase3_webgpu_backend_design.md#issue-19-diagnostic-candidates)
で必要性が確認された情報だけを大規模sceneでも取得する候補として登録する。指定pixelから
active tileを作り、診断の処理・出力量を問題領域へ限定する効果を期待する。既存productionの
active-tile dispatchとは用途を区別し、全画面高速化、LOD、圧縮、Gaussian streamingの解決としない。

将来の比較では同じ選択pixelのID/weightが全体版と一致することを確認し、input/camera/time、
source remap、sort/tie、閾値と打切り規則をViewerへ合わせる。fresh diagnostic分離とproduction
非依存を維持し、pixel数・最大寄与数・最大bytesを制限する。範囲外、top-k、予算超過は不完全な
取得として明示する。非top-kの一時ID/weight配列は最終ragged出力とは別に最大寄与数に依存し、
投影・交差・sort等の全体処理とhost同期も残り得るため、固定費を含む時間とpeak容量で評価する。
削減範囲、WGSL/device limitsへの適合、原因特定の有効性、実際の性能・容量効果は未確認である。

両候補の根拠詳細は[Issue #19 v2](../../reports/webgpu-4dgs-viewer/issue-19/issue-19-investigation-report-v2.md)
第5–8節を参照する。評価軸はViewerでの効用とし、別projectの進捗を不採用・優先順位の理由に
しない。既存freeze・accepted parity境界を維持し、この登録から追加調査、方式採用、実装、
benchmark、Phase/Step開始へ自動的に進まない。

#### KISS-GS

[KISS-GS](https://fraunhoferhhi.github.io/KISS-GS/) は、post-training payload
compressionおよびdecoder adapterの候補とする。pruning、attribute organization、
image-based encoding、decode cost、random access、GPU upload形式を、canonical
scene / chunk contractの外側に閉じられるか評価する。

static 3DGS向けの結果をtrue 4DGSへ自動一般化しない。source identity、time
semantics、4D属性、明示的error boundを保持できることを採用条件とし、paperと
project-linked repositoryの対応が固定できるまでは実装根拠にしない。

#### SplatStream

[SplatStream](https://arxiv.org/abs/2607.25971) は、dynamic Gaussian sceneの
network streaming候補として、quality / resolution layer、inter-layer / temporal
prediction、progressive packetization、bandwidth adaptationを調査する。

paper-level設計と公開実装の可能性を分ける。既存のexact full-scene、progressive
exact、budgeted LODへ直ちに統合せず、欠落を明示しながらfinal exact resultへ
収束できるかを独立に評価する。

#### GPU-friendly Graphics Texture Coding

[Compression of 3D Gaussian Splatting Data Using GPU-friendly Graphics Texture Coding](https://arxiv.org/abs/2607.14513)
は、Gaussian attribute、特にSHのGPU向けcodec候補とする。fixed-rate block
compression、random access、hardware decode、primitive reordering、bit-rate / quality
tradeoffを評価する。

BC1、BC7等をWebGPU全deviceで利用可能と仮定しない。browser feature、adapter、
device、format compatibilityを実測するまで採用せず、scientific属性、source
identity、time metadataへ同じlossy policyを自動適用しない。

#### Splat.js（arrival-space）

[arrival-space/splat.js](https://github.com/arrival-space/splat.js) は、従来の
表示用 `dylanebert/splat.js` とは別の、写真群からcamera poseを解き、3DGSを
学習し、標準PLYを出力するまでをbrowser内で行うMIT licensed実装である。
2026-08-25確認時の公式repository `main` は
[`2dd9e2de`](https://github.com/arrival-space/splat.js/commit/2dd9e2de12934fe73f0c901a73116165acad85c6)
である。更新が速い新規projectなので、調査時にはcommitを固定する。

Splat.jsのSfM / training機能をViewerへ取り込むことはPhase 4の目的ではない。
Viewerは既存3DGS / 4DGSの表示、Splat.jsは複数写真から静的3DGSを生成するpipelineで
あり、責務を分離する。一方、実際のbrowser WebGPU上で重いGaussian処理を成立
させている公開実装として、次をread-only design spikeの比較対象にする。

- Gaussian属性のGPU data layout、temporary buffer、peak memoryの管理
- global sorted binningと、当時のtile-reference / sort / compositor構成との差
- anisotropic Gaussian、SH、Mip-Splatting opacity compensationのshader境界
- Gaussian relocation / growthを含む可変populationのcapacity管理
- JavaScript WorkerによるCPU処理とWebGPU computeの分担
- 一つのWebGPU deviceをpipeline内で共有し、host-owned deviceも受け取れるownership API
- UIから独立したlibrary、薄いapp consumer、unit testとheadless-browser quality gateの分離
- PLYをinterchange境界にした生成pipelineとViewerの疎結合

公式READMEは、browser内SfM、WebGPU training、100万を超えるsplat、さらに200万・
400万Gaussianの公開exampleを記載している。ただし、これは本Viewerで再現した
device-independentなcapacity、VRAM、速度、品質の証拠ではない。特にGaussian数、
training時間、PSNR、対応browser、SH default等は更新され得るため、採用判断では
次を固定して測る。

- repository commit、browser / WebGPU implementation、GPU / driver
- dataset、入力画像数と解像度、training / evaluation split
- Gaussian数、SH degree、iteration / cycle、precision
- peak GPU memory、temporary memory、dispatch / sort時間
- PLY export後のattribute / coordinate / opacity semantics

Phase 4で参考にする優先順位は、まずbuffer ownership、sorting / binning、bounded
resource管理、test architectureである。SfM、Bundle Adjustment、training policy、
Gaussian growthそのものはViewer backendの対象外とする。Splat.jsがhost-owned deviceを
受け取れる事実も、production deviceとdiagnostic deviceを本Viewerで共有してよい根拠
にはしない。既存のdevice ownershipとfailure isolationを維持した上で比較する。

#### HiGS / gsplat experimental inference renderer

[gsplat](https://github.com/nerfstudio-project/gsplat) のexperimental inference pathは、
HiGS型のhierarchical tile設計を評価するCUDA reference候補である。Gaussianが
偏在するsceneでmacro-tile / render-tile分割が有効かをCUDAでbenchmarkし、効果が
確認できた考え方だけをWGSL向けに再設計する。

CUDA rendererをproduction Viewerにしない。

- **低レベルGPU最適化の参考（未採用・本Viewerで未検証）:** George Kopanas,
  [What the 3DGS Literature Left on the Table: Five Self-Contained CUDA Optimizations for 3D Gaussian Splatting](https://grgkopanas.github.io/3dgs_cuda_blog/)。
  相談役確認日・CODEX再確認日はいずれも2026-10-29 JST。既存研究を統合した後のボトルネックと、
  改善／逆効果の理由を段階別に分析した資料である。Viewerでは実測された遅い箇所に応じ、
  Forwardの性能分析、メモリアクセス／レジスタ使用、分岐・cullingの考え方を参照する。
  A100/CUDAでの著者測定であり、WGSL／本Viewerへの移植性・速度・画像精度を保証しない。
  Backwardの勾配最適化は表示責務外で、記事のSH streamingも主な改善対象がBackwardのため現行SH0への直接の優先度は低い。
  失敗例も参考になるが、著者は途中版を保存しておらず、その差分時間を厳密に再現できないと注記する。
  固定code／license監査・独立再現は未実施。必要性はSection 3.2、採用前評価はSection 9.2／10に従い、
  手法の一括導入、既存候補の優先順位変更、現在の作業追加やCUDA学習高速化研究の開始にはしない。

#### Streamed SOG / PlayCanvas

[Streamed SOG format specification](https://developer.playcanvas.com/user-manual/gaussian-splatting/formats/streamed-sog/)
は、spatial tree、LOD別chunk、progressive loadingを明文化した参考実装である。
形式をそのままcanonical 4D formatにするのではなく、manifest、chunk descriptor、
global splat budget、progressive loadの設計を参考にする。
形式versionと科学属性への接点は[未採用のSOG v3候補](#sog-v3-candidate)を参照する。
Engine v2.24.0の[LCC2直接読込み](#lcc2-engine-candidate)も同じstreaming比較の対象候補とする。

#### A LoD of Gaussians

[A LoD of Gaussians](https://felixwindisch.github.io/ALoDOfGaussians/) は、
external memoryを用いたout-of-core training / renderingの参考候補である。
Viewerではtraining部分ではなく、host memory、GPU memory、view-dependent working
set、large-scene residencyの境界を調査する。

#### Pascal Editor

[Pascal Editor](https://github.com/pascalorg/editor) は、core state、viewer、editor
UI、dirty updateの責務分離を確認する設計参考である。Gaussian rendererの数式や
低レベルWebGPU実装の参照とは扱わない。

### 9.4 優先度B: Phase 4後半以降

#### Predictive uncertainty / artifact-risk layer

[Predictive Photometric Uncertainty](https://arxiv.org/abs/2603.22786) の考え方は、
WebGPU画像が安定した後の評価拡張候補である。論文手法を直ちに実装するのではなく、
CUDA / exact WebGPU / WebGL2の差、projected anisotropy、overdraw、sort instability
等からartifact-riskを可視化する設計を先に検討する。

#### Format adapters

SOG、Streamed SOG、SPZ、glTF Gaussian extension等をdecoder候補として比較する。
open specification、license、browser decode cost、4D属性、source identity、
scientific payload保持を評価する。LCC等の形式は、仕様と利用可能なdecoderの根拠を
確認してinteroperability対象を判断する。LCC2の公開実装確認と利用条件は下記で分離する。

<a id="lcc2-engine-candidate"></a>

##### LCC2直接読込み（未採用・本Viewerで未実装／未実測）

2026-11-11 JST確認。[Engine v2.24.0 release](https://github.com/playcanvas/engine/releases/tag/v2.24.0)と
[PR #9885](https://github.com/playcanvas/engine/pull/9885)は、XGRIDS由来の`.lcc2`を直接読むloaderを示す。
[公式LCC2仕様](https://developer.playcanvas.com/user-manual/gaussian-splatting/formats/lcc2/)では、
領域の親nodeをより細かい子へ切り替え、SOGまたはSPZのchunkを必要時に要求する。
同版のSPZ v3対応はrelease記録を参照し、PR #9885単独のSOG対応と区別する。
loaderはindexの`offset`／`shift`／`scale`を適用せず、collision mesh等も読み込まない。
科学データ重畳では既知点の座標対応を別途確認する必要がある。

将来の比較はStreamed SOGと同じcamera経路・点数予算で、初期全景が出るまで、詳細が揃うまで、
転送量、既知点の座標一致を分けて測る。形式の出所はXGRIDS、decoderの出所はPlayCanvas Engineであり、
公開実装の存在は配布するデータの利用許諾を代替しない。公式資料が示すXGRIDSの帰属表示条件と、
decoder・依存・対象データそれぞれの利用条件を採用時に確認する。今回その監査・実測は行っていない。
GPU sort／LoDの関連変更は上記releaseの参照に留め、導入効果やPhase 3採用を意味しない。

<a id="sog-v3-candidate"></a>

##### SOG v3補足（未採用・本Viewerで未実装／未実測）

**調査履歴（2026-10-30 JST）:** 相談役確認日・CODEX保存資料確認日。取得本文・metadataとbytes identityは
[一次資料台帳](../../reports/webgpu-4dgs-viewer/literature-20261030-docsync1/literature-20261030-docsync1-sources.json)で固定する。
[公式SOG仕様](https://developer.playcanvas.com/user-manual/gaussian-splatting/formats/sog/)は当時v2、
[Issue #362](https://github.com/playcanvas/splat-transform/issues/362)は2026-10-28公開のOpenなv3提案として確認した。
[Engine PR #9873](https://github.com/playcanvas/engine/pull/9873)は当時Open／未マージだった。
当時のIssue本文はEngineのblind fields対応を後続予定とし、SplatTransformのPRリンクは今後としていた。
参照実装完成は**作者報告**であり、提案schema・PRの存在・製品release・実動作／全属性対応の確認を同一視しない。
当時のPR本文には旧blind列の説明も残り、複数field提案への対応完了とは扱わなかった。code diff監査・動作再現は未実施だった。
[公式repository](https://github.com/playcanvas/splat-transform)の所在確認と、v3実装・依存のlicense監査は別であり、
後者は未実施。既存台帳の別版の監査を流用しない。SplatTransform製品versionとSOG形式versionも区別する。

**現行公開状態（2026-11-11 JST確認）:** 公式仕様はv2/v3の両方を現行とし、
[Engine v2.24.0](https://github.com/playcanvas/engine/releases/tag/v2.24.0)はv3読込み・1超opacity描画・
複数の型付きblind属性を含む。[PR #9960](https://github.com/playcanvas/engine/pull/9960)の統合後仕様では、
shaderが生成accessorで整数をuint/u32、f16/f32等をfloat/f32として読む一方、CPUの`decompress()`は
blind列を復元しない。明示byte offsetを使った途中版の説明と区別する。
これは上流の仕様・release・PRの確認であり、本Viewerへの採用・実装・実測ではない。
既存の別版OSS監査は当時の証拠として残し、同版と依存の監査済み証拠へ流用しない。

以下は提案から現行仕様へ照合した要点であり、Viewerの採用契約ではない。

| 項目 | v3の変更と確認範囲 |
|---|---|
| 回転 | v2のsmallest-threeから24-bit exponential-map packingへ変更し、既存3画像の未使用alphaへ格納。quats.webpを除去 |
| opacity | 現行仕様は`(sh0.a / 204)²`、範囲0～1.5625。opacityをcodebook参照とした旧記述を訂正。描画契約への影響は下記で分離 |
| SH | degree 4（DC以外24係数/色、DC込み25）を追加。提案の「4 bands」を通常のband数と混同しない。palette labelは24-bitへ拡張。現行SH0比較の必要条件にはしない |
| blind | `meta.blind`の各画像は1点当たり最大4バイト。名前・型を持つfieldを記載順にRから詰めるlittle-endian配置で、明示byte offsetは必須ではなく同版Engineは読まない。型はu8/u16/u24/u32、f16/f32、unorm8/unorm16。複数画像により総属性量は4バイトを超えられる |
| extras | 任意JSON。v2およびStreamed SOGにも追加する案 |

SOG全体の量子化は非可逆であり、lossless WebPが保持するのは量子化後のバイトである。
v2専用readerはv3を拒否するversion境界を維持する。提案上のv2出力ではopacityを1へ制限し、
blindを落とし、SHをdegree 3までに縮減するため、将来の互換性検査事項とする。

**Viewer側の検討案と未確認事項**は次のとおり。具体schema・converter algorithmは決定しない。

- blindを粒子ID／外部対応表への参照に使うほか、圧力・密度scalarや速度成分等を複数fieldへ格納する余地を
  Viewer側の利用案として評価する。型付き格納だけで単位、座標、粒子／時刻identity、複数成分の意味や
  時間系列を保証する汎用科学形式になるわけではない。具体schemaは決定しない。
- f16／unormの量子化誤差と、f32のIEEE bits格納・変換往復での保持実証を分ける。
  A byteを使う画像はalpha=0でもRGBを保持するlibwebp exactが必要であり、一般のlossless指定だけでは
  IDやfloat bitsの保持を保証しない。幅・名前空間・dataset/time対応、並べ替え／filter／chunk化／再出力を
  通したID完全一致と各fieldの保持を将来確認する。
- LoD統合Gaussianが複数粒子を代表する場合、単一粒子IDとの一対一対応を仮定せず、元粒子集合と
  集約方法と保存量・属性対応の追跡を検討する。物理量・単位・時刻・provenanceはSection 8のscientific payload側へ保持する。
  これはrender／scientific payloadの論理分離であり、必須sidecar化やSOGへのcanonical置換は決定しない。
- extrasの任意JSONは意味を自動保証しない。提案ではscene結合時に全入力のextrasが一致する場合だけ
  保持されるため、単位・出典等の必須情報を黙って失わないかを将来確認する。

opacity > 1は粗いLoDで統合したGaussianの被覆を表すための保存・描画拡張であり、頂部が平らな分布と
footprint拡張を含む上流実装を、本Viewerの画素合成条件と分けて評価する。fragmentの
ブレンドalphaをそのまま1超にする意味ではない。提案の「mass」はSPH物理質量・保存量保証ではない。
Section 4のdecoder／共通contract／renderer分離を維持するが、decoderだけで完結するとは限らず、
共通描画契約に収まるかは別途評価する。形式名によるrenderer分岐や数式採用は行わない。
Step122当時のalpha cap 0.99・CUDA比較基準・残差調査とは別の将来候補である。

評価はSection 9.2／10へ接続し、SOG v2/v3・SPZ・現行canonical入力とその派生payloadを、
容量、decode/upload、CPU/GPU一時容量、復元誤差、ID完全一致、LoDによる意味変化で比較する。
具体bench・閾値・API・bufferは今回設計しない。canonical科学データと配信用派生データの分離、
true 4D時間属性の未解決部分を維持する。現在の[統合Phase5](phase5_research_and_scivis_plan.md)では、科学側が変換・誤差評価、[Viewer側](#viewer-phase5-scientific-visualization)が表示・照会を所有する。
上流の圧縮率・PSNR・回転誤差の数値を本Viewerの効果予測に転用しない。必要性はSection 3.2に従い、
候補登録だけで実装優先順位を変えず、Phase 4開始・形式採用・実装を認可しない。

### 9.5 優先度C: 研究候補または現時点で非優先

- **PanoGS-SLAM**は[追加台帳](#issue-40-source-ledger)に登録したパノラマ入力・姿勢推定の
  低優先・保留資料である。球面領域のSLAMという論文の対象をWebGPU/WebGL2投影一致の根拠や
  現在の必須camera要件へ昇格しない。
- Softmax-GS等のcompositor変更は、Gaussian数削減の可能性があるが、現在の
  front-to-back alpha semanticsを変えるため、parity成立後の独立研究とする。
- textured splat、LGTM等はphotorealistic asset表示には有用だが、物理量保持の
  中核ではない。
- splat instancingは同一assetの大量再利用には有効だが、通常のSPH / VTU
  simulation outputでは重複assetが少ないため優先度を下げる。
- 3DGRT、影、屈折、反射はpresentation品質研究であり、scalability contractとは
  分離する。
- GaussianGPT、ArtiFixer、image-to-3D、単眼video-to-4DGSはcontent generation側で
  あり、Viewer backendのPhase 4責務ではない。
- Casberryはbrowser 3D UI / rapid authoringの動向としては興味深いが、4DGS
  scientific viewerのrenderer、format、streaming設計へ直接採用する要素は薄い。

<a id="issue-40-scalability-candidates"></a>

### 9.6 Issue #40: streaming・residency・時間更新量の候補（未採用・未実測）

根拠の版と確認範囲は[追加台帳](#issue-40-source-ledger)へ集約する。以下は候補登録だけであり、
追加研究・実装・計測の開始ではない。Section 3.2のreal-time不成立時の再評価条件を維持する。

- **Gaussian Splat Lite**: 開発者説明と公式READMEが示すRAD/SOGのcamera-driven LOD、
  decode/cache/upload budget、読み込み中の旧detail保持・fadeを、将来のstreaming/GPU residency
  比較材料にする。これらの表示継続をexact coverageの証明にしない。4Dのtime需要、source identity、
  科学属性、欠落を明示したexact convergenceへの適用は未確認。Phase 3の描画経路比較は
  [別節](phase3_webgpu_backend_design.md#issue-40-comparison-candidates)とする。
- **Spark 2.2.0**: 変更履歴が示す旧sceneのfetch/decode停止と不要upload防止、実験的opt-inの
  LOD traversal改善を将来の比較材料にする。Viewer側への適用条件はSection 7、追加計測は
  Section 10.4へ集約する。上流の高速化率をViewerの予測値・受入閾値へ転用しない。
- **MoQSplat**: 論文abstractは空間Tracks、Groups、段階的品質Subgroupsと、視域・距離等に応じた
  配信を提案し、prototypeの部分評価を報告する。空間分割・品質階層・配信優先度の候補とするが、
  3D配信階層は4Dのtime windowではない。Section 4のcanonical dataとtransportを分離して参照する
  のはViewerへの応用判断であり、論文の実証成果ではない。MoQ/HTTP Range等の選定は未決のままとし、
  pruning・間引き等の近似品質向上と、全recordを欠落なく処理するexact convergenceを区別する。
- **DecoGS**: 論文abstractの動き・測光変化を持つ領域への選択的最適化は、時間方向の不要更新削減の
  着想となる。ただしViewerの静的/動的GPU buffer分離へ拡張する部分は未検証の応用案である。
  SPHのID・時刻・瞬間速度だけでは、位置・形状・色・alpha・物理属性の区間内不変性やGaussianとの
  対応を保証できない。表示側で安全な再利用を示す条件は未確認であり、学習・変換・分類algorithmの
  設計やdirect converterの責務へ広げない。

既存hierarchy/payload/fetch/semantics分離、schedulerからrendererへの責務境界とexact/approximate
分離を再設計しない。技術的効用はViewerで評価し、別projectの進捗による実施時期の制約と混同しない。

<a id="literature-20261027-candidates"></a>

### 9.7 2026-10-27文献補足：更新量・LOD・圧縮・別描画方式の候補

次は未採用・未実装・本Viewerで未実測の候補登録である。調査の入口は
[共有チャット](https://chatgpt.com/share/6ae03407-6d90-83ec-b094-365f1265546d)、
技術的根拠は下表の一次資料とする。共有チャットの添付原文・画像は取得できておらず、
それらを確認済み資料に含めない。共有チャット内の要約や性能値を、そのまま設計要件へ転記しない。

相談役による一次資料の確認日は2026-10-27 JST。今回の文書同期では、その確認範囲を登録する。paper versionは下表で固定する。project pageとIssueは同日の観測であり、
固定codeの監査ではない。以下の候補固有codeのrelease／commit、依存を含むcode licenseは今回未確認とする。
paper licenseはTETRIS-4DGS本文のCC BY 4.0表示を確認したほかは未確認とし、
既存台帳の別versionに対するlicense確認を流用しない。
本Viewerでの性能、WebGPU実装可能性、SPL4互換性、SPH物理量保持は、いずれも未検証である。

| 候補 | 一次資料・確認範囲 | 公開実装について確認した範囲 | Viewerで参考にする責務・重要な限界 |
|---|---|---|---|
| ResStreamGS | [arXiv:2610.21121v1本文](https://arxiv.org/html/2610.21121v1)：GOP内のstable／sensitive分割、dual-stream配信・復元 | code availability／固定release未確認 | 区間内で再利用する属性と更新する属性の分離、GPU常駐・転送量。画像残差・最適化で分割する手法であり、静止粒子や永続不変属性の判定ではない |
| SteadySplats | [arXiv:2610.05576v2本文](https://arxiv.org/html/2610.05576v2)：stochastic renderingの低分散化、空間・時間再利用。別に[PlayCanvas Issue #9810](https://github.com/playcanvas/engine/issues/9810)の提案本文 | Issueは確認時Open。著者のlocal prototype報告であり、merge済み製品機能・固定実装の確認ではない。論文codeの公開版は未確認 | 独立した近似rendererの将来比較。現行sort／alpha合成の同値置換としない |
| KoalaGS | [arXiv:2610.28615v1本文](https://arxiv.org/html/2610.28615v1)、[公式project](https://rdbch.github.io/koalags/)：学習・再配置と重要度順prefixによる連続LOD | projectは確認時「Code (soon)」。code監査未実施 | LODの画質分布・切替連続性・投影面積。任意の既存modelを並べ替えるだけで同じ効果になるとは確認していない |
| SplatQ | [arXiv:2610.13503v1本文](https://arxiv.org/html/2610.13503v1)：地域保持quota、同時削除の相互作用を考慮するQUBO、patch画質分布 | code availability／固定release未確認 | 局所品質を守るoffline pruningと評価指標。fine-tuningを含む手法であり、Viewerの即時LOD制御ではない |
| TETRIS-4DGS | [arXiv:2610.14663v1本文](https://arxiv.org/html/2610.14663v1)：true 4D Gaussianの重要度別量子化・属性配置・PNG／HEVC符号化 | code availability／固定release未確認 | 4D属性の配信用派生payload候補。pruning／量子化を含み、SPL4のlossless圧縮・直接互換を意味しない |
| CCT-GS | [arXiv:2610.26920v1 abstract／metadata](https://arxiv.org/abs/2610.26920v1)：SHをcodec向けに変換するSH-ACとscene適応 | 本文詳細・code availability／固定release未確認 | 高次数SHの将来圧縮候補。学習された逆変換等を要し、通常の動画decoderだけで完結する方式とは扱わない |

#### Viewerへの応用候補と評価時の区別

以下の「評価したい点」はViewer側の設計判断であり、論文が本Viewerで実証した結果ではない。
既存Section 7、8、9.2、10の責務・評価軸を再利用し、現段階では数値閾値、codec、
buffer構成、分類方式、新APIを決めない。

- **ResStreamGS：不要更新の削減。** GOP内で再利用できる成分をGPUへ保持し、変化する成分だけを
  配信・更新する考え方をSection 7の候補に加える。論文の安定性は区間と属性に依存し、
  位置だけでは決まらない。既存のtrue 4D parameterを常駐させ時刻評価する経路と、
  frameごとの3D Gaussian更新経路を区別し、現在どこで転送が発生するかを測る必要がある。
  単純な静止／移動の二分法や、追加の画像学習をViewer要件にしない。
- **KoalaGS／SplatQ：局所品質と実際の描画負荷。** global PSNRだけでなく、
  patchごとの品質分布、局所coverage、細部の欠落、LOD切替の不連続を評価する着想を得る。
  KoalaGSでは低LODに大きなGaussianが残り、投影面積・重なりによって描画が重くなる場合も報告される。
  点数削減率を速度改善率へ置き換えず、同条件でSection 10.4のtile references、overdraw proxy、
  GPU時間・memoryと併せて評価する。SplatQの画像上の地域quotaを、物理領域の保存保証へ読み替えない。
- **TETRIS-4DGS：4D属性を保った配信圧縮の候補。** 時空間mean、4D rotation／scale、
  時空間SHを扱う点は参考になる。ただし既存SPL4や現在のactive SH0条件と同一形式ではない。
  attributeを配置したcodec frameとシミュレーション時刻を混同しない。PNGで保存する成分も、
  その前段の量子化を含めて元のfloat値への完全可逆性を評価する必要がある。
  render payloadをcanonical inputから派生させるSection 8の境界を維持する。
- **CCT-GS：高次数SHを使う場合の後段候補。** 現在のSH0比較に対する優先度は低い。
  将来評価では圧縮率だけでなく復元model・side information、decode／逆変換時間、
  CPU／GPU一時容量、random accessを含める。SH圧縮の有用性から高次数SHの導入を要求しない。
- **SteadySplats：描画方式を変える独立比較。** stochastic／履歴再利用を含むため、
  現行の決定論的CUDA参照と同じpixel値になることを前提にしない。近似方式として静止時のnoise、
  camera操作・時刻移動・scene切替後の収束と残像、history破棄、追加GPU memory、対応view／deviceを評価する。
  論文の低分散化、任意のtraining regularization、PlayCanvasのprototypeを区別する。
  Issueの限定scene／GPUの報告値をViewerの性能見込みにしない。Step122のsample／alpha／RGB／T契約や
  現行sortの修正へ混ぜず、必要性が確認された場合の別設計候補に留める。

#### SPH直接変換との接点

今回確認した範囲では、SPH kernelからGaussian covariance／weightを直接構成し、
元の物理場を再構成する問題をこれらの論文が解決したという根拠はない。
直接変換の定式化・保存量・近傍関係・物理的誤差評価は、統合Phase5の科学側が担う。
以下は§8と科学側との受渡しで検討できる候補で、論文によるSPH実証は確認していない。

- particle IDとtime identityを使い、位置・形状・表示色／alpha・物理属性の更新要否を属性ごとに区別する。
  低速度・不動の粒子でも物理量や表示属性は変化し得る。Gaussianとの対応と再利用条件は別途明示する。
- render payloadの画像誤差と、Scientific payloadの単位付き物理量誤差・粒子対応を別々に扱う。
  学習済みSH外観係数をpressure／density等の物理属性の代用にしない。
- 局所品質評価の着想を、関心領域での物理量誤差やcoverageの評価へ拡張できるか検討する。
  画像patchのPSNRやpruning成功だけで、物理量・粒子identity・保存量の保持を保証しない。

この過去の候補登録自体はPhase 4の開始、科学方式の変更、追加学習や外部rendererの採用を意味しない。直接変換と科学可視化の管理統合は後日の[本人承認](#viewer-phase5-scientific-visualization)による。
優先順位は既存Section 3.2の必要性判断と、Section 9.2／10に基づく将来の比較で決める。
Corrected採用範囲の完了、採用B／SPL4／CUDA Reference、Step21の入力受入れ・SH0接続、
Step122の限定比較・改良契約は変更しない。

<a id="literature-20261030-candidates"></a>

### 9.8 2026-10-30文献補足：Spark Radix・時間依存表現（未採用・未実測）

相談役取得日・CODEX保存資料確認日はいずれも2026-10-30 JST。
[一次資料台帳](../../reports/webgpu-4dgs-viewer/literature-20261030-docsync1/literature-20261030-docsync1-sources.json)に
URL・固定版・bytes identityを記録し、同directoryの`sources/`に本文を保全している。
SOG v3の訂正は[既存候補節](#sog-v3-candidate)へ統合した。以下はSection 9.2／10の比較材料であり、
既存候補の優先順位・Stageを変更しない。Section 3.2の必要性判断と別途認可を維持する。

| 候補 | 一次資料・固定版・確認範囲 | 公開実装／licenseと未確認事項 |
|---|---|---|
| Spark Radix | [公式repository](https://github.com/sparkjsdev/radix)の固定commitに対応するREADME、docs/sorting.md、docs/rendering.md、docs/bench.html、package.json。固定commitは上記台帳、packageは0.0.1。[公式入口](https://sparkjs.dev/radix/) | 公開reference implementation、root LICENSEはMIT。renderer source・依存全体のlicense監査・独立実行は未実施。サイトbuild日を初公開日としない |
| GaussianSpline | Tom Yachil / Andrei Sharf、[arXiv:2610.35224v1](https://arxiv.org/abs/2610.35224v1)、2026-10-26提出。abstract／metadataのみ | 本文詳細、code availability／固定release、code license、独立再現は未確認。保存metadataのlicenseリンクは一般案内であり、当該論文のlicense種別は未確認 |

**Spark Radixの用途と境界。** World LabsによるThree.js WebGPURendererベースの独立実装であり、
既存Spark系列の台帳とは区別する。公式文書が示すGPU compaction→stable radix sort→indirect draw、
WebGL2の非同期Worker sort、CPU/GPUで共通のTypedArray tableとCPU-only層の分離を、Section 4／7の
性能・ownership・fallback比較へ接続する。ただし公式sort keyは視点からの距離（視線方向のdepthではない）で、
遠→近の描画順、既定24-bit／16・32-bit選択である。Viewerの正の前方depth・full-precision／同値順・
近→遠C/T契約とは異なり、方向だけ移植せず距離定義・key精度・合成式を組として比較する。
Radix画像をStep122 CUDAの代替oracleにしない。

[著者benchmark](https://sparkjs.dev/radix/docs/bench.html)は2026-10-09、M3 Max／Chrome154、
Spark2.3.1／PlayCanvas2.23.1との比較で、公開日やSpark2.4.0の測定ではない。degree-0入力の当時の測定へ
現在のRay／SH等の機能を遡及して含めない。将来のViewer評価は同入力・camera・viewport・culling／blur・SH・
device／browserを揃え、sortだけでなくframe時間・一時容量・WebGL2の非同期遅延を扱う。
true 4D／SPL4の直接互換、科学属性保持、device portability、本Viewerの改善効果は未検証。
TSL共通化やWebGL2 fallbackの存在はbackend一致を保証せず、renderer置換・Three更新・LoD導入を認可しない。

**GaussianSplineの用途と境界。** abstractはGaussianごとの非一様な区分3次Bézier、制御点と時間分割の
共同学習、隣接区間のG1接続を提案し、非一様な動きの再構成品質改善を主張する。これは著者主張であり、
Viewerへの効果は未検証である。受取り側の候補評価としてSection 6／7へ、時刻区間検索、可変長制御点の
容量・配置、GPU常駐、評価cost、random seek、区間境界の連続性を接続する。既存の常駐true 4D時刻評価、
frame属性列、固定次数運動表現との比較は未検証案であり、現Viewerが毎frame全位置転送を要するとは仮定しない。
G1は接線方向の幾何学的接続であり、元SPH軌跡や時刻に対する速度・物理量の厳密保存を保証しない。
学習方式・converterの定式化、制御点生成、追加学習、SPL4再設計は対象外とする。

<a id="tracked-4dgs-reference"></a>

### 9.9 時間対応Gaussian列の参考事例（未採用・本Viewerで未実装／未実測）

**投稿者の自己報告。** Donovan Hutchence / @slimbuck7による自作4DGS実験を、
[ユーザー提供投稿の確認メモ](../../reports/webgpu-4dgs-viewer/tracked-4dgs-20261102-docsync1/tracked-4dgs-20261102-docsync1-source-note.md)に基づいて登録する。
scene 10,000 Gaussian・うち顔5,000、1.4MPのRaspberry Pi global-shutter camera 10台、
frame間追跡が圧縮に役立つという説明は投稿者の自己報告であり、本Viewerの再現結果ではない。
揺れへのfilter／smoothingは検討段階で、原因・追跡精度・圧縮率・平滑化の効果は未確認。
原投稿URL・絶対公開日時・動画・再構築方式・公開code／版／licenseも未確認であり、不存在とは断定しない。
メモ確認日は2026-11-02 JSTで、相対時刻から公開日を補わず、固定65,536点との品質・性能比較や削減率を作らない。

**公式repository上の設計議論。** [SuperSplat Discussion #672](https://github.com/playcanvas/supersplat/discussions/672)
（表示著者slimbuck、表示開始日2025-11-20）は、中間形式と編集・配信を接続する提案である。
相談役・CODEXの本文確認日は2026-11-02 JST。群内の同じGaussianを同じindexへ置き、基準I-frameの
属性をP-frameで更新する案で、各frameを完全なPLYとする案と、変更属性だけを持たせる案を議論している。
runtime形式の詳細はTODOであり、実装済みcodec、全時系列の永続ID、直前frameとの差分仕様とは扱わない。
投稿のpipelineがこの提案やSOGの時間拡張を実装した根拠ではなく、[SOG v3の既存記録](#sog-v3-candidate)も変更しない。

**Viewer側の未検証応用案。** [ResStreamGS](#literature-20261027-candidates)、
[SplatStream](#splatstream)、[GaussianSpline](#literature-20261030-candidates)の既存比較材料へ接続する。
以下は上流の実証ではなく、Section 5〜8の責務に沿った将来の受取り・復元・表示・検証の観点である。

- 時間対応（Section 5／6）：配列位置、Gaussian identity、SPH物理粒子identityは別である。
  frame群／window境界、追加・削除、並べ替え、chunk／LoDによる一対多・多対一での対応保持は将来確認する。
- 復元と常駐（Section 6／7）：keyframe、属性ごとの不変部分／更新部分、復元依存、random seek、
  区間境界の連続性を扱う。必要なbase／更新が欠けた状態を完全復元としない。
  true 4D parameterを常駐させ時刻評価する経路と、frameごとの3D属性列／更新経路は別方式として比較する。
  投稿の「4DGS」がCorrectedと同じ4次元共分散表現やSPL4互換かは未確認であり、現Viewerが毎frame全属性を転送するとは仮定しない。
- 表現と科学データ（Section 8）：差分表現だけでlosslessとはせず、量子化・数値表現・復元誤差を分ける。
  smoothingは各時刻の位置・形状等を変え得るため、保存形式だけの変更と区別する。
  原本／canonical入力、表示用派生payload、科学属性・provenanceの分離を維持し、見た目の時間的一貫性を
  SPH軌跡・速度・圧力等の保存保証にしない。

将来評価はSection 9.2／10を再利用し、encoded／decoded／resident／temporary bytes、転送量、
decode／復元／upload時間、seek時の復元cost、画像・時間方向の不連続／誤差、ID・time・科学属性保持を区別する。
必要性はSection 3.2のreal-time不成立時の再評価に従属し、具体bench・閾値・優先順位を新設しない。
codec・ID幅・GOP長・schema・API・buffer方式は未決のまま。撮影rig、tracking／training、smoothing法、
直接変換の定式化をこの候補からViewerの必須機能にはしない。後日の[統合Phase5の決定](#viewer-phase5-scientific-visualization)と当時の候補登録を区別する。
この登録はPhase 4開始、一般freeze解除、実装・研究実行を認可せず、Corrected採用範囲・採用B／SPL4／CUDA、
Step21・完了済みStep122・別作業のStep123設計／4文書同期を変更しない。

<a id="faltwerk-temporal-codec-candidate"></a>

### 9.10 Faltwerk：時間圧縮・復号・シークの参考実装（未採用・本Viewerで未実装／未実測）

相談役取得・CODEX保存資料確認日: 2026-11-04 JST。[一次資料台帳](../../reports/webgpu-4dgs-viewer/faltwerk-20261104-docsync1/faltwerk-20261104-docsync1-source-record.json)の
公式API取得commitと同一版の[README](https://github.com/edrethardo/Faltwerk/blob/d49a896f650a740b5c8006a52d87bca793307fce/README.md)、[形式仕様](https://github.com/edrethardo/Faltwerk/blob/d49a896f650a740b5c8006a52d87bca793307fce/docs/format-falt.md)、
[web README](https://github.com/edrethardo/Faltwerk/blob/d49a896f650a740b5c8006a52d87bca793307fce/web/README.md)、[LICENSE](https://github.com/edrethardo/Faltwerk/blob/d49a896f650a740b5c8006a52d87bca793307fce/LICENSE)、[THIRD_PARTY](https://github.com/edrethardo/Faltwerk/blob/d49a896f650a740b5c8006a52d87bca793307fce/THIRD_PARTY.md)を全文確認し、保存byteを照合した。
以下の公開構成・検証結果は公式文書の説明／自己報告であり、全source監査・独立再現ではない。
研究prototypeとして、形式、Python参照codec、TypeScript decoder、WebGPUでの曲線評価、
同一camera／timelineの比較viewerと合成fixture検証が公開されていることを参考価値とする。
本Viewerへの適合・性能優位・実scene再現性は未検証である。

**形式と復元責務。** 形式仕様は2026-11-02にCurveStream-GS／`.csgs`からFaltwerk／`.falt`へ改称し、
新magic `FALT`と旧`CSGS`の読取りを区別する。旧形式読取りの維持を新しい全version／flagの動作確認とはしない。
READMEの32 frame区間は説明例であり、仕様は区間長をheaderに持つ。本ViewerのGOP長や形式唯一の固定長に採用しない。
製品名の変更とbitstream version／flagsは別のidentityである。
web READMEの処理は、TypeScript Workerで区間を復号→GPUへupload→各時刻の曲線をcomputeで評価する分担である。
「WebGPU decoder」という呼称からbitstream全体をGPUで復号すると推論しない。

形式仕様§1のkey区間は前区間を参照せず開始できる一方、non-key区間には前区間の復号状態が必要で、欠落時は拒否する。
時刻指定ができること、任意区間から独立開始できること、先行復号が不要であることは同義ではない。
key interval、保持済み状態、cacheの有無によってseek時の仕事量が変わる点をSection 6／7と以下の評価へ接続する。

**一致保証の範囲と記載差。** Python／TypeScriptのbit-exactは、公式が合成fixtureに対して報告した範囲に限る。
量子化・制御点選択前の元float属性のlossless復元、GPU f32曲線評価／描画画像のbit-exact、
本Viewerや実sceneの再現性へ拡張しない。形式仕様§1がlosslessとするのは格納された整数の領域であり、前処理の量子化等は別である。
v6 B-spline節（仕様§11）はWGSL経路をブラウザで実行していないと明記し、v3/v4/v5のpred/follow/rescaleは
TSへ移植するまで拒否すると記す。一方、同仕様§8〜10は移植・fixture一致を記し、web READMEはversion 1〜6対応を説明する。
この同一固定版内の記載差は未解消として保持し、実装の対応version／flag組合せやブラウザでの成立を確定しない。
公開benchmarkの網羅確認、性能優位、WebGL2対応、特定実scene条件の再現も今回の保存資料だけから断定しない。
未確認を不存在へ読み替えない。

**利用条件の確認範囲。** root LICENSEのcodeはMIT、third-party datasets／modelsはその対象外との記載を確認した。
依存全体・再配布条件の監査や法務判断は未実施で、参照登録をcodec導入・移植・再配布の承認にはしない。

**Viewer側の未検証応用案。** [GaussianSpline](#literature-20261030-candidates)の時間表現、
[ResStreamGS／TETRIS-4DGS](#literature-20261027-candidates)の復元・圧縮、
[時間対応Gaussian列](#tracked-4dgs-reference)のidentity境界へ接続し、Section 9.2／10の評価軸を再利用する。
重複した方式ランキングや新たな必須benchmark・数値閾値を設けず、次を比較観点とする。

- 圧縮前からの属性／画像／時間方向の誤差、Python／TypeScript等の復号実装間の一致、GPU曲線評価の数値誤差を分ける。
- cacheなし／あり、key／non-key、前進／後退／大きな時刻移動を区別し、取得bytes、必要復号区間数、
  decode／復元／upload時間、CPU／GPUの一時・常駐容量、表示到達時間を評価する。
- 区間境界の連続性、追加／削除、Gaussian ID／元source ID／粒子IDとtime identityの対応を確認候補とする。
  形式内のsplat IDをSPH粒子identityの保証へ置換しない。

Section 8のcanonical入力、表示用派生payload、科学属性の分離を維持する。SPL4／true4D共分散表現への直接互換、
任意の既存4DGSの汎用変換、SPH軌跡／速度／圧力等の保持は保証しない。撮影、学習、mesh変換をViewerの実装要件にしない。
必要性はSection 3.2とPRGに従い、具体codec・schema・API・buffer構成や採用Stage・優先順位は変更しない。
この独立した候補登録はPhase 4開始・一般freeze解除・実装を認可せず、Phase 3／Step123、完了済みCorrected／Step122、
採用B／SPL4／CUDAと既存契約を変更しない。

<a id="renderer-bench-measurement-reference"></a>

### 9.11 3dgs-renderer-bench：ブラウザ描画の測定方法の参考（未採用・本Viewerで未実測）

保存資料確認日: 2026-11-05 JST。[一次資料台帳](../../reports/webgpu-4dgs-viewer/renderer-bench-20261105-docsync1/source-record.json)に
固定した公式commitの[README](https://github.com/WilliamLiu-1997/3dgs-renderer-bench/blob/6e2d4a25f92f0054b1c0bf6a14b00c7f6582113d/README.md)、[harness計測定義](https://github.com/WilliamLiu-1997/3dgs-renderer-bench/blob/6e2d4a25f92f0054b1c0bf6a14b00c7f6582113d/harness/README.md)、
[lab利用・互換性説明](https://github.com/WilliamLiu-1997/3dgs-renderer-bench/blob/6e2d4a25f92f0054b1c0bf6a14b00c7f6582113d/lab/README.md)、[公開run検証記録](https://github.com/WilliamLiu-1997/3dgs-renderer-bench/blob/6e2d4a25f92f0054b1c0bf6a14b00c7f6582113d/report/validation.json)を根拠とする。
William Liu氏による静的3DGSの複数ブラウザrenderer比較であり、[GSL](#issue-40-scalability-candidates)も
[同じGitHubアカウントの公開repository](https://github.com/WilliamLiu-1997/Gaussian-Splat-Lite)である。独立第三者評価とは呼ばず、
[Spark Radix開発側の既出比較](#literature-20261030-candidates)とは別の外部公開測定として参照する。
公開規模はvalidation.jsonのv5（nine-backends-four-views-one-frame-in-flight-v5）、9 backend構成・81 runsに従う。
README類に残る8構成の列挙と混ぜない。Apple M5 Pro上の静的PLY／SH3入力の結果であり、
RTX機・動的4DGS・本Viewerの速度や画質へ外挿せず、性能順位表は転記しない。

**再利用したい測定手順。** 共通入力、camera軌道、物理解像度、静止／移動、warm-upを揃え、
frame間隔の分布と実効設定・版・生結果を結び付ける点をSection 9.2／10.4の参考にする。
設定を可能な範囲で揃えても、各実装の投影・culling・sort精度等の差は残り、画像一致を保証しない。
GPU処理中のframeは最大1件で、前frameのGPU完了後に次を提出する。FPSはframes／sampled time、
P50／P95は連続するframeの提出間隔の分位値であり、画面提示時刻や要求から対応frameまでの遅延ではない。
camera移動と非同期sortはその間も進み、移動時の計測描画は毎回最新sortを待たない。
labのSPZ入力は共通PLYへの変換後に比較し、変換時間を分離する範囲で、native SPZ loaderの比較ではない。

**容量指標の境界。** CPU値はGC後のmain／live WorkerのJS heap、ArrayBuffer／external backing storage、
live WorkerのWASM capacityの会計上の合計であり、重複除去した物理常駐量やprocess RSSではない。
明示的GPU割当はlive buffer・texture・renderbufferの容量を別集計し、計測query bufferを除く。
driver overhead、alignment、swapchain、residencyは未測定で、Appleの統合メモリ上の値を独立VRAM使用量へ読み替えない。

**本Viewerへの将来案。** 同条件の速度と画像に加え、要求から対応frameの提示までの遅延、
sort結果のcamera世代、保存対象と提示frameの対応を合わせて見る。これはViewer側の未検証評価案であり、
公開ベンチが既にこの対応を検証したという主張ではない。固定CUDA参照・操作profileの正しさの受入基準を
外部順位で置換せず、新しい必須試験・閾値・方式採用を設けない。実サイト／計測codeの監査・独立追試は未実施。
必要性はSection 3.2とPRGに従い、Phase 4開始・一般freeze解除・実装・研究実行を認可しない。
Corrected採用範囲、採用B、完了済みStep122、別責務のStep123操作カメラ／無操作起動CPU検証の状態は変更しない。

<a id="literature-20261106-candidates"></a>

### 9.12 AbacusGS／GSPIM／GSCV++／UnityGaussianSplatting 2.0（未採用・本Viewer未実装／未実測）

一次資料確認日: 2026-11-06 JST。以下は論文の主張・公開実装の参考登録であり、本Viewerでの再現結果ではない。
[小さいsource記録](../../reports/webgpu-4dgs-viewer/phase3/step123/step123-docsync2/phase4-source-record.md)に根拠箇所と利用条件の確認範囲を残す。
既存[共通評価軸](#phase4-common-evaluation)とSection 10へ接続し、方式ランキング、必須benchmark、採用codec/API/schemaを新設しない。

| 対象・確認版 | 一次資料と公開codeの確認範囲 |
|---|---|
| AbacusGS v1 | [論文](https://arxiv.org/html/2611.01534v1) Abstract、§3.3–3.4、§4.2/Table3、§4.4/Table6、§4.5。本文はcode公開予定。公開済み実装・そのlicenseは未確認 |
| GSPIM v2 | [論文](https://arxiv.org/html/2611.04804v2) III、VI-C、VII-A。[公開repository](https://github.com/MAdrid1011/GSPIM)とroot MIT licenseを確認。論文全結果との対応・依存物全体の利用条件は未監査 |
| GSCV++ v2 | [論文](https://arxiv.org/html/2611.05359v2) Introduction、V-A、V-B4/TableII/III。確認した論文内に作者codeへの案内は見当たらず、公開実装・licenseは未確認（不存在とは断定しない） |
| UnityGaussianSplatting v2.0.0 | [release](https://github.com/aras-p/UnityGaussianSplatting/releases/tag/v2.0.0)と同tagのroot MIT licenseを確認。aras-pの外部公開実装でありUnity公式製品ではない。依存物・本Viewer移植の監査は未実施 |

**AbacusGS — 順序近似。** box内の格納順／逆順を用いper-splat sortingを減らすが、可視boxのsortは残り、
order-aware fine-tuningが必要な静的3DGS方式。Table3のframe時間はCPU orderingで26.8→6.0ms、
GPU orderingで3.8→2.6msと比較条件が異なる。約4.47倍を本Viewerへ外挿しない。
ブラウザ例もdesktop CPU throttleとdesktop GPUであり、実携帯機評価ではない。品質差・近似順序を速度と分け、
true4D状態／動的配置への適合は未検証とする。fine-tuningをViewerや直接変換の必須責務へ追加しない。

**GSPIM — 属性ロード前の時間選別と再利用。** 時間的に有効な集合を先に選別し、window内の属性と安定集合のsortを再利用する参考。
属性再利用と近似sortの画像誤差を分ける。論文は小さい深度変化でも近接Gaussianの順序交換が起こり得ることを扱う。
4.15倍はAGX Orin較正GPUモデル・実測GPU段階・PIM cycle simulation等による評価で、通常WebGPU実測ではない。
camera変更・時刻jumpによる再利用失効と誤差の検査は本Viewer側の将来評価案であり、適合済みではない。

**GSCV++ — 3DGS時系列の属性画像圧縮。** 属性を2D mapへ配置し標準動画codecで圧縮する。
[Faltwerk](#faltwerk-temporal-codec-candidate)の時間曲線／区間復元、[TETRIS-4DGS](#literature-20261027-candidates)のtrue4Dパラメータ圧縮とは対象表現が異なる。
入力追跡情報を必須としない説明を、SPH粒子identity保持へ読み替えない。復号0.50/14≒0.035秒は属性画像1枚当たりの平均で、
約30FPSの説明は属性間の並列復号を前提とする。GS1frame全体やbrowser end-to-endの実測ではない。
GOP依存・seek、属性復元と画像／科学属性の誤差、decode→upload→表示の費用を既存軸で別々に評価する。

**UnityGaussianSplatting 2.0 — 外部renderer参考。** 複数objectのglobal sortingと、sort不要のstochastic rendering／temporal-reprojection filterを公開している。
作者はVR/XR実機を持たず経路の破損可能性を述べている。VR/XR、true4D、科学属性の適合を保証せず、外部出力を固定CUDA正解基準へ置換しない。
時間filterの品質・履歴依存を含む本Viewerでの有用性は未検証である。

必要性はSection 3.2とPRGに従う。これらをStep123の依存・成功条件、Phase4開始・優先実装へ昇格させない。
既存SOG v3／Spark Radix／GaussianSpline／時間対応例／Faltwerk／renderer-benchの記録、architecture・Stage・acceptanceは維持する。
canonicalな4DGS入力と科学属性を置換せず、再構成学習とSPH直接変換の内部設計はそれぞれ別ownerのまま。
公開codeやroot licenseの確認だけで導入・再配布を認可しない。

## 10. acceptance contract

### 10.1 Exact chunk / streaming acceptance

- scene source record countとprocessed unique source countが一致する。
- duplicate、silent omission、out-of-bounds source indexがない。
- 採用方式の各段で処理対象と実行結果を対応付ける。旧tile方式の再現ではrequired / scattered / sorted / composited reference countの一致を調べる。
- chunk境界を跨ぐdepth orderingと合成が、対象方式で定めた全点の意味と一致する。
- 旧CUDA互換を主張する場合は、固定camera / timeでCUDA full-scene imageと所定のsemantic / visual toleranceを満たす。
- missing、inflight、failed chunkをculledと分類しない。
- observer readbackがproduction scheduling decisionにならない。

### 10.2 Progressive loading acceptance

- time-to-first-frameとtime-to-exact-convergenceを別に計測する。
- 初期表示が低LOD / partialであることをruntime contractに明示する。
- loadの進行が同一generationのlast-valid presentationを不正に破壊しない。
- fetch失敗、decode失敗、GPU upload失敗をblack / culledと混同しない。
- camera / timeを固定した場合、最終状態がexact resultへ収束する。

### 10.3 LOD acceptance

- 評価対象の数値方式で全点を処理した結果をreferenceにする。旧全点rendererを通常配信する必要はない。
- image MAE / RMSEだけでなく、coverage、depth order、alpha、temporal flickerを測る。
- source / particle identityの保持率を測る。
- position、scale、time、表示中の物理量に対するerror boundを測る。
- LOD切替時のpoppingとtime再生時の不連続を測る。
- device budgetごとにresident records、resident bytes、frame time、fetch bytesを記録する。

### 10.4 Performance telemetry

最低限、次をstage別に記録する。

- manifest / index load time
- fetch bytes、request count、cache hit rate
- decode timeとtemporary CPU memory
- GPU upload bytes / time
- resident records / bytes、eviction count、thrash count
- 4D state、footprint、tile count / scatter、sort、compositor、presentation time
- visible records、tile references、overdraw proxy
- time-to-first-frame、time-to-target-quality、time-to-exact
- device limitsと選択されたbudget

Issue #40による追加計測候補は、LOD探索/選択時間と、取消・無効化された処理の転送量である。
後者は無効化後にも到着・転送したbytesを区別して、Section 7の不要処理停止・結果破棄・再転送防止を
評価するための候補とする。既存stage計測を置き換えず、具体telemetry schemaや閾値は確定しない。
上流の高速化率は本Viewerの実測値・見込み値・受入閾値ではない。

一つのFPSだけで方式を採否判断しない。

## 11. 段階的な導入順

必要性と対象規模に応じて選ぶ導入候補である。以下の順序は依存する手段を選ぶ場合の例で、全Stageの実施を義務にしない。開始には別途認可が必要である。

### Stage 0: read-only investigation

- candidate repository / paper / licenseを確認する。
- 同一dataset、camera、time、deviceでbenchmark条件を固定する。
- WebSplatter、KISS-GS、SplatStream、GPU-friendly Graphics Texture Coding、
  Splat.js、HiGS、Streamed SOG、A LoD of Gaussiansから、algorithmとproduct claimを
  分離する。

### Stage 1: canonical manifest / chunk contract

- 既存SPL4を一つのchunkとして表現するcontractを先に作る。
- behaviorを変えず、scene identity、source index、time、attribute、capacityを
  manifest vocabularyへ移す。
- format decoderとrendererを分離する。

### Stage 2: exact multi-chunk full-scene path

- LODやquantizationを入れず、全record処理を成立させる。
- unified ordering / compositor semanticsを維持する。
- 対象方式の全点結果で検証する。旧CUDA互換の主張には同条件のfull-scene CUDA comparisonを使う。

対象sceneに全点の正しさを主張するために必要な場合は、該当Phaseの経路で[§3.1のexact gate](#viewer-exact-full-scene-gate)へ接続する。

### Stage 3: fetch / cache / residency scheduler

- local static chunkから開始する。
- network fetch、prefetch、evictionを一責務ずつ追加する。
- cameraとtimeの両方でdirty demandを生成する。

### Stage 4: progressive exact loading

- partial / inflight / exact-convergedを明示する。
- first-frame latencyを改善しつつ、最終結果のexactnessを維持する。

### Stage 5: budgeted LOD and compression

- spatial LODを先に評価する。
- temporal LODを別の責務として追加する。
- render payload compressionとscientific payload protectionを分ける。
- 近似ごとに独立したacceptance contractを作る。

### Stage 6: evaluation and scientific interaction

- uncertainty / artifact-risk表示
- physical attribute selection
- threshold、slice、probe、time comparison
- source / particle identity inspection

科学的な表示・照会の候補は[Phase 5の方針](#viewer-phase5-scientific-visualization)へ接続する。
このStage番号はPhase番号ではなく、列挙した機能すべての実装を必須にしない。
Phase 4の品質・資源・近似誤差評価は従来の責務として維持する。

[統合Phase5の研究](phase5_research_and_scivis_plan.md)はこのStageの実施を前提にしない。物理場の誤差を制御する科学側の適応統合と、表示負荷に応じるViewerのLoDを分ける。

## 12. 未決事項

- exact multi-chunk orderingを対象方式の整列・合成へどう接続するか。
- current resource capacityで、record bufferとtile-reference bufferをどの単位で
  page化するか。
- dynamic Gaussianのspatial boundsをreference time、swept bounds、window別treeの
  どれで表現するか。
- time windowの長さとprefetch幅をどう決めるか。
- current SPL4 semanticsを維持したchunked containerを新設するか、既存open formatの
  extensionを採用するか。
- physical attributeをrender payloadと同時fetchするか、on-demand sidecarにするか。
- compression errorをimage errorとphysical quantity errorへどう配分するか。
- mobile / integrated GPU / discrete GPUでbudget policyをどう調整するか。

これらは対象方式の成立範囲、必要な全点比較、実datasetのmotion / time distribution、device telemetryに照らして決める。Phase 3の比較結果は当時の条件で利用する。

## 13. 採用判断の原則

- SNS上の最大Gaussian数やFPSを、そのまま要件や再現結果にしない。
- CUDAで速い方式を、WebGPUへ直接移植できると仮定しない。
- 特定formatを採用する前に、hierarchy、payload、fetch、semanticsを分離して評価する。
- progressive displayとexact completionを分ける。
- LODとfull-population correctnessを分ける。
- photorealistic image qualityとscientific fidelityを分ける。
- 統合Phase5内でViewerとオフライン科学処理の責務を分ける。
- 一つのStepでは、一つのruntime責務または一つの調査責務だけを扱う。
