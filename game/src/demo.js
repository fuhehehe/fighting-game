// Demo AI: plays both fighters when the game runs in attract/demo mode
// (used by the screenshot states and the title-screen backdrop). It walks
// into range, picks attacks by distance, blocks sometimes, and jumps
// occasionally — enough to stage a real fight without a human.

import { MOVES } from './moves.js';

function makeBrain(seed) {
  return { seed, nextThink: 0, plan: 'idle', planT: 0, rng: seed };
}

function rand(brain) {
  // tiny deterministic PRNG so demo fights are reproducible
  brain.seed = (brain.seed * 1103515245 + 12345) & 0x7fffffff;
  return brain.seed / 0x7fffffff;
}

export function makeDemoBrains() {
  return { p1: makeBrain(12345), p2: makeBrain(98765) };
}

export function demoInput(brain, me, foe, frame) {
  const input = { forward: false, back: false, jump: false, crouch: false, block: false, jab: false, kick: false, blast: false };
  if (me.state === 'attack' || me.state === 'hit' || me.state === 'ko') return input;
  if (frame < brain.nextThink) {
    // keep following the current plan
    if (brain.plan === 'advance') input.forward = true;
    if (brain.plan === 'retreat') input.back = true;
    if (brain.plan === 'block') input.block = true;
    return input;
  }
  brain.nextThink = frame + 12 + Math.floor(rand(brain) * 20);
  const gap = Math.abs(foe.x - me.x) - (me.def.width / 2 + foe.def.width / 2);
  const foeAttacking = foe.state === 'attack';
  const r = rand(brain);
  if (foeAttacking && r < 0.45) { brain.plan = 'block'; input.block = true; return input; }
  if (me.meter >= MOVES.blast.cost && gap > 120 && gap < 320 && r < 0.35) {
    input.blast = true; brain.plan = 'idle'; return input;
  }
  if (gap <= MOVES.jab.range + 10) {
    if (r < 0.15) { input.crouch = true; input.kick = true; }
    else if (r < 0.55) input.jab = true;
    else input.kick = true;
    brain.plan = 'idle';
    return input;
  }
  if (gap <= MOVES.kick.range + 10) {
    if (r < 0.6) input.kick = true; else input.jab = true;
    brain.plan = 'idle';
    return input;
  }
  if (gap <= MOVES.upper.range + 40 && r < 0.25) { input.kick = true; brain.plan = 'idle'; return input; }
  if (r < 0.12) { input.jump = true; input.forward = true; brain.plan = 'advance'; return input; }
  if (r < 0.2) { brain.plan = 'retreat'; input.back = true; return input; }
  brain.plan = 'advance';
  input.forward = true;
  return input;
}

// Map the demo's chosen move onto the engine's input shape.
export function demoAttackChoice(input) {
  return input;
}
