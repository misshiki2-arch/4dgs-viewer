> **[Phase 3.5 Step 1](docs/phase3_current_state.md#phase35-accepted)** closed on 2026-12-18 JST after user acceptance at the development entry within the stated limits.
> [Step 2](docs/phase3_current_state.md#phase35-step2-completion) closed on 2026-12-20 JST within the tested scope. [Start the standard WebGPU viewer](#standard-viewer).
> On 2026-12-20 JST the user [accepted revised Step 3 functionality](docs/phase3_current_state.md#phase35-step3-acceptance) for adopted B on the research workstation. Documentation review and Git closeout are pending. [Step 4](docs/phase3_5_webgpu_redesign_plan.md#phase35-profiles) has an approved scope. Detailed design and implementation have yet to start. Phase 3.5 remains open.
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

The viewer also supports research on direct conversion of smoothed particle
hydrodynamics (SPH) data. The [input and provenance design](docs/phase3_5_webgpu_redesign_plan.md#phase35-inputs)
describes how future inputs can retain observed times, particle identities
and physical values. The separate direct conversion project remains on hold.

## Working documents

Start with the [common documents](../4dgs-development-governance/README.md)
and [Viewer rules](docs/governance/viewer-rules-ja.md). For Phase 3.5, follow
[the settings for that Phase](docs/governance/phase35-rules-ja.md).
Read the [common questions](../4dgs-development-governance/ADVISOR_FAILURE_PREVENTION_CHECKLIST_JA.md),
[Viewer examples](docs/governance/viewer-failure-cases-ja.md) and the applicable
[Phase 3.5 examples](docs/governance/phase35-failure-cases-ja.md).
[AGENTS.md](AGENTS.md) covers local implementation.

## Status

This repository is under active development and remains **experimental**.

The Phase 3.5 workspace is `/home/demo/work/GaussianSplats3D_phase35` on `phase35-webgpu-redesign`. The original `/home/demo/work/GaussianSplats3D` on `phase3-webgpu-compute-prototype` preserves the accepted Phase 3 reference and existing work. [Workspace and start conditions](docs/phase3_5_webgpu_redesign_plan.md#phase35-start)

See the [Viewer lifecycle](docs/viewer_phase_lifecycle_design.md#viewer-phases) for the purpose of each phase and which requirements carry forward.

- **Phase 1**: initial WebGL2 viewer and visual validation.
- **Phase 2**: WebGL2 fixed-record validation, packed-like dry-run validation,
  and a clear boundary check for what WebGL2 can do naturally versus what
  should not be forced into it. This phase is complete.
- **Phase 3** aimed for a practical WebGPU viewer. The reduced scope covers correct rendering,
  bounded manual operation and same-generation saving under adopted conditions,
  with verified constraints and cause analysis. This revised scope is complete.
- **Phase 3.5** aims to make it practical to follow a moving feature from
  any viewpoint, stop playback and save the displayed generation. The
  [V20 and V21 results](docs/phase3_current_state.md#phase35-v20-v21)
  informed a [shared WebGPU design](docs/phase3_5_webgpu_redesign_plan.md#phase35-options)
  that evaluates the 4D distribution at the requested time and uses components
  from the pinned Radix version to compact and sort splats on the GPU.
  Step 1 Implement14 introduced **fixed-function blending F** after V22.
  Step 2 Implement2 made F the standard path and retired the legacy renderer,
  reference page and diagnostic controls. [Step 3 Validation1](docs/phase3_current_state.md#phase35-step3-validation1)
  covered manual use and five JSON/PNG pairs in the earlier two-mode build.
  Step 3 Implement2 now shares one set of source and derived rows across
  [all quality settings](docs/phase3_5_webgpu_redesign_plan.md#phase35-step3).
- **Phase 4** addresses further performance or scale needs demonstrated after
  the Phase 3.5 capabilities are in place.
  Select only the measures needed for the target workload.
- **Phase 5** covers scientific visualization and queries on directly converted
  data. A usable viewer and an explicit input contract may suffice without a
  separate scale expansion. See the [planning scope](docs/phase4_and_later_scalability_design.md#viewer-phase5-scientific-visualization).

In the Phase 3 reference builds, WebGPU presentation, ordering/composition and same-generation saving
have been accepted for adopted B's full 3,248,901 points within the fixed and finite
manual camera/time scopes of Steps125–126. Step127 connected continuous input,
playback and quality controls within a limited scope, with verified saving.
Step127 did not meet the responsiveness goal. The [closure record](docs/phase3_current_state.md#step127-closure-conditions)
covers the accepted reference results, remaining work and handoff to Phase 3.5.

<a id="standard-viewer"></a>
### Start the standard viewer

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

**Open a scene.** The viewer opens adopted B at view04 with a black background
and SH0/0. Use **場面・保存状態** to select a compatible local SPL4 v2 file
and its matching runtime camera JSON together. The current B profile requires
1280×720, equal focal lengths, a centered principal point, a duration of
33 seconds and a time divisor of 1. **読込み中止** cancels a pending load.
**採用Bを開く** opens the default scene again.

**Choose a view and time.** Drag with the left button to orbit, Ctrl+drag
or use the middle or right button to pan, and scroll to zoom. Use **再生**
and **停止** for playback. Selecting a time from 0 to 33 seconds pauses
playback. **再描画** redraws the scene. **視点リセット** restores the initial
view. **操作取消** or Esc returns to the last committed view and time.

**Choose the base settings.** The viewer reuses quality settings saved in
this browser when available. The defaults are stride 8, a budget of 30,000
and scale 0.5. The [quality controls](demo/js/phase35_f/quality.js) accept the following values.

| Control | 基本設定 (base) | 操作中の上書き / 再生中の上書き (temporary) |
|---|---|---|
| 候補間隔 (stride through original rows) | Integer 1–4,294,967,295 | Same range or **基本を継承** |
| 可視点の予算 (visible splat budget) | Integer 1–4,294,967,295 or **予算なし** | Same integer range or **基本を継承** |
| 内部倍率 (native image scale) | 0.1–1 | 0.05–1 or **基本を継承** |

- **全点（間隔1・予算なし）** sets stride 1 and removes the budget. With
  these effective settings, all 3,248,901 rows of complete B are candidates.
  Time, visibility and pixel contribution still determine what appears.
- **倍率1** sets the base scale to 1 independently. For all rows at 1280×720,
  use both buttons and check the effective settings once motion and playback
  have stopped. Native width and height are rounded from 1280 and 720 times
  the effective scale. The viewer presents that image on a 1280×720 canvas.
- **軽量** resets only the three base values. **全設定を初期化** also resets
  both override groups to their enabled defaults of 8, 30,000 and 0.5.

Enable each override group independently. **基本を継承** leaves that field
unconstrained by its group. During a drag, zoom or time edit, the interaction
group applies. During playback, the playback group applies. Across the base
and active groups, the largest stride, smallest finite budget and smallest
scale win. Stopping playback during a drag leaves the interaction override
active. When both end, the viewer draws the latest view and time at base quality.

The viewer reads the scene once. Changing quality reuses that input and may
grow GPU buffers and images. Reducing quality keeps the larger allocations
for reuse. [Validation2](docs/phase3_current_state.md#phase35-step3-validation2)
confirmed resizing, both orders of ending a drag and playback, and restoration
from v1, v2 and v3 saves. [Validation3](docs/phase3_current_state.md#phase35-step3-validation3)
confirmed a full-population save at 1280×720 during user testing.
Actual VRAM use and full-population playback FPS were not measured.

**Save what is displayed.** Compare **指定** (requested) with **提示** (shown).
Check the time, generation, native size, quality and status. **反映待ち**
means an earlier image may still be visible. Check also for partial input,
invalid rows and GPU errors. For the final image, wait for **確定** at the
intended settings. **表示中の原寸と状態を保存** captures the image on display
at the click, including an intermediate or restored image. Keep the matching
native PNG and `phase35-f-save-v3` JSON. Download either file from its link
if needed before the next save or page exit.

**Restore a view.** Select the v3 or compatible older F v1/v2 JSON under
**場面・保存状態**. For adopted B, the JSON alone is sufficient.
For a local scene, include the original file pair unless
the matching scene is still open. The viewer first shows **復元像**, paused
at the saved effective settings. The next explicit redraw or interaction
uses the saved base settings and any then-active overrides. For example,
a v2 full image can have a lightweight base. Restoring alone leaves the
browser's stored defaults unchanged.

[Step 4](docs/phase3_5_webgpu_redesign_plan.md#phase35-profiles) will add
standalone file selection, drag and drop, other supported inputs and
additional geometry, color and display controls.

Only ordinary WebGPU with fixed-function blending (F) starts here. Old profile
queries and hashes such as `#phase35` show a notice and a link to the plain page.
`/4dgs_gpu_reference.html` and the old `/demo/` paths for the viewer and reference
pages return HTTP 410 with guidance. For reproduction, use the matching
[Phase 3 artifacts](docs/phase3_current_state.md#step127-closure-conditions),
[Step 1 development build and conditions](docs/phase3_current_state.md#phase35-accepted),
[isolated V22 comparison](docs/phase3_current_state.md#phase35-v22) or
[Step 2 Implement1 reference build](../reports/webgpu-4dgs-viewer/phase35/step2/step2-implement1/step2-implement1-report.md).
Keep the corresponding inputs, settings and readers with each version.

### What the user accepted in Step 1

[Design28 and Implement14](docs/phase3_current_state.md#phase35-f-results)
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

The [migration checks](docs/viewer_real_device_validation.md#viewer-step2-migration)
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
