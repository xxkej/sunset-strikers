// Keyboard and mouse for Sunset Strikers. WASD or arrows run, Shift sprints,
// Space (or K) shoots, X (or J) passes to the best teammate, and a mouse click
// on the pitch passes toward that spot. The on-screen PASS and SHOOT buttons
// are clickable too, so the game is fully playable with the mouse alone.
// Enter / Space starts from the title screen and restarts after full time.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const KEYMAP = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  ShiftLeft: 'sprint', ShiftRight: 'sprint',
};

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  let clickPoint = null;
  let clickButton = null;

  function key(code) {
    return held.has(code);
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
    held.add(event.code);
    pressed.add(event.code);
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => held.clear());

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (event.clientX - rect.left) * scaleX;
    const y = (event.clientY - rect.top) * scaleY;
    if (y > canvas.height - 52 && x > canvas.width - 320) {
      clickButton = x > canvas.width - 160 ? 'shoot' : 'pass';
    } else {
      clickPoint = { x, y };
    }
  });

  return {
    /** Normalised movement vector for this frame (-1..1 on each axis). */
    move() {
      let mx = 0; let my = 0;
      if (key('KeyA') || key('ArrowLeft')) mx -= 1;
      if (key('KeyD') || key('ArrowRight')) mx += 1;
      if (key('KeyW') || key('ArrowUp')) my -= 1;
      if (key('KeyS') || key('ArrowDown')) my += 1;
      return { mx, my, sprint: key('ShiftLeft') || key('ShiftRight') };
    },
    /** Edge-triggered actions since the last call; each fires at most once. */
    takeActions() {
      let actions = 0;
      const shoot = pressed.has('Space') || pressed.has('KeyK') || clickButton === 'shoot';
      const pass = pressed.has('KeyX') || pressed.has('KeyJ') || clickButton === 'pass';
      const tackle = pressed.has('Space') || pressed.has('KeyK');
      const confirm = pressed.has('Enter') || pressed.has('Space') || clickPoint !== null || clickButton !== null;
      const pause = pressed.has('KeyP') || pressed.has('Escape');
      if (confirm) actions |= ACTION_CONFIRM;
      if (pause) actions |= ACTION_PAUSE;
      const out = { shoot, pass, tackle, actions, passPoint: clickPoint };
      pressed.clear();
      clickPoint = null;
      clickButton = null;
      return out;
    },
  };
}
