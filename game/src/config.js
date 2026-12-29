// Neon Curling: Hyper Bounce — sheet geometry, physics constants, palette.
// The whole rink lives in a 1280x720 logical space, scaled to the window.

export const W = 1280;
export const H = 720;

export const SHEET = { x0: 64, x1: 1216, y0: 122, y1: 598, cy: 360 };
export const HACK = { x: 152, y: 360 };
export const HOUSE = { x: 1012, y: 360, r12: 118, r8: 80, r4: 42, button: 15 };
export const HOG_NEAR = 330;
export const HOG_FAR = 842;
export const BACK_LINE = 1150;
export const TEE_LINE = HOUSE.x;

export const STONE_R = 16;
export const BUMPER_R = 15;
export const STONES_PER_END = 4;
export const TOTAL_ENDS = 4;

export const FRICTION = 58;          // px/s^2, plain ice deceleration
export const SWEEP_FRICTION = 0.48;  // sweeping nearly halves the drag
export const SWEEP_CURL = 0.3;       // ...and holds the stone straighter
export const CURL_ACCEL = 15;        // max lateral accel from side-spin
export const MIN_THROW = 130;
export const MAX_THROW = 660;
export const STOP_SPEED = 5;

export const TEAM = {
  you: { name: 'YOU', main: '#22e6ff', deep: '#0b7ea8', glow: 'rgba(34,230,255,0.55)' },
  cpu: { name: 'CPU', main: '#ff3d7e', deep: '#b3124a', glow: 'rgba(255,61,126,0.55)' },
};

export const COL = {
  bgTop: '#160a33',
  bgBottom: '#07031a',
  iceTop: '#eaf7ff',
  iceBottom: '#b9dcf2',
  line: 'rgba(30,80,140,0.55)',
  ringBlue: '#2456e8',
  ringRed: '#e8263f',
  ink: '#101d33',
  panel: 'rgba(13,8,38,0.88)',
  panelEdge: 'rgba(120,90,255,0.65)',
  text: '#f2f6ff',
  dim: '#a9b8e8',
  gold: '#ffd23e',
};
