// Ember Clash — match engine.
//
// Pure game logic: movement, attacks, hit resolution, blocking and chip
// damage, projectiles, hitstop and screen shake, the round timer, and the
// best-of-three round flow. Rendering lives in render.js; this file only
// decides what happens, one 60fps step at a time.

import { MOVES, totalFrames, chipDamage } from './moves.js';
import { sfx } from './audio.js';

export const ARENA = { width: 1280, height: 720, floorY: 600, leftEdge: 60, rightEdge: 1220 };
export const ROUND_SECONDS = 60;
export const ROUNDS_TO_WIN = 2;

export function newMatch(p1, p2) {
  return {
    p1, p2,
    phase: 'intro', // intro | fight | roundEnd | matchEnd
    phaseTime: 0,
    round: 1,
    timer: ROUND_SECONDS,
    timerTick: 0,
    hitstop: 0,
    shake: 0,
    particles: [],
    projectiles: [],
    popups: [], // floating damage numbers
    message: '',
    messageTime: 0,
    winner: null,
  };
}

export function resetFighters(match) {
  const { p1, p2 } = match;
  p1.x = 380; p2.x = 900;
  p1.height = 0; p2.height = 0; p1.vy = 0; p2.vy = 0;
  p1.hp = p1.maxHp; p2.hp = p2.maxHp;
  p1.meter = 0; p2.meter = 0;
  for (const f of [p1, p2]) {
    f.state = 'idle'; f.stateTime = 0; f.move = null; f.moveTime = 0;
    f.landedHit = false; f.flash = 0; f.combo = 0; f.comboTime = 0;
  }
  p1.facing = 1; p2.facing = -1;
  match.projectiles.length = 0;
  match.popups.length = 0;
  match.timer = ROUND_SECONDS;
}

function startMove(f, move) {
  f.state = 'attack';
  f.stateTime = 0;
  f.move = move;
  f.moveTime = 0;
  f.landedHit = false;
  if (move.projectile) f.meter -= move.meterCost;
  sfx.whiff();
}

function spawnSparks(match, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 2 + Math.random() * 5;
    match.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1,
      life: 14 + Math.random() * 10,
      max: 24,
      color,
      size: 2 + Math.random() * 3,
    });
  }
}

function spawnPopup(match, x, y, text, color) {
  match.popups.push({ x, y, text, color, life: 40 });
}

function resolveHit(match, attacker, defender, move) {
  const guarding = defender.state === 'block' ||
    (defender.holdingBlock && defender.state !== 'attack' && defender.state !== 'hit');
  const damage = guarding ? chipDamage(move) : move.damage;
  defender.hp = Math.max(0, defender.hp - damage);
  attacker.meter = Math.min(100, attacker.meter + move.meterGain);
  defender.meter = Math.min(100, defender.meter + move.meterGain * 0.5);
  const dir = attacker.facing;
  defender.x += dir * move.pushback;

  // Combo counter: consecutive hits before the victim recovers.
  attacker.combo += 1;
  attacker.comboTime = 70;

  if (guarding) {
    defender.state = 'block';
    defender.stateTime = 0;
    defender.holdingBlock = true;
    match.hitstop = 3;
    sfx.block();
    spawnSparks(match, defender.x - dir * 22, ARENA.floorY - 110, '#9fd8ff', 6);
  } else {
    defender.state = 'hit';
    defender.stateTime = 0;
    defender.flash = 6;
    match.hitstop = move.damage >= 11 ? 6 : 4;
    match.shake = move.damage >= 11 ? 7 : 4;
    if (move.launches) { defender.vy = 9; defender.height = 1; }
    if (move.damage >= 11) sfx.heavyHit(); else sfx.hit();
    spawnSparks(match, defender.x - dir * 22, ARENA.floorY - 110, '#ffd23c', 10);
  }
  spawnPopup(match, defender.x, ARENA.floorY - 190,
    guarding ? `BLOCK -${damage}` : `-${damage}`,
    guarding ? '#9fd8ff' : '#ffd23c');
}

function launchBlast(match, f) {
  match.projectiles.push({
    x: f.x + f.facing * 52,
    y: ARENA.floorY - 110,
    vx: f.facing * 9,
    owner: f,
    damage: MOVES.blast.damage,
    life: MOVES.blast.active,
    color: f.def.id === 'kestrel' ? '#ff7a3c' : '#2ec4a6',
  });
  sfx.blast();
}

function finishRound(match, winner) {
  match.phase = 'roundEnd';
  match.phaseTime = 0;
  match.winner = winner;
  if (winner) {
    winner.roundsWon += 1;
    winner.state = 'win';
    winner.stateTime = 0;
    const loser = winner === match.p1 ? match.p2 : match.p1;
    loser.state = 'ko';
    loser.stateTime = 0;
    match.message = winner.roundsWon >= ROUNDS_TO_WIN
      ? `${winner.def.name} WINS THE MATCH!`
      : `${winner.def.name} TAKES ROUND ${match.round}!`;
  } else {
    match.message = 'DRAW — TIME UP!';
  }
  match.messageTime = 150;
  sfx.ko();
  match.shake = 10;
}

export function stepMatch(match, input1, input2) {
  match.phaseTime++;
  // Hitstop freezes everything except particles for a few frames.
  if (match.hitstop > 0) {
    match.hitstop--;
    tickParticles(match);
    return;
  }

  if (match.phase === 'intro') {
    if (match.phaseTime === 1) { resetFighters(match); sfx.round(); }
    if (match.phaseTime > 90) { match.phase = 'fight'; match.phaseTime = 0; }
    tickParticles(match);
    return;
  }
  if (match.phase === 'roundEnd') {
    tickParticles(match);
    if (match.phaseTime > 150) {
      if (match.winner && match.winner.roundsWon >= ROUNDS_TO_WIN) {
        match.phase = 'matchEnd';
        match.phaseTime = 0;
      } else {
        match.round++;
        match.phase = 'intro';
        match.phaseTime = 0;
        match.winner = null;
      }
    }
    return;
  }
  if (match.phase === 'matchEnd') {
    tickParticles(match);
    return;
  }

  // --- fight phase ---
  match.timerTick++;
  if (match.timerTick >= 60) { match.timerTick = 0; match.timer--; }
  if (match.timer <= 0) {
    const w = match.p1.hp === match.p2.hp
      ? null
      : (match.p1.hp > match.p2.hp ? match.p1 : match.p2);
    finishRound(match, w);
    return;
  }

  stepFighter(match, match.p1, input1, match.p2);
  stepFighter(match, match.p2, input2, match.p1);
  faceEachOther(match);
  keepBodiesApart(match);
  stepProjectiles(match);
  tickParticles(match);
  if (match.shake > 0) match.shake *= 0.88;
  if (match.messageTime > 0) match.messageTime--;

  if (match.p1.hp <= 0 || match.p2.hp <= 0) {
    finishRound(match, match.p1.hp <= 0 ? match.p2 : match.p1);
  }
}

function stepFighter(match, f, input, foe) {
  if (f.state === 'ko' || f.state === 'win') { f.stateTime++; return; }
  if (f.flash > 0) f.flash--;
  if (f.comboTime > 0) { f.comboTime--; if (f.comboTime === 0) f.combo = 0; }
  f.stateTime++;

  // Gravity and landing.
  if (f.height > 0 || f.vy !== 0) {
    f.vy -= 0.7;
    f.height += f.vy;
    if (f.height <= 0) {
      f.height = 0; f.vy = 0;
      if (f.state === 'jump') { f.state = 'idle'; f.stateTime = 0; }
    }
  }

  if (f.state === 'hit') {
    if (f.stateTime >= 16) { f.state = 'idle'; f.stateTime = 0; }
    return;
  }
  if (f.state === 'block') {
    if (f.stateTime >= 10 && !f.holdingBlock) { f.state = 'idle'; f.stateTime = 0; }
    return;
  }
  if (f.state === 'attack') {
    const move = f.move;
    f.moveTime++;
    if (move.projectile && f.moveTime === move.startup) launchBlast(match, f);
    if (!move.projectile && !f.landedHit &&
        f.moveTime >= move.startup && f.moveTime < move.startup + move.active) {
      const gap = Math.abs(foe.x - f.x) - (f.def.width / 2 + foe.def.width / 2);
      const ahead = Math.sign(foe.x - f.x) === f.facing || Math.abs(foe.x - f.x) < 10;
      if (gap <= move.reach && ahead && foe.state !== 'ko') {
        f.landedHit = true;
        resolveHit(match, f, foe, move);
      }
    }
    if (f.moveTime >= totalFrames(move)) {
      f.state = 'idle'; f.stateTime = 0; f.move = null;
    }
    return;
  }

  // Grounded and free to act.
  f.holdingBlock = input.block;
  if (input.block && f.height === 0) { f.state = 'block'; f.stateTime = 0; return; }
  if (input.jab) { startMove(f, MOVES.jab); return; }
  // Crouch + kick is the launcher: the Rising Upper.
  if (input.kick) { startMove(f, input.crouch ? MOVES.upper : MOVES.kick); return; }
  if (input.blast && f.meter >= MOVES.blast.meterCost) { startMove(f, MOVES.blast); return; }
  if (input.jump && f.height === 0) {
    f.vy = f.def.jumpSpeed; f.height = 1;
    f.state = 'jump'; f.stateTime = 0;
    sfx.jump();
    return;
  }
  if (input.crouch && f.height === 0) { f.state = 'crouch'; f.stateTime = 0; return; }
  if (f.state === 'crouch' && !input.crouch) { f.state = 'idle'; f.stateTime = 0; }

  if (input.forward || input.back) {
    const dir = input.forward ? f.facing : -f.facing;
    f.x += dir * f.def.walkSpeed;
    f.state = 'walk';
    f.stride += 0.25;
  } else if (f.state === 'walk') {
    f.state = 'idle'; f.stateTime = 0;
  }
  f.x = Math.max(ARENA.leftEdge, Math.min(ARENA.rightEdge, f.x));
}

function faceEachOther(match) {
  const { p1, p2 } = match;
  if (p1.state === 'attack' || p2.state === 'attack') return;
  if (p1.x < p2.x) { p1.facing = 1; p2.facing = -1; }
  else { p1.facing = -1; p2.facing = 1; }
}

function keepBodiesApart(match) {
  const { p1, p2 } = match;
  const minGap = (p1.def.width + p2.def.width) / 2 - 8;
  const gap = Math.abs(p2.x - p1.x);
  if (gap >= minGap) return;
  const push = (minGap - gap) / 2;
  const dir = p2.x >= p1.x ? 1 : -1;
  p1.x = Math.max(ARENA.leftEdge, p1.x - dir * push);
  p2.x = Math.min(ARENA.rightEdge, p2.x + dir * push);
}

function stepProjectiles(match) {
  for (const bolt of match.projectiles) {
    bolt.x += bolt.vx;
    bolt.life--;
    spawnSparks(match, bolt.x, bolt.y, bolt.color, 1);
    const foe = bolt.owner === match.p1 ? match.p2 : match.p1;
    if (foe.state !== 'ko' &&
        Math.abs(foe.x - bolt.x) < foe.def.width / 2 + 14 &&
        Math.abs((ARENA.floorY - 110) - bolt.y) < 90) {
      resolveHit(match, bolt.owner, foe, MOVES.blast);
      bolt.life = 0;
    }
  }
  match.projectiles = match.projectiles.filter(
    (p) => p.life > 0 && p.x > 0 && p.x < ARENA.width);
}

function tickParticles(match) {
  for (const p of match.particles) {
    p.x += p.vx; p.y += p.vy; p.vy += 0.25; p.life--;
  }
  match.particles = match.particles.filter((p) => p.life > 0);
  for (const popup of match.popups) { popup.y -= 1; popup.life--; }
  match.popups = match.popups.filter((s) => s.life > 0);
}
