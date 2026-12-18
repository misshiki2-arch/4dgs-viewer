import * as detail from './common_4dgs_continuous_detail.js';
import {createContinuousGpuObservation} from './webgpu_continuous_timestamp.js';
import {optInProductionTimestamps, productionTimestampResource} from './webgpu_production_frame_data_path.js';

// Loaded only by the explicit continuous reference entry. The timestamp session
// must still be configured by its consumer before the first production device.
export function createContinuousDiagnostics(canvas, snapshot) {
  let gpu = null;
  let observationCancelToken;
  const controls = {
    armContinuousDetail: detail.armContinuousDetail,
    readContinuousDetail: detail.readContinuousDetail,
    configureContinuousGpuObservation() {
      if (gpu) throw Error('gpu-boundaries:already-configured');
      const session = Object.freeze({});
      const capability = optInProductionTimestamps(canvas, session);
      gpu = createContinuousGpuObservation({
        session, snapshot, getResource: () => productionTimestampResource(canvas, session)
      });
      return capability;
    },
    prepareContinuousGpuObservation(mode, metadata, cancelToken) {
      if (!gpu) return;
      const wasIdle = !gpu.busy();
      const prepared = gpu.prepare(mode, metadata);
      // A rejected competing preparation cannot acquire cancellation ownership.
      if (wasIdle) observationCancelToken = gpu.busy() ? cancelToken : undefined;
      return prepared;
    },
    cancelContinuousGpuObservation(token) {
      if (token === undefined || token !== observationCancelToken) return;
      observationCancelToken = undefined;
      gpu?.cancel();
    },
    armContinuousGpuObservation: captured => gpu?.arm(captured),
    readContinuousGpuObservation: () => gpu?.read() ?? null,
    waitContinuousGpuObservation: () => gpu?.wait()
  };
  return {
    controls, detail, get gpu() { return gpu; },
    reset() {
      detail.resetContinuousDetail();
      gpu?.cancel();
    }
  };
}
