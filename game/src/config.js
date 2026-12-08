// Sunset Strikers — every tuning number and colour in one place.
// The pitch is a fixed 1280x800 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const VIEW = { width: 1280, height: 800 };

/** The pitch itself, inside the stands. Goals sit on its left/right edges. */
export const PITCH = { x: 76, y: 118, w: 1128, h: 592 };
export const GOAL = { mouth: 168, depth: 30, post: 5 };
export const GOAL_Y0 = VIEW.height / 2 - GOAL.mouth / 2;
export const GOAL_Y1 = VIEW.height / 2 + GOAL.mouth / 2;

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** A full match lasts two minutes of play; the clock only runs while playing. */
export const MATCH_SECONDS = 120;
/** Seconds the goal celebration holds the game before the next kickoff. */
export const GOAL_HOLD_SECONDS = 2.6;

export const PLAYER = {
  radius: 14,
  speed: 205,
  sprintSpeed: 282,
  accel: 1500,
  dribbleSlow: 0.88,
  tackleRange: 30,
  tackleCooldown: 0.9,
  stealTime: 0.32,
};

export const BALL = {
  radius: 7,
  friction: 1.35,
  maxSpeed: 950,
  passSpeed: 540,
  shootSpeed: 760,
  minShootSpeed: 560,
  controlRadius: 20,
  shotRise: 46,
};

export const STAMINA = {
  max: 100,
  sprintDrain: 24,
  regen: 13,
  lowLine: 25,
};

export const AI = {
  decideEvery: 0.16,
  shootRange: 260,
  pressRange: 320,
  passWhenPressed: 150,
};

export const PALETTE = {
  grassA: '#3f9e4d',
  grassB: '#379147',
  line: 'rgba(255,255,255,0.92)',
  stand: '#20242e',
  standRoof: '#2c3140',
  crowdDot: ['#f2c94c', '#e5534b', '#4fc3f7', '#f5f0e6', '#9b7ede', '#7ed491'],
  home: '#ff7a1a',
  homeTrim: '#ffffff',
  away: '#2f6df6',
  awayTrim: '#ffd23e',
  skin: ['#f1c27d', '#c68642', '#8d5524', '#ffdbac'],
  ball: '#f8f8f8',
  scoreboard: '#141821',
  scoreboardText: '#f5f0e6',
  accent: '#ffd23e',
  text: '#f5f0e6',
  muted: '#aab3c0',
  banner: '#ffd23e',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

export const TEAM_HOME = {
  key: 'home',
  name: 'Sunset Strikers',
  short: 'SUN',
  colour: PALETTE.home,
  trim: PALETTE.homeTrim,
  attacksRight: true,
};

export const TEAM_AWAY = {
  key: 'away',
  name: 'Harbor Blues',
  short: 'HAR',
  colour: PALETTE.away,
  trim: PALETTE.awayTrim,
  attacksRight: false,
};

/** Formation anchors, as fractions of the pitch (x from own goal, y top-down). */
export const FORMATION = [
  { role: 'GK', x: 0.03, y: 0.5 },
  { role: 'DF', x: 0.24, y: 0.24 },
  { role: 'DF', x: 0.24, y: 0.76 },
  { role: 'MF', x: 0.48, y: 0.5 },
  { role: 'FW', x: 0.68, y: 0.5 },
];

export const NAMES_HOME = ['Roo', 'Mara', 'Juno', 'Pip', 'Sol'];
export const NAMES_AWAY = ['Bram', 'Kip', 'Nils', 'Otto', 'Finn'];

/** Where the best result is kept between visits (this browser only). */
export const BEST_KEY = 'sunset-strikers.best';
