// Lanternwild — keyboard and mouse. Held keys are state; one-shot actions
// are queued as names for main.js, so screens decide what a key means.

export function createInput(canvas, view) {
  const input = {
    up: false, down: false, left: false, right: false, sprint: false,
    mouseHeld: false, mouseWorld: null, mouseScreen: { x: 0, y: 0 },
    queue: [],
  };
  const held = {
    KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
    ShiftLeft: 'sprint', ShiftRight: 'sprint',
  };
  const actions = {
    KeyE: 'interact', Space: 'swing', KeyF: 'swing', KeyM: 'map', Tab: 'map',
    KeyP: 'pause', Escape: 'pause', KeyQ: 'tonic', KeyN: 'mute',
    Enter: 'confirm', KeyR: 'restart',
  };
  window.addEventListener('keydown', e => {
    if (held[e.code]) input[held[e.code]] = true;
    if (actions[e.code] && !e.repeat) input.queue.push(actions[e.code]);
    if (['Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
  });
  window.addEventListener('keyup', e => {
    if (held[e.code]) input[held[e.code]] = false;
  });
  function toScreen(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) / r.width * view.w,
      y: (e.clientY - r.top) / r.height * view.h,
    };
  }
  canvas.addEventListener('mousedown', e => {
    input.mouseScreen = toScreen(e);
    input.mouseHeld = true;
    input.queue.push('click');
  });
  window.addEventListener('mouseup', () => { input.mouseHeld = false; });
  canvas.addEventListener('mousemove', e => { input.mouseScreen = toScreen(e); });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  return input;
}

export function drainActions(input) {
  const out = input.queue.slice();
  input.queue.length = 0;
  return out;
}
