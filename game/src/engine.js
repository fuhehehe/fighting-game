// Match engine: movement, attacks, hit resolution, rounds, timer,
// projectiles, particles, hitstop and screen shake. Pure logic; rendering
// lives in render.js.

import { MOVES, moveDuration, blockedDamage } from './moves.js';
import { sfx } from './audio.js';

export const ARENA = { width: 1280, height: 720, groundY: 600, left: 60, right: 1220 };
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;

export function newMatch(p1, p2) {
  return {
    p1, p2,
    phase: 'intro', // intro | fight | roundEnd | matchEnd
    phaseT: 0,
    round: 1,
    timer: ROUND_TIME,
    timerTick: 0,
    hitstop: 0,
    shake: 0,
    particles: [],
    projectiles: [],
    sparks: [],
    message: '',
    messageT: 0,
    winner: null,
    slowmo: 0,
  };
}

export function resetPositions(match) {
  const { p1, p2 } = match;
  p1.x = 380; p2.x = 900;
  p1.y = 0; p2.y = 0; p1.vy = 0; p2.vy = 0;
  p1.hp = p1.maxHp; p2.hp = p2.maxHp;
  p1.meter = 0; p2.meter = 0;
  for (const f of [p1, p2]) {
    f.state = 'idle'; f.stateT = 0; f.move = null; f.moveT = 0;
    f.hasHit = false; f.flash = 0;
  }
  p1.facing = 1; p2.facing = -1;
  match.projectiles.length = 0;
  match.sparks.length = 0;
  match.timer = ROUND_TIME;
}

function startAttack(f, move) {
  f.state = 'attack';
  f.stateT = 0;
  f.move = move;
  f.moveT = 0;
  f.hasHit = false;
  if (move.projectile) {
    f.meter -= move.cost;
  }
  sfx.whiff();
}

function applyHit(match, attacker, defender, move) {
  const blocking = defender.state === 'block' || (defender.blockHeld && defender.state !== 'attack' && defender.state !== 'hit');
  const dmg = blocking ? blockedDamage(move) : move.damage;
  defender.hp = Math.max(0, defender.hp - dmg);
  attacker.meter = Math.min(100, attacker.meter + move.meter);
  defender.meter = Math.min(100, defender.meter + move.meter * 0.5);
  const dir = attacker.facing;
  defender.x += dir * move.push;
  if (blocking) {
    defender.state = 'block';
    defender.stateT = 0;
    defender.blockHeld = true;
    match.hitstop = 3;
    sfx.block();
    addSparks(match, defender.x - dir * 20, ARENA.groundY - 110, '#9fd8ff', 6);
  } else {
    defender.state = 'hit';
    defender.stateT = 0;
    defender.flash = 6;
    match.hitstop = move.damage >= 11 ? 6 : 4;
    match.shake = move.damage >= 11 ? 7 : 4;
    if (move.launch) { defender.vy = 9; defender.y = 1; }
    if (move.damage >= 11) sfx.heavyHit(); else sfx.hit();
    addSparks(match, defender.x - dir * 20, ARENA.groundY - 110, '#ffd23c', 10);
  }
  addFloatingText(match, defender.x, ARENA.groundY - 190, blocking ? `BLOCK -${dmg}` : `-${dmg}`, blocking ? '#9fd8ff' : '#ffd23c');
}

export function addSparks(match, x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 2 + Math.random() * 5;
    match.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1,
      life: 14 + Math.random() * 10, max: 24, color, size: 2 + Math.random() * 3,
    });
  }
}

function addFloatingText(match, x, y, text, color) {
  match.sparks.push({ x, y, text, color, life: 40 });
}

function fireBlast(match, f) {
  match.projectiles.push({
    x: f.x + f.facing * 50,
    y: ARENA.groundY - 110,
    vx: f.facing * 9,
    owner: f,
    damage: MOVES.blast.damage,
    life: MOVES.blast.active,
    color: f.def.id === 'kestrel' ? '#ff7a3c' : '#2ec4a6',
  });
  sfx.blast();
}

function endRound(match, winner) {
  match.phase = 'roundEnd';
  match.phaseT = 0;
  match.winner = winner;
  if (winner) {
    winner.wins += 1;
    winner.state = 'win';
    winner.stateT = 0;
    const loser = winner === match.p1 ? match.p2 : match.p1;
    loser.state = 'ko';
    loser.stateT = 0;
    match.message = winner.wins >= ROUNDS_TO_WIN ? `${winner.def.name} WINS THE MATCH!` : `${winner.def.name} TAKES ROUND ${match.round}!`;
  } else {
    match.message = 'DRAW — TIME UP!';
  }
  match.messageT = 150;
  sfx.ko();
  match.shake = 10;
}

export function stepMatch(match, in1, in2, dt) {
  match.phaseT++;
  if (match.hitstop > 0) { match.hitstop--; updateParticles(match); return; }

  if (match.phase === 'intro') {
    if (match.phaseT === 1) { resetPositions(match); sfx.round(); }
    if (match.phaseT > 90) { match.phase = 'fight'; match.phaseT = 0; }
    updateParticles(match);
    return;
  }
  if (match.phase === 'roundEnd') {
    updateParticles(match);
    if (match.phaseT > 150) {
      if (match.winner && match.winner.wins >= ROUNDS_TO_WIN) {
        match.phase = 'matchEnd';
        match.phaseT = 0;
      } else {
        match.round++;
        match.phase = 'intro';
        match.phaseT = 0;
        match.winner = null;
      }
    }
    return;
  }
  if (match.phase === 'matchEnd') { updateParticles(match); return; }

  // --- fight phase ---
  match.timerTick++;
  if (match.timerTick >= 60) { match.timerTick = 0; match.timer--; }
  if (match.timer <= 0) {
    const w = match.p1.hp === match.p2.hp ? null : (match.p1.hp > match.p2.hp ? match.p1 : match.p2);
    endRound(match, w);
    return;
  }

  stepFighter(match, match.p1, in1, match.p2);
  stepFighter(match, match.p2, in2, match.p1);
  resolveFacing(match);
  resolveBodyPush(match);
  stepProjectiles(match);
  updateParticles(match);
  if (match.shake > 0) match.shake *= 0.88;
  if (match.messageT > 0) match.messageT--;

  if (match.p1.hp <= 0 || match.p2.hp <= 0) {
    endRound(match, match.p1.hp <= 0 ? match.p2 : match.p1);
  }
}

function stepFighter(match, f, input, foe) {
  if (f.state === 'ko' || f.state === 'win') { f.stateT++; return; }
  if (f.flash > 0) f.flash--;
  f.stateT++;

  // gravity / landing
  if (f.y > 0 || f.vy !== 0) {
    f.vy -= 0.7;
    f.y += f.vy;
    if (f.y <= 0) { f.y = 0; f.vy = 0; if (f.state === 'jump') { f.state = 'idle'; f.stateT = 0; } }
  }

  if (f.state === 'hit') {
    if (f.stateT >= (f.move ? 20 : 16)) { f.state = 'idle'; f.stateT = 0; }
    return;
  }
  if (f.state === 'block') {
    if (f.stateT >= 10 && !f.blockHeld) { f.state = 'idle'; f.stateT = 0; }
    return;
  }
  if (f.state === 'attack') {
    const m = f.move;
    f.moveT++;
    if (m.projectile && f.moveT === m.startup) fireBlast(match, f);
    if (!m.projectile && !f.hasHit && f.moveT >= m.startup && f.moveT < m.startup + m.active) {
      const gap = Math.abs(foe.x - f.x) - (f.def.width / 2 + foe.def.width / 2);
      const inFront = Math.sign(foe.x - f.x) === f.facing || Math.abs(foe.x - f.x) < 10;
      if (gap <= m.range && inFront && foe.state !== 'ko') {
        f.hasHit = true;
        applyHit(match, f, foe, m);
      }
    }
    if (f.moveT >= moveDuration(m)) { f.state = 'idle'; f.stateT = 0; f.move = null; }
    return;
  }

  // grounded, actionable
  f.blockHeld = input.block;
  if (input.block && f.y === 0) { f.state = 'block'; f.stateT = 0; return; }
  if (input.jab) { startAttack(f, MOVES.jab); return; }
  // crouch + kick = Rising Upper, the launcher
  if (input.kick) { startAttack(f, input.crouch ? MOVES.upper : MOVES.kick); return; }
  if (input.blast && f.meter >= MOVES.blast.cost) { startAttack(f, MOVES.blast); return; }
  if (input.jump && f.y === 0) { f.vy = f.def.jump; f.y = 1; f.state = 'jump'; f.stateT = 0; sfx.jump(); return; }
  if (input.crouch && f.y === 0) { f.state = 'crouch'; f.stateT = 0; return; }
  if (f.state === 'crouch' && !input.crouch) { f.state = 'idle'; f.stateT = 0; }

  if (input.forward || input.back) {
    const dir = input.forward ? f.facing : -f.facing;
    f.x += dir * f.def.speed;
    f.state = 'walk';
    f.walkCycle += 0.25;
  } else if (f.state === 'walk') {
    f.state = 'idle'; f.stateT = 0;
  }
  f.x = Math.max(ARENA.left, Math.min(ARENA.right, f.x));
}

function resolveFacing(match) {
  const { p1, p2 } = match;
  if (p1.state !== 'attack' && p2.state !== 'attack') {
    if (p1.x < p2.x) { p1.facing = 1; p2.facing = -1; }
    else { p1.facing = -1; p2.facing = 1; }
  }
}

function resolveBodyPush(match) {
  const { p1, p2 } = match;
  const minGap = (p1.def.width + p2.def.width) / 2 - 8;
  const gap = Math.abs(p2.x - p1.x);
  if (gap < minGap) {
    const push = (minGap - gap) / 2;
    const dir = p2.x >= p1.x ? 1 : -1;
    p1.x = Math.max(ARENA.left, p1.x - dir * push);
    p2.x = Math.min(ARENA.right, p2.x + dir * push);
  }
}

function stepProjectiles(match) {
  for (const pr of match.projectiles) {
    pr.x += pr.vx;
    pr.life--;
    addSparks(match, pr.x, pr.y, pr.color, 1);
    const foe = pr.owner === match.p1 ? match.p2 : match.p1;
    if (foe.state !== 'ko' && Math.abs(foe.x - pr.x) < foe.def.width / 2 + 14 && Math.abs((ARENA.groundY - 110) - pr.y) < 90) {
      applyHit(match, pr.owner, foe, MOVES.blast);
      pr.life = 0;
    }
  }
  match.projectiles = match.projectiles.filter((p) => p.life > 0 && p.x > 0 && p.x < ARENA.width);
}

function updateParticles(match) {
  for (const p of match.particles) {
    p.x += p.vx; p.y += p.vy; p.vy += 0.25; p.life--;
  }
  match.particles = match.particles.filter((p) => p.life > 0);
  for (const s of match.sparks) { s.y -= 1; s.life--; }
  match.sparks = match.sparks.filter((s) => s.life > 0);
}
