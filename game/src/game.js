// Match rules and state: ends, hammer, turn order, standard closest-to-the-
// button scoring plus banked bumper-combo points, hog-line and back-line
// removals, and the sudden-death extra end on a tie.

import {
  HACK, HOUSE, HOG_FAR, BACK_LINE, STONE_R, BUMPER_R,
  STONES_PER_END, TOTAL_ENDS, FRICTION,
} from './config.js';
import { stepStone, collidePair, collideBumper, collideBoards, speedOf } from './physics.js';
import { planAiShot } from './ai.js';

let seed = 20261228;
export function rand() {
  seed = (seed * 1103515245 + 12345) & 0x7fffffff;
  return seed / 0x7fffffff;
}
export function reseed(n) { seed = n >>> 0; }

export function makeStone(team, x, y) {
  return {
    team, x, y, vx: 0, vy: 0, spin: 0, angle: rand() * 6.28,
    trail: [], hitSomething: false, fresh: true, comboHits: 0,
  };
}

// Two or three glowing bumper posts, seeded per end, kept off the centre
// line's direct draw path so a plain draw always stays playable.
export function placeBumpers(end) {
  reseed(9000 + end * 137);
  const spots = [
    { x: 520, y: 228 }, { x: 640, y: 492 }, { x: 735, y: 262 },
    { x: 470, y: 470 }, { x: 700, y: 452 },
  ];
  const count = end % 2 === 0 ? 3 : 2;
  const picked = [];
  while (picked.length < count) {
    const s = spots[Math.floor(rand() * spots.length)];
    if (!picked.some((p) => Math.abs(p.x - s.x) < 60)) {
      picked.push({ x: s.x + (rand() - 0.5) * 40, y: s.y + (rand() - 0.5) * 36, r: BUMPER_R, flash: 0 });
    }
  }
  return picked;
}

export function createMatch() {
  return {
    phase: 'title', // title | aim | aiThink | sliding | endScore | final
    end: 1,
    extraEnd: false,
    hammer: 'cpu',
    turn: 'you',
    thrown: { you: 0, cpu: 0 },
    scores: { you: 0, cpu: 0 },
    endScores: [],
    stones: [],
    bumpers: placeBumpers(1),
    comboBank: { you: 0, cpu: 0 },
    aim: { dragging: false, sx: 0, sy: 0, cx: 0, cy: 0, spin: 0.4 },
    sweeping: false,
    activeStone: null,
    particles: [],
    brushTrail: [],
    popups: [],
    message: '',
    messageT: 0,
    aiTimer: 0,
    settleTimer: 0,
    time: 0,
    shotMode: false,
    lastEndSummary: '',
  };
}

export function firstThrower(state) {
  return state.hammer === 'you' ? 'cpu' : 'you';
}

export function startEnd(state) {
  state.stones = [];
  state.thrown = { you: 0, cpu: 0 };
  state.comboBank = { you: 0, cpu: 0 };
  state.bumpers = placeBumpers(state.end);
  state.brushTrail = [];
  state.popups = [];
  state.turn = firstThrower(state);
  state.aim.spin = 0.4;
  state.phase = state.turn === 'you' ? 'aim' : 'aiThink';
  state.aiTimer = 1.1;
  say(state, state.extraEnd ? 'EXTRA END — winner takes all' : `END ${state.end} — ${state.hammer === 'you' ? 'you hold' : 'CPU holds'} the hammer`);
}

export function say(state, text) {
  state.message = text;
  state.messageT = 3.2;
}

export function throwStone(state, team, vx, vy, spin, sound) {
  const stone = makeStone(team, HACK.x, HACK.y);
  stone.vx = vx;
  stone.vy = vy;
  stone.spin = spin;
  state.stones.push(stone);
  state.activeStone = stone;
  state.thrown[team]++;
  state.phase = 'sliding';
  state.sweeping = false;
  if (sound) sound.release();
  return stone;
}

// One fixed physics tick for every stone on the sheet.
export function tickPhysics(state, dt, sound) {
  const moving = state.stones.filter((s) => speedOf(s) > 0);
  for (const s of moving) {
    const swept = state.sweeping && s === state.activeStone && s.team === 'you';
    stepStone(s, dt, swept);
    if (speedOf(s) > 60 && state.time % 0.016 < dt) {
      s.trail.push({ x: s.x, y: s.y, a: 0.5 });
      if (s.trail.length > 42) s.trail.shift();
    }
    if (swept) layBrushTrail(state, s);
    for (const bp of state.bumpers) {
      const impact = collideBumper(s, bp);
      if (impact > 24) {
        bp.flash = 1;
        s.comboHits++;
        burst(state, bp.x, bp.y, '#ffd23e', 16);
        state.popups.push({
          text: `COMBO x${s.comboHits}`, x: bp.x, y: bp.y - 34, t: 1.4, color: '#ffd23e',
        });
        if (sound) sound.bumper(s.comboHits);
      }
    }
    const boardHit = collideBoards(s);
    if (boardHit > 90 && sound) sound.clack(boardHit * 0.5);
  }
  for (let i = 0; i < state.stones.length; i++) {
    for (let j = i + 1; j < state.stones.length; j++) {
      const impact = collidePair(state.stones[i], state.stones[j]);
      if (impact > 18) {
        const a = state.stones[i];
        const b = state.stones[j];
        burst(state, (a.x + b.x) / 2, (a.y + b.y) / 2, '#cfe9ff', Math.min(18, 4 + impact / 22));
        if (sound) sound.clack(impact);
      }
    }
  }
  for (const bp of state.bumpers) bp.flash = Math.max(0, bp.flash - dt * 2.2);
}

function layBrushTrail(state, s) {
  const sp = speedOf(s);
  if (sp < 30) return;
  const ux = s.vx / sp;
  const uy = s.vy / sp;
  const bx = s.x + ux * (STONE_R + 13);
  const by = s.y + uy * (STONE_R + 13);
  state.brushTrail.push({ x: bx, y: by, a: 0.85, w: 30 });
  if (state.brushTrail.length > 260) state.brushTrail.shift();
  if (state.time % 0.05 < 0.017) {
    state.particles.push({
      x: bx + (rand() - 0.5) * 26, y: by + (rand() - 0.5) * 26,
      vx: -ux * 30 + (rand() - 0.5) * 40, vy: -uy * 30 + (rand() - 0.5) * 40,
      t: 0.55, color: '#ffffff', r: 2.2,
    });
  }
}

export function burst(state, x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2;
    const v = 40 + rand() * 170;
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      t: 0.45 + rand() * 0.4, color, r: 1.6 + rand() * 2.4,
    });
  }
}

export function allStopped(state) {
  return state.stones.every((s) => speedOf(s) <= 0);
}

// After everything rests: burn hog-line stones, clear stones past the back
// line, bank combo points, then hand over or score the end.
export function settleShot(state, sound) {
  const s = state.activeStone;
  if (s) {
    if (s.comboHits > 0) {
      const banked = Math.min(3, state.comboBank[s.team] + s.comboHits) - state.comboBank[s.team];
      state.comboBank[s.team] += banked;
      if (banked > 0) {
        state.popups.push({
          text: `+${banked} COMBO BANKED`, x: s.x, y: s.y - 36, t: 1.8, color: '#ffd23e',
        });
      }
    }
    if (!s.hitSomething && s.x < HOG_FAR) {
      state.stones = state.stones.filter((o) => o !== s);
      say(state, 'Hogged! Stone never crossed the hog line — burned.');
      if (sound) sound.whistle();
    }
  }
  const before = state.stones.length;
  state.stones = state.stones.filter((o) => o.x - STONE_R <= BACK_LINE);
  if (state.stones.length < before) say(state, 'Through the house and out the back.');
  state.activeStone = null;
  state.sweeping = false;

  const done = state.thrown.you >= STONES_PER_END && state.thrown.cpu >= STONES_PER_END;
  if (done) {
    scoreEnd(state, sound);
    return;
  }
  state.turn = state.turn === 'you' ? 'cpu' : 'you';
  state.phase = state.turn === 'you' ? 'aim' : 'aiThink';
  state.aiTimer = 1.15;
}

// Standard scoring: only the team with the stone nearest the button scores,
// one point per stone beating the opponent's best; combo bank adds on top.
export function scoreEnd(state, sound) {
  const inHouse = state.stones
    .map((s) => ({ s, d: Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y) }))
    .filter((e) => e.d <= HOUSE.r12 + STONE_R)
    .sort((a, b) => a.d - b.d);
  let winner = null;
  let points = 0;
  if (inHouse.length > 0) {
    winner = inHouse[0].s.team;
    const rivalBest = inHouse.find((e) => e.s.team !== winner);
    const limit = rivalBest ? rivalBest.d : Infinity;
    points = inHouse.filter((e) => e.s.team === winner && e.d < limit).length;
  }
  const comboPts = { ...state.comboBank };
  const gained = { you: comboPts.you, cpu: comboPts.cpu };
  if (winner) gained[winner] += points;
  state.scores.you += gained.you;
  state.scores.cpu += gained.cpu;
  state.endScores.push({ end: state.end, you: gained.you, cpu: gained.cpu, extra: state.extraEnd });

  const label = state.extraEnd ? 'Extra end' : `End ${state.end}`;
  if (winner) {
    state.lastEndSummary = `${label}: ${winner === 'you' ? 'YOU' : 'CPU'} score ${points}` +
      (comboPts.you + comboPts.cpu > 0 ? ` (+${comboPts.you} / +${comboPts.cpu} combo)` : '');
    // The team that failed to score takes the hammer next end.
    state.hammer = winner === 'you' ? 'cpu' : 'you';
  } else {
    state.lastEndSummary = `${label}: blank end — nobody counts`;
    // Blank end: hammer stays where it is.
  }
  say(state, state.lastEndSummary);
  if (sound) sound.score(winner === 'you');

  const matchDone = state.extraEnd ||
    (state.end >= TOTAL_ENDS && state.scores.you !== state.scores.cpu);
  if (matchDone) {
    state.phase = 'final';
  } else {
    state.phase = 'endScore';
    state.settleTimer = 3.4;
  }
}

export function nextEnd(state) {
  if (state.end >= TOTAL_ENDS && state.scores.you === state.scores.cpu) {
    state.extraEnd = true;
  }
  state.end++;
  startEnd(state);
}

// CPU turn: ask the planner, then throw with human-ish timing.
export function cpuThrow(state, sound) {
  const plan = planAiShot(state);
  throwStone(state, 'cpu', plan.vx, plan.vy, plan.spin, sound);
  say(state, plan.label);
}

export function drawSpeedFor(distance) {
  return Math.sqrt(2 * FRICTION * Math.max(40, distance));
}
