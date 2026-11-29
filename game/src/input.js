// Keyboard input for two players on one keyboard, plus a small input
// buffer so a press slightly before recovery still comes out.

export const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS',
  jab: 'KeyF', kick: 'KeyG', blast: 'KeyH',
};
export const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown',
  jab: 'Comma', kick: 'Period', blast: 'Slash',
};

const held = new Set();
const pressedQueue = []; // {code, time}

export function installInput() {
  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) {
      held.add(e.code);
      pressedQueue.push({ code: e.code, t: performance.now() });
    }
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => held.clear());
}

export function isHeld(code) { return held.has(code); }

// Was the key pressed within the last `windowMs` ms? Consumes it.
export function wasPressed(code, windowMs = 140) {
  const now = performance.now();
  for (let i = pressedQueue.length - 1; i >= 0; i--) {
    if (now - pressedQueue[i].t > windowMs) { pressedQueue.splice(0, i + 1); break; }
    if (pressedQueue[i].code === code) { pressedQueue.splice(i, 1); return true; }
  }
  return false;
}

export function drainPressed() { pressedQueue.length = 0; }

// Read one player's intent from the keyboard for this frame.
export function readPlayerInput(map, facing) {
  const fwd = facing === 1 ? map.right : map.left;
  const back = facing === 1 ? map.left : map.right;
  return {
    forward: isHeld(fwd),
    back: isHeld(back),
    jump: wasPressed(map.up),
    crouch: isHeld(map.down),
    block: isHeld(map.down) || isHeld(back),
    jab: wasPressed(map.jab),
    kick: wasPressed(map.kick),
    blast: wasPressed(map.blast),
  };
}
