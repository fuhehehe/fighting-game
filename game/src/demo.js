// Ember Clash — demo AI.
//
// Drives both fighters in attract mode: behind the title screen and in the
// screenshot states, so the game stages a real fight with nobody touching
// the keyboard. It walks into range, picks an attack that fits the distance,
// blocks when the opponent winds up, and throws the occasional jump or
// Ember Blast. A tiny seeded PRNG keeps a demo bout reproducible.

import { MOVES } from './moves.js';

function makeBrain(seed) {
  return { seed, thinkAt: 0, tactic: 'advance', tacticTime: 0 };
}

function nextRandom(brain) {
  brain.seed = (brain.seed * 1103515245 + 12345) & 0x7fffffff;
  return brain.seed / 0x7fffffff;
}

export function makeDemoBrains() {
  return { p1: makeBrain(424242), p2: makeBrain(777001) };
}

function blankInput() {
  return {
    forward: false, back: false, jump: false, crouch: false,
    block: false, jab: false, kick: false, blast: false,
  };
}

export function demoInput(brain, me, foe, frame) {
  const input = blankInput();
  if (me.state === 'attack' || me.state === 'hit' || me.state === 'ko' || me.state === 'win') {
    return input;
  }
  // Stick with the current tactic until it is time to think again.
  if (frame < brain.thinkAt) {
    if (brain.tactic === 'advance') input.forward = true;
    if (brain.tactic === 'retreat') input.back = true;
    if (brain.tactic === 'block') input.block = true;
    return input;
  }
  brain.thinkAt = frame + 14 + Math.floor(nextRandom(brain) * 22);
  const gap = Math.abs(foe.x - me.x) - (me.def.width / 2 + foe.def.width / 2);
  const roll = nextRandom(brain);

  // Opponent winding up? Hold your guard.
  if (foe.state === 'attack' && roll < 0.5) {
    brain.tactic = 'block';
    input.block = true;
    return input;
  }
  // Full meter and some distance: throw a fireball.
  if (me.meter >= MOVES.blast.meterCost && gap > 130 && gap < 340 && roll < 0.4) {
    input.blast = true;
    brain.tactic = 'idle';
    return input;
  }
  // In jab range: mix jab, kick and the crouching launcher.
  if (gap <= MOVES.jab.reach + 12) {
    if (roll < 0.16) { input.crouch = true; input.kick = true; }
    else if (roll < 0.55) input.jab = true;
    else input.kick = true;
    brain.tactic = 'idle';
    return input;
  }
  // In kick range: mostly the long kick.
  if (gap <= MOVES.kick.reach + 12) {
    if (roll < 0.6) input.kick = true;
    else input.jab = true;
    brain.tactic = 'idle';
    return input;
  }
  // Just outside kick range: sometimes gamble on the launcher.
  if (gap <= MOVES.upper.reach + 44 && roll < 0.28) {
    input.kick = true;
    brain.tactic = 'idle';
    return input;
  }
  // Otherwise close the distance, with the odd jump-in or step back.
  if (roll < 0.12) {
    input.jump = true;
    input.forward = true;
    brain.tactic = 'advance';
    return input;
  }
  if (roll < 0.22) {
    brain.tactic = 'retreat';
    input.back = true;
    return input;
  }
  brain.tactic = 'advance';
  input.forward = true;
  return input;
}
