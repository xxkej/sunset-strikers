// Sunset Strikers — the match itself: players, ball, goals, clock and both
// teams' brains. A fixed-step simulation: the same seed and the same inputs
// always replay the same match. No rendering here, no DOM, no network.

import {
  AI, BALL, FORMATION, GOAL, GOAL_Y0, GOAL_Y1, MATCH_SECONDS, GOAL_HOLD_SECONDS,
  NAMES_AWAY, NAMES_HOME, PITCH, PLAYER, STAMINA, STEP, TEAM_AWAY, TEAM_HOME,
} from './config.js';

export const EVENT_GOAL = 1;
export const EVENT_FULLTIME = 2;
export const PHASE_KICKOFF = 'kickoff';
export const PHASE_PLAY = 'play';
export const PHASE_GOAL = 'goal';
export const PHASE_FULLTIME = 'fulltime';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
const goalX = (team) => (team.attacksRight ? PITCH.x + PITCH.w : PITCH.x);
const goalSign = (team) => (team.attacksRight ? 1 : -1);

function makePlayer(team, index, random) {
  const anchor = FORMATION[index];
  return {
    team, index, role: anchor.role,
    name: (team.key === 'home' ? NAMES_HOME : NAMES_AWAY)[index],
    number: index + 1,
    skin: Math.floor(random.next() * 4),
    x: 0, y: 0, vx: 0, vy: 0, face: team.attacksRight ? 0 : Math.PI,
    stamina: STAMINA.max,
    decideTimer: random.next() * AI.decideEvery,
    decision: { mode: 'anchor', tx: 0, ty: 0 },
    tackleCd: 0, stealTimer: 0, lungeTimer: 0, holdTimer: 0,
    controlled: false,
  };
}

/** A fresh match: teams in formation, the home side kicking off. */
export function createWorld(random) {
  const players = [];
  for (let i = 0; i < 5; i += 1) players.push(makePlayer(TEAM_HOME, i, random));
  for (let i = 0; i < 5; i += 1) players.push(makePlayer(TEAM_AWAY, i, random));

  const state = {
    players,
    ball: { x: 0, y: 0, z: 0, vz: 0, vx: 0, vy: 0, owner: null, lastTouch: null },
    score: { home: 0, away: 0 },
    clock: MATCH_SECONDS,
    phase: PHASE_KICKOFF,
    goalTimer: 0,
    goalScorer: null,
    goalTeam: null,
    kickoffTeam: TEAM_HOME,
    crowdExcitement: 0.25,
    crowdTime: 0,
    stats: { homeShots: 0, awayShots: 0, homePasses: 0, awayPasses: 0 },
    controlledIndex: 4,
    time: 0,
  };

  function formationSpot(player, ballX, ballY) {
    const anchor = FORMATION[player.index];
    const dir = player.team.attacksRight ? 1 : -1;
    const ax = PITCH.x + (dir > 0 ? anchor.x : 1 - anchor.x) * PITCH.w;
    const ay = PITCH.y + anchor.y * PITCH.h;
    // The whole shape leans toward the ball: a team that chases together.
    const lean = 0.22;
    const tx = ax + (ballX - (PITCH.x + PITCH.w / 2)) * lean * (player.role === 'GK' ? 0.1 : 1);
    const ty = ay + (ballY - (PITCH.y + PITCH.h / 2)) * lean * 0.55;
    return { x: clamp(tx, PITCH.x + 20, PITCH.x + PITCH.w - 20), y: clamp(ty, PITCH.y + 24, PITCH.y + PITCH.h - 24) };
  }

  function placeTeams(kickoffTeam) {
    for (const p of players) {
      const spot = formationSpot(p, PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2);
      p.x = spot.x; p.y = spot.y; p.vx = 0; p.vy = 0;
      p.face = p.team.attacksRight ? 0 : Math.PI;
      p.stamina = STAMINA.max; p.tackleCd = 0; p.stealTimer = 0; p.lungeTimer = 0; p.holdTimer = 0;
    }
    // The kickoff forward starts on the ball at the centre spot.
    const kicker = players.find((p) => p.team === kickoffTeam && p.role === 'FW');
    kicker.x = PITCH.x + PITCH.w / 2 + (kickoffTeam.attacksRight ? -26 : 26);
    kicker.y = PITCH.y + PITCH.h / 2;
    state.ball.x = PITCH.x + PITCH.w / 2;
    state.ball.y = PITCH.y + PITCH.h / 2;
    state.ball.z = 0; state.ball.vz = 0; state.ball.vx = 0; state.ball.vy = 0;
    state.ball.owner = kicker;
    state.ball.lastTouch = kicker;
    state.controlledIndex = players.indexOf(kicker);
  }

  function reset() {
    state.score = { home: 0, away: 0 };
    state.clock = MATCH_SECONDS;
    state.phase = PHASE_KICKOFF;
    state.goalTimer = 0;
    state.goalScorer = null;
    state.goalTeam = null;
    state.kickoffTeam = TEAM_HOME;
    state.crowdExcitement = 0.25;
    state.crowdTime = 0;
    state.stats = { homeShots: 0, awayShots: 0, homePasses: 0, awayPasses: 0 };
    state.time = 0;
    placeTeams(TEAM_HOME);
  }

  function nearestOpponent(player) {
    let best = null; let bestD = Infinity;
    for (const other of players) {
      if (other.team === player.team) continue;
      const d = dist(player.x, player.y, other.x, other.y);
      if (d < bestD) { bestD = d; best = other; }
    }
    return { player: best, distance: bestD };
  }

  function openTeammate(player) {
    let best = null; let bestScore = -Infinity;
    for (const mate of players) {
      if (mate.team !== player.team || mate === player) continue;
      const foe = nearestOpponent(mate);
      const forward = (mate.x - player.x) * goalSign(player.team);
      const score = foe.distance + forward * 0.45 - dist(player.x, player.y, mate.x, mate.y) * 0.15;
      if (score > bestScore) { bestScore = score; best = mate; }
    }
    return best;
  }

  function shootAt(player, targetY) {
    const gx = goalX(player.team) + goalSign(player.team) * 12;
    const gy = clamp(targetY, GOAL_Y0 + 14, GOAL_Y1 - 14);
    const dx = gx - state.ball.x; const dy = gy - state.ball.y;
    const len = Math.hypot(dx, dy) || 1;
    const speed = clamp(BALL.shootSpeed, BALL.minShootSpeed, BALL.shootSpeed);
    state.ball.vx = (dx / len) * speed;
    state.ball.vy = (dy / len) * speed;
    state.ball.vz = BALL.shotRise * (0.7 + random.next() * 0.6);
    state.ball.owner = null;
    state.ball.lastTouch = player;
    if (player.team.key === 'home') state.stats.homeShots += 1; else state.stats.awayShots += 1;
  }

  function passTo(player, mate) {
    const lead = 0.22;
    const tx = mate.x + mate.vx * lead; const ty = mate.y + mate.vy * lead;
    const dx = tx - state.ball.x; const dy = ty - state.ball.y;
    const len = Math.hypot(dx, dy) || 1;
    const speed = clamp(BALL.passSpeed, 320, BALL.passSpeed);
    state.ball.vx = (dx / len) * speed;
    state.ball.vy = (dy / len) * speed;
    state.ball.vz = 0;
    state.ball.owner = null;
    state.ball.lastTouch = player;
    state.ball.intended = mate;
    if (player.team.key === 'home') state.stats.homePasses += 1; else state.stats.awayPasses += 1;
  }

  function passTowardPoint(player, point) {
    const dx = point.x - state.ball.x; const dy = point.y - state.ball.y;
    const len = Math.hypot(dx, dy) || 1;
    state.ball.vx = (dx / len) * BALL.passSpeed;
    state.ball.vy = (dy / len) * BALL.passSpeed;
    state.ball.vz = 0;
    state.ball.owner = null;
    state.ball.lastTouch = player;
    state.ball.intended = null;
    if (player.team.key === 'home') state.stats.homePasses += 1; else state.stats.awayPasses += 1;
  }

  /** One brain tick for a single player: where to run, and what to do with the ball. */
  function decide(player) {
    const ball = state.ball;
    const foe = nearestOpponent(player);
    const ownGoalX = player.team.attacksRight ? PITCH.x : PITCH.x + PITCH.w;
    const targetGoalX = goalX(player.team);
    const goalDist = Math.abs(targetGoalX - ball.x);
    const hasBall = ball.owner === player;

    if (player.role === 'GK' && !hasBall) {
      const gx = player.team.attacksRight ? PITCH.x + 26 : PITCH.x + PITCH.w - 26;
      // Stand on the shooting lane: between the ball and the goal's centre,
      // shifted toward the ball so the far post stays covered.
      const centreY = PITCH.y + PITCH.h / 2;
      const gy = clamp(centreY + (ball.y - centreY) * 0.45, GOAL_Y0 + 12, GOAL_Y1 - 12);
      const rush = ball.owner && ball.owner.team !== player.team && Math.abs(ball.x - ownGoalX) < 190;
      // A shot flying at our goal: meet it where it will cross the line.
      if (!ball.owner && Math.hypot(ball.vx, ball.vy) > 300) {
        const towardUs = (ownGoalX < PITCH.x + PITCH.w / 2 && ball.vx < 0) || (ownGoalX > PITCH.x + PITCH.w / 2 && ball.vx > 0);
        if (towardUs && ball.vx !== 0) {
          const t = (ownGoalX - ball.x) / ball.vx;
          if (t > 0 && t < 1.2) {
            const py = clamp(ball.y + ball.vy * t, GOAL_Y0 + 8, GOAL_Y1 - 8);
            player.decision = { mode: 'chase', tx: ownGoalX + (ownGoalX < PITCH.x + PITCH.w / 2 ? 18 : -18), ty: py };
            return;
          }
        }
      }
      player.decision = { mode: 'anchor', tx: rush ? ball.x : gx, ty: rush ? ball.y : gy };
      return;
    }

    if (player.role === 'GK' && hasBall) {
      // A keeper never dribbles upfield: release it to the most open teammate.
      const mate = openTeammate(player);
      player.decision = mate ? { mode: 'pass', mate } : { mode: 'dribble', tx: goalX(player.team), ty: PITCH.y + PITCH.h / 2 };
      return;
    }

    if (hasBall) {
      const goalY = PITCH.y + PITCH.h / 2;
      const pressed = foe.distance < AI.passWhenPressed;
      if (goalDist < AI.shootRange && Math.abs(ball.y - goalY) < 260 && random.next() < 0.75) {
        // Aim for the far post from where the keeper stands.
        const keeper = players.find((p) => p.team !== player.team && p.role === 'GK');
        const farPost = keeper && keeper.y < goalY ? GOAL_Y1 - 18 : GOAL_Y0 + 18;
        player.decision = { mode: 'shoot', ty: farPost + random.range(-20, 20) };
      } else if (pressed && player.holdTimer <= 0 && random.next() < 0.85) {
        const mate = openTeammate(player);
        player.decision = mate ? { mode: 'pass', mate } : { mode: 'dribble', tx: targetGoalX, ty: goalY };
      } else {
        // Dribble at goal, steering around the nearest defender.
        let ty = goalY;
        if (foe.player && foe.distance < 90) ty = ball.y + (ball.y > foe.player.y ? 70 : -70);
        player.decision = { mode: 'dribble', tx: targetGoalX, ty: clamp(ty, PITCH.y + 30, PITCH.y + PITCH.h - 30) };
      }
      return;
    }

    const carrier = ball.owner;
    if (carrier && carrier.team !== player.team) {
      // Press the carrier with the two nearest outfielders; the rest hold shape.
      const pressers = players
        .filter((p) => p.team === player.team && p.role !== 'GK')
        .sort((a, b) => dist(a.x, a.y, ball.x, ball.y) - dist(b.x, b.y, ball.x, ball.y));
      if (pressers[0] === player || pressers[1] === player) {
        player.decision = { mode: 'chase', tx: ball.x, ty: ball.y };
      } else {
        const spot = formationSpot(player, ball.x, ball.y);
        player.decision = { mode: 'anchor', tx: spot.x, ty: spot.y };
      }
      return;
    }
    if (!carrier) {
      // Loose ball: the nearest of the team chases it.
      const chasers = players
        .filter((p) => p.team === player.team && p.role !== 'GK')
        .sort((a, b) => dist(a.x, a.y, ball.x, ball.y) - dist(b.x, b.y, ball.x, ball.y));
      if (chasers[0] === player) {
        player.decision = { mode: 'chase', tx: ball.x, ty: ball.y };
      } else {
        const spot = formationSpot(player, ball.x, ball.y);
        player.decision = { mode: 'anchor', tx: spot.x, ty: spot.y };
      }
      return;
    }
    // Our team has it: spread out, offer a passing lane.
    const spot = formationSpot(player, ball.x, ball.y);
    const forward = goalSign(player.team) * 60;
    player.decision = { mode: 'anchor', tx: clamp(spot.x + forward, PITCH.x + 20, PITCH.x + PITCH.w - 20), ty: spot.y };
  }

  function movePlayer(player, dt, wantX, wantY, sprinting) {
    const speed = PLAYER.speed * (sprinting ? PLAYER.sprintSpeed / PLAYER.speed : 1)
      * (player.stamina < STAMINA.lowLine ? 0.82 : 1)
      * (state.ball.owner === player ? PLAYER.dribbleSlow : 1);
    const dx = wantX - player.x; const dy = wantY - player.y;
    const len = Math.hypot(dx, dy);
    let tvx = 0; let tvy = 0;
    if (len > 4) { tvx = (dx / len) * speed; tvy = (dy / len) * speed; }
    player.vx += clamp(tvx - player.vx, -PLAYER.accel * dt, PLAYER.accel * dt);
    player.vy += clamp(tvy - player.vy, -PLAYER.accel * dt, PLAYER.accel * dt);
    player.x = clamp(player.x + player.vx * dt, PITCH.x + 8, PITCH.x + PITCH.w - 8);
    player.y = clamp(player.y + player.vy * dt, PITCH.y + 8, PITCH.y + PITCH.h - 8);
    if (Math.abs(player.vx) + Math.abs(player.vy) > 12) player.face = Math.atan2(player.vy, player.vx);
    if (sprinting && len > 4) player.stamina = Math.max(0, player.stamina - STAMINA.sprintDrain * dt);
    else player.stamina = Math.min(STAMINA.max, player.stamina + STAMINA.regen * dt);
    if (player.tackleCd > 0) player.tackleCd -= dt;
    if (player.lungeTimer > 0) player.lungeTimer -= dt;
  }

  function tryTrap(player) {
    const ball = state.ball;
    if (ball.owner) return false;
    const speed = Math.hypot(ball.vx, ball.vy);
    // A keeper smothers shots: a bigger catching radius and no speed limit.
    const limit = player.role === 'GK' ? 1100 : 380;
    const radius = player.role === 'GK' ? BALL.controlRadius + 10 : BALL.controlRadius + 4;
    if (speed > limit) return false;
    if (dist(player.x, player.y, ball.x, ball.y) > radius) return false;
    ball.owner = player;
    ball.vx = 0; ball.vy = 0; ball.vz = 0; ball.z = 0;
    ball.lastTouch = player;
    player.holdTimer = 0.9;
    return true;
  }

  function checkGoal() {
    const ball = state.ball;
    if (ball.owner || ball.z > 60) return null;
    if (ball.x < PITCH.x && ball.y > GOAL_Y0 && ball.y < GOAL_Y1) return TEAM_AWAY;
    if (ball.x > PITCH.x + PITCH.w && ball.y > GOAL_Y0 && ball.y < GOAL_Y1) return TEAM_HOME;
    return null;
  }

  function onGoal(team) {
    if (team.key === 'home') state.score.home += 1; else state.score.away += 1;
    state.goalTeam = team;
    state.goalScorer = state.ball.lastTouch;
    state.phase = PHASE_GOAL;
    state.goalTimer = GOAL_HOLD_SECONDS;
    state.crowdExcitement = 1;
    state.kickoffTeam = team.key === 'home' ? TEAM_AWAY : TEAM_HOME;
  }

  function chooseControlled() {
    const ball = state.ball;
    if (ball.owner && ball.owner.team.key === 'home') {
      state.controlledIndex = players.indexOf(ball.owner);
      return;
    }
    let best = null; let bestD = Infinity;
    for (const p of players) {
      if (p.team.key !== 'home') continue;
      const d = dist(p.x, p.y, ball.x, ball.y);
      if (d < bestD) { bestD = d; best = p; }
    }
    if (best) state.controlledIndex = players.indexOf(best);
  }

  /**
   * Advance the match one fixed step.
   * `control` drives the human's player: { mx, my, sprint, pass, shoot,
   * tackle, passPoint } with pass/shoot/tackle as edge-triggered booleans.
   * When `autopilotHome` is true the home side plays itself (self-test,
   * screenshots), and `control` is ignored.
   * Returns an event bitmask (EVENT_GOAL, EVENT_FULLTIME).
   */
  function step(dt, control, autopilotHome) {
    let events = 0;
    state.time += dt;
    state.crowdTime += dt;
    state.crowdExcitement = Math.max(0.2, state.crowdExcitement - dt * 0.25);

    if (state.phase === PHASE_FULLTIME) return events;

    if (state.phase === PHASE_GOAL) {
      state.goalTimer -= dt;
      if (state.goalTimer <= 0) {
        placeTeams(state.kickoffTeam);
        state.phase = PHASE_PLAY;
      }
      return events;
    }

    if (state.phase === PHASE_KICKOFF) state.phase = PHASE_PLAY;

    // The clock only runs while the ball is live.
    state.clock -= dt;
    if (state.clock <= 0) {
      state.clock = 0;
      state.phase = PHASE_FULLTIME;
      return EVENT_FULLTIME;
    }

    const ball = state.ball;
    const controlled = players[state.controlledIndex];

    for (const p of players) {
      p.decideTimer -= dt;
      if (p.holdTimer > 0) p.holdTimer -= dt;
      const isControlled = p === controlled && !autopilotHome;
      if (!isControlled && p.decideTimer <= 0) {
        decide(p);
        p.decideTimer = AI.decideEvery;
      }
      if (isControlled) continue;

      const d = p.decision;
      if (d.mode === 'shoot' && ball.owner === p) {
        shootAt(p, d.ty);
        p.decideTimer = AI.decideEvery;
      } else if (d.mode === 'pass' && ball.owner === p && d.mate) {
        passTo(p, d.mate);
        p.decideTimer = AI.decideEvery;
      } else {
        const sprint = d.mode === 'chase' && p.stamina > STAMINA.lowLine;
        movePlayer(p, dt, d.tx ?? p.x, d.ty ?? p.y, sprint);
      }
    }

    // The human's player.
    if (!autopilotHome && controlled) {
      const sprint = control.sprint && controlled.stamina > 0;
      const mx = control.mx || 0; const my = control.my || 0;
      const len = Math.hypot(mx, my) || 1;
      const wantX = controlled.x + (mx / len) * 60 * (Math.abs(mx) + Math.abs(my) > 0.05 ? 1 : 0);
      const wantY = controlled.y + (my / len) * 60 * (Math.abs(mx) + Math.abs(my) > 0.05 ? 1 : 0);
      movePlayer(controlled, dt, wantX, wantY, sprint);
      if (control.tackle && controlled.tackleCd <= 0 && ball.owner && ball.owner.team !== controlled.team) {
        controlled.tackleCd = PLAYER.tackleCooldown;
        controlled.lungeTimer = 0.22;
        if (dist(controlled.x, controlled.y, ball.owner.x, ball.owner.y) < PLAYER.tackleRange + 14) {
          ball.vx = (ball.x - ball.owner.x) * 4 + controlled.vx * 0.6;
          ball.vy = (ball.y - ball.owner.y) * 4 + controlled.vy * 0.6;
          ball.owner = null;
        }
      }
      if (ball.owner === controlled) {
        if (control.shoot) shootAt(controlled, PITCH.y + PITCH.h / 2 + (controlled.y > PITCH.y + PITCH.h / 2 ? -46 : 46));
        else if (control.pass) {
          if (control.passPoint) passTowardPoint(controlled, control.passPoint);
          else {
            const mate = openTeammate(controlled);
            if (mate) passTo(controlled, mate);
          }
        }
      }
    }

    if (autopilotHome && controlled && ball.owner === controlled) {
      // The autopilot's own decisions were made in the loop above; if it chose
      // to shoot or pass, that already happened. Keep the controlled player in
      // step with whoever has the ball.
    }

    // Ball physics.
    if (ball.owner) {
      const o = ball.owner;
      ball.x = o.x + Math.cos(o.face) * (PLAYER.radius + 9);
      ball.y = o.y + Math.sin(o.face) * (PLAYER.radius + 9);
      ball.z = 0;
    } else {
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      ball.z += ball.vz * dt;
      if (ball.z > 0) ball.vz -= 260 * dt;
      if (ball.z <= 0) { ball.z = 0; ball.vz = 0; }
      const damp = Math.exp(-BALL.friction * dt);
      ball.vx *= damp; ball.vy *= damp;
      if (Math.hypot(ball.vx, ball.vy) > BALL.maxSpeed) {
        const s = BALL.maxSpeed / Math.hypot(ball.vx, ball.vy);
        ball.vx *= s; ball.vy *= s;
      }
      // Bounce off the touchlines; the goal lines bounce too, outside the mouth.
      if (ball.y < PITCH.y + BALL.radius) { ball.y = PITCH.y + BALL.radius; ball.vy = Math.abs(ball.vy) * 0.55; }
      if (ball.y > PITCH.y + PITCH.h - BALL.radius) { ball.y = PITCH.y + PITCH.h - BALL.radius; ball.vy = -Math.abs(ball.vy) * 0.55; }
      if (ball.x < PITCH.x + BALL.radius && !(ball.y > GOAL_Y0 && ball.y < GOAL_Y1)) {
        ball.x = PITCH.x + BALL.radius; ball.vx = Math.abs(ball.vx) * 0.55;
      }
      if (ball.x > PITCH.x + PITCH.w - BALL.radius && !(ball.y > GOAL_Y0 && ball.y < GOAL_Y1)) {
        ball.x = PITCH.x + PITCH.w - BALL.radius; ball.vx = -Math.abs(ball.vx) * 0.55;
      }
      const scorer = checkGoal();
      if (scorer) {
        onGoal(scorer);
        return EVENT_GOAL;
      }
      // Trapping and interceptions.
      const sorted = [...players].sort((a, b) => dist(a.x, a.y, ball.x, ball.y) - dist(b.x, b.y, ball.x, ball.y));
      for (const p of sorted.slice(0, 3)) tryTrap(p);
    }

    // Pressing steals: a defender glued to the carrier wins the ball.
    if (ball.owner) {
      for (const p of players) {
        if (!ball.owner) break;
        if (p.team === ball.owner.team) continue;
        if (dist(p.x, p.y, ball.owner.x, ball.owner.y) < PLAYER.tackleRange) {
          p.stealTimer += dt;
          if (p.stealTimer >= PLAYER.stealTime) {
            p.stealTimer = 0;
            ball.vx = (p.x - ball.owner.x) * 3;
            ball.vy = (p.y - ball.owner.y) * 3;
            ball.owner = null;
          }
        } else p.stealTimer = 0;
      }
    }

    chooseControlled();
    return events;
  }

  reset();
  return { state, reset, step, placeTeams };
}
