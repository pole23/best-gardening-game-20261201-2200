// Keyboard and mouse input, in the canvas's logical 1280x720 coordinates.
// The canvas scales to the window; clicks are mapped back through its bounding box.

export const ACTION_CONFIRM = 1 << 0;
export const ACTION_PAUSE = 1 << 1;
export const ACTION_END_DAY = 1 << 2;
export const ACTION_MUTE = 1 << 3;
export const ACTION_HELP = 1 << 4;

export function createInput(canvas) {
  const state = {
    mouse: { x: -1, y: -1, inside: false },
    clicked: null, // {x, y} of the latest click, consumed by takeClick()
    hoverPlot: -1,
    keys: new Set(),
    actions: 0,
    toolKey: null, // '1'..'4' pressed this frame
    seedKey: null, // 'q','w','e','r','t','y' pressed this frame
    arrow: 0, // -1 / +1 from arrow keys this frame
  };

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = 1280 / rect.width;
    const scaleY = 720 / rect.height;
    return { x: (event.clientX - rect.left) * scaleX, y: (event.clientY - rect.top) * scaleY };
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = toLogical(event);
    state.mouse.x = p.x;
    state.mouse.y = p.y;
    state.mouse.inside = true;
  });
  canvas.addEventListener('mouseleave', () => { state.mouse.inside = false; });
  canvas.addEventListener('mousedown', (event) => {
    const p = toLogical(event);
    state.clicked = p;
    state.mouse.x = p.x;
    state.mouse.y = p.y;
    state.mouse.inside = true;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const k = event.key.toLowerCase();
    state.keys.add(k);
    if (k === ' ' || k === 'enter') { state.actions |= ACTION_CONFIRM; event.preventDefault(); }
    else if (k === 'p' || k === 'escape') state.actions |= ACTION_PAUSE;
    else if (k === 'n') state.actions |= ACTION_END_DAY;
    else if (k === 'm') state.actions |= ACTION_MUTE;
    else if (k === 'h') state.actions |= ACTION_HELP;
    else if (k >= '1' && k <= '4') state.toolKey = k;
    else if ('qwerty'.includes(k)) state.seedKey = k;
    else if (k === 'arrowleft') state.arrow = -1;
    else if (k === 'arrowright') state.arrow = 1;
    else if (k === 'arrowup') state.arrow = -4;
    else if (k === 'arrowdown') state.arrow = 4;
  });
  window.addEventListener('keyup', (event) => state.keys.delete(event.key.toLowerCase()));

  return {
    state,
    takeClick() { const c = state.clicked; state.clicked = null; return c; },
    takeActions() { const a = state.actions; state.actions = 0; return a; },
    takeToolKey() { const k = state.toolKey; state.toolKey = null; return k; },
    takeSeedKey() { const k = state.seedKey; state.seedKey = null; return k; },
    takeArrow() { const a = state.arrow; state.arrow = 0; return a; },
  };
}
