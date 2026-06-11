const FIXED_DT = 1000 / 60;

let _rafId = null;
let _paused = false;
let _updateFn = null;
let _drawFn = null;
let _lastTime = 0;
let _accumulator = 0;

function _loop(timestamp) {
  _rafId = requestAnimationFrame(_loop);

  const rawDelta = timestamp - _lastTime;
  _lastTime = timestamp;
  const delta = Math.min(rawDelta, 100);

  if (!_paused) {
    _accumulator += delta;
    while (_accumulator >= FIXED_DT) {
      _updateFn?.(FIXED_DT);
      _accumulator -= FIXED_DT;
    }
  }

  const interp = _accumulator / FIXED_DT;
  _drawFn?.(interp);
}

export const GameLoop = {
  start(updateFn, drawFn) {
    _updateFn = updateFn;
    _drawFn = drawFn;
    _paused = false;
    _accumulator = 0;
    _lastTime = performance.now();
    if (_rafId !== null) cancelAnimationFrame(_rafId);
    _rafId = requestAnimationFrame(_loop);
  },

  stop() {
    if (_rafId !== null) {
      cancelAnimationFrame(_rafId);
      _rafId = null;
    }
    _updateFn = null;
    _drawFn = null;
  },

  pause() {
    _paused = true;
  },

  resume() {
    _paused = false;
    _lastTime = performance.now();
    _accumulator = 0;
  },

  isPaused() {
    return _paused;
  },
};
