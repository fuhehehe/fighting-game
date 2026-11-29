// Canvas rendering: the arena, the two fighters' distinct silhouettes,
// health bars, meter, timer, round pips and all feedback (sparks, shake,
// floating damage numbers, KO banner). Everything drawn is original art.

import { ARENA } from './engine.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawStage(ctx, t) {
  // dusk sky
  const sky = ctx.createLinearGradient(0, 0, 0, ARENA.groundY);
  sky.addColorStop(0, '#241a3d');
  sky.addColorStop(0.55, '#4a2350');
  sky.addColorStop(1, '#8a3b2e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, ARENA.width, ARENA.groundY);
  // low sun
  ctx.fillStyle = '#ffb347';
  ctx.beginPath(); ctx.arc(640, 470, 64, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,179,71,0.25)';
  ctx.beginPath(); ctx.arc(640, 470, 96, 0, Math.PI * 2); ctx.fill();
  // distant peaks
  ctx.fillStyle = '#2c1f45';
  ctx.beginPath();
  ctx.moveTo(0, 560); ctx.lineTo(180, 380); ctx.lineTo(340, 560); ctx.lineTo(520, 420);
  ctx.lineTo(720, 560); ctx.lineTo(900, 360); ctx.lineTo(1080, 560); ctx.lineTo(1280, 430);
  ctx.lineTo(1280, 600); ctx.lineTo(0, 600); ctx.closePath(); ctx.fill();
  // ember torches
  for (const tx of [120, 1160]) {
    ctx.fillStyle = '#3a2a1a';
    ctx.fillRect(tx - 4, 500, 8, 100);
    const fl = 8 + Math.sin(t * 0.2 + tx) * 3;
    ctx.fillStyle = '#ff8c2e';
    ctx.beginPath(); ctx.ellipse(tx, 492, 10, 14 + fl, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd23c';
    ctx.beginPath(); ctx.ellipse(tx, 494, 5, 8 + fl * 0.6, 0, 0, Math.PI * 2); ctx.fill();
  }
  // ground
  const g = ctx.createLinearGradient(0, ARENA.groundY, 0, ARENA.height);
  g.addColorStop(0, '#5a3a28'); g.addColorStop(1, '#33200f');
  ctx.fillStyle = g;
  ctx.fillRect(0, ARENA.groundY, ARENA.width, ARENA.height - ARENA.groundY);
  ctx.fillStyle = 'rgba(255,210,60,0.18)';
  ctx.fillRect(0, ARENA.groundY, ARENA.width, 4);
  // stone slabs
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let x = 0; x < ARENA.width; x += 160) {
    ctx.beginPath(); ctx.moveTo(x, ARENA.groundY); ctx.lineTo(x - 30, ARENA.height); ctx.stroke();
  }
}

// Draw one fighter as a stylised vector figure. `pose` comes from state.
export function drawFighter(ctx, f, t) {
  const ground = ARENA.groundY;
  const feetY = ground - f.y;
  const h = f.def.height;
  const w = f.def.width;
  const cx = f.x;
  const dir = f.facing;
  const flash = f.flash > 0;

  ctx.save();
  ctx.translate(cx, feetY);
  ctx.scale(dir, 1); // face the opponent

  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 0, w * 0.7, 10, 0, 0, Math.PI * 2); ctx.fill();

  const crouch = f.state === 'crouch' || f.state === 'block';
  const lean = f.state === 'walk' ? Math.sin(f.walkCycle) * 4 : 0;
  const hitLean = f.state === 'hit' ? -14 : 0;
  const attackExt = attackExtension(f);

  ctx.translate(lean + hitLean, 0);
  if (crouch) ctx.scale(1.15, 0.82);

  const main = flash ? '#ffffff' : f.def.color;
  const dark = flash ? '#ffffff' : f.def.dark;
  const acc = f.def.accent;

  if (f.def.build === 'falcon') drawFalcon(ctx, f, h, w, main, dark, acc, attackExt, t);
  else drawGolem(ctx, f, h, w, main, dark, acc, attackExt, t);

  ctx.restore();

  // name tag above head
  ctx.save();
  ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillText(f.def.name, f.x + 1, feetY - h - 26);
  ctx.fillStyle = f.def.color;
  ctx.fillText(f.def.name, f.x, feetY - h - 27);
  ctx.restore();
}

function attackExtension(f) {
  if (f.state !== 'attack' || !f.move) return 0;
  const m = f.move;
  const inActive = f.moveT >= m.startup && f.moveT < m.startup + m.active;
  const wind = f.moveT < m.startup ? f.moveT / m.startup : 1;
  if (m.id === 'kick') return inActive ? 46 : wind * 12;
  if (m.id === 'upper') return inActive ? 30 : wind * 8;
  if (m.id === 'blast') return inActive ? 34 : wind * 10;
  return inActive ? 34 : wind * 8; // jab
}

function drawFalcon(ctx, f, h, w, main, dark, acc, ext, t) {
  // legs
  ctx.fillStyle = dark;
  const step = f.state === 'walk' ? Math.sin(f.walkCycle) * 10 : 0;
  ctx.fillRect(-14, -46, 10, 46);
  ctx.fillRect(4 + step * 0.4, -46, 10, 46);
  // torso, lean fighter
  ctx.fillStyle = main;
  roundRect(ctx, -w / 2 + 4, -118, w - 8, 78, 12); ctx.fill();
  // wing cape behind
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(-w / 2, -112); ctx.quadraticCurveTo(-w / 2 - 26, -70, -w / 2 - 6, -34);
  ctx.quadraticCurveTo(-w / 2 + 6, -70, -w / 2 + 2, -112); ctx.closePath(); ctx.fill();
  // belt + crest
  ctx.fillStyle = acc;
  ctx.fillRect(-w / 2 + 4, -48, w - 8, 7);
  // head with crest
  ctx.fillStyle = main;
  ctx.beginPath(); ctx.arc(4, -132, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = acc;
  ctx.beginPath(); ctx.moveTo(-8, -144); ctx.lineTo(16, -158); ctx.lineTo(18, -140); ctx.closePath(); ctx.fill();
  // eye
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(12, -134, 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#111';
  ctx.beginPath(); ctx.arc(13, -134, 2, 0, Math.PI * 2); ctx.fill();
  // attacking arm / fist
  ctx.fillStyle = main;
  const armY = f.move && f.move.id === 'upper' ? -150 : -100;
  roundRect(ctx, -2, armY - 7, 34 + ext, 14, 7); ctx.fill();
  ctx.fillStyle = acc;
  ctx.beginPath(); ctx.arc(32 + ext, armY, 10, 0, Math.PI * 2); ctx.fill();
  // rear arm
  ctx.fillStyle = dark;
  roundRect(ctx, -w / 2 - 6, -96, 22, 12, 6); ctx.fill();
}

function drawGolem(ctx, f, h, w, main, dark, acc, ext, t) {
  // heavy legs
  ctx.fillStyle = dark;
  ctx.fillRect(-w / 2 + 2, -52, 20, 52);
  ctx.fillRect(w / 2 - 22, -52, 20, 52);
  // stone torso with cracks
  ctx.fillStyle = main;
  roundRect(ctx, -w / 2, -128, w, 82, 10); ctx.fill();
  ctx.strokeStyle = dark;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-10, -126); ctx.lineTo(4, -100); ctx.lineTo(-6, -76); ctx.stroke();
  // shoulder plates
  ctx.fillStyle = dark;
  roundRect(ctx, -w / 2 - 8, -132, 26, 22, 8); ctx.fill();
  roundRect(ctx, w / 2 - 18, -132, 26, 22, 8); ctx.fill();
  // core gem
  ctx.fillStyle = acc;
  ctx.beginPath(); ctx.arc(0, -92, 9 + Math.sin(t * 0.1) * 1.5, 0, Math.PI * 2); ctx.fill();
  // head: small, square, glowing eyes
  ctx.fillStyle = dark;
  roundRect(ctx, -16, -162, 36, 36, 6); ctx.fill();
  ctx.fillStyle = acc;
  ctx.fillRect(2, -150, 8, 5);
  ctx.fillRect(14, -150, 8, 5);
  // big fist arm
  ctx.fillStyle = main;
  const armY = f.move && f.move.id === 'upper' ? -158 : -104;
  roundRect(ctx, -4, armY - 9, 40 + ext, 18, 9); ctx.fill();
  ctx.fillStyle = dark;
  ctx.beginPath(); ctx.arc(38 + ext, armY, 13, 0, Math.PI * 2); ctx.fill();
  // rear arm
  ctx.fillStyle = dark;
  roundRect(ctx, -w / 2 - 10, -100, 24, 16, 8); ctx.fill();
}

export function drawHUD(ctx, match) {
  const { p1, p2 } = match;
  ctx.save();
  // title strip
  ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23c';
  ctx.fillText('EMBER CLASH', 640, 44);

  drawBar(ctx, 60, 62, 480, 26, p1.hp / p1.maxHp, p1.def.color, false);
  drawBar(ctx, 740, 62, 480, 26, p2.hp / p2.maxHp, p2.def.color, true);
  // portraits / names
  ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left'; ctx.fillStyle = p1.def.color;
  ctx.fillText(`P1 · ${p1.def.name}`, 60, 118);
  ctx.textAlign = 'right'; ctx.fillStyle = p2.def.color;
  ctx.fillText(`${p2.def.name} · P2`, 1220, 118);
  // timer
  ctx.fillStyle = '#1c1428';
  roundRect(ctx, 590, 56, 100, 52, 10); ctx.fill();
  ctx.strokeStyle = '#ffd23c'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 34px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, match.timer)), 640, 94);
  // round pips
  drawPips(ctx, 60, 128, p1.wins, p1.def.color);
  drawPips(ctx, 1220, 128, p2.wins, p2.def.color);
  ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center'; ctx.fillStyle = '#e8dcff';
  ctx.fillText(`ROUND ${match.round} — FIRST TO ${2}`, 640, 128);
  // meter bars
  drawMeter(ctx, 60, 140, 480, 10, p1.meter, p1.def.accent);
  drawMeter(ctx, 740, 140, 480, 10, p2.meter, p2.def.accent);
  ctx.font = '13px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left'; ctx.fillStyle = '#b9a8d9';
  ctx.fillText('EMBER METER — 50 = Ember Blast (H / /)', 60, 168);
  ctx.restore();
}

function drawBar(ctx, x, y, w, h, frac, color, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  roundRect(ctx, x, y, w, h, 6); ctx.fill();
  const fw = Math.max(0, w * frac);
  ctx.fillStyle = color;
  if (flip) { roundRect(ctx, x + w - fw, y, fw, h, 6); }
  else { roundRect(ctx, x, y, fw, h, 6); }
  ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 6); ctx.stroke();
}

function drawPips(ctx, x, y, wins, color) {
  for (let i = 0; i < 2; i++) {
    ctx.beginPath(); ctx.arc(x + (x < 640 ? i * 26 : -i * 26), y, 9, 0, Math.PI * 2);
    ctx.fillStyle = i < wins ? color : 'rgba(255,255,255,0.15)';
    ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
  }
}

function drawMeter(ctx, x, y, w, h, meter, color) {
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  roundRect(ctx, x, y, w, h, 4); ctx.fill();
  ctx.fillStyle = color;
  roundRect(ctx, x, y, Math.max(0, w * meter / 100), h, 4); ctx.fill();
  if (meter >= 50) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BLAST READY', x + w / 2, y - 4);
  }
}

export function drawEffects(ctx, match) {
  for (const p of match.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const pr of match.projectiles) {
    ctx.fillStyle = pr.color;
    ctx.beginPath(); ctx.arc(pr.x, pr.y, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(pr.x, pr.y, 7, 0, Math.PI * 2); ctx.fill();
  }
  ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  for (const s of match.sparks) {
    ctx.globalAlpha = Math.max(0, s.life / 40);
    ctx.fillStyle = s.color;
    ctx.fillText(s.text, s.x, s.y);
  }
  ctx.globalAlpha = 1;
}

export function drawBanner(ctx, match) {
  if (match.phase === 'intro') {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 64px "Trebuchet MS", sans-serif';
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillText(match.phaseT < 60 ? `ROUND ${match.round}` : 'FIGHT!', 642, 304);
    ctx.fillStyle = match.phaseT < 60 ? '#fff' : '#ffd23c';
    ctx.fillText(match.phaseT < 60 ? `ROUND ${match.round}` : 'FIGHT!', 640, 302);
    ctx.restore();
  }
  if (match.phase === 'roundEnd' || match.phase === 'matchEnd') {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 72px "Trebuchet MS", sans-serif';
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillText(match.phase === 'matchEnd' ? 'K.O.!' : 'K.O.!', 644, 306);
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

export function drawTitle(ctx, t) {
  drawStage(ctx, t);
  drawTitleText(ctx, t);
}

export function drawTitleText(ctx, t) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 96px "Trebuchet MS", sans-serif';
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillText('EMBER CLASH', 644, 210);
  const grad = ctx.createLinearGradient(0, 130, 0, 210);
  grad.addColorStop(0, '#ffd23c'); grad.addColorStop(1, '#ff5a3c');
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
  const blink = 0.6 + 0.4 * Math.sin(t * 0.12);
  ctx.globalAlpha = blink;
  ctx.fillText('Press ENTER to fight — first to 2 rounds wins', 640, 440);
  ctx.globalAlpha = 1;
  ctx.font = '17px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#b9a8d9';
  ctx.fillText('P1: A/D move · W jump · S block · F jab · G kick · H ember blast', 640, 652);
  ctx.fillText('P2: ←/→ move · ↑ jump · ↓ block · , jab · . kick · / ember blast', 640, 680);
  ctx.restore();
}
