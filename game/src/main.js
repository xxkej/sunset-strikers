// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between four screens: title,
// play, paused and full time.
//
// ?seed=N fixes the match. ?shot=start|play|goal|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot. ?selftest=1 plays a whole match with
// both sides on autopilot and writes the verdict to window.__selftest.

import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_FULLTIME, EVENT_GOAL, PHASE_FULLTIME } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { runSelftest } from './selftest.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const selftest = params.get('selftest') === '1';
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return window.localStorage.getItem(BEST_KEY) ?? '';
  } catch {
    return '';
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, value);
  } catch {
    // Storage can be off (private windows): the best result then lasts this visit only.
  }
}

function bestLine(state) {
  if (state.score.home > state.score.away) return `won ${state.score.home}-${state.score.away}`;
  if (state.score.home === state.score.away) return `drew ${state.score.home}-${state.score.away}`;
  return `lost ${state.score.home}-${state.score.away}`;
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, readBest());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Sunset Strikers against Harbor Blues, two minutes.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    const line = bestLine(world.state);
    const prev = best;
    if (!prev || line.startsWith('won')) {
      best = line;
      saveBest(line);
    }
    announce(`Full time. Sunset Strikers ${world.state.score.home}, Harbor Blues ${world.state.score.away}.`);
  }

  function handleActions() {
    const taken = input.takeActions();
    if (taken.actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (taken.actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (taken.actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    return taken;
  }

  function step(taken) {
    if (screen === SCREEN_TITLE) {
      // The title screen idles over a live kickoff, so the pitch is never empty.
      world.step(STEP, { mx: 0, my: 0, sprint: false, pass: false, shoot: false, tackle: false, passPoint: null }, true);
      return;
    }
    const move = input.move();
    const control = {
      mx: move.mx, my: move.my, sprint: move.sprint,
      pass: taken.pass, shoot: taken.shoot, tackle: taken.tackle,
      passPoint: taken.passPoint,
    };
    const events = world.step(STEP, control, false);
    if (events & EVENT_GOAL) {
      const scorer = world.state.goalScorer;
      announce(scorer ? `Goal! ${scorer.name} scores. ${world.state.score.home} to ${world.state.score.away}.` : 'Goal!');
    }
    if ((events & EVENT_FULLTIME) || world.state.phase === PHASE_FULLTIME) endGame();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const taken = handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step(taken);
        accumulator -= STEP;
        taken.pass = false; taken.shoot = false; taken.tackle = false; taken.passPoint = null;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Sunset Strikers. Press Space or click to kick off.');
  requestAnimationFrame(frame);
}

if (selftest) {
  const result = runSelftest(world);
  document.title = result.pass ? 'SELFTEST PASS' : 'SELFTEST FAIL';
  window.__selftest = result;
  renderer.draw(world.state, world.state.phase === PHASE_FULLTIME ? SCREEN_OVER : SCREEN_PLAY, readBest());
} else if (shot) {
  runShot(shot);
} else {
  runGame();
}
