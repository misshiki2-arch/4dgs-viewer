# AGENTS.md

## Project purpose
This repository is an experimental browser-based true 4DGS viewer built on Three.js.
The current main viewer entry is `4dgs_gpu_viewer.html`.
The long-term development goal is to evolve the GPU path step by step without breaking the current viewer.

## Program-wide purpose boundary

- The program-wide research goal and project roles are owned by [`50_4DGS_RESEARCH_PROGRAM_GOALS_JA.md`](../4dgs-development-governance/50_4DGS_RESEARCH_PROGRAM_GOALS_JA.md); the project purpose above is Viewer-specific.
- The Viewer consumes and validates direct-conversion results. It is neither the program's central research result nor the owner of the direct converter.
- Keep the direct converter separate and connect it through explicit canonical format, manifest, provenance, particle identity, time, and physical-attribute interfaces.
- Viewer Phase and Step identifiers remain local to this repository and must not be reused for the direct converter or the research program.
- LOD, streaming, and compression are not current mandatory implementations. Re-evaluate them as separately authorized responsibilities only if measured real-time use does not hold.

## Viewer phase responsibilities

- The user accepted the Step127 and revised Phase 3 closure results on 2026-12-11 JST. The reference covers WebGPU rendering, bounded manual operation, same-generation saving and verified constraints under the adopted conditions. Document review, user research Git and progress reporting remain pending. Follow the [current state and closure record](docs/phase3_current_state.md#step127-migration-reassessment).
- Phase 3.5 owns the redesign needed for usable ordinary rendering, operation and playback. Retain the accepted exact full-scene path and document effective point/quality settings for matched comparisons. Design can proceed under separate authorization. Implementation and old/new performance comparison require completed cross-Step cleanup and separate authorization. See the [Phase 3.5 plan](docs/phase3_5_webgpu_redesign_plan.md).
- Phase 4 adds performance, efficiency and scale once the Phase 3.5 foundation is established. Classify GPU work by its purpose and apply the existing quality, approximation-error, resource and necessity criteria to additional optimizations.
- Viewer Phase 5 **Scientific Visualization（科学可視化）** is a user-approved future planning scope for displaying and querying directly converted SPH data in free-viewpoint and time-series use. Its policy and evaluation boundary are owned by [the Phase 5 design section](docs/phase4_and_later_scalability_design.md#viewer-phase5-scientific-visualization).
- This planning approval starts no implementation or Step and changes none of the adopted Step acceptance scopes. Converter research and acceptance follow their own plan; Viewer phase order is not a prerequisite for them. Viewer Phase 5 is distinct from direct conversion itself and from Corrected's Phase 5.

## Scope of this file
This file defines repository-wide rules.
Use this file for project-level instructions that should remain valid across multiple steps.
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
- Step127 has bounded continuous-operation and save evidence. Ordinary operation and playback remain below the usability goal. The accepted reference results, cause analysis, support-tool decisions and handoff are recorded in the [Step127 closure record](docs/phase3_current_state.md#step127-closure-conditions).
- The general freeze remains in effect outside explicitly authorized work, including general performance, unrelated sort/compositor changes and scalability, LOD, streaming and higher/temporal SH activation. Cross-Step cleanup, Phase 3.5 work and any real-device execution each require explicit authorization. The SPH direct-conversion project remains frozen under its own plan.
- Preserve the already-completed infrastructure from Phase 3 and Steps 118–122 work, including production/diagnostic device separation and production readback-none.
- `docs/phase4_and_later_scalability_design.md` records future Viewer design candidates; it does not start Phase 4, lift the freeze, or authorize implementation.
- External methods named in that document are unadopted investigation or design-spike candidates, not implementation contracts.
- Do not carry a Phase number, ticket, or design from another project into this Viewer project.
- Documentation Sync is limited to the expressly named documents and remains separate from source implementation.

## Main architecture principles
- Keep `viewer_app_gpu.js` thin. It is a wiring and orchestration file, not the place for new rendering logic.
- Keep rendering math, screen-space build, draw path policy, draw execution, and debug formatting separated.
- Treat fallback as an independent path, not as an unnamed `else` branch.
- Keep candidate generation separated by method.
- Do not mix debug-only logic into the main render path unless strictly necessary.

## Editing policy
- Prefer incremental changes over broad refactors.
- Default to one-file-at-a-time changes unless explicitly requested otherwise.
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
- Do not stage, commit, or push unless explicitly requested.
- Treat `.codex/` as local-only state unless explicitly requested otherwise.
- Ignore unrelated untracked local files unless they are directly relevant to the task.

## Communication policy
- For design work, start with explanation or plan mode before editing.
- For implementation work, keep edits as small as possible.
- If a task would require touching many files, first propose the file list and edit order.
- After editing, report changed files, summary of changes, and possible side effects.
