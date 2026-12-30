import type { BossState, DiamondProjectile, Enemy, PropDecor } from './types';

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawCrystalShard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  angle: number,
  base: string,
  mid: string,
  tip: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const g = ctx.createLinearGradient(-w / 2, 0, w / 2, -h);
  g.addColorStop(0, base);
  g.addColorStop(0.55, mid);
  g.addColorStop(1, tip);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-w * 0.5, 0);
  ctx.lineTo(-w * 0.42, -h * 0.68);
  ctx.lineTo(0, -h);
  ctx.lineTo(w * 0.42, -h * 0.64);
  ctx.lineTo(w * 0.5, 0);
  ctx.closePath();
  ctx.fill();

  // Sharp internal facet highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
  ctx.beginPath();
  ctx.moveTo(-w * 0.4, -h * 0.66);
  ctx.lineTo(0, -h);
  ctx.lineTo(w * 0.04, -h * 0.14);
  ctx.lineTo(-w * 0.36, 0);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(18, 8, 34, 0.7)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-w * 0.5, 0);
  ctx.lineTo(-w * 0.42, -h * 0.68);
  ctx.lineTo(0, -h);
  ctx.lineTo(w * 0.42, -h * 0.64);
  ctx.lineTo(w * 0.5, 0);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

function drawOreVeinCluster(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  kind: 'diamond' | 'amethyst' | 'gold' | 'emerald'
): void {
  const palettes = {
    diamond: { base: '#0891b2', mid: '#22d3ee', tip: '#cffafe', glow: 'rgba(103, 232, 249, 0.22)' },
    amethyst: { base: '#6b21a8', mid: '#a855f7', tip: '#f3e8ff', glow: 'rgba(192, 132, 252, 0.22)' },
    gold: { base: '#a16207', mid: '#facc15', tip: '#fef9c3', glow: 'rgba(250, 204, 21, 0.18)' },
    emerald: { base: '#047857', mid: '#10b981', tip: '#d1fae5', glow: 'rgba(52, 211, 153, 0.18)' },
  } as const;
  const pal = palettes[kind];

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Soft rock halo behind embedded vein
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 28);
  glow.addColorStop(0, pal.glow);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 28, 0, Math.PI * 2);
  ctx.fill();

  // Faceted embedded ore gems
  const shards: [number, number, number, number, number][] = [
    [-8, 5, 7, 15, -0.45],
    [1, 3, 9, 19, 0.12],
    [9, 6, 7, 13, 0.55],
    [-2, -1, 5, 11, -0.15],
  ];
  for (const [sx, sy, sw, sh, ang] of shards) {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(ang);
    ctx.fillStyle = pal.mid;
    ctx.beginPath();
    ctx.moveTo(0, -sh * 0.55);
    ctx.lineTo(sw * 0.6, 0);
    ctx.lineTo(0, sh * 0.55);
    ctx.lineTo(-sw * 0.6, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = pal.tip;
    ctx.beginPath();
    ctx.moveTo(0, -sh * 0.55);
    ctx.lineTo(sw * 0.12, 0);
    ctx.lineTo(-sw * 0.55, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

interface MinesBgCache {
  farWall: HTMLCanvasElement;
  midWall: HTMLCanvasElement;
  tileW: number;
  midW: number;
  height: number;
}

let cachedMinesBg: MinesBgCache | null = null;

function buildMinesBgCache(targetH: number): MinesBgCache {
  const height = Math.max(420, Math.min(900, Math.round(targetH / 20) * 20));
  const tileW = 960;
  const midW = 1080;

  // FAR LAYER: Deep moody purple-indigo cavern arches, distant stalactites & rich diamond/ore veins
  const farWall = document.createElement('canvas');
  farWall.width = tileW;
  farWall.height = height;
  const fctx = farWall.getContext('2d');
  if (fctx) {
    const r = rng(4242);

    // Subtle stratified cave wall ridges
    fctx.fillStyle = '#140a26';
    fctx.fillRect(0, 0, tileW, height);

    const wallGrad = fctx.createLinearGradient(0, 0, 0, height);
    wallGrad.addColorStop(0, '#0a0516');
    wallGrad.addColorStop(0.28, '#1a0e33');
    wallGrad.addColorStop(0.62, '#2a1647');
    wallGrad.addColorStop(1, '#120821');
    fctx.fillStyle = wallGrad;
    fctx.fillRect(0, 0, tileW, height);

    // Soft violet cavern fog shafts / recessed glowing chambers
    for (let i = 0; i < 4; i++) {
      const gx = 120 + i * 240;
      const gy = height * (0.42 + (i % 2) * 0.1);
      const rg = fctx.createRadialGradient(gx, gy, 24, gx, gy, 195);
      rg.addColorStop(0, i % 2 === 0 ? 'rgba(139, 92, 246, 0.2)' : 'rgba(34, 211, 238, 0.14)');
      rg.addColorStop(1, 'rgba(20, 10, 38, 0)');
      fctx.fillStyle = rg;
      fctx.fillRect(gx - 200, gy - 200, 400, 400);
    }

    // Cracked geological strata lines across background stone
    fctx.strokeStyle = 'rgba(10, 4, 20, 0.42)';
    fctx.lineWidth = 2;
    for (let y = 60; y < height - 60; y += 54) {
      fctx.beginPath();
      fctx.moveTo(0, y);
      for (let x = 0; x <= tileW; x += 60) {
        fctx.lineTo(x, y + Math.sin((x / tileW) * Math.PI * 4 + y * 0.08) * 9);
      }
      fctx.stroke();
    }

    // Carved distant cavern arches / rock ribs
    fctx.fillStyle = '#120922';
    for (let x = 0; x < tileW; x += 320) {
      fctx.beginPath();
      fctx.moveTo(x - 36, height);
      fctx.lineTo(x - 28, 0);
      fctx.lineTo(x + 28, 0);
      fctx.lineTo(x + 36, height);
      fctx.closePath();
      fctx.fill();
      // Subtle rim highlight on rock ribs
      fctx.fillStyle = 'rgba(167, 139, 250, 0.08)';
      fctx.fillRect(x + 22, 0, 5, height);
      fctx.fillStyle = '#120922';
    }

    // Hanging ceiling stalactites
    fctx.fillStyle = '#0d061a';
    fctx.beginPath();
    fctx.moveTo(0, 0);
    for (let x = 0; x <= tileW; x += 32) {
      const drop = 42 + Math.abs(Math.sin(x * 0.025)) * 68 + (x % 64 === 0 ? 28 : 0);
      fctx.lineTo(x, drop);
      fctx.lineTo(x + 16, 20 + Math.abs(Math.cos(x * 0.03)) * 22);
    }
    fctx.lineTo(tileW, 0);
    fctx.closePath();
    fctx.fill();

    // Abundant far-wall diamond, amethyst, gold & emerald ore seams!
    const kinds = ['diamond', 'amethyst', 'diamond', 'gold', 'amethyst', 'emerald'] as const;
    for (let i = 0; i < 24; i++) {
      const ox = 36 + r() * (tileW - 72);
      const oy = 115 + r() * (height - 230);
      const sc = 0.72 + r() * 0.65;
      drawOreVeinCluster(fctx, ox, oy, sc, kinds[i % kinds.length]);
    }
  }

  // MID LAYER: Dark-violet rock pillars, timber mine supports & larger glowing ore deposits
  const midWall = document.createElement('canvas');
  midWall.width = midW;
  midWall.height = height;
  const mctx = midWall.getContext('2d');
  if (mctx) {
    const r = rng(7788);

    // Background rock silhouettes rising at bottom
    mctx.fillStyle = '#180d2c';
    mctx.beginPath();
    mctx.moveTo(0, height);
    for (let x = 0; x <= midW; x += 36) {
      const y = height - 110 - Math.abs(Math.sin(x * 0.0087)) * 62 - (x % 108 === 0 ? 18 : 0);
      mctx.lineTo(x, y);
    }
    mctx.lineTo(midW, height);
    mctx.closePath();
    mctx.fill();

    // Timber cross-beamed mine gallery arches
    for (let x = 135; x < midW; x += 360) {
      mctx.fillStyle = '#2c1824';
      mctx.fillRect(x - 12, 0, 24, height);
      // Warm rim lighting on inner edge of timber
      mctx.fillStyle = 'rgba(251, 191, 36, 0.09)';
      mctx.fillRect(x + 9, 0, 3, height);
      // Cross-beam near ceiling
      mctx.fillStyle = '#2a1622';
      mctx.fillRect(x - 180, 56, 360, 18);
      // Hanging warm miner lantern under beam
      const lx = x + 100;
      const ly = 86;
      const lg = mctx.createRadialGradient(lx, ly, 3, lx, ly, 92);
      lg.addColorStop(0, 'rgba(253, 224, 71, 0.3)');
      lg.addColorStop(0.45, 'rgba(217, 119, 6, 0.11)');
      lg.addColorStop(1, 'rgba(0,0,0,0)');
      mctx.fillStyle = lg;
      mctx.beginPath();
      mctx.arc(lx, ly, 92, 0, Math.PI * 2);
      mctx.fill();
      mctx.fillStyle = '#fef08a';
      mctx.beginPath();
      mctx.roundRect(lx - 4, ly - 6, 8, 12, 2);
      mctx.fill();
    }

    // Large embedded crystalline diamond & amethyst geodes along mid-layer ledges
    for (let i = 0; i < 12; i++) {
      const gx = 55 + i * 88 + (r() - 0.5) * 28;
      const gy = height - 115 - r() * 200;
      drawOreVeinCluster(
        mctx,
        gx,
        gy,
        0.95 + r() * 0.55,
        i % 3 === 0 ? 'diamond' : i % 3 === 1 ? 'amethyst' : 'gold'
      );
    }
  }

  return { farWall, midWall, tileW, midW, height };
}

export function drawMinesBg(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  camX: number,
  time: number,
  alpha: number
): void {
  if (alpha <= 0.01) return;

  if (!cachedMinesBg || Math.abs(cachedMinesBg.height - height) > 40) {
    cachedMinesBg = buildMinesBgCache(height);
  }
  const cache = cachedMinesBg;

  ctx.save();
  ctx.globalAlpha = alpha;

  // Tile cached far cavern wall (rich rock strata + diamond/amethyst/gold/emerald veins)
  const farOffset = ((camX * 0.14) % cache.tileW + cache.tileW) % cache.tileW;
  for (let x = -farOffset; x < width; x += cache.tileW) {
    ctx.drawImage(cache.farWall, Math.floor(x), 0, cache.tileW, height);
  }

  // Tile cached mid timber & geode layer
  const midOffset = ((camX * 0.3) % cache.midW + cache.midW) % cache.midW;
  for (let x = -midOffset; x < width; x += cache.midW) {
    ctx.drawImage(cache.midWall, Math.floor(x), 0, cache.midW, height);
  }

  // Subtle ambient violet-cyan cave mist near floor
  const mist = ctx.createLinearGradient(0, height - 190, 0, height);
  mist.addColorStop(0, 'rgba(139, 92, 246, 0)');
  mist.addColorStop(0.65, 'rgba(139, 92, 246, 0.11)');
  mist.addColorStop(1, 'rgba(103, 232, 249, 0.16)');
  ctx.fillStyle = mist;
  ctx.fillRect(0, height - 190, width, 190);

  // Twinkling floating diamond dust & violet spores
  for (let i = 0; i < 26; i++) {
    const px = (((i * 173 + Math.sin(time * 0.7 + i * 1.9) * 24 - camX * 0.36) % (width + 40)) + (width + 40)) % (width + 40) - 20;
    const py = (((i * 97 - time * (6 + (i % 3) * 2.5)) % (height * 0.88)) + height * 0.88) % (height * 0.88) + 24;
    const pulse = 0.25 + 0.75 * Math.abs(Math.sin(time * (2.2 + (i % 3) * 0.8) + i * 1.7));
    const sz = 1.6 + (i % 3) * 1.05;
    ctx.fillStyle =
      i % 3 === 0
        ? `rgba(165, 243, 252, ${pulse})`
        : i % 3 === 1
          ? `rgba(216, 180, 254, ${pulse})`
          : `rgba(253, 224, 71, ${pulse * 0.85})`;
    ctx.beginPath();
    ctx.moveTo(px, py - sz);
    ctx.lineTo(px + sz * 0.8, py);
    ctx.lineTo(px, py + sz);
    ctx.lineTo(px - sz * 0.8, py);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Grounded mountainside stone-and-timber minehead portal framing the stepped descent
 * from the Sacred Glade down into the dark-violet underground Mines.
 */
export function drawMinesEntranceShaft(
  ctx: CanvasRenderingContext2D,
  descentStartX: number,
  descentEndX: number,
  floorY: number,
  time: number
): void {
  const portalY = 336;
  const portalCenterX = descentStartX + 68;
  const portalW = 148;
  const portalH = 178;

  ctx.save();

  // 1) Organic mossy mountainside cliff housing the mine tunnel (no crooked floating purple slab!)
  const cliffGrad = ctx.createLinearGradient(descentStartX - 24, 96, descentStartX + 260, floorY + 20);
  cliffGrad.addColorStop(0, '#3a3446');
  cliffGrad.addColorStop(0.35, '#251f33');
  cliffGrad.addColorStop(0.72, '#181124');
  cliffGrad.addColorStop(1, '#100a1a');

  ctx.fillStyle = cliffGrad;
  ctx.strokeStyle = '#0c0714';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(descentStartX - 28, portalY + 8);
  ctx.lineTo(descentStartX - 18, portalY - 122);
  ctx.quadraticCurveTo(descentStartX + 12, portalY - 210, descentStartX + 95, portalY - 226);
  ctx.lineTo(descentStartX + 215, portalY - 222);
  ctx.quadraticCurveTo(descentStartX + 350, portalY - 208, descentStartX + 495, portalY - 160);
  ctx.quadraticCurveTo(descentEndX - 150, 210, descentEndX + 140, 232);
  ctx.lineTo(descentEndX + 190, floorY + 8);
  ctx.lineTo(descentStartX - 28, floorY + 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Subtle horizontal geological rock strata lines across the cliff face
  ctx.strokeStyle = 'rgba(148, 130, 178, 0.14)';
  ctx.lineWidth = 2;
  const strataYs = [152, 198, 248, 302];
  for (const sy of strataYs) {
    ctx.beginPath();
    ctx.moveTo(descentStartX - 8, sy);
    ctx.quadraticCurveTo(descentStartX + 140, sy - 6, descentStartX + 310, sy + 16);
    ctx.quadraticCurveTo(descentStartX + 470, sy + 32, descentEndX - 140, sy + 72);
    ctx.stroke();
  }

  // Lush forest moss cap & hanging vines draping gracefully over the cliff entrance lip
  ctx.fillStyle = '#2d6a4f';
  ctx.beginPath();
  ctx.moveTo(descentStartX - 24, portalY - 118);
  ctx.quadraticCurveTo(descentStartX + 14, portalY - 214, descentStartX + 96, portalY - 228);
  ctx.lineTo(descentStartX + 192, portalY - 222);
  ctx.lineTo(descentStartX + 186, portalY - 204);
  ctx.quadraticCurveTo(descentStartX + 112, portalY - 206, descentStartX + 42, portalY - 188);
  ctx.quadraticCurveTo(descentStartX + 2, portalY - 162, descentStartX - 12, portalY - 110);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#40916c';
  ctx.beginPath();
  ctx.moveTo(descentStartX + 8, portalY - 196);
  ctx.quadraticCurveTo(descentStartX + 58, portalY - 220, descentStartX + 132, portalY - 220);
  ctx.quadraticCurveTo(descentStartX + 76, portalY - 210, descentStartX + 18, portalY - 184);
  ctx.closePath();
  ctx.fill();

  // Delicate hanging mossy vines beside the arch
  ctx.strokeStyle = '#40916c';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  for (const [vx, vy, len] of [
    [descentStartX - 6, portalY - 196, 46],
    [descentStartX + 6, portalY - 208, 30],
    [descentStartX + 136, portalY - 214, 38],
  ]) {
    const sway = Math.sin(time * 1.9 + vx * 0.05) * 3;
    ctx.beginPath();
    ctx.moveTo(vx, vy);
    ctx.quadraticCurveTo(vx + sway * 0.5, vy + len * 0.55, vx + sway, vy + len);
    ctx.stroke();
  }

  // Subtle recessed dark cavern interior mouth behind timber arch
  ctx.fillStyle = '#07040d';
  ctx.beginPath();
  ctx.moveTo(portalCenterX - 58, portalY + 2);
  ctx.lineTo(portalCenterX - 58, portalY - 110);
  ctx.arc(portalCenterX, portalY - 110, 58, Math.PI, 0, false);
  ctx.lineTo(portalCenterX + 58, portalY + 2);
  ctx.closePath();
  ctx.fill();

  // Carved stone voussoir arch blocks curving around the tunnel opening
  const archCount = 9;
  for (let i = 0; i < archCount; i++) {
    const a = Math.PI + (i / (archCount - 1)) * Math.PI;
    const ax = portalCenterX + Math.cos(a) * 64;
    const ay = portalY - 110 + Math.sin(a) * 64;
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(a + Math.PI / 2);
    ctx.fillStyle = i % 2 === 0 ? '#504661' : '#403652';
    ctx.strokeStyle = '#140e1f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-12, -10, 24, 20, 3);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Soft warm dusk light shaft streaming gently from tunnel mouth down the stairs
  const beamGrad = ctx.createLinearGradient(portalCenterX, portalY - 120, descentStartX + 460, floorY);
  beamGrad.addColorStop(0, 'rgba(254, 240, 138, 0.14)');
  beamGrad.addColorStop(0.55, 'rgba(192, 132, 252, 0.06)');
  beamGrad.addColorStop(1, 'rgba(192, 132, 252, 0)');
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(portalCenterX + 20, portalY - 140);
  ctx.lineTo(portalCenterX + 60, portalY + 2);
  ctx.lineTo(descentStartX + 520, floorY);
  ctx.lineTo(descentStartX + 320, portalY - 20);
  ctx.closePath();
  ctx.fill();

  // Heavy weathered oak timber portal beams flush on md_up4 (portalY = 336)
  const leftPostX = portalCenterX - portalW / 2;
  const rightPostX = portalCenterX + portalW / 2 - 22;
  ctx.fillStyle = '#5a3822';
  ctx.strokeStyle = '#1c0f08';
  ctx.lineWidth = 2.8;
  // Twin uprights
  ctx.fillRect(leftPostX, portalY - portalH, 22, portalH + 4);
  ctx.strokeRect(leftPostX, portalY - portalH, 22, portalH + 4);
  ctx.fillRect(rightPostX, portalY - portalH, 22, portalH + 4);
  ctx.strokeRect(rightPostX, portalY - portalH, 22, portalH + 4);
  // Subtle wood highlight bevel on inner edges
  ctx.fillStyle = '#7c4f31';
  ctx.fillRect(leftPostX + 15, portalY - portalH + 4, 4, portalH - 8);
  ctx.fillRect(rightPostX + 3, portalY - portalH + 4, 4, portalH - 8);

  // Angled diagonal knee braces
  ctx.strokeStyle = '#4c2f1c';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(leftPostX + 16, portalY - portalH + 56);
  ctx.lineTo(leftPostX + 48, portalY - portalH + 16);
  ctx.moveTo(rightPostX + 6, portalY - portalH + 56);
  ctx.lineTo(rightPostX - 26, portalY - portalH + 16);
  ctx.stroke();

  // Heavy top lintel crossbeam + protective stone cap
  ctx.fillStyle = '#643f27';
  ctx.strokeStyle = '#1c0f08';
  ctx.lineWidth = 2.8;
  ctx.fillRect(leftPostX - 16, portalY - portalH - 18, portalW + 32, 26);
  ctx.strokeRect(leftPostX - 16, portalY - portalH - 18, portalW + 32, 26);

  // Iron reinforcing brackets & rivets
  ctx.fillStyle = '#2d2638';
  for (const bx of [leftPostX - 1, rightPostX - 1]) {
    ctx.fillRect(bx, portalY - portalH + 6, 24, 12);
    ctx.fillRect(bx, portalY - 26, 24, 12);
    ctx.fillStyle = '#9ca3af';
    ctx.beginPath();
    ctx.arc(bx + 6, portalY - portalH + 12, 1.8, 0, Math.PI * 2);
    ctx.arc(bx + 18, portalY - portalH + 12, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2d2638';
  }

  // Purely visual emblem crest above arch (crossed pickaxes + glowing diamond — NO text!)
  const emblemX = portalCenterX;
  const emblemY = portalY - portalH - 6;
  ctx.save();
  ctx.translate(emblemX, emblemY);
  ctx.fillStyle = '#2c203b';
  ctx.strokeStyle = '#7e699b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-24, -18, 48, 36, 9);
  ctx.fill();
  ctx.stroke();
  // Crossed iron pickaxes
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-12, 10);
  ctx.lineTo(12, -10);
  ctx.moveTo(12, 10);
  ctx.lineTo(-12, -10);
  ctx.stroke();
  // Sparkling cyan diamond center
  ctx.fillStyle = '#67e8f9';
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(8, 0);
  ctx.lineTo(0, 10);
  ctx.lineTo(-8, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ecfeff';
  ctx.beginPath();
  ctx.moveTo(0, -7);
  ctx.lineTo(3, -1);
  ctx.lineTo(0, 3);
  ctx.lineTo(-3, -1);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Flanking brass miner lanterns on portal uprights
  for (const side of [-1, 1]) {
    const sway = Math.sin(time * 2.2 + side * 1.1) * 2.5;
    const lx = portalCenterX + side * 86 + sway;
    const ly = portalY - 122;
    const glow = ctx.createRadialGradient(lx, ly, 3, lx, ly, 66);
    glow.addColorStop(0, 'rgba(254, 240, 138, 0.56)');
    glow.addColorStop(0.5, 'rgba(245, 158, 11, 0.16)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, ly, 66, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#1f1612';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(portalCenterX + side * 84, portalY - 148);
    ctx.lineTo(lx, ly - 8);
    ctx.stroke();

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.roundRect(lx - 5.5, ly - 7, 11, 15, 3);
    ctx.fill();
    ctx.stroke();
  }

  // Stepped timber gallery frames descending flush onto md_dn1, md_dn2, md_dn3
  const stepFrames: [number, number, number][] = [
    [31775, 392, 232],
    [31940, 448, 250],
    [32105, 504, 266],
    [32285, floorY, 274],
  ];
  for (let i = 0; i < stepFrames.length; i++) {
    const [fx, fy, topY] = stepFrames[i];
    ctx.fillStyle = '#3f2618';
    ctx.strokeStyle = '#140908';
    ctx.lineWidth = 2.2;
    ctx.fillRect(fx - 8, topY, 16, fy - topY + 6);
    ctx.strokeRect(fx - 8, topY, 16, fy - topY + 6);

    // Subtle ore vein sparkling behind every other support beam
    if (i % 2 === 0) {
      drawOreVeinCluster(ctx, fx + 46, topY + 54, 0.65, i === 0 ? 'diamond' : 'amethyst');
    }

    // Swinging warm lantern under each gallery post
    const sway = Math.sin(time * 2.0 + i * 1.35) * 3;
    const lx = fx + 18 + sway;
    const ly = topY + 42;
    const glow = ctx.createRadialGradient(lx, ly, 3, lx, ly, 72);
    glow.addColorStop(0, 'rgba(254, 240, 138, 0.45)');
    glow.addColorStop(0.5, 'rgba(245, 158, 11, 0.14)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, ly, 72, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#1f1612';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(fx + 10, topY + 12);
    ctx.lineTo(lx, ly - 7);
    ctx.stroke();

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.roundRect(lx - 5, ly - 7, 10, 14, 2.5);
    ctx.fill();
    ctx.stroke();
  }

  // Timber rail ties running neatly along the descent ledge tops
  ctx.fillStyle = '#7e7396';
  for (const [rx, ry, rw] of [
    [31540, 333, 160],
    [31700, 389, 165],
    [31865, 445, 165],
    [32030, 501, 165],
  ]) {
    ctx.fillRect(rx + 4, ry, rw - 8, 3);
  }

  ctx.restore();
}

/**
 * Amethyst-iron barrier sealing the Ore Golem boss arena until defeated.
 */
export function drawMinesExitGate(
  ctx: CanvasRenderingContext2D,
  gateX: number,
  floorY: number,
  time: number,
  openAmount: number
): void {
  const closedFrac = 1 - Math.max(0, Math.min(1, openAmount));
  ctx.save();
  ctx.translate(gateX, floorY);

  // Heavy basalt arch frame
  ctx.fillStyle = '#24163b';
  ctx.strokeStyle = '#0e071a';
  ctx.lineWidth = 3;
  ctx.fillRect(-16, -240, 32, 240);
  ctx.strokeRect(-16, -240, 32, 240);
  ctx.fillRect(-26, -258, 52, 24);
  ctx.strokeRect(-26, -258, 52, 24);

  if (closedFrac > 0.02) {
    const h = 228 * closedFrac;
    const pulse = 0.55 + 0.35 * Math.sin(time * 5.2);
    // Glowing amethyst energy bars
    const barGrad = ctx.createLinearGradient(0, -h, 0, 0);
    barGrad.addColorStop(0, `rgba(103, 232, 249, ${0.82 * pulse})`);
    barGrad.addColorStop(0.5, `rgba(168, 85, 247, ${0.88 * pulse})`);
    barGrad.addColorStop(1, `rgba(103, 232, 249, ${0.82 * pulse})`);
    ctx.fillStyle = barGrad;
    ctx.fillRect(-6, -h, 12, h);

    // Horizontal iron lock bands
    ctx.fillStyle = '#3b2854';
    for (let y = -48; y > -h + 10; y -= 58) {
      ctx.fillRect(-11, y - 5, 22, 10);
    }
  }

  ctx.restore();
}

export function drawMinesDecor(ctx: CanvasRenderingContext2D, d: PropDecor, time: number): boolean {
  if (
    d.kind !== 'mbeam' &&
    d.kind !== 'mdiamond' &&
    d.kind !== 'mamethyst' &&
    d.kind !== 'more' &&
    d.kind !== 'mlantern' &&
    d.kind !== 'mcart' &&
    d.kind !== 'mrail' &&
    d.kind !== 'msign'
  ) {
    return false;
  }

  if (d.kind === 'mbeam') {
    ctx.fillStyle = '#3d241c';
    ctx.strokeStyle = '#140b0e';
    ctx.lineWidth = 2.4;
    ctx.fillRect(-52, -230, 14, 230);
    ctx.strokeRect(-52, -230, 14, 230);
    ctx.fillRect(38, -230, 14, 230);
    ctx.strokeRect(38, -230, 14, 230);
    ctx.fillRect(-62, -236, 124, 16);
    ctx.strokeRect(-62, -236, 124, 16);
    // Diagonal corner braces
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#4e2e23';
    ctx.beginPath();
    ctx.moveTo(-40, -184);
    ctx.lineTo(-14, -222);
    ctx.moveTo(40, -184);
    ctx.lineTo(14, -222);
    ctx.stroke();
  } else if (d.kind === 'mdiamond') {
    const pulse = 0.72 + 0.28 * Math.sin(time * 3.2 + d.x * 0.03);
    const glow = ctx.createRadialGradient(0, -24, 4, 0, -24, 54);
    glow.addColorStop(0, `rgba(103, 232, 249, ${0.34 * pulse})`);
    glow.addColorStop(1, 'rgba(34, 211, 238, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -24, 54, 0, Math.PI * 2);
    ctx.fill();

    drawCrystalShard(ctx, -16, 0, 13, 34, -0.34, '#0e7490', '#22d3ee', '#ecfeff');
    drawCrystalShard(ctx, 16, 0, 12, 30, 0.36, '#0e7490', '#06b6d4', '#cffafe');
    drawCrystalShard(ctx, 0, 0, 18, 52, 0.04, '#0891b2', '#67e8f9', '#ffffff');
  } else if (d.kind === 'mamethyst') {
    const pulse = 0.7 + 0.3 * Math.sin(time * 2.6 + d.x * 0.025);
    const glow = ctx.createRadialGradient(0, -26, 4, 0, -26, 56);
    glow.addColorStop(0, `rgba(192, 132, 252, ${0.36 * pulse})`);
    glow.addColorStop(1, 'rgba(168, 85, 247, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -26, 56, 0, Math.PI * 2);
    ctx.fill();

    drawCrystalShard(ctx, -17, 0, 14, 38, -0.38, '#581c87', '#a855f7', '#f5d0fe');
    drawCrystalShard(ctx, 18, 0, 14, 34, 0.4, '#4c1d95', '#9333ea', '#f3e8ff');
    drawCrystalShard(ctx, -2, 0, 19, 54, -0.04, '#6b21a8', '#c084fc', '#fae8ff');
  } else if (d.kind === 'more') {
    // Dark basalt rock mound encrusted with glittering diamond/gold/emerald ore
    ctx.fillStyle = '#26193b';
    ctx.strokeStyle = '#0f081c';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-26, 0);
    ctx.lineTo(-22, -20);
    ctx.lineTo(-6, -32);
    ctx.lineTo(14, -26);
    ctx.lineTo(26, -10);
    ctx.lineTo(26, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const kind = d.variant % 3 === 0 ? 'diamond' : d.variant % 3 === 1 ? 'gold' : 'emerald';
    drawOreVeinCluster(ctx, -2, -16, 0.85, kind);
  } else if (d.kind === 'mlantern') {
    const sway = Math.sin(time * 2.2 + d.x * 0.02) * 3;
    ctx.fillStyle = '#472a1e';
    ctx.strokeStyle = '#180c09';
    ctx.lineWidth = 2;
    ctx.fillRect(-4, -84, 8, 84);
    ctx.strokeRect(-4, -84, 8, 84);
    ctx.fillRect(-4, -84, 24, 6);
    ctx.strokeRect(-4, -84, 24, 6);

    const lx = 18 + sway * 0.5;
    const ly = -64;
    const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 58);
    glow.addColorStop(0, 'rgba(253, 224, 71, 0.48)');
    glow.addColorStop(0.5, 'rgba(245, 158, 11, 0.14)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, ly, 58, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.roundRect(lx - 6, ly - 8, 12, 16, 3);
    ctx.fill();
    ctx.stroke();
  } else if (d.kind === 'mrail') {
    // Timber sleeper ties + steel rails lying on cavern floor
    ctx.fillStyle = '#3b241c';
    for (let rx = -44; rx <= 44; rx += 22) {
      ctx.fillRect(rx - 4, -5, 8, 6);
    }
    ctx.fillStyle = '#7e7396';
    ctx.fillRect(-52, -7, 104, 3);
  } else if (d.kind === 'mcart') {
    // Short rail below
    ctx.fillStyle = '#7e7396';
    ctx.fillRect(-44, -4, 88, 3);
    // Overflowing diamonds & amethyst heap inside cart
    drawCrystalShard(ctx, -12, -30, 12, 22, -0.35, '#0891b2', '#22d3ee', '#ecfeff');
    drawCrystalShard(ctx, 4, -30, 14, 26, 0.08, '#6b21a8', '#c084fc', '#f5d0fe');
    drawCrystalShard(ctx, 16, -30, 11, 20, 0.4, '#0891b2', '#67e8f9', '#ffffff');
    // Iron minecart tub
    ctx.fillStyle = '#362c47';
    ctx.strokeStyle = '#120a1f';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-34, -34);
    ctx.lineTo(34, -34);
    ctx.lineTo(26, -8);
    ctx.lineTo(-26, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#625478';
    ctx.fillRect(-35, -36, 70, 5);
    ctx.strokeRect(-35, -36, 70, 5);
    // Spoked iron wheels
    for (const wx of [-18, 18]) {
      ctx.fillStyle = '#1f162c';
      ctx.beginPath();
      ctx.arc(wx, -6, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#9ca3af';
      ctx.beginPath();
      ctx.arc(wx, -6, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (d.kind === 'msign') {
    ctx.fillStyle = '#472a1e';
    ctx.strokeStyle = '#160c0e';
    ctx.lineWidth = 2;
    ctx.fillRect(-4, -44, 8, 44);
    ctx.strokeRect(-4, -44, 8, 44);
    ctx.fillStyle = '#2e1d42';
    ctx.beginPath();
    ctx.roundRect(-24, -62, 48, 26, 6);
    ctx.fill();
    ctx.stroke();
    // Little cyan diamond emblem on signpost
    ctx.fillStyle = '#67e8f9';
    ctx.beginPath();
    ctx.moveTo(0, -57);
    ctx.lineTo(9, -49);
    ctx.lineTo(0, -41);
    ctx.lineTo(-9, -49);
    ctx.closePath();
    ctx.fill();
  }

  return true;
}

export function drawMinesEnemy(ctx: CanvasRenderingContext2D, e: Enemy, time: number): boolean {
  if (e.kind !== 'bat' && e.kind !== 'crystal_slime' && e.kind !== 'ore_beetle') {
    return false;
  }

  const flash = e.hitFlash > 0;

  if (e.kind === 'bat') {
    const flap = Math.sin(time * 16 + e.phase) * 0.58;
    const hoverY = -18 + Math.sin(time * 5 + e.phase) * 2;
    ctx.save();
    ctx.translate(0, hoverY);

    // Leathery dark-violet bat wings
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      ctx.rotate(flap);
      ctx.fillStyle = flash ? '#ffffff' : '#4c1d95';
      ctx.strokeStyle = '#140826';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(6, -2);
      ctx.quadraticCurveTo(22, -16, 30, -2);
      ctx.quadraticCurveTo(20, 4, 16, 10);
      ctx.quadraticCurveTo(10, 4, 6, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Chubby fuzzy body
    ctx.fillStyle = flash ? '#ffffff' : '#2e1065';
    ctx.strokeStyle = '#120624';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Pointy bat ears
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 5, -9);
      ctx.lineTo(side * 12, -21);
      ctx.lineTo(side * 13, -7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Glowing cyan cave eyes & tiny fangs
    ctx.fillStyle = '#67e8f9';
    ctx.beginPath();
    ctx.arc(-5, -2, 3, 0, Math.PI * 2);
    ctx.arc(5, -2, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-4, 5);
    ctx.lineTo(-2.5, 9.5);
    ctx.lineTo(-1, 5);
    ctx.moveTo(1, 5);
    ctx.lineTo(2.5, 9.5);
    ctx.lineTo(4, 5);
    ctx.fill();
    ctx.restore();
  } else if (e.kind === 'crystal_slime') {
    const squish = Math.sin(e.phase * 1.4) * 0.1;
    ctx.save();
    ctx.scale(1 + squish, 1 - squish);

    // Subtle glowing amethyst aura
    const glow = ctx.createRadialGradient(0, -18, 4, 0, -18, 30);
    glow.addColorStop(0, 'rgba(192, 132, 252, 0.35)');
    glow.addColorStop(1, 'rgba(192, 132, 252, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -18, 30, 0, Math.PI * 2);
    ctx.fill();

    // Translucent crystal jelly dome
    const grad = ctx.createRadialGradient(-6, -24, 4, 0, -16, 26);
    grad.addColorStop(0, flash ? '#ffffff' : '#e879f9');
    grad.addColorStop(0.55, flash ? '#ffffff' : '#7e22ce');
    grad.addColorStop(1, flash ? '#ffffff' : '#3b0764');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#18062b';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-22, 0);
    ctx.quadraticCurveTo(-24, -34, 0, -34);
    ctx.quadraticCurveTo(24, -34, 22, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Embedded cyan crystal shards poking out of top
    drawCrystalShard(ctx, -8, -28, 7, 14, -0.35, '#0e7490', '#22d3ee', '#ecfeff');
    drawCrystalShard(ctx, 8, -27, 8, 16, 0.28, '#0891b2', '#67e8f9', '#ffffff');

    // Cute fierce glowing eyes
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(5, -14, 3.6, 0, Math.PI * 2);
    ctx.arc(14, -14, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a0826';
    ctx.beginPath();
    ctx.arc(6, -14, 1.6, 0, Math.PI * 2);
    ctx.arc(15, -14, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (e.kind === 'ore_beetle') {
    const legSwing = Math.sin(e.phase * 1.8) * 3.5;
    // Short stone legs
    ctx.fillStyle = '#1f142e';
    for (const lx of [-14, -4, 6, 14]) {
      ctx.beginPath();
      ctx.ellipse(lx, -3 + (lx > 0 ? legSwing : -legSwing) * 0.4, 4, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Glowing cyan ore spike on back
    drawCrystalShard(ctx, -8, -26, 10, 20, -0.3, '#0e7490', '#22d3ee', '#ecfeff');
    drawCrystalShard(ctx, 2, -28, 9, 16, 0.15, '#6b21a8', '#c084fc', '#fae8ff');

    // Heavy armored basalt shell
    ctx.fillStyle = flash ? '#ffffff' : '#31214a';
    ctx.strokeStyle = '#110820';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, -16, 22, 16, 0, Math.PI, Math.PI * 2);
    ctx.lineTo(22, -6);
    ctx.lineTo(-22, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Rim highlight & angry cyan eye
    ctx.strokeStyle = 'rgba(196, 181, 253, 0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-4, -18, 12, Math.PI * 1.1, Math.PI * 1.65);
    ctx.stroke();
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.arc(13, -15, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#082f49';
    ctx.beginPath();
    ctx.arc(14, -15, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  return true;
}

/**
 * Monumental 8-HP Ore Golem Boss ("Рудный голем") guarding the final chamber of the Mines.
 */
export function drawOreGolemBoss(
  ctx: CanvasRenderingContext2D,
  boss: BossState,
  time: number
): void {
  const cx = boss.x + boss.w / 2;
  const bottomY = boss.y + boss.h;
  const damageRatio = 1 - boss.hp / Math.max(1, boss.maxHp); // 0..1 across 8 stomps
  const flash = boss.hitFlash > 0;
  const defeated = boss.phase === 'defeated';
  const stompCycle = Math.sin(boss.walkCycle);
  const armSwing = boss.phase === 'charge' ? Math.sin(boss.walkCycle * 1.6) * 18 : stompCycle * 10;
  const bob = boss.grounded ? Math.abs(stompCycle) * -5 : 0;

  ctx.save();
  ctx.translate(cx, bottomY);

  // Ground contact shadow
  ctx.fillStyle = 'rgba(10, 4, 20, 0.46)';
  ctx.beginPath();
  ctx.ellipse(0, 2, boss.w * 0.56 * boss.squashX, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  if (defeated) {
    ctx.globalAlpha = Math.max(0.28, boss.defeatTimer / 1.25);
    ctx.translate(0, -10);
    ctx.scale(1.18, 0.42);
  } else {
    ctx.scale(boss.squashX * boss.dir, boss.squashY);
  }

  // Pulsing cyan/amethyst energy aura around core (shifts warmer magenta as HP drops!)
  const pulse = 0.65 + 0.35 * Math.sin(time * (4.5 + damageRatio * 8));
  const auraR = 96;
  const aura = ctx.createRadialGradient(0, -68, 12, 0, -68, auraR);
  aura.addColorStop(0, damageRatio > 0.6 ? `rgba(232, 121, 249, ${0.32 * pulse})` : `rgba(103, 232, 249, ${0.28 * pulse})`);
  aura.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, -68, auraR, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, bob);

  // Back articulated boulder arm
  ctx.save();
  ctx.translate(-34, -76);
  ctx.rotate((-armSwing * 0.03) + (boss.phase === 'telegraph' ? -0.45 : 0));
  ctx.fillStyle = flash ? '#ffffff' : '#261a3d';
  ctx.strokeStyle = '#0e071a';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.roundRect(-22, 0, 32, 54, 12);
  ctx.fill();
  ctx.stroke();
  // Heavy spiked fist
  ctx.fillStyle = flash ? '#ffffff' : '#3b285c';
  ctx.beginPath();
  ctx.roundRect(-26, 40, 40, 30, 10);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Heavy basalt legs stomping alternately
  for (const [lx, lift] of [
    [-24, Math.max(0, stompCycle) * -10],
    [10, Math.max(0, -stompCycle) * -10],
  ]) {
    ctx.fillStyle = flash ? '#ffffff' : '#241738';
    ctx.strokeStyle = '#0e071a';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.roundRect(lx - 12, -32 + lift, 34, 34 - lift * 0.25, 8);
    ctx.fill();
    ctx.stroke();
  }

  // Jagged amethyst & diamond shoulder crystals rising behind torso
  drawCrystalShard(ctx, -38, -94, 16, 40, -0.52, '#581c87', '#a855f7', '#f5d0fe');
  drawCrystalShard(ctx, -18, -110, 15, 36, -0.22, '#0e7490', '#22d3ee', '#ecfeff');
  drawCrystalShard(ctx, 20, -108, 17, 42, 0.24, '#6b21a8', '#c084fc', '#fae8ff');
  drawCrystalShard(ctx, 40, -92, 14, 34, 0.56, '#0891b2', '#67e8f9', '#ffffff');

  // Monumental faceted basalt torso
  const bodyGrad = ctx.createLinearGradient(-44, -112, 44, -24);
  bodyGrad.addColorStop(0, flash ? '#ffffff' : '#4a356e');
  bodyGrad.addColorStop(0.5, flash ? '#ffffff' : '#31214a');
  bodyGrad.addColorStop(1, flash ? '#ffffff' : '#1b102e');
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = '#0c0617';
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.moveTo(-46, -86);
  ctx.lineTo(-32, -112);
  ctx.lineTo(32, -112);
  ctx.lineTo(48, -84);
  ctx.lineTo(38, -28);
  ctx.lineTo(-38, -28);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Glowing cyan/gold ore fissures across torso (more intense as boss takes damage!)
  ctx.strokeStyle = damageRatio > 0.5 ? '#e879f9' : '#67e8f9';
  ctx.lineWidth = 2.6 + damageRatio * 2;
  ctx.beginPath();
  ctx.moveTo(-36, -72);
  ctx.lineTo(-18, -62);
  ctx.lineTo(-26, -42);
  ctx.moveTo(36, -74);
  ctx.lineTo(18, -58);
  ctx.lineTo(28, -38);
  if (damageRatio >= 0.25) {
    ctx.moveTo(-16, -98);
    ctx.lineTo(-8, -82);
    ctx.lineTo(14, -92);
  }
  if (damageRatio >= 0.5) {
    ctx.moveTo(-22, -46);
    ctx.lineTo(0, -34);
    ctx.lineTo(24, -48);
  }
  ctx.stroke();

  // Iconic glowing diamond core embedded in chest
  ctx.save();
  ctx.translate(0, -64);
  if (boss.phase === 'telegraph') {
    const ringR = 26 + Math.sin(time * 26) * 6;
    ctx.strokeStyle = '#cffafe';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, ringR, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.scale(0.95 + pulse * 0.14, 0.95 + pulse * 0.14);
  ctx.fillStyle = damageRatio > 0.65 ? '#f472b6' : '#22d3ee';
  ctx.strokeStyle = '#0c0617';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.lineTo(18, 0);
  ctx.lineTo(0, 22);
  ctx.lineTo(-18, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(7, -2);
  ctx.lineTo(0, 6);
  ctx.lineTo(-7, -2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Heavy recessed stone head & crown crystal
  ctx.fillStyle = flash ? '#ffffff' : '#2f1f48';
  ctx.strokeStyle = '#0c0617';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.roundRect(-24, -124, 48, 30, 8);
  ctx.fill();
  ctx.stroke();
  drawCrystalShard(ctx, 0, -122, 14, 24, 0, '#0e7490', '#67e8f9', '#ffffff');

  // Glowing visor eyes (cyan normally, fierce amber/magenta during telegraph or low HP)
  const angry = boss.phase === 'telegraph' || boss.phase === 'charge' || damageRatio > 0.6;
  ctx.fillStyle = angry ? '#facc15' : '#67e8f9';
  ctx.fillRect(-14, -112, 11, 7);
  ctx.fillRect(5, -112, 13, 7);

  // Front articulated boulder arm with diamond knuckles
  ctx.save();
  ctx.translate(36, -78);
  ctx.rotate((armSwing * 0.032) + (boss.phase === 'telegraph' ? 0.55 : 0));
  ctx.fillStyle = flash ? '#ffffff' : '#3d2a5c';
  ctx.strokeStyle = '#0e071a';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.roundRect(-12, 0, 34, 56, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = flash ? '#ffffff' : '#533b7a';
  ctx.beginPath();
  ctx.roundRect(-16, 40, 44, 32, 10);
  ctx.fill();
  ctx.stroke();
  // Cyan diamond knuckles
  ctx.fillStyle = '#22d3ee';
  for (const kx of [-6, 6, 18]) {
    ctx.beginPath();
    ctx.moveTo(kx, 68);
    ctx.lineTo(kx + 4, 75);
    ctx.lineTo(kx - 4, 75);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();
}

/**
 * Spinning glowing faceted diamond projectile fired by the Ore Golem boss.
 */
export function drawDiamondProjectile(
  ctx: CanvasRenderingContext2D,
  proj: DiamondProjectile,
  time: number
): void {
  const cx = proj.x + proj.w / 2;
  const cy = proj.y + proj.h / 2;
  const isCyan = proj.color === 'cyan';
  const pulse = 0.8 + 0.2 * Math.sin(time * 18 + proj.angle);

  ctx.save();
  ctx.translate(cx, cy);

  // Soft outer glowing halo so shards pop clearly against dark cavern walls
  const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
  halo.addColorStop(0, isCyan ? `rgba(103, 232, 249, ${0.65 * pulse})` : `rgba(216, 180, 254, ${0.65 * pulse})`);
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(proj.angle);

  // Faceted diamond crystal silhouette
  const rx = proj.w * 0.56;
  const ry = proj.h * 0.56;
  const grad = ctx.createLinearGradient(-rx, -ry, rx, ry);
  if (isCyan) {
    grad.addColorStop(0, '#ecfeff');
    grad.addColorStop(0.45, '#22d3ee');
    grad.addColorStop(1, '#0e7490');
  } else {
    grad.addColorStop(0, '#faf5ff');
    grad.addColorStop(0.45, '#c084fc');
    grad.addColorStop(1, '#6b21a8');
  }

  ctx.fillStyle = grad;
  ctx.strokeStyle = '#0c0617';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -ry);
  ctx.lineTo(rx, 0);
  ctx.lineTo(0, ry);
  ctx.lineTo(-rx, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Sharp inner white facet glint
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.beginPath();
  ctx.moveTo(0, -ry * 0.85);
  ctx.lineTo(rx * 0.16, 0);
  ctx.lineTo(-rx * 0.62, 0);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

