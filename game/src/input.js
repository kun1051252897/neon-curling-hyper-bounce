// Mouse and keyboard: slingshot drag to aim/throw, A/D side-spin, hold to
// sweep while your stone slides, R restart, M mute, Enter to start.

import { HACK, MIN_THROW, MAX_THROW } from './config.js';
import { predictPath } from './physics.js';
import { throwStone, startEnd, createMatch } from './game.js';

const DRAG_FULL = 330; // px of drag for maximum weight

export function aimVelocity(state) {
  const dx = state.aim.sx - state.aim.cx;
  const dy = state.aim.sy - state.aim.cy;
  const len = Math.hypot(dx, dy);
  if (len < 6) return null;
  const frac = Math.min(1, len / DRAG_FULL);
  const speed = MIN_THROW + frac * (MAX_THROW - MIN_THROW);
  return { vx: (dx / len) * speed, vy: (dy / len) * speed, frac, len };
}

export function refreshPreview(state) {
  const v = aimVelocity(state);
  if (!v || v.len < 24) {
    state.preview = null;
    state.aimPower = v ? v.frac : 0;
    return;
  }
  state.aimPower = v.frac;
  state.preview = predictPath(HACK, v.vx, v.vy, state.aim.spin, state.stones, state.bumpers);
}

export function attachInput(canvas, state, sound, toLogical) {
  let pointerHeld = false;

  function beginMatch() {
    Object.assign(state, createMatch());
    startEnd(state);
  }

  canvas.addEventListener('pointerdown', (e) => {
    sound.unlock();
    pointerHeld = true;
    const p = toLogical(e);
    if (state.phase === 'title' || state.phase === 'final') {
      beginMatch();
      return;
    }
    if (state.phase === 'aim') {
      state.aim.dragging = true;
      state.aim.sx = p.x;
      state.aim.sy = p.y;
      state.aim.cx = p.x;
      state.aim.cy = p.y;
      refreshPreview(state);
    }
    updateSweep();
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!state.aim.dragging) return;
    const p = toLogical(e);
    state.aim.cx = p.x;
    state.aim.cy = p.y;
    refreshPreview(state);
  });

  function release() {
    pointerHeld = false;
    if (state.aim.dragging) {
      const v = aimVelocity(state);
      state.aim.dragging = false;
      state.preview = null;
      state.aimPower = null;
      if (v && v.len >= 24 && state.phase === 'aim') {
        throwStone(state, 'you', v.vx, v.vy, state.aim.spin, sound);
      }
    }
    updateSweep();
  }
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  const keys = new Set();
  function updateSweep() {
    state.sweeping = state.phase === 'sliding' &&
      state.activeStone?.team === 'you' &&
      (pointerHeld || keys.has(' '));
    sound.setSweep(state.sweeping);
  }
  state.updateSweep = updateSweep;

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if ([' ', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(k)) e.preventDefault();
    sound.unlock();
    keys.add(k);
    if (k === 'enter' && (state.phase === 'title' || state.phase === 'final')) beginMatch();
    if (k === 'r') beginMatch();
    if (k === 'm') {
      sound.muted = !sound.muted;
      if (sound.muted) { sound.setSlide(0); sound.setSweep(false); }
    }
    if (state.phase === 'aim') {
      if (k === 'a' || k === 'arrowleft') state.aim.spin = Math.max(-1, state.aim.spin - 0.1);
      if (k === 'd' || k === 'arrowright') state.aim.spin = Math.min(1, state.aim.spin + 0.1);
      if (state.aim.dragging) refreshPreview(state);
    }
    updateSweep();
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.key.toLowerCase());
    updateSweep();
  });
}
