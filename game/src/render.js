// Sunset Strikers — everything the eye sees, drawn on one canvas: the stands
// and their crowd, the striped pitch with its marked areas and two goals, the
// two kits, the ball (with a shadow, so a rising shot reads), the scoreboard
// and clock, the stamina bar, the PASS/SHOOT buttons, and the title, goal,
// pause and full-time screens. Pure drawing: no rules live here.

import {
  BALL, FONT, GOAL, GOAL_Y0, GOAL_Y1, MATCH_SECONDS, PALETTE, PITCH,
  PLAYER, TEAM_AWAY, TEAM_HOME, VIEW,
} from './config.js';
import { PHASE_FULLTIME, PHASE_GOAL } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function formatClock(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = VIEW.width * dpr;
  canvas.height = VIEW.height * dpr;
  ctx.scale(dpr, dpr);

  // The crowd is fixed at boot so every frame of one visit agrees with the last.
  let seed = 20261208;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const crowd = [];
  const crowdColours = PALETTE.crowdDot;
  function crowdRow(x0, y0, x1, y1, rows, cols) {
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        crowd.push({
          x: x0 + ((x1 - x0) * c) / cols + rnd() * 6,
          y: y0 + ((y1 - y0) * r) / rows + rnd() * 5,
          colour: crowdColours[Math.floor(rnd() * crowdColours.length)],
          phase: rnd() * Math.PI * 2,
          size: 2.4 + rnd() * 2.2,
        });
      }
    }
  }
  crowdRow(20, 8, VIEW.width - 20, 96, 5, 120);
  crowdRow(20, VIEW.height - 92, VIEW.width - 20, VIEW.height - 8, 5, 120);
  crowdRow(8, 110, 56, VIEW.height - 110, 14, 4);
  crowdRow(VIEW.width - 56, 110, VIEW.width - 8, VIEW.height - 110, 14, 4);

  function drawStands(state) {
    ctx.fillStyle = PALETTE.stand;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = PALETTE.standRoof;
    ctx.fillRect(0, 0, VIEW.width, 6);
    ctx.fillRect(0, VIEW.height - 6, VIEW.width, 6);
    const jump = state.crowdExcitement;
    for (const dot of crowd) {
      const bounce = Math.abs(Math.sin(state.crowdTime * 7 + dot.phase)) * jump * 7;
      ctx.fillStyle = dot.colour;
      ctx.beginPath();
      ctx.arc(dot.x, dot.y - bounce, dot.size, 0, Math.PI * 2);
      ctx.fill();
    }
    // Advertising boards around the pitch.
    ctx.fillStyle = '#f5f0e6';
    ctx.font = `bold 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('SUNSET STRIKERS  •  MAKE.FUN CUP  •  HARBOR BLUES', VIEW.width / 2, PITCH.y - 12);
  }

  function drawPitch() {
    for (let i = 0; i < 10; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? PALETTE.grassA : PALETTE.grassB;
      ctx.fillRect(PITCH.x + (PITCH.w / 10) * i, PITCH.y, PITCH.w / 10, PITCH.h);
    }
    ctx.strokeStyle = PALETTE.line;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
    // Halfway line and centre circle.
    ctx.beginPath();
    ctx.moveTo(PITCH.x + PITCH.w / 2, PITCH.y);
    ctx.lineTo(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 78, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = PALETTE.line;
    ctx.beginPath();
    ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    // Penalty boxes and six-yard boxes, both ends.
    for (const side of [0, 1]) {
      const x0 = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
      const dir = side === 0 ? 1 : -1;
      ctx.strokeRect(Math.min(x0, x0 + dir * 150), PITCH.y + 118, 150, PITCH.h - 236);
      ctx.strokeRect(Math.min(x0, x0 + dir * 62), PITCH.y + 208, 62, PITCH.h - 416);
      ctx.beginPath();
      ctx.arc(x0 + dir * 108, PITCH.y + PITCH.h / 2, 4, 0, Math.PI * 2);
      ctx.fill();
      // Penalty arc.
      ctx.beginPath();
      ctx.arc(x0 + dir * 108, PITCH.y + PITCH.h / 2, 72, side === 0 ? -Math.PI / 3 : Math.PI - Math.PI / 3, side === 0 ? Math.PI / 3 : Math.PI + Math.PI / 3);
      ctx.stroke();
    }
    // Corner arcs.
    for (const [cx, cy, a0] of [
      [PITCH.x, PITCH.y, 0], [PITCH.x + PITCH.w, PITCH.y, Math.PI / 2],
      [PITCH.x, PITCH.y + PITCH.h, -Math.PI / 2], [PITCH.x + PITCH.w, PITCH.y + PITCH.h, Math.PI],
    ]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 16, a0, a0 + Math.PI / 2);
      ctx.stroke();
    }
  }

  function drawGoal(x, facing) {
    const top = GOAL_Y0; const bottom = GOAL_Y1;
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(Math.min(x, x + facing * GOAL.depth), top, GOAL.depth, GOAL.mouth);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.strokeRect(Math.min(x, x + facing * GOAL.depth), top, GOAL.depth, GOAL.mouth);
    // Netting.
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1;
    for (let gx = 0; gx <= GOAL.depth; gx += 7) {
      ctx.beginPath();
      ctx.moveTo(x + facing * gx, top);
      ctx.lineTo(x + facing * gx, bottom);
      ctx.stroke();
    }
    for (let gy = top; gy <= bottom; gy += 10) {
      ctx.beginPath();
      ctx.moveTo(x, gy);
      ctx.lineTo(x + facing * GOAL.depth, gy);
      ctx.stroke();
    }
    // Posts.
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(x, top, GOAL.post, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x, bottom, GOAL.post, 0, Math.PI * 2); ctx.fill();
  }

  function drawPlayer(player, isControlled) {
    const team = player.team;
    const kit = team.colour;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(player.x + 2, player.y + PLAYER.radius * 0.75, PLAYER.radius * 0.9, PLAYER.radius * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    if (isControlled) {
      ctx.strokeStyle = PALETTE.accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(player.x, player.y, PLAYER.radius + 6, 0, Math.PI * 2);
      ctx.stroke();
      // Direction arrow.
      const ax = player.x + Math.cos(player.face) * (PLAYER.radius + 16);
      const ay = player.y + Math.sin(player.face) * (PLAYER.radius + 16);
      ctx.fillStyle = PALETTE.accent;
      ctx.beginPath();
      ctx.moveTo(ax + Math.cos(player.face) * 8, ay + Math.sin(player.face) * 8);
      ctx.lineTo(ax + Math.cos(player.face + 2.5) * 7, ay + Math.sin(player.face + 2.5) * 7);
      ctx.lineTo(ax + Math.cos(player.face - 2.5) * 7, ay + Math.sin(player.face - 2.5) * 7);
      ctx.closePath();
      ctx.fill();
    }
    // Body: shirt circle with a trim ring, number on top.
    ctx.fillStyle = kit;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = team.trim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER.radius - 1.5, 0, Math.PI * 2);
    ctx.stroke();
    // Head.
    ctx.fillStyle = PALETTE.skin[player.skin];
    ctx.beginPath();
    ctx.arc(player.x, player.y - 3, 6.5, 0, Math.PI * 2);
    ctx.fill();
    // Number.
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(player.number), player.x, player.y + 7);
    ctx.textBaseline = 'alphabetic';
    // Goalkeeper wears gloves: a bright band.
    if (player.role === 'GK') {
      ctx.strokeStyle = '#ffe14d';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(player.x, player.y, PLAYER.radius - 5, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Tired legs: a puff when stamina is low.
    if (player.stamina < 25) {
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = `bold 11px ${FONT}`;
      ctx.fillText('…', player.x, player.y - PLAYER.radius - 6);
    }
  }

  function drawBall(state) {
    const ball = state.ball;
    const lift = ball.z;
    // Shadow stays on the grass; the ball rises above it.
    ctx.fillStyle = 'rgba(0,0,0,0.30)';
    ctx.beginPath();
    ctx.ellipse(ball.x + 2, ball.y + 5, BALL.radius * (1 - lift / 160), BALL.radius * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    const by = ball.y - lift;
    ctx.fillStyle = PALETTE.ball;
    ctx.beginPath();
    ctx.arc(ball.x, by, BALL.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#222';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(ball.x, by, BALL.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.arc(ball.x - 1.5, by - 1, 2.2, 0, Math.PI * 2);
    ctx.arc(ball.x + 3, by + 2.5, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawScoreboard(state) {
    const cx = VIEW.width / 2;
    const w = 460; const h = 46;
    ctx.fillStyle = PALETTE.scoreboard;
    ctx.beginPath();
    ctx.roundRect(cx - w / 2, 8, w, h, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(cx - w / 2, 8, w, h, 8);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillStyle = TEAM_HOME.colour;
    ctx.fillText(TEAM_HOME.short, cx - 168, 32);
    ctx.fillStyle = PALETTE.scoreboardText;
    ctx.fillText(`${state.score.home}  –  ${state.score.away}`, cx - 58, 32);
    ctx.fillStyle = TEAM_AWAY.colour;
    ctx.fillText(TEAM_AWAY.short, cx + 52, 32);
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `bold 22px ${FONT}`;
    ctx.fillText(formatClock(state.clock), cx + 168, 28);
    ctx.textBaseline = 'alphabetic';
    // Half label inside the bar, under the clock.
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `11px ${FONT}`;
    ctx.fillText(state.clock > MATCH_SECONDS / 2 ? '1ST HALF' : '2ND HALF', cx + 168, 50);
  }

  function drawHud(state, screen) {
    const controlled = state.players[state.controlledIndex];
    // Stamina bar for the player you control.
    const bx = 76; const by = VIEW.height - 40; const bw = 190; const bh = 12;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath();
    ctx.roundRect(bx - 8, by - 22, bw + 16, 34, 6);
    ctx.fill();
    ctx.fillStyle = '#2c3140';
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = controlled.stamina > 25 ? '#7ed491' : '#e5534b';
    ctx.fillRect(bx, by, bw * (controlled.stamina / 100), bh);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `12px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`${controlled.name}  #${controlled.number}  ·  stamina`, bx, by - 6);
    // Controls hint.
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('WASD / arrows move · Shift sprint · Space shoot · X pass · click pitch to pass · P pause', VIEW.width / 2, VIEW.height - 12);
    // PASS / SHOOT buttons.
    for (const [label, x, active] of [['PASS', VIEW.width - 316, false], ['SHOOT', VIEW.width - 156, false]]) {
      ctx.fillStyle = active ? PALETTE.accent : 'rgba(20,24,33,0.85)';
      ctx.strokeStyle = label === 'SHOOT' ? '#ff7a1a' : 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x, VIEW.height - 52, 148, 40, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = label === 'SHOOT' ? '#ffffff' : PALETTE.text;
      ctx.font = `bold 15px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(label, x + 74, VIEW.height - 26);
    }
    if (screen === SCREEN_PLAY && state.phase === PHASE_GOAL) {
      const scorer = state.goalScorer;
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.banner;
      ctx.font = `bold 92px ${FONT}`;
      ctx.fillText('GOAL!', VIEW.width / 2, VIEW.height / 2 - 10);
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold 28px ${FONT}`;
      const who = scorer ? `${scorer.name} scores for ${scorer.team.name}` : `${state.goalTeam ? state.goalTeam.name : ''} scores`;
      ctx.fillText(who, VIEW.width / 2, VIEW.height / 2 + 42);
      ctx.font = `22px ${FONT}`;
      ctx.fillText(`${TEAM_HOME.short} ${state.score.home} – ${state.score.away} ${TEAM_AWAY.short}`, VIEW.width / 2, VIEW.height / 2 + 82);
    }
  }

  function overlayPanel(title, lines, accent) {
    ctx.fillStyle = 'rgba(10,12,18,0.72)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const w = 640; const h = 330;
    const x = VIEW.width / 2 - w / 2; const y = VIEW.height / 2 - h / 2 - 20;
    ctx.fillStyle = '#171b26';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 14);
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 14);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = accent;
    ctx.font = `bold 44px ${FONT}`;
    ctx.fillText(title, VIEW.width / 2, y + 66);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `17px ${FONT}`;
    lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, y + 116 + i * 30));
  }

  function draw(state, screen, best) {
    ctx.clearRect(0, 0, VIEW.width, VIEW.height);
    drawStands(state);
    drawPitch();
    drawGoal(PITCH.x, -1);
    drawGoal(PITCH.x + PITCH.w, 1);
    for (const p of state.players) drawPlayer(p, screen === SCREEN_PLAY && p === state.players[state.controlledIndex]);
    drawBall(state);
    drawScoreboard(state);
    if (screen === SCREEN_TITLE) {
      overlayPanel('SUNSET STRIKERS', [
        'Sunset Strikers vs Harbor Blues — a 2-minute, 5-a-side match.',
        'You are the orange team. Control the ringed player: chase the ball,',
        'pass with X or a click, shoot with Space, sprint with Shift.',
        'Outscore the Blues before the clock runs out.',
        '',
        'Press Space or click to kick off',
        best ? `Best result: ${best}` : '',
      ], PALETTE.accent);
    } else if (screen === SCREEN_OVER) {
      const win = state.score.home > state.score.away;
      const draw = state.score.home === state.score.away;
      overlayPanel(
        draw ? 'FULL TIME — DRAW' : win ? 'FULL TIME — YOU WIN!' : 'FULL TIME — BLUES WIN',
        [
          `${TEAM_HOME.name} ${state.score.home} – ${state.score.away} ${TEAM_AWAY.name}`,
          `Shots ${state.stats.homeShots} – ${state.stats.awayShots}   ·   Passes ${state.stats.homePasses} – ${state.stats.awayPasses}`,
          '',
          'Press Enter or click to play again',
          best ? `Best result: ${best}` : '',
        ],
        draw ? '#f5f0e6' : win ? PALETTE.accent : '#e5534b',
      );
    } else if (screen === SCREEN_PAUSED) {
      overlayPanel('PAUSED', ['Press P or Space to keep playing.'], PALETTE.muted);
    } else {
      drawHud(state, screen);
    }
  }

  return { draw };
}
