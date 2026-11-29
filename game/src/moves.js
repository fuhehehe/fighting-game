// Move table: every attack has distinct reach, damage, startup, active
// frames and recovery, so reads and spacing matter. Times are in frames
// at 60fps. Range is measured from the attacker's front edge.

export const MOVES = {
  jab: {
    id: 'jab',
    label: 'Jab',
    damage: 6,
    range: 62,
    startup: 5,
    active: 4,
    recovery: 9,
    hitstun: 14,
    blockstun: 8,
    push: 3,
    meter: 8,
    chip: 1,
  },
  kick: {
    id: 'kick',
    label: 'Round Kick',
    damage: 11,
    range: 96,
    startup: 10,
    active: 5,
    recovery: 16,
    hitstun: 20,
    blockstun: 12,
    push: 7,
    meter: 12,
    chip: 2,
  },
  upper: {
    id: 'upper',
    label: 'Rising Upper',
    damage: 16,
    range: 70,
    startup: 13,
    active: 6,
    recovery: 24,
    hitstun: 26,
    blockstun: 14,
    push: 10,
    meter: 16,
    chip: 3,
    launch: true, // pops the victim into the air
  },
  blast: {
    id: 'blast',
    label: 'Ember Blast',
    damage: 22,
    range: 240,
    startup: 18,
    active: 30, // projectile lives this long
    recovery: 28,
    hitstun: 24,
    blockstun: 16,
    push: 12,
    meter: 0,
    chip: 4,
    cost: 50, // meter cost
    projectile: true,
  },
};

export function moveDuration(move) {
  return move.startup + move.active + move.recovery;
}

// Damage the defender takes when blocking: chip only.
export function blockedDamage(move) {
  return move.chip;
}
