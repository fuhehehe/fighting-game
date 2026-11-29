// Ember Clash — entry point. Boots the canvas, runs the 60fps loop, owns
// the title / fight / rematch screens, and the deterministic screenshot
// states used by shots.json (?shot=title|fight|blast|ko).

import { CHARACTERS, makeFighter } from './fighters.js';
import { newMatch, stepMatch, ARENA } from './engine.js';
import { drawStage, drawFighter, drawHUD, drawEffects, drawBanner, drawTitleText } from './render.js';
import { installInput, readPlayerInput, wasPressed, P1_KEYS, P2_KEYS } from './input.js';
import { ensureAudio, sfx, toggleMute } from './audio.js';
import { makeDemoBrains, demoInput } from './demo.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot'); // null in normal play

installInput();

const p1 = makeFighter(CHARACTERS.kestrel, 380, 1);
const p2 = makeFighter(CHARACTERS.boulder, 900, -1);
const match = newMatch(p1, p2);
const brains = makeDemoBrains();

let screen = 'title'; // title | fight
let frame = 0;
let demo = false; // demo AI drives both fighters (title backdrop + shot modes)
let shotReady = false;
let blastFired = false; // blast shot: fire exactly once, on our schedule

// --- screenshot states: deterministic setups, real renders of this code ---
function applyShotMode() {
  if (!shotMode) return;
  demo = true;
  screen = 'fight';
  if (shotMode === 'title') {
    screen = 'title';
  } else if (shotMode === 'fight') {
    match.phase = 'fight';
    match.phaseT = 0;
    match.p1.hp = 78; match.p2.hp = 64;
    match.p1.meter = 42; match.p2.meter = 66;
    match.timer = 47;
  } else if (shotMode === 'blast') {
    match.phase = 'fight';
    match.phaseT = 0;
    match.p1.hp = 55; match.p2.hp = 40;
    match.p1.meter = 100; match.p2.meter = 30;
    match.p1.x = 480; match.p2.x = 780;
    match.timer = 32;
  } else if (shotMode === 'ko') {
    match.phase = 'roundEnd';
    match.phaseT = 60;
    match.p1.hp = 46; match.p2.hp = 0;
    match.timer = 12;
    match.p1.wins = 1; match.p2.wins = 0;
    match.winner = match.p1;
    match.message = 'KESTREL TAKES ROUND 1!';
    p1.state = 'win'; p2.state = 'ko';
    p1.x = 560; p2.x = 820;
  }
}

applyShotMode();

function startFight() {
  ensureAudio();
  sfx.select();
  p1.wins = 0; p2.wins = 0;
  match.round = 1;
  match.phase = 'intro';
  match.phaseT = 0;
  match.winner = null;
  screen = 'fight';
  demo = false;
}

function step() {
  frame++;
  if (screen === 'title') {
    // attract mode: the two fighters spar behind the title
    if (match.phase === 'intro' || match.phase === 'fight') {
      const in1 = demoInput(brains.p1, p1, p2, frame);
      const in2 = demoInput(brains.p2, p2, p1, frame);
      stepMatch(match, in1, in2, 1);
      if (match.phase === 'roundEnd' || match.phase === 'matchEnd' || match.p1.hp <= 0 || match.p2.hp <= 0) {
        match.phase = 'intro'; match.phaseT = 0;
        match.p1.hp = match.p1.maxHp; match.p2.hp = match.p2.maxHp;
        match.p1.x = 380; match.p2.x = 900; match.p1.wins = 0; match.p2.wins = 0;
      }
    }
    if (wasPressed('Enter') || wasPressed('NumpadEnter')) startFight();
    if (shotMode === 'title' && frame > 30) shotReady = true;
    return;
  }

  // fight screen
  if (wasPressed('KeyR') && match.phase === 'matchEnd') { startFight(); return; }
  if (wasPressed('Enter') && match.phase === 'matchEnd') { startFight(); return; }
  if (wasPressed('KeyM')) toggleMute();
  if (wasPressed('Escape')) { screen = 'title'; match.phase = 'intro'; match.phaseT = 0; demo = true; return; }

  let in1, in2;
  if (demo || shotMode) {
    in1 = demoInput(brains.p1, p1, p2, frame);
    in2 = demoInput(brains.p2, p2, p1, frame);
    // in blast shot, fire the ember blast exactly once, as soon as P1 can,
    // and keep the demo AI from spending the meter first
    if (shotMode === 'blast') {
      in1.blast = false;
      in2.blast = false;
      if (!blastFired && p1.meter >= 50 && (p1.state === 'idle' || p1.state === 'walk' || p1.state === 'crouch')) {
        in1.blast = true;
        blastFired = true;
      }
    }
  } else {
    in1 = readPlayerInput(P1_KEYS, p1.facing);
    in2 = readPlayerInput(P2_KEYS, p2.facing);
  }
  stepMatch(match, in1, in2, 1);

  if (shotMode === 'fight' && frame > 260) shotReady = true;
  if (shotMode === 'blast' && frame > 30) shotReady = true;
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
