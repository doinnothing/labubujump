import { getTextures } from './textures';
import type { BossState, CastleConfig, LavaPool } from './types';

export function drawCastleInteriorBg(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  camX: number,
  time: number,
  alpha: number,
  tower = 0,
  forge = 0
): void {
  if (alpha <= 0.01) return;

  ctx.save();
  ctx.globalAlpha = alpha;

  // Deep moody dark-fantasy cathedral/keep interior gradient
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, '#0f0a17');
  grad.addColorStop(0.5, '#1d1328');
  grad.addColorStop(0.84, '#2c1624');
  grad.addColorStop(1, '#3d171c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle wing-specific ambient tint (Shadow Tower = cool violet-blue, Fire Forge = fiery amber-red)
  if (tower > 0.02) {
    ctx.fillStyle = `rgba(67, 56, 202, ${tower * 0.16})`;
    ctx.fillRect(0, 0, width, height);
  }
  if (forge > 0.02) {
    ctx.fillStyle = `rgba(234, 88, 12, ${forge * 0.14})`;
    ctx.fillRect(0, 0, width, height);
  }

  // Seamless gothic carved stone texture behind arches (parallax-shifted)
  const tex = getTextures(ctx);
  if (tex.castleWallBg) {
    ctx.save();
    ctx.translate(-(camX * 0.14) % 160, 0);
    ctx.fillStyle = tex.castleWallBg;
    ctx.fillRect(-160, 0, width + 320, height);
    ctx.restore();
  }

  // Hanging iron chains descending from the vaulted ceiling
  const chainSpacing = 420;
  const chainScroll = camX * 0.42;
  const cStart = Math.floor(chainScroll / chainSpacing) - 1;
  const cEnd = cStart + Math.ceil(width / chainSpacing) + 2;
  ctx.strokeStyle = 'rgba(20, 14, 28, 0.72)';
  ctx.lineWidth = 3;
  for (let i = cStart; i <= cEnd; i++) {
    const cx = i * chainSpacing - chainScroll + 120;
    const clen = 95 + (Math.abs(i * 53) % 120);
    const sway = Math.sin(time * 1.4 + i) * 4;
    for (let cy = 0; cy < clen; cy += 14) {
      const ox = sway * (cy / clen);
      ctx.beginPath();
      ctx.ellipse(cx + ox, cy + 7, 4.2, 7.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Far parallax gothic lancet stained-glass windows + vaulted arches
  const winSpacing = 340;
  const winScroll = camX * 0.22;
  const startIdx = Math.floor(winScroll / winSpacing) - 1;
  const endIdx = startIdx + Math.ceil(width / winSpacing) + 3;
  // Helper to smoothly blend RGB colors between Keep, Shadow Tower, and Fire Forge
  const mix3 = (
    base: [number, number, number],
    twr: [number, number, number],
    frg: [number, number, number],
    a = 1
  ): string => {
    const tW = Math.max(0, Math.min(1, tower));
    const fW = Math.max(0, Math.min(1, forge));
    const bW = Math.max(0, 1 - tW - fW);
    const sum = Math.max(0.0001, bW + tW + fW);
    const r = Math.round((base[0] * bW + twr[0] * tW + frg[0] * fW) / sum);
    const g = Math.round((base[1] * bW + twr[1] * tW + frg[1] * fW) / sum);
    const b = Math.round((base[2] * bW + twr[2] * tW + frg[2] * fW) / sum);
    return a >= 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${a})`;
  };

  const shaftTop = mix3([168, 85, 247], [129, 140, 248], [251, 146, 60], 0.15);
  const shaftMid = mix3([220, 38, 38], [168, 85, 247], [220, 38, 38], 0.09);
  const glassTop = mix3([91, 33, 102], [67, 56, 202], [194, 65, 12]);
  const glassMid = mix3([127, 29, 69], [107, 33, 168], [153, 27, 27]);
  const glassBot = mix3([59, 21, 56], [30, 27, 75], [69, 10, 10]);

  for (let i = startIdx; i <= endIdx; i++) {
    const wx = i * winSpacing - winScroll + 170;
    const wy = 92;
    const ww = 68;
    const wh = 215;

    // Subtle moody light shaft slanting down from window
    const shaft = ctx.createLinearGradient(wx, wy, wx - 110, height);
    shaft.addColorStop(0, shaftTop);
    shaft.addColorStop(0.5, shaftMid);
    shaft.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shaft;
    ctx.beginPath();
    ctx.moveTo(wx - ww / 2, wy + 25);
    ctx.lineTo(wx + ww / 2, wy + 25);
    ctx.lineTo(wx + ww / 2 - 140, height);
    ctx.lineTo(wx - ww / 2 - 180, height);
    ctx.closePath();
    ctx.fill();

    // Gothic pointed window frame
    const glassGrad = ctx.createLinearGradient(wx, wy, wx, wy + wh);
    glassGrad.addColorStop(0, glassTop);
    glassGrad.addColorStop(0.55, glassMid);
    glassGrad.addColorStop(1, glassBot);
    ctx.fillStyle = glassGrad;
    ctx.strokeStyle = '#120b1b';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(wx - ww / 2, wy + wh);
    ctx.lineTo(wx - ww / 2, wy + 66);
    ctx.quadraticCurveTo(wx - ww / 2, wy + 12, wx, wy);
    ctx.quadraticCurveTo(wx + ww / 2, wy + 12, wx + ww / 2, wy + 66);
    ctx.lineTo(wx + ww / 2, wy + wh);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Window lead tracery bars
    ctx.strokeStyle = 'rgba(20, 12, 28, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(wx, wy + 4);
    ctx.lineTo(wx, wy + wh);
    ctx.moveTo(wx - ww / 2, wy + 96);
    ctx.lineTo(wx + ww / 2, wy + 96);
    ctx.moveTo(wx - ww / 2, wy + 154);
    ctx.lineTo(wx + ww / 2, wy + 154);
    ctx.stroke();
  }

  // Mid parallax monumental stone pillars & pointed vault ribs
  const pilSpacing = 340;
  const pilScroll = camX * 0.34;
  const pStart = Math.floor(pilScroll / pilSpacing) - 1;
  const pEnd = pStart + Math.ceil(width / pilSpacing) + 3;
  for (let i = pStart; i <= pEnd; i++) {
    const px = i * pilSpacing - pilScroll;
    const pw = 56;

    // Arch vault connecting this pillar to the next
    ctx.strokeStyle = '#181022';
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(px + pw / 2, 165);
    ctx.quadraticCurveTo(px + pilSpacing * 0.5, -18, px + pilSpacing - pw / 2, 165);
    ctx.stroke();

    // Pillar shaft
    const pGrad = ctx.createLinearGradient(px - pw / 2, 0, px + pw / 2, 0);
    pGrad.addColorStop(0, '#130c1c');
    pGrad.addColorStop(0.35, '#2b2038');
    pGrad.addColorStop(0.75, '#1d1429');
    pGrad.addColorStop(1, '#0e0914');
    ctx.fillStyle = pGrad;
    ctx.fillRect(px - pw / 2, 0, pw, height);

    // Pillar capital ring
    ctx.fillStyle = '#362945';
    ctx.fillRect(px - pw / 2 - 8, 152, pw + 16, 18);
    ctx.fillStyle = '#0e0914';
    ctx.fillRect(px - pw / 2 - 6, 170, pw + 12, 6);
  }

  // Warm ambient glow from deep lava below (brighter inside the Fire Forge!)
  const lavaHaze = ctx.createLinearGradient(0, height * 0.6, 0, height);
  lavaHaze.addColorStop(0, 'rgba(255, 72, 0, 0)');
  const hazeBoost = 0.14 + forge * 0.16;
  lavaHaze.addColorStop(1, `rgba(255, 68, 0, ${hazeBoost + Math.sin(time * 2.8) * 0.03})`);
  ctx.fillStyle = lavaHaze;
  ctx.fillRect(0, height * 0.6, width, height * 0.4);

  // Floating glowing embers (more energetic in forge, violet-gold motes in tower)
  const emberCount = forge > 0.4 ? 30 : 22;
  for (let i = 0; i < emberCount; i++) {
    const ex = (((i * 173 + Math.sin(time * 1.2 + i) * 24 - camX * 0.42) % (width + 40)) + (width + 40)) % (width + 40) - 20;
    const ey = (((height - ((i * 71 + time * (24 + (i % 4) * 9)) % (height * 0.92)))));
    const er = 1.4 + (i % 3) * 0.9;
    const ea = 0.45 + 0.45 * Math.sin(time * 5 + i * 2.1);
    if (tower > 0.45 && i % 2 === 0) {
      ctx.fillStyle = `rgba(196, 181, 253, ${ea})`;
    } else {
      ctx.fillStyle = i % 2 === 0 ? `rgba(255, 166, 43, ${ea})` : `rgba(255, 94, 26, ${ea})`;
    }
    ctx.beginPath();
    ctx.arc(ex, ey, er, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawCastleGate(
  ctx: CanvasRenderingContext2D,
  gateX: number,
  floorY: number,
  time: number,
  worldEndX?: number,
  dungeonBlend = 0
): void {
  ctx.save();

  // Solid dark stone fortress body stretching right from gateX to end of map
  // so sunny blue sky/clouds/outdoor hills NEVER show through the castle interior
  // while standing outside; smoothly fades out once inside to reveal the vaulted cathedral bg!
  const exteriorAlpha = Math.max(0, Math.min(1, 1 - dungeonBlend * 1.15));
  if (worldEndX && worldEndX > gateX && exteriorAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = exteriorAlpha;
    const facadeTop = -540;
    const facadeW = worldEndX - gateX;
    const fGrad = ctx.createLinearGradient(0, floorY + facadeTop, 0, floorY + 240);
    fGrad.addColorStop(0, '#140e1d');
    fGrad.addColorStop(0.55, '#1d1429');
    fGrad.addColorStop(1, '#261421');
    ctx.fillStyle = fGrad;
    ctx.fillRect(gateX, floorY + facadeTop, facadeW, 820);

    // Real chiseled dark castle stone texture on exterior fortress wall
    const tex = getTextures(ctx);
    if (tex.stoneCastle) {
      ctx.save();
      ctx.globalAlpha = 0.72;
      ctx.fillStyle = tex.stoneCastle;
      ctx.fillRect(gateX, floorY + facadeTop, Math.min(facadeW, 1280), 820);
      ctx.restore();
    }

    // Left vertical castle wall edge outline + battlements
    ctx.fillStyle = '#2f253c';
    ctx.strokeStyle = '#120b18';
    ctx.lineWidth = 3;
    ctx.fillRect(gateX - 8, floorY + facadeTop, 28, Math.abs(facadeTop) + 20);
    ctx.strokeRect(gateX - 8, floorY + facadeTop, 28, Math.abs(facadeTop) + 20);
    ctx.restore();
  }

  ctx.translate(gateX, floorY);

  // Dark arched stone keep entrance framing the doorway
  const w = 152;
  const h = 490;

  // Inner shadowy tunnel behind portcullis
  ctx.fillStyle = '#0a0610';
  ctx.beginPath();
  ctx.moveTo(-46, 0);
  ctx.lineTo(-46, -124);
  ctx.arc(0, -124, 46, Math.PI, Math.PI * 2);
  ctx.lineTo(46, 0);
  ctx.closePath();
  ctx.fill();

  // Warm torchy glow inside archway beckoning player inside
  const archGlow = ctx.createRadialGradient(0, -74, 10, 0, -74, 82);
  archGlow.addColorStop(0, 'rgba(255, 138, 43, 0.32)');
  archGlow.addColorStop(1, 'rgba(180, 40, 20, 0)');
  ctx.fillStyle = archGlow;
  ctx.fillRect(-52, -172, 104, 172);

  // Outer stone tower turret framing the entrance
  ctx.fillStyle = '#2d2438';
  ctx.strokeStyle = '#120b18';
  ctx.lineWidth = 3;

  // Left & right thick piers
  ctx.fillRect(-w / 2, -h, 30, h);
  ctx.strokeRect(-w / 2, -h, 30, h);
  ctx.fillRect(w / 2 - 30, -h, 30, h);
  ctx.strokeRect(w / 2 - 30, -h, 30, h);

  // Header facade above arch
  ctx.fillRect(-w / 2, -h, w, h - 168);
  ctx.strokeRect(-w / 2, -h, w, h - 168);

  // Carved stone brick joints on tower header so it feels crafted, never flat
  ctx.strokeStyle = 'rgba(14, 9, 20, 0.55)';
  ctx.lineWidth = 2;
  for (let by = -h + 44; by < -170; by += 42) {
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 2, by);
    ctx.lineTo(w / 2 - 2, by);
    ctx.stroke();
    const ox = Math.abs(Math.round(by / 42)) % 2 === 0 ? 0 : 28;
    for (let bx = -w / 2 + 34 + ox; bx < w / 2 - 14; bx += 56) {
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx, by + 42);
      ctx.stroke();
    }
  }

  // Stone battlements / merlons crowning the entrance tower (visible against sky)
  ctx.fillStyle = '#382c47';
  ctx.strokeStyle = '#120b18';
  ctx.lineWidth = 2.6;
  for (let mx = -w / 2 - 4; mx <= w / 2 - 20; mx += 38) {
    ctx.fillRect(mx, -h - 24, 26, 26);
    ctx.strokeRect(mx, -h - 24, 26, 26);
  }
  // High decorative gothic lancet slit above banner
  ctx.fillStyle = '#7f1d45';
  ctx.strokeStyle = '#120b18';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-11, -330);
  ctx.lineTo(-11, -366);
  ctx.quadraticCurveTo(-11, -384, 0, -390);
  ctx.quadraticCurveTo(11, -384, 11, -366);
  ctx.lineTo(11, -330);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Archway stone voussoirs
  ctx.strokeStyle = '#4e3f63';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.arc(0, -124, 50, Math.PI, Math.PI * 2);
  ctx.stroke();

  // Raised iron portcullis spikes peeking beneath arch
  ctx.strokeStyle = '#18141f';
  ctx.lineWidth = 4;
  for (let px = -34; px <= 34; px += 17) {
    ctx.beginPath();
    ctx.moveTo(px, -172);
    ctx.lineTo(px, -142);
    ctx.stroke();
  }

  // Crimson royal banner above gate
  ctx.fillStyle = '#7f1d1d';
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-26, -290);
  ctx.lineTo(26, -290);
  ctx.lineTo(26, -220);
  ctx.lineTo(0, -198);
  ctx.lineTo(-26, -220);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Gold crest diamond
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.moveTo(0, -264);
  ctx.lineTo(11, -246);
  ctx.lineTo(0, -228);
  ctx.lineTo(-11, -246);
  ctx.closePath();
  ctx.fill();

  // Twin entrance torches flanking the arch
  for (const tx of [-58, 58]) {
    drawTorch(ctx, tx, -100, time);
  }

  ctx.restore();
}

export function drawCastleProps(
  ctx: CanvasRenderingContext2D,
  castle: CastleConfig,
  time: number,
  arenaLocked: boolean
): void {
  // Hanging tattered crimson banners
  for (const b of castle.banners) {
    const wave = Math.sin(time * 2.2 + b.x * 0.03) * 4;
    ctx.save();
    ctx.translate(b.x, b.y);
    // Iron rod
    ctx.fillStyle = '#272030';
    ctx.strokeStyle = '#0e0914';
    ctx.lineWidth = 2;
    ctx.fillRect(-30, -5, 60, 10);
    ctx.strokeRect(-30, -5, 60, 10);

    // Cloth banner
    ctx.fillStyle = '#6b1824';
    ctx.strokeStyle = '#c88d2c';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-22, 4);
    ctx.lineTo(22, 4);
    ctx.lineTo(22 + wave, b.h - 24);
    ctx.lineTo(wave * 0.6, b.h);
    ctx.lineTo(-22 + wave * 0.5, b.h - 28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle faded gold emblem
    ctx.fillStyle = 'rgba(250, 204, 21, 0.72)';
    ctx.beginPath();
    ctx.moveTo(wave * 0.25, 42);
    ctx.lineTo(10 + wave * 0.25, 58);
    ctx.lineTo(wave * 0.25, 74);
    ctx.lineTo(-10 + wave * 0.25, 58);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Flickering wall sconces
  for (const t of castle.torches) {
    drawTorch(ctx, t.x, t.y, time);
  }

  // Heavy iron portcullis slamming shut behind player when boss activates
  if (arenaLocked) {
    ctx.save();
    ctx.translate(castle.arenaStartX, castle.floorY);
    const gateH = 260;

    // Overhead stone arch beam anchoring the iron gate so it never floats in mid-air
    ctx.fillStyle = '#312740';
    ctx.strokeStyle = '#120b18';
    ctx.lineWidth = 2.8;
    ctx.fillRect(-20, -gateH - 36, 40, 42);
    ctx.strokeRect(-20, -gateH - 36, 40, 42);
    ctx.fillRect(-14, -560, 28, 280);

    // Shadow backing
    ctx.fillStyle = 'rgba(15, 10, 23, 0.72)';
    ctx.fillRect(-10, -gateH, 20, gateH);

    // Vertical iron bars
    ctx.strokeStyle = '#5a5266';
    ctx.lineWidth = 5;
    for (let bx = -7; bx <= 7; bx += 14) {
      ctx.beginPath();
      ctx.moveTo(bx, -gateH);
      ctx.lineTo(bx, 0);
      ctx.stroke();
    }
    // Crossbars
    for (let by = -220; by <= -30; by += 52) {
      ctx.fillStyle = '#382f44';
      ctx.strokeStyle = '#120c18';
      ctx.lineWidth = 2;
      ctx.fillRect(-14, by, 28, 10);
      ctx.strokeRect(-14, by, 28, 10);
    }
    ctx.restore();
  }
}

function drawTorch(ctx: CanvasRenderingContext2D, x: number, y: number, time: number): void {
  const flicker = 0.88 + Math.sin(time * 16 + x * 0.7) * 0.12;
  ctx.save();
  ctx.translate(x, y);

  // Warm radial wall illumination
  const halo = ctx.createRadialGradient(0, -14, 6, 0, -14, 88 * flicker);
  halo.addColorStop(0, 'rgba(255, 168, 52, 0.34)');
  halo.addColorStop(0.5, 'rgba(255, 92, 26, 0.12)');
  halo.addColorStop(1, 'rgba(255, 64, 0, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, -14, 88 * flicker, 0, Math.PI * 2);
  ctx.fill();

  // Iron sconce bracket
  ctx.fillStyle = '#292230';
  ctx.strokeStyle = '#0e0a14';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-7, -2);
  ctx.lineTo(7, -2);
  ctx.lineTo(4, 22);
  ctx.lineTo(-4, 22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Outer orange flame
  const sway = Math.sin(time * 13 + x) * 2.5;
  ctx.fillStyle = '#ff6b1a';
  ctx.beginPath();
  ctx.moveTo(-9, -2);
  ctx.quadraticCurveTo(-10, -18, sway, -30 * flicker);
  ctx.quadraticCurveTo(10, -18, 9, -2);
  ctx.closePath();
  ctx.fill();

  // Inner bright yellow flame
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.moveTo(-4.5, -2);
  ctx.quadraticCurveTo(-5, -12, sway * 0.6, -20 * flicker);
  ctx.quadraticCurveTo(5, -12, 4.5, -2);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

export function drawLavaPool(
  ctx: CanvasRenderingContext2D,
  lava: LavaPool,
  time: number
): void {
  ctx.save();

  // Upward glowing orange heat sheen above lava surface
  const heatGrad = ctx.createLinearGradient(0, lava.y - 96, 0, lava.y + 8);
  heatGrad.addColorStop(0, 'rgba(255, 72, 0, 0)');
  heatGrad.addColorStop(1, 'rgba(255, 88, 0, 0.36)');
  ctx.fillStyle = heatGrad;
  ctx.fillRect(lava.x - 16, lava.y - 96, lava.w + 32, 104);

  // Undulating molten body
  const bodyGrad = ctx.createLinearGradient(0, lava.y, 0, lava.y + lava.h);
  bodyGrad.addColorStop(0, '#ff8c00');
  bodyGrad.addColorStop(0.24, '#e63900');
  bodyGrad.addColorStop(0.75, '#8a1400');
  bodyGrad.addColorStop(1, '#4a0800');

  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(lava.x, lava.y + lava.h);
  const step = 20;
  for (let x = 0; x <= lava.w; x += step) {
    const wave = Math.sin(time * 4.5 + (lava.x + x) * 0.055) * 4.5;
    ctx.lineTo(lava.x + x, lava.y + wave);
  }
  ctx.lineTo(lava.x + lava.w, lava.y + lava.h);
  ctx.closePath();
  ctx.fill();

  // Bright molten golden-white crest highlight
  ctx.strokeStyle = '#fff08a';
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let x = 0; x <= lava.w; x += step) {
    const wave = Math.sin(time * 4.5 + (lava.x + x) * 0.055) * 4.5;
    if (x === 0) ctx.moveTo(lava.x + x, lava.y + wave + 2);
    else ctx.lineTo(lava.x + x, lava.y + wave + 2);
  }
  ctx.stroke();

  // Drifting glowing magma crust veins inside molten body
  ctx.fillStyle = 'rgba(255, 224, 102, 0.34)';
  const veinCount = Math.max(3, Math.floor(lava.w / 120));
  for (let i = 0; i < veinCount; i++) {
    const vx = lava.x + (((i * 113 + time * 18) % Math.max(40, lava.w - 40)) + 20);
    const vy = lava.y + 18 + (i % 3) * 14;
    ctx.beginPath();
    ctx.ellipse(vx, vy, 22 + (i % 2) * 12, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Popping animated lava bubbles
  const bubbleCount = Math.max(3, Math.floor(lava.w / 100));
  for (let i = 0; i < bubbleCount; i++) {
    const cycle = (time * 1.15 + i * 0.43) % 1;
    const bx = lava.x + 42 + ((i * 97) % Math.max(60, lava.w - 84));
    const br = Math.sin(cycle * Math.PI) * 9.5;
    if (br > 1.5) {
      ctx.fillStyle = '#ffaa2b';
      ctx.strokeStyle = '#b91c1c';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(bx, lava.y + 4 - cycle * 10, br, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.restore();
}

export function drawDragonBoss(
  ctx: CanvasRenderingContext2D,
  boss: BossState,
  time: number
): void {
  const flicker = boss.invulnTimer > 0 && boss.phase !== 'defeated' && Math.floor(time * 18) % 2 === 0;
  if (flicker) {
    ctx.save();
    ctx.globalAlpha = 0.55;
  } else {
    ctx.save();
  }

  const cx = boss.x + boss.w / 2;
  const footY = boss.y + boss.h;
  ctx.translate(cx, footY);

  // Soft warm crimson contact shadow & boss presence aura
  ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 56 * boss.squashX, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  if (boss.phase === 'defeated') {
    ctx.translate(0, -96);
    ctx.scale(1, -0.82);
    ctx.rotate(Math.sin(time * 4) * 0.05);
  } else {
    ctx.scale(boss.dir * boss.squashX, boss.squashY);
  }

  const waddle = boss.active && boss.phase !== 'hurt' && boss.phase !== 'defeated' ? Math.sin(boss.walkCycle) : 0;
  const flash = boss.hitFlash > 0;
  const bodyMain = flash ? '#fff7ed' : boss.hp <= 2 ? '#b91c1c' : '#8f2438';
  const bodyDark = flash ? '#fed7aa' : '#561322';
  const bellyCol = flash ? '#ffffff' : '#f4cf7e';
  const bellyShade = flash ? '#fef3c7' : '#d89b44';
  const spineCol = flash ? '#fef08a' : '#f6b93b';

  // === CHUNKY SPIKED TAIL (behind body) ===
  ctx.fillStyle = bodyDark;
  ctx.strokeStyle = '#1d0d16';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-34, -22);
  ctx.quadraticCurveTo(-76, -12 + Math.sin(time * 5) * 6, -86, -42 + Math.sin(time * 5) * 8);
  ctx.quadraticCurveTo(-66, -34, -38, -46);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // === BACK STUBBY LEG ===
  ctx.fillStyle = bodyDark;
  ctx.beginPath();
  ctx.roundRect(-24 - waddle * 5, -24, 24, 24, 8);
  ctx.fill();
  ctx.stroke();

  // === TINY GOOFY FLIGHTLESS WING (contrasty & flaps helplessly!) ===
  const flap = Math.sin(time * (boss.phase === 'hop' ? 24 : 9)) * 0.42;
  ctx.save();
  ctx.translate(-24, -74);
  ctx.rotate(-0.35 + flap);
  ctx.fillStyle = '#c94c60';
  ctx.strokeStyle = '#1d0d16';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-28, -22, -36, 2);
  ctx.quadraticCurveTo(-22, 0, -16, 12);
  ctx.quadraticCurveTo(-7, 7, 0, 14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Warm pale inner wing membrane accent
  ctx.fillStyle = '#f4cf7e';
  ctx.beginPath();
  ctx.ellipse(-15, 0, 9, 5, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // === GOLDEN DORSAL SPINES (inviting jump target along rounded back) ===
  ctx.fillStyle = spineCol;
  ctx.strokeStyle = '#1d0d16';
  ctx.lineWidth = 2.4;
  for (const [sx, sy, rot] of [
    [-34, -76, -0.55],
    [-16, -92, -0.2],
    [4, -99, 0.05],
  ]) {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.moveTo(-7, 6);
    ctx.lineTo(0, -14);
    ctx.lineTo(7, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // === BIG FAT CHUBBY BELLY / TORSO ===
  ctx.fillStyle = bodyMain;
  ctx.strokeStyle = '#1d0d16';
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.ellipse(0, -48, 52, 46, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cream-gold ribbed chubby belly patch
  ctx.fillStyle = bellyCol;
  ctx.strokeStyle = '#6b4214';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(16, -42, 34, 34, 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Belly scale crease stripes
  ctx.strokeStyle = bellyShade;
  ctx.lineWidth = 2.2;
  for (const by of [-54, -40, -26]) {
    ctx.beginPath();
    ctx.arc(16, by, 24, 0.25, Math.PI - 0.35);
    ctx.stroke();
  }

  // === FRONT STUBBY ARM ===
  ctx.fillStyle = bodyMain;
  ctx.strokeStyle = '#1d0d16';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.ellipse(34, -48 + waddle * 3, 14, 9, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // === FRONT STUBBY LEG & CLAWS ===
  ctx.fillStyle = bodyMain;
  ctx.beginPath();
  ctx.roundRect(4 + waddle * 6, -24, 28, 24, 9);
  ctx.fill();
  ctx.stroke();
  // Little ivory toe claws
  ctx.fillStyle = '#fff8dc';
  ctx.beginPath();
  ctx.arc(27 + waddle * 6, -4, 4, 0, Math.PI * 2);
  ctx.arc(34 + waddle * 6, -5, 3.6, 0, Math.PI * 2);
  ctx.fill();

  // === ROUND HORNED DRAGON HEAD ===
  ctx.save();
  ctx.translate(22, -78 + (boss.phase === 'telegraph' ? 8 : 0));

  // Curved ivory horns
  ctx.fillStyle = '#f5ecd7';
  ctx.strokeStyle = '#1d0d16';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-12, -18);
  ctx.quadraticCurveTo(-24, -42, -6, -44);
  ctx.quadraticCurveTo(-6, -32, 0, -22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Round head + plump snout
  ctx.fillStyle = bodyMain;
  ctx.strokeStyle = '#1d0d16';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.ellipse(10, -2, 32, 26, 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cheek blush glowing hot during telegraph or low HP
  if (boss.phase === 'telegraph' || boss.hp <= 2) {
    ctx.fillStyle = 'rgba(255, 130, 32, 0.72)';
    ctx.beginPath();
    ctx.arc(14, 8, 9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Snout nostril puffing smoke during telegraph!
  ctx.fillStyle = '#2d0f18';
  ctx.beginPath();
  ctx.arc(32, -2, 3.5, 0, Math.PI * 2);
  ctx.fill();
  if (boss.phase === 'telegraph') {
    const puffR = 6 + ((time * 18) % 10);
    ctx.fillStyle = 'rgba(255, 224, 150, 0.65)';
    ctx.beginPath();
    ctx.arc(44 + puffR * 0.6, -8 - puffR * 0.4, puffR, 0, Math.PI * 2);
    ctx.fill();
  }

  // Eyes (dizzy swirls when defeated, fierce amber otherwise!)
  if (boss.phase === 'defeated') {
    ctx.strokeStyle = '#fffaf0';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(2, -13);
    ctx.lineTo(12, -3);
    ctx.moveTo(12, -13);
    ctx.lineTo(2, -3);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#1d0d16';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(10, -9, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1d0d16';
    ctx.beginPath();
    ctx.ellipse(12, -9, 2.8, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Angry slanted brow
    ctx.strokeStyle = '#1d0d16';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -17);
    ctx.lineTo(19, -12);
    ctx.stroke();
  }

  // Grinning toothy mouth
  ctx.fillStyle = '#3b0714';
  ctx.strokeStyle = '#1d0d16';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(22, 10, 11, 0, Math.PI);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Cute tiny fangs
  ctx.fillStyle = '#fffdf0';
  ctx.beginPath();
  ctx.moveTo(16, 10);
  ctx.lineTo(19, 17);
  ctx.lineTo(22, 10);
  ctx.moveTo(25, 10);
  ctx.lineTo(28, 17);
  ctx.lineTo(31, 10);
  ctx.fill();

  ctx.restore();
  ctx.restore();
}
