# Sunset Strikers

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/xxkej/sunset-strikers/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/xxkej/sunset-strikers/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

An original 5-a-side soccer game for the [make.fun “Make the best soccer game” bounty](https://make.fun/bounty/best-soccer-game-20261207-1600).

Sunset Strikers vs Harbor Blues: a two-minute match under the lights. You are the orange team — chase the ball, shape a move, and outscore the Blues before the clock runs out. The crowd jumps when the ball crosses the line.

## Play

Open `game/index.html` in a desktop browser — no build step, no network, no dependencies. Or serve it locally:

```
node serve.ts   # then open http://localhost:8080
```

- **Move:** WASD or arrow keys (the ringed player is yours; control switches to whoever has the ball)
- **Sprint:** Shift — it drains stamina, and tired legs are slower
- **Shoot:** Space — the ball rises off the grass; aim for the far post
- **Pass:** X, or click anywhere on the pitch to pass toward that spot; the PASS and SHOOT buttons work with the mouse alone
- **Tackle:** Space while defending lunges at the carrier; press a defender into the carrier to win it back
- **Pause:** P or Esc

Kick off, score, celebrate, kick off again. Full time brings the whistle, the result, the match stats and a Play again button.

## The game

- A marked pitch with two goals, two five-player teams, a ball, a scoreboard and a two-minute clock — a match that can end
- Passing, pressing, shooting and stamina that reward shaping a move rather than chasing the ball
- AI teammates who hold their shape and offer lanes; AI opponents who press, mark, dribble and shoot
- A goalkeeper who guards his line and rushes a close shot
- A crowd that bounces when a goal goes in, and a GOAL! banner with the scorer's name
- Arcade rules: the ball stays in play off the touchlines, so the match never stalls

## Layout

- `game/` — the game itself: `index.html` and `src/` (one module per job: config, random, world, input, render, shots, selftest, main)
- `screenshots/` — 4 real renders of the game
- `main.ts` — the entrypoint: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's library, unchanged
