# Phase 3.5の失敗例

[共通の原因・質問](../../../4dgs-development-governance/ADVISOR_FAILURE_PREVENTION_CHECKLIST_JA.md) → [Viewerでの判断](viewer-failure-cases-ja.md) → 本書。
[適用規則](phase35-rules-ja.md)の下で参照する。各事例の原本は当時の版と条件を保つ。以下の反省は文書に反映したが、対処案の採用や再発防止の実証は別に扱う。

<a id="p35-comparison"></a>
## F02／E7　何の差を測ったか

[Viewerでの比較の意味](viewer-failure-cases-ja.md#viewer-comparison)を、初回表示と方式選定に当てはめる。

- **復像の原因。** [V13](../../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation13/step1-validation13-advisor-result-review.md)は値の取得と診断書込みが同時に変わったため、像が戻っても原因を一方に帰せなかった。[V17](../../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation17/step1-validation17-advisor-result-review.md)では診断なしの対で記述子8語の先行保持が効き、診断ありの別対で要求側7語の先行保持は効かなかった。観測を含め対の中で何だけが違うか。[Fix9](../../../reports/webgpu-4dgs-viewer/phase35/step1/step1-fix9/step1-fix9-advisor-result-review.md)に前者を反映済み。対をまたぐ優劣や処理系内部の原因は未確定。
- **後段を選ぶ根拠。** [Design24のレビュー](../../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design24/step1-design24-advisor-result-review.md)は、固定混合が寄与前打切りを一般には再現できないという3層の反例から、実入力で比べる前に互換合成を推した。反例から採用Bでの像・動きへの影響は分からず、旧構成の片側の時間から新構成の速度も決められない。どの差なら推奨が変わるか。[Design25の改訂](../../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design25/step1-design25-advisor-comparison-policy.md)と[再レビュー](../../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design25/step1-design25-advisor-result-review.md)を経て、同じ整列済み列の後段比較と同じ操作に対する追従・停止・保存の比較を[主計画§4](../phase3_5_webgpu_redesign_plan.md#phase35-options)へ反映。[V22](../phase3_current_state.md#phase35-v22)の比較後、Design27方針反映でFを選定した。後段時間だけで通常利用の優劣は決まらず、[統合後の結果](../phase3_current_state.md#phase35-f-results)のうちV24では連続操作を判定できず、[V27の区間別照合](../phase3_current_state.md#phase35-v27)で指定条件の実用性を確認した。

<a id="p35-evidence"></a>
## F05／E3・E9　取得前の判定で失ったもの

[画面・確定・保存の区別](viewer-failure-cases-ja.md#viewer-evidence)を基に、認可内の独立した記録を残す場面を考える。

| 範囲と誤った判断 | 証拠と次に問うこと | 反映先・状態 |
| --- | --- | --- |
| 初回の内部拒否から撮影も打ち切った | [V8](../../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation8/step1-validation8-advisor-result-review.md)は画面を失い、黒かも不明。保存できないときでも画面は安全に撮れるか | [取得原則](../viewer_real_device_validation.md#viewer-evidence-first)に反映。失った像は不明のまま |
| 片側の終了通知を共通の異常と扱った | [V10](../../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation10/step1-validation10-advisor-result-review.md)はRadixの破棄通知後に終了照合とWebSplatterの開始判断を失った。解放予定と先行喪失を区別できるか。次の独立系列に所有競合や共通制御の危険があるか | [Design8の見直し](../../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design8/step1-design8-advisor-result-review.md)を取得原則に反映。通知原因は未確定、両版比較は不成立 |
| 画像の位置検査を次の操作の前提にした | [V18](../../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation18/step1-validation18-advisor-result-review.md)は初回PNG保全後、標識の整数位置検査で止まり、再描画と保存を失った。画面だけ旧世代の場合と、内部も旧世代で保存できない場合を分けたか | [Design17](../../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design17/step1-design17-advisor-result-review.md)・[Fix10](../../../reports/webgpu-4dgs-viewer/phase35/step1/step1-fix10/step1-fix10-advisor-result-review.md)で取得と判定を分離。上位計画と現在地が接続前のまま残った同期漏れも[DocSync2](../../../reports/webgpu-4dgs-viewer/phase35/step1/step1-docsync2/step1-docsync2-report.md)で是正。V18の欠測は維持 |
| 評価の一部を他の照合の前提にした | [V22のレビュー](../../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation22/step1-validation22-advisor-result-review.md)では事前表との差で固定readerの保存照合は0対。予定との差と実入力間の差、最終保存元の一致を別に確かめられるか | [独立照合](../../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation22/step1-validation22-report.md)で保存12対を確認。固定判定は保留のまま。追加取得・判定緩和なし |
| 撮影を重ね、最後の画面を失った | [V25](../phase3_current_state.md#phase35-v25)は停止時の撮影がwrite 421から422をまたぎ、その途中で最終撮影を見送った。追加ページ通知はその後。通常JSON・PNGは各1件残った | [最小確認](../viewer_real_device_validation.md#viewer-step1-selected)では通常保存を先に発行し、代替を含め撮影は最大1回。保存対と画面の比較可否を分ける |

<a id="p35-focus"></a>
## F01・F02／E8　全件注視点を初回描画の前提にした

**対象は採用Bで最初の像を見て操作を始めるまで。** 旧距離を厳密に再現するための全件処理を先に固定し、CPUとGPUのどちらで計算するかを比較した。[Design26 §2](../../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design26/step1-design26-advisor-overall-policy.md)の再集計ではV22の共通準備約23秒のうち14.645〜15.371秒が全件注視点の区間だった。固定した位置・向き・投影で描く初期像と、周回やパンの尺度に使う距離の依存が違う。観測区間の全てが短縮できるとは言えない。

**次の問い**　[Step123の軸選択](viewer-failure-cases-ja.md#viewer-orbit)と同様に、初期像、最初の操作、旧姿勢の再現のどこでその値が要るか。[主計画§2](../phase3_5_webgpu_redesign_plan.md#phase35-inputs)へ初提示と操作距離の分離を反映した。全件規則は旧参照用とした。当時未定だった方式は[通常Fへの統合と実測](../phase3_current_state.md#phase35-f-results)で初提示後の距離適用まで確認した。[V28後の本人所見](../phase3_current_state.md#phase35-v28)は操作感を含む。初期画像や距離だけで判断しない。

<a id="p35-input"></a>
## F01・F02　163経路を残し、次も4件・2件から考えた

**対象は通常の場面読込み。** [Design26 §3.1](../../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design26/step1-design26-advisor-overall-policy.md)では全件注視点の必然性を問い直した後も、比較版の163入力経路と検証範囲を通常利用にも残す案を示した。[Design27 §6・9](../../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design27/step1-design27-advisor-overall-design.md)によると、うち140件は参照PNG・NPY。さらに見直しの途中でも既存ファイル数から4件・2件と先に決めた。件数を減らしても、どの値が利用に必要かを確かめなければ同じ誤りが残る。

**次の問い**　場面を解釈して指定時刻・視点で描く情報と、旧実験の完全性を示す情報は何か。配置やファイル数を変えても必要な値を説明できるか。入力の由来と再現の証拠は保全する。[通常入力の見直し](../phase3_current_state.md#phase35-next)を正式方針へ反映した。ファイル数を固定せず必要な情報から入力を決める。当時未実装だった読込みは[Implement14とV23・V24](../phase3_current_state.md#phase35-f-results)へ進んだ。起動条件・観測負担の違いを残す。 [起動の再検討](../phase3_current_state.md#phase35-limits)でも、待受後の外側2,053 msと、端末照合・配信準備を含む開始からの時間を分けた。

<a id="p35-dependencies"></a>
## F02／E9　通常経路と証明処理の依存を見落とした

**対象は入力から提示・同世代保存まで。** 比較で共通にした条件を通常利用にも必要と考え、検査結果を消費する後段を十分追わなかった。[Design27 §7〜10](../../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design27/step1-design27-advisor-overall-design.md)は当時の開発入口の全属性配列、毎要求のダイジェスト、面選択の証明語や保存時の検算と、隔離比較版の順位再検査・履歴を区別している。検査を単に外すと場面作成や提示・保存が成立しない箇所がある。両方式に共通の負担はF/C差から測れない。

**次の問い**　評価器や正解資料がなければ、開く・動かす・止める・保存する操作のどれが、どの値を失って成立しなくなるか。資源の所有・有効世代や実計算に要る情報と、記録・事後検算に要る情報を分けたか。検査の成功を仮定して通す案も避ける。
[相談役の設計手順](../../../4dgs-development-governance/10_DESKTOP_ADVISOR_COMMAND_DESIGN_RULES_JA.md#adv-design-03)と本書へ判断の誤りを反映した。通常経路と検証の分離、保持済み保存の継続、Fの選定と旧式互換性の評価分離を[DocSync7](../../../reports/webgpu-4dgs-viewer/phase35/step1/step1-docsync7/step1-docsync7-report.md)で正式方針へ反映した。[統合後の証拠](../phase3_current_state.md#phase35-f-results)で実装・実測範囲を確認する。通常経路から監査を分離しても、研究時の取得で操作を妨げる問題が残った。

<a id="p35-v24"></a>
## F02／E9　V24で入力と原本回収が競合する可能性を見落とした

[共通F02の問い](../../../4dgs-development-governance/ADVISOR_FAILURE_PREVENTION_CHECKLIST_JA.md#L27)・[E9](../../../4dgs-development-governance/ADVISOR_FAILURE_PREVENTION_CHECKLIST_JA.md#step-completion-support-review)から、Viewerの[支援の必要性](viewer-failure-cases-ja.md#viewer-support)と[表示・保存・取得の依存](viewer-failure-cases-ja.md#viewer-evidence)をたどる。

**準備で何を見落としたか。** [V24準備レビュー§4・5](../../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation24/step1-validation24-preparation-advisor-result-review.md#L34)では、従来の観測量を引き継ぎ、何を省くと今回の判断が変わるかを確かめ切れなかった。40操作の模擬配線と単発の取得成功から、実時間で入力と回収が重なる間も独立に進むとは言えない。判定を描画に返さなくても、同じ実行時間や資源を奪い合う。

**原本と処理が示す範囲。** [実機報告§5](../../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation24/step1-validation24-report.md#L147)・[§7](../../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation24/step1-validation24-report.md#L233)と[結果レビュー§5](../../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation24/step1-validation24-advisor-result-review.md#L58)を照合する。

- 入力担当と同じNodeで、受信片ごとの同期書込みとflushに加えて、読戻し・組立も行った。ページ側では転送待ちの間にGPUの仕事量記録用の退避面が二つとも塞がり、未決着件数の上限で履歴が発番前に落ちた。受領済みの全片が一致し番号が連続しても、発番されなかった記録の完全性は証明できない。
- マウス応答を直列に待ち、3件目の待ち上限で残りを打ち切った。待ちを終えた `Promise.race` は元の操作を取り消さず、停止後に実着した。[連続操作の欠測](../phase3_current_state.md#phase35-f-results)を描画停止と読み替えない。[比較の目的](#p35-comparison)が全世代の提示間隔・古さなら、可視面切替の部分列だけでは採取と公開を結べない。同期I/Oによる滞留は有力な仮説で、通信、OS、ページ負荷との寄与の内訳は未確定。

**採用前に退けた条件。** [保存の依存](#p35-evidence)について、[V24報告の保存案](../../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation24/step1-validation24-report.md#L242)は、後から来る入力で保存元が変わらないと先に証明させようとした。[結果レビュー§7](../../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation24/step1-validation24-advisor-result-review.md#L85)では、押下時に実面と状態を確保し、遅着との対応は後で調べる扱いに戻した。さらに[Design29 v1](../../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design29/step1-design29-report.md)の次予定まで約100〜120 msで行別に打ち切る案と、最小確認でも生成Blobと通常ダウンロードを常に二重取得する案を、相談役が[採用前のレビュー](../../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design29/step1-design29-advisor-result-review.md#L19)で退けた。いずれも設計案への指摘で、実機で起きた障害には数えない。

**次の問い**　通常出力だけでは何を判断できないか。入力側を止める処理、転送完了まで占有する資源、番号が付く前に失う情報はどれか。未決が残っても停止機会と押下時の対を守れるか。[主計画§2.1](../phase3_5_webgpu_redesign_plan.md#phase35-observation)・[検証設計§6.4](../viewer_real_device_validation.md#viewer-step1-selected)に[Design29 v2](../../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design29/step1-design29-report-v2.md)を反映した。文書の訂正だけでは時間的な独立や再発防止の効果を実証できない。

**後続の確認。** [V27の原本と判定](../phase3_current_state.md#phase35-v27)では、計時列の転送を操作後に分け、全6回で再生中に40入力ずつ届いた。V24の欠測は残り、同期I/Oだけが原因とは確定していない。全期間で数えると保存後のボタンなし移動8件も入り、固定readerは全回で操作条件を確定できなかった。評価対象はどの時間区間か。追加分が姿勢・表示・要求に影響したか。全件を残し、実状態と区間別の再集計で判断した。

同じ[V27の開始記録](../../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation27/step1-validation27-report.md#L13)では、認可時刻にミリ秒未満の端数があり、入口の規定と合わず、開始印の前に拒否された。発行者の訂正前は実機0枠、訂正後に1系列6枠を使用した。入口の呼出し、実機開始、取得の有効性を区別する。

<a id="p35-v25"></a>
## F02／E9　V25でページ数を元対象の有効性と取り違えた

**実機で起きたこと。** [V25の結果レビュー](../../../reports/webgpu-4dgs-viewer/phase35/step1/step1-validation25/step1-validation25-advisor-result-review.md)では、JSONとPNGの通知の間に追加ページ通知があっても、40入力と通常保存対の記録は残った。終了直前にも次の操作を許せるか再確認したため、ページが2件あるだけで終了判定が不成立になった。終了値2と旧readerの否定値は残る一方、終了後の限定観測で残留はなかった。[最終撮影の欠測](#p35-evidence)はこれに先立つ別の問題である。

**見落とした反例。** [旧模擬と接続の分析](../../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design30/step1-design30-report.md#L131)では追加通知を出してもページ一覧が1件のままで、通知の解除成功を期待していた。早い通知なら操作途中でも止まり得たが、V25でその中断は起きていない。[I16の模擬](../../../reports/webgpu-4dgs-viewer/phase35/step1/step1-implement16/step1-implement16-advisor-result-review.md)では2件が残っても元対象で進めた。逆に1件でも同じURLのまま文書が替われば、操作を引き継げない。[V26](../phase3_current_state.md#phase35-v26)では追加通知後も通常保存対、最終画面1枚、所有終了を確認した。実機で2ページが残っていたかは不明。撮影前後のUI差は事後判定に残した。

**採用しなかった設計案。** [Design30のレビュー](../../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design30/step1-design30-advisor-result-review.md)では、操作後の撮影にも停止状態の証明を求める案を退けた。停止が不明なら時刻選択や保存を控える理由になるが、安全に撮れる画像まで失う理由にはならない。再生中かどうかや前後の状態が分からない画像も保全し、取得後に解釈する。停止の証明を求めたのは設計段階であり、V25の撮影見送りの原因ではない。

<a id="p35-step2-lifetime"></a>
## F01・F02・F05／E9　Step2で旧成果の保全を現役維持の根拠にした

**原報と判断の誤り。** [Step1 Design27 §§7・9](../../../reports/webgpu-4dgs-viewer/phase35/step1/step1-design27/step1-design27-advisor-overall-design.md#L195)は、旧構成から出発して全件監査や証明処理を通常利用に持ち込んだ点を見直した。それでも相談役は[Step2 Design1 §5.3](../../../reports/webgpu-4dgs-viewer/phase35/step2/step2-design1/step2-design1-advisor-overall-policy.md#L93)で旧SH2、WebGL2、共有配置の利用・回帰手段を現役の要件として残した。[詳細設計](../../../reports/webgpu-4dgs-viewer/phase35/step2/step2-design1/step2-design1-report.md)と[設計レビュー](../../../reports/webgpu-4dgs-viewer/phase35/step2/step2-design1/step2-design1-advisor-result-review.md)を経て、SEは指定に沿って[Implement1](../../../reports/webgpu-4dgs-viewer/phase35/step2/step2-implement1/step2-implement1-report.md)で参照HTML、旧app、配信とreaderを接続した。[結果レビュー](../../../reports/webgpu-4dgs-viewer/phase35/step2/step2-implement1/step2-implement1-advisor-result-review.md)はその一致を確かめ、実機準備へ進めるとした。

**原因と反例。** 旧文書の維持文言は残っていた。主因は相談役が既存のADV-DESIGN-03、ADV-REVIEW-02・03とF02／E9を自案の必要性に適用しなかったことにある。旧consumerを残せば共有layoutと旧試験が必要になる。その依存からは、今の研究者が通常Fで追従・停止・保存するために旧consumer自体を必要とするかは分からない。SEの独断による変更や共通規則の不足に帰さない。

**改訂した判断。** [Design2 §§3〜7](../../../reports/webgpu-4dgs-viewer/phase35/step2/step2-design2/step2-design2-advisor-overall-policy.md)に従い、[引き継ぐ意味と保全先](../viewer_phase_lifecycle_design.md#viewer-lifetimes)を決め、[Step2の方針](../phase3_5_webgpu_redesign_plan.md#phase35-cleanup)と[既存レビューの進め方](viewer-rules-ja.md#viewer-design-review)を改めた。WebGL2だけを外して旧全点・手動・連続profileや旧診断を残す案でも同じ誤りが続く。旧版の証拠を壊さず、現役配置を外した場合に失う利用機能を問う。

**訂正した範囲。** 旧案に対するImplement1の結果を保全した。[Design2詳細設計](../../../reports/webgpu-4dgs-viewer/phase35/step2/step2-design2/step2-design2-report.md)のレビュー後、[Implement2](../../../reports/webgpu-4dgs-viewer/phase35/step2/step2-implement2/step2-implement2-report.md)で旧参照画面・旧app・評価接続と専用試験を現役から外し、通常Fが使う共有部と旧版再現の依存を分けた。観測通知と同じ行の未捕捉GPUエラー処理まで削除したため、失効処理を復元し、模擬注入で遅着公開と新規保存を抑止することを確認した。[結果レビュー](../../../reports/webgpu-4dgs-viewer/phase35/step2/step2-implement2/step2-implement2-advisor-result-review.md)は実装とオフライン回帰について通過した。

**訂正後の到達点。** 2026-12-19 JST、[標準入口の実機確認](../viewer_real_device_validation.md#viewer-step2-migration)では旧画面や詳細観測を配信に戻さず、Validation1で通常保存3対と旧V28保存の復元、Validation2で計時なしの本人操作と通常保存1対を確認した。両系列とも追加ページ通知だけで取得を止めず、元の対象で受領し、専用資源を解放した。照合は取得後に行い、支援・reader・旧入力と原本は再現用に保全した。通常起動はこれらの支援に依存しない。

[2026-12-20 JSTのStep2機能受入れ](../phase3_current_state.md#phase35-step2-acceptance)は今回の設定・利用範囲に限る。模擬注入した障害の実機発生や、他の移行での再発防止まで実証したとは扱わない。旧版を再現する必要だけで現役配信・保守を復活させない。[Step2完了](../phase3_current_state.md#phase35-step2-completion)後に見直した機能の範囲は次項に示す。

<a id="p35-full-inheritance"></a>
## F01・F02・F05・F09／E9　旧版を保全して全点機能の継承先を欠いた

**何を見落としたか。** [Step126](../../../reports/webgpu-4dgs-viewer/phase3/step126/step126-docsync2/step126-docsync2-user-functional-acceptance.md)では、採用Bの全点を手動で表示し、視点・時刻を変えて同じ世代を保存できた。[Step2 Design2](../../../reports/webgpu-4dgs-viewer/phase35/step2/step2-design2/step2-design2-advisor-overall-policy.md#L20)で旧rendererの現役維持を終えた際、相談役はStep1の軽量条件をPhase全体に広げ、旧版の再現先を確保した一方で、標準Fでこの機能を使う道筋を将来拡張へ送った。旧手段の維持を見直した後も、利用機能の引継ぎ先が抜けた。

**判断を変えた根拠。** [Investigation7](../../../reports/webgpu-4dgs-viewer/phase35/step1/step1-investigation7/step1-investigation7-advisor-result-review.md#L43)は、抽出済みの母列と固定容量のままでは全行を扱えず、配置や発行を変える必要があることを示した。物理GPUのメモリ不足を実測した事実はない。原因は相談役が要件の分類とレビューで利用機能の継承先を見落としたことにあり、SEの実装失敗とは扱わない。容量の制約だけから全点機能をPhase 4へ送る判断は導けない。全点保存の成立と高速連続再生の達成は別に判断できる。[Step2の完了時の概算](../../../reports/webgpu-4dgs-viewer/phase35/step2/step2-completion1/step2-completion-report.md#L44)から残作業を最終承認だけと判断しない。

**既存レビューでの訂正。** [見直し案](../../../reports/webgpu-4dgs-viewer/phase35/phase35-full-population-design1/phase35-full-population-design1-advisor-policy.md#L82)と[本人承認](../../../reports/webgpu-4dgs-viewer/phase35/step3/step3-docsync1/step3-docsync1-user-approval.md)に従い、[Step3](../phase3_5_webgpu_redesign_plan.md#phase35-step3)で新しい通常経路へ継承する。F01では研究者が引き続き使う操作と保存を起点にする。F02／E9では退役する処理・旧版再現先と、その操作を新経路のどこで行うかを対応付ける。F05では正式設計と各入口の案内を揃え、F09では完了したStep1・2と当時未実装だった全点機能を区別する。[Viewerの設計・結果レビュー](viewer-rules-ja.md#viewer-design-review)で扱い、通常処理に監査や停止条件を足さない。[統合後の結果](#p35-integration)で採用Bの機能受入れと残る入力別の対応を区別する。

<a id="p35-integration"></a>
## F01・F02・F03・F05・F09／E8・E9　別モードと機能表では確認できなかったこと

**全点の表示と通常操作。** 相談役は[全点手動の方針](../../../reports/webgpu-4dgs-viewer/phase35/phase35-full-population-design1/phase35-full-population-design1-advisor-policy.md)で、別モードで表示・保存できればGUIと一時軽量化も引き継げると見込んだ。Implement1＋Fix1の[Validation1原報](../../../reports/webgpu-4dgs-viewer/phase35/step3/step3-prepare-validation1/step3-validation1-report.md)・[結果レビュー](../../../reports/webgpu-4dgs-viewer/phase35/step3/step3-prepare-validation1/step3-validation1-advisor-result-review.md)で全点4対＋軽量1対を確認したが、[当時の全点専用モード](../../../reports/webgpu-4dgs-viewer/phase35/step3/step3-implement1/step3-implement1-report.md#L14-L20)では品質欄と一時上書きが無効だった。F01・F02／E8では初期像、操作中心・軸、操作後の像を区別し、E9では再生中のドラッグ、終了順、保存中の次提示を追う。全点を基本にしたまま、最後の姿勢と時刻へ誰が戻すか。これを[主計画§8](../phase3_5_webgpu_redesign_plan.md#phase35-step3)と[確認方針](../viewer_real_device_validation.md#viewer-step3-full)に反映した。

**割当と構成の成立性。** 相談役は[前案の63項目](../../../reports/webgpu-4dgs-viewer/phase35/phase35-function-inheritance-design1/phase35-function-inheritance-design1-feature-matrix.md)をStepに割り当てた時点で、設定変更時の再読込み、増える領域、使用中の面や保存元の交換まで設計できたと扱った。[SE1](../../../reports/webgpu-4dgs-viewer/phase35/phase35-architecture-design1/phase35-architecture-design1-se1-report.md)・[SE2](../../../reports/webgpu-4dgs-viewer/phase35/phase35-architecture-design1/phase35-architecture-design1-se2-report.md)を受け、[本人承認](../../../reports/webgpu-4dgs-viewer/phase35/step3/step3-docsync2/step3-docsync2-user-approval.md)の下で[容量・寿命](../phase3_5_webgpu_redesign_plan.md#phase35-capacity)と[入力・色の規約](../phase3_5_webgpu_redesign_plan.md#phase35-profiles)から担当を決め直した。Stride・尺度・入力が変わると、何を再利用し、どの仕事の後にどの領域を解放するか。旧上書き上限0を発動時1と解釈し、基本継承と分けたか。

両例の原因は相談役自身の全体判断・レビュー不足にある。共通正本やSEの担当判断に帰さない。F03では不足を新たな承認・監査・停止条件で埋めず、F05では入口と設計、F09では[当時の実機実績](../phase3_current_state.md#phase35-step3-validation1)と[完了条件](../phase3_5_webgpu_redesign_plan.md#phase35-completion)を対照する。

**現在の到達点。** [改訂Step3 Implement2](../phase3_current_state.md#phase35-step3-implement2)では入力を一度読み、共有資源で全点を含む基本設定、操作／再生の上書きと最新状態への復帰、提示世代のv3保存と旧v1/v2復元をつないだ。[実装・オフライン回帰の相談役レビュー](../../../reports/webgpu-4dgs-viewer/phase35/step3/step3-implement2/step3-implement2-advisor-result-review.md)は通過した。

[Validation2](../phase3_current_state.md#phase35-step3-validation2)では、通常操作を画像判定や受領完了で止めず、上書きの両終了順、保存中の次操作、場面交換、旧v1/v2とv3の復元を原本から照合した。[Validation3](../phase3_current_state.md#phase35-step3-validation3)では本人の良好な操作感と全点の確定像1対を確認した。全点高FPSや軽量化の要否はこの保存から判断しない。

[改訂Step3の機能受入れ](../phase3_current_state.md#phase35-step3-acceptance)は採用B・指定研究席の範囲。[Step4](../phase3_5_webgpu_redesign_plan.md#phase35-steps)へ既知入力の意味、表示条件、容量・交換と通常利用を引き継いだ。[機能受入れの範囲](../phase3_current_state.md#phase35-step4-acceptance)を参照。[取得と判定の分離](#p35-evidence)と[操作・回収の依存](#p35-dependencies)を引き継ぎ、旧版の実績や機能表の割当だけで成立としない。

<a id="p35-step4-usage"></a>
## F01・F02・F03／E9　技術項目の整合だけで通常操作を設計済みとした

**起きたことと原因。** 相談役は[Step4 Design1報告](../../../reports/webgpu-4dgs-viewer/phase35/step4/step4-design1/step4-design1-report.md)の寸法、レンズ、SH数式、保存、容量の検討を確認し、[当時のレビュー](../../../reports/webgpu-4dgs-viewer/phase35/step4/step4-design1/step4-design1-advisor-result-review.md)で実装へ進めると推薦した。相談役自身が、利用者が何を選んで何が変わるかを方針に十分示さず、レビューでも手順から確かめなかった。SEや共通正本に責任を移さない。推薦を撤回し、入力規約・数式等は改訂方針に合う部分を再利用する。

**反例。** 基準寸法を入力でき、投影語とPNG寸法が整合しても、端末密度の異なる画面へ移った時に何が自動で変わるか、構図を保ったまま別サイズの一枚をどう作るかは決まらない。軽量化中の現在像を保存したい時に別条件で描き直せば世代を失う。逆に保存だけでは指定寸法の出力にならない。問題は寸法の数値欄だけで操作設計を十分としたことにあり、旧報告が1画素刻みのスライダーを指定したという意味ではない。

採用Bの有効SH0/0は入力固有の根拠を持つ。これを一般入力の制約と受け取れる説明では、実係数のある入力で使える次数や、鮮やかなRGBと方向依存性の違いを判断できない。重なった表示色から元の物理値も決められない。

**レビューで問うこと。** 寸法入力なしで開く→見る・動かす→調整→保存／復元を通せるか。自動・固定・復元で、画面とDPRの変更は投影・描画実寸のどこに効くか。現在像の保存と一枚出力はいつ何を固定し、出力に失敗してもどの通常操作が残るか。実係数を持つ入力でどの色を選べるか。例から、値の作成元、GPU処理、表示・出力、取消と解放へ追う。章の存在や機能名の数で済ませず、新しい一律検査・停止条件も加えない。

**反映先。** [改訂方針§9](../../../reports/webgpu-4dgs-viewer/phase35/step4/step4-design2/step4-design2-advisor-policy.md)と[本人承認](../../../reports/webgpu-4dgs-viewer/phase35/step4/step4-design2/step4-design2-user-approval.md)を[主計画の操作・解像度](../phase3_5_webgpu_redesign_plan.md#phase35-controls)、[保存と出力](../phase3_5_webgpu_redesign_plan.md#phase35-image-output)、[確認方針](../viewer_real_device_validation.md#viewer-step4-scope)に反映した。[Design2の画面案と六つの利用例](../../../reports/webgpu-4dgs-viewer/phase35/step4/step4-design2/step4-design2-report.md#L11-L48)を基に、実提示の保存と別寸法出力で対象をいつ固定するかなどを[相談役の結果レビュー](../../../reports/webgpu-4dgs-viewer/phase35/step4/step4-design2/step4-design2-advisor-result-review.md)で確認した。[現在地](../phase3_current_state.md#phase35-step4-handoff)の通り、設計はレビューを通過した。Step4 Implement1も[実装・オフライン回帰の相談役レビュー](../../../reports/webgpu-4dgs-viewer/phase35/step4/step4-implement1/step4-implement1-advisor-result-review.md)を通過した。[実機で確認した範囲](../phase3_current_state.md#phase35-step4-validation)を区別する。この段階では使いやすさを確認できていなかった。

**Design2後の再発とDesign3の方針。** [V6の起動・引渡し](../../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation6/start-report.md)後、本人が画面を示してGUIの分かりにくさを指摘した。[相談役の分析§2・§10](../../../reports/webgpu-4dgs-viewer/phase35/step4/step4-design3/step4-design3-advisor-gui-policy.md)の通り、内部用語を避ける方針を掲げながら、観察と同じ設定列に旧CPU／旧GPUの選択、起点・除数、焦点・主点などを残した。固定の幅・高さを入れても、別の倍率を知らなければ通常時の実寸が分からない。相談役は機能・数式が成立し詳細欄を畳めることを理解しやすさの根拠にし、OSSの画面から何をどの作業に採るかも詰めなかった。方針の具体化とレビューが不足した。本人の点検やSEの実装だけに原因を帰さない。

**[本人承認](../../../reports/webgpu-4dgs-viewer/phase35/step4/step4-design3/step4-design3-user-approval.md)後の見直し。** [通常画面・表示パネルと詳細](../phase3_5_webgpu_redesign_plan.md#phase35-controls)には観察中に選ぶ値を置く。例えばSH使用次数は像を見ながら選び、係数や旧色規約は入力の側に残す。固定寸法は通常時の最終実寸で選ぶ。[任意設定JSON](../phase3_5_webgpu_redesign_plan.md#phase35-settings)では入力説明とGUIから書き出した表示条件を分ける。条件だけを共有する時に視点や時刻まで変わらないか。逆に像を再現する時に別設定が保存時の条件を消していないか。[担当側の実画面確認と本人の最終確認](#p35-step4-roles)を分ける。Design3の[設計原報](../../../reports/webgpu-4dgs-viewer/phase35/step4/step4-design3/step4-design3-report.md)と[優先する追補](../../../reports/webgpu-4dgs-viewer/phase35/step4/step4-design3/step4-design3-review1-response.md)が[相談役の結果レビュー](../../../reports/webgpu-4dgs-viewer/phase35/step4/step4-design3/step4-design3-advisor-result-review.md)を通過した。追補は操作・再生中の割合を自動でも固定でも通常実寸基準にそろえ、設定JSONの重複名を探す専用の原文走査を外した。[Implement2＋Fix1とV7・V8](../phase3_current_state.md#phase35-step4-implement2)で確認した機能と、[V9での本人所見](../phase3_current_state.md#phase35-step4-design4)を区別する。

**内部時計と利用者の1倍速を同一視した。** [Design4以前の時計の挙動](../../../reports/webgpu-4dgs-viewer/phase35/step4/step4-design4/step4-design4-advisor-playback-policy.md#L22-L36)を振り返ると、経過時間から時刻を計算していることだけで、研究者が現象を1×で追えると考えた。当時の標準B・legacyの内部値2を利用者は選べなかった。区間を指定し直すと毎秒「区間幅÷16.5」表示単位に切り替わるため、同じ現象の一部を見ようと区間を狭めるだけで速さまで変わる。時間付き入力を広げたとき、観察する範囲と速度の結合を見落とした。

[承認方針§4〜7](../../../reports/webgpu-4dgs-viewer/phase35/step4/step4-design4/step4-design4-advisor-playback-policy.md#L53-L129)と[主計画§9.2](../phase3_5_webgpu_redesign_plan.md#phase35-playback)に沿い、入力評価座標への換算と表示1単位の秒換算を分ける。換算不明なら毎秒1単位を観察の目安と示す。1×のまま表示上限を60から30fpsへ変えたとき、時間まで半速にならないか。上限を固定して倍率だけを変えた結果と分けて判断する。重い時は次の描画を最新時刻へ進めても、[保存](../phase3_5_webgpu_redesign_plan.md#phase35-resume-playback)には押下時に見えた像を残す。旧像に新しい設定を被せず、旧保存にない倍率・上限は次の明示再生から1×・自動にする。[Implement3以降の実績](../phase3_current_state.md#phase35-step4-playback-results)は、[通常操作と取得後の比較](../viewer_real_device_validation.md#viewer-step4-playback)で判断する。

<a id="p35-step4-roles"></a>
## F02・F03／E9　未確認の復元を本人の手順に組み込み、UI名の一致で案内を済ませた

**起きたこと。** 相談役は[resume1レビューの次案](../../../reports/webgpu-4dgs-viewer/phase35/step4/step4-prepare-validation1/step4-validation1-resume1-advisor-result-review.md#L25)で、JSON遅着のため投入できなかった一枚出力の復元を本人へ送り、[V2準備命令](../../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation2/step4-validation2-preparation-instruction.txt#L15)と[準備レビュー](../../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation2/step4-validation2-preparation-advisor-result-review.md#L8)で固定した。本人に再保存や寸法の照合まで求め、相談役自身の実画面レビューを省いた。担当側に残すべき客観確認を本人へ移した相談役の判断に原因がある。

**見逃し。** [旧案内](../../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation3/user-guide.md)と配信HTMLの[22項目の文字列照合](../../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation3/step4-validation3-start-readback.json)から、案内の正しさまで確認したと扱った。「入力基準」をボタンとして案内したが、[実装](../../demo/4dgs_gpu_viewer.html#L132)では折りたたみ「固定の幅・高さ（倍率前）」内の選択肢である。選択で幅・高さが入り、別の「固定を適用」ボタンで切り替わる。[V4終了前の実画面](../../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation5/advisor-ui-initial-observation.md)で相談役が選択欄と適用ボタンを確認したが、V4では選択欄の展開と操作は未実施。名前が全て存在しても開く場所、部品の種類、適用の時点、倍率前の寸法と提示原寸の違いは分からない。

**レビューでの是正。** [本人依頼](../../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation5/step4-validation5-user-approval.md)に沿い、[分担](../viewer_real_device_validation.md#viewer-step4-roles)を確認する。本人に頼む内容に未実施の客観確認が混ざっていないか。相談役自身が実画面で各部品を見つけ、開き、選び、適用前後の変化を説明できたか。VS Code担当が保存の由来と画像を独立に照合できたか。未達は担当側に残す。本人には最後の自由操作で感じた使い勝手・見た目・操作感だけを尋ねる。

**今回の是正結果。** [V5の実画面記録](../../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation5/advisor-ui-observations.json)で、相談役は「入力基準」を選んだ後も自動寸法が続き、「固定を適用」で初めて固定されることを確認した。ファイル選択は相談役の操作手段では完了できなかった。[追補認可](../../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation5/handoff-addendum.json)で入力権を戻し、VS Code担当は同じ画面をPowerShell経由で操作した。[実行手段の追補](../../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation5/step4-validation5-finish-boundary-report.md)の通り、専用窓を所有していても操作手段の制約は続く。正規Computer Use APIまたは既存Playwrightで操作できない場合は、そこで入力を止め、理由と未確認を担当側に残す。[独立照合](../../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation5/step4-validation5-finish-evidence.json)では、再生時・停止時とも一枚出力と復元後の通常保存の原寸画素が一致した。画素一致から指定手段での操作確認を推定しない。返却後の操作を指定手段の実績とは扱わない。[相談役レビュー](../../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation5/step4-validation5-advisor-result-review.md)で、引渡し時に操作手段の制約を継承しなかった連携上の不備も記録した。一方、実画面と原本で確認された動作を未実施へ戻さず、手段の再現を新しい機能受入条件にしない。担当の手段是正と機能評価を区別し、本人へ追加試験を渡さない。[自由操作の案内](../../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation5/user-guide.md)と実績はレビューを完了した。

<a id="p35-step4-tab"></a>
## F02・F03／E8・E9　自動操作の回避成功を通常入力の正常根拠に広げた

**判断の誤り。** V10では後続の開始時刻が10秒に戻らなかった。V11はクリック後に明示的に全選択して同一起点の比較が成立した。相談役はこの成功から通常の入力にも製品修正は不要と判断した。全選択を自分で行う接続では、Tabで入った利用者がそのまま置換できるかを確かめられない。[旧判断を撤回した](../../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation11/step4-validation11-advisor-review-correction-completed.md)。

**最初に差が出た箇所。** [V12](../../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation12/step4-validation12-advisor-result-review.md)で、通常Tabでも全精度の末尾に「10」が追記された。数値にすると直前と同じ倍精度値になり、表示と保存はその値に合っていた。保存の整合だけでは意図した入力の成立を証明できない。V10で記録していないイベント順やブラウザ内部の単独原因も断定できない。

**訂正と次の問い。** [Fix2とV13の統合レビュー](../../../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation13/step4-validation13-advisor-result-review.md)では、Tab／Shift+Tabで進入したときだけ全精度表示後に一度選択した。通常6例は成立し、自動API `fill` には末尾追記が残った。8保存対は各回の実値に整合した。どの進入方法で、入力・確定・提示・保存のどこまで分かったか。回避手順の成功で別の経路を合格にせず、未達の自動操作に合わせた全focus強制選択や末尾の推測削除も行わない。[V14の本人確認](../phase3_current_state.md#phase35-step4-validation14)には動作検査を移さず、常時観測・一律の追加試験・新たな停止条件を設けなかった。
