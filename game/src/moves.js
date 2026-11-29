// Ember Clash — move data.
//
// Every attack is defined by its frame data at 60fps: how long before it
// can hit (startup), how long it stays out (active), how long you are stuck
// afterwards (recovery), how far it reaches from the attacker's front edge,
// and what it does on hit or on block. Spacing and timing are the game.

export const MOVES = {
  jab: {
    id: 'jab',
    name: 'Ember Jab',
    damage: 6,
    chip: 1,
    reach: 64,
    startup: 5,
    active: 4,
    recovery: 9,
    stun: 15,
    blockStun: 8,
    pushback: 4,
    meterGain: 8,
  },
  kick: {
    id: 'kick',
    name: 'Sweep Kick',
    damage: 11,
    chip: 2,
    reach: 98,
    startup: 10,
    active: 5,
    recovery: 16,
    stun: 21,
    blockStun: 12,
    pushback: 8,
    meterGain: 12,
  },
  upper: {
    id: 'upper',
    name: 'Sky Upper',
    damage: 16,
    chip: 3,
    reach: 72,
    startup: 13,
    active: 6,
    recovery: 24,
    stun: 27,
    blockStun: 14,
    pushback: 11,
    meterGain: 16,
    launches: true, // pops the victim off the ground
  },
  blast: {
    id: 'blast',
    name: 'Ember Blast',
    damage: 22,
    chip: 4,
    reach: 260,
    startup: 18,
    active: 30, // how long the fireball lives, in frames
    recovery: 28,
    stun: 25,
    blockStun: 16,
    pushback: 13,
    meterGain: 0,
    meterCost: 50,
    projectile: true,
  },
};

export function totalFrames(move) {
  return move.startup + move.active + move.recovery;
}

// Chip damage taken while blocking: only a scratch.
export function chipDamage(move) {
  return move.chip;
}
