## Current Project State

- See the [canonical current state](../../docs/phase3_current_state.md) and the [Phase 3.5 plan](../../docs/phase3_5_webgpu_redesign_plan.md) for the [accepted scope](../../docs/phase3_current_state.md#phase35-final-acceptance).
- Corrected Step21 function and Gate D input acceptance for the adopted bundle were user-accepted on 2026-10-25 JST. [CURRENT_STATE §24](../../docs/phase3_current_state.md#corrected-b-handoff) owns the implemented intake/SH0 connection, CPU/browser evidence and bounded acceptance. Adopted B and Gates A–C remain accepted.
- General Viewer freeze remains: Gate D input acceptance alone does not resume Step122/Phase4 or authorize source work. Document review, user research Git/push and Step21 completion processing are complete. Corrected is complete within its adopted scope, including the Phase5 handoff; remaining Viewer duties belong to this project and do not count as unfinished Corrected work. Reproduce legacy SH2 and the shared 128-byte staging layout in the corresponding recorded versions.
- Step122 adopted-B fixed-range numerical/image alignment was user-accepted on 2026-10-30 JST; the implemented `adopted-b-fixed-range` normal-ON startup/capture/comparison was functionally user-accepted on 2026-11-01 JST for the same fixed 65,536 records. Step122 was completed within that adopted scope on 2026-11-02 JST. Follow [CURRENT_STATE §24](../../docs/phase3_current_state.md#step122-adopted-range) for scope, completion evidence and limits, and the [backend contract](../../docs/phase3_webgpu_backend_design.md#step122-adopted-compositing) for implemented numerical/state/policy/frame semantics.
- Step123 finite operation-end rendering was functionally user-accepted and completed on 2026-11-10 JST. For that version, follow the [backend contract](../../docs/phase3_webgpu_backend_design.md#step123-interactive-camera) for implemented operation/display/save semantics and interactive/fixed entry profiles, and [CURRENT_STATE §25](../../docs/phase3_current_state.md#step123-interactive-scope) for evidence, historical waiting-time limits and completion evidence. App owns wiring, controls/camera own input, WebGPU owns math/resources, common contracts own binding, and diagnostics own explicit observation. Keep required safety checks while separating normal display from diagnostics.
- Step124 host composite command reduction and bounded reset-wait improvement were functionally user-accepted and completed on 2026-11-12 JST. Follow the [backend command-bound contract](../../docs/phase3_webgpu_backend_design.md#step124-host-composite-bound) and [CURRENT_STATE §26](../../docs/phase3_current_state.md#step124-host-composite-scope) for the accepted scope, evidence, completion and limits.
- Step125 fixed-full rendering/save was user-accepted and completed on 2026-11-17 JST for adopted B at view04/time16.6, black 1280×720, active SH0/0. Follow the [backend full contract](../../docs/phase3_webgpu_backend_design.md#step125-fixed-full-contract) for row-indexed float32 storage, global order/composition, coverage/completion and same-presented-output capture. [CURRENT_STATE §27](../../docs/phase3_current_state.md#step125-fixed-full-scope) owns evidence, completion and limits. Fixed-range and interactive profiles were separate in that reference.
- Step126 was functionally user-accepted and completed within the adopted scope on 2026-12-01 JST for adopted B's full 3,248,901 points at black 1280×720, active SH0/0, stride 1, time divisor 1 and duration 33. It covers one manually committed camera/time state at a time, normal WebGPU presentation and explicit same-generation save. For Step126 reproduction, keep reference-derived initial/reset input, Three.js input after actual free operation, committed-state restoration, observation isolation and presented-output binding as specified in the [backend Step126 contract](../../docs/phase3_webgpu_backend_design.md#step126-manual-initial-camera-contract). Evidence, limits and completion after document review, user research Git, remote verification and progress reflection are in [CURRENT_STATE §28](../../docs/phase3_current_state.md#step126-full-manual-scope).
- Step127 and revised Phase 3 closed within the accepted reference scope on 2026-12-11 JST. On 2026-12-18 JST [Step 1](../../docs/phase3_current_state.md#phase35-accepted) completed after user acceptance of ordinary F at the development entry, user Git, remote verification and progress reporting.
- [Step 2 Implement2](../../docs/phase3_current_state.md#phase35-step2) passed implementation and offline review. The [plain standard page](../../README.md#standard-viewer) starts only ordinary F via `phase35_f/entry.js`. Under the [revised plan](../../docs/phase3_5_webgpu_redesign_plan.md#phase35-cleanup), the old reference app, profiles and evaluation hooks are retired. The [migration checks](../../docs/viewer_real_device_validation.md#viewer-step2-migration) ended on 2026-12-19 JST with no runs left. The user [accepted Step 2 functionality](../../docs/phase3_current_state.md#phase35-step2-acceptance) within scope on 2026-12-20 JST. [Step 2 closeout](../../docs/phase3_current_state.md#phase35-step2-completion) is complete.
- [Revised Step 3 Implement2](../../docs/phase3_current_state.md#phase35-step3-implement2) passed [implementation and offline review](../../../reports/webgpu-4dgs-viewer/phase35/step3/step3-implement2/step3-implement2-advisor-result-review.md) under [Design2](../../../reports/webgpu-4dgs-viewer/phase35/step3/step3-design2/step3-design2-advisor-result-review.md). Read B once and share the source and derived rows. Apply integer stride to original rows. Keep budget and scale independent. Preserve valid exclusions, original rows, global order and F across partitions.
- Full population is a base setting. Combine active motion and playback overrides, then return to the latest pose and time when both end. Step 3 used v3 for the displayed generation. Step 4 Implement1 used v4 and export-v1. [Step 4 Implement2 + Fix1](../../docs/phase3_current_state.md#phase35-step4-implement2) wrote save-v5 and export-v2. [Implement3 + Fix2](../../docs/phase3_current_state.md#phase35-step4-playback-results) writes save-v6 and export-v3. Read earlier versions with their own sizing and projection rules. Restore the saved effective image first, including compatible F v1/v2/v3 saves. Use the restored configuration for the next explicit action. See the [Step 4 input, sizing and output controls](../../README.md#standard-viewer).
- [Validation1](../../docs/phase3_current_state.md#phase35-step3-validation1) used the earlier two-mode Implement1 plus Fix1. Its four full and one lightweight save pairs belong to that build. [Validation2 and Validation3](../../docs/viewer_real_device_validation.md#viewer-step3-full) support the [user's functional acceptance of revised Step 3](../../docs/phase3_current_state.md#phase35-step3-acceptance) for adopted B on the research workstation on 2026-12-20 JST. No runs remain. [Step 3 closeout](../../docs/phase3_current_state.md#phase35-step3-completion) is complete. The [Step 4 handoff](../../docs/phase3_current_state.md#phase35-step4-handoff) records the Design1 report and the advisor's withdrawal of the recommendation to implement it as written. The user approved the [Design2 policy](../../../reports/webgpu-4dgs-viewer/phase35/step4/step4-design2/step4-design2-advisor-policy.md). The [Step 4 Design2 report](../../../reports/webgpu-4dgs-viewer/phase35/step4/step4-design2/step4-design2-report.md) passed [advisor review](../../../reports/webgpu-4dgs-viewer/phase35/step4/step4-design2/step4-design2-advisor-result-review.md). [Step 4 Implement1](../../docs/phase3_current_state.md#phase35-step4-implement1) passed [implementation and offline review](../../../reports/webgpu-4dgs-viewer/phase35/step4/step4-implement1/step4-implement1-advisor-result-review.md). See [Implement1 device evidence](../../docs/phase3_current_state.md#phase35-step4-validation) and [V6 user feedback](../../docs/phase3_current_state.md#phase35-step4-design3). The user [accepted Step 4 functionality](../../docs/phase3_current_state.md#phase35-step4-acceptance) within the stated limits. [Step 4 closed](../../docs/phase3_current_state.md#phase35-step4-completion) on 2026-12-22 JST. The user accepted Phase 3.5 on 2026-12-23 JST.
- The [approved Design3 policy](../../docs/phase3_5_webgpu_redesign_plan.md#phase35-controls) separates input conventions, display adjustments and [reusable settings](../../docs/phase3_5_webgpu_redesign_plan.md#phase35-settings) from image restoration. Fixed dimensions specify the final size at normal quality. The [Design3 report](../../../reports/webgpu-4dgs-viewer/phase35/step4/step4-design3/step4-design3-report.md) and [addendum](../../../reports/webgpu-4dgs-viewer/phase35/step4/step4-design3/step4-design3-review1-response.md) passed [advisor review](../../../reports/webgpu-4dgs-viewer/phase35/step4/step4-design3/step4-design3-advisor-result-review.md). The addendum governs temporary sizing, settings fields and JSON parsing. In both sizing modes, `normalRatio` uses normal render dimensions. In viewer-settings v2, `display.playback` still controls temporary quality. Use `transport.rate` and `transport.maxFps` for speed and the display cap. Preserve v1 settings support.
- [Design4](../../docs/phase3_5_webgpu_redesign_plan.md#phase35-playback) is implemented. Separate the input time conversion, seconds per display unit, speed and display cap. Preserve the [paused image and next playback conditions](../../docs/phase3_5_webgpu_redesign_plan.md#phase35-resume-playback). [V9 feedback](../../docs/phase3_current_state.md#phase35-step4-design4) covers Implement2 + Fix1. [V14](../../docs/phase3_current_state.md#phase35-step4-validation14) covers the corrected viewer. The general freeze applies outside authorized work.
- Follow the [lifecycle](../../docs/viewer_phase_lifecycle_design.md#viewer-lifetimes). Protect input meaning, time evaluation, the mapping to source records and displayed-state save binding. Keep production and diagnostic devices separate and steady-state production free of readback. Preserve historical builds and readers without requiring legacy profiles, WebGL2 or the 128-byte staging layout in active delivery or regression. Step 4 carries forward [known SH2 and other color semantics](../../docs/phase3_5_webgpu_redesign_plan.md#phase35-profiles) on WebGPU.
- The [handoff](../../docs/viewer_phase_lifecycle_design.md#viewer-phase35-handoff) records future scope. The freeze remains in effect. [Phase 3.5 delegation](../../docs/governance/phase35-rules-ja.md#phase35-closeout) ends with closeout. Do not reuse device authorizations.
- Any older current goal or next step statement in this file is historical guidance, not authorization to resume that numbered Step.
- Do not choose or implement a new Step from stale text. The user and design-management conversation must first fix its objective, success condition, non-goals, owner, preserved contracts, and stop conditions.
- Unless explicitly asked to update design documentation, CODEX should report design impact and leave current-state and next-Step document changes to the design-management workflow.

# AGENTS.md

## Scope of this file
This file defines local rules for `demo/js`.
These rules are more specific than the repository root `AGENTS.md` and apply to viewer implementation work in this directory.

## Current main viewer context
- The current main viewer entry is `4dgs_gpu_viewer.html`.
- This directory contains the current GPU viewer implementation and historical Step35 responsibility guidance.

## Historical Step35 implementation guidance
- This section records the historical Step35 boundary discipline. Follow the approved Phase 3.5 plan and separately authorized instructions for Phase 3.5 sequencing and scope.
- Step35 was implemented incrementally.
- Prefer boundary fixing before deeper optimization.
- Avoid broad refactors.
- Keep one-file-at-a-time edits by default.
- Preserve current behavior whenever possible.
- Do not infer a current implementation stage from this historical guidance.

## Preferred responsibility boundaries

For ordinary F, keep entry selection, UI and camera, GPU work, displayed state and saving distinct. Evaluate shared code against the functions that currently need it. Report unsupported WebGPU or a lost device without launching a legacy renderer.

The following list describes the older modules in the builds that use them.

- `viewer_app_gpu.js`: app wiring only
- `gpu_renderer.js`: frame orchestration only
- `gpu_draw_path_selector.js`: draw path policy only
- draw executors: execution only
- `gpu_visible_builder.js`: visible evaluation only
- `gpu_screen_space_builder.js`: screen-space and packed build
- debug/info modules: formatting and display only

## Historical Step35 responsibility direction
- Keep `viewer_app_gpu.js` thin.
- In Step35, fallback ran independently. This applied to the historical build.
- Keep candidate generation separated by method.
- Separate candidate policy from visible evaluation.
- Separate visible evaluation from source-item and screen-space build.
- Keep debug assembly out of the main render path where possible.

## External Phase 4 candidate boundary
- External renderer, codec, and streaming methods in the Phase 4 design are unadopted investigation candidates.
- Do not trial or integrate them into the current production path during the freeze.
- Implementation of these external Phase 4 candidates requires explicit release of the applicable freeze and authorization of a new Step for that scope.

## Editing rules for this directory
The legacy API rules below govern local edits to the corresponding consumers. They impose no obligation to ship retired paths.
- Preserve `getVisibleBuildConfig(...)` contract unless explicitly requested otherwise.
- Preserve `buildVisibleSplats(...)` contract unless explicitly requested otherwise.
- Preserve existing return shapes unless explicitly requested otherwise.
- Do not change draw/debug output fields unless explicitly requested.
- Do not mix draw path policy and draw execution in the same module unless explicitly requested.
- For local edits, keep boundary changes focused. A separately authorized Phase 3.5 redesign follows the reviewed scope for the connected path across modules.

## Historical Step35 order guidance
After the freeze is explicitly lifted and a new Step explicitly reuses this guidance:
1. explain the smallest safe boundary to edit
2. identify the single file to touch first
3. keep the first edit minimal
4. validate behavior before moving to the next file

## Reporting rules
After each edit in this directory, report:
1. changed files
2. summary of changes
3. possible side effects
4. whether public contracts were preserved
