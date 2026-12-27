# Viewer実機検証設計

2026-12-27 JST。Phase5の[Step1の実績](#viewer-phase5-step1)と[Step2の版別実績](#viewer-phase5-step2)は当該版の確認範囲を示す。§1〜6.1と§7・8はViewer共通の検証方法で、個別Phaseの参照はそのPhaseに限る。Phase 3.5 Step1では、[選定前の実機比較](#viewer-step1-comparison)と[選定後の初回・正式三評価](#viewer-step1-selected)を分ける。§6.2・6.3はFix10固定版に限る。[§6.5](#viewer-step2-migration)はStep2の移行確認、[§6.6](#viewer-step3-full)はStep3の版別実績と[Step4の確認範囲と結果](#viewer-step4-scope)を扱う。実施順序は主計画§7の[Step1](phase3_5_webgpu_redesign_plan.md#phase35-step1-pdca)・[Step2](phase3_5_webgpu_redesign_plan.md#phase35-step2-sequence)、試行結果と使用済みの枠は[現在地§29](phase3_current_state.md#phase35-validation-status)を参照する。

## 1. 目的

実利用に対応するブラウザ・物理GPUで、描画、視点・時刻の操作、再生、同世代保存、性能、資源管理を確かめる。客観的な取得・照合を委任できるようにし、定型作業の負担を減らす。Phase 3.5での評価目的・順序と移行後の完了条件は[主計画](phase3_5_webgpu_redesign_plan.md)を適用する。

## 2. 担当と認可

[Viewer規則](governance/viewer-rules-ja.md)と[GOV-ROLE-05](../../4dgs-development-governance/00_GOVERNANCE_AND_ROLE_BOUNDARIES_JA.md#gov-role-05)に沿って、対象の採用設定と実機認可を確認する。実行時には実際の版・入力・条件・担当・系列を認可に対応付け、認可原本と使用済み印を保全する。

Phase 3.5での担当・一括認可と追加取得の扱いは[Phase規則](governance/phase35-rules-ja.md#phase35-delegation)、実績と範囲は[最終受入れの記録](phase3_current_state.md#phase35-final-acceptance)を参照する。[Phase 3.5の終了処理](governance/phase35-rules-ja.md#phase35-closeout)を越えて担当・取得枠を自動継承しない。使用済み認可は再利用できず、以下の方法の記載は試行の開始を認可しない。

## 3. 実行環境

専用ブラウザで実行し、既存プロファイル・タブを保護する。対象版・入力、実ブラウザの版、実際の描画に使ったGPUDevice・adapter・有効機能、driver等を評価目的に応じて確認し、同じ実行に結び付ける。物理GPUの使用を確認できなければ実GPUとしての判定は保留する。既存処理・依存を優先し、特定の自動化ライブラリを製品の必須依存にしない。

<a id="viewer-validation-responsibilities"></a>
## 4. 評価分担

| 確認項目 | 担当側の確認 | ユーザー確認 |
| --- | --- | --- |
| 初回表示・正しさ | 実WGSL・pipeline・GPUエラー、初回提示、数値・画像・要求と提示世代、JSON／PNGの独立照合 | 必要時に初回表示を目視し、画像の自然さ、ちらつき、違和感を確認 |
| 構成改善・性能 | 同条件で転送・CPU／GPU同期、提示・応答の時間、仕事量と資源管理を照合 | 実測結果が研究上の利用条件を満たすか判断 |
| 通常利用・同世代保存 | camera操作、再生、停止、seekを所定の系列で行い、実効設定、提示時刻・提示世代、応答、保存整合と資源回収を照合 | 自分で操作し、操作感、応答、研究上の有用性を確認 |
| Phase受入れ | 根拠となる原本・判定を提示 | 相談役のレビューと本人確認を踏まえ、ユーザーのみが最終受入れを決定 |

評価条件と判定は該当の認可・設計に従う。見た目と研究適合性は自動評価を補助として本人が確認する。

[役割表と実機委任](../../4dgs-development-governance/00_GOVERNANCE_AND_ROLE_BOUNDARIES_JA.md#gov-role-05)に従い、操作で確かめられる機能と案内の正しさは担当側で確認する。VS Code担当は配信・所有、機能の実操作、原本保全、独立照合と原因調査を担う。相談役は範囲と分担を定め、案内を実画面と突き合わせて結果をレビューする。相談役自身の操作も認可範囲に明記する。未実施・不成立・欠測は担当側に残し、本人の確認項目に移さない。

## 5. 可視性・フォーカスと取得状態

- 準備中のタブ切替、フォーカス移動、最小化だけで失敗と判定しない。取得開始時に表示状態と環境条件を確認する。
- 計測中の可視性・環境・負荷の逸脱は事前の評価契約に従い、当該系列と原本を保全する。
- 取得確定後のフォーカス移動だけで確定結果や保存資格を失効させない。独立して成立する証拠の適用範囲を明記し、拒否済みの系列は当時の判定を保持する。

これは評価の方針であり、現行実装での状態遷移と保存資格は対象版の証拠で確認する。

## 6. 証拠と失敗時の扱い

<a id="viewer-evidence-first"></a>
### 6.1 取得と事後判定

**目的に沿って取得し、届いたものを先に残す。** 版・入力・担当・環境を試行に結び、通常動作とその出力から確認する。残る問いに必要な事実を選び、認可内で安全に取れる原本を異常・途中片も含めて個別に保全する。全履歴や中間画像を常時生成する必要はない。拒否・欠測でも、独立に取れる記録を先の検査で失わない。撮影失敗、黒、上下反転、遮蔽、配置端数、混色、表示文言、標識や画像の差は後で判定する。読めた矛盾は反証、読めない箇所は不明。進行を許しても合格条件は変えない。

**未準備と失敗を区別する。** 初回の未ロード通知や一部の準備完了だけで可否を決めない。対象資源・必要な処理と要求を結び、対象外通知、準備の進行、実発行、打切り理由をそれぞれ残す。同じ要求内で許された準備の進行と、消費済み操作の再発行を区別する。提示用描画だけ、初期値と同じ引数だけでは対象の描画を証明できない。命令の記録がない場合は観測の有無も確認する。[V20・V21の例](phase3_current_state.md#phase35-v20-v21)

**次の操作が何に依存するかを確認する。** 認可・対象版と出所・実機・制御・所有・期限・書込み安全・外部送信防止のいずれかを失った場合や確認できない場合は、影響する新規操作を止める。共通の危険なら関連系列も止め、安全にできる保全と自分の資源の終了を図る。再試行・再読込・別枠への振替はしない。別の独立系列は、その取得も認可済みで、前の資源との競合がなく出力保護・共通経路・次の機器条件等が確認できる場合に限り進める。単独方式の不成立、前の画像不一致、解析例外、終了値や終了時観測の一部欠測だけで一律に決めない。[Design8のレビュー§2・3](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design8/step1-design8-advisor-result-review.md)

**追加ページの通知は発生時点と既発行処理に結び付けて記録する。** 操作先は最初に固定したページ・主frame・文書に限る。通知やページ数だけでは、元対象の喪失も安全も決められない。個別認可の対象・回数の上限と隔離を守り、元対象が有効なら操作と安全な原本回収を続ける。追加側への操作や全ページの調査、通知の解除待ちは行わない。元ページに帰属する既発行分の安全な受領・保全は、新しい操作を発行できるかどうかと分けて扱う。1ページでも元文書が交代すれば、その文書に依存する操作を止める。同じURLやボタンの復帰だけでは元対象と判断しない。

**決着を待つのは次の処理と競合する範囲に限る。** 同じ入力列の次のマウス操作や、同じ保存物への追加回収は未決の処理に重ねない。撮影・照合の成功、記録ファイルや別の保存物の書込み完了を通常操作の前提にしない。書込み先の保護を失うなど実害があれば、影響する処理を止め、既受領分を保全する。[旧接続の調査](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-investigation6/step1-investigation6-advisor-result-review.md)・[依存の見直し](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design30/step1-design30-advisor-result-review.md)

**保存と履歴の依存を分ける。** 保存対象が不明なら通常保存を控える。明確な未発行や決着済みの失敗でも、操作権限と対象の記録が保たれた範囲で画像・履歴を独立に回収する。保存の成功や後の共有資格を履歴取得の前提にしない。受信した片の読戻しと、完全な組の収集・判定を分ける。

**受信と永続化を分ける。** 受信確認は不変のバイトを引き取った時点を指す。書込みの実長・失敗、同期とcloseの決着は別に残す。受信済みの原本を決着まで保持し、入力や通常保存を全体ハッシュ、再読込み、組立、永続化完了へ従属させない。所有終了に新しい操作の許可や通知の解除を求めない。終了へ移った後は新規操作を行わず、既発行分の決着と所有資源の解放を追う。

**方式比較で残すもの。** [主計画§4](phase3_5_webgpu_redesign_plan.md#phase35-options)の各方式について、要求と実効入力、実際に選ばれた描画経路、処理件数、取得できた終端と時計、実画面・原寸画像・通常保存の別を記録する。1枚だけの像でも対象・条件・欠測とともに残す。GPU時刻が読めなくても対応する入力からどの時点まで測れたかを示す。撮影や計測が結果に及ぼす影響を記録する。起動不能、描画差、原本の不足、比較不能を区別し、他方式の独立した取得を一律に止めない。

**後で照合する。** 安全に続けられる独立の取得を終えてから、受領・永続化の事実、帰属と比較可否、実際の制御障害、所有資源の終了を分けて報告する。終了値だけで原本の有効性や残留の有無を決めない。解放を確認できたもの、残留を確認したもの、観測欠落や矛盾で未確認のものを区別する。既存の保存器・collector・独立readerを利用し、各段階で期待値、実値、最初の差と未到達を示す。製品・検証処理・環境・設計のどこまで説明できるか、確度と対処案を示す。実行中の喪失と意図した資源破棄の通知は、発生段階・理由・終了応答・所有の記録から区別する。[CEXの実環境契約](../../4dgs-development-governance/20_VSCODE_CODEX_EXECUTION_CONTRACT_JA.md#cex-run-04)

<a id="viewer-step1-direct"></a>
### 6.2 Fix10固定版の初回系列で使う前提

**§6.2・6.3はFix10固定版のdirect系列に限る履歴。** [V19の経緯](phase3_current_state.md#phase35-v19)と当時の操作・内部照合、§6.3の原本契約を残す。新たな実行枠を与えない。比較版や[現行F](#viewer-step1-selected)にこの操作列、層・帯・検査語、4原本や既存readerへの適合を課さない。

[Design17 §4〜6](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design17/step1-design17-report.md#L46)・[レビュー](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design17/step1-design17-advisor-result-review.md)・[Fix10](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-fix10/step1-fix10-advisor-result-review.md)に従い、[Design3 §4](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design3/step1-design3-advisor-pdca-policy.md#L66)・[Design16](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design16/step1-design16-advisor-result-review.md)・[Implement10の親処理](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-implement10/connect.py#L975)・[V18後の提案](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation18/step1-validation18-report.md#L66)と[当時のレビュー](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation18/step1-validation18-advisor-result-review.md)のうち、**G0画面の合格を開始・再描画に要求する部分と、G1画面だけの矛盾で保存を止める部分**を置き換える。旧版・当時の停止と判定、画面上の対象・時刻・世代と内部確定の一致を求める評価は維持する。V18向けの座標丸めや字形補正を新たな合格条件にしない。

対象はFix9を維持した明示評価入口 `#phase35-eval` のdirect、GPU計時OFF、`phase35-direct` run 1。採用B、初期view04、停止16.60秒、黒、SH0/0、stride 8、上限30,000、scale 0.5、640×360→1280×720 nearest。評価履歴の費用・撮影の影響があり、純通常 `#phase35` や旧Fix13停止Q0・18.89秒の性能は評価しない。[主計画§7](phase3_5_webgpu_redesign_plan.md#phase35-step1-pdca)

[親](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-fix10/connect.py#L944)は専用配信・ページ・端末・使用GPUと原本の帰属を確認し、応答ごとに次の操作を一つ選ぶ。[子](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-fix10/edge.cjs#L652)は同一文書・可視性・device・対象UI・直前の状態を再検査する。端末・使用GPUの必須照合と、撮影画像の内容検査を区別する。操作ごとの発行、対象への実着、呼出し復帰、処理・書込み決着を区別する。画面上の文字やクリック通知だけでは成功を認めない。

| 時点 | 次にできる操作と依存関係 |
| --- | --- |
| 初回G0 | 記録開始前の初期要求。終端、状態、撮影前後、画面を可能な限り残す。内部で現G0を確認できればStartを一度。拒否・別要求・失効・不明なら開始せず、再描画や保存で補わない |
| Start後 | 同じ記録の開始と現G0の安定を確かめ、停止したまま同条件のRedrawを一度。開始不明や実着不明なら新たに押さない |
| 再描画G1 | 新要求の終端・状態・画面を残す。現G1の確定が直前にも有効で未コピー、保存可能ならSaveを一度。**画面だけ旧世代でも現G1を保存**し、不一致を残す。**内部が旧面・拒否・別要求・失効・不明なら保存しない**。G0や再描画で代替しない |
| 記録終了 | 同一記録が開始済みで未終了、先行操作が決着し制御・帰属が保たれ、処理待ち・書込み中がなく直前の状態も安定していればFinishを一度。G1拒否・保存未発行が明確な場合や、保存失敗でも再び保存可能になり決着が確認できた場合は履歴を回収できる。クリックの成否不明、保存中・決着不明、別文書や制御喪失では押さない |

各世代の撮影は最大1枚。固定候補の先行接続なし・候補照会一度、段階別の上限と全体期限を守る。期限後は撮影・操作・転送・収集を新たに始めず、到着済みの原本保全と所有終了を優先する。[開始処理](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-fix10/bundle/delivery/js/phase35_evaluation.js#L54)は固定版の同期的な状態変更で、内部変数を外から直接読めない。初期状態・名称・上限、正しい一度の発行と実着・復帰、例外や介入がなく安定した状態から開始を推定し、後で `beginAt`、名称、提出前要求・履歴行で裏付ける。終了の再発行は既存記録を再出力し得るため行わない。

**この2要求の内部照合**（[要求と遷移](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-fix10/evidence.py#L246)・[終端16語](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-fix10/evidence.py#L136)）。各時点の完全な状態で判定し、複数時点から都合のよい欄をつなぎ合わせない。

- schedulerの最新・完了、操作の完了、確定frame、要求IDと終端を結ぶ。初期化→停止再描画で異なるID、sequence・世代・epochは1→2、scene・deviceは同じ、bindingはepoch以外同じ。G1にはG0の終端も残る。停止・idle、余分な要求・保留・取消・previewなし。直前に要求やカウンタが変われば画面欠測だけとは扱わない。
- 実camera・投影、時刻のf32値、品質・寸法、texture識別と終端64 bytesを照合する。K＝406,113、0≤V≤K、A＝min(V,30,000)、0≤R≤A×115×8、8帯、全K処理、発行・被覆参照ともR、異常0。既往のV・A・Rとの差は記録する。検査語は各要求のRありでG0が340、G1が681、R＝0なら各84、169。空の整合だけで対象像の合格にはしない。
- direct終端本体の不足、観測との矛盾、製品エラーは依存操作を止める。同じ起源のイベントだけが欠けても、本体・現確定・制御が完全なら欠測を残して進める。独立した二つのGPU証明には数えない。

<a id="viewer-step1-evidence"></a>
### 6.3 Fix10固定版の受信原本と独立照合

対象は§6.2の固定版。個々の証拠が読めても系列の成立には次の条件を要する。

- **専用先での保全。** [撮影と前後の状態](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-fix10/edge.cjs#L750)、操作列、端末・GPU、通知・失敗・時刻、受信したファイルを試行別・通知別に残す。通知だけ、部分転送、破損を区別する。自試行の遅着や重複も別に残す。出所不明の通知は記録し、危険なパスには書かない。先行エラー時も[所有終了と遅着・残存の照合](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-fix10/connect.py#L1049)を試みる。所有不明の処理を終了せず、未決着を記録する。
- **出力の区別。** `phase35-direct-run1-phase35-` に続く通常保存の `native.png`・`record.json` と、明示評価でFinishが追加する `expected.json`・`series.json` が4原本。端末・実使用device・配信版の実測と認可参照から別に作る `session.json`、外部観測、G0／G1の画面PNGはこの4件に含めない。
- **共有・収集。** [親の条件](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-fix10/connect.py#L1107)と[原本検査](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-fix10/evidence.py#L424)に従う。期限内で制御・所有終了・書込み決着、操作列と現G1、外部記録・実測sessionの帰属を確認する。自試行のSave 2件→Finish 2件の通知・出所・名前・順序・転送完了、各非空実体の同一性、混入・重複・衝突なしを全て確認してから排他的に複製する。個別複製のため途中失敗時は一部が残り得る。再照合できた完全な組だけをcollectorへ渡す。通知4件でも転送未完の片があれば共有しない。完送した内容の誤りは独立に検出する。
- **事後の判定。** [ローカルの個別読戻し](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-fix10/evidence.py#L617)は共有・収集の成否と分け、読める各片を評価する。G0は開始前のため履歴行に含めず、初回要求・終端・画面と `firstConfirmed` を照合する。G1は提出前要求、履歴行、確定記録、画面、実コピー元、保存原本の世代・実効条件・時刻を突き合わせる。保持1・選択2と検査語、同じtextureの物理添字1（原点0,0,1、範囲640×360×1、行間隔2,560 bytes）を[実コピー記録](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-fix10/bundle/delivery/js/phase35_backend.js#L150)と照合する。画面の露出域と標識、UI下も含む原寸PNG全域・alpha、履歴・保存・独立readerの成否を相互に代用しない。

[保存済みオフライン対照](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-fix10/offline/loop-02/results.json)では、画面だけ旧世代の `stale` は4件を取得して画面差が残り、内部拒否の `rejected` は保存0・履歴2件、`busy` はFinishなし。`partial` の7 bytesは専用先に残り、`wrong-z` はreader成功とコピー層の反証が両立した。いずれも実機での取得実績には数えない。

<a id="viewer-step1-comparison"></a>
### Phase 3.5 Step1 Design25・V22の選定前比較（保存した比較仕様）

[主計画§4の固定混合（F）と互換合成（C）](phase3_5_webgpu_redesign_plan.md#phase35-options)を採用Bの[通常品質](phase3_5_webgpu_redesign_plan.md#phase35-evaluation)で比べる。[Design25詳細設計§4〜6](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design25/step1-design25-report.md)に沿う比較方法である。[V22の実績と限界](phase3_current_state.md#phase35-v22)を参照する。本節は実行枠や新たな合否基準を定めない。V22は実施済みで、現方針はFを選定した。以下の比較仕様と旧対公開抑止は当時の比較版に属し、新通常経路へ継承しない。

#### 断面比較で原寸・動き・後段の費用を調べる

- 初期view04と同条件の新要求、時刻だけ・視点だけの変化と復帰、旧Fix13停止Q0、近接自由姿勢、操作中の予定した隣接断面を区別する。各断面で同じdevice・queue上に整列済みGPU列を一度作り、不変のまま片側ずつ使う。共通の前段番号・実bindingと、方式・巡・順番・出力世代を別に追う。両側の最終利用まで列を保持し、出力面は独立に初期化・退避する。断面の出力に通常保存の資格はない。
- 再生成時は入力版、実効時刻・姿勢・投影・品質、上限前後の元行とK・V・A、有効な全キー・添字と参照先の投影語・矩形、間接引数を型・長さ・順序込みで照合する。同一性が不明ならその対を保留する。独立小場面と条件が対応する旧参照も使い、両側に共通する誤りを調べる。
- 原寸全面でRGB差の分布と位置、背景、αと正規化を確認する。対応する隣接断面で各側の変化を追い、薄い構造、遮蔽境界とちらつきを見る。実画面の可視域・倍率・UI重畳は別に扱う。必要なら同じ順位と画素で寄与・打切り・丸めの最初の差を追う。
- 温間の主区間は前段完成後の各方式固有の準備開始から、原寸面の最終書込みを含む提出のqueue完了・復帰まで。初期化、命令記録、提出、必須検査、Fの中間面変換、Cの表構築・列挙を含める。共通前段の生成費は一度だけ別掲し、共通の選択・提示と終端待ちも分ける。断面用の途中待ちを通常追従へ持ち込まない。

#### 操作比較で入力から同世代保存までを調べる

- 同じ物理GPUと環境で開始状態をそろえ、各側が独立に4D評価から提示まで処理する。別セッションでは実使用deviceを各回に対応付け、セッションをまたぐオブジェクトの同一性は求めない。姿勢・注視点・操作と相対時刻、再生起点・速度を記録した一つの入力列を使う。描画の返却を待って再生時計を遅らせたり、先行側の通過列を他方に与えたりしない。
- 代表と近接で再生中の回転・ズーム、停止確定、最後の時刻選択・確定、同世代保存を追う。予定・到着・採取・要求化・置換・取消・提出・未提示を残す。GPU選択と対応するqueue完了が確認できる世代について、採取から提示完了までの時間と予定からの遅れを分け、提示間隔・両端の空白と入力の古さを示す。実際の置換と提示世代の差は結果に含める。時刻・姿勢・品質の異なる画像を差し引かない。
- 停止・最後の選択から各確定、保存開始から正しい対の生成までを分ける。確定世代と実選択面、コピー元、保存ID、JSON・独立復号PNG、公開・各受信の決着と資源回収を結ぶ。保存中の世代交代は旧対の公開抑止と描画継続を確認し、重ならなければ未確認とする。

#### 順序・観測・欠測の扱い

両比較でF→CとC→Fを組み、同じ手順と回数で温める。直前の試行の負荷・資源を残さず、初見・再訪・温間を分ける。§3・§5の環境・可視性と各回の順序を残す。両側の軽い履歴で計時し、詳細コピー・撮影・GPU時刻等は別の回に記録する。詳細回の証拠を別の軽い計時回へ転用しない。通常保存の費用は操作比較に含める。異なる時計の絶対値を引かず、CPU待ちと重なるGPU区間を足さない。原値と対ごとの差、追従の回別分布、ピーク資源と欠測を示す。

[§6.1](#viewer-evidence-first)に従い、片側の未準備、黒、画素差や欠測があっても、もう一方や履歴など安全に取れる原本を先に保全する。共有device喪失ならその列は再使用しない。未確認世代を公開しない。事後に独立照合し、条件差・観測干渉や裏付けの不足が影響する比較を保留する。正式Q0の許容差を取得停止に使わない。[方式判断](phase3_5_webgpu_redesign_plan.md#phase35-options)と次の評価を分ける。

<a id="viewer-step1-selected"></a>
### 6.4 Phase 3.5 Step1　通常Fの確認と正式評価

[Design28・Implement14とV23・V24の結果](phase3_current_state.md#phase35-f-results)を基準にする。V22の比較版や§6.2・6.3の条件を現行Fへ移さない。[Design29 v2](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design29/step1-design29-advisor-result-review.md)に基づく[V25](phase3_current_state.md#phase35-v25)の後、[Design30のレビュー訂正](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design30/step1-design30-advisor-result-review.md)を反映した[Implement16](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-implement16/step1-implement16-advisor-result-review.md)をV26の最小確認に使った。V27の正式計時とV28の本人操作を分ける。各実行は終了し、残枠はない。[本人受入れと証拠](phase3_current_state.md#phase35-accepted)

#### 通常動作から始める

[主計画§2.1](phase3_5_webgpu_redesign_plan.md#phase35-observation)に従う。通常Fは参照画像、collector、独立readerなしで開き、操作・停止・保存できる。本人は通常画面と通常出力を使う。自動で最小確認する場合は[隔離した起動部](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design29/step1-design29-report-v2.md#L53)で通常Fの起動返り値を受け、通常JSを変えずに元の文書・場面・表示と終了を結ぶ。起動完了、初提示、実画面への露出は別に確認する。操作列の事実、要所の実状態、保存付近の画面、通常のJSON・PNG、エラーと終了を残す。入力ごとの表示完了待ちや全API記録、観測用GPU読戻しは加えない。撮影や自動化の負担は残り、無観測の性能や正式Cの全世代を示せない。

#### 入力順序と全体の停止

- [送出と依存の扱い](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design29/step1-design29-report-v2.md#L83)に沿い、元の予定、実送出、元呼出しの決着、ページへの実着、描画要求の採取、表示公開を別の出来事として扱う。hostとページの時計を分け、観測できた範囲で対応を取る。応答だけで実着を推定せず、位置合わせや押下だけなら描画要求がなくてもよい。
- 従来のブラウザ経由のマウス入力（trusted）と順序を保つ。予定時刻は送出の目安と遅れの記録に使い、行別に失効させない。前の実送出から予定間隔を保ち、元Promiseが決着してから次のマウス操作を扱う。待ち終了で取消とみなさず、未決を追い越さない。再送、一斉送出、合成イベントでの補完をしない。
- 対象面、座標、押下・解放、捕捉と残時間から依存を判断する。押下が届かなければ従属するドラッグを控える。移動の一部欠測だけなら、操作可能な後続まで捨てない。未発行・未決・未着・採取なし・置換を区別する。
- 再生開始時に全体の停止機会を確保し、個々の遅れで延長しない。停止と応答が競合したら新規ジェスチャを先に閉じ、マウス応答待ちの外で同じ元文書・場面が再生中のときだけ一度停止する。停止後に残りの列を送らない。再生・停止の未着が後から状態を反転し得る間は従属操作を保留する。停止を確認できれば、撮影・計時判定を待たず最後の時刻選択へ進める。
- 停止でページ内の編集が終わっても、押下やwheelが遅着し得る。停止・選択・保存をまたいで既発行分の決着と実状態を追う。予定との差は残し、実際の採取と公開で事後に評価する。

#### 保存する対と回収の寿命

[押下の扱い](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design29/step1-design29-report-v2.md#L112)では、最終選択が表示に反映される機会を取り、押す時点で同じ文書・機器・場面の実表示面と状態を確保する。実面がない場合は押さず、照合が終わっていないだけなら独立に進める。予定との一致、将来の遅着不在、全転送の決着を押下条件にしない。通常UIで保存できるpreviewと正式Cの確定像を区別し、確定面限定なら代用しない。上書き前にコピーを発行し、保持した画素と状態から後続世代に進んでも対を完成させる。資源は最後の利用まで保護する。観測用のGPU退避面は必要なコピーの完了とCPU側の独立したバイト確保で解放可能にし、外部転送の完了まで占有しない。

**最小確認の撮影は代替を含め最大1回。** 通常保存を先に発行し、応答や受領の完了を待たずに保存付近の画面（`final`）を撮る。発行箇所まで進めなかった場合だけ、通常操作を終えた後、所有終了へ移る前の画面（`reached`）を代わりに撮る。暖機直後・停止直後の撮影を省くため、その時点の実露出はこの方法では分からない。入力途中の撮影、撮影のための追加停止・待機・再試行は行わない。

元対象を安全に撮れる期限内なら、`playing` が真・不明でも、前後の状態が一部欠けても画像を残す。状態照会の失敗だけで対象喪失とは決めない。世代差も記録し、撮影前後の文書・表示世代・可視面・UIと押下時の実面の対応から、取得後に比較可否を判断する。停止の確認は時刻選択や通常保存に必要であり、画像を残す条件にはしない。

**通常JSON・PNGを各1件受領すれば追加回収ゼロ。** 最小確認で生成Blobまで二重に取得しない。欠けた側の[既存リンクの利用](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design29/step1-design29-report-v2.md#L121)は、別途許可があり、元文書と同じ押下の生成物を特定できる期限内に限る。生成中や同じ側の転送・書込み未決には重ねず、直前に遅着とリンクの有効性を確認して不足側ごと最大1回。反対側の同期や記録ファイルの書込み待ちを理由に見送らない。再描画・再保存や内容差による取り直しはしない。遅着と途中片も別番号で残し、経路不明を通常受領に数えない。

**回収と終了。** 同じNodeで受信物を非同期に書き込み、操作への負担も評価する。回収期限または閉鎖開始で新たな撮影・リンク操作・転送開始を止める。元ページを必要とする処理と、手元のバイトの書込み・同期・closeを分け、後者の結果を記録してから記録ファイルを閉じる。期限内に決着しなければ未決を残す。Viewerと専用ブラウザの終了、待受・処理・書込みの残件、親による終了後の観測を個別に照合する。PIDだけの一致と同じプロセスの残留を区別する。[§6.1](#viewer-evidence-first)に従い、出力や所有資源の競合を避ける。

#### 初回系列と正式評価で使う証拠

**初回系列（V23で実施済み）。** [通常品質](phase3_5_webgpu_redesign_plan.md#phase35-evaluation)の初期view04・停止16.60秒で初回表示、同条件の新要求、表示面からの保存を取得する。全件注視点を初回画像の前提へ戻さない。実入力・状態とGPU処理・選択面・コピー元を記録し、原寸・実画面・JSON／PNGを先に保全して後で照合する。内部世代の不明や不一致は取得できた画面等と分けて報告する。初回は性能評価外で結果レビューを経る。次の認可の単位・系列・上限は別途定める。

**正式三評価。** [主計画§5](phase3_5_webgpu_redesign_plan.md#phase35-evaluation)の条件で、認可範囲の取得後に判定する。

- **正しさ。** 元行、時間評価・投影、選別・整列、Fの全層混合、原寸・画面・保存を独立に調べる。旧Q0の最大1階調条件は旧式互換性として残し、Fは同式の独立参照で検算する。予定表との差、実入力同士の差、画像・保存の一致を分ける。検算やPNG再復号は公開後の研究処理である。
- **構成改善。** 入力を開いてから初提示・操作可能・最初の操作までを計り、取得・解釈・属性抽出・転送・GPU準備の並行を分ける。旧Fix13停止Q0は18.89秒・同姿勢・同品質とし、定常転送・発行・GPU処理・待ちと入力から提示を比べる。旧監査を新通常起動へ戻して公平性を作らない。観測費用、初見・再訪・温間を分け、重なる時間を足さない。
- **実用性と保存。** 代表・近接で採取・置換・GPU処理・提示、再生・停止・最後の時刻選択・保存を結ぶ。表示面を確保した保存は新世代への進行後も完了させ、コピー元と状態の一致、描画継続、資源回収を確かめる。対象未確保やdevice lossを通常の世代進行と混同しない。JSON・PNGの帰属と復号は事後に確認する。

[正式計時と独立照合](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design29/step1-design29-report-v2.md#L177)では、検証用に隔離した版に次の記録を必要に応じて加える。

- **提示間隔と古さ。** 要求の採取・置換、実効時刻・姿勢・品質、実提出と仕事量、対応するqueue完了、公開した世代と面を小さな記録で結ぶ。準備や保存の提出はフレームに数えない。場面復元時は同じz順でも別の像へ進み得る。変更通知の有無だけでは決めず、場面・面への書込みと終端、公開直後の表示状態と両面の値、前後の画面から実露出を別に調べる。履歴の欠けた区間を連続標本として補わない。
- **対の生成時間と受領物の同一性。** 通知・受領時刻では生成時間が分からない。押下から両生成までを問うときは保存開始と各生成直後を記録する。生成物と受領物を独立に比べるときは当該生成点で不変バイトを確保する。確保済みでも通常受領の欠測は残し、リンクからの追加回収は行わない。コピー元全域との一致を問うときは実コピーの対象と提出・読戻し、符号化前の画素列を別に確保する。これらの費用も記録する。
- **具体的な差の調査。** 数値・順序や画像の差を切り分ける段階と断面を選び、必要な中間列だけを追加する。入力バイトの同一性を問う場合は原本か不変な版に結ぶ。詳細取得の負担を分け、取得後に独立照合する。

時間目標・画素評価を実行時打切りに使わない。取得を続ける範囲は§6.1と認可による。欠測は示せない結論に残し、別の保存・画面・履歴まで無効化しない。初期画像、操作軸・距離の自然さ、物理量の妥当性を互いの証明へ流用しない。

#### 結果を再利用するときの区別

| 目的と取得版 | その場で残したもの | 事後に判断できる範囲 |
| --- | --- | --- |
| [V26 最小確認](phase3_current_state.md#phase35-v26) | 製品外のI16で操作・要所の状態、通常受領、最終画面1枚と所有終了を記録 | 追加ページ通知があっても元対象で得た保存対と終了を照合できた。UIの変化による画面の保留と、計時履歴のない区間を残す。 |
| [V27 正式C](phase3_current_state.md#phase35-v27) | [I17の隔離計時](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-implement17/step1-implement17-report.md#L32)で採取・置換、提出、queue終端、実選択・公開、押下と両生成を記録。復元場面で提出ごとに件数・間接引数40 Bを退避し、256行単位と端数で回収。後段はGPU内で発行 | ページから記録先への計時列の転送は操作後。観測負担は残る。再生の間隔と古さは対応するqueue完了を確認した実公開まで、停止・選択は各確定まで、保存は遅い方の生成までを同じページ時計で測る。受領物との対応は別に調べる。 |
| [V28 本人確認](phase3_current_state.md#phase35-v28) | 計時・入力監視・自動操作・撮影なしの通常F。外側の待受・利用可能確認、本人の通常保存対、専用資源の終了 | 保存時の姿勢・時刻・実効品質で独立に画像を検算した。本人の所見、画面の完全一致、内部の起動内訳、実GPUの個別処理はそれぞれ証拠の範囲が異なる。 |

V27では全期間のイベントを監査したうえで、再生開始の採取から停止採取前までに採取・公開が収まる世代を使い、各回の隣接間隔・両端の空白・古さを再計算した。提出前置換や失効を提示数に加えない。保存後の移動8件は実状態と新要求への影響を調べた。全期間を数えた[固定判定](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation27/readback.json)の否定と[区間別評価の採用](../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation27/step1-validation27-advisor-result-review.md#L25)は両方残す。件数だけで先頭40件を抜き出したり、入力の差を一般に無視したりしない。

[起動と待ちの調査](phase3_current_state.md#phase35-limits)に従い、外側の準備・初提示と対応する操作を分ける。機器照合と並行する読込みから照合時間を差し引かず、提出戻りから完了通知までをGPU時間や通知遅延の単独値にしない。通常利用は操作と通常出力から確認し、移行後も有効な証拠を生かす。

<a id="viewer-step2-migration"></a>
### 6.5 Phase 3.5 Step2　標準移行の確認範囲

[Design2に基づくImplement2](phase3_current_state.md#phase35-step2)の実装・オフライン回帰と文書のレビュー後、[主計画§7](phase3_5_webgpu_redesign_plan.md#phase35-step2-sequence)に沿って標準入口を確認した。[Validation1の客観確認](../../reports/webgpu-4dgs-viewer/phase35/step2/step2-docsync2/step2-docsync2-user-authorization.md)と[Validation2の本人確認](../../reports/webgpu-4dgs-viewer/phase35/step2/step2-validation2/user-authorization.md)は本人が個別に指示した。それぞれ準備レビュー後に相談役が新規認可を発行し、2026-12-19 JSTに各1系列を実施した。両方とも所有終了・結果レビュー済みで、残枠はない。旧枠を再利用しない。

通常操作と最小限の状態・出力を先に確認する。旧profile、計時接続、collector、取得前の評価を通常利用の条件にしない。

| 確認対象 | 通常操作と事後の判断 |
|---|---|
| 標準起動と場面 | [無指定の標準入口](../README.md#standard-viewer)で採用Bとview04の初提示を確認する。ローカルSPL4とcameraの組へ交換し、採用Bへ明示的に戻る。設定の適用と対応するF保存の復元を区別し、選んだ入力、時刻、姿勢と実効品質の対応を見る |
| 追従・停止・保存・終了 | 再生中に視点を変え、停止・時刻選択を経て表示中の像を保存する。反映待ちでは押下時に見えていた面を基準とする。場面交換・終了時の旧応答、保存の決着と資源の解放を確認できた範囲で記録する |
| 取得と保全 | [§6.1](#viewer-evidence-first)の安全・所有と実操作の依存を守り、通常JSON／PNG、必要な最終画面、エラー、実使用機器・環境・版と操作事実を先に残す。画像・文字列の一致やページ数の判定で後続の独立した取得を止めない。片側の欠測があっても独立に取得できた原本を保全する |
| 事後照合 | 保存名・受領実物、提示世代・面と保存元、JSONの状態と復号画像を突き合わせる。欠測と描画差・時間差を分け、通常出力で決められない内部履歴や実露出時刻を推定で補わない。判定に影響する不足に限って追加観測を検討する |
| 移行の影響 | [Step1の三評価と本人所見](phase3_current_state.md#phase35-accepted)は取得版・条件・限界と組で用い、Fの正しさと旧CUDA互換性を区別する。入口、配信、UI、入力・復元、資源寿命と共有依存の変更を重点にする。旧版の再現は当時版に戻し、旧三評価18枠の一律再実行や廃止機能の新規実GPU試験は求めない |

**移行後の実績。** Validation1で標準起動から再生中の視点操作・停止・時刻選択、V28保存の復元、ローカル入力・採用B復帰と通常保存3対を確認した。復元PNGは旧本人PNGと全バイト一致。Validation2では本人が計時接続なしで利用した。起動時の原寸は640×360。保存対は保存時の自由視点、26.27秒、原寸448×252で照合した。両系列とも追加ページ通知が各1件あり、元の対象で保存を受領して専用資源を解放した。CPU参照との差は観測値にとどめる。

[実効条件、本人所見と独立照合](phase3_current_state.md#phase35-step2-acceptance)を踏まえ、2026-12-20 JSTに本人がStep2の機能を受け入れた。同日、[Step2は完了](phase3_current_state.md#phase35-step2-completion)した。結果の適用範囲は当時の軽量条件に限る。

<a id="viewer-step3-full"></a>
### 6.6 Phase 3.5 Step3の実績とStep4の確認範囲

[Step3 Validation1](phase3_current_state.md#phase35-step3-validation1)はImplement1＋Fix1の標準Fで、採用Bの全点手動表示・視点と時刻の変更・軽量復帰と再生停止・再選択・復元を確認した。全点v2が4対、軽量v1が1対。別モードの証拠として再利用する。1系列使用・残0。

**[改訂Step3 Implement2の機能受入れ](phase3_current_state.md#phase35-step3-acceptance)。** 採用B・研究席のRTX 3080 Ti Laptop GPU・専用Edgeに限り、2026-12-20 JSTに本人が受け入れた。[実装・オフライン回帰](phase3_current_state.md#phase35-step3-implement2)の実入力CPU検算・標準入口の模擬・合成32行のv3保存4対と、次の実機結果を区別する。

| 取得 | 根拠と限界 |
|---|---|
| [Validation2](phase3_current_state.md#phase35-step3-validation2) 自動1系列 | 任意設定と全点・倍率の変更、重複する操作と再生の両終了順、停止・時刻変更、保存中の次操作と場面交換。通常8対、旧v1/v2とv3からの復元3件。UI確認時間には配送や観測間隔を含む |
| [Validation3](phase3_current_state.md#phase35-step3-validation3) 本人1セッション | 計時列・自動操作なし。本人の操作感と、通常保存した全点・原寸の確定像1対を確認。復元操作の履歴、軽量化無効時の性能は不明 |

両方とも所有終了・原本保全済みで残枠0。使用済み認可を流用しない。取得支援は各報告先に保全し、通常起動・操作に接続しない。[改訂Step3は完了済み](phase3_current_state.md#phase35-step3-completion)。

**確認の順序。** [§6.1](#viewer-evidence-first)に従い、標準入口で通常操作を行い、環境・入力と操作事実、提示状態、通常JSON／PNG、必要最小限の時間と画面を先に残す。押下時の実面を採り、前段で見た世代との違いや画素差で独立の取得を止めない。復元元JSONの受領、次の保存で失効するリンク等の実依存を守り、PNG受領や書込み完了を独立の操作・最後の撮影へ持ち込まない。受領、リンク処理、所有終了と欠測を別に記録し、原本保全後に独立照合する。

- [改訂Step3](phase3_5_webgpu_redesign_plan.md#phase35-step3)の共通経路を確認するときは、標準FでBを一度開き、任意整数Stride、有限予算／予算なし、倍率を独立に変更する。設定変更時の入力再取得の有無を確認する。全点を基本に操作と再生を重ね、操作を先に終える場合と再生を先に止める場合で、どの上書きが残るかを追う。両方が終わった時点の姿勢・時刻が基本設定で描かれるかを確かめる。全点の3,248,901行、正当な除外、元行対応と分割をまたぐ大域順序・F合成の判断には実装とオフライン根拠も用いる。
- 「指定」と「提示」を区別し、押下時の世代・実効条件・原寸と改訂Step3当時の通常v3のJSON／PNGを照合する。途中・確定・復元、反映待ち、保存中の次操作・再設定を区別する。既存のv1/v2やv3を復元するときは、まず保存時の像、次の明示操作で基本設定と有効な上書き、再保存では新たに提示した世代を追う。全点指定と倍率1は独立で、軽量像の拡大から原寸1280×720の描画を認定しない。

<a id="viewer-step4-scope"></a>
#### Step4で区別して確認すること

[Design2](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-design2/step4-design2-report.md)に基づく[Step4 Implement1](phase3_current_state.md#phase35-step4-implement1)は[実装・オフライン回帰の相談役レビュー](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-implement1/step4-implement1-advisor-result-review.md)を通過した。[Implement1当時の実機記録](phase3_current_state.md#phase35-step4-validation)を参照。通常操作と最小出力を優先し、取れる原本を先に保全してから独立に照合する。

**既存証拠の範囲。** [最終報告v3](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-implement1/step4-implement1-report-v3.md)と[検証記録v3](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-implement1/step4-implement1-verification-v3.json)で以下を区別する。

- 通常v4の8対と一枚出力の2対は模擬面からのJSON／PNG。旧v3の8対は過去の実機原本を版別に読み戻した。採用Bの3,248,901行の一読取り、係数・間隔1/3/8、低いbinding上限での区間分割と全域順序はCPU・模擬での確認。旧SH2は実係数16行で検算した。空間3次・時間色は人工係数例に限る。
- [独立reader](../tools/read_phase35_f.py)の `ownerMatch` は親子の帰属を確認し、親の投影語のうちレンズ4語（0起算8〜11）を照合する。`projectionMatch` は出力自身の投影を照合する。別途、既存の異寸1920×1080と等寸640×360の2例について、出力の姿勢と親レンズから求めた親の投影が[製品外の照合](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-implement1/logs/recovery-v2-reader.log)で各44語すべて一致した。これは2例に限る。通常復元に親全語の検査を加える案は取り下げた。
- Bの派生係数12列の最大絶対差は約4.863×10⁻⁸で既存許容差内。参照をf32にした比較では条件付き共分散yyに1値差がある。別のfloat64画素参照には2成分で最大1階調の差がある。いずれも下位原因は未確定。ビット一致や実画像への影響は未確認で、許容差や取得停止条件を変えない。

**実機で確認した範囲。** [Validation1 resume1](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-prepare-validation1/step4-validation1-resume1-advisor-result-review.md)で3入力の実描画、通常保存9対・一枚出力2対、通常v4・旧v2の復元、旧SH2の切替を確認した。この系列で見送った別寸法出力の復元・再保存は、[V3・V5の原本照合](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation5/step4-validation5-finish-evidence.json)で確認した。既存証拠の適用範囲を越える入力、実割当の内訳や性能は推定しない。以下は確認観点で、全件の再試行や新たな実機枠を定めない。

<a id="viewer-step4-roles"></a>
**Step4の分担。** [本人依頼と是正方針](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation5/step4-validation5-advisor-policy.md)に従い、[Validation5](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation5/step4-validation5-finish-report.md)では専用Edgeの同一ページで入力権を順に渡した。

1. VS Code担当が既存Playwright接続で採用Bを表示し、resume1の一枚出力JSONを開き、1920×1080の復元像を再描画前に通常保存した。[自動入力を終了](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation5/session/handoff.json)して相談役へ引き渡した。
2. [相談役の実操作](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation5/advisor-ui-observations.json)では、画面合わせで窓に追従し、固定のプルダウンで「入力基準」を選んでも「固定を適用」までは表示寸法が変わらなかった。固定後は窓を縮めても1280×720。内部倍率0.5の通常保存は640×360で、「長辺 1920」の一枚出力後も通常表示は640×360を維持した。「倍率1」で1280×720に戻った。Bの空間SHは入力準拠で無効だった。
3. 相談役はファイル選択画面で操作を止めた。[入力権返却と追補](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation5/handoff-addendum.json)後、VS Code担当はPowerShellからUI Automation・Win32・キー送信を使った。その画面で一枚出力JSONを開き、復元像を通常保存した。続いて「入力規約（次に開く場面）」で「CUDA 真4D」「旧GPU SH2・元中心」を選び、旧入力を開いた。空間SH欄の「入力準拠」→0→2に対し、「入力とカメラ」の実効値は2,0→0,0→2,0。時間色はなし。専用資源の終了後に保存原本を独立照合した。

通常v4の復元と旧SH2の画素比較にはresume1を用いた。今回の旧SH2は画面の表示記録のみ。[実行手段の追補](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation5/step4-validation5-finish-boundary-report.md)の通り、返却後の操作をskyまたは既存Playwrightの実績とは記載しない。[相談役の結果レビュー](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation5/step4-validation5-advisor-result-review.md)では、操作手段の不備を担当の再発防止へ残し、実画面記録と原本から確認できた動作を区別した。使用手段を変えた再実行を新たな機能受入条件にしない。Implement1で不足していた復元・案内の担当確認とレビューは終了した。[V6の起動と本人指摘](phase3_current_state.md#phase35-step4-design3)は新GUIの実績に含めない。

**[Design3](phase3_5_webgpu_redesign_plan.md#phase35-controls)の初期実装はImplement2＋Fix1。** [V7とV8の実機結果](phase3_current_state.md#phase35-step4-implement2)は、表示設定の再利用、通常・別寸法・旧保存の復元と復帰、短い再生・視点操作・停止後保存、条件をそろえたSH0／2比較の適用範囲で使う。 [設計原報](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-design3/step4-design3-report.md)と[優先する追補](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-design3/step4-design3-review1-response.md)が[相談役の結果レビュー](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-design3/step4-design3-advisor-result-review.md)を通過した。以下は既存証拠と突き合わせる確認観点。担当側が実画面で操作の入口と適用結果を確認し、相談役が案内と照合する。配置図やラベルの一致だけでは発見しやすさを判断しない。従来どおり[取得後に原本を照合](#viewer-evidence-first)し、本人には[自由操作での最終確認](#viewer-final-use)だけを依頼する。新たな実行枠・検査・停止条件は設けない。

- **開く・操作する。** 採用Bで寸法の入力なしに視点変更・再生・停止・保存を通せるか。既知入力の単体選択・drop・交換、提供／推定カメラ、静的入力の時間非適用、時間付き入力の時刻、g／h／p、全点と一時軽量化の両終了順、最新条件への復帰を追う。
- **表示を調整する。** [自動と固定](phase3_5_webgpu_redesign_plan.md#phase35-display-size)で、校正・CSS領域・端末密度・構図を分ける。自動・固定とも通常実寸を基準に、操作中・再生中の割合と一時実寸を照合する。窓や密度の変更、比率変更と余白、狭い画面での操作とフォーカスを区別する。V5で見た倍率前の幅・高さはImplement1の操作である。
- **条件を共有する。** [表示設定](phase3_5_webgpu_redesign_plan.md#phase35-settings)を書き出して適用したとき、カメラ・時刻・入力解釈が保たれるか。入力を訂正した場合の出所・変更、場面交換時の引継ぎ範囲と区別する。保存JSONでは端末既定値や別設定・resizeより保存実効像を優先し、旧版の丸め・投影と次の明示操作後の状態を分けて判断する。
- **色を選ぶ。** BのSH0/0と実際に高次係数を持つ入力を分け、宣言・格納・有効・選択、視点依存性と時間色・周期、入力設定・復元で扱う旧CPU色のOFFとSH0の差を確認する。係数を入力に保ち、表示パネルで使える次数や非適用の理由が分かるか。高彩度RGB、黒白・灰・階調、半透明の重なりと背景を例に、復号・合成・表示・PNGの変換を照合する。端末間の絶対測色一致は求めない。
- **二つの出力を区別する。** Implement1は通常v4・出力v1、Implement2＋Fix1は通常v5・出力v2、現行は通常v6・出力v3。[現在像の保存](phase3_5_webgpu_redesign_plan.md#phase35-image-output)は軽量化中も押下世代のJSON／PNGと原寸を照合する。指定サイズの一枚は、再生時の停止案内、出力設定を開いて再生を止める前の実提示、固定した時刻・視点・点選択・形状・色・背景、出力実寸、新規描画の再現情報を対応付ける。設定中の新提示との混同、通常設定の上書き、出力不能だけでの表示停止がないかを確認する。
- **続けて使う。** 旧保存を停止復元して明示操作・交換へ進む。出力の取消、提出済み処理と保持した像の回収、入力・作業領域の共有を確認する。未確認の入力や欠測を成功に含めず、単独の差で無関係な取得を止めない。
- [C1〜C7](phase3_5_webgpu_redesign_plan.md#phase35-completion)に沿い正しさ・構成改善・本人の実用性を分ける。最初の読込み・準備と準備後の操作・停止応答、再取得／転送、[論理量と高水位での再利用](phase3_5_webgpu_redesign_plan.md#phase35-capacity)、実際の割当と解放、軽量条件への影響を区別する。速度差の因果を問う場合だけ入力、時刻、視点、表示条件、観測負担をそろえ一要因を変える。多条件が動く操作時間を単一処理の効果に換算しない。

過去の全評価、§6.4の三評価・旧18枠の再実施や旧CUDA比較を準備の要件にしない。詳細計時や中間GPU資源のコピーを常設せず、通常出力で解けない問いだけ、必要な量と負担を絞って別途観測する。改訂Step3での最大1階調、[模擬の数値差](phase3_current_state.md#phase35-step3-implement2)は新しい許容差や取得停止条件に使わない。全組合せの実機枠を自動で増やさず、全点高FPSを含め新しい閾値は置かない。

<a id="viewer-step4-playback"></a>
#### Step4 Design4　再生の比較と確認範囲

[主計画§9.2](phase3_5_webgpu_redesign_plan.md#phase35-playback)と[復元後の再生](phase3_5_webgpu_redesign_plan.md#phase35-resume-playback)に対して、V7・V8の実績を新しい時計の証明に流用しない。[Implement3のオフライン確認](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-implement3/step4-implement3-advisor-result-review.md)では制御できる時計と既存の模擬描画で、秒／ms／換算不明、区間変更・周回・停止再開、設定適用、通常保存・別寸法出力、旧像の停止復元と次の再生、描画が遅い場合の提示と待機の置換を扱った。

実機比較では各版の準備レビュー・認可範囲に限る。通常の再生・視点操作・停止・保存と最小出力を先に行う。比較には外側で得る必要最小限の経過時間と実提示時刻を用い、取れた原本を保全してから照合する。入力・単位・開始時刻・区間・視点・操作・間隔／上限点数・SH・解像度・一時設定・観測負担をそろえ、次の二つの対を分ける。

| 変えるもの | 取得後の見方 |
|---|---|
| 倍率だけ（上限一定） | 1×と低速・高速で経過時間に対する進み、変更時の連続性、停止中の時間を除いた再開を比較する。区間幅や提示回数で速さが変わっていないかをみる |
| 表示上限だけ（倍率一定） | 自動／30／60fpsで時計の進みを維持し、連続描画の頻度と最後の確定像を分けてみる。30fpsを選ぶと時間まで半速になる場合、途中時刻を大量に再提出する場合は方針に反する |

表示機会・機器負荷による不足と、時計・発行制御の誤りを分ける。提示だけで原因が分からなければ未特定と残す。30／60fpsの常時達成は合否条件にせず、未達・数値差・部分欠測で独立の操作や回収を止めない。常設計時・全フレーム読戻し・同期保存待ちを加えない。

**実績の読み方。** [V10〜V13](phase3_current_state.md#phase35-step4-playback-results)では、再生開始前の選択と確定表示、停止した時刻、保存された実値を分けた。V10の設定v2・停止復元、V11の同一起点での倍率と上限の比較はそれぞれの範囲で使う。クリック後の全選択で比較が成立しても通常Tabの置換は未確認だった。[V12の切分けとFix2後のV13](governance/phase35-failure-cases-ja.md#p35-step4-tab)で旧判断を訂正した。自動API `fill` は未達のまま保全する。

**本人確認と事後照合。** [V14の2組](phase3_current_state.md#phase35-step4-validation14)は通知・閉鎖・原本・コピー、元の保存名、JSONの入力・投影・時刻・書込み・再開条件、PNGの復号寸法を所有終了後に照合した。同じ時刻と自由視点でも、一枚出力の親は通常保存の次の提示だった。通常保存は押下時の面、子は保持した親と子自身の実寸・投影に結ぶ。異なる出力同士や画面との画素一致を要件にせず、記録のない操作を推定しない。

<a id="viewer-final-use"></a>
## 7. 利用者確認

本人には「自由に視点を変え、再生や設定、保存を使ってみてください。分かりにくいところ、見た目や操作感、応答で気づいたことをお知らせください」と案内する。必要な時だけ設定の説明を添える。本人の所見は発言の範囲で残し、[改訂Step3の例](phase3_current_state.md#phase35-step3-validation3)と同様に、個別機能の正しさや未確認事項の合格を推定しない。本人が最終受入れを判断する。

Step4の[本人向け案内](../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation5/user-guide.md)は自由操作に絞った。担当側のレビューを経て、本人の準備ができてから通常画面を開いた。[V9での本人所見](phase3_current_state.md#phase35-step4-design4)は当時のGUIに限る。修正版では[V14の本人所見](phase3_current_state.md#phase35-step4-validation14)と、その後の[Step4機能受入れ](phase3_current_state.md#phase35-step4-acceptance)、さらに[Phase全体の最終受入れ](phase3_current_state.md#phase35-final-acceptance)を区別する。設定・旧保存・時計と上限の照合は担当側が担い、本人には速度の選びやすさ・見た目・操作感だけを尋ねる。指定順の全消化、寸法・画素の合否、ファイル移動、Console、原本照合を依頼しない。以前のready後60分は当時の接続の期限で、製品の制限ではない。本人用は確認終了・中止・専用画面の閉鎖を基本とし、所有終了の手段を起動前に明示する。

## 8. 支援処理と整理

評価用の取得・観測処理は通常経路から分離する。継続利用、参照保全、整理は既存の完了レビューで用途と依存を確認して判断する。一回限りの確認を理由に汎用基盤や恒久機能を増やさない。移行時の最終整理は主計画を参照する。[ADV-REVIEW-03](../../4dgs-development-governance/10_DESKTOP_ADVISOR_COMMAND_DESIGN_RULES_JA.md#adv-review-03)・[主計画§6](phase3_5_webgpu_redesign_plan.md#phase35-cleanup)

<a id="viewer-phase5-step1"></a>
## 9. 統合Phase5 Step1の実機証拠の読み方

[機能受入れ](phase3_current_state.md#phase5-step1-acceptance)の対象はImplement1＋Fix1、固定した阿蘇観察版と研究席の専用Edge。起動時のrendererはRTX 3080 Ti Laptop GPU、WebGPU有効。個別GPU命令の追跡や性能計測は行っていない。以下は当時の結果で、次の実行認可や一律の試験項目にはしない。

| 目的 | 実施内容と証拠 |
|---|---|
| [V1 客観確認](../../reports/webgpu-4dgs-viewer/phase5/step1/step1-validation1/step1-validation1-report.md) | 旧Fの10秒表示・保存、阿蘇の圧力・速度X・範囲・不透明度・視点、0と50の切替・送り・再生・停止、元行指定を確認。1280×720、stride 1、予算なしで831,348行を対象に表示・保存し、画素(640,360)の行540401とInitial ID 516931を元ページで照合した |
| [V1 保存と復元](../../reports/webgpu-4dgs-viewer/phase5/step1/step1-validation1/verification.json) | JSON/PNG 7組と設定JSON 1件、画面9枚。通常640×360と固定親からの960×540を各々復元し、元の投影44語を保持。再保存対でRGBAの差はそれぞれ0/230,400画素、0/518,400画素。子の圧力初像と次希望の速度Xを分離。設定取込みで0から50へ移った。全設定を異値から戻す検査は未実施 |
| [V2 本人確認](../../reports/webgpu-4dgs-viewer/phase5/step1/step1-validation2/finish-report.md) | 通常入口から初期切替後は本人の自由操作。操作感は特に問題なし。自動検査列・入力観測・撮影を加えず、本人の保存だけを受動受領した |
| [V2 独立照合](../../reports/webgpu-4dgs-viewer/phase5/step1/step1-validation2/finish-verification.json) | 出力50の圧力は提示438、速度Xは629。通常保存各1組、計4原本。stride 8、上限30,000、640×360。各組内の通知・確定・保存名・コピー、入力版・提示・保存面、PNG復号と寸法が整合。異なる視点と属性の画像同士は比較していない |

両系列の専用Edge・待受・一時プロファイル・所有プロセスは終了し、未完転送は0件。[V2の相談役レビュー](../../reports/webgpu-4dgs-viewer/phase5/step1/step1-validation2/step1-validation2-advisor-result-review.md)では、V1の復元照合とV2の帰属照合を区別した。V2で実画面との原寸一致や再描画一致を直接確かめたとは扱わない。全行時の高FPS、長時間、ピークメモリ、詳細計時、全設定・全機器は未評価。客観照合を本人へ依頼しない。

<a id="viewer-phase5-step2"></a>
## 10. 統合Phase5 Step2の技術確認と利用判断

**実機で確かめた範囲。** [V1の相談役レビュー](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-prepare-validation1/step2-validation1-advisor-result-review.md#L13-L53)はImplement1＋Fix1の当時の配信、研究席の専用Edge 1系列を対象とする。3D像は原属性splat。方式を切り替えた対象は別欄の点・線の照会で、画面全体が近似場に変わることを検証したものではない。

| 観点 | 保全した結果と限界 |
|---|---|
| 実装間の整合 | 圧力点・速度点・M2圧力9点線・出力0の表示と保存を照合。実Workerと既存独立計算の照合は4位置・WとGの計12値。最大絶対差は圧力約1.16×10⁻¹⁰ Pa、速度成分約2.78×10⁻¹⁷ m/s。線の中間7位置は表と保存の対応まで。科学上の[近似誤差と費用](phase5_evaluation_and_references.md#phase5-step2-results)はオフラインで評価する |
| 通常操作と保存 | D1速度の取得中に視点を変更し、取得中と完了後の保存は同じ要求・画像面に帰属。33点線の途中で出力0へ替えた後の表示・保存に旧値の混入を観測せず。内部の取消完了時刻や全競合は未確認 |
| 親と復元 | 固定親のI1圧力結果を保って960×540を書き出し、次回設定はD1速度。復元対のRGBAは全画素一致。以前の照会は履歴、現在は未発行で自動再計算なし。[保存契約](phase5_scientific_data_contract.md#phase5-step2-save)を参照 |
| 取得と終了 | [V1原報](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-prepare-validation1/step2-validation1-report.md)のJSON/PNG 7組、実画面7枚を含む75ファイルを保全。V1の専用資源は終了。個別GPU処理の計時や性能評価には使わない |

[V2の本人確認準備](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-validation2/preparation-report.md)と[引渡し記録](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-validation2/step2-validation2-handoff-advisor-review.md)は別系列。阿蘇の原属性表示と点Aの初期設定までで、引渡し操作に場の計算を含めていない。本人の評価や受入れをここから推定しない。

**当初の推薦の撤回。** [改訂方針§3](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-design2/step2-design2-advisor-policy.md#L52-L58)により、[V1冒頭](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-prepare-validation1/step2-validation1-advisor-result-review.md#L1-L3)の本人最終確認へ進める推薦は撤回した。技術成果と原本は維持する。[改訂後の完了条件](phase5_research_and_scivis_plan.md#phase5-step2)では、担当側が変更箇所に応じて観察・元値照会、保存世代と旧版復元、参照した結果の帰属を客観確認する。研究計算の再実行や旧GUIの操作列を通常起動・実機取得の必須条件にしない。

### Implement2とFix2の客観確認

| 研究席の実機記録 | 取得・照合できた範囲 |
|---|---|
| [V3原報](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-prepare-validation3/step2-validation3-report.md)・[レビュー](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-prepare-validation3/step2-validation3-advisor-result-review.md) | 通常操作、元行の照会、出力・属性切替、再生要求、旧保存の復元を確認。通常保存3組と別寸法1組のJSON・PNG各4件、画面7枚。旧4番の停止初像は960×540の全RGBAと元の投影44語が一致した |
| V3の親と履歴 | 旧4番の復元像を親に固定し、旧7番表示中に320×180の子を出力した。親の世代・投影と出力時の次希望を区別。回転後の保存から旧7番、旧1番へ[一世代ずつ参照](phase5_scientific_data_contract.md#phase5-step2-save)できた。旧7番の回転前は画面までで、原寸と44語の完全一致は未確認。背景クリックから非背景粒子の選択を新たに実証したとは扱わない |
| [Fix2の差分](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-fix2/incremental.diff)・[V4原報](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-validation4/step2-validation4-report.md)・[レビュー](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-validation4/step2-validation4-advisor-result-review.md) | V3で圧力上下限の末尾が見切れた。両欄のCSS幅を6.4remから14remに広げ、数値・精度・保存仕様を維持。専用Edge、RTX 3080 Ti Laptop GPU、DPR 2.5で標準1030×706と狭幅390×844 CSS px、圧力・速度Xの共通／手動の計8画面で符号・小数点・末尾を確認した |
| V4の通常保存と復元再保存 | 手動圧力のJSON・PNG各2件。実効色域・次希望・投影44語を照合し、640×360の全230,400画素のRGBAとPNGの全バイトが一致した |

両系列とも専用資源の終了を確認した。追加ページ通知やV4で受領フラグが一時未反映だった記録を残し、元ページの所有、閉じた原本・複製と終了時の残件を照合した。任意の桁数、全機器、FPS、長時間運転は評価していない。

[総括§7](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-validation4/step2-validation4-step2-acceptance-summary.md)でV3レビュー§4以降の[本人再操作を必須とした提案](governance/phase5-failure-cases-ja.md#phase5-step2-recheck)を撤回した。担当側の確認と[本人の機能受入れ](../../reports/webgpu-4dgs-viewer/phase5/step2/step2-docsync4/user-acceptance.md)を分け、新たな使用感の所見は推定しない。
