// Ember Clash — entry point.
//
// Boots the canvas, runs the 60fps loop, and owns the screens: title,
// fight, round banners and rematch. It also stages the four deterministic
// screenshot states (?shot=title|fight|blast|ko) — real renders of this
// same code, with the demo AI playing both fighters.

import { FIGHTERS, spawnFighter } from './fighters.js';
import { newMatch, stepMatch, ARENA } from './engine.js';
import { drawStage, drawFighter, drawHUD, drawEffects, drawBanner, drawTitleText } from './render.js';
import { installInput, readControls, keyPressed, P1_KEYS, P2_KEYS } from './input.js';
import { ensureAudio, sfx, toggleMute } from './audio.js';
import { makeDemoBrains, demoInput } from './demo.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot'); // null during normal play

installInput();

const p1 = spawnFighter(FIGHTERS.kestrel, 380, 1);
const p2 = spawnFighter(FIGHTERS.boulder, 900, -1);
const match = newMatch(p1, p2);
const brains = makeDemoBrains();

let screen = 'title'; // title | fight
let frame = 0;
let demo = false; // demo AI drives both fighters (title backdrop + shots)
let shotReady = false;
let blastLaunched = false;

// --- Screenshot states: fixed setups, rendered live by this code. ---
function stageShot() {
  if (!shotMode) return;
  demo = true;
  screen = 'fight';
  if (shotMode === 'title') {
    screen = 'title';
  } else if (shotMode === 'fight') {
    match.phase = 'fight';
    match.phaseTime = 0;
    match.p1.hp = 78; match.p2.hp = 64;
    match.p1.meter = 42; match.p2.meter = 66;
    match.timer = 47;
  } else if (shotMode === 'blast') {
    match.phase = 'fight';
    match.phaseTime = 0;
    match.p1.hp = 55; match.p2.hp = 40;
    match.p1.meter = 100; match.p2.meter = 30;
    match.p1.x = 480; match.p2.x = 780;
    match.timer = 32;
  } else if (shotMode === 'ko') {
    match.phase = 'roundEnd';
    match.phaseTime = 60;
    match.p1.hp = 46; match.p2.hp = 0;
    match.timer = 12;
    match.p1.roundsWon = 1; match.p2.roundsWon = 0;
    match.winner = match.p1;
    match.message = 'KESTREL TAKES ROUND 1!';
    p1.state = 'win'; p2.state = 'ko';
    p1.x = 560; p2.x = 820;
  }
}

stageShot();

function startFight() {
  ensureAudio();
  sfx.select();
  p1.roundsWon = 0; p2.roundsWon = 0;
  match.round = 1;
  match.phase = 'intro';
  match.phaseTime = 0;
  match.winner = null;
  screen = 'fight';
  demo = false;
}

function step() {
  frame++;
  if (screen === 'title') {
    // Attract mode: the two fighters spar behind the title text.
    if (match.phase === 'intro' || match.phase === 'fight') {
      const in1 = demoInput(brains.p1, p1, p2, frame);
      const in2 = demoInput(brains.p2, p2, p1, frame);
      stepMatch(match, in1, in2);
      if (match.phase === 'roundEnd' || match.phase === 'matchEnd' ||
          match.p1.hp <= 0 || match.p2.hp <= 0) {
        match.phase = 'intro'; match.phaseTime = 0;
        match.p1.hp = match.p1.maxHp; match.p2.hp = match.p2.maxHp;
        match.p1.x = 380; match.p2.x = 900;
        match.p1.roundsWon = 0; match.p2.roundsWon = 0;
      }
    }
    if (keyPressed('Enter') || keyPressed('NumpadEnter')) startFight();
    if (shotMode === 'title' && frame > 30) shotReady = true;
    return;
  }

  // Fight screen.
  if (keyPressed('KeyR') && match.phase === 'matchEnd') { startFight(); return; }
  if (keyPressed('Enter') && match.phase === 'matchEnd') { startFight(); return; }
  if (keyPressed('KeyM')) toggleMute();
  if (keyPressed('Escape')) {
    screen = 'title';
    match.phase = 'intro'; match.phaseTime = 0;
    demo = true;
    return;
  }

  let in1, in2;
  if (demo || shotMode) {
    in1 = demoInput(brains.p1, p1, p2, frame);
    in2 = demoInput(brains.p2, p2, p1, frame);
    // Blast shot: fire P1's Ember Blast exactly once, as soon as it can,
    // and keep the demo AI from spending the meter first.
    if (shotMode === 'blast') {
      in1.blast = false;
      in2.blast = false;
      if (!blastLaunched && p1.meter >= 50 &&
          (p1.state === 'idle' || p1.state === 'walk' || p1.state === 'crouch')) {
        in1.blast = true;
        blastLaunched = true;
      }
    }
  } else {
    in1 = readControls(P1_KEYS, p1.facing);
    in2 = readControls(P2_KEYS, p2.facing);
  }
  stepMatch(match, in1, in2);

  if (shotMode === 'fight' && frame > 260) shotReady = true;
  if (shotMode === 'blast' && frame > 24) shotReady = true; // fireball still in flight
  if (shotMode === 'ko' && frame > 20) shotReady = true;
}

function render() {
  ctx.clearRect(0, 0, ARENA.width, ARENA.height);
  const shakeX = match.shake ? (Math.random() - 0.5) * match.shake : 0;
  const shakeY = match.shake ? (Math.random() - 0.5) * match.shake : 0;
  ctx.save();
  ctx.translate(shakeX, shakeY);
  if (screen === 'title') {
    drawStage(ctx, frame);
    ctx.globalAlpha = 0.55;
    drawFighter(ctx, p1, frame);
    drawFighter(ctx, p2, frame);
    ctx.globalAlpha = 1;
    drawTitleText(ctx, frame);
  } else {
    drawStage(ctx, frame);
    drawFighter(ctx, p1, frame);
    drawFighter(ctx, p2, frame);
    drawEffects(ctx, match);
    drawHUD(ctx, match);
    drawBanner(ctx, match);
  }
  ctx.restore();
}

function loop() {
  step();
  render();
  window.__shotReady = shotReady;
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
