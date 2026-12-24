// Keyboard + mouse: WASD/arrows move, click drops a route pin, E interacts,
// F hops in/out of the drift-cart, SHIFT sprints or drifts, M opens the map.
export function attachInput(state, canvas, actions) {
  const keys = state.keys;
  addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    keys.add(k);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    actions.key(k);
  });
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    state.mouse.x = (e.clientX - r.left) / r.width * 1280;
    state.mouse.y = (e.clientY - r.top) / r.height * 720;
  });
  canvas.addEventListener('pointerdown', (e) => {
    const r = canvas.getBoundingClientRect();
    const mx = (e.clientX - r.left) / r.width * 1280;
    const my = (e.clientY - r.top) / r.height * 720;
    actions.click(mx, my);
  });
}
export function moveVector(state) {
  const k = state.keys;
  let x = 0, y = 0;
  if (k.has('a') || k.has('arrowleft')) x -= 1;
  if (k.has('d') || k.has('arrowright')) x += 1;
  if (k.has('w') || k.has('arrowup')) y -= 1;
  if (k.has('s') || k.has('arrowdown')) y += 1;
  const len = Math.hypot(x, y) || 1;
  return { x: x / len, y: y / len, active: x !== 0 || y !== 0 };
}
export const sprinting = (state) => state.keys.has('shift');
