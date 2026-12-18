> **[Phase 3.5 Step 1](docs/phase3_current_state.md#phase35-accepted)** received user acceptance on 2026-12-18 JST for ordinary use at the development entry with the specified data, hardware and quality settings.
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

Development is organized in phases:

- **Phase 1**: initial WebGL2 viewer and visual validation.
- **Phase 2**: WebGL2 fixed-record validation, packed-like dry-run validation,
  and a clear boundary check for what WebGL2 can do naturally versus what
  should not be forced into it. This phase is complete.
- **Phase 3**: the accepted closure reference covers correct WebGPU rendering,
  bounded manual operation and same-generation saving under adopted conditions,
  with verified constraints and cause analysis. This revised scope is complete.
- **Phase 3.5** aims to make it practical to follow a moving feature from
  any viewpoint, stop playback and save the displayed generation. The
  [V20 and V21 results](docs/phase3_current_state.md#phase35-v20-v21)
  informed a [shared WebGPU design](docs/phase3_5_webgpu_redesign_plan.md#phase35-options)
  that evaluates the 4D distribution at the requested time and uses components
  from the pinned Radix version to compact and sort splats on the GPU.
  Implement14 uses **fixed-function blending F**, selected after V22.
- **Phase 4**: improve speed, quality, resource efficiency and scale once the
  Phase 3.5 foundation is established. LoD, streaming, out-of-core processing and
  compression remain subject to their existing necessity and acceptance criteria.
- **Phase 5**: scientific visualization of directly converted data; see the
  [approved planning scope](docs/phase4_and_later_scalability_design.md#viewer-phase5-scientific-visualization).

Normal WebGPU presentation, ordering/composition and explicit same-generation saving
have been accepted for adopted B's full 3,248,901 points within the fixed and finite
manual camera/time scopes of Steps125–126. Step127 connected continuous input,
playback and quality controls within a limited scope, with verified saving.
Step127 did not meet the responsiveness goal. The [closure record](docs/phase3_current_state.md#step127-closure-conditions)
covers the accepted reference results, remaining work and handoff to Phase 3.5.

### Viewer entry points

The standard viewer still uses the Phase 3 renderer. In this research tree,
choose the entry point at startup.

| Purpose | Entry |
| --- | --- |
| Ordinary Phase 3.5 development | `demo/4dgs_gpu_viewer.html?adoptedProfile=adopted-b-continuous#phase35` opens Implement14's F renderer. Use only this query parameter. The UI supports playback, camera control, stopping, time selection and saving without a collector. |
| Explicit evaluation | With the same profile, replace the fragment with `#phase35-eval` to collect observations or `#phase35-eval-on` to request GPU timing as well. |

The earlier band-based implementation of `#phase35` belongs to its recorded
version. The [V22 comparison](docs/phase3_current_state.md#phase35-v22)
used isolated F and C builds. These fragments do not select those builds.

### What the user accepted

[Design28 and Implement14](docs/phase3_current_state.md#phase35-f-results)
support loading, restoring settings, changing the view during playback, stopping,
selecting a time and saving the displayed generation as JSON and PNG.
The formal evaluations used adopted B (3,248,901 Gaussians) on the research
workstation with Edge and an RTX 3080 Ti Laptop GPU. At stride 8, the viewer
keeps 406,113 candidates resident and selects up to 30,000 visible splats.
The base settings use a 640×360 image and nearest-neighbor presentation at 1280×720.

[V24](docs/phase3_current_state.md#phase35-f-results) established correctness within
the stated limits and measured the improvement on matched warm requests.
Its playback evidence was incomplete. [V27](docs/phase3_current_state.md#phase35-v27)
met the existing timing targets in six playback runs using separate instrumentation.
The [user check and saved pair](docs/phase3_current_state.md#phase35-v28) came from
ordinary use without that instrumentation. See the [limits](docs/phase3_current_state.md#phase35-limits)
before applying these results to other settings or devices.

Start with [ordinary operation and output](docs/phase3_5_webgpu_redesign_plan.md#phase35-observation).
The [evaluation design](docs/viewer_real_device_validation.md#viewer-step1-selected)
explains when to collect timing or diagnostic data.
[Step 1 closeout](docs/phase3_current_state.md#phase35-step2) is pending.
[Step 2](docs/phase3_5_webgpu_redesign_plan.md#phase35-cleanup) covers switching the
default entry and retiring obsolete dependencies. It has not started.

## Repository structure

- `demo/`: browser demo files
- `demo/js/`: viewer-side JavaScript modules, validation runtimes, and
  prototype backend scaffolding
- `converter/`: checkpoint to `.splat4d` converter
- `src/`: original library-side code from the upstream viewer base
- `tools/`: local helper scripts for deterministic URLs, capture flows, and
  saved-result summaries
- `util/`: local demo server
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

Build the project and start the local demo server:

```bash
npm run build
npm run demo
```

For Phase 3 viewer/WebGPU validation, `npm run build` is the lightweight path:
it syncs `demo/` into `build/demo` without rebuilding the Rollup library bundle.
Use `npm run build:full` after changing `src/` or the published library entry
points, and use `npm run build:lib` when only the library bundle needs a Rollup
rebuild. Use `npm run rebuild` when `build/` should be deleted and recreated
from scratch.

Then open the demo from:

```text
http://127.0.0.1:8080/demo/
```

## Notes

- This project is experimental and breaking changes may occur.
- Large `.splat4d` files may exceed GitHub's 100 MB limit and should be kept locally.
- The upstream base project is GaussianSplats3D:
  - https://github.com/mkkellogg/GaussianSplats3D

## License

MIT
