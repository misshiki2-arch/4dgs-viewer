# Phase5 科学データ契約

[統合計画](phase5_research_and_scivis_plan.md)における原情報、科学表現、観察用派生、保存の意味と形式をここで定める。2026-12-23 JSTの[承認](../../reports/webgpu-4dgs-viewer/phase5/integration-docsync1/user-approval.md)を反映した[形式方針](../../reports/webgpu-4dgs-viewer/phase5-overall-design1/phase5-overall-design1-data-policy.md)の正式な参照先。[評価・文献](phase5_evaluation_and_references.md)と[現在地](phase3_current_state.md#phase5-status)を併読する。[Step1の実装範囲](#phase5-step1-profile)と、[Step2の場の照会](#phase5-step2-query)を区別する。[Step2機能受入れ](phase3_current_state.md#phase5-step2-acceptance)時の実装はImplement2＋Fix2。科学側が方式生成・fit・場の比較と追加照会を所有し、通常Fは原属性の観察・選択・元値照会・保存復元を担う。

## 1. 四層とデータの正本

1. **原本**　元CSV/VTK/VTU等とrun設定・単位・所有/ghost・境界・ID仕様。上書きしない。位置だけの一致で重複粒子を消さない。
2. **科学package**　型付き原属性、Gaussian幾何・係数、時間モデル、対応表、条件/導出と評価への参照。数値研究が読む正本。元値を係数の割戻しで作らない。研究設定と数値結果は科学版へ結び、観察に使う設定・画像とは別に保持する。
3. **観察package**　選択された時刻区間と属性に必要なGPUデータ、選択用row/ID対応、照会用索引。科学packageの版を参照する再生成可能な派生。SPH特有のsolverコードをブラウザへ持ち込まない。
4. **設定と観察結果**　既存viewer-settingsと実提示保存/画像出力の責務を継承。設定は将来の操作条件、保存は実提示の再現。入力の科学意味を表示設定で上書きしない。

科学表現、格納形式、観察package、Viewer設定・保存はそれぞれ版を持つ。既存のviewer-settings v1/v2、F save-v1～v6、export-v1～v3の解釈を維持する。科学用の設定、実提示保存、別寸法出力には[専用の版](../../reports/webgpu-4dgs-viewer/phase5/step1/step1-design2/step1-design2-report.md#L215-L230)を設け、旧保存の復元直後の像を新設定で書き換えない。

<a id="phase5-formats"></a>
## 2. 形式の選択と適用範囲

| 方式 | 適する点 | 負担・不適合 | 本設計の位置 |
|---|---|---|---|
| SPL4 v2＋現JSONL/binary | 旧成果・readerが存在 | 試行用途、科学意味・時変群・多属性の正式契約不足。表示と科学を一本のSPL4へ押し込めない | 旧入力adapter/参照 |
| JSON manifest＋型付き配列 | ブラウザ配信・必要列/区間読込み、既存binary資産に近い | 型/shape/版/意味を自前契約にする責任、ファイル数/共有管理 | 観察packageに採用 |
| HDF5＋外側manifest | groups/datasets/typed data/attributesで科学データを整理できる | 新依存・readerが必要。ブラウザに直接読ませればWASM等の負担。HDF5だけで科学意味は決まらない | 新しい科学archiveに採用 |
| Zarr | 型付き多次元配列とチャンク、格納/codecを明示できる | 小ファイル/codec/配信・移植の設計が必要。ragged群の意味は自前契約 | 分散/選択読みに実需があれば代替 |
| VTK XML等 | 元科学データとの交換、型付き属性 | Gaussian時間モデル・群・係数の意味は別途必要。Viewer専用layoutとは一致しない | 入出力/外部比較adapter |

新しい科学archiveには**HDF5と外部manifest**を、観察用には**JSON manifestと型付きバイナリ配列（typed arrays）**を使う。旧SPL4やViewer保存JSONへ科学用64bit IDや原精度の属性本体を詰め込まない。複数属性・時間係数・可変長の対応/索引を型付きで研究利用し、ブラウザ依存を増やさず部分読取りするためである。性能優位の実証に基づく決定ではない。

単一巨大ファイルへ全実験を詰めない。dataset版・時間ブロック単位の不変archiveをmanifestで結ぶ。ファイル内の配列/索引構造・ブロックサイズは必要アクセスと実規模から決める。

Step1では旧保存物を版付きで参照するprofileを使い、阿蘇の原値・対応を再利用する。0の既存基底、50の新規基底、比較専用の旧50を出力別に識別する。全件移行を先行条件にせず、Step2以降の新しい多属性・時間・統合archiveにHDF5を適用する。[観察派生](../../reports/webgpu-4dgs-viewer/phase5/step1/step1-design2/step1-design2-report.md#L159-L181)には科学表現・case・辞書・時間表・行対応の版と、必要な列・照会ページの索引を持たせる。

<a id="phase5-step1-profile"></a>
### Step1で使用した版と対応

2026-12-26 JSTの[機能受入れ](phase3_current_state.md#phase5-step1-acceptance)は、次の阿蘇参照版を対象とした。旧保存物と原本は不変。新しい科学archiveのHDF5化は後続分に適用する。

| 所有先 | 版と参照関係 |
|---|---|
| [入力の意味](../science/aso.json)・[科学表現](../../reports/webgpu-4dgs-viewer/phase5/step1/step1-implement1/archive/representation.json) | `aso-case-v1` と `aso-reference/1.0`。監査済み旧Sの原字句・binary64値・Initial IDの文字列と辞書slotを元行に結ぶ。旧Uの0は参照、50はSから生成して閉じた後で旧50と比較。新旧50の内容が一致しても生成経路・版は別に残す |
| [観察版](../../reports/webgpu-4dgs-viewer/phase5/step1/step1-implement1/view/manifest.json)・[登録処理](../util/viewer-server.mjs#L43) | `aso-observation-v1` はcase・表現・意味・辞書・時間表と、出力別のファイル・基底・行対応を参照。`aso-registration-v1` の登録簿から配信するファイルを決める。[通常ページ](../README.md#aso-observation)で「阿蘇を観察」に切り替える。観察manifestの配信先は `/science/aso/manifest.json` |
| [表示列と原値ページ](../science/publish.py#L39) | 表示座標はfloat32の3成分、選択列はfloat32と状態語。圧力、速度X・Y・Zは別列。列は最大32,768行単位。行対応は `identity-source-row-v1`。照会では `aso-pages-v1` の索引から `aso-row-v1` の該当ページ（最大256行）を読み、元値・字句・状態を返す |

[元行の照会](../demo/js/phase35_f/observation.js#L104)では、`sourceKey` は出力ラベル・ファイル・対象種別・0起点行、`sKey` はdataset・出力番号文字列・元ファイル名・0起点行。外側の版参照と併せて解釈する。例えばInitial ID 21871は出力0の行21870と50の行22907に現れる。辞書slot、観測番号、出力ごとの描画行を区別し、同じ番号だけから通時的な同一性を認定しない。

ライブラリ導入条件や実アクセスに問題が見つかった場合は、同じ論理契約の型付き列形式と必要な読取単位だけを比較して変更を判断する。HDF5/Zarr/独自列の三方式を恒久並行維持する計画ではない。

科学packageをHDF5にしても、表示はmanifest＋typed payloadを読む設計とし、通常描画のためのPython常駐serviceや毎回のHDF5全変換を必須にしない。

### Step2の科学archiveと受渡し

[Step2 Implement1](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-implement1/step2-implement1-report.md#L21-L39)で、阿蘇の[出力50](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-implement1/data/50/archive.json)と[出力0](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-implement1/data/0/archive.json)にHDF5科学archiveと外部manifestを作成した。原属性・幾何・混合成分・符号付き係数・元行への対応を収め、case・fit・評価結果に結ぶ。元行、観測ID、混合成分番号を区別し、整数精度を保つ。原本とStep1の参照版・保存物は変更しない。

[Design1の配置と依存](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-design1/step2-design1-report.md#L134-L171)・[仕様例](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-design1/step2-design1-schema-example.json)と、[隔離環境への導入実績](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-implement1/step2-implement1-report.md#L18-L19)を区別する。h5py 3.13.0・NumPy 2.2.6を専用Python 3.12に導入し、[生成・評価費用](phase5_evaluation_and_references.md#phase5-step2-results)を記録した。ブラウザは観察用のJSON manifestと型付き配列・元値ページ・索引を使う。HDF5 readerや全評価ログを起動に要求しない。

形式比較の出典は[HDF5 data model](https://support.hdfgroup.org/documentation/hdf5/latest/_intro_h_d_f5.html)、[Zarr core](https://zarr-specs.readthedocs.io/en/latest/v3/core/index.html)、[VTK XML](https://docs.vtk.org/en/latest/vtk_file_formats/vtkxml_file_format.html)。2026-12-23の相談役調査に基づく。HDF5のgroups/datasets/types/attributes、Zarrの型付き配列/チャンク、VTKの型付きDataArrayを確認した範囲で比較した。ライブラリ版・codec・依存ライセンスは当該版に結ぶ。

## 3. 科学packageの論理契約

以下はデータの意味を定める。データセット名やAPI名は詳細設計に委ねる。

| 内容 | 必要な情報 |
|---|---|
| 識別・由来 | dataset/representation版、原本参照、source schema、solver/runと既知/未確認の根拠、producer/設定/依存、変換日時ではなく内容版の対応 |
| 座標・次元 | 空間次元、軸/右左手、単位/無次元尺度、原座標から表示座標への変換。ベクトルと共分散を各変換規則で扱う |
| 時間 | 元出力ラベル・順序、記録されたstep・時刻欄、計算刻み、出力間隔、相対起点・絶対時刻、区間・欠測、モデル評価時刻と操作時計の区別 |
| 原記録・粒子 | 入力版・run・出力・分割・元ファイル・対象種別・元行、元値と型/単位/validity、分類・所有/ghost。番号欄があれば役割・名前空間・付替え/再利用規則を添える |
| 科学Gaussian | 表現ID、中心μ、対称正定値共分散Σ、基底の正規化/支持・切断規約、物理属性ごとの符号付き係数b、時間モデルと活動区間 |
| 物理属性 | scalar/vector/tensorの区分、成分順、物理単位、原値A、導出式/再構成対象、量の基準、欠測/無効。圧力の絶対/ゲージや速度の座標系等は根拠を記す |
| 対応 | 原粒子↔Gaussian↔時間/群の関係。混合一対多、統合多対一、時変membership、split/merge/出生消滅と不在理由 |
| 評価 | 評価ケース、固定した寄与粒子集合P・評価点集合Q・領域・時刻、参照方法、誤差/適用範囲、評価版への参照。表示の前提条件にはしない |

原値の整数型と入力数値精度を保持する。float32原値をfloat64へ拡張しても元精度が上がったとは言わない。科学係数/参照演算は原則float64を基準とし、実データや計算方式により精度を定義する。GPU用float32等への変換は派生の精度として別記する。数値の意味に必要な欠測/無効情報を0へ変換しない。
2Dの科学場を扱う場合は面積重み・2D核・単位を維持する。3D画面へ配置するための厚みを物理的体積や科学共分散へ無断で加えない。原次元と表示埋込みの意味を別に宣言する。
int64/uint64や不透明文字列のIDは型と値を保ち、JSONを通る大整数は十進文字列等で渡す。元の番号がfloat32なら元型・生bitsまたは字句を保つ。整数化で失われた桁は戻らない。値域・丸め・衝突を確認できるまで一意性を仮定せず、丸め破損が実際にあったとも断定しない。

<a id="phase5-metadata"></a>
### 条件の由来と利用可能な範囲

原本の記録と解釈を分け、データセット・run・出力・rank・列・有効区間など実際に根拠の及ぶ範囲ごとに、次の三状態を記録する。データ全体に一つの判定を与えない。

- **提供済み**　原ファイルの宣言、設定、提供者資料等の参照先と適用範囲を結ぶ。宣言が当該runに対応するかも区別する。
- **明示仮定**　方法評価のために選んだ値・式・理由・適用範囲をcaseに残す。元ラン条件が未提供である事実も残す。
- **未提供**　未確定の項目と、そのために制限される操作・結論を示す。原値の欠測・無効・数値ゼロとは独立に扱う。

この三状態とは別に、caseから次の根拠をたどれるようにする。資料本文や照会履歴を各フレームで照合しない。

| 区別 | 記録する内容 |
|---|---|
| 説明・実観測 | 資料版、日付、節・表・訂正対象、全文/部分/本文未読を記録する。手元の宣言・値、旧監査、標本と全件の範囲を分ける |
| 対象への適用 | 収録版・run、出力区間、分割、対象種別、列・成分と対応根拠を結ぶ。確定・候補・未対応・矛盾を区別。同一対象への訂正は旧記録を残して採用し、別runへ転用しない |
| 問い合わせ | 送信した論点、部分回答と残回答、提供予定・受領確認を別記。資料との対応が分からないだけの項目を回答待ちにしない |

[保存済みの調査範囲](../../reports/webgpu-4dgs-viewer/phase5/source-survey/utatsu-backup-survey1/asai-mail-review1-report.md#L103-L114)は18会話245通、[歌津の記録](../../reports/webgpu-4dgs-viewer/phase5/source-survey/utatsu-backup-survey1/utatsu-backup-survey1-report.md#L20-L52)は596ヘッダーと12ファイル各5行の属性標本等。Bunny・砂時計のPDF二件は抽出できた本文と表まで、Fortran添付は存在確認までで本文未読。資料の記述、特定ファイルへの適用、全出力の確認は別に扱う。

[2026年12月10日の照会](../../reports/webgpu-4dgs-viewer/phase5/source-survey/utatsu-backup-survey1/asai-mail-review1-report.md#L95-L99)は主に既存カルマン渦と今後の出力・計算条件が対象。通しID、出力可能な物理量・属性、核・平滑化長、質量・密度、壁・自由表面補正を照会済み。[11日の部分回答](../../reports/webgpu-4dgs-viewer/phase5/step1/step1-design2/step1-design2-report.md#L21-L28)で具体的な内容が確認できない項目は回答待ち。カルマン渦では番号付替え・未保存の可能性と学生への確認が伝えられた。さらに、阿蘇からの試行、別例題の初期番号付き再計算・共有予定が伝えられた。別例題の受領は未確認。[照会の範囲](../../reports/webgpu-4dgs-viewer/phase5-overall-design2/phase5-overall-design2-advisor-policy.md#L48-L58)を旧utatsuや阿蘇の各runへ広げない。例えば旧阿蘇の核・絶対時刻や表面欄の対応は、個別照会の裏付けがない不足項目である。

| 項目 | 根拠が一部でも使える情報 | 不足によって制限する範囲 |
|---|---|---|
| 属性・単位・座標・次元 | 阿蘇の圧力Pa・速度m/sの列宣言、カルマン渦の符号付き成分など。元座標系で表示し出力・原行と値を照会する | 座標尺度や基準の不明な量の物理換算、異なる系での絶対比較。属性単位から座標単位を類推しない |
| 出力順・時刻 | 元ラベルと順序で移動・再生できる。間隔と出力規則が分かる区間では相対経過時間を使える | 原点が不明なら絶対時刻。経過時間も不明なら物理速度での再生や単位時間当たりの導出。仮定した時間軸にはその旨を記す |
| ID・所有・ghost | 出力と原ファイル・rank・行で元値へ戻る。観測IDがあれば観測上の対応とgapを示す | 永久IDによる同一粒子の断定、重複除去、所有者を確定した寄与集計。行順や同位置だけで決めない |
| 核・支持・境界・重み | 明示した次元・寄与集合・重み・核・正規化・境界に対し同じ位置と時刻で方法を比較する | 必要な条件が裏付けられるまで元solverの場の再現・物理忠実性を認定しない。仮の重みを実体積と呼ばない |

表示に必要な型や対応が読める範囲で表示・原記録照会を行う。対応がない機能の不足を明示し、他の属性や独立した評価を妨げない。[評価の扱い](phase5_evaluation_and_references.md#phase5-evidence)を参照。

### 条件が後日提供されたとき

原本・旧metadata・case・表現・評価と観察保存は不変にする。照会の進捗だけなら記録を追記する。適用する根拠が変われば、資料版・対象・変更項目・旧版への参照を新metadataとcaseに記録する。[更新範囲](../../reports/webgpu-4dgs-viewer/phase5/step1/step1-design2/step1-design2-report.md#L231-L241)に従い、数値が同じでも意味の変わる表現・派生・評価は新版として参照し、不変の配列を共有できる。

- 絶対原点だけの判明なら時間表・ラベル・絶対時刻に依存する評価を更新し、根拠の変わらない相対差・静的場は再利用する。間隔の変更なら時間モデル、移流、時間微分や再生条件も見直す。
- 番号の役割や再利用の判明なら対応・軌跡・群と時間評価を、所有や分類が寄与集合を変えるなら場と総量も見直す。核・重み・境界の変更は参照場と依存する形状・係数・評価へ反映する。再計算された別runは別入力版とする。
- 進行中の提示・保存親へ新版を差し込まない。保存当時の解釈で復元し、旧条件付き結果を遡って元run忠実性の証明にしない。

<a id="phase5-fields"></a>
## 4. 物理値、再構成係数、表示値の区別

[run別の属性辞書](../../reports/webgpu-4dgs-viewer/phase5/step1/step1-design2/step1-design2-report.md#L59-L80)に原列名、型、点/セル・流体/壁等の対象、成分順、単位と基準、分類、欠損符号と根拠を持つ。原欄の不存在、行の欠測・無効、真の零、数値演算での零化、表示丸めを分ける。Paだけでは絶対圧かゲージ圧か決まらず、粒子径・数値密度だけでは質量・体積・平滑化長を確定できない。

- 2014年の歌津直下・rigidflowの標本は第4属性がNbmat。rigidflowではZ速度の出力漏れが説明されている。仮に表示で0を補っても、物理的なVz=0や2次元場の証拠にしない。圧力や有効成分を残し、3成分速度・方向等の結論を制限する。5500・hinanbiruの標本の第4属性はvel(z)。速度単位も対象runに結ぶ。
- [提供者の訂正](../../reports/webgpu-4dgs-viewer/phase5/source-survey/utatsu-backup-survey1/asai-mail-review1-report.md#L37-L52)による当該5500・hinanbiruの0は構造物・境界、5は水。rigidflowでは1～5が壁・橋脚・橋桁、6が水。2015年の分散版utatsu5500_rigidでは水が4。直下や阿蘇へ写さず、点とセルも接続の根拠なしに同じ行として扱わない。
- [Bunny・砂時計01～03の表](../../reports/webgpu-4dgs-viewer/phase5/source-survey/utatsu-backup-survey1/asai-mail-review1-report.md#L64-L80)では流体に初回stepのInitial ID（Int32）がある。壁は別仕様。04への継承範囲や手元の版との対応は未確定。

元属性A_i、体積/重みV_i、単位積分Gaussian G_i、再構成係数b_i^Aを区別する。申請書の基準は `A_G(x,t) = Σ_i b_i^A(t) G_i(x,t)`。正規化・次元・切断を変える場合は係数の意味も対応付ける。元SPHの補正/正規化を根拠なしに追加しない。

例えば無補正の基準では同じ寄与集合で `A_W(x,t) = Σ_i V_i(t) A_i(t) W_i(x,t)` と比較する。V_i、核W_iや支持域が仮定ならその比較は条件付きであり、b_i^Aの意味は選んだ基底と近似法に従う。
圧力や速度成分は符号を持つ。係数をalphaへ流用しない。幾何の統合重みを符号付き圧力から無条件に作らない。物理場の数値評価はGaussian基底和を対象とし、alpha合成画素を物理場と呼ばない。
集約値は平均、体積重み平均、総和等の定義と母集団を明示する。集約値から元粒子の分布を復元できるとはしない。原値照会と集約値照会と指定位置の再構成場の照会を別の結果として返す。
速度のノルムは「成分を再構成してからノルム」と「速さをスカラーとして再構成」で異なる。どちらを表示/評価するかを記録する。渦度の元保存値と再構成速度からの微分も区別する。物理保存則がない量の積分一致を保存則達成としない。

### Step2で比べる値

圧力と速度XYZについて、同じ出力・位置・元粒子集合の参照場 `A_W` と近似場 `A_G` を評価する。符号付き残差は `A_G − A_W`。速度の残差は成分ごとに差を取ったベクトルで、その大きさと二つの速さの差を区別する。混合では一つの元粒子に対応する各成分の寄与を足す。元粒子の値 `A_i` はその位置でも再構成場と一致するとは限らない。

位置・座標系、次元、単位・基準、重み、核・支持、所有/ghost、境界と補正を出力に対応するcaseに結ぶ。2Dの面積重みを表示用の厚みで3Dの体積に変えない。上の無補正式を使う仮定と、根拠のあるrun固有の正規化や補正を行うcaseを分ける。[方式比較](phase5_evaluation_and_references.md#phase5-step2-scope)の基準は科学側の倍精度計算とし、表示用の型変換や画素合成は別に扱う。

## 5. ID・時間表現・群の関係

- 原記録キーは収録版・runの区分・出力・分割（必要ならrank）・元ファイル版と相対名・対象種別・元行で一意にする。run未特定なら収録集合で区別し、物理runは理由付き未確定とする。番号のない入力も元記録から照会できる。元行の未観測、観察版の収録外、照会ページの欠落は別の結果として返す。旧阿蘇の必須slotを共通要件にせず、仮の恒久IDを発行しない。
- 初期番号、現在番号、rank内番号、ファイル内の点・セル番号を役割別に保持する。材料や表面は分類。描画rowは当該観察版の行対応から、Gaussian・群は表現版の対応から元記録へ戻す。[付替えと訂正の記録](../../reports/webgpu-4dgs-viewer/phase5/source-survey/utatsu-backup-survey1/asai-mail-review1-report.md#L17-L35)にはrankごとの1開始や、同じ欄が通常版では単精度の初期番号、並列版では現在番号だった例がある。
- 番号一致による観測対応と、所有・移管・非再利用等に根拠のある物理的同一性を区別する。再使用時はinstance/epochを分ける。推定対応は手法・区間・不確かさとともに別に保持する。曖昧な候補から一行を決め打ちしない。
- 活動区間、観測欠測、物理消滅、画面外、表示選別落ちは異なる。未観測区間を前値や0で自動補完しない。モデルが補間する場合はモデル評価値として返す。
- 一粒子を複数Gaussianで近似する場合、全基底の係数と元粒子の対応を持つ。Gaussian row数を粒子数と報告しない。
- 統合群は群IDと版/区間を持ち、構成員/重みを参照できる。split/mergeに親子関係を付け、同一IDの意味を黙って入れ替えない。時変の群構成は差分/区間で保存可能だが復元規約を明示する。
- 時空間Gaussianを採る場合、時間軸尺度・4D正規化と3D条件付き基底/時間重み/物理係数の関係を定義する。外観SHの時間変化を物理属性の時間変化の代用品にしない。

<a id="phase5-output-time"></a>
### 出力表と時間の扱い

元の出力ラベル・順序、観察版の添字、step・時刻欄の生値と型、solver刻み、出力間隔、物理時刻の基準・有効区間、再生時計を別々に記録する。[時間の説明と適用範囲](../../reports/webgpu-4dgs-viewer/phase5/source-survey/utatsu-backup-survey1/asai-mail-review1-report.md#L40-L52)に従い、歌津の全596ヘッダーに共通の0.1は生値を残す。当時の形式にはdummyとの説明があり、物理時刻や間隔に採用しない。

- 間隔と出力番号の差が間隔数を表す根拠があれば、基準出力からの経過時間を使う。絶対原点が不明でもこの差は残す。2014年の5500なら049→051は0.05秒の2間隔、hinanbiruなら009→011は0.02秒の2間隔で、010は欠番。30 fpsの表示や計算step数から別の物理時刻を補わない。
- 不等間隔は明示時刻または裏付けのある区間差を使い、未知の区間で相対軸を分ける。欠番中に直前の像を残すなら、その観測ラベルと欠番を示す。順送りは維持し、未知区間を物理送りでまたがない。
- 初回阿蘇は観察添字0・1が元の順序0・50に対応する。間の出力は観察版の収録外。秒換算せず出力順で扱い、操作時計の倍率と観測時刻を混同しない。[出力表の詳細](../../reports/webgpu-4dgs-viewer/phase5/step1/step1-design2/step1-design2-report.md#L107-L124)を参照。

## 6. 表示の意味と研究者の操作

通常の観察では、物理量/成分、時刻・再生、色範囲/凡例、不透明度、視点・選択、描画負荷を操作する。入力の核、単位、原点/座標変換、ID意味、solver条件、科学近似法はcase/設定ファイルに置き、通常GUIへ全部並べない。
科学属性のカラーコンターは、視点に依存しない値→伝達関数→色を基本とする。高彩度を出すためにSH次数を増やす設計にはしない。画像再構成入力のSH機能は現Viewerの規約として保ち、科学データへSH0や高次SHを一律に要求しない。
色は有限の範囲/発散色/連続色・単位・clamp・欠測色を記録する。視点依存照明やトーン処理が物理量の解釈を変える場合は科学表示では無効を既定にし、補助的外観と区別する。alpha重なり後の画素から値を逆算できる凡例とは説明しない。 [過去の負圧0表示・明度1.3・透明域](../../reports/webgpu-4dgs-viewer/phase5/source-survey/utatsu-backup-survey1/asai-mail-review1-report.md#L78-L80)も表示変換に限る。原値・場の寄与集合・物理的な重要候補の定義は変えない。
[Step2の3D像](viewer_real_device_validation.md#viewer-phase5-step2)は原属性を色に写したsplatの合成である。再構成物理場の体積可視化、統合粒子の属性表示、指定位置のW・Gとは区別する。画面から元記録を選び、その出力の元行番号を得る。番号の事前入力は不要。元行や画素色から時刻を越えた物理粒子の同一性を導かない。

## 7. 読込み、選択、照会、保存の契約

観察packageは必要な区間・属性をCPU/workerで取得しGPUへ渡す。公開manifestの版・サイズ・型・範囲等、読み込み安全に必要な解釈を行い、物理精度判定・全原本照合・追加のcode identity完全一致を起動の前提にしない。
Step1は配信済みの観察版から必要な列と、照会時に対象ページ・索引を読む。原記録の照会、番号による検索、指定位置での場の評価を区別する。旧CLIの全件検算や資料回答待ちをクリック・通常描画に入れず、Step2では点・線の場評価をオフライン科学処理が担う。
[Step1の選択](../../reports/webgpu-4dgs-viewer/phase5/step1/step1-design2/step1-design2-report.md#L183-L190)は、色と同時に書く番号面から、その画素で最後に有効な色を書いた行を得る。最大寄与や唯一の物理粒子とは解釈しない。実提示、凡例、行対応、番号面を同時に確定し、同じ条件でも別世代の遅着応答を採用しない。番号面が使えないときも可能な色表示・行指定の照会を残す。
通常保存は押下時の実提示面と条件、別寸法出力はパネルを開いた親と子の再投影・出力に結ぶ。科学・観察・資料適用・時間表・辞書・行対応の各版、実出力と観測/補間、相対起点・経過時間・絶対時刻または未確定理由、属性・単位・TF・集約、カメラ・実効選別、照会参照と未完状態を残す。希望条件や後着の照会結果で書き換えず、画像とJSONを独立に残す。
同じ観察版で実効条件の停止初像を復元し、次回設定とは分ける。元値ページだけがあれば派生からの照会と示す。ページ欠落時も可能な画像操作は残し、観察本体がなければ保存済み画像や条件を確認できる範囲を示す。同名の新版や画素からの逆算で代替しない。

<a id="phase5-science-save"></a>
### 阿蘇観察版での保存と復元

| [科学用JSONの版](../demo/js/phase35_f/science_state.js#L140) | ファイルが表す状態 |
|---|---|
| `science-settings-v1` | 次に操作する出力・属性・色域・負荷等の設定。単独の設定JSONは実提示や画像の証拠を含まない |
| `science-save-v1` | 押下時に実際に提示した世代の条件と原寸面。選択の対象・世代と、その時点での照会状態を保持する。JSONとPNGは同じ保存名の組で扱う |
| `science-export-v1` | パネルを開いた時点の親の表示条件・選択と、指定寸法に再投影した子の原寸面。子は未提示で、後続画面の属性や選択へ置き換えない |

[Step1 Fix1](../../reports/webgpu-4dgs-viewer/phase5/step1/step1-fix1/step1-fix1-report.md#L7-L12)では、再投影値と保存語がともに零のときだけ符号差を許し、非零は語単位で一致を求める。検証した元の投影44語を復元初像の描画に渡す。初像は停止して元の実効条件と寸法を保つ。過去の選択・照会未完・不足は履歴に残し、現在の選択や新しい応答と区別する。元値ページの再取得を初像の前提にしない。`next` は次の明示操作に使う。独立照合は[保存reader](../science/read_saved.py#L66)と[実機証拠](viewer_real_device_validation.md#viewer-phase5-step1)を参照。

<a id="phase5-step2-query"></a>
### Step2の研究設定・結果と観察への受渡し

[Design2](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-design2/step2-design2-report.md)に沿い、[Implement2](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-implement2/step2-implement2-report.md)では[科学側の照会](../science/spatial_query.py)と通常の観察を分けた。[通常配信の変更](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-implement2/step2-implement2-incremental.diff)で、実験パネルと照会・Worker・データ取得・計算の5依存（`field_panel`、`field_query`、`field_worker`、`field_data`、`field_math`）および場の配信を退役した。`field_state` は旧保存の互換処理に残した。従来の版と原本は観察や研究の再現に使う。

| 記録 | 残す意味と利用先 |
|---|---|
| 研究設定 | 入力・表現・caseの版、出力、座標系と評価位置・線の標本、仮定、方式・fit、属性、寄与集合と参照条件。表示の色域・不透明度・間引きで変えない |
| 研究結果 | 同じ位置ごとの参照場W、近似場G、符号付き差G−W、単位と根拠、未確定・欠測・未評価の理由、元記録や設定への参照。粒子を特定できる場合だけ原値を添える。速度成分、ベクトル差の大きさ、速さの差を区別する |
| 観察用派生 | 必要な列と対応表を発行する。結果を渡す場合は生成済みの範囲を示し、出力・場所・物理量・何と比較したかを先に読めるようにする。色を使う場合は両場を共通の色域で、差を零中心など目的に応じた色域で表し、零と欠測を区別する |
| Viewer設定と結果 | 設定は次の操作用。結果は実提示または固定した親に由来する画像とその時点の条件。必要な研究結果を版・位置・元記録で参照し、研究記録全体は複製しない |

未計算の位置はオフラインでの追加照会として扱う。近くの標本や画面の画素から値や奥行きを補わない。対応する原粒子がない点でも場の評価と原値の有無を分ける。物理時刻が不明なら出力ラベルと順序を保ち、元runの条件やIDの通時的な同一性を推定で補わない。

旧版の要求時Workerは[Design1当時の方式](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-design1/step2-design1-report.md#L173-L265)で、ブラウザでの再計算を後続の必須条件にしない。[追補](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-design1/step2-design1-addendum.md#L7-L47)の零寄与は、原値・係数・状態・版から要求全成分の加数が厳密に零と分かる行・核成分だけで指数演算を省けるという意味である。科学集合Pの全元行、Wの幾何支持、D1の方向推定を保つ。

#### 既存結果を調べる場合と追加評価する場合

[研究席のコマンド例](../README.md#phase5-offline-queries)の `DATA` はImplement1の `data`、`PY` は同じ作業先の隔離Pythonを指す。表だけの読取りには標準ライブラリを使える。原値付き照会と追加評価には既存のHDF5環境を使う。

- `show --data "$DATA" --label 50 --group main` は既存の集計と評価標本番号、`--group line` は保存順の代表線を読む。出力0の対照は `--label 0 --group zero`。位置指定は群、標本番号 `--id`、0始まりの元行 `--row`、原座標 `--xyz X Y Z` のいずれか一つ。原座標はbinary64の3語で一致を取り、`--raw` は元行との対応がある標本に原値を添える。該当位置なし、群の未評価、原値の対応なし、表自体の欠落を区別する。
- `evaluate --data "$DATA" --request "$REQUEST" --out "$OUT"` は明示した追加評価だけを新規先に書く。[点の設定](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-implement2/numerical-final/I1.json)は `{"label":"50","condition":"A0","method":"I1","quantity":"pressure","point":{"row":417118}}`。[線の設定](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-implement2/numerical-final/D1.json)では `point` を `line` に替え、`a` と `b` の両端、両端込みの `count`（9・17・33）を指定する。位置ごとに `row` か `xyz` の一方を使う。出力ラベルは文字列の0または50、方式はI1・M2・M3・D1の一つ、量は `pressure` または `velocity`。原座標だけの点や線の内点には元粒子を割り当てない。
- `input.json` は入力原文、`request.json` は版・仮定・確定位置を含む設定、`points.json` は点ごとの場と差。既存選点と追加点の参照を分け、fitや主比較へ上書きしない。最後の [`result.json`](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-implement2/numerical-final/I1/result.json) が揃った追加結果を `show --result "$OUT/result.json"` で再表示する。

<a id="phase5-step2-save"></a>
### 科学用v1・v2保存の継承

[現行の保存と読込み](../demo/js/phase35_f/field_state.js#L118-L193)と[独立読戻し](../science/read_field_saved.py#L217-L280)に従い、上記のv1を引き続きその版で読む。v2は `image` に対応するv1文書を保持する。照会の状態・設定・履歴参照を伴わない場合のv1も維持する。

- **次操作**　`science-settings-v2` は観察設定と次回の照会設定 `nextQuery` を持つ。実提示や計算済みの証拠には使わず、読込みだけで照会を実行しない。
- **通常保存**　`science-save-v2` は押下時の実提示と照会状態を固定する。入力・科学版・出力・属性・位置・方式、照会発生時と保存時の所有世代、取得済みの値・参照先や未完状態をその時点で保つ。遅着で上書きしない。
- **別寸法出力**　`science-export-v2` はパネルを開いた時点の親と照会、未提示の子の再投影を区別する。子の出力指示時に次回設定が変わっていても親の結果を置換しない。[V1の実例](viewer_real_device_validation.md#viewer-phase5-step2)を参照。
- **復元初像**　同じ観察版で元の実効条件・寸法と検証済みの投影44語を用い、停止初像を復元する。当時の `query`、先行する `historyRef`、休止中の `nextQuery` と現在の選択を分ける。次希望の適用、場の再計算や元値の再取得を待たない。照会・希望・参照の一部が欠けても、その枝の不明を示し、独立に読める画像を保つ。
- **再保存と原本保管**　[通常版の再保存](../demo/js/phase35_f/science.js#L267-L355)では新規の場照会は `none`。`historyRef` が指すのは復元に使った直前のv2画像記録一つで、版・セッション・保存番号と通常表示／固定親の別でたどる。子の親はパネルを開いた時点で固定し、出力指示時の次希望と分ける。[V3の参照鎖](viewer_real_device_validation.md#viewer-phase5-step2)のように、元と途中の各JSON・対応PNG、必要な科学版・観察版を保管する。欠けた履歴を再保存JSONや画素から補わない。

観察・選択の応答は入力版と提示世代に結び、取消・場面変更後の遅着で上書きしない。保存に必要な面は完了まで保持し、所有者の使用が終わればCPU配列とGPU資源を解放する。過去の照会を表示するために旧GPU資源を保持しない。

## 8. 移行・容量・解放

旧SPL4/試行science bundleから意味が確定した項目だけをadapterで読む。未確認のphysical time/ID semantics/kernelを埋めず、新packageへ「旧条件付き」の由来を持たせる。旧保存物は変更しない。schema major/minorの意味、必須/任意属性、未知の入力に対する能力表示、移行元を記録する。
検証状態は外部評価記録として持ち、原packageの履歴を後から書き換えない。公開単位を閉じた不変データにし、部分書出しと公開manifestを区別する。hash等は入出力・版管理のために取得し、各frameで全データを再照合しない。
容量報告は原本、科学表現、対応/索引、観察派生、評価結果を分け、自己完結配布と原本外部参照の二つの総量を示す。同系列の時間区間・属性切替では新しい像・凡例・対応を一緒に提示する。別入力への交換では旧操作を閉じ、提出済み処理を回収して旧資源を退役する。画面保存はコピー先へ所有を移す一方、別寸法出力は親入力・実効条件を取消/使用完了まで保持する。科学packageを全時刻常駐させることは要求しない。

### 資源量の見積り単位

科学保存量は「原属性＋Gaussian形状/物理係数＋時間係数＋対応表/索引＋metadata」とする。各配列は要素数×型byte幅で見積り、圧縮後だけを示さない。混合ではGaussian数が元粒子数を上回る場合、統合では対応表が表現本体より大きくなる場合も含める。
GPU常駐量は「現在の時間区間の幾何/時間係数＋選択属性＋row参照＋投影/整列/合成作業領域＋提示/保存/出力面」。属性数K・元粒子数N・Gaussian数G・時間区間数Tを別に扱い、N×全属性×全時刻を既定にしない。
切替時のpeakは旧区間＋準備中の新区間＋転送/解析一時領域＋保存保持であり、定常時の1場面分だけで見積らない。詳細設計は現rendererの実buffer/面とこの内訳を対応付ける。形式選択だけで速度/容量改善を保証しない。
[Step1の配置と費用](../../reports/webgpu-4dgs-viewer/phase5/step1/step1-design2/step1-design2-report.md#L192-L213)は、幾何と選択列を分け、表と親出力の参照・提出済み処理の終端を守る。入力枠の空き待ちで親の出力や取消を塞がない。旧共同設計の約348.8 MBは4成分一括の旧試算。今回の選択列・番号面を含む試算ともに実測上限ではない。番号面の書込み帯域、操作応答、大規模入力の実害は未測定。資料や全IDをGPU常駐させず、選択用の読戻しは要求時に限る。

## 9. 配置の参照先と後続の詳細設計

Step1の実装は[参照版](#phase5-step1-profile)と[保存契約](#phase5-science-save)、配列・索引・配信・選択の設計根拠は[Step1 Design2 §§7–9](../../reports/webgpu-4dgs-viewer/phase5/step1/step1-design2/step1-design2-report.md#L159-L241)を参照する。API引数、HDF5/codec/libraryの版等はSEが必要な範囲で具体化し、性能は実装後の認可範囲で測る。本書の意味を変えない局所判断を追加のユーザー承認事項にしない。新たな科学仮説や時間意味の変更は全体計画へ戻す。

[SE原報§6–7](../../reports/webgpu-4dgs-viewer/phase5-overall-design1/phase5-overall-design1-se-feasibility.md)、[追補§3・5](../../reports/webgpu-4dgs-viewer/phase5-overall-design1/phase5-overall-design1-se-feasibility-addendum.md)を参照。HDF5の物理配置・列索引は一時刻一属性、単一ID履歴、群構成員の各操作から決める。チャンク化だけで空間/ID索引を代用しない。
