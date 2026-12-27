# AGENTS.md

## Project purpose
This repository is an experimental browser-based true 4DGS viewer built on Three.js. It also hosts the integrated Phase 5 research plan.
The current main viewer entry is `4dgs_gpu_viewer.html`.
The long-term development goal is to evolve the GPU path step by step without breaking the current viewer.

## Program-wide purpose boundary

Follow [the numbered common documents](../4dgs-development-governance/README.md)
and [Viewer rules](docs/governance/viewer-rules-ja.md). For Phase 3.5, see
[the settings through closeout](docs/governance/phase35-rules-ja.md#phase35-closeout). They do not carry over to later phases. Follow the
[common questions](../4dgs-development-governance/ADVISOR_FAILURE_PREVENTION_CHECKLIST_JA.md),
[Viewer cases](docs/governance/viewer-failure-cases-ja.md) and, for that Phase,
[Phase 3.5 cases](docs/governance/phase35-failure-cases-ja.md).
[PRG](../4dgs-development-governance/50_4DGS_RESEARCH_PROGRAM_GOALS_JA.md)
owns research goals, module and project boundaries and the
criteria for reconsidering LOD, streaming and compression.

## Viewer phase responsibilities

- Step127 and revised Phase 3 completed on 2026-12-11 JST within the accepted reference scope, including documentation review, user research Git, remote verification and progress reporting. See the [current state and closure record](docs/phase3_current_state.md#step127-migration-reassessment).
- The user [accepted Phase 3.5](docs/phase3_current_state.md#phase35-final-acceptance) on 2026-12-23 JST. [Closeout](../reports/webgpu-4dgs-viewer/phase35/phase35-completion1/phase35-completion-report.md) is complete. The redesign delivered ordinary rendering, operation, playback and same-generation saving within the declared device, data and quality scope. The [Phase 3.5 plan](docs/phase3_5_webgpu_redesign_plan.md) owns the approved policy. See the [Phase 3.5 status](docs/phase3_current_state.md#phase35-validation-status) for the accepted scope of Steps 1 and 2 and the [Step 3 acceptance](docs/phase3_current_state.md#phase35-step3-acceptance).
- For device work, use the [Viewer validation design](docs/viewer_real_device_validation.md) and the applicable Phase settings and execution authorization. See [GOV-ROLE-05](../4dgs-development-governance/00_GOVERNANCE_AND_ROLE_BOUNDARIES_JA.md#gov-role-05).
- Phase 3.5 includes any capacity changes or partitioning needed for the supported inputs and settings, including adopted B's full population. Phase 4 addresses further needs for speed, efficiency or scale demonstrated by measurement. Phase 5 needs only the scale required by its input. Classify GPU work by its purpose and apply the existing quality, approximation-error, resource and necessity criteria to additional optimizations.
- [Phase 5](docs/phase5_research_and_scivis_plan.md) combines SPH direct conversion, numerical evaluation and scientific visualization. Use its own six Steps. Preserve earlier converter and Viewer records and keep Corrected's numbering separate.

## Phase 5 work

Follow the [scientific data contract](docs/phase5_scientific_data_contract.md), [evaluation plan](docs/phase5_evaluation_and_references.md), [Phase 5 rules](docs/governance/phase5-rules-ja.md) and [review questions](docs/governance/phase5-failure-cases-ja.md). The independent [`science/`](science/) package owns physical meaning, conversion, correspondence and numerical error. Under the [revised Step 2 plan](docs/phase5_research_and_scivis_plan.md#phase5-step2), keep model generation, fitting, point and line field evaluation and comparison decisions offline. The standard WebGPU F path owns observation, selection, source queries, access to relevant precomputed results, saving and restoration. Preserve the [former converter workspace](../sph-to-4d-gaussians/README.md) in place.

Use [Step 1 Design2](../reports/webgpu-4dgs-viewer/phase5/step1/step1-design2/step1-design2-report.md#L5-L19) for the scope of the revision to Design1. [Design2 passed advisor review](../reports/webgpu-4dgs-viewer/phase5-overall-design2/phase5-overall-design2-advisor-review.md). The [documentation update](../reports/webgpu-4dgs-viewer/phase5/step1/step1-docsync1/step1-docsync1-advisor-review.md) also passed advisor review. See the [current scope](docs/phase3_current_state.md#phase5-status). On 2026-12-26 JST the user [accepted Step 1 functionality](../reports/webgpu-4dgs-viewer/phase5/step1/step1-docsync2/user-acceptance.md) for the [documented Aso outputs, comparison and observation workflow](docs/phase3_current_state.md#phase5-step1-acceptance). Keep raw values, coefficients, physical fields and displayed colors distinct. Solver fidelity and continuous 4D remain open.

The earlier Phase 5 delegation ended with the [Design1 review](../reports/webgpu-4dgs-viewer/phase5/step1/step1-design1/step1-design1-advisor-result-review.md#L43-L47). The [user’s request](../reports/webgpu-4dgs-viewer/phase5-overall-design2/user-request.md) authorized direct coordination with the designated VS Code SE under [GOV-ROLE-06](docs/governance/phase5-rules-ja.md#phase5-delegation) for Design2 and DocSync1. That assignment and the later implementation and device assignments have ended. The acceptance documentation assignment ended with [advisor review](../reports/webgpu-4dgs-viewer/phase5/step1/step1-docsync2/step1-docsync2-advisor-review.md). [Step 1 closeout](../reports/webgpu-4dgs-viewer/phase5/step1/step1-completion1/step1-completion-report.md) is complete.

The [Step 2 documentation and design assignment](../reports/webgpu-4dgs-viewer/phase5/step2/step2-docsync1/user-approval.md) ended with the advisor’s [final Design1 review](../reports/webgpu-4dgs-viewer/phase5/step2/step2-design1/step2-design1-advisor-result-review.md#L38-L40). The separate [implementation and evaluation assignment](../reports/webgpu-4dgs-viewer/phase5/step2/step2-implement1/user-approval.md) ended with the [V1 technical review](../reports/webgpu-4dgs-viewer/phase5/step2/step2-prepare-validation1/step2-validation1-advisor-result-review.md). [Step 2 Implement1 + Fix1](docs/phase3_current_state.md#phase5-step2-handoff) and the numerical comparison are complete. The advisor [withdrew the recommendation for final user review](../reports/webgpu-4dgs-viewer/phase5/step2/step2-design2/step2-design2-advisor-policy.md#L52-L58). [DocSync3 and its supplement](../reports/webgpu-4dgs-viewer/phase5/step2/step2-docsync3/step2-docsync3-advisor-review.md) and [Design2](../reports/webgpu-4dgs-viewer/phase5/step2/step2-design2/step2-design2-advisor-result-review.md) passed review. Implement2 retired the experiment panel, field worker and field publication. Fix2 widened the two range inputs. Preserve the [v1/v2 records, restored first image and query history](docs/phase5_scientific_data_contract.md#phase5-step2-save).

On 2026-12-27 JST the user [accepted Step 2 functionality](../reports/webgpu-4dgs-viewer/phase5/step2/step2-docsync4/user-acceptance.md) within the [documented limits](docs/phase3_current_state.md#phase5-step2-acceptance). The [DocSync4 assignment](../reports/webgpu-4dgs-viewer/phase5/step2/step2-docsync4/step2-docsync4-instruction.txt) with the [designated VS Code SE](../reports/webgpu-4dgs-viewer/phase5/step2/step2-docsync4/dispatch-target.json) ends when the advisor reviews [this status update](../reports/webgpu-4dgs-viewer/phase5/step2/step2-docsync4/step2-docsync4-supplement-instruction.txt). See the [Phase 5 scope and end conditions](docs/governance/phase5-rules-ja.md#phase5-delegation). The advisor [approved the 15-document update](../reports/webgpu-4dgs-viewer/phase5/step2/step2-docsync4/step2-docsync4-advisor-review.md) on 2026-12-27 JST. The former SPH workspace changes cover only integration guidance in AGENTS, README and current state. Previous dependency, implementation and device permissions have ended. The user’s research Git commit and push, remote verification and progress updates remain pending. [Step 3](docs/phase5_research_and_scivis_plan.md#phase5-step3) has not started.

## Workspace and scope of this file

Phase 3.5 work and its canonical documents are in `/home/demo/work/GaussianSplats3D_phase35` on `phase35-webgpu-redesign`. Preserve `/home/demo/work/GaussianSplats3D` on `phase3-webgpu-compute-prototype` for the accepted Phase 3 reference and existing WIP. See the [workspace and start conditions](docs/phase3_5_webgpu_redesign_plan.md#phase35-start).

This file owns repository-wide implementation rules and routes work to the applicable documents.
Use more local `AGENTS.md` files for directory-specific implementation rules.

## Corrected reference routing after main integration

- For current Corrected source/document review, use `/home/demo/work/4d-gaussian-splatting_main` on `main`; the [canonical routing table](../4d-gaussian-splatting_main/docs/corrected_camera_intrinsics_retraining_plan.md#main-integration-and-reference-routing) owns the folder roles.
- Preserve `/home/demo/work/4d-gaussian-splatting_corrected_v1` as the historical B execution/source worktree and `/home/demo/work/4d-gaussian-splatting` as original A. Do not edit both plan copies or substitute main into saved identity-bound execution records.
- The adopted checkpoint/SPL4/Reference paths remain unchanged. See the [updated handoff v2](../reports/webgpu-4dgs-viewer/corrected-completion-handoff-20261025/viewer-restart-handoff-v2.txt). Its 2026-10-25 predecessor is historical; current Viewer scope/WIP/acceptance remain owned by this repository's live documents and approved instructions.

## Current freeze and future-design boundary

The Step21 and Phase 3 contracts below describe their recorded builds. They do not add deployment requirements to ordinary F.
- The canonical current-state record is `docs/phase3_current_state.md`.
- The user accepted Corrected Step21 function and Gate D input acceptance for the adopted bundle on 2026-10-25 JST. [CURRENT_STATE §24](docs/phase3_current_state.md#corrected-b-handoff) owns the implemented intake/SH0 connection, CPU/browser evidence and bounded acceptance. Adopted B and Gates A–C remain accepted.
- The general Viewer freeze remains outside explicitly authorized work. Step21 acceptance alone did not renumber Viewer work or resume Step122/Phase4. Document review, user research Git/push and Step21 completion processing are complete. Corrected is complete within its adopted scope, including the Phase5 handoff; remaining Viewer duties belong to this project and do not count as unfinished Corrected work. The legacy SH2 and shared 128-byte staging contracts apply to reproduction of those versions.
- Step122 adopted-B fixed-range numerical/image alignment was user-accepted on 2026-10-30 JST; the implemented `adopted-b-fixed-range` normal-ON startup/capture/comparison was functionally user-accepted on 2026-11-01 JST for the same fixed 65,536 records. Step122 was completed within that adopted scope on 2026-11-02 JST. [CURRENT_STATE §24](docs/phase3_current_state.md#step122-adopted-range) owns scope, completion evidence and limits; the [backend contract](docs/phase3_webgpu_backend_design.md#step122-adopted-compositing) owns implemented numerical/state/policy/frame semantics.
- Step123 operation-end rendering for the adopted finite population was functionally user-accepted and completed on 2026-11-10 JST. Follow the [backend contract](docs/phase3_webgpu_backend_design.md#step123-interactive-camera) for implemented operation/display/save semantics and the distinct interactive/fixed entry profiles; [CURRENT_STATE §25](docs/phase3_current_state.md#step123-interactive-scope) owns Prepare6/8/10 evidence, historical waiting-time limits and completion evidence.
- Step124 host composite command reduction and bounded reset-wait improvement were functionally user-accepted and completed on 2026-11-12 JST. [CURRENT_STATE §26](docs/phase3_current_state.md#step124-host-composite-scope) owns the fixed-range evidence, completion record and remaining limits; the [backend contract](docs/phase3_webgpu_backend_design.md#step124-host-composite-bound) owns the safe command bound and preserved semantics.
- Step125 adopted-B fixed-full rendering, same-generation saving and matched full-CUDA image agreement were user-accepted and completed on 2026-11-17 JST for view04/time16.6, black 1280×720, active SH0/0. [CURRENT_STATE §27](docs/phase3_current_state.md#step125-fixed-full-scope) owns the evidence, completion and limits. The [backend contract](docs/phase3_webgpu_backend_design.md#step125-fixed-full-contract) owns complete row evaluation, global order/composition and presented-output save binding.
- Step126 was functionally user-accepted and completed within the adopted scope on 2026-12-01 JST for adopted B's full 3,248,901 points at black 1280×720, active SH0/0, stride 1, time divisor 1 and duration 33. It covers one manually committed camera/time state at a time, normal WebGPU presentation and explicit same-generation save. [CURRENT_STATE §28](docs/phase3_current_state.md#step126-full-manual-scope) owns the evidence, limits and completion record after document review, user research Git, remote verification and progress reflection. Follow the [backend Step126 contract](docs/phase3_webgpu_backend_design.md#step126-manual-initial-camera-contract) for input origin, cancellation, resources and save binding.
- Step127 has bounded continuous-operation and save evidence. In that Phase 3 reference version, ordinary operation and playback fell short of the usability goal. The accepted reference results, cause analysis, support-tool decisions and handoff are recorded in the [Step127 closure record](docs/phase3_current_state.md#step127-closure-conditions).
- The general freeze remains in effect outside explicitly authorized work, including general performance, unrelated sort/compositor changes and scalability, LOD, streaming and higher/temporal SH activation. Cross-Step cleanup, Phase 3.5 work and any real-device execution each require explicit authorization. The earlier SPH work remains a reference under the Phase 5 plan.
- Keep production and diagnostic device responsibilities separate and preserve steady-state production readback-none. Reuse Phase 3 components only for identified current needs.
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
[Step 1 closeout](docs/phase3_current_state.md#phase35-step2) includes user Git,
remote verification and progress reporting.

[Step 2 Implement2](docs/phase3_current_state.md#phase35-step2) passed implementation
and offline review under Design2. The [standard entry](README.md#standard-viewer)
loads ordinary F from `build/viewer` only with an empty query and fragment.
Implement1's reference page, legacy routes and evaluation hooks have been retired.
Use the recorded versions for reproduction. After the standard-entry checks
on 2026-12-19 JST, the user [accepted Step 2 functionality](docs/phase3_current_state.md#phase35-step2-acceptance)
on 2026-12-20 JST within the documented limits. [Step 2 closed](docs/phase3_current_state.md#phase35-step2-completion)
after documentation review, user Git, remote verification and progress reporting.

[Step 3 Implement2](docs/phase3_current_state.md#phase35-step3-implement2)
passed [implementation and offline review](../reports/webgpu-4dgs-viewer/phase35/step3/step3-implement2/step3-implement2-advisor-result-review.md)
under [Design2](../reports/webgpu-4dgs-viewer/phase35/step3/step3-design2/step3-design2-advisor-result-review.md).
That build read B once and shared source and derived rows. Integer stride,
visible budget and scale are independent. Motion and playback overrides
also apply to a full-population base. When both end, the viewer draws the
latest view and time at base quality. That build saved the displayed generation
in v3 and restored compatible F v1/v2 saves.

[Validation1](docs/phase3_current_state.md#phase35-step3-validation1) covered
Implement1 plus Fix1 only. Its four full and one lightweight save pairs
belong to the earlier two-mode build. Following [Validation2 and Validation3](docs/viewer_real_device_validation.md#viewer-step3-full),
the user [accepted revised Step 3 functionality](docs/phase3_current_state.md#phase35-step3-acceptance)
on 2026-12-20 JST for adopted B on the research workstation. No runs remain.
[Step 3 closeout](docs/phase3_current_state.md#phase35-step3-completion) is complete.
[Step 4 functional acceptance](docs/phase3_current_state.md#phase35-step4-acceptance) and
[Step 4 completion](docs/phase3_current_state.md#phase35-step4-completion) preceded final acceptance of the Phase.
The advisor withdrew the recommendation to implement Step 4 Design1 as written.
The user approved the [Design2 policy](../reports/webgpu-4dgs-viewer/phase35/step4/step4-design2/step4-design2-advisor-policy.md). The [Step 4 Design2 report](../reports/webgpu-4dgs-viewer/phase35/step4/step4-design2/step4-design2-report.md) passed [advisor review](../reports/webgpu-4dgs-viewer/phase35/step4/step4-design2/step4-design2-advisor-result-review.md).
Step 4 Implement1 passed [implementation and offline review](../reports/webgpu-4dgs-viewer/phase35/step4/step4-implement1/step4-implement1-advisor-result-review.md).
See the [Implement1 device results](docs/phase3_current_state.md#phase35-step4-validation)
and [V6 user feedback](docs/phase3_current_state.md#phase35-step4-design3) for the earlier controls.
The [standard entry](README.md#standard-viewer) retains the Phase 3.5 controls from [Implement3 + Fix2](docs/phase3_current_state.md#phase35-step4-playback-results).
Follow the [Design3 report](../reports/webgpu-4dgs-viewer/phase35/step4/step4-design3/step4-design3-report.md)
and its [controlling addendum](../reports/webgpu-4dgs-viewer/phase35/step4/step4-design3/step4-design3-review1-response.md)
for temporary sizing, settings fields and JSON parsing. [Implement2 + Fix1](docs/phase3_current_state.md#phase35-step4-implement2)
used viewer-settings v1, save-v5 and export-v2. V7–V9 concern that build.
The [Design4 playback policy](docs/phase3_5_webgpu_redesign_plan.md#phase35-playback)
separates input time conversion, speed and the display cap. Keep the
[restored image versus resume settings](docs/phase3_5_webgpu_redesign_plan.md#phase35-resume-playback)
distinct. Write viewer-settings v2, save-v6 and export-v3. Retain version-specific
reading of earlier records. Step 4 functionality was accepted within its
documented scope. See the [handoff to Phases 4 and 5](docs/viewer_phase_lifecycle_design.md#viewer-phase35-handoff).
Under the [sizing policy](docs/phase3_5_webgpu_redesign_plan.md#phase35-display-size), changes
in viewport size or display density can update automatic render dimensions.
Preserve fixed dimensions and the first restored image. Follow each input's
effective SH conventions. Distinguish a save of the image on display
from [rendering a separate still](docs/phase3_5_webgpu_redesign_plan.md#phase35-image-output).
No new device run is authorized.
The general freeze remains outside authorized work.

Apply the [Viewer lifecycle](docs/viewer_phase_lifecycle_design.md#viewer-lifetimes)
and [revised Step 2 policy](docs/phase3_5_webgpu_redesign_plan.md#phase35-cleanup).
Retain input meaning, source mapping, effective settings, camera and time,
the displayed generation and its save, attribution and licenses. Keep a
one-time read of interaction information separate from steady-state production
readback-none. Preserve the corresponding builds, evidence and readers for
legacy reproduction. The old renderer, full/manual/continuous profiles,
WebGL2, staging layout and diagnostic UI have no standing deployment
or regression requirement. Step 4 inherits the [known color conventions](docs/phase3_5_webgpu_redesign_plan.md#phase35-profiles),
including legacy GPU SH2, independently of the retired renderer.
Trace the current need for each shared dependency.
For the [migration checks](docs/viewer_real_device_validation.md#viewer-step2-migration),
the advisor issued separate authorizations after preparation review. Both were used and closed.
Implementation and real-device execution require their own authorization.

## Main architecture principles
- Use the ordinary F entry for current rendering. In the legacy build, `viewer_app_gpu.js` owns wiring only.
- Keep rendering math, screen-space build, draw path policy, draw execution, and debug formatting separated.
- Report unavailable WebGPU and device loss explicitly. Do not silently switch renderers.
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
