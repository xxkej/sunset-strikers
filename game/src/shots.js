// The screenshot scenes behind ?shot=start|play|goal|end. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, with the
// home side on autopilot, so the frame is what a short game really looks like
// and the same seed always gives the same frame. The goal scene plays until a
// goal is scored (or, if none comes, stages one from a shot on goal); the end
// scene plays a whole match through to the whistle.

import { STEP } from './config.js';
import { EVENT_FULLTIME, EVENT_GOAL, PHASE_FULLTIME, PHASE_GOAL, PHASE_PLAY } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const SAMPLE = 1 / 30;
const NO_INPUT = { mx: 0, my: 0, sprint: false, pass: false, shoot: false, tackle: false, passPoint: null };

function playFor(world, seconds, stopAt) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const events = world.step(STEP, NO_INPUT, true);
    if (stopAt && (events & stopAt)) return events;
    if (world.state.phase === PHASE_FULLTIME) return EVENT_FULLTIME;
  }
  return 0;
}

/** Set `world` to the named scene and return the screen to draw over it. */
export function stageShot(name, world) {
  world.reset();
  if (name === 'start') {
    playFor(world, 3);
    return { screen: SCREEN_TITLE };
  }
  if (name === 'play') {
    playFor(world, 26);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'goal') {
    const events = playFor(world, 150, EVENT_GOAL);
    if (!(events & EVENT_GOAL) || world.state.phase !== PHASE_GOAL) {
      // No goal came in two and a half minutes of autopilot: stage one from
      // a shot on goal instead, so the frame still shows a real celebration.
      world.reset();
      const state = world.state;
      const striker = state.players.find((p) => p.team.key === 'home' && p.role === 'FW');
      const keeper = state.players.find((p) => p.team.key === 'away' && p.role === 'GK');
      striker.x = 1000; striker.y = 400;
      keeper.x = 1180; keeper.y = 460;
      state.ball.owner = striker;
      state.ball.x = 1010; state.ball.y = 400;
      state.clock = 74;
      world.step(STEP, { ...NO_INPUT, shoot: true }, true);
      playFor(world, 1.2);
    }
    return { screen: SCREEN_PLAY };
  }
  // end: a whole match, through the whistle.
  playFor(world, 150);
  return { screen: world.state.phase === PHASE_FULLTIME ? SCREEN_OVER : SCREEN_PLAY };
}
