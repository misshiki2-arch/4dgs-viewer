# Viewer共通の運用規則

[共通正本00〜50](../../../4dgs-development-governance/README.md) → 本書 → 対象Phaseの差分の順に読む。
[継承の扱い（GOV-AUTH-02）](../../../4dgs-development-governance/00_GOVERNANCE_AND_ROLE_BOUNDARIES_JA.md#gov-inheritance)に従い、省略した親規則はそのまま適用する。
本書はViewerの各Phaseに共通する事項を扱う。作業先の名前に含まれる `phase35` は適用範囲を限定しない。

このViewerの相談で単に「正本」と呼ぶ場合は、共通正本・Viewer共通規則・対象Phaseの規則と、各文書が所有する現行技術設計・現在地の適用関係を指す。三者から一つを選ぶ意味ではない。更新は内容を所有する層で行い、Phase固有の方式や委任設定を共通へ書き広げない。研究目的は共通50、運用は本書と対象Phase規則、Phase 3.5の全体・方針設計は[主計画](../phase3_5_webgpu_redesign_plan.md)、実績は[現在地](../phase3_current_state.md)が所有する。

## 利用者の操作を基準にする

| 対象 | 親・扱い | Viewerでの適用と理由 | 根拠 |
| --- | --- | --- | --- |
| 研究での利用 | PRG-ROLE-01・02、PRG-IFACE-01の具体化 | 自由視点で時刻を変えて対象を追い、止めて見た世代を保存するまでを通して評価する。表示色、粒子属性、物理場を区別し、変換元と時刻・粒子の対応を失わない | [研究目的と接続境界](../../../4dgs-development-governance/50_4DGS_RESEARCH_PROGRAM_GOALS_JA.md)・[Viewerの目的](../phase3_current_state.md#2-プロジェクト全体の大目的) |
| 描画・操作・保存の判断 | GOV-FLOW-02、ADV-EVID-01、USR-ENV-02の具体化 | 初期画像だけでは操作後の向きや保存元を示せない。実使用GPU、要求・提示世代、画面と原寸、保存元と復号結果を対応付ける。画質・操作感・研究利用は本人が実際に確かめる | [実機検証設計§4](../viewer_real_device_validation.md#viewer-validation-responsibilities)・同§7 |
| 通常利用と検証 | ADV-DESIGN-03、ADV-REVIEW-02・03の具体化 | 表示や保存が必要とする値、独立に取得できる記録、解析に使う正解を区別する。比較専用の負担や観測による差を通常経路の効果に含めない | [取得と事後判定](../viewer_real_device_validation.md#viewer-evidence-first)・[支援処理の整理](../phase3_current_state.md#viewer-verification-cleanup) |
| Phaseと作業先 | GOV-PROJ-01・02、GOV-SOT-01への追加 | [現在地](../phase3_current_state.md)で対象版・到達点・残る評価を特定する。旧版の再現は当時の版・入力・実効条件へ戻る。過去の受入れを新構成へ広げない | [作業先と保全先](../phase3_5_webgpu_redesign_plan.md#phase35-start)・[局所実装規則](../../AGENTS.md) |

## 対象に応じた参照先

- **規則と担当**　GOV-ROLE-05・06は共通の選択肢。Viewer全体では実行担当も直接転送も一律に指定しない。対象がPhase 3.5のときだけ[採用設定](phase35-rules-ja.md)へ進む。Gitと受入れはGOV-GITと[USR](../../../4dgs-development-governance/40_USER_GIT_AND_ACCEPTANCE_RUNBOOK_JA.md)を継承する。
- **技術と証拠**　[Phase 3の参照仕様](../phase3_webgpu_backend_design.md)、[Phase 3.5の主計画](../phase3_5_webgpu_redesign_plan.md)、[Phase 4・5の将来計画](../phase4_and_later_scalability_design.md)で再利用する意味と範囲を確かめる。取得方法は実機検証設計の共通節と該当節、実行対象と上限は該当の認可原本と命令で確認する。
- **失敗例**　[共通の判断質問](../../../4dgs-development-governance/ADVISOR_FAILURE_PREVENTION_CHECKLIST_JA.md)から[Viewerの適用例](viewer-failure-cases-ja.md)、対象Phaseの具体例へ進む。各例は設計を見直す材料で、権限や試験を追加しない。
