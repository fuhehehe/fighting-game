// Ember Clash — keyboard input for two players sharing one keyboard.
//
// P1 plays on the left hand (A/D/W/S + F/G/H), P2 on the arrows plus
// comma / period / slash. Presses are queued with a timestamp so a button
// hit a few frames before recovery still comes out — the game should feel
// responsive, never like it ate your input.

export const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS',
  jab: 'KeyF', kick: 'KeyG', blast: 'KeyH',
};
export const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown',
  jab: 'Comma', kick: 'Period', blast: 'Slash',
};

const down = new Set();
const pressLog = []; // { code, at } in arrival order

export function installInput() {
  window.addEventListener('keydown', (event) => {
    if (event.code === 'ArrowLeft' || event.code === 'ArrowRight' ||
        event.code === 'ArrowUp' || event.code === 'ArrowDown' ||
        event.code === 'Space') {
      event.preventDefault();
    }
    if (event.repeat) return;
    down.add(event.code);
    pressLog.push({ code: event.code, at: performance.now() });
  });
  window.addEventListener('keyup', (event) => down.delete(event.code));
  window.addEventListener('blur', () => down.clear());
}

export function keyDown(code) {
  return down.has(code);
}

// True once if the key was pressed within the last `windowMs` milliseconds.
// Consumes the press so it cannot fire twice.
export function keyPressed(code, windowMs = 150) {
  const now = performance.now();
  for (let i = pressLog.length - 1; i >= 0; i--) {
    const entry = pressLog[i];
    if (now - entry.at > windowMs) {
      pressLog.splice(0, i + 1);
      break;
    }
    if (entry.code === code) {
      pressLog.splice(i, 1);
      return true;
    }
  }
  return false;
}

// One frame of intent for a player. `facing` flips left/right when the
// fighters swap sides, so "forward" always means "toward the opponent".
export function readControls(map, facing) {
  const toward = facing === 1 ? map.right : map.left;
  const away = facing === 1 ? map.left : map.right;
  return {
    forward: keyDown(toward),
    back: keyDown(away),
    jump: keyPressed(map.up),
    crouch: keyDown(map.down),
    block: keyDown(map.down) || keyDown(away),
    jab: keyPressed(map.jab),
    kick: keyPressed(map.kick),
    blast: keyPressed(map.blast),
  };
}
