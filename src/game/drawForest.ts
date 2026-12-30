import { getTextures } from './textures';
import type { Enemy, PropDecor, RewardDrop } from './types';

const BUTTERFLY_PALETTES = [
  ['#67e8f9', '#a5f3fc'],
  ['#e879f9', '#f5d0fe'],
  ['#fde047', '#fef9c3'],
  ['#6ee7b7', '#d1fae5'],
  ['#c4b5fd', '#ede9fe'],
] as const;

export function drawMysticForestBg(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  camX: number,
  time: number,
  alpha: number
): void {
  if (alpha <= 0.01) return;

  ctx.save();
  ctx.globalAlpha = alpha;

  // Deep enchanted emerald-teal twilight sky gradient
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, '#071c22');
  grad.addColorStop(0.38, '#10353b');
  grad.addColorStop(0.72, '#1c534c');
  grad.addColorStop(1, '#3b7d65');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Soft pale moon-cyan halo peeking through high canopy
  const glowX = width * 0.64 - (camX * 0.02) % 240;
  const moonGlow = ctx.createRadialGradient(glowX, height * 0.14, 14, glowX, height * 0.14, 240);
  moonGlow.addColorStop(0, 'rgba(186, 255, 236, 0.34)');
  moonGlow.addColorStop(0.45, 'rgba(94, 234, 212, 0.14)');
  moonGlow.addColorStop(1, 'rgba(16, 53, 59, 0)');
  ctx.fillStyle = moonGlow;
  ctx.fillRect(0, 0, width, height * 0.65);

  // Diagonal dappled sun/moonbeams slicing through the dense canopy
  ctx.fillStyle = 'rgba(167, 243, 208, 0.08)';
  for (let i = 0; i < 4; i++) {
    const bx = ((i * 390 - camX * 0.08) % (width + 440) + (width + 440)) % (width + 440) - 220;
    ctx.beginPath();
    ctx.moveTo(bx, 0);
    ctx.lineTo(bx + 78, 0);
    ctx.lineTo(bx - 125, height);
    ctx.lineTo(bx - 215, height);
    ctx.closePath();
    ctx.fill();
  }

  // Far parallax misty tree trunks & dense canopy silhouettes
  drawParallaxTrunks(ctx, width, height, camX * 0.14, 250, 38, '#0c2729', '#113a39', false);
  // Mid parallax mossy gnarled trunks with hanging vines
  drawParallaxTrunks(ctx, width, height, camX * 0.28, 320, 56, '#122f2d', '#194a42', true);

  // Rolling deep emerald fern hills near bottom
  ctx.fillStyle = '#0f332d';
  ctx.beginPath();
  ctx.moveTo(0, height);
  for (let x = 0; x <= width + 32; x += 32) {
    const wx = x + camX * 0.35;
    const y = height - 118 - Math.abs(Math.sin(wx * 0.0046)) * 42 - Math.sin(wx * 0.002) * 18;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  // Enchanted turquoise-emerald ground mist drifting low
  const mist = ctx.createLinearGradient(0, height - 210, 0, height);
  mist.addColorStop(0, 'rgba(110, 231, 183, 0)');
  mist.addColorStop(0.65, 'rgba(110, 231, 183, 0.12)');
  mist.addColorStop(1, 'rgba(167, 243, 208, 0.22)');
  ctx.fillStyle = mist;
  ctx.fillRect(0, height - 210, width, 210);

  // Floating glowing forest spores / fireflies
  for (let i = 0; i < 28; i++) {
    const fx = (((i * 157 + Math.sin(time * 0.9 + i * 1.4) * 32 - camX * 0.34) % (width + 40)) + (width + 40)) % (width + 40) - 20;
    const fy = (((i * 83 - time * (8 + (i % 4) * 3.5) + Math.cos(time * 1.6 + i) * 14) % (height * 0.85)) + height * 0.85) % (height * 0.85) + 28;
    const pulse = 0.35 + 0.65 * Math.sin(time * (2.6 + (i % 3)) + i * 2.1);
    const r = 1.6 + (i % 3) * 0.9;
    ctx.fillStyle = i % 3 === 0 ? `rgba(103, 232, 249, ${pulse})` : `rgba(253, 224, 71, ${pulse})`;
    ctx.beginPath();
    ctx.arc(fx, fy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Screen-space background magical butterflies
  for (let i = 0; i < 9; i++) {
    const bx = (((i * 211 + time * (16 + (i % 3) * 6) - camX * 0.24) % (width + 80)) + (width + 80)) % (width + 80) - 40;
    const by = 110 + ((i * 67) % Math.max(200, height - 280)) + Math.sin(time * (2.4 + (i % 3) * 0.4) + i) * 24;
    drawButterfly(ctx, bx, by, 0.72 + (i % 3) * 0.14, time * (10 + (i % 4)) + i * 1.7, i);
  }

  ctx.restore();
}

function drawParallaxTrunks(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  scrollX: number,
  spacing: number,
  baseW: number,
  trunkColor: string,
  canopyColor: string,
  withVines: boolean
): void {
  const start = Math.floor(scrollX / spacing) - 1;
  const end = start + Math.ceil(width / spacing) + 3;
  for (let i = start; i <= end; i++) {
    const tx = i * spacing - scrollX + ((Math.abs(i * 41) % 64) - 32);
    const tw = baseW + (Math.abs(i * 17) % 18);
    // Trunk gently flares toward ground
    ctx.fillStyle = trunkColor;
    ctx.beginPath();
    ctx.moveTo(tx - tw * 0.45, 0);
    ctx.lineTo(tx + tw * 0.45, 0);
    ctx.quadraticCurveTo(tx + tw * 0.5, height * 0.65, tx + tw * 0.9, height);
    ctx.lineTo(tx - tw * 0.9, height);
    ctx.quadraticCurveTo(tx - tw * 0.5, height * 0.65, tx - tw * 0.45, 0);
    ctx.closePath();
    ctx.fill();

    // Soft moon-cyan bark rim light along right edge of each trunk
    ctx.strokeStyle = 'rgba(110, 231, 183, 0.14)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(tx + tw * 0.45, 0);
    ctx.quadraticCurveTo(tx + tw * 0.5, height * 0.65, tx + tw * 0.88, height);
    ctx.stroke();

    // Lush hanging overhead canopy puff
    ctx.fillStyle = canopyColor;
    ctx.beginPath();
    ctx.arc(tx, 24, tw * 2.1, 0, Math.PI * 2);
    ctx.arc(tx - tw * 1.4, -10, tw * 1.5, 0, Math.PI * 2);
    ctx.arc(tx + tw * 1.4, -4, tw * 1.6, 0, Math.PI * 2);
    ctx.fill();

    if (withVines) {
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.35)';
      ctx.lineWidth = 2.6;
      for (const vo of [-tw * 1.1, tw * 0.95]) {
        const vl = 86 + (Math.abs(i * 29 + vo) % 90);
        ctx.beginPath();
        ctx.moveTo(tx + vo, 56);
        ctx.quadraticCurveTo(tx + vo + 10, 56 + vl * 0.5, tx + vo - 4, 56 + vl);
        ctx.stroke();

        // Tiny glowing dew berry at tip of vine
        ctx.fillStyle = '#a7f3d0';
        ctx.beginPath();
        ctx.arc(tx + vo - 4, 56 + vl, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

export function drawButterfly(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  wingPhase: number,
  variant: number
): void {
  const [c1, c2] = BUTTERFLY_PALETTES[Math.abs(variant) % BUTTERFLY_PALETTES.length];
  const flap = Math.max(0.18, Math.abs(Math.sin(wingPhase)));

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Soft fairy shimmer halo
  const halo = ctx.createRadialGradient(0, 0, 1, 0, 0, 17);
  halo.addColorStop(0, `${c1}66`);
  halo.addColorStop(1, `${c1}00`);
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 17, 0, Math.PI * 2);
  ctx.fill();

  // Animated left & right wings
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side * flap, 1);
    ctx.fillStyle = c1;
    ctx.beginPath();
    ctx.ellipse(7, -4, 8, 5.5, -0.35, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.ellipse(5.5, 4, 5.8, 4.2, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Tiny body
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.ellipse(0, 0, 1.5, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawForestButterfliesWorld(
  ctx: CanvasRenderingContext2D,
  startX: number,
  endX: number,
  floorY: number,
  time: number,
  visLeft = -Infinity,
  visRight = Infinity
): void {
  if (endX < visLeft - 90 || startX > visRight + 90) return;
  const span = Math.max(100, endX - startX);
  const count = Math.max(24, Math.round(span / 150));
  for (let i = 0; i < count; i++) {
    const base = startX + (i / count) * span;
    if (base < visLeft - 100 || base > visRight + 100) continue;
    const x = base + Math.sin(time * (0.9 + (i % 4) * 0.2) + i * 1.9) * 52;
    if (x < visLeft - 40 || x > visRight + 40) continue;
    const y = floorY - 88 - ((i * 53) % 210) + Math.cos(time * (1.7 + (i % 3) * 0.3) + i) * 28;
    drawButterfly(ctx, x, y, 0.9 + (i % 3) * 0.16, time * (11 + (i % 5)) + i, i);
  }
}

export function drawCastleExitGate(
  ctx: CanvasRenderingContext2D,
  exitX: number,
  floorY: number,
  time: number,
  openProgress: number
): void {
  ctx.save();
  ctx.translate(exitX, floorY);

  // Soft enchanting emerald light pouring from the mystic forest outside
  const forestGlow = ctx.createRadialGradient(24, -100, 10, 24, -100, 165);
  forestGlow.addColorStop(0, `rgba(110, 231, 183, ${0.22 + openProgress * 0.42})`);
  forestGlow.addColorStop(0.55, `rgba(45, 212, 191, ${0.08 + openProgress * 0.18})`);
  forestGlow.addColorStop(1, 'rgba(16, 185, 129, 0)');
  ctx.fillStyle = forestGlow;
  ctx.fillRect(-150, -240, 340, 245);

  // Thick gothic archway frame surrounding the castle exit
  ctx.fillStyle = '#332842';
  ctx.strokeStyle = '#120b18';
  ctx.lineWidth = 3;
  // Left & right side piers inside the stone exit block
  ctx.fillRect(-16, -225, 24, 225);
  ctx.strokeRect(-16, -225, 24, 225);
  ctx.fillRect(160, -225, 24, 225);
  ctx.strokeRect(160, -225, 24, 225);
  // Arch lintel
  ctx.fillRect(-20, -242, 208, 38);
  ctx.strokeRect(-20, -242, 208, 38);

  // Sliding iron exit portcullis (raises completely after boss is defeated!)
  const gateH = 205;
  const liftOffset = openProgress * (gateH - 18);
  const visibleBottom = -liftOffset;
  const visibleTop = -gateH;

  if (visibleBottom > visibleTop + 8) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(-12, -gateH, 40, gateH);
    ctx.clip();

    ctx.fillStyle = 'rgba(15, 10, 23, 0.65)';
    ctx.fillRect(-8, visibleTop - liftOffset, 24, gateH);

    ctx.strokeStyle = '#6c6278';
    ctx.lineWidth = 5;
    for (const bx of [-2, 10]) {
      ctx.beginPath();
      ctx.moveTo(bx, visibleTop - liftOffset);
      ctx.lineTo(bx, visibleBottom);
      ctx.stroke();
    }
    for (let by = -180; by <= -24; by += 48) {
      const y = by - liftOffset;
      ctx.fillStyle = '#3b314a';
      ctx.strokeStyle = '#120b18';
      ctx.lineWidth = 2;
      ctx.fillRect(-10, y, 28, 10);
      ctx.strokeRect(-10, y, 28, 10);
    }
    ctx.restore();
  }

  // Cheerful glowing arrow hint once the exit is open
  if (openProgress > 0.6) {
    const nudge = Math.sin(time * 5.2) * 5;
    ctx.fillStyle = '#6ee7b7';
    ctx.strokeStyle = '#0f2e2b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(64 + nudge, -112);
    ctx.lineTo(96 + nudge, -112);
    ctx.lineTo(96 + nudge, -124);
    ctx.lineTo(122 + nudge, -104);
    ctx.lineTo(96 + nudge, -84);
    ctx.lineTo(96 + nudge, -96);
    ctx.lineTo(64 + nudge, -96);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

export function drawForestDecor(
  ctx: CanvasRenderingContext2D,
  d: PropDecor,
  time: number
): boolean {
  const sway = Math.sin(time * 2.1 + d.x * 0.03) * 2.2;
  if (d.kind === 'ftree') {
    // Ground contact shadow
    ctx.fillStyle = 'rgba(6, 20, 18, 0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 30, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tall gnarled mossy ancient tree with cylindrical bark gradient
    const bGrad = ctx.createLinearGradient(-16, 0, 16, 0);
    bGrad.addColorStop(0, '#2a1e1d');
    bGrad.addColorStop(0.45, '#4c3834');
    bGrad.addColorStop(1, '#241817');
    ctx.fillStyle = bGrad;
    ctx.strokeStyle = '#120c0d';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-16, 0);
    ctx.quadraticCurveTo(-12, -55, -11, -112);
    ctx.lineTo(11, -112);
    ctx.quadraticCurveTo(12, -55, 16, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bark furrow texture lines
    ctx.strokeStyle = 'rgba(20, 12, 12, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-4, -10);
    ctx.quadraticCurveTo(-2, -55, -4, -98);
    ctx.moveTo(5, -6);
    ctx.quadraticCurveTo(7, -48, 4, -92);
    ctx.stroke();

    // Moss patch + tiny glowing shelf mushrooms on bark
    ctx.fillStyle = '#1f8a65';
    ctx.beginPath();
    ctx.ellipse(-7, -38, 6.5, 15, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5eead4';
    ctx.beginPath();
    ctx.ellipse(10, -56, 7, 3.2, 0.1, Math.PI, Math.PI * 2);
    ctx.ellipse(8, -46, 5.5, 2.5, -0.1, Math.PI, Math.PI * 2);
    ctx.fill();

    // Lush emerald-teal layered canopy with swaying hanging vines
    ctx.translate(sway * 0.65, 0);
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.55)';
    ctx.lineWidth = 2.2;
    for (const vx of [-36, 34]) {
      ctx.beginPath();
      ctx.moveTo(vx, -88);
      ctx.quadraticCurveTo(vx + sway * 0.8, -68, vx - 2 + sway, -50);
      ctx.stroke();
    }

    const puffs = [
      { cx: 0, cy: -124, r: 44 },
      { cx: -32, cy: -104, r: 30 },
      { cx: 32, cy: -104, r: 30 },
      { cx: -14, cy: -140, r: 24 },
    ];
    ctx.fillStyle = '#09201c';
    for (const p of puffs) {
      ctx.beginPath();
      ctx.arc(p.cx, p.cy, p.r + 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = d.variant === 0 ? '#165e4e' : '#1b6b4c';
    for (const p of puffs) {
      ctx.beginPath();
      ctx.arc(p.cx, p.cy, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Mid-tone dappled leaf layer
    ctx.fillStyle = d.variant === 0 ? '#23826b' : '#289166';
    ctx.beginPath();
    ctx.arc(-14, -132, 22, 0, Math.PI * 2);
    ctx.arc(16, -118, 18, 0, Math.PI * 2);
    ctx.fill();

    // Soft bioluminescent canopy highlights
    ctx.fillStyle = 'rgba(134, 245, 206, 0.42)';
    ctx.beginPath();
    ctx.ellipse(-14, -142, 20, 10, -0.25, 0, Math.PI * 2);
    ctx.fill();
    return true;
  }

  if (d.kind === 'fshroom') {
    const glow = ctx.createRadialGradient(0, -24, 2, 0, -24, 34);
    const capCol = d.variant % 2 === 0 ? '#2dd4bf' : '#c084fc';
    glow.addColorStop(0, `${capCol}55`);
    glow.addColorStop(1, `${capCol}00`);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -24, 34, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#e6dfd5';
    ctx.strokeStyle = '#1f2933';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-6, -20, 12, 20, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = capCol;
    ctx.beginPath();
    ctx.ellipse(0, -20, 19, 13, 0, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(-7, -25, 2.8, 0, Math.PI * 2);
    ctx.arc(5, -27, 3.1, 0, Math.PI * 2);
    ctx.fill();
    return true;
  }

  if (d.kind === 'fern') {
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(dir * 14 + sway * 0.4, -18, dir * 24 + sway * 0.7, -14);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(dir * 8 + sway * 0.3, -24, dir * 13 + sway * 0.6, -28);
      ctx.stroke();
    }
    return true;
  }

  if (d.kind === 'flantern') {
    // Mossy stone pedestal with hanging glowing fairy lantern
    ctx.fillStyle = '#475554';
    ctx.strokeStyle = '#13201e';
    ctx.lineWidth = 2.2;
    ctx.fillRect(-5, -52, 10, 52);
    ctx.strokeRect(-5, -52, 10, 52);
    ctx.fillRect(-16, -54, 24, 6);
    ctx.strokeRect(-16, -54, 24, 6);

    const pulse = 0.86 + Math.sin(time * 4.5 + d.x) * 0.14;
    const halo = ctx.createRadialGradient(-12, -36, 3, -12, -36, 46 * pulse);
    halo.addColorStop(0, 'rgba(103, 232, 249, 0.5)');
    halo.addColorStop(1, 'rgba(103, 232, 249, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(-12, -36, 46 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#a5f3fc';
    ctx.strokeStyle = '#164e63';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-18, -46, 12, 18, 4);
    ctx.fill();
    ctx.stroke();
    return true;
  }

  if (d.kind === 'fruin') {
    const tex = getTextures(ctx);
    // Ancient mossy druid stone arch ruin with textured masonry & glowing teal runes
    ctx.fillStyle = tex.stoneForest ?? '#3f524c';
    ctx.strokeStyle = '#0d1b18';
    ctx.lineWidth = 2.6;
    // Left & right weathered stone pillars
    ctx.fillRect(-46, -124, 24, 124);
    ctx.strokeRect(-46, -124, 24, 124);
    ctx.fillRect(22, -124, 24, 124);
    ctx.strokeRect(22, -124, 24, 124);
    // Pedestal bases
    ctx.fillRect(-52, -14, 36, 14);
    ctx.strokeRect(-52, -14, 36, 14);
    ctx.fillRect(16, -14, 36, 14);
    ctx.strokeRect(16, -14, 36, 14);
    // Cracked top lintel slab
    ctx.beginPath();
    ctx.roundRect(-58, -148, 116, 26, 6);
    ctx.fill();
    ctx.stroke();

    // Lush emerald moss drape across arch top with highlight rim
    ctx.fillStyle = '#059669';
    ctx.beginPath();
    ctx.moveTo(-54, -148);
    ctx.lineTo(54, -148);
    ctx.quadraticCurveTo(44, -126, 28, -137);
    ctx.quadraticCurveTo(10, -120, -8, -136);
    ctx.quadraticCurveTo(-28, -124, -42, -138);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#6ee7b7';
    ctx.fillRect(-48, -147, 96, 4);

    // Glowing engraved ancient rune glyphs with soft cyan aura
    const rPulse = 0.6 + 0.4 * Math.sin(time * 2.8 + d.x * 0.05);
    ctx.save();
    ctx.shadowColor = 'rgba(103, 232, 249, 0.85)';
    ctx.shadowBlur = 10;
    ctx.strokeStyle = `rgba(165, 243, 252, ${rPulse})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-34, -92);
    ctx.lineTo(-27, -80);
    ctx.lineTo(-34, -68);
    ctx.lineTo(-41, -80);
    ctx.closePath();
    ctx.moveTo(34, -92);
    ctx.lineTo(41, -80);
    ctx.lineTo(34, -68);
    ctx.lineTo(27, -80);
    ctx.closePath();
    ctx.moveTo(-10, -135);
    ctx.lineTo(0, -143);
    ctx.lineTo(10, -135);
    ctx.stroke();
    ctx.restore();

    return true;
  }

  return false;
}

export function drawForestEnemy(
  ctx: CanvasRenderingContext2D,
  e: Enemy,
  time: number
): boolean {
  if (e.kind === 'shroom') {
    // Custom Forest Mob 1: Споровик — glowing bioluminescent walking mushroom!
    const wobble = Math.sin(e.phase) * 2.2;
    const bounceY = Math.abs(Math.cos(e.phase)) * -3;

    // Soft teal aura
    const glow = ctx.createRadialGradient(0, -22, 4, 0, -22, 30);
    glow.addColorStop(0, 'rgba(45, 212, 191, 0.34)');
    glow.addColorStop(1, 'rgba(45, 212, 191, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -22, 30, 0, Math.PI * 2);
    ctx.fill();

    // Little stubby purple-brown feet
    ctx.fillStyle = '#2d1f36';
    ctx.beginPath();
    ctx.ellipse(-8, -3 + wobble * 0.6, 5.2, 3.2, 0, 0, Math.PI * 2);
    ctx.ellipse(8, -3 - wobble * 0.6, 5.2, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(0, bounceY);

    // Chubby cream-lavender stem body
    ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#e2d9f3';
    ctx.strokeStyle = '#1e162a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-12, -24, 24, 22, 9);
    ctx.fill();
    ctx.stroke();

    // Glowing teal-violet spotted cap
    ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#6d28d9';
    ctx.beginPath();
    ctx.ellipse(0, -22, 22, 17, 0, Math.PI, Math.PI * 2);
    ctx.quadraticCurveTo(22, -16, 0, -16);
    ctx.quadraticCurveTo(-22, -16, -22, -22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bioluminescent mint spots on cap
    ctx.fillStyle = '#5eead4';
    ctx.beginPath();
    ctx.arc(-10, -29, 4.2, 0, Math.PI * 2);
    ctx.arc(3, -33, 4.8, 0, Math.PI * 2);
    ctx.arc(13, -27, 3.4, 0, Math.PI * 2);
    ctx.fill();

    // Luminous mischievous eyes on stem
    ctx.fillStyle = '#fef08a';
    ctx.strokeStyle = '#1e162a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(-5, -13, 3.6, 0, Math.PI * 2);
    ctx.arc(6, -13, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1e162a';
    ctx.beginPath();
    ctx.arc(-4.2, -13, 1.7, 0, Math.PI * 2);
    ctx.arc(6.8, -13, 1.7, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    return true;
  }

  if (e.kind === 'wisp') {
    // Custom Forest Mob 2: Блуждающий огонёк — floating ethereal forest spirit!
    const pulse = 1 + Math.sin(time * 7 + e.phase) * 0.08;
    const halo = ctx.createRadialGradient(0, -18, 4, 0, -18, 32 * pulse);
    halo.addColorStop(0, 'rgba(103, 232, 249, 0.56)');
    halo.addColorStop(0.5, 'rgba(192, 132, 252, 0.25)');
    halo.addColorStop(1, 'rgba(103, 232, 249, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, -18, 32 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Flickering spirit tail flame
    const sway = Math.sin(time * 10 + e.phase) * 4;
    ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#67e8f9';
    ctx.strokeStyle = '#164e63';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-15, -16);
    ctx.quadraticCurveTo(-18, -32, sway * 0.6, -38);
    ctx.quadraticCurveTo(18, -32, 15, -16);
    ctx.quadraticCurveTo(12, -2, -12, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing inner core
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.ellipse(0, -16, 9, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cute glowing forest spirit eyes
    ctx.fillStyle = '#1e1b4b';
    ctx.beginPath();
    ctx.arc(-4.5, -16, 2.4, 0, Math.PI * 2);
    ctx.arc(5.5, -16, 2.4, 0, Math.PI * 2);
    ctx.fill();

    // Tiny orbital floating leaf spark
    const ox = Math.cos(time * 4 + e.phase) * 20;
    const oy = -18 + Math.sin(time * 4 + e.phase) * 9;
    ctx.fillStyle = '#f0abfc';
    ctx.beginPath();
    ctx.arc(ox, oy, 3, 0, Math.PI * 2);
    ctx.fill();
    return true;
  }

  if (e.kind === 'beetle') {
    // Custom Forest Mob 3: Мшистый жук — armored emerald-gold stag beetle with horn!
    const step = Math.sin(e.phase * 1.4) * 3;
    // Marching little legs
    ctx.strokeStyle = '#122620';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (const lx of [-12, -2, 8]) {
      ctx.beginPath();
      ctx.moveTo(lx, -8);
      ctx.lineTo(lx + step * (lx === -2 ? -1 : 1), 0);
      ctx.stroke();
    }

    // Curved golden stag horn in front
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(15, -15);
    ctx.quadraticCurveTo(26, -24, 21, -33);
    ctx.stroke();
    ctx.strokeStyle = '#122620';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Armored glossy emerald shell
    ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#0f766e';
    ctx.strokeStyle = '#0d2622';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(-2, -16, 19, 14, 0, Math.PI, Math.PI * 2);
    ctx.lineTo(17, -6);
    ctx.lineTo(-21, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Shimmering gold moss stripe across carapace
    ctx.fillStyle = '#34d399';
    ctx.beginPath();
    ctx.ellipse(-4, -22, 11, 4.5, -0.15, 0, Math.PI * 2);
    ctx.fill();

    // Telegraph ring before hop
    if (e.telegraphTimer > 0) {
      ctx.fillStyle = 'rgba(110, 231, 183, 0.55)';
      ctx.beginPath();
      ctx.arc(0, -2, 18 * e.telegraphTimer, 0, Math.PI * 2);
      ctx.fill();
    }

    // Glowing amber beetle eye
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#0d2622';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(11, -14, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0d2622';
    ctx.beginPath();
    ctx.arc(12.2, -14, 1.8, 0, Math.PI * 2);
    ctx.fill();
    return true;
  }

  return false;
}

export function drawRewardDrop(
  ctx: CanvasRenderingContext2D,
  r: RewardDrop,
  time: number
): void {
  const bob = r.grounded ? Math.sin(time * 5.2 + r.phase) * 4 : 0;
  const pulse = 1 + Math.sin(time * 7 + r.phase) * 0.08;

  ctx.save();
  ctx.translate(r.x, r.y + bob);

  // Bright treasure shimmer halo
  const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
  if (r.kind === 'crown') {
    halo.addColorStop(0, 'rgba(250, 204, 21, 0.65)');
    halo.addColorStop(1, 'rgba(250, 204, 21, 0)');
  } else {
    halo.addColorStop(0, 'rgba(56, 189, 248, 0.55)');
    halo.addColorStop(1, 'rgba(56, 189, 248, 0)');
  }
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.fill();

  ctx.scale(pulse, pulse);
  ctx.strokeStyle = '#2d1f18';
  ctx.lineWidth = 2.4;

  if (r.kind === 'crown') {
    // Golden Dragon Crown treasure!
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(-13, 8);
    ctx.lineTo(-15, -7);
    ctx.lineTo(-5, 0);
    ctx.lineTo(0, -11);
    ctx.lineTo(5, 0);
    ctx.lineTo(15, -7);
    ctx.lineTo(13, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.arc(0, 2, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Sparkling sapphire-emerald crystal gem
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(11, -3);
    ctx.lineTo(7, 11);
    ctx.lineTo(-7, 11);
    ctx.lineTo(-11, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(224, 242, 254, 0.85)';
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(5, -2);
    ctx.lineTo(0, 3);
    ctx.lineTo(-5, -2);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}
