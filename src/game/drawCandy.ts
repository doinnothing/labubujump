import type { Checkpoint, Enemy, FlagGoal, MovingPlatform, PropDecor } from './types';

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

  // Deep stormy indigo-plum candy thundercloud sky
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, '#0f0724');
  grad.addColorStop(0.5, '#251042');
  grad.addColorStop(0.84, '#461559');
  grad.addColorStop(1, '#2d123f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle distant sheet-lightning pulse
  const boltCycle = (time * 0.42) % 4.5;
  const flash = boltCycle < 0.14 ? 0.22 * (1 - boltCycle / 0.14) : boltCycle > 0.2 && boltCycle < 0.28 ? 0.13 : 0;
  if (flash > 0.01) {
    ctx.fillStyle = `rgba(165, 243, 252, ${flash})`;
    ctx.fillRect(0, 0, width, height);
  }

  // Far jagged lightning bolt silhouette in the distance
  if (flash > 0.05) {
    const lx = width * 0.62 + Math.sin(Math.floor(time * 0.42) * 3.1) * (width * 0.22);
    ctx.strokeStyle = `rgba(224, 242, 254, ${flash * 3.2})`;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(lx, 0);
    ctx.lineTo(lx - 26, height * 0.22);
    ctx.lineTo(lx + 12, height * 0.3);
    ctx.lineTo(lx - 34, height * 0.54);
    ctx.stroke();
  }

  // Brooding dark violet thunderclouds with electric-cyan & magenta rims
  const cloudWrap = width + 420;
  for (let i = 0; i < 8; i++) {
    const rawX = i * 240 + time * (22 + (i % 3) * 8) - camX * (0.07 + (i % 2) * 0.04);
    const cx = (((rawX % cloudWrap) + cloudWrap) % cloudWrap) - 210;
    const cy = 54 + (i % 3) * 44;
    const sc = 0.95 + (i % 3) * 0.28;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sc, sc);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(30, 14, 54, 0.88)' : 'rgba(20, 10, 40, 0.9)';
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(103, 232, 249, 0.35)' : 'rgba(232, 121, 249, 0.32)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-34, 6, 26, 0, Math.PI * 2);
    ctx.arc(0, -10, 34, 0, Math.PI * 2);
    ctx.arc(36, 4, 28, 0, Math.PI * 2);
    ctx.roundRect(-56, 4, 114, 24, 12);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Far dark-licorice hill ridge & sinister candy castles
  ctx.fillStyle = '#1b0d33';
  ctx.beginPath();
  ctx.moveTo(0, height);
  for (let x = 0; x <= width + 32; x += 32) {
    const wx = x + camX * 0.14;
    const y = height - 185 - Math.abs(Math.sin(wx * 0.0038)) * 56 - Math.sin(wx * 0.0019) * 22;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  const spireSpacing = 360;
  const spireStart = Math.floor((camX * 0.2) / spireSpacing) - 1;
  const spireEnd = spireStart + Math.ceil(width / spireSpacing) + 3;
  for (let i = spireStart; i <= spireEnd; i++) {
    const sx = i * spireSpacing - camX * 0.2;
    const baseY = height - 115;
    if (Math.abs(i) % 2 === 0) {
      // Dark lollipop silhouette
      const h = 115 + (Math.abs(i * 31) % 45);
      ctx.fillStyle = '#25123f';
      ctx.fillRect(sx - 5, baseY - h, 10, h + 30);
      ctx.beginPath();
      ctx.arc(sx, baseY - h, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(232, 121, 249, 0.25)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    } else {
      // Twisted dark-icing spire
      const h = 150 + (Math.abs(i * 47) % 55);
      ctx.fillStyle = '#180c2e';
      ctx.beginPath();
      ctx.moveTo(sx - 34, baseY + 30);
      ctx.lineTo(sx, baseY - h);
      ctx.lineTo(sx + 34, baseY + 30);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(34, 211, 238, 0.35)';
      ctx.fillRect(sx - 4, baseY - h * 0.55, 8, 12);
    }
  }

  // Near stormy plum cloud bank along bottom horizon
  ctx.fillStyle = '#2a1242';
  ctx.beginPath();
  ctx.moveTo(0, height);
  for (let x = 0; x <= width + 32; x += 32) {
    const wx = x + camX * 0.32;
    const y = height - 88 - Math.abs(Math.sin(wx * 0.0062)) * 32;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  // Slanted diagonal sugar-rain streaks across the storm sky
  ctx.strokeStyle = 'rgba(165, 243, 252, 0.32)';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  const rainWrapW = width + 220;
  const rainWrapH = height + 160;
  for (let i = 0; i < 48; i++) {
    const rx = (((i * 97 - time * (320 + (i % 5) * 45) - camX * 0.55) % rainWrapW) + rainWrapW) % rainWrapW - 80;
    const ry = (((i * 73 + time * (520 + (i % 4) * 60)) % rainWrapH) + rainWrapH) % rainWrapH - 60;
    const len = 16 + (i % 4) * 6;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - len * 0.45, ry + len);
    ctx.stroke();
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
