// All drawing: neon arena, ice sheet with the house, stones with trails,
// brush-sweep streaks, bumper posts, aim preview, scoreboard HUD with end /
// hammer / score, and the title, end and final panels.

import {
  W, H, SHEET, HACK, HOUSE, HOG_NEAR, HOG_FAR, BACK_LINE,
  STONE_R, STONES_PER_END, TOTAL_ENDS, TEAM, COL,
} from './config.js';
import { speedOf } from './physics.js';

// Deterministic ice scratches so every frame (and screenshot) matches.
const scratches = [];
{
  let s = 424242;
  const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  for (let i = 0; i < 150; i++) {
    scratches.push({
      x: SHEET.x0 + rnd() * (SHEET.x1 - SHEET.x0),
      y: SHEET.y0 + rnd() * (SHEET.y1 - SHEET.y0),
      len: 24 + rnd() * 130,
      a: (rnd() - 0.5) * 0.16,
      alpha: 0.05 + rnd() * 0.13,
    });
  }
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'center', weight = 800) {
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function drawArena(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, COL.bgTop);
  g.addColorStop(1, COL.bgBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Arena glow pools behind the sheet.
  for (const [x, color] of [[300, 'rgba(34,230,255,0.13)'], [1012, 'rgba(255,61,126,0.15)']]) {
    const rg = ctx.createRadialGradient(x, 360, 40, x, 360, 430);
    rg.addColorStop(0, color);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);
  }
  // Crowd dots in the dark.
  ctx.fillStyle = 'rgba(190,200,255,0.35)';
  for (let i = 0; i < 90; i++) {
    const x = (i * 137.5) % W;
    const y = i % 2 === 0 ? 8 + (i * 29) % 26 : H - 10 - (i * 31) % 22;
    ctx.globalAlpha = 0.25 + ((i * 7) % 10) / 22;
    ctx.beginPath();
    ctx.arc(x, y, 1.7, 0, 6.29);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  void state;
}

function drawSheet(ctx) {
  // Board frame with neon edge.
  ctx.save();
  ctx.shadowColor = 'rgba(90,60,255,0.8)';
  ctx.shadowBlur = 26;
  rr(ctx, SHEET.x0 - 12, SHEET.y0 - 12, SHEET.x1 - SHEET.x0 + 24, SHEET.y1 - SHEET.y0 + 24, 26);
  ctx.fillStyle = '#241457';
  ctx.fill();
  ctx.restore();
  rr(ctx, SHEET.x0 - 12, SHEET.y0 - 12, SHEET.x1 - SHEET.x0 + 24, SHEET.y1 - SHEET.y0 + 24, 26);
  ctx.strokeStyle = 'rgba(140,110,255,0.9)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  const ice = ctx.createLinearGradient(0, SHEET.y0, 0, SHEET.y1);
  ice.addColorStop(0, COL.iceTop);
  ice.addColorStop(0.5, '#d8eefc');
  ice.addColorStop(1, COL.iceBottom);
  rr(ctx, SHEET.x0, SHEET.y0, SHEET.x1 - SHEET.x0, SHEET.y1 - SHEET.y0, 16);
  ctx.fillStyle = ice;
  ctx.fill();
  ctx.save();
  rr(ctx, SHEET.x0, SHEET.y0, SHEET.x1 - SHEET.x0, SHEET.y1 - SHEET.y0, 16);
  ctx.clip();
  // Pebble sheen bands.
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.05 + (i % 2) * 0.04})`;
    ctx.fillRect(SHEET.x0, SHEET.y0 + i * 68, SHEET.x1 - SHEET.x0, 34);
  }
  ctx.lineCap = 'round';
  for (const sc of scratches) {
    ctx.strokeStyle = `rgba(90,140,190,${sc.alpha})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(sc.x, sc.y);
    ctx.lineTo(sc.x + Math.cos(sc.a) * sc.len, sc.y + Math.sin(sc.a) * sc.len);
    ctx.stroke();
  }
  drawHouse(ctx);
  drawLines(ctx);
  ctx.restore();
}

function drawHouse(ctx) {
  const rings = [
    [HOUSE.r12, COL.ringBlue],
    [HOUSE.r8, '#f4f9ff'],
    [HOUSE.r4, COL.ringRed],
    [HOUSE.button, '#f4f9ff'],
  ];
  for (const [r, color] of rings) {
    ctx.beginPath();
    ctx.arc(HOUSE.x, HOUSE.y, r, 0, 6.29);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = 'rgba(16,40,90,0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  // Neon rim on the twelve-foot ring.
  ctx.beginPath();
  ctx.arc(HOUSE.x, HOUSE.y, HOUSE.r12 + 2, 0, 6.29);
  ctx.strokeStyle = 'rgba(36,86,232,0.65)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(HOUSE.x, HOUSE.y, 3.5, 0, 6.29);
  ctx.fillStyle = COL.ink;
  ctx.fill();
}

function drawLines(ctx) {
  ctx.strokeStyle = COL.line;
  ctx.lineWidth = 2.5;
  const vline = (x, dash = []) => {
    ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(x, SHEET.y0 + 6);
    ctx.lineTo(x, SHEET.y1 - 6);
    ctx.stroke();
    ctx.setLineDash([]);
  };
  vline(HOG_NEAR);
  vline(HOG_FAR);
  vline(BACK_LINE);
  vline(HOUSE.x, [10, 8]); // tee line
  // Centre line.
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.moveTo(SHEET.x0 + 8, SHEET.cy);
  ctx.lineTo(SHEET.x1 - 8, SHEET.cy);
  ctx.stroke();
  ctx.setLineDash([]);
  // Hack.
  ctx.fillStyle = '#2b3f63';
  rr(ctx, HACK.x - 26, HACK.y - 9, 34, 18, 5);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(HACK.x - 20, HACK.y - 2, 22, 4);
  // Line labels, small and out of the play.
  text(ctx, 'HOG', HOG_FAR, SHEET.y0 + 16, 13, 'rgba(30,80,140,0.75)');
  text(ctx, 'TEE', HOUSE.x, SHEET.y1 - 16, 13, 'rgba(30,80,140,0.75)');
  text(ctx, 'BACK', BACK_LINE, SHEET.y0 + 16, 13, 'rgba(30,80,140,0.75)');
}

function drawBumpers(ctx, state) {
  for (const bp of state.bumpers) {
    const pulse = 0.5 + 0.5 * Math.sin(state.time * 3.2 + bp.x);
    ctx.save();
    ctx.shadowColor = COL.gold;
    ctx.shadowBlur = 16 + pulse * 12 + bp.flash * 30;
    const g = ctx.createRadialGradient(bp.x - 5, bp.y - 6, 2, bp.x, bp.y, bp.r);
    g.addColorStop(0, '#fff6cf');
    g.addColorStop(0.55, COL.gold);
    g.addColorStop(1, '#e08a00');
    ctx.beginPath();
    ctx.arc(bp.x, bp.y, bp.r, 0, 6.29);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.arc(bp.x, bp.y, bp.r + 4 + pulse * 2, 0, 6.29);
    ctx.strokeStyle = `rgba(255,210,62,${0.35 + bp.flash * 0.6})`;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    text(ctx, 'x', bp.x, bp.y + 1, 17, '#7a4a00');
  }
}

function drawBrushTrail(ctx, state) {
  // The swept path stays on the ice as a frosted streak: the brush trail.
  for (const p of state.brushTrail) {
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.w * 0.62, p.w * 0.42, 0, 0, 6.29);
    ctx.fillStyle = `rgba(255,255,255,${p.a * 0.34})`;
    ctx.fill();
  }
}

function drawStone(ctx, s, isActive) {
  // Motion trail.
  for (let i = 0; i < s.trail.length; i++) {
    const p = s.trail[i];
    const k = i / Math.max(1, s.trail.length);
    ctx.beginPath();
    ctx.arc(p.x, p.y, STONE_R * (0.35 + k * 0.6), 0, 6.29);
    ctx.fillStyle = TEAM[s.team].glow.replace('0.55', String(0.05 + k * 0.16));
    ctx.fill();
  }
  // Shadow.
  ctx.beginPath();
  ctx.ellipse(s.x + 4, s.y + 7, STONE_R * 1.02, STONE_R * 0.8, 0, 0, 6.29);
  ctx.fillStyle = 'rgba(20,40,80,0.32)';
  ctx.fill();
  if (isActive && speedOf(s) > 0) {
    ctx.beginPath();
    ctx.arc(s.x, s.y, STONE_R + 5, 0, 6.29);
    ctx.strokeStyle = TEAM[s.team].main;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  // Granite body.
  const g = ctx.createRadialGradient(s.x - 6, s.y - 7, 3, s.x, s.y, STONE_R + 2);
  g.addColorStop(0, '#5b6b82');
  g.addColorStop(0.6, '#33415a');
  g.addColorStop(1, '#1c2739');
  ctx.beginPath();
  ctx.arc(s.x, s.y, STONE_R, 0, 6.29);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = 'rgba(10,18,34,0.8)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Running band.
  ctx.beginPath();
  ctx.arc(s.x, s.y, STONE_R - 3.5, 0, 6.29);
  ctx.strokeStyle = 'rgba(220,235,255,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Coloured top + handle, rotated with the stone's spin.
  ctx.beginPath();
  ctx.arc(s.x, s.y, 10.5, 0, 6.29);
  ctx.fillStyle = TEAM[s.team].main;
  ctx.fill();
  ctx.strokeStyle = TEAM[s.team].deep;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.angle);
  ctx.strokeStyle = '#f4f9ff';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, 0);
  ctx.lineTo(8, 0);
  ctx.stroke();
  ctx.fillStyle = '#f4f9ff';
  ctx.beginPath();
  ctx.arc(0, 0, 3.2, 0, 6.29);
  ctx.fill();
  ctx.restore();
  // Specular highlight.
  ctx.beginPath();
  ctx.ellipse(s.x - 6, s.y - 8, 5.5, 3.4, -0.6, 0, 6.29);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fill();
}

function drawBroom(ctx, state) {
  const s = state.activeStone;
  if (!s || !state.sweeping || speedOf(s) <= 0) return;
  const sp = speedOf(s);
  const ux = s.vx / sp;
  const uy = s.vy / sp;
  const sway = Math.sin(state.time * 26) * 13;
  const bx = s.x + ux * (STONE_R + 16) - uy * sway;
  const by = s.y + uy * (STONE_R + 16) + ux * sway;
  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(Math.atan2(uy, ux));
  // Brush head scrubbing the ice.
  ctx.fillStyle = '#ffd23e';
  rr(ctx, -8, -26, 17, 52, 6);
  ctx.fill();
  ctx.strokeStyle = '#a86e00';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 2.5;
  for (let i = -21; i <= 21; i += 7) {
    ctx.beginPath();
    ctx.moveTo(-8, i);
    ctx.lineTo(-18, i + (i > 0 ? 4 : -4));
    ctx.stroke();
  }
  // Handle angling back to the sweeper.
  ctx.strokeStyle = '#e8eefc';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(6, 0);
  ctx.lineTo(-84, -46);
  ctx.stroke();
  ctx.restore();
  text(ctx, 'SWEEP!', bx - 6, by - 52, 20, COL.gold);
}

function drawAim(ctx, state) {
  if (state.phase !== 'aim') return;
  // Stone waiting in the hack.
  drawStone(ctx, { team: 'you', x: HACK.x, y: HACK.y, vx: 0, vy: 0, angle: state.aim.spin * 1.2, trail: [] }, false);
  // Spin arc showing which way it will curl.
  const spin = state.aim.spin;
  ctx.beginPath();
  ctx.arc(HACK.x, HACK.y, STONE_R + 11, -0.9, 0.9 + spin * 0.9, spin < 0);
  ctx.strokeStyle = TEAM.you.main;
  ctx.lineWidth = 3.5;
  ctx.stroke();
  const tipA = 0.9 + spin * 0.9;
  const tx = HACK.x + Math.cos(tipA) * (STONE_R + 11);
  const ty = HACK.y + Math.sin(tipA) * (STONE_R + 11);
  ctx.beginPath();
  ctx.arc(tx, ty, 4.5, 0, 6.29);
  ctx.fillStyle = TEAM.you.main;
  ctx.fill();

  if (state.preview && state.aim.dragging) {
    const { pts, hitMark, end } = state.preview;
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    for (let i = 2; i < pts.length; i++) {
      const p = pts[i];
      ctx.beginPath();
      ctx.arc(p.x, p.y, i % 3 === 0 ? 4 : 2.6, 0, 6.29);
      ctx.fillStyle = i % 3 === 0 ? COL.gold : 'rgba(255,255,255,0.85)';
      ctx.fill();
    }
    // Resting ghost / impact mark.
    ctx.beginPath();
    ctx.arc(end.x, end.y, STONE_R, 0, 6.29);
    ctx.strokeStyle = hitMark ? '#ff3d7e' : TEAM.you.main;
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
    if (hitMark) text(ctx, 'HIT', end.x, end.y - STONE_R - 13, 16, '#ff3d7e');
  }
}

function stonePips(ctx, x, y, team, left) {
  for (let i = 0; i < STONES_PER_END; i++) {
    ctx.beginPath();
    ctx.arc(x + i * 26, y, 9, 0, 6.29);
    if (i < left) {
      ctx.fillStyle = TEAM[team].main;
      ctx.fill();
      ctx.strokeStyle = TEAM[team].deep;
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    }
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawHud(ctx, state) {
  // Title block, top-left.
  text(ctx, 'NEON CURLING', 36, 34, 30, COL.text, 'left', 900);
  text(ctx, 'HYPER BOUNCE', 37, 64, 17, COL.gold, 'left', 800);
  text(ctx, 'bank it off the bumpers', 37, 88, 13.5, COL.dim, 'left', 600);

  // Scoreboard panel, top-centre: end, hammer and score always on screen.
  const px = 372;
  const pw = 536;
  rr(ctx, px, 14, pw, 88, 16);
  ctx.fillStyle = COL.panel;
  ctx.fill();
  ctx.strokeStyle = COL.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();

  text(ctx, 'YOU', px + 92, 38, 19, TEAM.you.main);
  text(ctx, String(state.scores.you), px + 92, 74, 40, COL.text, 'center', 900);
  text(ctx, 'CPU', px + pw - 92, 38, 19, TEAM.cpu.main);
  text(ctx, String(state.scores.cpu), px + pw - 92, 74, 40, COL.text, 'center', 900);
  text(ctx, '—', px + pw / 2, 74, 30, COL.dim);

  const endLabel = state.extraEnd ? 'EXTRA END' : `END ${Math.min(state.end, TOTAL_ENDS)} / ${TOTAL_ENDS}`;
  text(ctx, endLabel, px + pw / 2, 34, 21, COL.gold, 'center', 900);
  const hammerTeam = TEAM[state.hammer];
  text(ctx, `HAMMER: ${hammerTeam.name}`, px + pw / 2, 56, 16, hammerTeam.main, 'center', 800);
  // Little hammer glyph beside the label.
  ctx.save();
  ctx.translate(px + pw / 2 - 78, 56);
  ctx.rotate(-0.6);
  ctx.fillStyle = hammerTeam.main;
  ctx.fillRect(-3, -12, 6, 20);
  ctx.fillRect(-11, -18, 22, 9);
  ctx.restore();

  // Stones left + combo bank, top-right.
  const rx = 946;
  text(ctx, 'STONES LEFT', rx, 30, 13, COL.dim, 'left', 700);
  stonePips(ctx, rx + 10, 54, 'you', STONES_PER_END - state.thrown.you);
  stonePips(ctx, rx + 150, 54, 'cpu', STONES_PER_END - state.thrown.cpu);
  text(ctx, 'YOU', rx + 10, 78, 12, TEAM.you.main, 'left', 700);
  text(ctx, 'CPU', rx + 150, 78, 12, TEAM.cpu.main, 'left', 700);
  if (state.comboBank.you > 0 || state.comboBank.cpu > 0) {
    text(ctx, `COMBO BANK  YOU +${state.comboBank.you} · CPU +${state.comboBank.cpu}`,
      rx, 96, 13.5, COL.gold, 'left', 800);
  }
}

function drawFooter(ctx, state) {
  const y = 648;
  if (state.phase === 'aim') {
    text(ctx, 'DRAG to aim + set weight · release to throw', 36, y - 14, 17, COL.text, 'left', 700);
    text(ctx, 'A / D side-spin (curl) · hold SPACE while sliding to SWEEP', 36, y + 14, 15, COL.dim, 'left', 600);
    // Spin meter.
    const mx = 880;
    text(ctx, 'SPIN', mx - 14, y, 14, COL.dim, 'right', 800);
    rr(ctx, mx, y - 9, 220, 18, 9);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillRect(mx + 109, y - 9, 2, 18);
    const sx = mx + 110 + state.aim.spin * 100;
    ctx.beginPath();
    ctx.arc(sx, y, 11, 0, 6.29);
    ctx.fillStyle = TEAM.you.main;
    ctx.fill();
    text(ctx, state.aim.spin < -0.05 ? 'curls LEFT' : state.aim.spin > 0.05 ? 'curls RIGHT' : 'straight',
      mx + 110, y + 28, 13.5, TEAM.you.main);
    // Power bar while dragging, clear of the message pill above it.
    if (state.aim.dragging && state.aimPower != null) {
      const bw = 400;
      const by = y + 30;
      rr(ctx, W / 2 - bw / 2, by, bw, 18, 9);
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fill();
      const frac = Math.max(0, Math.min(1, state.aimPower));
      const g = ctx.createLinearGradient(W / 2 - bw / 2, 0, W / 2 + bw / 2, 0);
      g.addColorStop(0, '#22e6ff');
      g.addColorStop(0.65, '#ffd23e');
      g.addColorStop(1, '#ff3d7e');
      rr(ctx, W / 2 - bw / 2, by, bw * frac, 18, 9);
      ctx.fillStyle = g;
      ctx.fill();
      text(ctx, frac < 0.42 ? 'DRAW WEIGHT' : frac < 0.72 ? 'HIT WEIGHT' : 'TAKE-OUT WEIGHT',
        W / 2, by - 16, 15, COL.text);
    }
  } else if (state.phase === 'sliding' && state.activeStone?.team === 'you') {
    text(ctx, 'HOLD SPACE / MOUSE TO SWEEP — farther + straighter!', W / 2, y, 20,
      state.sweeping ? COL.gold : COL.text);
  } else if (state.phase === 'aiThink') {
    text(ctx, 'CPU is reading the house…', W / 2, y, 18, TEAM.cpu.main);
  } else if (state.phase === 'sliding') {
    text(ctx, 'CPU stone sliding…', W / 2, y, 17, COL.dim);
  }
  if (state.messageT > 0 && state.message && !state.aim.dragging) {
    const a = Math.min(1, state.messageT);
    ctx.globalAlpha = a;
    rr(ctx, W / 2 - 330, 606, 660, 34, 17);
    ctx.fillStyle = 'rgba(13,8,38,0.82)';
    ctx.fill();
    text(ctx, state.message, W / 2, 623, 17.5, COL.text);
    ctx.globalAlpha = 1;
  }
}

function drawPopups(ctx, state) {
  for (const p of state.popups) {
    ctx.globalAlpha = Math.min(1, p.t);
    ctx.save();
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 14;
    text(ctx, p.text, p.x, p.y, 24, p.color, 'center', 900);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.min(1, p.t * 2);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, 6.29);
    ctx.fillStyle = p.color;
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function panel(ctx, w, h) {
  const x = W / 2 - w / 2;
  const y = H / 2 - h / 2;
  ctx.fillStyle = 'rgba(5,2,20,0.55)';
  ctx.fillRect(0, 0, W, H);
  rr(ctx, x, y, w, h, 22);
  ctx.fillStyle = COL.panel;
  ctx.fill();
  ctx.strokeStyle = COL.panelEdge;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  return { x, y };
}

function drawTitle(ctx, state) {
  const { y } = panel(ctx, 760, 430);
  text(ctx, 'NEON CURLING', W / 2, y + 72, 58, COL.text, 'center', 900);
  text(ctx, 'H Y P E R   B O U N C E', W / 2, y + 122, 26, COL.gold, 'center', 900);
  const lines = [
    'Four ends against the CPU. Closest to the button scores,',
    'the loser of each end takes the hammer (last stone).',
    '',
    'DRAG to aim and set weight — release to throw.',
    'A / D sets side-spin so your stone curls around guards.',
    'Hold SPACE while it slides to sweep: farther, straighter,',
    'and the brush trail shows your line on the ice.',
    '',
    'Glowing bumper posts ricochet stones — bank combo points!',
  ];
  lines.forEach((ln, i) => text(ctx, ln, W / 2, y + 168 + i * 27, 18.5, i === 8 ? COL.gold : COL.dim, 'center', 600));
  const pulse = 0.65 + 0.35 * Math.sin(state.time * 4);
  ctx.globalAlpha = pulse;
  text(ctx, 'CLICK OR PRESS ENTER TO PLAY', W / 2, y + 168 + lines.length * 27 + 16, 21, TEAM.you.main, 'center', 900);
  ctx.globalAlpha = 1;
}

function drawEndScore(ctx, state) {
  const { y } = panel(ctx, 620, 240);
  text(ctx, state.lastEndSummary || 'End complete', W / 2, y + 62, 27, COL.text, 'center', 900);
  text(ctx, `YOU ${state.scores.you}  —  ${state.scores.cpu} CPU`, W / 2, y + 118, 40, COL.gold, 'center', 900);
  text(ctx, `Next: ${state.hammer === 'you' ? 'you hold' : 'CPU holds'} the hammer`, W / 2, y + 172, 19, COL.dim, 'center', 700);
}

function drawFinal(ctx, state) {
  const { y } = panel(ctx, 680, 470);
  const youWon = state.scores.you > state.scores.cpu;
  text(ctx, youWon ? 'YOU WIN THE BONSPIEL!' : 'CPU TAKES THE BONSPIEL', W / 2, y + 58, 38,
    youWon ? TEAM.you.main : TEAM.cpu.main, 'center', 900);
  text(ctx, `FINAL  YOU ${state.scores.you} — ${state.scores.cpu} CPU`, W / 2, y + 108, 30, COL.gold, 'center', 900);
  // End-by-end score table, in the sport's own spirit.
  const rows = state.endScores;
  const tx = W / 2 - 230;
  const ty = y + 152;
  text(ctx, 'END', tx + 40, ty, 16, COL.dim);
  rows.forEach((r, i) => text(ctx, r.extra ? 'X' : String(r.end), tx + 110 + i * 56, ty, 16, COL.dim));
  text(ctx, 'YOU', tx + 40, ty + 38, 18, TEAM.you.main);
  text(ctx, 'CPU', tx + 40, ty + 76, 18, TEAM.cpu.main);
  rows.forEach((r, i) => {
    text(ctx, String(r.you), tx + 110 + i * 56, ty + 38, 20, COL.text);
    text(ctx, String(r.cpu), tx + 110 + i * 56, ty + 76, 20, COL.text);
  });
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(tx, ty + 18);
  ctx.lineTo(tx + 460, ty + 18);
  ctx.stroke();
  text(ctx, youWon ? 'The house is yours. Sharp shooting, skip.' : 'Out-curled this time — run it back.',
    W / 2, ty + 140, 19, COL.dim, 'center', 600);
  const pulse = 0.65 + 0.35 * Math.sin(state.time * 4);
  ctx.globalAlpha = pulse;
  text(ctx, 'PRESS R OR CLICK FOR A REMATCH', W / 2, ty + 192, 20, TEAM.you.main, 'center', 900);
  ctx.globalAlpha = 1;
}

export function draw(ctx, state) {
  drawArena(ctx, state);
  drawSheet(ctx);
  drawBrushTrail(ctx, state);
  drawBumpers(ctx, state);
  drawAim(ctx, state);
  for (const s of state.stones) drawStone(ctx, s, s === state.activeStone);
  drawBroom(ctx, state);
  drawParticles(ctx, state);
  drawPopups(ctx, state);
  drawHud(ctx, state);
  drawFooter(ctx, state);
  if (state.phase === 'title') drawTitle(ctx, state);
  else if (state.phase === 'endScore') drawEndScore(ctx, state);
  else if (state.phase === 'final') drawFinal(ctx, state);
}
