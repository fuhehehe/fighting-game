// Character definitions for Ember Clash: two original fighters with
// distinct silhouettes, colours, reach and speed. No borrowed names.

export const CHARACTERS = {
  kestrel: {
    id: 'kestrel',
    name: 'KESTREL',
    title: 'The Ember Falcon',
    color: '#ff5a3c',
    dark: '#a32c17',
    accent: '#ffd23c',
    // body proportions (canvas units, fighter height ~150)
    height: 148,
    width: 56,
    speed: 4.6,
    jump: 13.5,
    hp: 100,
    // silhouette: tall, lean, crest + wing cape
    build: 'falcon',
    taunt: 'Wings up, fists hotter.',
  },
  boulder: {
    id: 'boulder',
    name: 'BOULDER',
    title: 'The Stone Sentinel',
    color: '#2ec4a6',
    dark: '#14685a',
    accent: '#ffe9a8',
    height: 168,
    width: 78,
    speed: 3.1,
    jump: 11.0,
    hp: 120,
    build: 'golem',
    taunt: 'Mountains do not flinch.',
  },
};

export function makeFighter(def, x, facing) {
  return {
    def,
    x,
    y: 0, // feet offset above ground; 0 = standing on ground
    vy: 0,
    facing, // 1 = faces right, -1 = faces left
    hp: def.hp,
    maxHp: def.hp,
    meter: 0, // 0..100, builds on hits; 50 spent on ember blast
    state: 'idle', // idle | walk | jump | crouch | attack | block | hit | ko | win
    stateT: 0, // frames in current state
    move: null, // active move object while attacking
    moveT: 0,
    hasHit: false, // current attack already connected
    wins: 0,
    flash: 0, // white flash frames after being hit
    blockHeld: false,
    walkCycle: 0,
  };
}
