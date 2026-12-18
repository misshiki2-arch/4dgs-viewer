## Current Project State

- See the [canonical current state](../../docs/phase3_current_state.md) and the [Phase 3.5 plan](../../docs/phase3_5_webgpu_redesign_plan.md) in the current Phase 3.5 workspace.
- Corrected Step21 function and Gate D input acceptance for the adopted bundle were user-accepted on 2026-10-25 JST. [CURRENT_STATE §24](../../docs/phase3_current_state.md#corrected-b-handoff) owns the implemented intake/SH0 connection, CPU/browser evidence and bounded acceptance. Adopted B and Gates A–C remain accepted.
- General Viewer freeze remains: Gate D input acceptance alone does not resume Step122/Phase4 or authorize source work. Document review, user research Git/push and Step21 completion processing are complete. Corrected is complete within its adopted scope, including the Phase5 handoff; remaining Viewer duties belong to this project and do not count as unfinished Corrected work. Preserve legacy SH2 and shared 128-byte staging.
- Step122 adopted-B fixed-range numerical/image alignment was user-accepted on 2026-10-30 JST; the implemented `adopted-b-fixed-range` normal-ON startup/capture/comparison was functionally user-accepted on 2026-11-01 JST for the same fixed 65,536 records. Step122 was completed within that adopted scope on 2026-11-02 JST. Follow [CURRENT_STATE §24](../../docs/phase3_current_state.md#step122-adopted-range) for scope, completion evidence and limits, and the [backend contract](../../docs/phase3_webgpu_backend_design.md#step122-adopted-compositing) for implemented numerical/state/policy/frame semantics.
- Step123 finite operation-end rendering was functionally user-accepted and completed on 2026-11-10 JST. Follow the [backend contract](../../docs/phase3_webgpu_backend_design.md#step123-interactive-camera) for implemented operation/display/save semantics and interactive/fixed entry profiles, and [CURRENT_STATE §25](../../docs/phase3_current_state.md#step123-interactive-scope) for evidence, historical waiting-time limits and completion evidence. App owns wiring, controls/camera own input, WebGPU owns math/resources, common contracts own binding, and diagnostics own explicit observation. Keep required safety checks while separating normal display from diagnostics.
- Step124 host composite command reduction and bounded reset-wait improvement were functionally user-accepted and completed on 2026-11-12 JST. Follow the [backend command-bound contract](../../docs/phase3_webgpu_backend_design.md#step124-host-composite-bound) and [CURRENT_STATE §26](../../docs/phase3_current_state.md#step124-host-composite-scope) for the accepted scope, evidence, completion and limits.
- Step125 fixed-full rendering/save was user-accepted and completed on 2026-11-17 JST for adopted B at view04/time16.6, black 1280×720, active SH0/0. Follow the [backend full contract](../../docs/phase3_webgpu_backend_design.md#step125-fixed-full-contract) for row-indexed float32 storage, global order/composition, coverage/completion and same-presented-output capture. [CURRENT_STATE §27](../../docs/phase3_current_state.md#step125-fixed-full-scope) owns evidence, completion and limits. Preserve the separate fixed-range and interactive profiles.
- Step126 was functionally user-accepted and completed within the adopted scope on 2026-12-01 JST for adopted B's full 3,248,901 points at black 1280×720, active SH0/0, stride 1, time divisor 1 and duration 33. It covers one manually committed camera/time state at a time, normal WebGPU presentation and explicit same-generation save. Keep reference-derived initial/reset input, Three.js input after actual free operation, committed-state restoration, observation isolation and presented-output binding as specified in the [backend Step126 contract](../../docs/phase3_webgpu_backend_design.md#step126-manual-initial-camera-contract). Evidence, limits and completion after document review, user research Git, remote verification and progress reflection are in [CURRENT_STATE §28](../../docs/phase3_current_state.md#step126-full-manual-scope).
- Step127 and revised Phase 3 completed within the accepted reference scope on 2026-12-11 JST. On 2026-12-18 JST the user [accepted Phase 3.5 Step 1](../../docs/phase3_current_state.md#phase35-accepted) for ordinary F at the development entry within the stated limits. The default still uses Phase 3. Keep collection and timing separate from ordinary use. [Step 1 closeout and Step 2](../../docs/phase3_current_state.md#phase35-step2) remain pending. Follow the [Phase 3.5 plan](../../docs/phase3_5_webgpu_redesign_plan.md#phase35-start) for authorization and sequencing. The general freeze applies outside authorized work.
- Preserve the already-completed infrastructure from Phase 3 and Steps 118–122 work, including production/diagnostic device separation and production readback-none.
- The Phase 4 scalability document is future design only; it does not start Phase 4, lift the freeze, or authorize source work here.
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
- `viewer_app_gpu.js`: app wiring only
- `gpu_renderer.js`: frame orchestration only
- `gpu_draw_path_selector.js`: draw path policy only
- draw executors: execution only
- `gpu_visible_builder.js`: visible evaluation only
- `gpu_screen_space_builder.js`: screen-space and packed build
- debug/info modules: formatting and display only

## Historical Step35 responsibility direction
- Keep `viewer_app_gpu.js` thin.
- Treat fallback as an independent path.
- Keep candidate generation separated by method.
- Separate candidate policy from visible evaluation.
- Separate visible evaluation from source-item and screen-space build.
- Keep debug assembly out of the main render path where possible.

## External Phase 4 candidate boundary
- External renderer, codec, and streaming methods in the Phase 4 design are unadopted investigation candidates.
- Do not trial or integrate them into the current production path during the freeze.
- Implementation of these external Phase 4 candidates requires explicit release of the applicable freeze and authorization of a new Step for that scope.

## Editing rules for this directory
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
