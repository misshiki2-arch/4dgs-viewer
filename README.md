> **[Phase 3.5 is complete](docs/phase3_current_state.md#phase35-final-acceptance).** The user accepted the results on 2026-12-23 JST for the documented inputs and settings on the research workstation (Edge, RTX 3080 Ti Laptop GPU).
> [Start the standard WebGPU viewer](#standard-viewer) for the Phase 3.5 **Implement3 + Fix2** controls or [open the Aso observation](#aso-observation) added in Phase 5 **Step 1 Implement1 + Fix1**. For Phase 5 Step 2, use the [offline field queries](#phase5-offline-queries).
> [Step 1](docs/phase3_current_state.md#phase35-accepted) closed on 2026-12-18 JST. [Step 2](docs/phase3_current_state.md#phase35-step2-completion) and [revised Step 3](docs/phase3_current_state.md#phase35-step3-completion) closed on 2026-12-20 JST.
> [Step 4](docs/phase3_current_state.md#phase35-step4-completion) closed on 2026-12-22 JST after [the design revision](docs/phase3_current_state.md#phase35-step4-handoff) and [functional acceptance](docs/phase3_current_state.md#phase35-step4-acceptance).
> Phase 2 is closed. Step127 and the revised Phase 3 are complete within the
> [accepted reference scope](docs/phase3_current_state.md#step127-migration-reassessment).

# 4dgs-viewer

This repository is a fork of
[GaussianSplats3D](https://github.com/mkkellogg/GaussianSplats3D) for building
an interactive browser viewer for **true 4D Gaussian Splatting (4DGS)**.

## Purpose

Researchers should be able to follow a moving feature, change viewpoint,
return to a time of interest and save the image they saw. For the adopted
4DGS dataset (B), the viewer evaluates the joint distribution over space and
time. A renderer can consume a time slice while the original 4D parameters
remain available.

## Phase 5 research

On 2026-12-23 JST the user [approved](../reports/webgpu-4dgs-viewer/phase5/integration-docsync1/user-approval.md) a [single six-Step plan](docs/phase5_research_and_scivis_plan.md) for direct conversion of smoothed particle hydrodynamics (SPH) data, numerical research and scientific visualization. The goal is to preserve source values and their provenance, explain approximation errors and let researchers explore the results in space and time.

**The user [accepted Phase 5 Step 1 functionality](../reports/webgpu-4dgs-viewer/phase5/step1/step1-docsync2/user-acceptance.md) on 2026-12-26 JST.** This covers the [Aso workflow](#aso-observation) on the research workstation and a conditional field comparison. [Step 1 closeout](docs/phase3_current_state.md#phase5-step1-completion) is complete, including the user’s Git push, remote verification and the progress update. Phase 5 is ongoing.

**The user [accepted Phase 5 Step 2 functionality](../reports/webgpu-4dgs-viewer/phase5/step2/step2-docsync4/user-acceptance.md) on 2026-12-27 JST.** The scope covers the [conditional Aso comparison](docs/phase5_evaluation_and_references.md#phase5-step2-results), [offline point and line queries](#phase5-offline-queries) and [observation and save compatibility](docs/viewer_real_device_validation.md#viewer-phase5-step2) in Implement2 + Fix2. The advisor [approved the DocSync4 content](../reports/webgpu-4dgs-viewer/phase5/step2/step2-docsync4/step2-docsync4-advisor-review.md). [The research Git commit and push, remote verification and progress updates](docs/phase3_current_state.md#phase5-step2-acceptance) remain pending. [Step 3](docs/phase5_research_and_scivis_plan.md#phase5-step3) has yet to start.

- Under the [revised Step 2 plan](docs/phase5_research_and_scivis_plan.md#phase5-step2), researchers generate and fit the Gaussian models offline, evaluate fields at points and along lines, and compare errors and costs. The [`science/`](science/) package also publishes observation data. The existing `converter/` handles checkpoints.
- Use the standard WebGPU F Viewer to explore source attributes, select rows, inspect their original values and save or restore a view. The [scientific data contract](docs/phase5_scientific_data_contract.md#phase5-step2-query) explains how to relate a row to a field sample.
- [Step 1](docs/phase5_research_and_scivis_plan.md#phase5-step1) uses Aso output 50 for the [field comparison](docs/phase5_evaluation_and_references.md#phase5-a0-result) and output 0 as a zero-valued control. Both have 831,348 rows. The source order differs. Claims about the original solver and particle identity over time require [evidence for the specific run](docs/phase5_research_and_scivis_plan.md#phase5-conditions). [Later evidence](docs/phase5_scientific_data_contract.md#phase5-metadata) preserves the meaning of earlier saves through versioning.
- The [former SPH repository](../sph-to-4d-gaussians/README.md) preserves accepted Steps 1–3 and unaccepted Step 4 work in place. The [earlier interface design](docs/phase3_current_state.md#sph-interface-status) is a reference.

[Step 1 Design2](../reports/webgpu-4dgs-viewer/phase5/step1/step1-design2/step1-design2-report.md) passed the advisor’s [design review](../reports/webgpu-4dgs-viewer/phase5-overall-design2/phase5-overall-design2-advisor-review.md) and [DocSync1](../reports/webgpu-4dgs-viewer/phase5/step1/step1-docsync1/step1-docsync1-advisor-review.md) passed the advisor’s documentation review. The [implementation review](../reports/webgpu-4dgs-viewer/phase5/step1/step1-implement1/step1-implement1-final-advisor-review.md) and [user session review](../reports/webgpu-4dgs-viewer/phase5/step1/step1-validation2/step1-validation2-advisor-result-review.md) document the evidence and its limits. See the [current scope](docs/phase3_current_state.md#phase5-status), [Phase 5 rules](docs/governance/phase5-rules-ja.md) and [review questions](docs/governance/phase5-failure-cases-ja.md).

The [initial documentation update](../reports/webgpu-4dgs-viewer/phase5/integration-docsync1/integration-docsync1-report.md) and [Step 1 Design1](../reports/webgpu-4dgs-viewer/phase5/step1/step1-design1/step1-design1-report.md) passed the earlier [documentation review](../reports/webgpu-4dgs-viewer/phase5/integration-docsync1/integration-docsync1-advisor-result-review.md) and [design review](../reports/webgpu-4dgs-viewer/phase5/step1/step1-design1/step1-design1-advisor-result-review.md). [Step 1 Design2 §1](../reports/webgpu-4dgs-viewer/phase5/step1/step1-design2/step1-design2-report.md#L5-L19) identifies the decisions retained from Design1.

## Working documents

Start with the [common documents](../4dgs-development-governance/README.md)
and [Viewer rules](docs/governance/viewer-rules-ja.md). For the Phase 3.5 record, see
[the operating arrangements through closeout](docs/governance/phase35-rules-ja.md).
Read the [common questions](../4dgs-development-governance/ADVISOR_FAILURE_PREVENTION_CHECKLIST_JA.md),
[Viewer examples](docs/governance/viewer-failure-cases-ja.md) and the examples for
[Phase 3.5](docs/governance/phase35-failure-cases-ja.md) or [Phase 5](docs/governance/phase5-failure-cases-ja.md) as applicable.
[AGENTS.md](AGENTS.md) covers local implementation.

## Status

This research viewer remains **experimental**.

The Phase 3.5 workspace is `/home/demo/work/GaussianSplats3D_phase35` on `phase35-webgpu-redesign`. The original `/home/demo/work/GaussianSplats3D` on `phase3-webgpu-compute-prototype` preserves the accepted Phase 3 reference and existing work. [Workspace and start conditions](docs/phase3_5_webgpu_redesign_plan.md#phase35-start)

See the [Viewer lifecycle](docs/viewer_phase_lifecycle_design.md#viewer-phases) for the purpose of each phase and which requirements carry forward.

- **Phase 1**: initial WebGL2 viewer and visual validation.
- **Phase 2**: WebGL2 fixed-record validation, packed-like dry-run validation,
  and a clear boundary check for what WebGL2 can do naturally versus what
  should not be forced into it. This phase is complete.
- **Phase 3** aimed for a practical WebGPU viewer. The reduced scope covers correct rendering,
  bounded manual operation and same-generation saving under adopted conditions,
  with verified constraints and cause analysis. This revised scope is complete.
- **Phase 3.5** lets researchers follow a moving feature from
  any viewpoint, stop playback and save the displayed generation. The
  [V20 and V21 results](docs/phase3_current_state.md#phase35-v20-v21)
  informed a [shared WebGPU design](docs/phase3_5_webgpu_redesign_plan.md#phase35-options)
  that evaluates the 4D distribution at the requested time and uses components
  from the pinned Radix version to compact and sort splats on the GPU.
  Step 1 Implement14 introduced **fixed-function blending F** after V22.
  Step 2 Implement2 made F the standard path and retired the legacy renderer,
  reference page and diagnostic controls. [Step 3 Validation1](docs/phase3_current_state.md#phase35-step3-validation1)
  covered manual use and five JSON/PNG pairs in the earlier two-mode build.
  Revised Step 3 shares one set of source and derived rows across
  [all quality settings](docs/phase3_5_webgpu_redesign_plan.md#phase35-step3).
  Step 4 added controls for known inputs, SH, resolution and playback,
  reusable settings and a separate still export. See the [handoff](docs/viewer_phase_lifecycle_design.md#viewer-phase35-handoff).
- **Phase 4** remains conditional on a measured shortfall in speed, efficiency or scale for the intended workload and hardware.
- **Phase 5** has an approved [integrated plan](docs/phase5_research_and_scivis_plan.md#phase5-steps). Step 1 delivered [raw attribute observation and source queries](docs/phase3_current_state.md#phase5-step1-acceptance). [Step 2](docs/phase3_current_state.md#phase5-step2-handoff) established a spatial baseline for [time correspondence and 4D comparison in Step 3](docs/phase5_research_and_scivis_plan.md#phase5-step3). Scientific work can proceed independently of any [Phase 4 expansion](docs/phase4_and_later_scalability_design.md#viewer-phase5-scientific-visualization).

In the Phase 3 reference builds, WebGPU presentation, ordering/composition and same-generation saving
have been accepted for adopted B's full 3,248,901 points within the fixed and finite
manual camera/time scopes of Steps125–126. Step127 connected continuous input,
playback and quality controls within a limited scope, with verified saving.
Step127 did not meet the responsiveness goal. The [closure record](docs/phase3_current_state.md#step127-closure-conditions)
covers the accepted reference results, remaining work and handoff to Phase 3.5.

<a id="standard-viewer"></a>
### Start the standard viewer

The default 4DGS view retains the **Phase 3.5 Step 4 Implement3 + Fix2** controls in the [Design3 interface](docs/phase3_5_webgpu_redesign_plan.md#phase35-controls).
Use **表示** to change what you see, **設定** to reuse viewing preferences and
**結果を保存** to keep the image on screen with its state.

Use the research workstation's WSL shell with the existing Node.js 20 and npm.
The [viewer build](scripts/sync-demo.mjs) takes Three.js **0.160.0** from
`VIEWER_THREE_ROOT` or, if unset, this checkout's `node_modules/three`.
The commands below use the installed package in the adjacent checkout.

```bash
cd /home/demo/work/GaussianSplats3D_phase35 &&
  VIEWER_THREE_ROOT=/home/demo/work/GaussianSplats3D/node_modules/three npm run build:viewer &&
  npm run viewer
```

After a successful build, the [viewer server](util/viewer-server.mjs) serves
`build/viewer` on loopback. Open [the standard page](http://127.0.0.1:8080/4dgs_gpu_viewer.html)
in a WebGPU-capable browser with no query or fragment. Use the literal host
`127.0.0.1`. Stop the server with Ctrl+C.

The viewer opens adopted B. Its default publication directory is
`/home/demo/work/reports/corrected-4dgs/phase4/step20/step20-implement1/reference-run`.
The server reads these two files directly from that directory.

- `bundle/population.splat4d` supplies the 4D Gaussians.
- `bundle/references/04/runtime.json` supplies the camera and initial time.

For another local copy of the same publication, use
`npm run viewer -- /absolute/path/to/reference-run` in place of the last command.
Pass the directory containing `bundle`. The browser uses the same logical URLs
under `/step21-validation3/publication/` in either case.

<a id="aso-observation"></a>
### Observe Aso outputs 0 and 50

For the published Step 1 data, use the same build and sample directory as above. Replace the final `npm run viewer` line with this command from the repository root on the research workstation.

```bash
VIEWER_SCIENCE=/home/demo/work/reports/webgpu-4dgs-viewer/phase5/step1/step1-implement1/view npm run viewer
```

The [server](util/viewer-server.mjs#L43) uses the directory containing `registration.json` and `manifest.json` to serve the registered observation files under `/science/aso/`. The ordinary sample works without this optional publication. Open the same [standard page](http://127.0.0.1:8080/4dgs_gpu_viewer.html) and choose **阿蘇を観察**. Use **通常の入力へ** to return to the ordinary inputs.

- The initial view shows pressure at output 50. Select pressure (Pa) or a velocity component (m/s). The legend maps source attributes to color. A blended pixel can contain contributions from several rows. Click to query the last row that wrote valid color at the pixel, or enter a zero-based source row and choose **行を照会**.
- **前へ**, **次へ** and **再生** follow the published order. The labels 0 and 50 identify outputs. At 1× the viewer advances one published output per second. The physical interval between outputs is unknown. The all-row setting was checked for display and saving. No sustained playback rate was established.
- **結果を保存** saves the displayed image and its JSON. **画像を書き出す…** fixes the parent view when the panel opens and renders a separate size. Use **科学設定・結果を開く** with the same observation version to restore a result or load settings. **設定を保存** records preferences. See [file versions and restoration](docs/phase5_scientific_data_contract.md#phase5-science-save).

The image blends splats colored by source attributes. A pixel cannot give you the physical field at a 3D location. Keep the [original and intermediate JSON/PNG pairs](docs/phase5_scientific_data_contract.md#phase5-step2-save) and the matching observation and science versions. A resave can refer back one image record. Restoring a v2 image shows its recorded query as history and leaves any future query inactive. A missing reference limits the history you can verify, while the readable image remains available.

<a id="phase5-offline-queries"></a>
### Look up an Aso field or evaluate an additional location

From this repository's root on the research workstation, use [`science.spatial_query`](science/spatial_query.py) offline. `show` reads the existing main summary, the sampled line or an exact match for a source row. `--raw` loads the bound source record from HDF5. The observation page needs no field server, experiment panel or calculation worker.

```bash
STEP=/home/demo/work/reports/webgpu-4dgs-viewer/phase5/step2
DATA="$STEP/step2-implement1/data"
PY="$STEP/step2-implement1/py312/bin/python"
"$PY" -B -m science.spatial_query show --data "$DATA" --label 50 --group main
"$PY" -B -m science.spatial_query show --data "$DATA" --label 50 --group line
"$PY" -B -m science.spatial_query show --data "$DATA" --label 50 --row 417118 --method I1 --quantity pressure --raw
```

Compare the original attribute, reference field W, Gaussian field G and signed difference G−W separately. A missing sample stays uncomputed. To evaluate an additional location, use a [point request](../reports/webgpu-4dgs-viewer/phase5/step2/step2-implement2/numerical-final/I1.json) or [line request](../reports/webgpu-4dgs-viewer/phase5/step2/step2-implement2/numerical-final/D1.json) and choose a fresh output directory outside the published data. This example uses the existing isolated Python environment and the nine-point velocity request. Run this optional calculation only when you need a new result.

```bash
REQUEST="$STEP/step2-implement2/numerical-final/D1.json"
OUT="$HOME/aso-50-d1-line"
"$PY" -B -m science.spatial_query evaluate --data "$DATA" --request "$REQUEST" --out "$OUT"
"$PY" -B -m science.spatial_query show --result "$OUT/result.json"
```

Keep the [request, resolved settings, points and completion record](docs/phase5_scientific_data_contract.md#phase5-step2-query) together. The existing comparison and fit stay unchanged.

### Standard 4DGS controls

**Start with B.** The default scene opens at view04 and 16.60 s with
1280×720 calibration, a black background and SH0/0. The viewer fits the
image to the available space. You can play it immediately.

**Open another scene.** Use **開く…** or drop a supported local SPL4 v2
file (`.splat4d`). You can select its camera and optional settings JSON at
the same time. With no camera the viewer estimates a view. Use **入力情報**
to check the source, units and camera. For ambiguous legacy input, supply
the [known convention](docs/phase3_5_webgpu_redesign_plan.md#phase35-profiles)
in the input description. **読込み中止** cancels loading. **サンプル 04** returns to B.

**Choose a view and time.** Left-drag to orbit, Ctrl+drag or middle- or
right-drag to pan, and scroll to zoom. **初期視点へ** returns to the initial view.
Use **再生** and **停止** below the image. Moving the slider or entering a
time pauses playback. Tab or Shift+Tab into **時刻** to replace the full
value, or click to edit part of it. **再生区間** changes the range and stops
playback. [Playback speed and the display cap](#step4-gui-plan) are independent.
B spans 0–33 s. Static inputs hide time controls. **操作取消** returns to
the last committed view and time. **再描画** redraws the scene.

**Choose the image size.** Under **表示**, automatic sizing uses 10–100%
of each fitted dimension, accounting for display density once. It starts
at 50% with the supplied aspect ratio. Open **描画寸法** to change framing
or select **幅・高さを固定**. Choose a preset or enter the final width and
height at normal quality, then press **適用**. For example, fixed 800×450
gives 800×450 at rest even if the previous automatic setting was 50%.
Use **画面に合わせる** to follow window size again. The viewer preserves
the original calibration, including unequal focal lengths and an off-center
principal point.

**Choose points and temporary limits.** The [display settings](demo/js/phase35_f/settings.js)
start at one in eight source rows and up to 30,000 visible splats.
In **表示**, set the interval and point limit separately. **全点** sets
the interval to 1 and selects **上限なし**, leaving resolution and SH alone.
All 3,248,901 rows of complete B are then candidates at rest. Time, visibility
and pixel contribution still determine what appears.

Under **一時軽量化**, configure interaction and playback independently.
**基本を継承** leaves that field at its base setting. When both groups are
active, the largest interval and smallest applicable limits win.

| Setting | Normal | During interaction or playback |
|---|---|---|
| Source interval | Integer 1–4,294,967,295 | Same range or inherit |
| Visible limit | Same integer range or unlimited | Same integer range or inherit |
| Each dimension | Percentage of fitted size or fixed pixels | 5–100% of the normal dimension or inherit |

Stopping playback during a drag leaves the interaction limits active.
When both end, the latest view and time return to normal quality.
**軽量の基本値へ** restores lightweight sampling and automatic sizing.
**全設定を初期化** also resets the view, time and display choices.

The viewer reads the scene once. Changing quality reuses that input and may
grow GPU buffers and images. Reducing quality keeps the larger allocations
for reuse. In the accepted Step 3 build, [Validation2](docs/phase3_current_state.md#phase35-step3-validation2)
confirmed changes in render size, both orders of ending a drag and playback,
and restoration from v1, v2 and v3 saves. [Validation3](docs/phase3_current_state.md#phase35-step3-validation3)
confirmed a full-population save at 1280×720 during user testing.
Actual VRAM use and full-population playback FPS were not measured.

**Adjust appearance.** In **表示**, use **黒**, **灰**, **白** or choose a
gray level from 0 to 255. **データに従う** uses the available SH degree.
SH0 can represent saturated RGB. On compatible data, lower the SH degree
to compare view-dependent color without discarding coefficients.
**表現・時間色** adjusts scale, temporal width and time weighting.
Time color needs compatible coefficients, time data and spatial degree 3.

**Reuse settings.** Under **設定**, choose **観察設定を書き出す** to save
`viewer-settings` v2 with display choices and the applicable playback speed
and display cap. **設定を開く…** applies these without changing your view,
time or input interpretation. It also reads v1 display settings.
Use **選択を保持** and **保持を解除** to manage local defaults.
An [optional input description](docs/phase3_5_webgpu_redesign_plan.md#phase35-settings)
belongs to its scene. It can accompany display choices in a settings file.

**Save what you see.** **結果を保存** copies the image displayed at the
click, even during motion or immediately after a restore. **反映待ち** means
a newer request may still be pending. For the final view, wait for **確定**.
Keep the native PNG with its `phase35-f-save-v6` JSON. It records the image
and the settings to resume normal viewing, including the next playback speed and cap.

**Render a separate still.** **画像を書き出す…** holds the displayed view
and time before stopping playback. Choose dimensions, check the framing,
then press **画像を作って保存**. The viewer renders at that size using the
captured point, shape and color settings. The new PNG and
`phase35-f-export-v3` JSON have their own output ID and refer to the parent
view. The still keeps the resume settings from when you opened the export panel.

Saving and exporting share one transfer at a time. The viewer requests both
downloads. If either is missing, use its link before the next save or
export or before closing the page. **出力を取り消す** can cancel
a queued export before submission. You can keep navigating while a large
export runs, though the next displayed image may take longer.

**Restore or switch scenes.** Use **開く…** with a saved result or export JSON.
The [reader](demo/js/phase35_f/selection.js) also accepts compatible F saves
v1–v5 and export-v1/v2. B can reopen from the JSON alone.
For another scene, include the original SPL4 and any original camera JSON
unless the matching scene is still open. **復元像** first shows the saved
effective image paused, at its original dimensions and projection. An export
restores the still itself. The next explicit **再描画** or interaction uses
the saved base settings and current overrides. Choose **画面に合わせる**
to resume automatic sizing. Opening a different file starts a new scene.

The [initial device checks](docs/phase3_current_state.md#phase35-step4-validation)
covered three inputs and 11 JSON/PNG pairs. In Validation 5, the
[team](docs/viewer_real_device_validation.md#viewer-step4-roles) checked sizing and export
controls in Edge. The saved images from both restored 1920×1080 exports
matched their originals pixel for pixel. The [advisor review](../reports/webgpu-4dgs-viewer/phase35/step4/step4-validation5/step4-validation5-advisor-result-review.md)
separates the recorded UI-tool issue from the functional evidence. The team completed
the missing restore and guidance checks for Implement1.

On [Implement2 + Fix1](docs/phase3_current_state.md#phase35-step4-implement2),
V7 and V8 covered settings reuse, saves, restores, returning from a still
to normal sizing, short playback, camera movement and a controlled SH comparison.

Only ordinary WebGPU with fixed-function blending (F) starts here. Old profile
queries and hashes such as `#phase35` show a notice and a link to the plain page.
`/4dgs_gpu_reference.html` and the old `/demo/` paths for the viewer and reference
pages return HTTP 410 with guidance. For reproduction, use the matching
[Phase 3 artifacts](docs/phase3_current_state.md#step127-closure-conditions),
[Step 1 development build and conditions](docs/phase3_current_state.md#phase35-accepted),
[isolated V22 comparison](docs/phase3_current_state.md#phase35-v22) or
[Step 2 Implement1 reference build](../reports/webgpu-4dgs-viewer/phase35/step2/step2-implement1/step2-implement1-report.md).
Keep the corresponding inputs, settings and readers with each version.

<a id="step4-gui-plan"></a>
### Playback speed and the display cap

Use **再生速度** next to **再生** to follow a phenomenon at 1×, slow it
down or speed it up. At 1×, one second of playback advances B by one
second. Changing the loop range keeps the speed. If the input has no known
conversion to seconds, 1× advances one display unit per second for inspection.
Check **入力情報** before interpreting the time axis.

Choose **表示 → 表示上限** to limit continuous drawing to 30 or 60 fps,
or leave it at **自動**. This controls how often the viewer requests a
frame. Actual frame rates depend on the workload and hardware. Under load
the viewer skips intermediate times to follow the latest time and view.

[Restoring a saved image](docs/phase3_5_webgpu_redesign_plan.md#phase35-resume-playback)
leaves it paused. On the next explicit play, older saves without recorded
playback settings use 1× and automatic. See the [Design4 controls](docs/phase3_5_webgpu_redesign_plan.md#phase35-playback)
and [results by build](docs/phase3_current_state.md#phase35-step4-playback-results)
for the scope of the checks.

### What the user accepted in Step 1

In Phase 3.5, [Design28 and Implement14](docs/phase3_current_state.md#phase35-f-results)
support loading, restoring settings, changing the view during playback, stopping,
selecting a time and saving the displayed generation as JSON and PNG.
The formal evaluations used adopted B (3,248,901 Gaussians) on the research
workstation with Edge and an RTX 3080 Ti Laptop GPU. At stride 8, that build
kept 406,113 candidates resident and selected up to 30,000 visible splats.
It used a 640×360 base image and nearest-neighbor presentation at 1280×720.

[V24](docs/phase3_current_state.md#phase35-f-results) established correctness within
the stated limits and measured the improvement on matched warm requests.
Its playback evidence was incomplete. [V27](docs/phase3_current_state.md#phase35-v27)
met the existing timing targets in six playback runs using separate instrumentation.
The [user check and saved pair](docs/phase3_current_state.md#phase35-v28) came from
ordinary use without that instrumentation. See the [limits](docs/phase3_current_state.md#phase35-limits)
before applying these results to other settings or devices.

Start with [ordinary operation and output](docs/phase3_5_webgpu_redesign_plan.md#phase35-observation).

### What the user accepted in Step 2

The Phase 3.5 [migration checks](docs/viewer_real_device_validation.md#viewer-step2-migration)
ran on the research workstation on 2026-12-19 JST. Validation1 covered navigation,
playback, stopping, time selection, local files and the return to adopted B.
It produced three JSON/PNG pairs. Restoring the Step 1 V28 save reproduced its
320×180 PNG byte for byte. In Validation2 the user ran the standard viewer
without timing instrumentation and saved a free view at 26.27 s (stride 8,
cap 30,000, scale 0.35, 448×252). Both sessions closed and released their resources.
See the [accepted scope and evidence](docs/phase3_current_state.md#phase35-step2-acceptance)
for the effective settings. The Step 1 performance results remain specific to their
original builds, workload and device.

## Repository structure

- `demo/`: browser demo files
- `demo/js/`: ordinary F modules, shared controls and development examples
- `science/`: offline reference data, field comparison, observation publication and saved-result reader
- `converter/`: checkpoint to `.splat4d` converter
- `src/`: original library-side code from the upstream viewer base
- `tools/`: offline checks, reference calculations and saved-result readers
- `util/`: separate viewer and upstream demo servers
- `docs/`: development notes and phase summaries

## Checkpoint conversion

A `.splat4d` file can be exported from a 4DGS checkpoint such as one produced by `fudan-zvg/4d-gaussian-splatting`.

Recommended v2 export:

```bash
python converter/export_splat4d_from_ckpt.py --ckpt chkpnt_best.pth --out demo/scene_v2.splat4d --store_scale_log
```

This stores the raw data needed for the true 4DGS viewer.

Legacy v1 export is still available for older compact viewers:

```bash
python converter/export_splat4d_from_ckpt.py --ckpt chkpnt_best.pth --out demo/scene_legacy.splat4d --store_scale_log --legacy_v1
```

## Local demo

The upstream examples use `build/demo` and `npm run demo`. The generic
library has its own `npm run build:lib` task. Neither is required for the
[standard viewer](#standard-viewer). See [package scripts](package.json)
for the combined builds.

## Notes

- This project is experimental and breaking changes may occur.
- Large `.splat4d` files may exceed GitHub's 100 MB limit and should be kept locally.
- The upstream base project is GaussianSplats3D:
  - https://github.com/mkkellogg/GaussianSplats3D

## License

MIT
