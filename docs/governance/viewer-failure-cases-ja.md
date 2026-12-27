# Viewerの失敗例と判断の分かれ目

[共通F01〜F10・E1〜E9](../../../4dgs-development-governance/ADVISOR_FAILURE_PREVENTION_CHECKLIST_JA.md) → 本書 → [Phase 3.5の具体例](phase35-failure-cases-ja.md)または[統合Phase5の具体例](phase5-failure-cases-ja.md)。
[Viewer規則](viewer-rules-ja.md)を適用する際の参考資料。判断質問は設計とレビューに使い、実行時の検査や新しい受入条件にしない。

<a id="viewer-comparison"></a>
## F01・F02・F09／E7　描けた範囲と通常利用の差

**Phase 3 Step127。** 全点を正しく描けて、手動操作後の画像を同じ世代で保存できても、連続して動かせるとは限らない。主要な待ちと仕事量を切り分ける前に操作接続と方式選択を進め、「移行はほぼ完了」とした。[改訂方針](../../../reports/webgpu-4dgs-viewer/phase3/step127/step127-docsync1/step127-docsync1-advisor-policy-v2.md)と[終了整理](../../../reports/webgpu-4dgs-viewer/phase3/step127/step127-closure-design1/step127-closure-design1-report.md)を参照。限定した停止要求の待ちを一般FPSやドラッグ性能へ換算できない。

**次に問うこと**　実際に短くしたい操作はどれか。入力点数を変えた原因調査と、実効入力・品質・観測をそろえた改善比較を分けたか。目標FPSを固定しない場合も、残る待ちを説明できるか。
[§29の受入範囲](../phase3_current_state.md#step127-migration-reassessment)に反映済み。[移管先のStep1](../phase3_current_state.md#phase35-accepted)では指定条件の開発入口で本人が機能を受け入れた。[標準移行はStep2で完了](../phase3_current_state.md#phase35-step2-completion)した。[残る待ちと規模の制約](../phase3_current_state.md#phase35-limits)を踏まえ、軽量条件での成立を全点再生の実績に広げない。[後段比較の例](phase35-failure-cases-ja.md#p35-comparison)

<a id="viewer-orbit"></a>
## F02／E8　初期画面の上と周回軸

**Phase 3 Step123。** 水平ドラッグで自然に周回したい。相談役は距離を実データで確かめ、ライブラリが指定軸で回ることも把握していたが、初期像の上向きを周回軸に流用した。選んだ軸から作った期待値と、初期表示・保存の成功では、軸を選んだ根拠を検証できなかった。本人が回転後の傾きを指摘し、最初の修正案でも初期画面の上に頼った。[当時のレビュー](../../../reports/webgpu-4dgs-viewer/phase3/step123/step123-design2/step123-design2-advisor-result-review.md)と[撮影リグ・座標の照合](../../../reports/webgpu-4dgs-viewer/phase3/step123/step123-docsync3/step123-coordinate-review-ja.md)

**次に問うこと**　同じ初期像を作れる二つの軸で、操作後も撮影時の方位変化と合うか。採用Bはカメラ配置から撮影ワールド＋Zを確認し、[操作仕様](../phase3_webgpu_backend_design.md#step123-interactive-camera)と[§25の限定受入れ](../phase3_current_state.md#step123-interactive-scope)に反映済み。別入力の軸や[初回に必要な距離](phase35-failure-cases-ja.md#p35-focus)は別に考える。

<a id="viewer-support"></a>
## F02／E9　支援処理の寿命と追加確認

**Phase 3 Step126とStep完了レビュー。** 本人の目的は全点の手動操作・提示・同世代保存だった。入力欄だけの確認を準備したことで、その実施まで機能受入れに必須とした。[撤回とその後の限定確認](../../../reports/webgpu-4dgs-viewer/phase3/step126/step126-prepare-validation3/step126-prepare-validation3-advisor-result-review.md)は別の判断である。一方、完了時には保存や文書・Git反映に注目し、取得支援をいつまで通常手順に残すかの検討を欠いた。

**[Phase5 Step2の再発](phase5-failure-cases-ja.md#phase5-step2-recheck)。** 相談役は欄幅だけの修正と既存の実機証拠を判断に反映せず、本人の受入れ権限と再操作の要否を混同した。[V3後の提案は撤回済み](../../../reports/webgpu-4dgs-viewer/phase5/step2/step2-validation4/step2-validation4-step2-acceptance-summary.md)。[Phase 3.5の本人への検査転嫁](phase35-failure-cases-ja.md#p35-step4-roles)と同じく、担当側で確認できたことを本人の必須手順へ戻さない。

**次に問うこと**　追加確認でどの機能の判断が変わるか。支援を外すと通常動作、独立した読戻し、旧版再現のどれに影響するか。[現在地§12](../phase3_current_state.md#viewer-verification-cleanup)の事前整理は完了。当時の標準入口が旧rendererに依存した理由を、移行後にも当てはめていないか。[標準移行時](../phase3_current_state.md#phase35-step2)に、通常起動から分ける計時・収集、再現に必要な参照・reader、撤去できる重複を用途別に判断した。旧番号や検査専用という理由だけで削除しない。

[Phase 3.5 Step2の継承判断](phase35-failure-cases-ja.md#p35-step2-lifetime)を参照。案のとおり動くことと、その機能を現行製品に残す必要性を[設計・レビュー](viewer-rules-ja.md#viewer-design-review)で別々に問う。

<a id="viewer-inheritance"></a>
## F01・F02・F05・F09／E9　旧手段の廃止と機能の継承

旧手段を廃止しても、研究者が引き続き使う機能を新経路のどこで実現するか。再現先の保全だけで機能を継承したと判断していないか。限定した受入れからPhase全体を評価するときは、実現済みの機能・性能と残る利用上の課題を区別する。[Phase 3.5の具体例](phase35-failure-cases-ja.md#p35-full-inheritance)を[既存レビュー](viewer-rules-ja.md#viewer-design-review)で参照する。

F01・F02・F03・F05・F09／E8・E9では、利用者が同じ操作を続けられるか、設定変更の影響を値の作成元から表示・保存・解放まで追えたかを問う。[全点モードと機能表の反例](phase35-failure-cases-ja.md#p35-integration)を参照する。設計への反映と実際の再発防止の確認を分ける。

F01・F02・F03／E9で利用者の操作から設計を確認する例は、[Step4の解像度・保存・SHの判断](phase35-failure-cases-ja.md#p35-step4-usage)を参照する。 [時刻入力の例](phase35-failure-cases-ja.md#p35-step4-tab)では、自動操作での回避、通常Tabでの置換、実際の値が正しく保存されたことを区別する。

<a id="viewer-evidence"></a>
## F05／E3・E9　表示・保存・取得の依存

Viewerでは、実画面を撮れること、内部の提示世代が確定したこと、その世代を保存できること、取得後に原寸と照合できることが別々に成立し得る。今の判定を待つ必要がある操作は何か。判定を後に回せば安全に残せる原本は何か。取得方法を変えたら、次の担当がどの文書を読んで古い判定を復活させ得るか。
[Phase 3.5の取得中断と同期漏れ](phase35-failure-cases-ja.md#p35-evidence)から[実機検証設計§6.1](../viewer_real_device_validation.md#viewer-evidence-first)へたどる。 [後続の区間別照合](../phase3_current_state.md#phase35-v27)では、固定readerが否定した範囲と、取得済みの原本から別に判断できた範囲を併記した。

[Phase5 Step1の復元例](phase5-failure-cases-ja.md#phase5-restore-case)では数値同値、保存語の保持、表示・選択の帰属を別々に扱った。復元した初像に次の設定や過去の照会結果を混ぜていないか。[遠近の例](phase5-failure-cases-ja.md#phase5-distance-case)では、利用者が見た場面と受領した保存対は同じ条件か、見え方の説明から原因を断定していないかを問う。
