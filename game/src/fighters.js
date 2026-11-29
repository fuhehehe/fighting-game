// Ember Clash — the two fighters.
//
// Both are original characters drawn as vector figures on the canvas.
// Kestrel is the quick one: tall and lean, a falcon crest and a wing cape,
// fast feet and a long jab. Boulder is the heavy one: a wide stone golem
// with a glowing core gem, slow to move but every hit lands like a rock.
// Nothing here borrows a name, look or move from any existing game.

export const FIGHTERS = {
  kestrel: {
    id: 'kestrel',
    name: 'KESTREL',
    epithet: 'The Ember Falcon',
    body: '#ff5a3c',
    shade: '#a32c17',
    glow: '#ffd23c',
    height: 150,
    width: 58,
    walkSpeed: 4.6,
    jumpSpeed: 13.5,
    hp: 100,
    shape: 'falcon',
    taunt: 'Wings up, fists hotter.',
  },
  boulder: {
    id: 'boulder',
    name: 'BOULDER',
    epithet: 'The Stone Sentinel',
    body: '#2ec4a6',
    shade: '#14685a',
    glow: '#ffe9a8',
    height: 170,
    width: 80,
    walkSpeed: 3.1,
    jumpSpeed: 11.0,
    hp: 120,
    shape: 'golem',
    taunt: 'Mountains do not flinch.',
  },
};

// A live fighter in a match: position, health, meter and state.
export function spawnFighter(def, x, facing) {
  return {
    def,
    x,
    height: 0, // feet above the ground; 0 means standing on it
    vy: 0,
    facing, // 1 faces right, -1 faces left
    hp: def.hp,
    maxHp: def.hp,
    meter: 0, // 0..100; 50 buys one Ember Blast
    state: 'idle', // idle | walk | jump | crouch | attack | block | hit | ko | win
    stateTime: 0,
    move: null,
    moveTime: 0,
    landedHit: false,
    roundsWon: 0,
    flash: 0, // white-hit-flash frames left
    holdingBlock: false,
    stride: 0, // walk-cycle phase for the legs
    combo: 0, // hits landed in the current combo (shown on screen)
    comboTime: 0,
  };
}
