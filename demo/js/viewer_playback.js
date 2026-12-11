export function createViewerPlayback({
  ui,
  controls,
  getControls = () => controls,
  scheduleRender,
  getTimeRange,
  requestNextFrame,
  onPlaybackStateChange = null,
  afterControlsUpdate = null,
  playbackSpeed = 2.0
}) {
  let playing = false;
  let lastTime = performance.now();

  function notifyPlaybackStateChange() {
    if (typeof onPlaybackStateChange === 'function') {
      onPlaybackStateChange(playing);
    }
  }

  function isPlaying() {
    return playing;
  }

  function setPlaying(nextPlaying) {
    const newValue = !!nextPlaying;
    if (playing === newValue) return;

    playing = newValue;

    if (ui && ui.playBtn) {
      ui.playBtn.textContent = playing ? '停止' : '再生';
    }

    notifyPlaybackStateChange();

    // Step18:
    // playback override の実効化のため、再生開始/停止どちらでも即座に再描画を要求する。
    if (typeof scheduleRender === 'function') {
      scheduleRender();
    }
  }

  function togglePlaying() {
    setPlaying(!playing);
  }

  function stepPlayback(dtSeconds) {
    const range = getTimeRange();
    let t = parseFloat(ui.timeSlider.value) + dtSeconds * playbackSpeed;

    if (t > range.max) t = range.min;
    if (t < range.min) t = range.max;

    ui.timeSlider.value = t.toFixed(2);
    if (ui.timeVal) {
      ui.timeVal.textContent = Number(ui.timeSlider.value).toFixed(2);
    }
  }

  function animate(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.1);
    lastTime = now;

    if (playing) {
      stepPlayback(dt);

      // Step18:
      // 再生中は毎フレーム scheduleRender を発行し、playback override 適用下で描画する。
      if (typeof scheduleRender === 'function') {
        scheduleRender();
      }
    }

    const activeControls=getControls();
    if (activeControls && typeof activeControls.update === 'function') {
      activeControls.update();
    }

    if (typeof afterControlsUpdate === 'function') afterControlsUpdate();

    requestNextFrame(animate);
  }

  function startLoop() {
    requestNextFrame(animate);
  }

  function resetTimeClock(now = performance.now()) {
    lastTime = now;
  }

  return {
    isPlaying,
    setPlaying,
    togglePlaying,
    startLoop,
    resetTimeClock,
    stepPlayback
  };
}
