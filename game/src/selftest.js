// The ?selftest=1 check: play a whole match with both sides on autopilot and
// report whether a match can be played, scored in and finished. Runs in the
// browser; main.js writes the verdict into window.__selftest.

import { STEP } from './config.js';
import { EVENT_FULLTIME, EVENT_GOAL } from './world.js';

const NO_INPUT = { mx: 0, my: 0, sprint: false, pass: false, shoot: false, tackle: false, passPoint: null };
const MAX_SECONDS = 300;

export function runSelftest(world) {
  const started = Date.now();
  world.reset();
  let goals = 0;
  let steps = 0;
  let events = 0;
  let ended = false;
  while (steps * STEP < MAX_SECONDS) {
    events = world.step(STEP, NO_INPUT, true);
    steps += 1;
    if (events & EVENT_GOAL) goals += 1;
    if (world.state.phase === 'fulltime' || (events & EVENT_FULLTIME)) { ended = true; break; }
  }
  const state = world.state;
  const checks = {
    matchEnds: ended,
    clockReachesZero: state.clock === 0,
    atLeastOneGoal: goals >= 1,
    scoreMatchesGoals: state.score.home + state.score.away === goals,
    ballInsidePitch: state.ball.x >= 60 && state.ball.x <= 1220 && state.ball.y >= 100 && state.ball.y <= 720,
    playersInsidePitch: state.players.every((p) => p.x >= 60 && p.x <= 1220 && p.y >= 100 && p.y <= 720),
    shotsTaken: state.stats.homeShots + state.stats.awayShots > 0,
    passesMade: state.stats.homePasses + state.stats.awayPasses > 0,
  };
  const pass = Object.values(checks).every(Boolean);
  return {
    pass,
    checks,
    score: `${state.score.home}-${state.score.away}`,
    goals,
    steps,
    seconds: Math.round((Date.now() - started) / 100) / 10,
  };
}
