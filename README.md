> **Current project status (2026-12-11 JST)** — Phase 2 is closed. Steps122–126 are complete within their accepted scopes. The user accepted the Step127 and revised Phase 3 closure results. The closure record is being synchronized, with document review, research Git and progress reporting still pending. Usable ordinary operation and playback remain goals for Phase 3.5. See the [current-state record](docs/phase3_current_state.md#step127-migration-reassessment) and the [Phase 3.5 plan](docs/phase3_5_webgpu_redesign_plan.md).

# 4dgs-viewer

This repository is a fork of
[GaussianSplats3D](https://github.com/mkkellogg/GaussianSplats3D) for building
an interactive browser viewer for **true 4D Gaussian Splatting (4DGS)**.

## Purpose

The goal of this fork is **not** a frame-by-frame sequence of independent 3DGS
scenes.

The goal is a **true 4DGS browser viewer** that can:

- inspect 4DGS data interactively in the browser
- render time-aware splats directly from 4DGS parameters
- preserve the parameter set needed for true 4D playback rather than reducing
  the problem to a list of per-frame 3DGS scenes

## Status

This repository is under active development and remains **experimental**.

Development is organized in phases:

- **Phase 1**: initial WebGL2 viewer and visual validation.
- **Phase 2**: WebGL2 fixed-record validation, packed-like dry-run validation,
  and a clear boundary check for what WebGL2 can do naturally versus what
  should not be forced into it. This phase is complete.
- **Phase 3**: the accepted closure reference covers correct WebGPU rendering,
  bounded manual operation and same-generation saving under adopted conditions,
  with verified constraints and cause analysis. Completion processing is underway.
- **Phase 3.5**: redesign the ordinary WebGPU rendering path to make operation
  and playback usable. Implementation and comparative performance runs depend on
  the cross-Step cleanup specified in the [Phase 3.5 plan](docs/phase3_5_webgpu_redesign_plan.md#phase35-start).
- **Phase 4**: improve speed, quality, resource efficiency and scale once the
  Phase 3.5 foundation is established. LoD, streaming, out-of-core processing and
  compression remain subject to their existing necessity and acceptance criteria.
- **Phase 5**: scientific visualization of directly converted data; see the
  [approved planning scope](docs/phase4_and_later_scalability_design.md#viewer-phase5-scientific-visualization).

Normal WebGPU presentation, ordering/composition and explicit same-generation saving
have been accepted for adopted B's full 3,248,901 points within the fixed and finite
manual camera/time scopes of Steps125–126. Step127 connected continuous input,
playback and quality controls within a limited scope, with verified saving.
Responsiveness remains below the usability goal. The [closure record](docs/phase3_current_state.md#step127-closure-conditions)
covers the accepted reference results, remaining work and handoff to Phase 3.5.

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
