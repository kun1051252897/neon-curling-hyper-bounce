// Boot, letterboxed canvas, fixed-step loop, and ?shot= preset scenes used
// to take the entry screenshots from real renders of the game.

import { W, H, HACK } from './config.js';
import {
  createMatch, makeStone, tickPhysics, allStopped, settleShot,
  cpuThrow, nextEnd, burst,
} from './game.js';
import { predictPath, speedOf } from './physics.js';
import { draw } from './render.js';
import { attachInput } from './input.js';
import { SoundKit } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const state = createMatch();
const sound = new SoundKit();
let view = { scale: 1, ox: 0, oy: 0 };

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  const scale = Math.min(canvas.width / W, canvas.height / H);
  view = {
    scale,
    ox: (canvas.width - W * scale) / 2,
    oy: (canvas.height - H * scale) / 2,
  };
}
window.addEventListener('resize', resize);
resize();

function toLogical(e) {
  const rect = canvas.getBoundingClientRect();
  const px = (e.clientX - rect.left) * (canvas.width / rect.width);
  const py = (e.clientY - rect.top) * (canvas.height / rect.height);
  return { x: (px - view.ox) / view.scale, y: (py - view.oy) / view.scale };
}

attachInput(canvas, state, sound, toLogical);

// ---- screenshot preset scenes (real game state, frozen mid-action) ----

function placeStone(team, x, y, angle = 0.6) {
  const s = makeStone(team, x, y);
  s.angle = angle;
  s.fresh = false;
  state.stones.push(s);
  return s;
}

function trailBehind(s, dx, dy, n = 26) {
  for (let i = n; i >= 1; i--) {
    s.trail.push({ x: s.x + dx * i, y: s.y + dy * i + Math.sin(i * 0.5) * 3, a: 0.5 });
  }
}

function brushStreak(x0, y0, x1, y1, bend = 26) {
  for (let i = 0; i <= 46; i++) {
    const t = i / 46;
    state.brushTrail.push({
      x: x0 + (x1 - x0) * t,
      y: y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * bend,
      a: 0.35 + t * 0.55,
      w: 30,
    });
  }
}

function shotScene(name) {
  state.shotMode = true;
  state.time = 2.4;
  if (name === 'cover') {
    state.phase = 'sliding';
    state.end = 2;
    state.hammer = 'you';
    state.scores = { you: 3, cpu: 2 };
    state.thrown = { you: 2, cpu: 2 };
    state.comboBank = { you: 1, cpu: 0 };
    state.bumpers = [
      { x: 700, y: 262, r: 15, flash: 1 },
      { x: 545, y: 478, r: 15, flash: 0 },
      { x: 648, y: 492, r: 15, flash: 0 },
    ];
    placeStone('you', 998, 346, 0.4);
    placeStone('cpu', 1036, 386, 1.9);
    placeStone('you', 966, 396, 2.6);
    placeStone('cpu', 902, 316, 1.1);
    placeStone('cpu', 768, 438, 0.2);
    const hero = placeStone('you', 664, 224, 0.9);
    hero.vx = 210;
    hero.vy = -96;
    hero.spin = 0.6;
    trailBehind(hero, 7.5, 5.2, 30);
    state.activeStone = hero;
    state.sweeping = true;
    brushStreak(430, 392, 640, 252, -30);
    burst(state, 700, 262, '#ffd23e', 22);
    state.popups.push({ text: 'COMBO x2', x: 726, y: 196, t: 1.4, color: '#ffd23e' });
    state.message = 'Banked off the bumper — COMBO x2!';
    state.messageT = 3;
  } else if (name === 'aim') {
    state.phase = 'aim';
    state.end = 3;
    state.hammer = 'cpu';
    state.scores = { you: 2, cpu: 2 };
    state.thrown = { you: 1, cpu: 2 };
    state.bumpers = [
      { x: 640, y: 492, r: 15, flash: 0 },
      { x: 735, y: 262, r: 15, flash: 0 },
    ];
    placeStone('cpu', 914, 326, 1.2);
    placeStone('cpu', 1028, 342, 2.2);
    placeStone('you', 986, 390, 0.5);
    placeStone('you', 700, 210, 1.6);
    state.aim.spin = 1;
    state.aim.dragging = true;
    state.aimPower = 0.44;
    const ang = -0.14;
    const speed = 362;
    state.preview = predictPath(
      HACK, Math.cos(ang) * speed, Math.sin(ang) * speed,
      state.aim.spin, state.stones, state.bumpers,
    );
    state.message = 'Curl it around the guard…';
    state.messageT = 3;
  } else if (name === 'sweep') {
    state.phase = 'sliding';
    state.end = 4;
    state.hammer = 'you';
    state.scores = { you: 4, cpu: 3 };
    state.thrown = { you: 3, cpu: 4 };
    state.bumpers = [
      { x: 520, y: 228, r: 15, flash: 0 },
      { x: 640, y: 492, r: 15, flash: 0 },
      { x: 735, y: 262, r: 15, flash: 0 },
    ];
    placeStone('cpu', 1018, 330, 1.4);
    placeStone('you', 1044, 392, 2.4);
    placeStone('cpu', 962, 402, 0.8);
    placeStone('you', 906, 300, 1.9);
    const hero = placeStone('you', 828, 352, 0.7);
    hero.vx = 190;
    hero.vy = 14;
    hero.spin = 0.5;
    trailBehind(hero, 8, -0.4, 24);
    state.activeStone = hero;
    state.sweeping = true;
    brushStreak(520, 386, 806, 356, -18);
    state.message = 'Sweeping holds the line — brush trail on the ice';
    state.messageT = 3;
  } else if (name === 'final') {
    state.phase = 'final';
    state.end = 4;
    state.hammer = 'cpu';
    state.scores = { you: 7, cpu: 5 };
    state.thrown = { you: 4, cpu: 4 };
    state.endScores = [
      { end: 1, you: 2, cpu: 0, extra: false },
      { end: 2, you: 1, cpu: 3, extra: false },
      { end: 3, you: 3, cpu: 1, extra: false },
      { end: 4, you: 1, cpu: 1, extra: false },
    ];
    state.bumpers = [
      { x: 640, y: 492, r: 15, flash: 0 },
      { x: 735, y: 262, r: 15, flash: 0 },
    ];
    placeStone('you', 1006, 352, 0.4);
    placeStone('cpu', 1040, 388, 1.8);
    placeStone('you', 968, 394, 2.5);
    placeStone('cpu', 908, 318, 1.0);
    placeStone('you', 760, 300, 0.9);
    placeStone('cpu', 700, 452, 2.1);
  }
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) shotScene(shot);

// ---- main loop ----

let last = performance.now();
let settleWait = 0;
let lastStatus = '';

function update(dt) {
  state.time += dt;
  if (state.messageT > 0) state.messageT -= dt;
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.92;
    p.vy *= 0.92;
    p.t -= dt;
  }
  state.particles = state.particles.filter((p) => p.t > 0);
  for (const p of state.popups) {
    p.y -= 26 * dt;
    p.t -= dt;
  }
  state.popups = state.popups.filter((p) => p.t > 0);
  for (const p of state.brushTrail) p.a = Math.max(0.12, p.a - dt * 0.03);

  if (state.phase === 'aiThink') {
    state.aiTimer -= dt;
    if (state.aiTimer <= 0) cpuThrow(state, sound);
  } else if (state.phase === 'sliding') {
    const sub = 3;
    for (let i = 0; i < sub; i++) tickPhysics(state, dt / sub, sound);
    if (state.updateSweep) state.updateSweep();
    const fastest = Math.max(0, ...state.stones.map(speedOf));
    sound.setSlide(fastest / 2600);
    if (allStopped(state)) {
      settleWait += dt;
      if (settleWait > 0.55) {
        settleWait = 0;
        sound.setSlide(0);
        sound.setSweep(false);
        settleShot(state, sound);
      }
    } else {
      settleWait = 0;
    }
  } else if (state.phase === 'endScore') {
    state.settleTimer -= dt;
    if (state.settleTimer <= 0) nextEnd(state);
  }

  const line = `End ${state.end}, score you ${state.scores.you} CPU ${state.scores.cpu}, hammer ${state.hammer}`;
  if (line !== lastStatus) {
    lastStatus = line;
    status.textContent = line;
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!state.shotMode) update(dt);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#07031a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(view.scale, 0, 0, view.scale, view.ox, view.oy);
  draw(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
