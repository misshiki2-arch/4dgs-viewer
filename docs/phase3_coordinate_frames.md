# Phase 3 座標系 — 採用Bの来歴とカメラ操作

この資料は、採用Bのデータ経路、座標空間、操作カメラの設計で見落とした点を整理する。
操作仕様の決定は[backendのStep123契約](phase3_webgpu_backend_design.md#step123-interactive-camera)、
到達点・受入れは[CURRENT_STATE §25](phase3_current_state.md#step123-interactive-scope)が所有する。
2026-11-07の[相談役原稿](../../reports/webgpu-4dgs-viewer/phase3/step123/step123-docsync3/step123-coordinate-review-ja.md)と
[文書同期命令](../../reports/webgpu-4dgs-viewer/phase3/step123/step123-docsync3/step123-docsync3-instruction.txt)に基づく根拠整理であり、
当時は水平操作の方式を未選定としていた。Design4の撮影ワールド＋Z周回は後続実装・実機確認を経て、2026-11-10にStep123の採用範囲で機能受入れ済みとなった。現行操作契約は[backend](phase3_webgpu_backend_design.md#step123-interactive-camera)、根拠と限界は[CURRENT_STATE §25](phase3_current_state.md#step123-interactive-scope)を参照する。執筆時点の原稿・旧設計・失敗証拠はreportsに残す。

<a id="adopted-b-coordinate-path"></a>
## 1. データの作成から画素まで

採用BのSPL4にある `xyz` は、撮影カメラを配置したワールドで表したGaussianの空間中心である。
カメラを動かすと変わるのは、この中心を見る位置と向きである。
今回の撮影リグは方位角をワールドXY平面で定義し、水平周回の軸は＋Zである。
これはproducerの来歴から分かる事実であり、SPL4 v2が全データ共通の上軸を指定しているわけではない。

| 空間・段階 | 原点・軸と変換 | 根拠・限界 |
|---|---|---|
| SPH計算と参照点群 | 元の物理座標、長さの単位、重力ベクトルと撮影ワールドとの完全な対応は未確定 | 計算設定・出力・取込みの来歴が必要。撮影の仰角や画面の上下から物理鉛直・単位を逆算しない |
| 撮影ワールド | Blenderの注視点の周囲へカメラを配置する。方位角はXY平面、仰角からZを決め、カメラのローカル−Zを対象へ、＋Yを画面上へ向ける。ワールド原点と注視点は別 | [撮影元資料](#capture-source-records)の `create_camera` と `dx, dy, dz`。フレーム000118の保存32視点すべてで、＋Zの画面への射影は上向き |
| 学習初期値 | 3DGS由来の位置を `p=(p_src−c_src)×s+c_ref` で参照点群の位置・大きさに整列し、XYZ順序を保つ。半径にも整列倍率を反映する。採用Bの初期値は `init_from_3dgs_35_200_aligned_sigmaT0p05.pth` | [整列の学習履歴](../../docs/original-4dgs-training-history/README.md#init)と[Correctedの採用範囲](../../4d-gaussian-splatting_main/docs/corrected_camera_intrinsics_retraining_plan.md#current-baseline-adoption-and-profile-scope)。整列はSPHからBlenderへの物理校正の証明ではない |
| 学習済みGaussian→SPL4 v2 | 学習後のB E3 finalのワールド中心 `_xyz` を各record先頭3個のfloat32へ同順で保存。時空間中心は `(x,y,z,t)`。2組のraw wxyz回転と空間・時間log scaleは4D Gaussianの形状を表し、カメラの回転ではない | [Step20](../../4d-gaussian-splatting_main/docs/corrected_camera_intrinsics_retraining_plan.md#step-20-adopted-b-to-spl4-and-cuda-reference)は3,248,901行の全9属性をcheckpointと独立照合。[書出し／独立デコーダ](../../4d-gaussian-splatting_main/adopted_reference_bundle.py)・[保存検証](../../reports/corrected-4dgs/phase4/step20/step20-implement1/reference-run/bundle/verification.json)を参照 |
| SPL4読込み→時刻付きワールド中心 | XYZの格納順を保つ。表示時刻τでは空間・時間の共分散と `τ−t` から中心の移動量を求め、τ=tなら格納中心に一致する。カメラ選択前の量である | [reader](../demo/js/splat4d_parser_v2.js)・[条件付き中心／共分散](../demo/js/cuda_4d_state.js)。Step123は固定65,536点・時刻16.6。同じ学習／保存時間軸の値であり、SPH物理時刻の校正まで宣言しない |
| ワールド→カメラ | 列ベクトル表記で撮影 `C=c2w` はBlenderカメラ→ワールド。Three.jsは右＋X・上＋Y・前−Z、採用CUDAは右＋X・下＋Y・前＋Z。`S=diag(1,−1,−1,1)` とすると同じ撮影姿勢で `Vc=(C S)⁻¹=S C⁻¹`、操作時は `Vc=S Vt`（`Vt=matrixWorldInverse`） | [Corrected reader](../../4d-gaussian-splatting_main/scene/dataset_readers.py)・[当時版の操作カメラ変換](../../GaussianSplats3D/demo/js/common_4dgs_interactive_camera.js)。Gaussianのワールド軸は変更しない。配列の行への並べ直し／保存上の転置は基底変換Sとは別 |
| カメラ→投影→画素 | カメラ中心が原点、前方深度 `d=Zc>0`。有限profileは `u=fx·Xc/d+cx−0.5`、`v=fy·Yc/d+cy−0.5`。画素は左上原点、右／下が正。中心と共分散に同じカメラ基底を使い、1280×720の光軸は画素中心添字で(639.5,359.5) | [投影処理](../demo/js/common_4dgs_projection_contracts.js)と[backend](phase3_webgpu_backend_design.md#step123-interactive-camera)の既存契約の説明。左ボタンを保持して右へ動かす操作は方位角への入力であり、この画素式は周回軸を決めない |

SPL4のヘッダーは次元・格納表現等を宣言するが、物理単位、ワールド上軸、原点の物理的意味、
SPHからの変換行列を宣言しない。採用Bのraw値／row順序、camera、由来はproducerのmanifest・保存記録と併せて解釈する。
現在のCorrected正本・sourceは[mainのrouting](../../4d-gaussian-splatting_main/docs/corrected_camera_intrinsics_retraining_plan.md#main-integration-and-reference-routing)に従い、
保存Bの実行由来はhistorical worktreeと記録のまま保つ。現在のmainで過去の実行identityを置換しない。

<a id="capture-horizontal-and-orbit"></a>
## 2. 撮影の水平と、現行Viewerの水平入力

撮影元 `000118_v16`（bundle view04／train2588）では、右はワールド約(0,1,0)、
画面上は(0.174,0,0.985)、視線は(−0.985,0,0.174)。元のBlender c2wと学習入力の該当行列は16要素一致している。
画面上ベクトルは視線に直交するが、撮影ワールド＋Zは一定であり、仰角のある姿勢では両者は異なる。
[保存資料の静的照合](../../reports/webgpu-4dgs-viewer/phase3/step123/step123-docsync3/step123-docsync3-reference-check.json)は、
この行列対応と保存32視点の基底を確認したもので、新しい撮影・描画実行ではない。

旧Design1/2実装の `interactiveReferencePose` は、ワールド6方向を画面へ射影・正規化し、
参照画像の上とのalignment最大を選ぶ。view04では＋Xも＋Zも真上に投影され、同点時の列挙順で＋Xが残る。
[Design1 §5](../../reports/webgpu-4dgs-viewer/phase3/step123/step123-design1/step123-design1-report.md)の選択を実装した結果である。
Three.js r160のOrbitControlsおよびViewer版は、camera.upを注視点まわりの周回軸に使う。
[Design2 §3.1](../../reports/webgpu-4dgs-viewer/phase3/step123/step123-design2/step123-design2-report.md)には、
up由来quaternionを構築時に保持する既存実装の調査が記録されている。

＋Xと初期の注視点→カメラ方向は約10°。保存された初終姿勢では視線変化は約5.19°、
初期水平の仮想線分の終端画面での傾きは約30.83°右上がりだった。
これはPNG輪郭の測定角や画像全体の一様rollではない。生pointer列はなく、実操作の厳密なdyは確定できない。
水平成分だけのCPU対照でも同種の傾きが再現し、保存consumerではorbit提示・保存の同一世代を照合できた。
根拠は[実機記録とCPU調査](../../reports/webgpu-4dgs-viewer/phase3/step123/step123-orbit-axis-investigation1/step123-orbit-axis-investigation1-report.md)と
[保存姿勢の独立幾何](../../reports/webgpu-4dgs-viewer/phase3/step123/step123-orbit-axis-investigation1/geometry-analysis.json)。

**撮影時と同じ水平周回の軸は、採用Bの来歴からワールド＋Zと分かる。**
この根拠に基づくDesign4の方式採用・入力仕様・独立検証は[backend](phase3_webgpu_backend_design.md#step123-interactive-camera)が所有し、
Docsync4当時の「新軸未実装／未検証」から、Implement3の独立幾何確認とPrepare6の小orbit・同世代PNG、Prepare8/10の後続確認を経た現在地は[CURRENT_STATE §25](phase3_current_state.md#step123-interactive-scope)に従う。
前回調査の初期画面上固定案は採用せず、旧同点規則とともに設計経緯として保全する。
初期画像の上方向と周回軸を混同しない。撮影の＋Zを物理重力と同一視せず、
固定参照のカメラ契約・Step122受入れは独立して維持する。

<a id="step126-operation-and-gpu-origin"></a>
### Step126全点手動操作の数値表現と由来

2026-11-25に採用した案Aを全点手動経路へ接続し、2026-12-01 JSTにユーザーがStep126の限定機能を受け入れた。有限Step123の操作仕様は別経路として維持する。実機で確認した状態と受入れの根拠は[CURRENT_STATE §28](phase3_current_state.md#step126-full-manual-scope)を参照する。
操作用の位置・全点から一回選定するpivot・撮影ワールド＋Z・レンズと、実GPU入力の由来を区別して関連付ける。
操作の `up=[0,0,1]` は周回軸、参照のupは画面上方向であり、生配列の同一性を要求しない。
初期/resetの実GPU入力は検証済み参照bundle由来、自由操作による実変化後は既存Three.js由来のcanonical変換とする。
初期構図の幾何的意味と既存の座標変換・半画素・float32 packingを保つが、旧Three再構築とのbit一致は主張しない。
観測された丸め差を許容差にせず、独立参照から導くGPU投影44成分の厳密照合と既存画素基準を維持する。
状態遷移、取消時に復元する入力由来、提示／保存結合、時刻別のCUDA比較資格は[backendのStep126契約](phase3_webgpu_backend_design.md#step126-manual-initial-camera-contract)が所有する。

<a id="camera-review-lessons"></a>
## 3. 設計・検証で判別できなかったこと

[Phase2終了記録](phase2_webgl2_closure_summary.md)は固定CUDA参照と通常操作を分け、cameraUpの試行錯誤を避けるよう求めていた。
Design2では候補軸選択と、OrbitControlsがupを周回に使うことを既に現物調査していた。
[当時の相談役レビュー](../../reports/webgpu-4dgs-viewer/phase3/step123/step123-design2/step123-design2-advisor-result-review.md)は
注視点・距離にはデータ由来の根拠を要求したが、周回軸には同じ問いを適用しなかった。
実機指摘後の調査も、撮影側の方位角との対応を確認する前に初期画面上固定案を推奨した。
不足はThree.js調査の不存在ではなく、入力機構の理解をデータ来歴・操作目的の妥当性まで結び付けなかったことである。

| 証拠・試験 | 確認できること | それだけでは確認できないこと |
|---|---|---|
| 固定撮影画像・同じcameraのCUDA参照 | その姿勢の描画・座標／画素の対応 | 周回軸の適否、操作後の自然な方向・見え方 |
| upと視線が直交するcontrols fixture | 指定軸周りの入力・位置計算、reset等 | 今回のような極に近い軸が選ばれる問題 |
| 選択済みupを使う独立回転期待式 | controlsがその軸で計算どおり回ること | 軸選択自体が利用者の目的に合うこと |
| 提示／保存の要求・世代照合 | 表示した終端姿勢と保存の結合 | その姿勢が意図した周回か、画質・操作感の受入れ |

撮影リグで仰角を保ち方位だけを変える関係を独立の対照にすれば、初期画像は同じでも周回軸の違う設計を区別できる。
これは再設計時の判断材料であり、新試験の実行や「全画像の傾きゼロ」という受入条件の追加ではない。

<a id="capture-source-records"></a>
## 4. 元資料を確認する場所

- 撮影リグ：`J:\研究\GaussianSplatting\camera_script.py` の `create_camera` とカメラ群生成。WSLでは `/mnt/j/研究/GaussianSplatting/camera_script.py`。
- 保存32視点・intrinsics：`J:\ns\scene_dir\cameras_blender.json` の `000118_v00.png`～`000118_v31.png`。学習入力への受渡しは `J:\ns\tools\make_transforms_from_cameras_blender.py`、保存先は `J:\ns\4dgs_sph_scene\transforms_train.json`。
- 初期位置整列：`J:\ns\tools\make_init_pth_from_3dgs_ply_seq.py` の `ref_points3d_ply` 処理。現在のsourceと[復元履歴](../../docs/original-4dgs-training-history/README.md#init)を区別し、未回収の過去実行identityを補完しない。

これらは既存資料の読取り先であり、撮影・変換・学習の再実行手順ではない。
