// CPU skip brain: reads the house, then picks a take-out, a draw or a guard,
// aiming with a curl allowance and a little human error so ends stay alive.

import { HACK, HOUSE, STONE_R, FRICTION, MAX_THROW } from './config.js';

function gauss() {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function distToButton(s) {
  return Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y);
}

// Velocity that lands a stone on (tx, ty) after curl, with `extra` px of
// roll-through weight. Curl bends the stone sideways, so aim off-line.
function shotAt(tx, ty, extra, spin) {
  const dx = tx - HACK.x;
  const dy = ty - HACK.y;
  const dist = Math.hypot(dx, dy);
  const speed = Math.min(MAX_THROW, Math.sqrt(2 * FRICTION * (dist + extra)));
  // Expected sideways break grows with distance and spin; aim against it.
  const breakPx = spin * dist * 0.085;
  const px = -dy / dist;
  const py = dx / dist;
  const ax = tx - px * breakPx;
  const ay = ty - py * breakPx;
  const ang = Math.atan2(ay - HACK.y, ax - HACK.x) + gauss() * 0.0055;
  const sp = speed * (1 + gauss() * 0.022);
  return { vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, spin };
}

export function planAiShot(state) {
  const mine = state.stones.filter((s) => s.team === 'cpu');
  const theirs = state.stones.filter((s) => s.team === 'you');
  const inHouse = (s) => distToButton(s) <= HOUSE.r12 + STONE_R;
  const myBest = mine.filter(inHouse).sort((a, b) => distToButton(a) - distToButton(b))[0];
  const theirBest = theirs.filter(inHouse).sort((a, b) => distToButton(a) - distToButton(b))[0];
  const lastStone = state.thrown.cpu === 3;
  const spin = Math.random() < 0.5 ? -0.55 : 0.55;

  // You are counting: hit your shot stone out of the house.
  if (theirBest && (!myBest || distToButton(theirBest) < distToButton(myBest))) {
    if (Math.random() < 0.82) {
      const plan = shotAt(theirBest.x, theirBest.y, 300, spin * 0.5);
      return { ...plan, label: 'CPU throws take-out weight…' };
    }
    // Or freeze onto it and steal the count.
    const plan = shotAt(theirBest.x - STONE_R * 1.7, theirBest.y, 6, spin);
    return { ...plan, label: 'CPU tries the freeze…' };
  }

  // CPU is counting with stones to spare: put a guard in front.
  if (myBest && !lastStone && Math.random() < 0.55) {
    const gy = HOUSE.y + (myBest.y - HOUSE.y) * 0.55 + gauss() * 14;
    const plan = shotAt(HOUSE.x - HOUSE.r12 - 92, gy, 0, spin);
    return { ...plan, label: 'CPU puts up a guard…' };
  }

  // Otherwise draw toward the button, favouring the open side.
  const side = myBest && myBest.y < HOUSE.y ? 1 : -1;
  const tx = HOUSE.x + gauss() * 16;
  const ty = HOUSE.y + side * (14 + Math.random() * 26) + gauss() * 12;
  const plan = shotAt(tx, ty, lastStone ? 4 : 14, spin);
  return { ...plan, label: lastStone ? 'CPU draws for the end…' : 'CPU draws in…' };
}
