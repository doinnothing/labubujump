import type { BossState, Checkpoint, CottonProjectile, Enemy, FlagGoal, MovingPlatform, PropDecor } from './types';

function drawPuffyCloudShape(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  mainColor: string,
  shadeColor: string,
  highlightColor?: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.fillStyle = mainColor;
  ctx.beginPath();
  ctx.arc(-34, 8, 22, 0, Math.PI * 2);
  ctx.arc(-10, -8, 28, 0, Math.PI * 2);
  ctx.arc(20, -4, 25, 0, Math.PI * 2);
  ctx.arc(42, 10, 19, 0, Math.PI * 2);
  ctx.roundRect(-52, 8, 108, 20, 10);
  ctx.fill();

  ctx.fillStyle = shadeColor;
  ctx.beginPath();
  ctx.roundRect(-48, 19, 100, 9, 4.5);
  ctx.fill();

  if (highlightColor) {
    ctx.fillStyle = highlightColor;
    ctx.beginPath();
    ctx.ellipse(-12, -20, 14, 7, -0.25, 0, Math.PI * 2);
    ctx.ellipse(20, -16, 11, 5.5, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawCandyStormSkyAndParallax(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  camX: number,
  time: number,
  alpha: number
): void {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

  // 1. Deep stormy midnight-plum -> bruised-violet -> electric-magenta horizon sky
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, '#090418');
  grad.addColorStop(0.32, '#1a0a36');
  grad.addColorStop(0.68, '#361052');
  grad.addColorStop(0.92, '#4a154d');
  grad.addColorStop(1, '#240b38');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // 2. Distant eerie storm-moon eclipsed by swirling dark cotton-candy vortex
  const moonX = width * 0.72 - camX * 0.018;
  const moonY = height * 0.24;
  ctx.save();
  const moonGlow = ctx.createRadialGradient(moonX, moonY, 18, moonX, moonY, 210);
  moonGlow.addColorStop(0, 'rgba(103, 232, 249, 0.34)');
  moonGlow.addColorStop(0.35, 'rgba(192, 38, 211, 0.2)');
  moonGlow.addColorStop(0.75, 'rgba(88, 28, 135, 0.08)');
  moonGlow.addColorStop(1, 'rgba(15, 7, 36, 0)');
  ctx.fillStyle = moonGlow;
  ctx.beginPath();
  ctx.arc(moonX, moonY, 210, 0, Math.PI * 2);
  ctx.fill();

  // Subtle swirling storm halo rings around moon
  for (let r = 0; r < 3; r++) {
    ctx.strokeStyle = r % 2 === 0 ? 'rgba(103, 232, 249, 0.22)' : 'rgba(232, 121, 249, 0.18)';
    ctx.lineWidth = 3 + r * 1.2;
    ctx.beginPath();
    const startA = time * (0.35 + r * 0.12) * (r % 2 === 0 ? 1 : -1) + r * 2;
    ctx.arc(moonX, moonY, 64 + r * 22, startA, startA + Math.PI * 1.35);
    ctx.stroke();
  }
  // Pale cyan-violet moon disc with dark crescent eclipse
  ctx.fillStyle = '#cffafe';
  ctx.beginPath();
  ctx.arc(moonX, moonY, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1b0b38';
  ctx.beginPath();
  ctx.arc(moonX - 11, moonY - 7, 33, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 3. Inverted dark-candy rainbow crack (broken violet-crimson-cyan arc)
  ctx.save();
  ctx.globalAlpha = 0.22;
  const bowX = width * 0.28 - camX * 0.025;
  const bowY = height * 0.9;
  const darkBands = ['#6b21a8', '#be123c', '#0e7490', '#4c1d95', '#831843'];
  for (let i = 0; i < darkBands.length; i++) {
    ctx.strokeStyle = darkBands[i];
    ctx.lineWidth = 10;
    ctx.setLineDash([70 + i * 14, 24]);
    ctx.lineDashOffset = -time * (8 + i * 2);
    ctx.beginPath();
    ctx.arc(bowX, bowY, 335 - i * 12, Math.PI * 1.06, Math.PI * 1.94);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.restore();

  // 4. Distant swirling storm cyclone funnel silhouette
  const vortexX = (((width * 0.56 - camX * 0.045) % (width + 520)) + (width + 520)) % (width + 520) - 200;
  ctx.save();
  const vGrad = ctx.createLinearGradient(vortexX, 0, vortexX, height - 110);
  vGrad.addColorStop(0, 'rgba(15, 7, 36, 0.55)');
  vGrad.addColorStop(0.55, 'rgba(76, 29, 149, 0.34)');
  vGrad.addColorStop(1, 'rgba(232, 121, 249, 0.14)');
  ctx.fillStyle = vGrad;
  for (let s = 0; s < 10; s++) {
    const t = s / 9;
    const sw = 18 + (1 - t) * 110;
    const swayX = Math.sin(time * 1.6 + s * 0.85) * (12 + (1 - t) * 16);
    const sy = t * (height - 130);
    ctx.beginPath();
    ctx.ellipse(vortexX + swayX, sy, sw, 18 - t * 6, -0.08, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 5. Distant sheet-lightning pulse & forked jagged bolt
  const boltCycle = (time * 0.48) % 4.1;
  const flash = boltCycle < 0.12 ? 0.25 * (1 - boltCycle / 0.12) : boltCycle > 0.18 && boltCycle < 0.26 ? 0.14 : 0;
  if (flash > 0.01) {
    ctx.fillStyle = `rgba(165, 243, 252, ${flash})`;
    ctx.fillRect(0, 0, width, height);
  }
  if (flash > 0.05) {
    const seed = Math.floor(time * 0.48);
    const lx = width * 0.55 + Math.sin(seed * 3.7) * (width * 0.28);
    ctx.save();
    ctx.strokeStyle = `rgba(224, 242, 254, ${Math.min(1, flash * 3.6)})`;
    ctx.lineWidth = 3.6;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(lx, 0);
    ctx.lineTo(lx - 30, height * 0.19);
    ctx.lineTo(lx + 14, height * 0.27);
    ctx.lineTo(lx - 36, height * 0.48);
    ctx.lineTo(lx + 6, height * 0.56);
    ctx.lineTo(lx - 18, height * 0.72);
    ctx.stroke();
    // Side fork
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lx - 36, height * 0.48);
    ctx.lineTo(lx - 68, height * 0.58);
    ctx.lineTo(lx - 58, height * 0.65);
    ctx.stroke();
    ctx.restore();
  }

  // 6. Brooding anvil thunderclouds with electric-cyan & hot-magenta rims
  const cloudWrap = width + 440;
  for (let i = 0; i < 8; i++) {
    const rawX = i * 240 + time * (26 + (i % 3) * 10) - camX * (0.07 + (i % 2) * 0.04);
    const cx = (((rawX % cloudWrap) + cloudWrap) % cloudWrap) - 220;
    const cy = 48 + (i % 3) * 44 + Math.sin(time * 1.4 + i) * 3.5;
    const sc = 0.95 + (i % 3) * 0.28;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sc, sc);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(22, 10, 44, 0.9)' : 'rgba(15, 7, 32, 0.92)';
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(103, 232, 249, 0.42)' : 'rgba(232, 121, 249, 0.36)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-36, 7, 25, 0, Math.PI * 2);
    ctx.arc(-6, -12, 34, 0, Math.PI * 2);
    ctx.arc(34, 2, 28, 0, Math.PI * 2);
    ctx.roundRect(-58, 5, 118, 22, 11);
    ctx.fill();
    ctx.stroke();
    // Subtle glowing underbelly charge
    if (i % 3 === 0) {
      ctx.fillStyle = 'rgba(34, 211, 238, 0.14)';
      ctx.beginPath();
      ctx.ellipse(0, 22, 42, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 7. Far jagged obsidian-wafer mountain peaks with frosted magenta ridges
  const peakSpacing = 220;
  const peakScroll = camX * 0.11;
  const pStart = Math.floor(peakScroll / peakSpacing) - 1;
  const pEnd = pStart + Math.ceil(width / peakSpacing) + 3;
  const peakBase = height - 108;
  for (let i = pStart; i <= pEnd; i++) {
    const px = i * peakSpacing - peakScroll;
    const ph = 140 + (Math.abs(i * 53) % 95);
    const pw = 128 + (Math.abs(i * 29) % 44);
    ctx.fillStyle = '#15082b';
    ctx.beginPath();
    ctx.moveTo(px - pw, peakBase + 40);
    ctx.lineTo(px - pw * 0.18, peakBase - ph * 0.85);
    ctx.lineTo(px, peakBase - ph);
    ctx.lineTo(px + pw * 0.28, peakBase - ph * 0.72);
    ctx.lineTo(px + pw, peakBase + 40);
    ctx.closePath();
    ctx.fill();
    // Lit cyan-violet cliff ridge
    ctx.fillStyle = '#2d1154';
    ctx.beginPath();
    ctx.moveTo(px, peakBase - ph);
    ctx.lineTo(px + pw * 0.28, peakBase - ph * 0.72);
    ctx.lineTo(px + pw * 0.14, peakBase + 40);
    ctx.lineTo(px - pw * 0.06, peakBase + 40);
    ctx.closePath();
    ctx.fill();
    // Dripping neon icing cap on mountain summit
    ctx.fillStyle = i % 2 === 0 ? 'rgba(192, 38, 211, 0.32)' : 'rgba(34, 211, 238, 0.28)';
    ctx.beginPath();
    ctx.moveTo(px, peakBase - ph);
    ctx.lineTo(px + pw * 0.22, peakBase - ph * 0.7);
    ctx.lineTo(px + pw * 0.05, peakBase - ph * 0.62);
    ctx.lineTo(px - pw * 0.16, peakBase - ph * 0.74);
    ctx.closePath();
    ctx.fill();
  }

  // 8. Distant ruined dark-candy citadel (twisted antonym of the pastel castle!)
  const castleSpacing = 820;
  const castleScroll = camX * 0.14;
  const cStart = Math.floor(castleScroll / castleSpacing) - 1;
  const cEnd = cStart + Math.ceil(width / castleSpacing) + 2;
  const cBase = height - 138;
  for (let i = cStart; i <= cEnd; i++) {
    const cx = i * castleSpacing - castleScroll + 310;
    ctx.save();
    ctx.globalAlpha = 0.86;
    ctx.fillStyle = '#1b0b34';
    ctx.fillRect(cx - 60, cBase - 96, 120, 140);
    for (const [tx, tw, th, tilt, win] of [
      [cx - 56, 32, 152, -0.07, '#f472b6'],
      [cx, 44, 214, 0.03, '#22d3ee'],
      [cx + 56, 30, 138, 0.09, '#fde047'],
    ] as const) {
      ctx.save();
      ctx.translate(tx, cBase);
      ctx.rotate(tilt);
      ctx.fillStyle = '#220e40';
      ctx.fillRect(-tw / 2, -th, tw, th + 20);
      // Jagged broken-cone spire
      ctx.fillStyle = '#3b0764';
      ctx.beginPath();
      ctx.moveTo(-tw / 2 - 8, -th + 2);
      ctx.lineTo(-tw * 0.12, -th - 54);
      ctx.lineTo(tw * 0.25, -th - 34);
      ctx.lineTo(tw / 2 + 8, -th + 2);
      ctx.closePath();
      ctx.fill();
      // Glowing arched storm window
      ctx.fillStyle = win;
      ctx.globalAlpha = 0.55 + 0.35 * Math.sin(time * 3.4 + tx);
      ctx.beginPath();
      ctx.arc(0, -th + 28, 5, Math.PI, Math.PI * 2);
      ctx.lineTo(5, -th + 42);
      ctx.lineTo(-5, -th + 42);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  // 9. Mid-distance floating storm islets & backward-spinning dark lollipops + licorice arches
  const propSpacing = 280;
  const propScroll = camX * 0.22;
  const prStart = Math.floor(propScroll / propSpacing) - 1;
  const prEnd = prStart + Math.ceil(width / propSpacing) + 3;
  for (let i = prStart; i <= prEnd; i++) {
    const sx = i * propSpacing - propScroll;
    const baseY = height - 110;
    const mod = Math.abs(i) % 3;
    if (mod === 0) {
      // Dark spinning lollipop silhouette tilted in the gale
      const h = 112 + (Math.abs(i * 31) % 52);
      ctx.save();
      ctx.translate(sx, baseY + 10);
      ctx.rotate(-0.14 + Math.sin(time * 1.8 + i) * 0.04);
      ctx.fillStyle = '#1e1033';
      ctx.fillRect(-4.5, -h, 9, h + 20);
      ctx.translate(0, -h);
      drawSwirlDisc(ctx, 28, i % 2 === 0 ? '#831843' : '#4c1d95', '#15082b', -time * 0.9 + i);
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(244, 114, 182, 0.35)' : 'rgba(103, 232, 249, 0.32)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (mod === 1) {
      // Crooked black-licorice arch with glowing cyan cracks
      ctx.save();
      ctx.strokeStyle = '#1c0c36';
      ctx.lineWidth = 18;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(sx, baseY + 14, 58, Math.PI, Math.PI * 1.92);
      ctx.stroke();
      ctx.setLineDash([12, 16]);
      ctx.strokeStyle = 'rgba(192, 38, 211, 0.28)';
      ctx.lineWidth = 10;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    } else {
      // Floating dark-cloud silhouette island with hanging stalactites & tiny bolt
      const iy = baseY - 120 - (Math.abs(i * 41) % 60) + Math.sin(time * 1.1 + i) * 6;
      ctx.fillStyle = '#1e0e3a';
      ctx.beginPath();
      ctx.roundRect(sx - 44, iy, 88, 20, 10);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(sx - 28, iy + 18);
      ctx.lineTo(sx - 12, iy + 48);
      ctx.lineTo(sx + 6, iy + 22);
      ctx.lineTo(sx + 20, iy + 40);
      ctx.lineTo(sx + 32, iy + 18);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(103, 232, 249, 0.3)';
      ctx.fillRect(sx - 34, iy + 2, 68, 3);
    }
  }

  // 10. Churning dark-plum thundercloud ridge along lower horizon
  const drawStormBank = (
    scroll: number,
    baseY: number,
    puffR: number,
    step: number,
    fill: string,
    rim: string
  ) => {
    const start = Math.floor(scroll / step) - 2;
    const end = start + Math.ceil(width / step) + 4;
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(-40, height + 20);
    for (let i = start; i <= end; i++) {
      const px = i * step - scroll;
      const lift = Math.abs(Math.sin(i * 1.45 + time * 0.25)) * 28;
      ctx.arc(px, baseY - lift, puffR + (Math.abs(i * 23) % 12), Math.PI, Math.PI * 2);
    }
    ctx.lineTo(width + 40, height + 20);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = rim;
    for (let i = start; i <= end; i++) {
      if (Math.abs(i) % 2 !== 0) continue;
      const px = i * step - scroll;
      const lift = Math.abs(Math.sin(i * 1.45 + time * 0.25)) * 28;
      ctx.beginPath();
      ctx.ellipse(px - 6, baseY - lift - puffR * 0.65, puffR * 0.38, puffR * 0.14, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  drawStormBank(camX * 0.28, height - 92, 50, 72, '#220f3b', 'rgba(192, 38, 211, 0.2)');
  drawStormBank(camX * 0.42, height - 48, 42, 60, '#160829', 'rgba(34, 211, 238, 0.16)');

  // 11. Whipping horizontal storm mist band
  const mistGrad = ctx.createLinearGradient(0, height - 135, 0, height);
  mistGrad.addColorStop(0, 'rgba(76, 29, 149, 0)');
  mistGrad.addColorStop(0.55, 'rgba(107, 33, 168, 0.16)');
  mistGrad.addColorStop(1, 'rgba(15, 7, 36, 0.48)');
  ctx.fillStyle = mistGrad;
  ctx.fillRect(0, height - 135, width, 135);

  // 12. Slanted diagonal sugar-rain streaks & crackling neon storm sparks
  ctx.strokeStyle = 'rgba(165, 243, 252, 0.36)';
  ctx.lineWidth = 1.65;
  ctx.lineCap = 'round';
  const rainWrapW = width + 220;
  const rainWrapH = height + 160;
  for (let i = 0; i < 62; i++) {
    const rx = (((i * 97 - time * (360 + (i % 5) * 52) - camX * 0.6) % rainWrapW) + rainWrapW) % rainWrapW - 80;
    const ry = (((i * 73 + time * (560 + (i % 4) * 65)) % rainWrapH) + rainWrapH) % rainWrapH - 60;
    const len = 18 + (i % 4) * 7;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - len * 0.48, ry + len);
    ctx.stroke();
  }
  const sparkColors = ['#22d3ee', '#f472b6', '#fde047'];
  for (let i = 0; i < 18; i++) {
    const sx = (((i * 151 - time * (110 + (i % 4) * 28) - camX * 0.44) % (width + 60)) + (width + 60)) % (width + 60) - 30;
    const sy = (((i * 89 + Math.sin(time * 2.2 + i) * 34) % (height * 0.85)) + height * 0.85) % (height * 0.85) + 28;
    const pulse = 0.35 + 0.65 * Math.sin(time * 6.5 + i * 2.1);
    ctx.fillStyle = sparkColors[i % sparkColors.length];
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha)) * pulse * 0.78;
    ctx.beginPath();
    ctx.arc(sx, sy, 2.2 + (i % 2) * 1.1, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawCandyStormMovingPlatform(ctx: CanvasRenderingContext2D, p: MovingPlatform): void {
  ctx.save();
  ctx.translate(p.x, p.y);

  // Dark storm shadow
  ctx.fillStyle = 'rgba(6, 3, 18, 0.42)';
  ctx.beginPath();
  ctx.roundRect(2, 8, p.w, p.h, 11);
  ctx.fill();

  // Thundercloud underside puffs
  ctx.fillStyle = '#2e1065';
  const puffCount = Math.max(3, Math.round(p.w / 28));
  for (let i = 0; i < puffCount; i++) {
    const px = 14 + (i / Math.max(1, puffCount - 1)) * (p.w - 28);
    ctx.beginPath();
    ctx.arc(px, p.h - 4, 10.5, 0, Math.PI);
    ctx.fill();
  }

  // Dark licorice-violet platform bar with electric neon trim
  const grad = ctx.createLinearGradient(0, 0, 0, p.h);
  grad.addColorStop(0, '#7e22ce');
  grad.addColorStop(0.32, '#3b0764');
  grad.addColorStop(1, '#1e1b4b');
  ctx.fillStyle = grad;
  ctx.strokeStyle = '#67e8f9';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(0, 0, p.w, p.h, 11);
  ctx.fill();
  ctx.stroke();

  // Glowing electric-cyan hazard dashes
  ctx.fillStyle = '#f472b6';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.roundRect(14 + (i / 3) * (p.w - 36), p.h * 0.45, 9, 3.2, 1.6);
    ctx.fill();
  }

  ctx.restore();
}

export function drawCandyStormCheckpoint(
  ctx: CanvasRenderingContext2D,
  cp: Checkpoint,
  time: number
): void {
  ctx.save();
  ctx.translate(cp.x, cp.y);

  // Dark licorice striped pole with cyan border
  ctx.fillStyle = '#1e132c';
  ctx.strokeStyle = '#67e8f9';
  ctx.lineWidth = 2.2;
  ctx.fillRect(-4, -84, 8, 84);
  ctx.fillStyle = '#c026d3';
  for (let y = -76; y < -4; y += 14) {
    ctx.fillRect(-4, y, 8, 6);
  }
  ctx.strokeRect(-4, -84, 8, 84);

  // Whipping storm pennant
  const wave = Math.sin(time * 8.2) * 5.2;
  ctx.fillStyle = cp.activated ? '#22d3ee' : '#581c87';
  ctx.beginPath();
  ctx.moveTo(4, -80);
  ctx.lineTo(46, -66 + wave);
  ctx.lineTo(4, -52);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Glowing storm orb finial
  ctx.fillStyle = cp.activated ? '#fde047' : '#f472b6';
  ctx.beginPath();
  ctx.arc(0, -86, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawCandyStormGoalFlag(
  ctx: CanvasRenderingContext2D,
  goal: FlagGoal,
  time: number
): void {
  ctx.save();
  ctx.translate(goal.x, goal.y);

  // Dark obsidian cupcake pedestal
  ctx.fillStyle = '#311042';
  ctx.strokeStyle = '#67e8f9';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-24, -22, 48, 22, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#a21caf';
  ctx.beginPath();
  ctx.roundRect(-26, -28, 52, 10, 5);
  ctx.fill();
  ctx.stroke();

  // Electric storm candy-cane pole
  ctx.fillStyle = '#1e1b4b';
  ctx.fillRect(-5, -goal.h, 10, goal.h - 26);
  ctx.fillStyle = '#f472b6';
  for (let y = -goal.h + 10; y < -30; y += 18) {
    ctx.fillRect(-5, y, 10, 8);
  }
  ctx.strokeRect(-5, -goal.h, 10, goal.h - 26);

  // Fluttering neon-cyan/magenta victory storm banner with golden star
  const wave = Math.sin(time * 8.4) * 6;
  ctx.save();
  ctx.translate(5, -goal.h + 12);
  ctx.fillStyle = '#7e22ce';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(38, -8 + wave, 76, 4 - wave * 0.5);
  ctx.lineTo(58, 24);
  ctx.lineTo(76, 44 - wave * 0.5);
  ctx.quadraticCurveTo(38, 34 + wave, 0, 44);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 12 : 5;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const sx = 29 + Math.cos(a) * r;
    const sy = 22 + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Spinning storm lollipop finial
  ctx.save();
  ctx.translate(0, -goal.h - 6);
  drawSwirlDisc(ctx, 16, '#22d3ee', '#3b0764', -time * 2.4);
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

function drawSwirlDisc(
  ctx: CanvasRenderingContext2D,
  radius: number,
  primary: string,
  secondary: string,
  spinAngle: number
): void {
  ctx.save();
  ctx.rotate(spinAngle);

  // Base cream/white candy disc
  ctx.fillStyle = secondary;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();

  // Alternating curved candy swirl wedges
  ctx.fillStyle = primary;
  const blades = 6;
  for (let i = 0; i < blades; i++) {
    const a0 = (i * Math.PI * 2) / blades;
    const aMid = a0 + 0.34;
    const a1 = a0 + Math.PI / blades;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(
      Math.cos(aMid) * radius * 0.62,
      Math.sin(aMid) * radius * 0.62,
      Math.cos(a0) * radius,
      Math.sin(a0) * radius
    );
    ctx.arc(0, 0, radius, a0, a1);
    ctx.quadraticCurveTo(
      Math.cos(a1 + 0.22) * radius * 0.56,
      Math.sin(a1 + 0.22) * radius * 0.56,
      0,
      0
    );
    ctx.closePath();
    ctx.fill();
  }

  // Glossy upper-left highlight
  ctx.rotate(-spinAngle);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.beginPath();
  ctx.ellipse(-radius * 0.28, -radius * 0.32, radius * 0.34, radius * 0.16, -0.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Dreamy pastel pink cotton-candy cloud sky & parallax world backdrop for Level 2.
 */
export function drawCandySkyAndParallax(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  camX: number,
  time: number
): void {
  // 1. Soft strawberry-milk -> peach-blossom -> warm cream sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#f4a8d2');
  sky.addColorStop(0.38, '#fbc8e0');
  sky.addColorStop(0.72, '#fde2ec');
  sky.addColorStop(1, '#fff3e8');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // 2. Dreamy pastel sun & shimmering cotton-candy rays
  const sunX = width * 0.76 - camX * 0.02;
  const sunY = height * 0.22;
  ctx.save();
  for (let i = 0; i < 4; i++) {
    const bx = sunX - 240 + i * 115;
    const pulse = 0.7 + 0.3 * Math.sin(time * 0.8 + i * 1.4);
    ctx.fillStyle = `rgba(255, 245, 250, ${0.14 * pulse})`;
    ctx.beginPath();
    ctx.moveTo(bx, 0);
    ctx.lineTo(bx + 76, 0);
    ctx.lineTo(bx - 120, height);
    ctx.lineTo(bx - 210, height);
    ctx.closePath();
    ctx.fill();
  }
  const halo = ctx.createRadialGradient(sunX, sunY, 16, sunX, sunY, 195);
  halo.addColorStop(0, 'rgba(255, 252, 232, 0.96)');
  halo.addColorStop(0.34, 'rgba(255, 224, 236, 0.5)');
  halo.addColorStop(0.72, 'rgba(255, 198, 222, 0.16)');
  halo.addColorStop(1, 'rgba(255, 198, 222, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 195, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff9d6';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 3. Soft pastel rainbow arc far behind the clouds
  ctx.save();
  ctx.globalAlpha = 0.24;
  const rainbowX = width * 0.32 - camX * 0.03;
  const rainbowY = height * 0.88;
  const bands = ['#ff85b3', '#ffb385', '#ffe885', '#99e6b3', '#99d6ff', '#c299ff'];
  for (let i = 0; i < bands.length; i++) {
    ctx.strokeStyle = bands[i];
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.arc(rainbowX, rainbowY, 340 - i * 13, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
  }
  ctx.restore();

  // 4. High drifting fluffy pink & cream clouds
  const cloudWrap = width + 440;
  for (let i = 0; i < 7; i++) {
    const rawX = i * 260 + time * (8 + (i % 3) * 3) - camX * (0.06 + (i % 2) * 0.03);
    const cx = (((rawX % cloudWrap) + cloudWrap) % cloudWrap) - 220;
    const cy = 72 + (i % 3) * 56 + Math.sin(time * 0.7 + i) * 5;
    const sc = 0.85 + (i % 3) * 0.25;
    drawPuffyCloudShape(
      ctx,
      cx,
      cy,
      sc,
      i % 2 === 0 ? 'rgba(255, 240, 246, 0.92)' : 'rgba(255, 214, 232, 0.86)',
      i % 2 === 0 ? 'rgba(244, 178, 208, 0.42)' : 'rgba(232, 148, 188, 0.36)',
      'rgba(255, 255, 255, 0.65)'
    );
  }

  // 5. Distant pastel candy-castle silhouette peeking above pink clouds
  const castleSpacing = 760;
  const castleScroll = camX * 0.1;
  const cStart = Math.floor(castleScroll / castleSpacing) - 1;
  const cEnd = cStart + Math.ceil(width / castleSpacing) + 2;
  const cBase = height - 165;
  for (let i = cStart; i <= cEnd; i++) {
    const cx = i * castleSpacing - castleScroll + 260;
    ctx.save();
    ctx.globalAlpha = 0.65;
    // Soft pastel keep
    ctx.fillStyle = '#f8c8de';
    ctx.fillRect(cx - 56, cBase - 95, 112, 130);
    // Side ice-cream cone turrets
    for (const [tx, tw, th, roof] of [
      [cx - 52, 34, 142, '#c084fc'],
      [cx, 44, 195, '#f472b6'],
      [cx + 52, 34, 142, '#7dd3fc'],
    ] as const) {
      ctx.fillStyle = '#fce7f3';
      ctx.fillRect(tx - tw / 2, cBase - th, tw, th + 20);
      ctx.fillStyle = roof;
      ctx.beginPath();
      ctx.moveTo(tx - tw / 2 - 7, cBase - th + 2);
      ctx.lineTo(tx, cBase - th - 48);
      ctx.lineTo(tx + tw / 2 + 7, cBase - th + 2);
      ctx.closePath();
      ctx.fill();
      // Little waving ribbon
      const wv = Math.sin(time * 4 + tx) * 3;
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(tx, cBase - th - 48);
      ctx.lineTo(tx, cBase - th - 66);
      ctx.lineTo(tx + 18, cBase - th - 60 + wv);
      ctx.lineTo(tx, cBase - th - 54);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // 6. Far rolling cotton-candy cloud bank (lavender-pink)
  const drawCloudBank = (
    scroll: number,
    baseY: number,
    puffR: number,
    step: number,
    fill: string,
    rim: string
  ) => {
    const start = Math.floor(scroll / step) - 2;
    const end = start + Math.ceil(width / step) + 4;
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(-40, height + 20);
    for (let i = start; i <= end; i++) {
      const px = i * step - scroll;
      const lift = Math.abs(Math.sin(i * 1.37)) * 34;
      ctx.arc(px, baseY - lift, puffR + (Math.abs(i * 19) % 14), Math.PI, Math.PI * 2);
    }
    ctx.lineTo(width + 40, height + 20);
    ctx.closePath();
    ctx.fill();

    // Soft top highlight puffs
    ctx.fillStyle = rim;
    for (let i = start; i <= end; i++) {
      if (Math.abs(i) % 2 !== 0) continue;
      const px = i * step - scroll;
      const lift = Math.abs(Math.sin(i * 1.37)) * 34;
      ctx.beginPath();
      ctx.ellipse(px - 8, baseY - lift - puffR * 0.62, puffR * 0.42, puffR * 0.16, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  drawCloudBank(camX * 0.14, height - 150, 56, 78, '#f0b8dc', 'rgba(255, 240, 250, 0.42)');

  // 7. Distant giant parallax lollipops peeking from the mid cloud ridge
  const lolliSpacing = 190;
  const lolliScroll = camX * 0.22;
  const lStart = Math.floor(lolliScroll / lolliSpacing) - 1;
  const lEnd = lStart + Math.ceil(width / lolliSpacing) + 3;
  const lolliPals = [
    ['#f472b6', '#fff1f2'],
    ['#a78bfa', '#f5f3ff'],
    ['#34d399', '#ecfdf5'],
    ['#fbbf24', '#fffbeb'],
    ['#38bdf8', '#f0f9ff'],
  ] as const;
  for (let i = lStart; i <= lEnd; i++) {
    const hash = Math.abs(Math.sin(i * 51.7) * 9123.3) % 1;
    const lx = i * lolliSpacing - lolliScroll + (hash - 0.5) * 44;
    const ly = height - 122 - hash * 48;
    const lr = 24 + (Math.abs(i * 17) % 12);
    const pal = lolliPals[Math.abs(i) % lolliPals.length];
    ctx.save();
    ctx.globalAlpha = 0.62;
    ctx.fillStyle = '#fff5f8';
    ctx.fillRect(lx - 4, ly, 8, 95);
    ctx.translate(lx, ly);
    drawSwirlDisc(ctx, lr, pal[0], pal[1], time * 0.35 + i);
    ctx.restore();
  }

  // 8. Mid rosy cotton-candy cloud ridge
  drawCloudBank(camX * 0.28, height - 102, 48, 68, '#f9a8cf', 'rgba(255, 245, 250, 0.48)');

  // 9. Near cream-blush cloud bank
  drawCloudBank(camX * 0.42, height - 56, 40, 58, '#fdd0e2', 'rgba(255, 255, 255, 0.55)');

  // 10. Drifting pastel sparkles, sugar dust & tiny sprinkles
  const sprinkleColors = ['#fffaf0', '#f472b6', '#fde047', '#67e8f9', '#c084fc'];
  for (let i = 0; i < 24; i++) {
    const mx =
      (((i * 173 + time * (10 + (i % 4) * 3.5) + Math.sin(time * 0.9 + i) * 18 - camX * 0.34) % (width + 60)) +
        (width + 60)) %
        (width + 60) -
      30;
    const my =
      (((i * 91 + time * (8 + (i % 3) * 3)) % (height * 0.85)) + height * 0.85) % (height * 0.85) + 22;
    const pulse = 0.45 + 0.55 * Math.sin(time * 2.6 + i * 1.7);
    ctx.save();
    ctx.globalAlpha = 0.72 * pulse;
    ctx.fillStyle = sprinkleColors[i % sprinkleColors.length];
    if (i % 3 === 0) {
      // Twinkling 4-point sugar star
      const r = 3.2 + (i % 2) * 1.5;
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const rr = k % 2 === 0 ? r : r * 0.35;
        const a = (k * Math.PI) / 4;
        if (k === 0) ctx.moveTo(mx + Math.cos(a) * rr, my + Math.sin(a) * rr);
        else ctx.lineTo(mx + Math.cos(a) * rr, my + Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
    } else {
      // Tiny tilted rainbow sprinkle
      ctx.translate(mx, my);
      ctx.rotate(time * 0.8 + i);
      ctx.beginPath();
      ctx.roundRect(-4.5, -1.8, 9, 3.6, 1.8);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function drawCandyDecor(ctx: CanvasRenderingContext2D, d: PropDecor, time: number): boolean {
  if (
    d.kind !== 'cotton_tree' &&
    d.kind !== 'lollipop' &&
    d.kind !== 'candy_cane' &&
    d.kind !== 'macaron' &&
    d.kind !== 'gummy_bush' &&
    d.kind !== 'candy_sign' &&
    d.kind !== 'sugar_flower' &&
    d.kind !== 'cupcake' &&
    d.kind !== 'storm_tree' &&
    d.kind !== 'dark_lollipop' &&
    d.kind !== 'licorice_cane' &&
    d.kind !== 'dark_macaron' &&
    d.kind !== 'storm_bush' &&
    d.kind !== 'storm_sign' &&
    d.kind !== 'dark_cupcake'
  ) {
    return false;
  }

  const sway = Math.sin(time * 2.0 + d.x * 0.025) * 2.4;

  if (d.kind === 'cotton_tree') {
    // Ground contact shadow
    ctx.fillStyle = 'rgba(131, 24, 67, 0.16)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 26, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Striped paper cotton-candy cone stick
    ctx.fillStyle = '#fff5f8';
    ctx.strokeStyle = '#6b2147';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-7, 0);
    ctx.lineTo(-4, -76);
    ctx.lineTo(4, -76);
    ctx.lineTo(7, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f9a8d4';
    ctx.fillRect(-5.5, -52, 11, 7);
    ctx.fillRect(-6, -28, 12, 7);

    // Giant fluffy swirled cotton-candy crown
    ctx.translate(sway * 0.65, 0);
    const pal =
      d.variant % 3 === 0
        ? { main: '#ff8ec7', light: '#ffcce6', dark: '#ec4899' }
        : d.variant % 3 === 1
          ? { main: '#c4b5fd', light: '#ede9fe', dark: '#8b5cf6' }
          : { main: '#7dd3fc', light: '#e0f2fe', dark: '#38bdf8' };

    const puffs = [
      { cx: 0, cy: -98, r: 34 },
      { cx: -22, cy: -80, r: 24 },
      { cx: 22, cy: -80, r: 24 },
      { cx: -12, cy: -116, r: 19 },
      { cx: 14, cy: -110, r: 18 },
    ];
    ctx.fillStyle = '#6b2147';
    for (const p of puffs) {
      ctx.beginPath();
      ctx.arc(p.cx, p.cy, p.r + 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = pal.main;
    for (const p of puffs) {
      ctx.beginPath();
      ctx.arc(p.cx, p.cy, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = pal.light;
    ctx.beginPath();
    ctx.ellipse(-10, -110, 18, 11, -0.35, 0, Math.PI * 2);
    ctx.ellipse(14, -92, 12, 8, 0.25, 0, Math.PI * 2);
    ctx.fill();
    // Little twinkling sugar sparkle
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-14, -116, 3.2, 0, Math.PI * 2);
    ctx.arc(16, -98, 2.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (d.kind === 'lollipop') {
    ctx.fillStyle = 'rgba(131, 24, 67, 0.14)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 14, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff9fb';
    ctx.strokeStyle = '#6b2147';
    ctx.lineWidth = 2.2;
    ctx.fillRect(-4, -74, 8, 74);
    ctx.strokeRect(-4, -74, 8, 74);

    ctx.translate(sway * 0.4, -78);
    const pal =
      d.variant % 3 === 0
        ? ['#f43f8e', '#fff5f8']
        : d.variant % 3 === 1
          ? ['#34d399', '#fffdf0']
          : ['#a855f7', '#fdf4ff'];
    drawSwirlDisc(ctx, 27, pal[0], pal[1], time * 0.5 + d.x * 0.01);
    ctx.strokeStyle = '#6b2147';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, 27, 0, Math.PI * 2);
    ctx.stroke();

    // Cute bow tie under lollipop head
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(0, 26);
    ctx.lineTo(-10, 21);
    ctx.lineTo(-9, 31);
    ctx.closePath();
    ctx.moveTo(0, 26);
    ctx.lineTo(10, 21);
    ctx.lineTo(9, 31);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (d.kind === 'candy_cane') {
    ctx.save();
    ctx.strokeStyle = '#6b2147';
    ctx.lineWidth = 17;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.lineTo(-12, -62);
    ctx.arc(4, -62, 16, Math.PI, 0, false);
    ctx.stroke();

    ctx.strokeStyle = '#fff5f8';
    ctx.lineWidth = 12;
    ctx.stroke();

    ctx.setLineDash([8, 10]);
    ctx.strokeStyle = d.variant % 2 === 0 ? '#f43f8e' : '#ec4899';
    ctx.lineWidth = 12;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  } else if (d.kind === 'macaron') {
    const tiers = [
      { y: -12, fill: '#f9a8d4', cream: '#fff7ed' },
      { y: -32, fill: '#6ee7b7', cream: '#fffbeb' },
      { y: -52, fill: '#fde047', cream: '#fff1f2' },
    ];
    for (let i = 0; i < (d.variant % 2 === 0 ? 3 : 2); i++) {
      const tr = tiers[i];
      ctx.fillStyle = tr.fill;
      ctx.strokeStyle = '#6b2147';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-22 + i * 2, tr.y - 7, 44 - i * 4, 8, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = tr.cream;
      ctx.fillRect(-19 + i * 2, tr.y + 1, 38 - i * 4, 4);
      ctx.fillStyle = tr.fill;
      ctx.beginPath();
      ctx.roundRect(-22 + i * 2, tr.y + 4, 44 - i * 4, 8, 4);
      ctx.fill();
      ctx.stroke();
    }
  } else if (d.kind === 'gummy_bush') {
    const drops = [
      { x: -16, y: -14, r: 15, c: '#fb7185' },
      { x: 16, y: -13, r: 14, c: '#c084fc' },
      { x: 0, y: -22, r: 18, c: '#f472b6' },
    ];
    ctx.fillStyle = '#6b2147';
    for (const dr of drops) {
      ctx.beginPath();
      ctx.arc(dr.x, dr.y, dr.r + 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const dr of drops) {
      ctx.fillStyle = dr.c;
      ctx.beginPath();
      ctx.arc(dr.x, dr.y, dr.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
      ctx.beginPath();
      ctx.ellipse(dr.x - dr.r * 0.32, dr.y - dr.r * 0.36, dr.r * 0.34, dr.r * 0.18, -0.45, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (d.kind === 'sugar_flower') {
    const petalColors = ['#ff8ec7', '#c4b5fd', '#7dd3fc', '#fde047'];
    const col = petalColors[d.variant % petalColors.length];
    for (let i = -1; i <= 1; i++) {
      const fx = i * 11;
      const fh = 18 + (i === 0 ? 7 : 0);
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(fx, 0);
      ctx.quadraticCurveTo(fx + sway * 0.5, -fh * 0.5, fx + sway, -fh);
      ctx.stroke();
      ctx.fillStyle = col;
      for (let k = 0; k < 5; k++) {
        const a = (k * Math.PI * 2) / 5;
        ctx.beginPath();
        ctx.arc(fx + sway + Math.cos(a) * 3.8, -fh + Math.sin(a) * 3.8, 2.7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fff9c4';
      ctx.beginPath();
      ctx.arc(fx + sway, -fh, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (d.kind === 'candy_sign') {
    ctx.fillStyle = '#fff5f8';
    ctx.strokeStyle = '#6b2147';
    ctx.lineWidth = 2.2;
    ctx.fillRect(-4, -40, 8, 40);
    ctx.strokeRect(-4, -40, 8, 40);
    ctx.fillStyle = '#f9a8d4';
    ctx.beginPath();
    ctx.moveTo(-20, -54);
    ctx.lineTo(14, -54);
    ctx.lineTo(26, -44);
    ctx.lineTo(14, -34);
    ctx.lineTo(-20, -34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#fff5f8';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, -44);
    ctx.lineTo(11, -44);
    ctx.moveTo(6, -49);
    ctx.lineTo(11, -44);
    ctx.lineTo(6, -39);
    ctx.stroke();
  } else if (d.kind === 'cupcake') {
    // Contact shadow
    ctx.fillStyle = 'rgba(131, 24, 67, 0.16)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 26, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ribbed pastel wrapper cup
    ctx.fillStyle = '#fda4af';
    ctx.strokeStyle = '#6b2147';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-18, 0);
    ctx.lineTo(-24, -26);
    ctx.lineTo(24, -26);
    ctx.lineTo(18, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(131, 24, 67, 0.25)';
    ctx.lineWidth = 1.6;
    for (const rx of [-10, 0, 10]) {
      ctx.beginPath();
      ctx.moveTo(rx * 0.85, 0);
      ctx.lineTo(rx * 1.15, -26);
      ctx.stroke();
    }

    // Swirled whipped frosting dome
    ctx.fillStyle = '#fff5f8';
    ctx.strokeStyle = '#6b2147';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, -28, 28, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fbcfe8';
    ctx.beginPath();
    ctx.ellipse(0, -39, 21, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff5f8';
    ctx.beginPath();
    ctx.ellipse(0, -49, 12, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Bright red cherry on top
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.arc(0, -59, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.arc(-2.5, -61.5, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (d.kind === 'storm_tree') {
    // Ground contact shadow
    ctx.fillStyle = 'rgba(6, 3, 18, 0.36)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 28, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Twisted black-licorice trunk with neon-magenta rim
    ctx.fillStyle = '#1e132c';
    ctx.strokeStyle = '#6b21a8';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.quadraticCurveTo(-5, -40, -10, -78);
    ctx.lineTo(2, -78);
    ctx.quadraticCurveTo(6, -38, 8, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#c026d3';
    ctx.fillRect(-6, -54, 10, 4.5);
    ctx.fillRect(-6, -28, 11, 4.5);

    // Brooding storm cotton-candy canopy with crackling electric rim
    ctx.translate(sway * 1.15, 0);
    const pal =
      d.variant % 3 === 0
        ? { main: '#2e1065', rim: '#c026d3', glow: '#22d3ee' }
        : d.variant % 3 === 1
          ? { main: '#1e1b4b', rim: '#ec4899', glow: '#f472b6' }
          : { main: '#311042', rim: '#38bdf8', glow: '#67e8f9' };

    const puffs = [
      { cx: 0, cy: -98, r: 35 },
      { cx: -24, cy: -80, r: 24 },
      { cx: 24, cy: -80, r: 24 },
      { cx: -12, cy: -116, r: 19 },
      { cx: 14, cy: -110, r: 18 },
    ];
    ctx.fillStyle = pal.rim;
    for (const p of puffs) {
      ctx.beginPath();
      ctx.arc(p.cx, p.cy, p.r + 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = pal.main;
    for (const p of puffs) {
      ctx.beginPath();
      ctx.arc(p.cx, p.cy, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Electric spark flash inside thundercloud crown
    const pulse = 0.45 + 0.55 * Math.sin(time * 5.2 + d.x * 0.04);
    ctx.strokeStyle = pal.glow;
    ctx.globalAlpha = pulse;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6, -110);
    ctx.lineTo(2, -96);
    ctx.lineTo(-4, -93);
    ctx.lineTo(5, -76);
    ctx.stroke();
    ctx.globalAlpha = 1;
  } else if (d.kind === 'dark_lollipop') {
    ctx.fillStyle = 'rgba(6, 3, 18, 0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 15, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#312e81';
    ctx.strokeStyle = '#9333ea';
    ctx.lineWidth = 2.2;
    ctx.fillRect(-3.8, -68, 7.6, 68);
    ctx.strokeRect(-3.8, -68, 7.6, 68);

    ctx.save();
    ctx.translate(sway * 0.9, -86);
    const c1 = d.variant % 2 === 0 ? '#be123c' : '#6d28d9';
    const c2 = d.variant % 2 === 0 ? '#22d3ee' : '#f472b6';
    drawSwirlDisc(ctx, 25, c1, c2, -time * 0.9 + d.variant);
    ctx.strokeStyle = '#f5d0fe';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, 25, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (d.kind === 'licorice_cane') {
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-2, 0);
    ctx.lineTo(-2, -62);
    ctx.arc(14, -62, 16, Math.PI, Math.PI * 1.92, false);
    ctx.stroke();

    ctx.strokeStyle = '#0f071f';
    ctx.lineWidth = 9.5;
    ctx.beginPath();
    ctx.moveTo(-2, 0);
    ctx.lineTo(-2, -62);
    ctx.arc(14, -62, 16, Math.PI, Math.PI * 1.92, false);
    ctx.stroke();

    ctx.strokeStyle = '#ec4899';
    ctx.lineWidth = 3.5;
    ctx.setLineDash([7, 9]);
    ctx.beginPath();
    ctx.moveTo(-2, -4);
    ctx.lineTo(-2, -62);
    ctx.arc(14, -62, 16, Math.PI, Math.PI * 1.92, false);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (d.kind === 'dark_macaron') {
    ctx.fillStyle = 'rgba(6, 3, 18, 0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 24, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    const shell = d.variant % 2 === 0 ? '#4c1d95' : '#831843';
    const cream = d.variant % 2 === 0 ? '#22d3ee' : '#f472b6';
    ctx.fillStyle = shell;
    ctx.strokeStyle = '#f5d0fe';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-22, -11, 44, 11, 5.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = cream;
    ctx.fillRect(-20, -17, 40, 7);
    ctx.fillStyle = shell;
    ctx.beginPath();
    ctx.roundRect(-22, -29, 44, 13, [8, 8, 5, 5]);
    ctx.fill();
    ctx.stroke();
  } else if (d.kind === 'storm_bush') {
    const puffs = [
      { cx: -18, cy: -13, r: 15 },
      { cx: 0, cy: -22, r: 21 },
      { cx: 18, cy: -13, r: 15 },
    ];
    ctx.fillStyle = '#0f071f';
    ctx.strokeStyle = '#c026d3';
    ctx.lineWidth = 2.2;
    for (const p of puffs) {
      ctx.beginPath();
      ctx.arc(p.cx, p.cy, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#22d3ee';
    for (const [bx, by] of [
      [-9, -18],
      [8, -14],
      [-2, -27],
    ]) {
      ctx.beginPath();
      ctx.arc(bx, by, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (d.kind === 'storm_sign') {
    ctx.fillStyle = '#1e1b4b';
    ctx.strokeStyle = '#c026d3';
    ctx.lineWidth = 2.2;
    ctx.fillRect(-4, -38, 8, 38);
    ctx.strokeRect(-4, -38, 8, 38);

    ctx.beginPath();
    ctx.moveTo(-20, -52);
    ctx.lineTo(15, -52);
    ctx.lineTo(26, -42);
    ctx.lineTo(15, -32);
    ctx.lineTo(-20, -32);
    ctx.closePath();
    ctx.fillStyle = '#4c1d95';
    ctx.fill();
    ctx.stroke();

    // Glowing cyan warning arrow
    ctx.strokeStyle = '#67e8f9';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-10, -42);
    ctx.lineTo(11, -42);
    ctx.moveTo(6, -46);
    ctx.lineTo(11, -42);
    ctx.lineTo(6, -38);
    ctx.stroke();
  } else if (d.kind === 'dark_cupcake') {
    // Charcoal-plum wrapper
    ctx.fillStyle = '#311042';
    ctx.strokeStyle = '#f472b6';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-18, 0);
    ctx.lineTo(-24, -26);
    ctx.lineTo(24, -26);
    ctx.lineTo(18, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Electric blackberry-magenta frosting
    ctx.fillStyle = '#4c1d95';
    ctx.strokeStyle = '#67e8f9';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, -28, 28, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#a21caf';
    ctx.beginPath();
    ctx.ellipse(0, -39, 21, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.arc(0, -52, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  return true;
}

export function drawCandyEnemy(ctx: CanvasRenderingContext2D, e: Enemy, time: number): boolean {
  if (
    e.kind !== 'gummy_bear' &&
    e.kind !== 'candy_puff' &&
    e.kind !== 'lollipop_hopper' &&
    e.kind !== 'dark_gummy_bear' &&
    e.kind !== 'storm_puff' &&
    e.kind !== 'licorice_hopper'
  ) {
    return false;
  }
  const flash = e.hitFlash > 0;

  if (e.kind === 'gummy_bear') {
    const waddle = Math.sin(e.phase) * 2.5;
    const squish = Math.sin(e.phase * 1.4) * 0.06;
    const isBerry = e.phase >= 0 && e.id.length % 2 === 0;
    const main = flash ? '#ffffff' : isBerry ? '#fb7185' : '#c084fc';
    const light = flash ? '#ffffff' : isBerry ? '#fecdd3' : '#f3e8ff';
    const rim = '#581c47';

    ctx.save();
    ctx.scale(1 + squish, 1 - squish);

    // Chubby gummy feet
    ctx.fillStyle = main;
    ctx.strokeStyle = rim;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(-9, -4 + waddle * 0.5, 6.5, 4.5, 0, 0, Math.PI * 2);
    ctx.ellipse(9, -4 - waddle * 0.5, 6.5, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Round jelly ears
    for (const ex of [-10, 10]) {
      ctx.beginPath();
      ctx.arc(ex, -34, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Translucent glossy gummy bear torso/head
    ctx.beginPath();
    ctx.ellipse(0, -18, 17, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Soft glowing gummy jelly specular sheen
    ctx.fillStyle = light;
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.ellipse(-6, -24, 5.5, 3.2, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Cute gummy snout & mischievous brow eyes
    ctx.fillStyle = '#fff5f8';
    ctx.beginPath();
    ctx.ellipse(6, -15, 6.5, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4a1236';
    ctx.beginPath();
    ctx.arc(3, -21, 2.5, 0, Math.PI * 2);
    ctx.arc(11, -21, 2.5, 0, Math.PI * 2);
    ctx.arc(8, -16, 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (e.kind === 'candy_puff') {
    const bob = Math.sin(time * 4.5 + e.phase) * 2.5;
    ctx.save();
    ctx.translate(0, -18 + bob);

    // Tiny flapping candy wings
    const flap = Math.sin(time * 14 + e.phase) * 0.35;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      ctx.rotate(flap);
      ctx.fillStyle = '#fff5f8';
      ctx.strokeStyle = '#6b2147';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(18, -2, 9, 5.5, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Fluffy pink cotton-candy puff body
    ctx.fillStyle = flash ? '#ffffff' : '#ff8ec7';
    ctx.strokeStyle = '#6b2147';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(-10, 2, 12, 0, Math.PI * 2);
    ctx.arc(10, 2, 12, 0, Math.PI * 2);
    ctx.arc(0, -6, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Soft pastel highlight
    ctx.fillStyle = '#ffd6eb';
    ctx.beginPath();
    ctx.ellipse(-4, -12, 8, 4.5, -0.3, 0, Math.PI * 2);
    ctx.fill();

    // Rosy cheeks & wide eyes
    ctx.fillStyle = '#f43f8e';
    ctx.beginPath();
    ctx.ellipse(-3, 2, 3.2, 1.9, 0, 0, Math.PI * 2);
    ctx.ellipse(12, 2, 3.2, 1.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3b0724';
    ctx.beginPath();
    ctx.arc(1, -2, 2.6, 0, Math.PI * 2);
    ctx.arc(9, -2, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(1.8, -3, 1.0, 0, Math.PI * 2);
    ctx.arc(9.8, -3, 1.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (e.kind === 'lollipop_hopper') {
    const crouch = e.telegraphTimer > 0 ? e.telegraphTimer * 0.24 : 0;
    ctx.save();
    ctx.scale(1 + crouch, 1 - crouch);

    // Little mint sneakers
    ctx.fillStyle = '#34d399';
    ctx.strokeStyle = '#581c47';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-7, -3, 6, 3.6, 0, 0, Math.PI * 2);
    ctx.ellipse(7, -3, 6, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Short stick legs
    ctx.fillStyle = '#fff5f8';
    ctx.fillRect(-3, -18, 6, 15);
    ctx.strokeRect(-3, -18, 6, 15);

    // Big spinning swirl lollipop head
    ctx.save();
    ctx.translate(0, -28);
    drawSwirlDisc(
      ctx,
      19,
      flash ? '#ffffff' : '#ec4899',
      flash ? '#ffffff' : '#fff5f8',
      time * 2.2 + e.phase
    );
    ctx.strokeStyle = '#581c47';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, 19, 0, Math.PI * 2);
    ctx.stroke();

    // Expressive eyes
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#581c47';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(2, -2, 4.4, 0, Math.PI * 2);
    ctx.arc(11, -2, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2e0922';
    ctx.beginPath();
    ctx.arc(3.2, -2, 1.9, 0, Math.PI * 2);
    ctx.arc(12.2, -2, 1.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  } else if (e.kind === 'dark_gummy_bear') {
    const waddle = Math.sin(e.phase) * 3.2;
    const squish = Math.sin(e.phase * 1.6) * 0.08;
    const main = flash ? '#ffffff' : '#3b0764';
    const rim = flash ? '#ffffff' : '#f472b6';

    ctx.save();
    ctx.scale(1 + squish, 1 - squish);

    // Subtle menacing aura rim
    ctx.fillStyle = 'rgba(236, 72, 153, 0.24)';
    ctx.beginPath();
    ctx.ellipse(0, -19, 23, 21, 0, 0, Math.PI * 2);
    ctx.fill();

    // Heavy stomping gummy feet
    ctx.fillStyle = main;
    ctx.strokeStyle = rim;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(-9, -4 + waddle * 0.6, 7, 4.8, 0, 0, Math.PI * 2);
    ctx.ellipse(9, -4 - waddle * 0.6, 7, 4.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Jagged devilish gummy ears
    for (const ex of [-10, 10]) {
      ctx.beginPath();
      ctx.arc(ex, -35, 6.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Dark obsidian-berry body
    ctx.beginPath();
    ctx.ellipse(0, -19, 18, 17.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Angry glowing crimson eyes & furious brows
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.arc(3, -22, 3.1, 0, Math.PI * 2);
    ctx.arc(11.5, -22, 3.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(3.8, -22, 1.3, 0, Math.PI * 2);
    ctx.arc(12.3, -22, 1.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#fda4af';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-1, -28);
    ctx.lineTo(6.5, -25);
    ctx.moveTo(15, -28);
    ctx.lineTo(8.5, -25);
    ctx.stroke();

    // Snarling jagged grin
    ctx.strokeStyle = '#f5d0fe';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(1, -13);
    ctx.lineTo(4.5, -10.5);
    ctx.lineTo(8, -13.5);
    ctx.lineTo(11.5, -10.5);
    ctx.lineTo(15, -13);
    ctx.stroke();
    ctx.restore();
  } else if (e.kind === 'storm_puff') {
    const bob = Math.sin(time * 6.4 + e.phase) * 3.2;
    ctx.save();
    ctx.translate(0, -18 + bob);

    // Jagged electric storm wings
    const flap = Math.sin(time * 18 + e.phase) * 0.42;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      ctx.rotate(flap);
      ctx.fillStyle = '#312e81';
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(14, -4);
      ctx.lineTo(29, -11);
      ctx.lineTo(25, 0);
      ctx.lineTo(30, 5);
      ctx.lineTo(14, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Thundercloud body with bright cyan rim for high contrast against storm sky
    ctx.fillStyle = flash ? '#ffffff' : '#1e1b4b';
    ctx.strokeStyle = flash ? '#ffffff' : '#67e8f9';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(-11, 2, 12.5, 0, Math.PI * 2);
    ctx.arc(11, 2, 12.5, 0, Math.PI * 2);
    ctx.arc(0, -6, 15.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing angry cyan-red eyes
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.arc(0.5, -2.5, 3.0, 0, Math.PI * 2);
    ctx.arc(10.5, -2.5, 3.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.moveTo(-4, -8);
    ctx.lineTo(4, -5);
    ctx.moveTo(14.5, -8);
    ctx.lineTo(7, -5);
    ctx.stroke();

    // Crackling mini spark beneath cloud
    const spark = Math.sin(time * 16 + e.phase) > -0.2;
    if (spark) {
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(-2, 11);
      ctx.lineTo(3, 18);
      ctx.lineTo(-2, 20);
      ctx.lineTo(4, 27);
      ctx.stroke();
    }
    ctx.restore();
  } else if (e.kind === 'licorice_hopper') {
    const crouch = e.telegraphTimer > 0 ? e.telegraphTimer * 0.28 : 0;
    ctx.save();
    ctx.scale(1 + crouch, 1 - crouch);

    // Neon-magenta danger telegraph glow ring
    if (e.telegraphTimer > 0) {
      ctx.fillStyle = `rgba(244, 63, 94, ${0.42 * e.telegraphTimer})`;
      ctx.beginPath();
      ctx.ellipse(0, -4, 24, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Spiky licorice boots
    ctx.fillStyle = '#22d3ee';
    ctx.strokeStyle = '#0f071f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-7, -3.5, 6.5, 4, 0, 0, Math.PI * 2);
    ctx.ellipse(7, -3.5, 6.5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Licorice stem
    ctx.fillStyle = '#1e132c';
    ctx.strokeStyle = '#f472b6';
    ctx.lineWidth = 2;
    ctx.fillRect(-3.5, -19, 7, 16);
    ctx.strokeRect(-3.5, -19, 7, 16);

    // Dark-spinning storm lollipop head
    ctx.save();
    ctx.translate(0, -29);
    drawSwirlDisc(
      ctx,
      19.5,
      flash ? '#ffffff' : '#be123c',
      flash ? '#ffffff' : '#1e1b4b',
      -time * 3.8 + e.phase
    );
    ctx.strokeStyle = '#67e8f9';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, 19.5, 0, Math.PI * 2);
    ctx.stroke();

    // Fierce glowing yellow-red eyes
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#0f071f';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(1.5, -1.5, 4.4, 0, Math.PI * 2);
    ctx.arc(11.5, -1.5, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#9f1239';
    ctx.beginPath();
    ctx.arc(3, -1.5, 2.0, 0, Math.PI * 2);
    ctx.arc(13, -1.5, 2.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fda4af';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-3.5, -8.5);
    ctx.lineTo(5, -5.5);
    ctx.moveTo(16, -8.5);
    ctx.lineTo(8, -5.5);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  return true;
}

export function drawCandyMovingPlatform(ctx: CanvasRenderingContext2D, p: MovingPlatform): void {
  ctx.save();
  ctx.translate(p.x, p.y);

  // Soft pastel drop shadow
  ctx.fillStyle = 'rgba(131, 24, 67, 0.16)';
  ctx.beginPath();
  ctx.roundRect(2, 7, p.w, p.h, 12);
  ctx.fill();

  // Fluffy pink cotton-candy cloud underside puffs
  ctx.fillStyle = '#fbcfe8';
  ctx.strokeStyle = '#6b2147';
  ctx.lineWidth = 2.2;
  const puffCount = Math.max(3, Math.round(p.w / 28));
  for (let i = 0; i < puffCount; i++) {
    const px = 14 + (i / Math.max(1, puffCount - 1)) * (p.w - 28);
    ctx.beginPath();
    ctx.arc(px, p.h - 4, 11, 0, Math.PI);
    ctx.fill();
  }

  // Main cloud wafer bar
  const grad = ctx.createLinearGradient(0, 0, 0, p.h);
  grad.addColorStop(0, '#fff5f8');
  grad.addColorStop(0.55, '#f9a8d4');
  grad.addColorStop(1, '#f472b6');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(0, 0, p.w, p.h, 12);
  ctx.fill();
  ctx.stroke();

  // Colorful sugar sprinkle dots
  const dotColors = ['#fde047', '#67e8f9', '#6ee7b7', '#c084fc'];
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = dotColors[i % dotColors.length];
    ctx.beginPath();
    ctx.roundRect(14 + (i / 3) * (p.w - 36), p.h * 0.44, 8, 3.2, 1.6);
    ctx.fill();
  }

  ctx.restore();
}

export function drawCandyCheckpoint(
  ctx: CanvasRenderingContext2D,
  cp: Checkpoint,
  time: number
): void {
  ctx.save();
  ctx.translate(cp.x, cp.y);

  // Candy-cane striped pole
  ctx.fillStyle = '#fff5f8';
  ctx.strokeStyle = '#6b2147';
  ctx.lineWidth = 2.2;
  ctx.fillRect(-4, -84, 8, 84);
  ctx.fillStyle = '#f472b6';
  for (let y = -76; y < -4; y += 14) {
    ctx.fillRect(-4, y, 8, 6);
  }
  ctx.strokeRect(-4, -84, 8, 84);

  // Pastel pennant
  const wave = Math.sin(time * 5.2) * 3.5;
  ctx.fillStyle = cp.activated ? '#34d399' : '#fbcfe8';
  ctx.beginPath();
  ctx.moveTo(4, -80);
  ctx.lineTo(44, -67 + wave);
  ctx.lineTo(4, -52);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Lollipop finial orb
  ctx.fillStyle = cp.activated ? '#fde047' : '#f9a8d4';
  ctx.beginPath();
  ctx.arc(0, -86, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawCandyGoalFlag(
  ctx: CanvasRenderingContext2D,
  goal: FlagGoal,
  time: number
): void {
  ctx.save();
  ctx.translate(goal.x, goal.y);

  // Frosted cupcake pedestal base
  ctx.fillStyle = '#fda4af';
  ctx.strokeStyle = '#6b2147';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-24, -22, 48, 22, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff5f8';
  ctx.beginPath();
  ctx.roundRect(-26, -28, 52, 10, 5);
  ctx.fill();
  ctx.stroke();

  // Peppermint striped flagpole
  ctx.fillStyle = '#fff5f8';
  ctx.fillRect(-5, -goal.h, 10, goal.h - 26);
  ctx.fillStyle = '#ec4899';
  for (let y = -goal.h + 10; y < -30; y += 18) {
    ctx.fillRect(-5, y, 10, 8);
  }
  ctx.strokeRect(-5, -goal.h, 10, goal.h - 26);

  // Fluttering berry-pink finish banner with golden star
  const wave = Math.sin(time * 5.8) * 5;
  ctx.save();
  ctx.translate(5, -goal.h + 12);
  ctx.fillStyle = '#f43f8e';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(36, -8 + wave, 72, 4 - wave * 0.5);
  ctx.lineTo(56, 24);
  ctx.lineTo(72, 44 - wave * 0.5);
  ctx.quadraticCurveTo(36, 34 + wave, 0, 44);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 11.5 : 4.8;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const sx = 28 + Math.cos(a) * r;
    const sy = 22 + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Spinning giant lollipop finial
  ctx.save();
  ctx.translate(0, -goal.h - 6);
  drawSwirlDisc(ctx, 15, '#ec4899', '#fff5f8', time * 1.4);
  ctx.strokeStyle = '#6b2147';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

export function drawCandyStormExitGate(
  ctx: CanvasRenderingContext2D,
  x: number,
  floorY: number,
  time: number,
  openProgress: number
): void {
  const gateH = 215;
  const open = Math.max(0, Math.min(1, openProgress));
  ctx.save();
  ctx.translate(x, floorY);

  // Two twisted black-licorice archway pillars
  for (const px of [-24, 24]) {
    ctx.fillStyle = '#1b0b34';
    ctx.strokeStyle = '#67e8f9';
    ctx.lineWidth = 2.6;
    ctx.fillRect(px - 10, -gateH, 20, gateH);
    ctx.fillStyle = '#a21caf';
    for (let y = -gateH + 14; y < -12; y += 24) {
      ctx.fillRect(px - 10, y, 20, 9);
    }
    ctx.strokeRect(px - 10, -gateH, 20, gateH);

    // Glowing orb finial on each pillar
    const pulse = 0.75 + 0.25 * Math.sin(time * 5.4 + px);
    ctx.fillStyle = open > 0.6 ? '#6ee7b7' : '#f472b6';
    ctx.beginPath();
    ctx.arc(px, -gateH - 12, 12 * (0.94 + pulse * 0.08), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Arch lintel
  ctx.fillStyle = '#2e1065';
  ctx.strokeStyle = '#e879f9';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.roundRect(-38, -gateH - 10, 76, 20, 9);
  ctx.fill();
  ctx.stroke();

  // Crackling neon energy barrier that slides upward & fades when boss is defeated
  if (open < 0.98) {
    const barH = (gateH - 12) * (1 - open);
    ctx.save();
    ctx.globalAlpha = (1 - open) * (0.72 + 0.22 * Math.sin(time * 12));
    const grad = ctx.createLinearGradient(0, -gateH, 0, -gateH + barH);
    grad.addColorStop(0, 'rgba(34, 211, 238, 0.75)');
    grad.addColorStop(0.5, 'rgba(232, 121, 249, 0.72)');
    grad.addColorStop(1, 'rgba(244, 63, 94, 0.8)');
    ctx.fillStyle = grad;
    ctx.fillRect(-14, -gateH + 8, 28, barH);

    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let y = -gateH + 16; y < -gateH + barH; y += 22) {
      const zig = Math.sin(time * 24 + y * 0.2) * 8;
      if (y === -gateH + 16) ctx.moveTo(zig, y);
      else ctx.lineTo(zig, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

export function drawCottonProjectile(
  ctx: CanvasRenderingContext2D,
  p: CottonProjectile,
  time: number
): void {
  const cx = p.x + p.w / 2;
  const cy = p.y + p.h / 2;
  ctx.save();
  ctx.translate(cx, cy);

  // Outer storm-pink crackling glow halo
  const pulse = 0.85 + 0.15 * Math.sin(time * 16 + p.wobblePhase);
  const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, p.w * 0.78 * pulse);
  halo.addColorStop(0, 'rgba(244, 114, 182, 0.75)');
  halo.addColorStop(0.55, 'rgba(168, 85, 247, 0.35)');
  halo.addColorStop(1, 'rgba(34, 211, 238, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, p.w * 0.78 * pulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(p.angle);

  // Fluffy multi-lobe dark cotton-candy puff wad
  ctx.fillStyle = '#d946ef';
  ctx.strokeStyle = '#1e0b36';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(-6, -4, 9.5, 0, Math.PI * 2);
  ctx.arc(6, -3, 8.8, 0, Math.PI * 2);
  ctx.arc(0, 6, 9.4, 0, Math.PI * 2);
  ctx.arc(0, 0, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Inner bright berry-pink fluffy swirls
  ctx.fillStyle = '#f9a8d4';
  ctx.beginPath();
  ctx.arc(-3, -3, 5.8, 0, Math.PI * 2);
  ctx.arc(4, 2, 4.8, 0, Math.PI * 2);
  ctx.fill();

  // Tiny electric-cyan sugar spark speck
  ctx.fillStyle = '#a5f3fc';
  ctx.beginPath();
  ctx.arc(-5, -6, 2.1, 0, Math.PI * 2);
  ctx.arc(5, 5, 1.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawCandyFlyBoss(
  ctx: CanvasRenderingContext2D,
  boss: BossState,
  time: number
): void {
  const cx = boss.x + boss.w / 2;
  const cy = boss.y + boss.h / 2;
  const isTelegraph = boss.phase === 'telegraph';
  const isDash = boss.phase === 'dash';
  const isDefeated = boss.phase === 'defeated';

  // 1. Dash lock-on trajectory line during the 1-second pause telegraph!
  if (isTelegraph && !isDefeated) {
    const dvx = boss.dashTargetVx ?? boss.dir * 660;
    const dvy = boss.dashTargetVy ?? 0;
    const len = Math.max(1, Math.hypot(dvx, dvy));
    const ux = dvx / len;
    const uy = dvy / len;
    const progress = Math.max(0, Math.min(1, 1 - boss.phaseTimer / 1.0));

    ctx.save();
    // Pulsing lock-on laser arrow showing exact dash path
    ctx.strokeStyle = `rgba(251, 113, 133, ${0.42 + progress * 0.5})`;
    ctx.lineWidth = 4 + progress * 3;
    ctx.setLineDash([16, 12]);
    ctx.lineDashOffset = -time * 120;
    ctx.beginPath();
    ctx.moveTo(cx + ux * 44, cy + uy * 44);
    ctx.lineTo(cx + ux * 360, cy + uy * 360);
    ctx.stroke();
    ctx.setLineDash([]);

    // Contracting charge ring around the fly
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 88 - progress * 34, 0, Math.PI * 2);
    ctx.stroke();

    // Glowing red-magenta aura fill
    const aura = ctx.createRadialGradient(cx, cy, 12, cx, cy, 84);
    aura.addColorStop(0, `rgba(244, 63, 94, ${0.28 + progress * 0.35})`);
    aura.addColorStop(1, 'rgba(244, 63, 94, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, cy, 84, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 2. Comet speed trails while dashing!
  if (isDash) {
    const dvx = boss.vx || boss.dir * 660;
    const dvy = boss.vy;
    const len = Math.max(1, Math.hypot(dvx, dvy));
    const ux = dvx / len;
    const uy = dvy / len;
    ctx.save();
    for (let i = 1; i <= 3; i++) {
      ctx.globalAlpha = 0.28 / i;
      ctx.fillStyle = i % 2 === 0 ? '#22d3ee' : '#f43f5e';
      ctx.beginPath();
      ctx.ellipse(cx - ux * i * 28, cy - uy * i * 28, 48 - i * 6, 36 - i * 4, Math.atan2(uy, ux), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.save();
  const jitterX = isTelegraph ? Math.sin(time * 78) * 4.5 : 0;
  const jitterY = isTelegraph ? Math.cos(time * 66) * 3.5 : 0;
  ctx.translate(cx + jitterX, cy + jitterY);
  if (boss.invulnTimer > 0 && Math.floor(boss.invulnTimer * 18) % 2 === 0 && !isDefeated) {
    ctx.globalAlpha = 0.58;
  }
  if (isDefeated) {
    ctx.rotate(Math.PI * 0.14);
  }
  ctx.scale(boss.dir * boss.squashX, boss.squashY);

  const wingFlap = isDefeated ? 0.35 : Math.sin(boss.walkCycle * 1.45);
  const flash = boss.hitFlash > 0;

  // 3. Soft glowing threat shadow beneath hovering body
  ctx.fillStyle = 'rgba(15, 7, 36, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 56, 38, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // 4. Pair of big translucent iridescent storm wings (behind body)
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(-12 + side * 6, -18);
    ctx.rotate(-0.48 + side * 0.22 + wingFlap * 0.52);
    const wingGrad = ctx.createLinearGradient(0, -52, 0, 10);
    wingGrad.addColorStop(0, isTelegraph || isDash ? 'rgba(251, 113, 133, 0.72)' : 'rgba(165, 243, 252, 0.72)');
    wingGrad.addColorStop(0.55, 'rgba(192, 132, 252, 0.52)');
    wingGrad.addColorStop(1, 'rgba(76, 29, 149, 0.25)');
    ctx.fillStyle = wingGrad;
    ctx.strokeStyle = isTelegraph || isDash ? '#fda4af' : '#e0f2fe';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(-26, -24, 34, 18, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Iridescent wing vein lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-4, -8);
    ctx.quadraticCurveTo(-24, -22, -48, -28);
    ctx.moveTo(-10, -10);
    ctx.quadraticCurveTo(-26, -12, -42, -16);
    ctx.stroke();
    ctx.restore();
  }

  // 5. Tiny stubby dangling fly legs
  ctx.strokeStyle = '#140826';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const lx = -14 + i * 14;
    const kick = isDefeated ? 0 : Math.sin(boss.walkCycle * 0.7 + i * 1.4) * 5;
    ctx.beginPath();
    ctx.moveTo(lx, 24);
    ctx.lineTo(lx - 4, 42 + kick * 0.5);
    ctx.lineTo(lx + 6, 48 + kick);
    ctx.stroke();
  }

  // 6. Big FAT striped candy abdomen (posterior bulbous belly)
  ctx.save();
  ctx.translate(-22, 6);
  const abdGrad = ctx.createRadialGradient(-8, -12, 8, -4, 4, 42);
  if (flash) {
    abdGrad.addColorStop(0, '#ffffff');
    abdGrad.addColorStop(1, '#fde047');
  } else {
    abdGrad.addColorStop(0, '#f472b6');
    abdGrad.addColorStop(0.5, '#a21caf');
    abdGrad.addColorStop(1, '#3b0764');
  }
  ctx.fillStyle = abdGrad;
  ctx.strokeStyle = '#160726';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 38, 34, -0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Dark licorice candy stripes wrapped across the fat belly
  if (!flash) {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, 36.5, 32.5, -0.14, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = '#1b0b34';
    for (const sx of [-24, -6, 12]) {
      ctx.beginPath();
      ctx.roundRect(sx, -38, 9, 76, 4);
      ctx.fill();
    }
    // Glossy sugar-glaze highlight + sprinkles
    ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.beginPath();
    ctx.ellipse(-6, -18, 22, 7.5, -0.16, 0, Math.PI * 2);
    ctx.fill();
    for (const [spX, spY, col] of [
      [-18, 12, '#67e8f9'],
      [2, 16, '#fde047'],
      [18, -6, '#6ee7b7'],
      [-12, -4, '#fef08a'],
    ] as const) {
      ctx.fillStyle = col;
      ctx.fillRect(spX, spY, 7, 3);
    }
    ctx.restore();
  }
  ctx.restore();

  // 7. Chunky furry plum thorax & round head
  ctx.fillStyle = flash ? '#ffffff' : '#4c1d95';
  ctx.strokeStyle = '#140826';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.ellipse(16, 2, 32, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Fluffy dark cotton-candy mane collar around neck
  ctx.fillStyle = flash ? '#fef08a' : '#86198f';
  for (let i = 0; i < 6; i++) {
    const a = -1.2 + i * 0.48;
    ctx.beginPath();
    ctx.arc(10 + Math.cos(a) * 18, 2 + Math.sin(a) * 26, 9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Head dome
  ctx.fillStyle = flash ? '#ffffff' : '#581c87';
  ctx.strokeStyle = '#140826';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(32, -2, 26, 25, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Curled black-licorice antennae with glowing tips
  ctx.strokeStyle = '#140826';
  ctx.lineWidth = 3.2;
  for (const off of [-6, 8]) {
    ctx.beginPath();
    ctx.moveTo(30 + off * 0.5, -24);
    ctx.quadraticCurveTo(38 + off, -48, 52 + off * 0.8, -42);
    ctx.stroke();
    ctx.fillStyle = isTelegraph || isDash ? '#fb7185' : '#22d3ee';
    ctx.beginPath();
    ctx.arc(52 + off * 0.8, -42, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // 8. Huge angry glowing compound eyes + furrowed brows
  if (isDefeated) {
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 3.5;
    for (const [ex, ey] of [
      [34, -6],
      [48, -4],
    ]) {
      ctx.beginPath();
      ctx.moveTo(ex - 6, ey - 6);
      ctx.lineTo(ex + 6, ey + 6);
      ctx.moveTo(ex + 6, ey - 6);
      ctx.lineTo(ex - 6, ey + 6);
      ctx.stroke();
    }
  } else {
    const eyeGlow = isTelegraph || isDash ? '#f43f5e' : '#ef4444';
    // Big outer compound eye
    ctx.fillStyle = eyeGlow;
    ctx.strokeStyle = '#140826';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(38, -5, 13.5, 12.5, -0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner bright angry yellow iris + sharp pinpoint pupil
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(41, -4, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#140826';
    ctx.beginPath();
    ctx.arc(43, -4, 3, 0, Math.PI * 2);
    ctx.fill();
    // Eye sparkle
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(38, -8, 2.6, 0, Math.PI * 2);
    ctx.fill();

    // Far peeking angry eye
    ctx.fillStyle = '#be123c';
    ctx.beginPath();
    ctx.ellipse(53, -6, 6.5, 9, 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Thick angry slanted brow!
    ctx.strokeStyle = '#140826';
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(24, -20);
    ctx.lineTo(52, -10);
    ctx.stroke();
  }

  // 9. Snarling proboscis mouth & tiny sharp sugar fangs
  ctx.fillStyle = '#140826';
  ctx.beginPath();
  ctx.ellipse(42, 13, 12, 6.5, 0.1, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#fffaf0';
  for (const fx of [36, 44, 50]) {
    ctx.beginPath();
    ctx.moveTo(fx - 3, 12);
    ctx.lineTo(fx, 19);
    ctx.lineTo(fx + 3, 12);
    ctx.closePath();
    ctx.fill();
  }

  // 10. Crisp exclamation warning mark above head during 1s pause before dash!
  ctx.restore();
  if (isTelegraph && !isDefeated) {
    ctx.save();
    ctx.translate(cx, boss.y - 28 + Math.sin(time * 28) * 3);
    ctx.fillStyle = '#fef08a';
    ctx.strokeStyle = '#be123c';
    ctx.lineWidth = 4;
    ctx.font = '800 34px Rubik, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeText('!', 0, 0);
    ctx.fillText('!', 0, 0);
    ctx.restore();
  }
}

