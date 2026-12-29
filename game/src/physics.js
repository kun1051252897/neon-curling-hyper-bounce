// Stone physics: ice friction, spin curl, sweeping, stone-on-stone elastic
// collisions, neon bumper ricochets and the side boards. Pure functions over
// plain stone objects so the aim predictor can reuse the exact same step.

import {
  SHEET, STONE_R, FRICTION, SWEEP_FRICTION, SWEEP_CURL, CURL_ACCEL, STOP_SPEED,
} from './config.js';

export function speedOf(s) {
  return Math.hypot(s.vx, s.vy);
}

// Advance one stone by dt. `sweeping` only helps the stone being swept.
export function stepStone(s, dt, sweeping) {
  const sp = speedOf(s);
  if (sp <= 0) return;
  const ux = s.vx / sp;
  const uy = s.vy / sp;
  // Curl bites harder as the stone slows: the classic late break.
  const bite = Math.max(0.22, Math.min(1.1, 1.18 - sp / 430));
  const curl = s.spin * CURL_ACCEL * bite * (sweeping ? SWEEP_CURL : 1);
  s.vx += -uy * curl * dt;
  s.vy += ux * curl * dt;
  const drag = FRICTION * (sweeping ? SWEEP_FRICTION : 1) * dt;
  const nsp = speedOf(s);
  if (nsp <= drag || nsp < STOP_SPEED) {
    s.vx = 0;
    s.vy = 0;
  } else {
    const k = (nsp - drag) / nsp;
    s.vx *= k;
    s.vy *= k;
  }
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  s.angle += (s.spin * 0.9 + 0.12) * dt * Math.min(1, sp / 160);
}

// Equal-mass elastic collision with a little energy loss; returns impact
// strength (closing speed) or 0 when the stones do not touch.
export function collidePair(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const min = STONE_R * 2;
  const d2 = dx * dx + dy * dy;
  if (d2 >= min * min || d2 === 0) return 0;
  const d = Math.sqrt(d2);
  const nx = dx / d;
  const ny = dy / d;
  const push = (min - d) / 2 + 0.01;
  a.x -= nx * push;
  a.y -= ny * push;
  b.x += nx * push;
  b.y += ny * push;
  const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (closing <= 0) return 0;
  const rest = 0.94;
  const j = ((1 + rest) / 2) * closing;
  a.vx -= j * nx;
  a.vy -= j * ny;
  b.vx += j * nx;
  b.vy += j * ny;
  a.hitSomething = true;
  b.hitSomething = true;
  // A struck stone picks up a whisper of the striker's rotation.
  b.spin = Math.max(-1, Math.min(1, b.spin + a.spin * 0.25));
  return closing;
}

// Bounce off a glowing bumper post. Returns impact speed or 0.
export function collideBumper(s, bp) {
  const dx = s.x - bp.x;
  const dy = s.y - bp.y;
  const min = STONE_R + bp.r;
  const d2 = dx * dx + dy * dy;
  if (d2 >= min * min || d2 === 0) return 0;
  const d = Math.sqrt(d2);
  const nx = dx / d;
  const ny = dy / d;
  s.x = bp.x + nx * (min + 0.01);
  s.y = bp.y + ny * (min + 0.01);
  const vn = s.vx * nx + s.vy * ny;
  if (vn >= 0) return 0;
  const rest = 0.96;
  s.vx -= (1 + rest) * vn * nx;
  s.vy -= (1 + rest) * vn * ny;
  s.hitSomething = true;
  return -vn;
}

// Neon side boards keep the stone in play with a damped bounce.
export function collideBoards(s) {
  let hit = 0;
  if (s.y < SHEET.y0 + STONE_R) {
    s.y = SHEET.y0 + STONE_R;
    if (s.vy < 0) { hit = -s.vy; s.vy = -s.vy * 0.55; }
  } else if (s.y > SHEET.y1 - STONE_R) {
    s.y = SHEET.y1 - STONE_R;
    if (s.vy > 0) { hit = s.vy; s.vy = -s.vy * 0.55; }
  }
  if (s.x > SHEET.x1 - STONE_R) {
    s.x = SHEET.x1 - STONE_R;
    if (s.vx > 0) { hit = Math.max(hit, s.vx); s.vx = -s.vx * 0.45; }
  } else if (s.x < SHEET.x0 + STONE_R) {
    s.x = SHEET.x0 + STONE_R;
    if (s.vx < 0) { hit = Math.max(hit, -s.vx); s.vx = -s.vx * 0.45; }
  }
  return hit;
}

// Ghost-simulate a throw for the aim preview: same step, same bumpers,
// stopping at the first stone it would strike. Returns sampled points.
export function predictPath(start, vx, vy, spin, stones, bumpers) {
  const ghost = {
    x: start.x, y: start.y, vx, vy, spin, angle: 0, hitSomething: false,
  };
  const pts = [{ x: ghost.x, y: ghost.y }];
  const dt = 1 / 60;
  let hitMark = null;
  for (let i = 0; i < 60 * 9; i++) {
    stepStone(ghost, dt, false);
    for (const bp of bumpers) collideBumper(ghost, bp);
    collideBoards(ghost);
    if (i % 4 === 0) pts.push({ x: ghost.x, y: ghost.y });
    for (const s of stones) {
      const dx = s.x - ghost.x;
      const dy = s.y - ghost.y;
      if (dx * dx + dy * dy < (STONE_R * 2) ** 2) {
        hitMark = { x: ghost.x, y: ghost.y };
        pts.push(hitMark);
        return { pts, hitMark, end: hitMark };
      }
    }
    if (speedOf(ghost) <= 0) break;
  }
  const end = { x: ghost.x, y: ghost.y };
  pts.push(end);
  return { pts, hitMark, end };
}
