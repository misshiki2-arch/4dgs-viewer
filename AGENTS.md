# AGENTS.md

## Project purpose
This repository is an experimental browser-based true 4DGS viewer built on Three.js.
The current main viewer entry is `4dgs_gpu_viewer.html`.
The long-term development goal is to evolve the GPU path step by step without breaking the current viewer.

## Program-wide purpose boundary

Follow [the numbered common documents](../4dgs-development-governance/README.md)
and [Viewer rules](docs/governance/viewer-rules-ja.md). For Phase 3.5, apply
[its operating settings](docs/governance/phase35-rules-ja.md). Follow the
[common questions](../4dgs-development-governance/ADVISOR_FAILURE_PREVENTION_CHECKLIST_JA.md),
[Viewer cases](docs/governance/viewer-failure-cases-ja.md) and, for that Phase,
[Phase 3.5 cases](docs/governance/phase35-failure-cases-ja.md).
[PRG](../4dgs-development-governance/50_4DGS_RESEARCH_PROGRAM_GOALS_JA.md)
owns research goals, the converter interface, project boundaries and the
criteria for reconsidering LOD, streaming and compression.

## Viewer phase responsibilities

- Step127 and revised Phase 3 completed on 2026-12-11 JST within the accepted reference scope, including documentation review, user research Git, remote verification and progress reporting. See the [current state and closure record](docs/phase3_current_state.md#step127-migration-reassessment).
- Phase 3.5 owns the redesign needed for usable ordinary rendering, operation, playback and same-generation saving within the declared device, data and quality scope. The [Phase 3.5 plan](docs/phase3_5_webgpu_redesign_plan.md) owns the approved policy. See the [Phase 3.5 status](docs/phase3_current_state.md#phase35-validation-status) for the accepted scope of Step 1 and the pending Step 2 migration.
- For device work, use the [Viewer validation design](docs/viewer_real_device_validation.md) and the applicable Phase settings and execution authorization. See [GOV-ROLE-05](../4dgs-development-governance/00_GOVERNANCE_AND_ROLE_BOUNDARIES_JA.md#gov-role-05).
- Phase 4 adds performance, efficiency and scale once the Phase 3.5 foundation is established. Classify GPU work by its purpose and apply the existing quality, approximation-error, resource and necessity criteria to additional optimizations.
- Viewer Phase 5 **Scientific Visualization（科学可視化）** is a user-approved future planning scope for displaying and querying directly converted SPH data in free-viewpoint and time-series use. Its policy and evaluation boundary are owned by [the Phase 5 design section](docs/phase4_and_later_scalability_design.md#viewer-phase5-scientific-visualization).
- This planning approval starts no implementation or Step and changes none of the adopted Step acceptance scopes. Converter research and acceptance follow their own plan; Viewer phase order is not a prerequisite for them. Viewer Phase 5 is distinct from direct conversion itself and from Corrected's Phase 5.

## Workspace and scope of this file

Phase 3.5 work and its canonical documents are in `/home/demo/work/GaussianSplats3D_phase35` on `phase35-webgpu-redesign`. Preserve `/home/demo/work/GaussianSplats3D` on `phase3-webgpu-compute-prototype` for the accepted Phase 3 reference and existing WIP. See the [workspace and start conditions](docs/phase3_5_webgpu_redesign_plan.md#phase35-start).

This file owns repository-wide implementation rules and routes work to the applicable documents.
Use more local `AGENTS.md` files for directory-specific implementation rules.

## Corrected reference routing after main integration

- For current Corrected source/document review, use `/home/demo/work/4d-gaussian-splatting_main` on `main`; the [canonical routing table](../4d-gaussian-splatting_main/docs/corrected_camera_intrinsics_retraining_plan.md#main-integration-and-reference-routing) owns the folder roles.
- Preserve `/home/demo/work/4d-gaussian-splatting_corrected_v1` as the historical B execution/source worktree and `/home/demo/work/4d-gaussian-splatting` as original A. Do not edit both plan copies or substitute main into saved identity-bound execution records.
- The adopted checkpoint/SPL4/Reference paths remain unchanged. See the [updated handoff v2](../reports/webgpu-4dgs-viewer/corrected-completion-handoff-20261025/viewer-restart-handoff-v2.txt). Its 2026-10-25 predecessor is historical; current Viewer scope/WIP/acceptance remain owned by this repository's live documents and approved instructions.

## Current freeze and future-design boundary
- The canonical current-state record is `docs/phase3_current_state.md`.
- The user accepted Corrected Step21 function and Gate D input acceptance for the adopted bundle on 2026-10-25 JST. [CURRENT_STATE §24](docs/phase3_current_state.md#corrected-b-handoff) owns the implemented intake/SH0 connection, CPU/browser evidence and bounded acceptance. Adopted B and Gates A–C remain accepted.
- The general Viewer freeze remains outside explicitly authorized work. Step21 acceptance alone did not renumber Viewer work or resume Step122/Phase4. Document review, user research Git/push and Step21 completion processing are complete. Corrected is complete within its adopted scope, including the Phase5 handoff; remaining Viewer duties belong to this project and do not count as unfinished Corrected work. Preserve legacy SH2 and the shared 128-byte staging contract.
- Step122 adopted-B fixed-range numerical/image alignment was user-accepted on 2026-10-30 JST; the implemented `adopted-b-fixed-range` normal-ON startup/capture/comparison was functionally user-accepted on 2026-11-01 JST for the same fixed 65,536 records. Step122 was completed within that adopted scope on 2026-11-02 JST. [CURRENT_STATE §24](docs/phase3_current_state.md#step122-adopted-range) owns scope, completion evidence and limits; the [backend contract](docs/phase3_webgpu_backend_design.md#step122-adopted-compositing) owns implemented numerical/state/policy/frame semantics.
- Step123 operation-end rendering for the adopted finite population was functionally user-accepted and completed on 2026-11-10 JST. Follow the [backend contract](docs/phase3_webgpu_backend_design.md#step123-interactive-camera) for implemented operation/display/save semantics and the distinct interactive/fixed entry profiles; [CURRENT_STATE §25](docs/phase3_current_state.md#step123-interactive-scope) owns Prepare6/8/10 evidence, historical waiting-time limits and completion evidence.
- Step124 host composite command reduction and bounded reset-wait improvement were functionally user-accepted and completed on 2026-11-12 JST. [CURRENT_STATE §26](docs/phase3_current_state.md#step124-host-composite-scope) owns the fixed-range evidence, completion record and remaining limits; the [backend contract](docs/phase3_webgpu_backend_design.md#step124-host-composite-bound) owns the safe command bound and preserved semantics.
- Step125 adopted-B fixed-full rendering, same-generation saving and matched full-CUDA image agreement were user-accepted and completed on 2026-11-17 JST for view04/time16.6, black 1280×720, active SH0/0. [CURRENT_STATE §27](docs/phase3_current_state.md#step125-fixed-full-scope) owns the evidence, completion and limits. The [backend contract](docs/phase3_webgpu_backend_design.md#step125-fixed-full-contract) owns complete row evaluation, global order/composition and presented-output save binding.
- Step126 was functionally user-accepted and completed within the adopted scope on 2026-12-01 JST for adopted B's full 3,248,901 points at black 1280×720, active SH0/0, stride 1, time divisor 1 and duration 33. It covers one manually committed camera/time state at a time, normal WebGPU presentation and explicit same-generation save. [CURRENT_STATE §28](docs/phase3_current_state.md#step126-full-manual-scope) owns the evidence, limits and completion record after document review, user research Git, remote verification and progress reflection. Follow the [backend Step126 contract](docs/phase3_webgpu_backend_design.md#step126-manual-initial-camera-contract) for input origin, cancellation, resources and save binding.
- Step127 has bounded continuous-operation and save evidence. In that Phase 3 reference version, ordinary operation and playback fell short of the usability goal. The accepted reference results, cause analysis, support-tool decisions and handoff are recorded in the [Step127 closure record](docs/phase3_current_state.md#step127-closure-conditions).
- The general freeze remains in effect outside explicitly authorized work, including general performance, unrelated sort/compositor changes and scalability, LOD, streaming and higher/temporal SH activation. Cross-Step cleanup, Phase 3.5 work and any real-device execution each require explicit authorization. The SPH direct-conversion project remains frozen under its own plan.
- Preserve the already-completed infrastructure from Phase 3 and Steps 118–122 work, including production/diagnostic device separation and production readback-none.
- `docs/phase4_and_later_scalability_design.md` records future Viewer design candidates; it does not start Phase 4, lift the freeze, or authorize implementation.
- External methods named in that document are unadopted investigation or design-spike candidates, not implementation contracts.
- Do not carry a Phase number, ticket, or design from another project into this Viewer project.
- Documentation Sync is limited to the expressly named documents and remains separate from source implementation.

## Approved Phase 3.5 redesign scope

The 2026-12-17 Design27 policy is incorporated in the Phase 3.5 plan.
Its ordinary path uses the true 4D evaluator, pinned Radix components and
fixed-function blending F. Loading through saving must work independently of
research collection and later validation. The plan replaces all-row startup
focus, audit/proof dependencies and cancellation of an already-retained save
merely because a later generation is shown.

On 2026-12-18 JST the user [accepted Step 1](docs/phase3_current_state.md#phase35-accepted)
for Implement14's ordinary F path at the development entry within the documented limits.
Implement16 and Implement17 are separate collection and timing tools.
The default still uses the Phase 3 renderer. [Step 1 closeout and Step 2](docs/phase3_current_state.md#phase35-step2) remain pending.

Preservation rules protect unrelated behavior and
historical consumers; they do not require preserving superseded internals.
A one-time small interaction-information readback, if needed, is separate from
steady-state production readback-none. Existing SH2, independent fallback and
128-byte staging consumers remain protected. Implementation and real-device
execution still need their own authorized scope.

## Main architecture principles
- Keep `viewer_app_gpu.js` thin. It is a wiring and orchestration file, not the place for new rendering logic.
- Keep rendering math, screen-space build, draw path policy, draw execution, and debug formatting separated.
- Treat fallback as an independent path, not as an unnamed `else` branch.
- Keep candidate generation separated by method.
- Do not mix debug-only logic into the main render path unless strictly necessary.

## Editing policy
- Prefer incremental changes over broad refactors.
- Default to one-file-at-a-time changes for local work. A separately authorized Phase 3.5 redesign may span modules where needed to connect the reviewed rendering path within its approved scope.
- Preserve public APIs unless explicitly requested to change them.
- Preserve current working behavior first, then improve internal boundaries.
- Do not rename files, exported functions, or public return fields unless explicitly requested.
- Do not rewrite unrelated files.

## Validation policy
When making a code change:
- keep the viewer runnable
- preserve existing contracts unless explicitly requested otherwise
- preserve existing return shapes unless explicitly requested otherwise
- avoid behavior changes and structure changes in the same step when possible
- report possible side effects after edits

## Git policy
- Research Git responsibilities follow GOV-GIT-02 and [USR-GIT-01/03](../4dgs-development-governance/40_USER_GIT_AND_ACCEPTANCE_RUNBOOK_JA.md).
- Treat `.codex/` as local-only state unless explicitly requested otherwise.
- Ignore unrelated untracked local files unless they are directly relevant to the task.

## Communication policy
- For design work, start with explanation or plan mode before editing.
- For implementation work, keep edits as small as possible.
- If a task would require touching many files, first propose the file list and edit order.
- After editing, report changed files, summary of changes, and possible side effects.
