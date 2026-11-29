// Ember Clash — canvas rendering.
//
// Everything on screen is drawn by hand with the 2D canvas API: the
// harvest-moon stage, the two fighters' distinct silhouettes, the health
// bars, meter, timer and round pips, and all the feedback — hit sparks,
// fireballs, floating damage numbers, screen shake and the K.O. banner.
// No images are loaded; the art is code.

import { ARENA, ROUNDS_TO_WIN } from './engine.js';

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawStage(ctx, t) {
  // Harvest-moon dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, ARENA.floorY);
  sky.addColorStop(0, '#1d1533');
  sky.addColorStop(0.55, '#57204e');
  sky.addColorStop(1, '#9a4526');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, ARENA.width, ARENA.floorY);

  // The moon, low and full.
  ctx.fillStyle = '#ffd9a0';
  ctx.beginPath(); ctx.arc(640, 430, 58, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,217,160,0.22)';
  ctx.beginPath(); ctx.arc(640, 430, 88, 0, Math.PI * 2); ctx.fill();

  // Ridge line.
  ctx.fillStyle = '#2a1c44';
  ctx.beginPath();
  ctx.moveTo(0, 560); ctx.lineTo(170, 390); ctx.lineTo(330, 560); ctx.lineTo(520, 430);
  ctx.lineTo(720, 560); ctx.lineTo(890, 370); ctx.lineTo(1070, 560); ctx.lineTo(1280, 440);
  ctx.lineTo(1280, 600); ctx.lineTo(0, 600); ctx.closePath(); ctx.fill();

  // Paper lanterns on poles, flames flickering.
  for (const lx of [120, 1160]) {
    ctx.fillStyle = '#3a2a1a';
    ctx.fillRect(lx - 4, 500, 8, 100);
    const flicker = 8 + Math.sin(t * 0.2 + lx) * 3;
    ctx.fillStyle = '#ff8c2e';
    ctx.beginPath(); ctx.ellipse(lx, 492, 10, 14 + flicker, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd23c';
    ctx.beginPath(); ctx.ellipse(lx, 494, 5, 8 + flicker * 0.6, 0, 0, Math.PI * 2); ctx.fill();
  }

  // Stone floor.
  const floor = ctx.createLinearGradient(0, ARENA.floorY, 0, ARENA.height);
  floor.addColorStop(0, '#5a3a28');
  floor.addColorStop(1, '#33200f');
  ctx.fillStyle = floor;
  ctx.fillRect(0, ARENA.floorY, ARENA.width, ARENA.height - ARENA.floorY);
  ctx.fillStyle = 'rgba(255,210,60,0.18)';
  ctx.fillRect(0, ARENA.floorY, ARENA.width, 4);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let x = 0; x < ARENA.width; x += 160) {
    ctx.beginPath();
    ctx.moveTo(x, ARENA.floorY);
    ctx.lineTo(x - 30, ARENA.height);
    ctx.stroke();
  }
}

// Draw one fighter as a stylised vector figure. The pose comes from state.
export function drawFighter(ctx, f, t) {
  const feetY = ARENA.floorY - f.height;
  const h = f.def.height;
  const w = f.def.width;
  const flash = f.flash > 0;

  ctx.save();
  ctx.translate(f.x, feetY);
  ctx.scale(f.facing, 1); // face the opponent

  // Ground shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 0, w * 0.7, 10, 0, 0, Math.PI * 2); ctx.fill();

  const crouched = f.state === 'crouch' || f.state === 'block';
  const lean = f.state === 'walk' ? Math.sin(f.stride) * 4 : 0;
  const recoil = f.state === 'hit' ? -14 : 0;
  const reach = attackReach(f);

  ctx.translate(lean + recoil, 0);
  if (crouched) ctx.scale(1.15, 0.82);

  const main = flash ? '#ffffff' : f.def.body;
  const dark = flash ? '#ffffff' : f.def.shade;
  const glow = f.def.glow;

  if (f.def.shape === 'falcon') drawFalcon(ctx, f, h, w, main, dark, glow, reach);
  else drawGolem(ctx, f, h, w, main, dark, glow, reach, t);

  ctx.restore();

  // Name tag floating above the head.
  ctx.save();
  ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillText(f.def.name, f.x + 1, feetY - h - 26);
  ctx.fillStyle = f.def.body;
  ctx.fillText(f.def.name, f.x, feetY - h - 27);
  ctx.restore();
}

// How far the striking limb extends this frame.
function attackReach(f) {
  if (f.state !== 'attack' || !f.move) return 0;
  const m = f.move;
  const live = f.moveTime >= m.startup && f.moveTime < m.startup + m.active;
  const windup = f.moveTime < m.startup ? f.moveTime / m.startup : 1;
  if (m.id === 'kick') return live ? 46 : windup * 12;
  if (m.id === 'upper') return live ? 30 : windup * 8;
  if (m.id === 'blast') return live ? 34 : windup * 10;
  return live ? 34 : windup * 8; // jab
}

// Kestrel: tall, lean, a crest on the head and a wing cape at the back.
function drawFalcon(ctx, f, h, w, main, dark, glow, reach) {
  ctx.fillStyle = dark;
  const step = f.state === 'walk' ? Math.sin(f.stride) * 10 : 0;
  ctx.fillRect(-14, -46, 10, 46);
  ctx.fillRect(4 + step * 0.4, -46, 10, 46);
  // Wing cape.
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(-w / 2, -112);
  ctx.quadraticCurveTo(-w / 2 - 26, -70, -w / 2 - 6, -34);
  ctx.quadraticCurveTo(-w / 2 + 6, -70, -w / 2 + 2, -112);
  ctx.closePath(); ctx.fill();
  // Torso.
  ctx.fillStyle = main;
  roundedRect(ctx, -w / 2 + 4, -118, w - 8, 78, 12); ctx.fill();
  // Belt.
  ctx.fillStyle = glow;
  ctx.fillRect(-w / 2 + 4, -48, w - 8, 7);
  // Head and crest.
  ctx.fillStyle = main;
  ctx.beginPath(); ctx.arc(4, -132, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.moveTo(-8, -144); ctx.lineTo(16, -158); ctx.lineTo(18, -140); ctx.closePath(); ctx.fill();
  // Eye.
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(12, -134, 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#111';
  ctx.beginPath(); ctx.arc(13, -134, 2, 0, Math.PI * 2); ctx.fill();
  // Striking arm and fist.
  ctx.fillStyle = main;
  const armY = f.move && f.move.id === 'upper' ? -150 : -100;
  roundedRect(ctx, -2, armY - 7, 34 + reach, 14, 7); ctx.fill();
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(32 + reach, armY, 10, 0, Math.PI * 2); ctx.fill();
  // Rear arm.
  ctx.fillStyle = dark;
  roundedRect(ctx, -w / 2 - 6, -96, 22, 12, 6); ctx.fill();
}

// Boulder: wide stone body, cracked torso, glowing core gem, square head.
function drawGolem(ctx, f, h, w, main, dark, glow, reach, t) {
  ctx.fillStyle = dark;
  ctx.fillRect(-w / 2 + 2, -52, 20, 52);
  ctx.fillRect(w / 2 - 22, -52, 20, 52);
  // Stone torso with a crack.
  ctx.fillStyle = main;
  roundedRect(ctx, -w / 2, -128, w, 82, 10); ctx.fill();
  ctx.strokeStyle = dark;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-10, -126); ctx.lineTo(4, -100); ctx.lineTo(-6, -76); ctx.stroke();
  // Shoulder plates.
  ctx.fillStyle = dark;
  roundedRect(ctx, -w / 2 - 8, -132, 26, 22, 8); ctx.fill();
  roundedRect(ctx, w / 2 - 18, -132, 26, 22, 8); ctx.fill();
  // Core gem, gently pulsing.
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, -92, 9 + Math.sin(t * 0.1) * 1.5, 0, Math.PI * 2); ctx.fill();
  // Square head, glowing eyes.
  ctx.fillStyle = dark;
  roundedRect(ctx, -16, -162, 36, 36, 6); ctx.fill();
  ctx.fillStyle = glow;
  ctx.fillRect(2, -150, 8, 5);
  ctx.fillRect(14, -150, 8, 5);
  // Big fist arm.
  ctx.fillStyle = main;
  const armY = f.move && f.move.id === 'upper' ? -158 : -104;
  roundedRect(ctx, -4, armY - 9, 40 + reach, 18, 9); ctx.fill();
  ctx.fillStyle = dark;
  ctx.beginPath(); ctx.arc(38 + reach, armY, 13, 0, Math.PI * 2); ctx.fill();
  // Rear arm.
  ctx.fillStyle = dark;
  roundedRect(ctx, -w / 2 - 10, -100, 24, 16, 8); ctx.fill();
}

export function drawHUD(ctx, match) {
  const { p1, p2 } = match;
  ctx.save();
  ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23c';
  ctx.fillText('EMBER CLASH', 640, 44);

  drawHealthBar(ctx, 60, 62, 480, 26, p1.hp / p1.maxHp, p1.def.body, false);
  drawHealthBar(ctx, 740, 62, 480, 26, p2.hp / p2.maxHp, p2.def.body, true);

  ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left'; ctx.fillStyle = p1.def.body;
  ctx.fillText(`P1 · ${p1.def.name}`, 60, 118);
  ctx.textAlign = 'right'; ctx.fillStyle = p2.def.body;
  ctx.fillText(`${p2.def.name} · P2`, 1220, 118);

  // Timer in the middle.
  ctx.fillStyle = '#1c1428';
  roundedRect(ctx, 590, 56, 100, 52, 10); ctx.fill();
  ctx.strokeStyle = '#ffd23c'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 34px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, match.timer)), 640, 94);

  // Round pips.
  drawPips(ctx, 60, 128, p1.roundsWon, p1.def.body);
  drawPips(ctx, 1220, 128, p2.roundsWon, p2.def.body);
  ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center'; ctx.fillStyle = '#e8dcff';
  ctx.fillText(`ROUND ${match.round} — FIRST TO ${ROUNDS_TO_WIN}`, 640, 128);

  // Ember meter bars.
  drawMeter(ctx, 60, 140, 480, 10, p1.meter, p1.def.glow);
  drawMeter(ctx, 740, 140, 480, 10, p2.meter, p2.def.glow);
  ctx.font = '13px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left'; ctx.fillStyle = '#b9a8d9';
  ctx.fillText('EMBER METER — 50 = Ember Blast (H / /)', 60, 168);

  // Combo counters.
  if (p1.combo >= 2) drawCombo(ctx, 60, 200, p1);
  if (p2.combo >= 2) drawCombo(ctx, 1220, 200, p2, true);
  ctx.restore();
}

function drawHealthBar(ctx, x, y, w, h, frac, color, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  roundedRect(ctx, x, y, w, h, 6); ctx.fill();
  const fillW = Math.max(0, w * frac);
  ctx.fillStyle = color;
  if (flip) roundedRect(ctx, x + w - fillW, y, fillW, h, 6);
  else roundedRect(ctx, x, y, fillW, h, 6);
  ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
  roundedRect(ctx, x, y, w, h, 6); ctx.stroke();
}

function drawPips(ctx, x, y, wins, color) {
  for (let i = 0; i < ROUNDS_TO_WIN; i++) {
    ctx.beginPath();
    ctx.arc(x + (x < 640 ? i * 26 : -i * 26), y, 9, 0, Math.PI * 2);
    ctx.fillStyle = i < wins ? color : 'rgba(255,255,255,0.15)';
    ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
  }
}

function drawMeter(ctx, x, y, w, h, meter, color) {
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  roundedRect(ctx, x, y, w, h, 4); ctx.fill();
  ctx.fillStyle = color;
  roundedRect(ctx, x, y, Math.max(0, w * meter / 100), h, 4); ctx.fill();
  if (meter >= 50) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BLAST READY', x + w / 2, y - 4);
  }
}

function drawCombo(ctx, x, y, f, right = false) {
  ctx.save();
  ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
  ctx.textAlign = right ? 'right' : 'left';
  ctx.fillStyle = '#ffd23c';
  ctx.fillText(`${f.combo} HITS!`, x, y);
  ctx.restore();
}

export function drawEffects(ctx, match) {
  for (const p of match.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const bolt of match.projectiles) {
    ctx.fillStyle = bolt.color;
    ctx.beginPath(); ctx.arc(bolt.x, bolt.y, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(bolt.x, bolt.y, 7, 0, Math.PI * 2); ctx.fill();
  }
  ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  for (const popup of match.popups) {
    ctx.globalAlpha = Math.max(0, popup.life / 40);
    ctx.fillStyle = popup.color;
    ctx.fillText(popup.text, popup.x, popup.y);
  }
  ctx.globalAlpha = 1;
}

export function drawBanner(ctx, match) {
  if (match.phase === 'intro') {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 64px "Trebuchet MS", sans-serif';
    const label = match.phaseTime < 60 ? `ROUND ${match.round}` : 'FIGHT!';
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillText(label, 642, 304);
    ctx.fillStyle = match.phaseTime < 60 ? '#fff' : '#ffd23c';
    ctx.fillText(label, 640, 302);
    ctx.restore();
  }
  if (match.phase === 'roundEnd' || match.phase === 'matchEnd') {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 72px "Trebuchet MS", sans-serif';
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillText('K.O.!', 644, 306);
    ctx.fillStyle = '#ff3b30';
    ctx.fillText('K.O.!', 640, 302);
    ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText(match.message, 640, 360);
    if (match.phase === 'matchEnd') {
      ctx.font = '20px "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#ffd23c';
      ctx.fillText('Press R for a rematch — Enter to play again', 640, 400);
    }
    ctx.restore();
  }
}

export function drawTitleText(ctx, t) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 96px "Trebuchet MS", sans-serif';
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillText('EMBER CLASH', 644, 210);
  const grad = ctx.createLinearGradient(0, 130, 0, 210);
  grad.addColorStop(0, '#ffd23c');
  grad.addColorStop(1, '#ff5a3c');
  ctx.fillStyle = grad;
  ctx.fillText('EMBER CLASH', 640, 206);
  ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#e8dcff';
  ctx.fillText('A two-player fighting game — one keyboard, two fighters, no mercy.', 640, 260);
  ctx.font = '20px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffd23c';
  ctx.fillText('KESTREL  the Ember Falcon  —  fast jabs, long reach', 640, 330);
  ctx.fillStyle = '#2ec4a6';
  ctx.fillText('BOULDER  the Stone Sentinel  —  slow, heavy, 120 HP', 640, 362);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
  ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 0.12);
  ctx.fillText('Press ENTER to fight — first to 2 rounds wins', 640, 440);
  ctx.globalAlpha = 1;
  ctx.font = '17px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#b9a8d9';
  ctx.fillText('P1: A/D move · W jump · S block · F jab · G kick · H ember blast', 640, 652);
  ctx.fillText('P2: ←/→ move · ↑ jump · ↓ block · , jab · . kick · / ember blast', 640, 680);
  ctx.restore();
}
