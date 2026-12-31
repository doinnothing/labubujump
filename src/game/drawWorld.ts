import type { BiomeBlend } from './biomes';
import type { DayNightState } from './dayNight';
import {
  drawCandyDecor,
  drawCandyEnemy,
  drawCandyMovingPlatform,
  drawCandyStormMovingPlatform,
} from './drawCandy';
import { drawForestDecor, drawForestEnemy } from './drawForest';
import { drawMinesDecor, drawMinesEnemy } from './drawMines';
import {
  drawParadiseDecor,
  drawParadiseEnemy,
  drawParadiseMovingPlatform,
} from './drawParadise';
import { getTextures } from './textures';
import type {
  Block,
  Checkpoint,
  Coin,
  Enemy,
  FlagGoal,
  HeartPickup,
  MapDefinition,
  MovingPlatform,
  PropDecor,
} from './types';

function lerpHexColor(a: string, b: string, t: number): string {
  const f = Math.max(0, Math.min(1, t));
  const ah = parseInt(a.slice(1), 16);
  const bh = parseInt(b.slice(1), 16);
  const ar = (ah >> 16) & 255;
  const ag = (ah >> 8) & 255;
  const ab = ah & 255;
  const br = (bh >> 16) & 255;
  const bg = (bh >> 8) & 255;
  const bb = bh & 255;
  const r = Math.round(ar + (br - ar) * f);
  const g = Math.round(ag + (bg - ag) * f);
  const bl = Math.round(ab + (bb - ab) * f);
  return `rgb(${r}, ${g}, ${bl})`;
}

interface MeadowLayerCache {
  tileW: number;
  h: number;
  farDay: HTMLCanvasElement;
  farNight: HTMLCanvasElement;
  midDay: HTMLCanvasElement;
  midNight: HTMLCanvasElement;
}

let meadowLayerCache: MeadowLayerCache | null = null;

function createOffscreen(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function getMeadowLayerCache(): MeadowLayerCache | null {
  if (typeof document === 'undefined') return null;
  if (meadowLayerCache) return meadowLayerCache;

  const tileW = 1188; // Multiple of backSpacing (54*22), midSpacing (99*12) & birch spacing (198*6) for seamless looping
  const h = 340;

  const renderFar = (nightMode: boolean): HTMLCanvasElement => {
    const canvas = createOffscreen(tileW, h);
    const c = canvas.getContext('2d');
    if (!c) return canvas;

    // Back misty evergreen treeline (seamlessly wrapped across tile edges)
    const backSpacing = 54;
    const count = Math.round(tileW / backSpacing);
    const backBase = h - 48;
    const trunkFar = nightMode ? '#12222c' : '#4a6e59';
    const pineFar = nightMode ? '#19353c' : '#5e9670';
    const pineFarLit = nightMode ? '#264f57' : '#78b382';

    for (let i = 0; i < count; i++) {
      const hash = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
      const tx = i * backSpacing + (hash - 0.5) * 20;
      const hillLift = Math.abs(Math.sin((i / count) * Math.PI * 2)) * 34;
      const ty = backBase - hillLift + 14;
      const ph = 68 + hash * 56;
      const pw = 38 + (Math.abs(i * 31) % 16);
      for (const ox of [-tileW, 0, tileW]) {
        const px = tx + ox;
        if (px > -pw && px < tileW + pw) {
          drawLayeredPine(c, px, ty, ph, pw, trunkFar, pineFar, pineFarLit);
        }
      }
    }

    // Soft valley fog nestled across base of distant evergreens
    const mistGrad = c.createLinearGradient(0, h - 185, 0, h);
    mistGrad.addColorStop(0, 'rgba(235, 250, 228, 0)');
    mistGrad.addColorStop(0.62, nightMode ? 'rgba(32, 68, 84, 0.28)' : 'rgba(236, 250, 222, 0.34)');
    mistGrad.addColorStop(1, nightMode ? 'rgba(24, 52, 66, 0.44)' : 'rgba(202, 234, 188, 0.42)');
    c.fillStyle = mistGrad;
    c.fillRect(0, h - 185, tileW, 185);

    // Mid-distance spruce & broadleaf oak grove
    const midSpacing = 99;
    const mCount = Math.round(tileW / midSpacing);
    const trunkMid = nightMode ? '#162426' : '#4f3f32';
    const pineMid = nightMode ? '#173832' : '#437c4d';
    const pineMidLit = nightMode ? '#26594f' : '#65a664';
    const canopyMid = nightMode ? '#1a4236' : '#4f9151';
    const canopyMidLit = nightMode ? '#2c6654' : '#79bf68';

    for (let i = 0; i < mCount; i++) {
      const hash = Math.abs(Math.sin(i * 78.233) * 19341.32) % 1;
      const tx = i * midSpacing + 24 + (hash - 0.5) * 26;
      const ty = h - 12 + hash * 12;

      for (const ox of [-tileW, 0, tileW]) {
        const px = tx + ox;
        if (px < -80 || px > tileW + 80) continue;
        if (i % 3 === 1) {
          const th = 96 + hash * 48;
          c.fillStyle = trunkMid;
          c.beginPath();
          c.moveTo(px - 7, ty + 16);
          c.quadraticCurveTo(px - 4, ty - th * 0.4, px - 4, ty - th * 0.65);
          c.lineTo(px + 4, ty - th * 0.65);
          c.quadraticCurveTo(px + 4, ty - th * 0.4, px + 7, ty + 16);
          c.closePath();
          c.fill();

          c.fillStyle = canopyMid;
          c.beginPath();
          c.arc(px - 20, ty - th * 0.72 + 6, 22, 0, Math.PI * 2);
          c.arc(px, ty - th * 0.72 - 10, 29, 0, Math.PI * 2);
          c.arc(px + 22, ty - th * 0.72 + 4, 21, 0, Math.PI * 2);
          c.fill();

          c.fillStyle = canopyMidLit;
          c.beginPath();
          c.arc(px + 8, ty - th * 0.72 - 14, 18, 0, Math.PI * 2);
          c.arc(px + 20, ty - th * 0.72 - 2, 12, 0, Math.PI * 2);
          c.fill();
        } else {
          const ph = 112 + hash * 58;
          const pw = 54 + hash * 22;
          drawLayeredPine(c, px, ty + 8, ph, pw, trunkMid, pineMid, pineMidLit);
        }
      }
    }

    return canvas;
  };

  const renderMid = (nightMode: boolean): HTMLCanvasElement => {
    const canvas = createOffscreen(tileW, h);
    const c = canvas.getContext('2d');
    if (!c) return canvas;

    // Warm sunlit haze strip
    const haze = c.createLinearGradient(0, h - 185, 0, h);
    haze.addColorStop(0, 'rgba(255, 250, 218, 0)');
    haze.addColorStop(1, nightMode ? 'rgba(22, 48, 44, 0.3)' : 'rgba(228, 248, 198, 0.28)');
    c.fillStyle = haze;
    c.fillRect(0, h - 185, tileW, 185);

    const spacing = 198;
    const count = Math.round(tileW / spacing);
    for (let i = 0; i < count; i++) {
      const hash = Math.abs(Math.sin(i * 45.164) * 29417.13) % 1;
      const tx = i * spacing + 88 + (hash - 0.5) * 34;
      const baseY = h - 42 + hash * 12;
      const isBirch = i % 2 === 0;

      for (const ox of [-tileW, 0, tileW]) {
        const px = tx + ox;
        if (px < -85 || px > tileW + 85) continue;
        if (isBirch) {
          const th = 148 + hash * 44;
          const bGrad = c.createLinearGradient(px - 6, 0, px + 6, 0);
          if (nightMode) {
            bGrad.addColorStop(0, '#5a6b73');
            bGrad.addColorStop(0.55, '#8a9ca3');
            bGrad.addColorStop(1, '#3b4a52');
          } else {
            bGrad.addColorStop(0, '#bfb5a8');
            bGrad.addColorStop(0.55, '#ece4d8');
            bGrad.addColorStop(1, '#9c9082');
          }
          c.fillStyle = bGrad;
          c.beginPath();
          c.moveTo(px - 6.5, baseY + 18);
          c.quadraticCurveTo(px - 5, baseY - th * 0.5, px - 3.5, baseY - th);
          c.lineTo(px + 3.5, baseY - th);
          c.quadraticCurveTo(px + 5, baseY - th * 0.5, px + 6.5, baseY + 18);
          c.closePath();
          c.fill();

          c.fillStyle = nightMode ? 'rgba(20, 32, 38, 0.55)' : 'rgba(84, 68, 56, 0.45)';
          c.fillRect(px - 4.5, baseY - th * 0.25, 5, 2.2);
          c.fillRect(px + 0.5, baseY - th * 0.48, 4.5, 2.2);
          c.fillRect(px - 3.8, baseY - th * 0.72, 4, 2);

          c.fillStyle = nightMode ? '#1b473b' : '#4a8e43';
          c.beginPath();
          c.arc(px - 18, baseY - th + 12, 21, 0, Math.PI * 2);
          c.arc(px, baseY - th - 6, 26, 0, Math.PI * 2);
          c.arc(px + 20, baseY - th + 10, 19, 0, Math.PI * 2);
          c.fill();

          c.fillStyle = nightMode ? '#2e6b58' : '#85c458';
          c.beginPath();
          c.arc(px + 8, baseY - th - 10, 15, 0, Math.PI * 2);
          c.arc(px + 19, baseY - th + 4, 11, 0, Math.PI * 2);
          c.fill();

          c.fillStyle = nightMode ? 'rgba(148, 224, 196, 0.16)' : 'rgba(232, 255, 160, 0.36)';
          c.beginPath();
          c.ellipse(px + 9, baseY - th - 15, 11, 6, 0.25, 0, Math.PI * 2);
          c.fill();
        } else {
          drawLayeredPine(
            c,
            px,
            baseY + 14,
            142 + hash * 48,
            66 + hash * 18,
            nightMode ? '#152124' : '#463124',
            nightMode ? '#14382f' : '#387241',
            nightMode ? '#245c4e' : '#5ca359'
          );
        }
      }
    }

    return canvas;
  };

  meadowLayerCache = {
    tileW,
    h,
    farDay: renderFar(false),
    farNight: renderFar(true),
    midDay: renderMid(false),
    midNight: renderMid(true),
  };
  return meadowLayerCache;
}

function drawTiledLayer(
  ctx: CanvasRenderingContext2D,
  img: HTMLCanvasElement,
  scrollX: number,
  width: number,
  drawY: number,
  alpha: number
): void {
  if (alpha <= 0.01) return;
  const tileW = img.width;
  const offset = -(((scrollX % tileW) + tileW) % tileW);
  ctx.save();
  ctx.globalAlpha = alpha;
  for (let x = offset; x < width; x += tileW) {
    ctx.drawImage(img, x, drawY);
  }
  ctx.restore();
}

export function drawSkyAndParallax(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  camX: number,
  time: number,
  map: MapDefinition,
  dayNight?: DayNightState,
  biome?: BiomeBlend
): void {
  const t = map.theme;
  const night = dayNight?.nightFactor ?? 0;
  const sunHeight = dayNight?.sunHeight ?? 1;
  const moonAlpha = dayNight?.moonAlpha ?? 0;

  // Sky gradient (dynamically shifts day -> sunset -> night -> dawn)
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, dayNight?.skyTop ?? t.skyTop);
  grad.addColorStop(0.62, dayNight?.skyMid ?? t.skyMid);
  grad.addColorStop(1, dayNight?.skyBottom ?? t.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Twinkling stars fading in during sunset & shining through night
  if (moonAlpha > 0.02) {
    ctx.save();
    for (let i = 0; i < 42; i++) {
      const sx = ((i * 193 + (i % 5) * 41) % (width + 40)) - 20;
      const sy = 18 + ((i * 97 + (i % 7) * 23) % Math.max(120, height * 0.56));
      const twinkle = 0.45 + 0.55 * Math.sin(time * (1.8 + (i % 4) * 0.7) + i * 1.3);
      const r = 1.2 + (i % 3) * 0.85;
      ctx.globalAlpha = moonAlpha * twinkle * 0.92;
      ctx.fillStyle = i % 5 === 0 ? '#fef08a' : '#f8fafc';
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  const sunX = width * 0.78 - camX * 0.025;
  const sunY = height * 0.2 + (1 - sunHeight) * (height * 0.55);

  // Layered volumetric diagonal sunbeams (fade smoothly with sun & biome)
  const meadowAlpha = biome ? biome.meadow : 1;
  const outdoorSunAlpha = biome ? Math.max(0, 1 - biome.dungeon - biome.forest) : 1;
  if (sunHeight > 0.12 && outdoorSunAlpha > 0.02) {
    ctx.save();
    const beamBaseAlpha = sunHeight * outdoorSunAlpha * (dayNight && dayNight.sunsetFactor > 0.25 ? 0.85 : 1);
    const beamConfigs = [
      { off: -290, wTop: 92, wBot: 175, a: 0.055 },
      { off: -145, wTop: 64, wBot: 132, a: 0.08 },
      { off: -20, wTop: 118, wBot: 220, a: 0.06 },
      { off: 120, wTop: 58, wBot: 120, a: 0.065 },
    ];
    for (let i = 0; i < beamConfigs.length; i++) {
      const bc = beamConfigs[i];
      const shimmer = 0.84 + 0.16 * Math.sin(time * 0.65 + i * 1.9);
      const bx = sunX + bc.off;
      ctx.fillStyle = `rgba(255, 248, 210, ${bc.a * shimmer * beamBaseAlpha})`;
      ctx.beginPath();
      ctx.moveTo(bx, 0);
      ctx.lineTo(bx + bc.wTop, 0);
      ctx.lineTo(bx - 210 + bc.wBot, height);
      ctx.lineTo(bx - 270, height);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Sun halo & disc (sinks below horizon at night)
  if (sunHeight > 0.05 && outdoorSunAlpha > 0.02) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, sunHeight * 1.2) * outdoorSunAlpha;
    const halo = ctx.createRadialGradient(sunX, sunY, 16, sunX, sunY, 190);
    halo.addColorStop(0, 'rgba(255, 246, 202, 0.9)');
    halo.addColorStop(0.32, 'rgba(255, 236, 173, 0.36)');
    halo.addColorStop(0.68, 'rgba(255, 236, 173, 0.09)');
    halo.addColorStop(1, 'rgba(255, 236, 173, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 190, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = lerpHexColor(t.sunColor, '#ffbf75', dayNight?.sunsetFactor ?? 0);
    ctx.beginPath();
    ctx.arc(sunX, sunY, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Glowing crescent moon rising at night
  if (moonAlpha > 0.02) {
    const moonX = width * 0.74 - camX * 0.015;
    const moonY = height * 0.2 + (1 - moonAlpha) * 80;
    ctx.save();
    ctx.globalAlpha = moonAlpha;
    const mHalo = ctx.createRadialGradient(moonX, moonY, 12, moonX, moonY, 115);
    mHalo.addColorStop(0, 'rgba(235, 244, 255, 0.45)');
    mHalo.addColorStop(0.5, 'rgba(196, 220, 255, 0.16)');
    mHalo.addColorStop(1, 'rgba(196, 220, 255, 0)');
    ctx.fillStyle = mHalo;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 115, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff9e6';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 34, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = dayNight?.skyMid ?? '#182f59';
    ctx.beginPath();
    ctx.arc(moonX + 13, moonY - 9, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Drifting stylized clouds (tinted softer indigo at night)
  const cloudWrap = width + 420;
  for (let i = 0; i < 6; i++) {
    const rawX = i * 290 + time * (9 + (i % 3) * 4) - camX * (0.08 + (i % 2) * 0.04);
    const cx = (((rawX % cloudWrap) + cloudWrap) % cloudWrap) - 210;
    const cy = 78 + (i % 3) * 58;
    const sc = 0.8 + (i % 3) * 0.22;
    drawCloud(ctx, cx, cy, sc, night);
  }

  // Distant graceful woodland birds drifting across the morning sky
  if (night < 0.65 && meadowAlpha > 0.05) {
    ctx.save();
    ctx.globalAlpha = (1 - night / 0.65) * meadowAlpha * 0.55;
    ctx.strokeStyle = '#335249';
    ctx.lineWidth = 1.9;
    ctx.lineCap = 'round';
    const birdWrap = width + 260;
    for (let i = 0; i < 5; i++) {
      const bx = (((i * 220 + time * (22 + (i % 3) * 7) - camX * 0.09) % birdWrap) + birdWrap) % birdWrap - 130;
      const by = 104 + (i % 3) * 44 + Math.sin(time * 1.4 + i * 2.1) * 10;
      const flap = Math.sin(time * (5.2 + (i % 2) * 1.1) + i * 1.5) * 5.2;
      const span = 8 + (i % 2) * 3;
      ctx.beginPath();
      ctx.moveTo(bx - span, by - flap);
      ctx.quadraticCurveTo(bx - span * 0.45, by - 4 - flap * 0.3, bx, by);
      ctx.quadraticCurveTo(bx + span * 0.45, by - 4 - flap * 0.3, bx + span, by - flap);
      ctx.stroke();
    }
    ctx.restore();
  }

  // === REGIONAL LANDSCAPE BACKGROUNDS (smoothly cross-faded along Map 1!) ===
  if (biome && biome.mountains > 0.01) {
    ctx.save();
    ctx.globalAlpha = biome.mountains;
    drawMountainRange(ctx, width, height, camX * 0.12, night);
    ctx.restore();
  }

  if (biome && biome.canyon > 0.01) {
    ctx.save();
    ctx.globalAlpha = biome.canyon;
    drawCanyonMesas(ctx, width, height, camX * 0.15, night);
    ctx.restore();
  }

  if (biome && biome.castle > 0.01) {
    ctx.save();
    ctx.globalAlpha = biome.castle;
    drawCastleSilhouette(ctx, width, height, camX * 0.16, night, time);
    ctx.restore();
  }

  // Very far hazy mountain-forest ridge for deep valley scale on start screen
  if (meadowAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = meadowAlpha;
    drawHillLayer(
      ctx,
      width,
      height,
      camX * 0.08,
      height - 228,
      58,
      0.0024,
      lerpHexColor('#8cb9b3', '#1b3545', night)
    );
    const farMist = ctx.createLinearGradient(0, height - 295, 0, height - 155);
    farMist.addColorStop(0, 'rgba(232, 248, 232, 0)');
    farMist.addColorStop(1, night > 0.5 ? `rgba(26, 52, 74, ${0.38 * Math.min(1, night)})` : 'rgba(229, 246, 224, 0.44)');
    ctx.fillStyle = farMist;
    ctx.fillRect(0, height - 295, width, 140);
    ctx.restore();
  }

  // Far rolling hills
  drawHillLayer(ctx, width, height, camX * 0.14, height - 158, 42, 0.0038, dayNight?.hillFar ?? t.hillFar);

  // Smoothly cross-fade cached detailed meadow forest with distant mountain pines (NO abrupt pop!)
  const cache = getMeadowLayerCache();
  if (meadowAlpha < 0.99) {
    ctx.save();
    ctx.globalAlpha = 1 - meadowAlpha;
    drawDistantPines(
      ctx,
      width,
      height - 150,
      camX * 0.2,
      lerpHexColor('#5c8a62', '#14262e', night)
    );
    ctx.restore();
  }
  if (meadowAlpha > 0.01) {
    if (cache) {
      drawTiledLayer(ctx, cache.farDay, camX * 0.18, width, height - cache.h - 92, meadowAlpha * (1 - night));
      drawTiledLayer(ctx, cache.farNight, camX * 0.18, width, height - cache.h - 92, meadowAlpha * night);
    } else {
      ctx.save();
      ctx.globalAlpha = meadowAlpha;
      drawMeadowForestBackdrop(ctx, width, height, camX, time, night);
      ctx.restore();
    }
  }

  // Mid hills
  drawHillLayer(ctx, width, height, camX * 0.28, height - 105, 32, 0.0056, dayNight?.hillMid ?? t.hillMid);

  // Mid-foreground birch & spruce accents (cached offscreen canvas blit for 60fps!)
  if (meadowAlpha > 0.01) {
    if (cache) {
      drawTiledLayer(ctx, cache.midDay, camX * 0.34, width, height - cache.h - 22, meadowAlpha * (1 - night));
      drawTiledLayer(ctx, cache.midNight, camX * 0.34, width, height - cache.h - 22, meadowAlpha * night);
    } else {
      ctx.save();
      ctx.globalAlpha = meadowAlpha;
      drawMeadowMidWoodland(ctx, width, height, camX, time, night);
      ctx.restore();
    }
  }

  // Near meadow ridge
  drawHillLayer(ctx, width, height, camX * 0.45, height - 62, 22, 0.0082, dayNight?.hillNear ?? t.hillNear);

  // Delicate foreground meadow tufts, wildflowers & floating golden dandelion seeds
  if (meadowAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = meadowAlpha;
    drawMeadowForegroundDetails(ctx, width, height, camX, time, night);
    ctx.restore();
  }
}

function drawMountainRange(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  scrollX: number,
  night: number
): void {
  const base = height - 135;
  const rockBack = lerpHexColor('#6f8ea8', '#263854', night);
  const rockFront = lerpHexColor('#85a4bd', '#314666', night);
  const snowColor = lerpHexColor('#f4f8fc', '#b8cce0', night);
  const snowShade = lerpHexColor('#d6e4f2', '#8ca6c4', night);

  const drawPeak = (cx: number, peakH: number, halfW: number, color: string) => {
    const shadeColor = lerpHexColor('#587691', '#1c2b42', night);
    // Rock body
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx - halfW, base + 40);
    ctx.lineTo(cx, base - peakH);
    ctx.lineTo(cx + halfW, base + 40);
    ctx.closePath();
    ctx.fill();

    // Shaded right rock facet for dramatic 3D alpine relief
    ctx.fillStyle = shadeColor;
    ctx.beginPath();
    ctx.moveTo(cx, base - peakH);
    ctx.lineTo(cx + halfW * 0.14, base - peakH * 0.45);
    ctx.lineTo(cx + halfW, base + 40);
    ctx.lineTo(cx - halfW * 0.08, base + 40);
    ctx.closePath();
    ctx.fill();

    // Crisp rocky ridge contour highlight along left sunlit slope
    ctx.strokeStyle = night > 0.5 ? 'rgba(186, 210, 238, 0.2)' : 'rgba(240, 248, 255, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - halfW * 0.65, base - peakH * 0.22);
    ctx.lineTo(cx, base - peakH);
    ctx.stroke();

    // Jagged snow cap
    const snowH = peakH * 0.36;
    const sw = halfW * 0.36;
    ctx.fillStyle = snowColor;
    ctx.beginPath();
    ctx.moveTo(cx, base - peakH);
    ctx.lineTo(cx + sw, base - peakH + snowH);
    ctx.lineTo(cx + sw * 0.35, base - peakH + snowH * 0.78);
    ctx.lineTo(cx, base - peakH + snowH * 1.15);
    ctx.lineTo(cx - sw * 0.4, base - peakH + snowH * 0.76);
    ctx.lineTo(cx - sw, base - peakH + snowH);
    ctx.closePath();
    ctx.fill();

    // Shaded right snow facet
    ctx.fillStyle = snowShade;
    ctx.beginPath();
    ctx.moveTo(cx, base - peakH);
    ctx.lineTo(cx + sw, base - peakH + snowH);
    ctx.lineTo(cx + sw * 0.35, base - peakH + snowH * 0.78);
    ctx.lineTo(cx, base - peakH + snowH * 1.15);
    ctx.closePath();
    ctx.fill();
  };

  const spacing = 360;
  const start = Math.floor(scrollX / spacing) - 1;
  const end = start + Math.ceil(width / spacing) + 3;
  for (let i = start; i <= end; i++) {
    const cx = i * spacing - scrollX;
    const hBack = 210 + (Math.abs(i * 47) % 95);
    drawPeak(cx + 150, hBack, 185, rockBack);
  }
  for (let i = start; i <= end; i++) {
    const cx = i * spacing - scrollX;
    const hFront = 155 + (Math.abs(i * 71) % 75);
    drawPeak(cx, hFront, 155, rockFront);
  }
}

function drawCanyonMesas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  scrollX: number,
  night: number
): void {
  const base = height - 130;
  const backColor = lerpHexColor('#d48c6a', '#4a3548', night);
  const frontColor = lerpHexColor('#b8684b', '#3b2b3d', night);
  const stripeColor = lerpHexColor('#e6a883', '#5e4359', night);

  const spacing = 380;
  const start = Math.floor(scrollX / spacing) - 1;
  const end = start + Math.ceil(width / spacing) + 3;
  for (let i = start; i <= end; i++) {
    const x = i * spacing - scrollX;
    const mw = 190 + (Math.abs(i * 31) % 70);
    const mh = 155 + (Math.abs(i * 53) % 75);

    // Flat-topped sandstone mesa silhouette
    ctx.fillStyle = backColor;
    ctx.beginPath();
    ctx.moveTo(x - mw * 0.65, base + 40);
    ctx.lineTo(x - mw * 0.44, base - mh);
    ctx.lineTo(x + mw * 0.44, base - mh);
    ctx.lineTo(x + mw * 0.65, base + 40);
    ctx.closePath();
    ctx.fill();

    // Horizontal canyon strata band
    ctx.fillStyle = stripeColor;
    ctx.fillRect(x - mw * 0.46, base - mh * 0.68, mw * 0.92, 16);
    ctx.fillRect(x - mw * 0.52, base - mh * 0.36, mw * 1.04, 14);

    // Smaller front butte
    const bx = x + 175;
    const bh = 105 + (Math.abs(i * 23) % 45);
    ctx.fillStyle = frontColor;
    ctx.beginPath();
    ctx.moveTo(bx - 78, base + 40);
    ctx.lineTo(bx - 52, base - bh);
    ctx.lineTo(bx + 52, base - bh);
    ctx.lineTo(bx + 78, base + 40);
    ctx.closePath();
    ctx.fill();
  }
}

function drawCastleSilhouette(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  scrollX: number,
  night: number,
  time: number
): void {
  const base = height - 132;
  const wallColor = lerpHexColor('#7b879c', '#2c354f', night);
  const roofColor = lerpHexColor('#586985', '#3a2b4c', night);
  const flagColor = lerpHexColor('#dc2626', '#fbbf24', night);
  const windowColor = lerpHexColor('#dbeafe', '#fde68a', Math.max(0, Math.min(1, (night - 0.15) / 0.5)));

  const spacing = 520;
  const start = Math.floor(scrollX / spacing) - 1;
  const end = start + Math.ceil(width / spacing) + 2;

  for (let i = start; i <= end; i++) {
    const cx = i * spacing - scrollX + 120;
    const isKeep = i % 2 === 0;

    // Main wall block
    const w = isKeep ? 210 : 140;
    const h = isKeep ? 140 : 105;
    ctx.fillStyle = wallColor;
    ctx.fillRect(cx - w / 2, base - h, w, h + 40);

    // Battlements
    for (let bx = cx - w / 2; bx < cx + w / 2; bx += 26) {
      ctx.fillRect(bx, base - h - 14, 15, 16);
    }

    // Tall central spire + side turrets
    const towers = isKeep
      ? [
          { tx: cx - 76, tw: 42, th: 195 },
          { tx: cx, tw: 52, th: 245 },
          { tx: cx + 76, tw: 42, th: 195 },
        ]
      : [{ tx: cx, tw: 48, th: 175 }];

    for (const tw of towers) {
      ctx.fillStyle = wallColor;
      ctx.fillRect(tw.tx - tw.tw / 2, base - tw.th, tw.tw, tw.th + 20);

      // Conical roof
      ctx.fillStyle = roofColor;
      ctx.beginPath();
      ctx.moveTo(tw.tx - tw.tw / 2 - 7, base - tw.th + 2);
      ctx.lineTo(tw.tx, base - tw.th - 54);
      ctx.lineTo(tw.tx + tw.tw / 2 + 7, base - tw.th + 2);
      ctx.closePath();
      ctx.fill();

      // Tiny fluttering pennant flag
      const wave = Math.sin(time * 4.2 + tw.tx * 0.05) * 3;
      ctx.strokeStyle = wallColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tw.tx, base - tw.th - 54);
      ctx.lineTo(tw.tx, base - tw.th - 76);
      ctx.stroke();

      ctx.fillStyle = flagColor;
      ctx.beginPath();
      ctx.moveTo(tw.tx, base - tw.th - 76);
      ctx.lineTo(tw.tx + 22, base - tw.th - 69 + wave);
      ctx.lineTo(tw.tx, base - tw.th - 62);
      ctx.closePath();
      ctx.fill();

      // Glowing arched tower window
      ctx.fillStyle = windowColor;
      ctx.beginPath();
      ctx.arc(tw.tx, base - tw.th + 34, 6, Math.PI, Math.PI * 2);
      ctx.lineTo(tw.tx + 6, base - tw.th + 46);
      ctx.lineTo(tw.tx - 6, base - tw.th + 46);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawDistantPines(
  ctx: CanvasRenderingContext2D,
  width: number,
  baseY: number,
  scrollX: number,
  color: string
): void {
  ctx.fillStyle = color;
  const spacing = 110;
  const startIdx = Math.floor(scrollX / spacing) - 1;
  const endIdx = startIdx + Math.ceil(width / spacing) + 3;
  for (let i = startIdx; i <= endIdx; i++) {
    const px = i * spacing - scrollX + ((Math.abs(i * 37) % 32) - 16);
    const ph = 32 + (Math.abs(i * 19) % 24);
    const py = baseY + 12 - (Math.abs(i * 13) % 14);
    ctx.beginPath();
    ctx.moveTo(px, py - ph);
    ctx.lineTo(px + 15, py);
    ctx.lineTo(px - 15, py);
    ctx.closePath();
    ctx.fill();
  }
}

function drawLayeredPine(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  h: number,
  w: number,
  trunkColor: string,
  bodyColor: string,
  litColor: string
): void {
  // Subtle tapered trunk
  ctx.fillStyle = trunkColor;
  ctx.fillRect(x - w * 0.085, baseY - h * 0.24, w * 0.17, h * 0.34);

  // 4 overlapping tiered bough skirts for rich evergreen silhouette
  const tiers = [
    { topY: baseY - h * 0.42, botY: baseY - h * 0.08, halfW: w * 0.56 },
    { topY: baseY - h * 0.62, botY: baseY - h * 0.28, halfW: w * 0.47 },
    { topY: baseY - h * 0.82, botY: baseY - h * 0.48, halfW: w * 0.37 },
    { topY: baseY - h, botY: baseY - h * 0.68, halfW: w * 0.25 },
  ];
  for (const t of tiers) {
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.moveTo(x, t.topY);
    ctx.quadraticCurveTo(x + t.halfW * 0.55, t.botY - 6, x + t.halfW, t.botY);
    ctx.quadraticCurveTo(x + t.halfW * 0.35, t.botY + 7, x, t.botY + 2);
    ctx.quadraticCurveTo(x - t.halfW * 0.35, t.botY + 7, x - t.halfW, t.botY);
    ctx.quadraticCurveTo(x - t.halfW * 0.55, t.botY - 6, x, t.topY);
    ctx.closePath();
    ctx.fill();

    // Sunlit warm right-side edge highlight (matching sun position in upper-right)
    ctx.fillStyle = litColor;
    ctx.beginPath();
    ctx.moveTo(x, t.topY);
    ctx.quadraticCurveTo(x + t.halfW * 0.5, t.botY - 6, x + t.halfW * 0.94, t.botY - 1);
    ctx.quadraticCurveTo(x + t.halfW * 0.3, t.botY + 3, x + 2, t.botY - 3);
    ctx.closePath();
    ctx.fill();
  }
}

function drawMeadowForestBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  camX: number,
  time: number,
  night: number
): void {
  // Back misty evergreen treeline seated along far hill ridge
  const backScroll = camX * 0.16;
  const backSpacing = 54;
  const bStart = Math.floor(backScroll / backSpacing) - 2;
  const bEnd = bStart + Math.ceil(width / backSpacing) + 4;
  const backBase = height - 150;
  const trunkFar = night > 0.5 ? '#12222c' : '#4a6e59';
  const pineFar = night > 0.5 ? '#19353c' : '#5e9670';
  const pineFarLit = night > 0.5 ? '#264f57' : '#78b382';

  for (let i = bStart; i <= bEnd; i++) {
    const hash = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
    const tx = i * backSpacing - backScroll + (hash - 0.5) * 26;
    const hillLift =
      Math.abs(Math.sin((tx + camX * 0.14) * 0.0038)) * 42 +
      Math.sin((tx + camX * 0.14) * 0.0038 * 0.47) * 16.8;
    const ty = backBase - hillLift + 18;
    const ph = 66 + (hash * 58);
    const pw = 36 + ((Math.abs(i * 31) % 18));
    drawLayeredPine(ctx, tx, ty, ph, pw, trunkFar, pineFar, pineFarLit);
  }

  // Soft golden-emerald valley fog nestled across base of distant evergreens
  const mistGrad = ctx.createLinearGradient(0, height - 255, 0, height - 92);
  mistGrad.addColorStop(0, 'rgba(235, 250, 228, 0)');
  mistGrad.addColorStop(0.65, night > 0.5 ? 'rgba(32, 68, 84, 0.28)' : 'rgba(236, 250, 222, 0.34)');
  mistGrad.addColorStop(1, night > 0.5 ? 'rgba(24, 52, 66, 0.42)' : 'rgba(202, 234, 188, 0.42)');
  ctx.fillStyle = mistGrad;
  ctx.fillRect(0, height - 255, width, 163);

  // Mid-distance taller spruce & oak forest cluster adding real woodland depth
  const midScroll = camX * 0.22;
  const midSpacing = 98;
  const mStart = Math.floor(midScroll / midSpacing) - 2;
  const mEnd = mStart + Math.ceil(width / midSpacing) + 4;
  const trunkMid = night > 0.5 ? '#162426' : '#4f3f32';
  const pineMid = night > 0.5 ? '#173832' : '#437c4d';
  const pineMidLit = night > 0.5 ? '#26594f' : '#65a664';
  const canopyMid = night > 0.5 ? '#1a4236' : '#4f9151';
  const canopyMidLit = night > 0.5 ? '#2c6654' : '#79bf68';

  for (let i = mStart; i <= mEnd; i++) {
    const hash = Math.abs(Math.sin(i * 78.233) * 19341.32) % 1;
    const tx = i * midSpacing - midScroll + (hash - 0.5) * 34;
    const sway = Math.sin(time * 1.1 + i * 0.9) * 2.2;
    const ty = height - 110 + (hash * 18);

    if (Math.abs(i) % 3 === 1) {
      // Painterly distant broadleaf oak
      const th = 96 + hash * 48;
      ctx.fillStyle = trunkMid;
      ctx.beginPath();
      ctx.moveTo(tx - 7, ty + 16);
      ctx.quadraticCurveTo(tx - 4, ty - th * 0.4, tx - 4, ty - th * 0.65);
      ctx.lineTo(tx + 4, ty - th * 0.65);
      ctx.quadraticCurveTo(tx + 4, ty - th * 0.4, tx + 7, ty + 16);
      ctx.closePath();
      ctx.fill();

      ctx.save();
      ctx.translate(tx + sway, ty - th * 0.72);
      ctx.fillStyle = canopyMid;
      ctx.beginPath();
      ctx.arc(-20, 6, 22, 0, Math.PI * 2);
      ctx.arc(0, -10, 29, 0, Math.PI * 2);
      ctx.arc(22, 4, 21, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = canopyMidLit;
      ctx.beginPath();
      ctx.arc(8, -14, 18, 0, Math.PI * 2);
      ctx.arc(20, -2, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      const ph = 112 + hash * 58;
      const pw = 54 + (hash * 22);
      drawLayeredPine(ctx, tx + sway * 0.35, ty + 12, ph, pw, trunkMid, pineMid, pineMidLit);
    }
  }
}

function drawMeadowMidWoodland(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  camX: number,
  time: number,
  night: number
): void {
  // Subtle warm sunlit haze sitting between mid hills & near meadow trees
  const haze = ctx.createLinearGradient(0, height - 185, 0, height - 60);
  haze.addColorStop(0, 'rgba(255, 250, 218, 0)');
  haze.addColorStop(1, night > 0.5 ? 'rgba(22, 48, 44, 0.32)' : 'rgba(228, 248, 198, 0.28)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, height - 185, width, 125);

  const scroll = camX * 0.34;
  const spacing = 195;
  const start = Math.floor(scroll / spacing) - 1;
  const end = start + Math.ceil(width / spacing) + 2;

  for (let i = start; i <= end; i++) {
    const hash = Math.abs(Math.sin(i * 45.164) * 29417.13) % 1;
    const tx = i * spacing - scroll + (hash - 0.5) * 48;
    const baseY = height - 62 + (hash * 14);
    const sway = Math.sin(time * 1.45 + i * 1.3) * 3.0;
    const isBirch = Math.abs(i) % 2 === 0;

    if (isBirch) {
      // Graceful pale-bark birch tree softening the forest framing
      const th = 148 + hash * 44;
      const bGrad = ctx.createLinearGradient(tx - 6, 0, tx + 6, 0);
      if (night > 0.5) {
        bGrad.addColorStop(0, '#5a6b73');
        bGrad.addColorStop(0.55, '#8a9ca3');
        bGrad.addColorStop(1, '#3b4a52');
      } else {
        bGrad.addColorStop(0, '#bfb5a8');
        bGrad.addColorStop(0.55, '#ece4d8');
        bGrad.addColorStop(1, '#9c9082');
      }
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.moveTo(tx - 6.5, baseY + 12);
      ctx.quadraticCurveTo(tx - 5, baseY - th * 0.5, tx - 3.5 + sway * 0.25, baseY - th);
      ctx.lineTo(tx + 3.5 + sway * 0.25, baseY - th);
      ctx.quadraticCurveTo(tx + 5, baseY - th * 0.5, tx + 6.5, baseY + 12);
      ctx.closePath();
      ctx.fill();

      // Tiny horizontal birch bark dashes
      ctx.fillStyle = night > 0.5 ? 'rgba(20, 32, 38, 0.55)' : 'rgba(84, 68, 56, 0.45)';
      ctx.fillRect(tx - 4.5, baseY - th * 0.25, 5, 2.2);
      ctx.fillRect(tx + 0.5, baseY - th * 0.48, 4.5, 2.2);
      ctx.fillRect(tx - 3.8, baseY - th * 0.72, 4, 2);

      // Airy golden-green birch crown
      ctx.save();
      ctx.translate(tx + sway, baseY - th);
      ctx.fillStyle = night > 0.5 ? '#1b473b' : '#4a8e43';
      ctx.beginPath();
      ctx.arc(-18, 12, 21, 0, Math.PI * 2);
      ctx.arc(0, -6, 26, 0, Math.PI * 2);
      ctx.arc(20, 10, 19, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = night > 0.5 ? '#2e6b58' : '#85c458';
      ctx.beginPath();
      ctx.arc(8, -10, 15, 0, Math.PI * 2);
      ctx.arc(19, 4, 11, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = night > 0.5 ? 'rgba(148, 224, 196, 0.16)' : 'rgba(232, 255, 160, 0.36)';
      ctx.beginPath();
      ctx.ellipse(9, -15, 11, 6, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      // Soft mid-ground mossy spruce framing the sunny glade
      drawLayeredPine(
        ctx,
        tx + sway * 0.35,
        baseY + 12,
        142 + hash * 48,
        66 + hash * 18,
        night > 0.5 ? '#152124' : '#463124',
        night > 0.5 ? '#14382f' : '#387241',
        night > 0.5 ? '#245c4e' : '#5ca359'
      );
    }
  }
}

function drawMeadowForegroundDetails(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  camX: number,
  time: number,
  night: number
): void {
  // Subtle rounded bush tufts & meadow wildflowers dotted along the near ridge
  const scroll = camX * 0.45;
  const spacing = 86;
  const start = Math.floor(scroll / spacing) - 1;
  const end = start + Math.ceil(width / spacing) + 2;
  const flowerColors = ['#fff9db', '#fde047', '#fbcfe8'];

  for (let i = start; i <= end; i++) {
    const hash = Math.abs(Math.sin(i * 91.7) * 14231.1) % 1;
    const fx = i * spacing - scroll + (hash - 0.5) * 28;
    const wx = fx + scroll;
    const ridgeY =
      height -
      62 -
      Math.abs(Math.sin(wx * 0.0082)) * 22 -
      Math.sin(wx * 0.0082 * 0.47) * 8.8;
    const sway = Math.sin(time * 2.2 + i) * 2.4;

    if (Math.abs(i) % 2 === 0) {
      // Soft distant bush mound
      ctx.fillStyle = night > 0.5 ? '#16382b' : '#4a8c47';
      ctx.beginPath();
      ctx.arc(fx - 10, ridgeY + 4, 11, Math.PI, Math.PI * 2);
      ctx.arc(fx + 2, ridgeY + 2, 14, Math.PI, Math.PI * 2);
      ctx.arc(fx + 14, ridgeY + 5, 10, Math.PI, Math.PI * 2);
      ctx.fill();
    }

    // Grass blade tuft & tiny dot flower
    ctx.strokeStyle = night > 0.5 ? '#265c44' : '#65ad49';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(fx, ridgeY + 2);
    ctx.quadraticCurveTo(fx + sway * 0.5, ridgeY - 6, fx + sway, ridgeY - 11);
    ctx.moveTo(fx + 4, ridgeY + 2);
    ctx.quadraticCurveTo(fx + 6 + sway * 0.5, ridgeY - 4, fx + 9 + sway, ridgeY - 8);
    ctx.stroke();

    if (hash > 0.48) {
      ctx.fillStyle = night > 0.5 ? 'rgba(254, 240, 138, 0.48)' : flowerColors[Math.abs(i) % flowerColors.length];
      ctx.beginPath();
      ctx.arc(fx + sway, ridgeY - 11, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Softly drifting backlit dandelion seeds / glowing meadow motes
  for (let i = 0; i < 18; i++) {
    const mx =
      (((i * 173 + time * (11 + (i % 4) * 4) + Math.sin(time * 0.8 + i) * 20 - camX * 0.36) % (width + 60)) +
        (width + 60)) %
        (width + 60) -
      30;
    const my =
      (((i * 97 - time * (6 + (i % 3) * 2.5) + Math.cos(time * 1.1 + i * 1.7) * 14) % (height * 0.82)) +
        height * 0.82) %
        (height * 0.82) +
      44;
    const pulse = 0.4 + 0.6 * Math.sin(time * 2.2 + i * 1.9);
    const r = 1.8 + (i % 3) * 0.9;
    ctx.fillStyle =
      night > 0.5
        ? `rgba(254, 240, 138, ${0.42 * pulse})`
        : `rgba(255, 253, 224, ${0.52 * pulse})`;
    ctx.beginPath();
    ctx.arc(mx, my, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCloud(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, night = 0): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const alpha = Math.max(0.28, 0.92 - night * 0.56);
  ctx.fillStyle = night > 0.4 ? `rgba(176, 198, 232, ${alpha})` : `rgba(255, 253, 248, ${alpha})`;
  ctx.beginPath();
  ctx.arc(-28, 8, 22, 0, Math.PI * 2);
  ctx.arc(0, -6, 30, 0, Math.PI * 2);
  ctx.arc(32, 6, 24, 0, Math.PI * 2);
  ctx.roundRect(-48, 6, 100, 22, 11);
  ctx.fill();

  // Subtle cool underside tint
  ctx.fillStyle = night > 0.4 ? 'rgba(90, 115, 165, 0.26)' : 'rgba(182, 214, 232, 0.35)';
  ctx.beginPath();
  ctx.roundRect(-44, 20, 92, 8, 4);
  ctx.fill();
  ctx.restore();
}

function drawHillLayer(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  scrollX: number,
  baseY: number,
  amp: number,
  freq: number,
  color: string
): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, height);
  const step = 28;
  for (let x = 0; x <= width + step; x += step) {
    const wx = x + scrollX;
    const y = baseY - Math.abs(Math.sin(wx * freq)) * amp - Math.sin(wx * freq * 0.47) * (amp * 0.4);
    ctx.lineTo(x, y);
  }
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();
}

export function drawDecor(
  ctx: CanvasRenderingContext2D,
  decor: PropDecor[],
  time: number
): void {
  const tex = getTextures(ctx);
  for (const d of decor) {
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.scale(d.scale, d.scale);
    const sway = Math.sin(time * 2.1 + d.x * 0.03) * 2.2;

    if (drawForestDecor(ctx, d, time)) {
      ctx.restore();
      continue;
    }
    if (drawMinesDecor(ctx, d, time)) {
      ctx.restore();
      continue;
    }
    if (drawCandyDecor(ctx, d, time)) {
      ctx.restore();
      continue;
    }
    if (drawParadiseDecor(ctx, d, time)) {
      ctx.restore();
      continue;
    }

    if (d.kind === 'tree') {
      // Soft ground contact shadow beneath tree
      ctx.fillStyle = 'rgba(20, 32, 16, 0.22)';
      ctx.beginPath();
      ctx.ellipse(0, 1, 26, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Tapered trunk with bark shading & grain lines
      const trunkGrad = ctx.createLinearGradient(-11, 0, 11, 0);
      if (d.variant === 0) {
        trunkGrad.addColorStop(0, '#5a3924');
        trunkGrad.addColorStop(0.42, '#8e5e3d');
        trunkGrad.addColorStop(1, '#4c301e');
      } else {
        trunkGrad.addColorStop(0, '#d2c5b6');
        trunkGrad.addColorStop(0.45, '#f2eae0');
        trunkGrad.addColorStop(1, '#b8a898');
      }
      ctx.fillStyle = trunkGrad;
      ctx.strokeStyle = '#3d2a21';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-11, 0);
      ctx.quadraticCurveTo(-9, -36, -8, -70);
      ctx.lineTo(8, -70);
      ctx.quadraticCurveTo(9, -36, 11, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      if (d.variant === 1) {
        // Birch bark lenticels
        ctx.fillStyle = '#5c4b40';
        ctx.fillRect(-7, -50, 7, 3);
        ctx.fillRect(1, -30, 6, 3);
        ctx.fillRect(-6, -18, 5, 2.5);
      } else {
        // Oak bark furrows
        ctx.strokeStyle = 'rgba(54, 30, 14, 0.42)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-3, -6);
        ctx.quadraticCurveTo(-2, -30, -3, -58);
        ctx.moveTo(4, -10);
        ctx.quadraticCurveTo(5, -36, 3, -54);
        ctx.stroke();
      }

      // Stylized painterly multi-tier leafy canopy
      ctx.translate(sway * 0.7, 0);
      const puffs = [
        { cx: 0, cy: -88, r: 35 },
        { cx: -23, cy: -74, r: 25 },
        { cx: 23, cy: -72, r: 24 },
        { cx: -10, cy: -106, r: 20 },
        { cx: 14, cy: -98, r: 19 },
      ];
      ctx.fillStyle = '#25471c';
      for (const p of puffs) {
        ctx.beginPath();
        ctx.arc(p.cx, p.cy, p.r + 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = d.variant === 0 ? '#407e34' : '#4d923f';
      for (const p of puffs) {
        ctx.beginPath();
        ctx.arc(p.cx, p.cy, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Inner mid-tone sunlit leaf clumps
      ctx.fillStyle = d.variant === 0 ? '#5aa346' : '#6cb854';
      for (const [lx, ly, lr] of [
        [-12, -98, 17],
        [10, -88, 16],
        [-20, -76, 13],
      ]) {
        ctx.beginPath();
        ctx.arc(lx, ly, lr, 0, Math.PI * 2);
        ctx.fill();
      }

      // Lower canopy shadow crescent
      ctx.fillStyle = 'rgba(22, 52, 18, 0.34)';
      ctx.beginPath();
      ctx.ellipse(2, -62, 33, 11, 0, 0, Math.PI * 2);
      ctx.fill();

      // Sunlit crown highlights + tiny dappled leaf sparkles
      ctx.fillStyle = 'rgba(208, 245, 138, 0.56)';
      ctx.beginPath();
      ctx.ellipse(-12, -106, 15, 8.5, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(14, -102, 8.5, 5, 0.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.kind === 'bush') {
      // Ground contact shadow
      ctx.fillStyle = 'rgba(20, 32, 16, 0.2)';
      ctx.beginPath();
      ctx.ellipse(0, 1, 30, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      const bushPuffs = [
        { cx: -19, cy: -14, r: 16.5 },
        { cx: 0, cy: -24, r: 22.5 },
        { cx: 20, cy: -14, r: 15.5 },
      ];
      ctx.fillStyle = '#234519';
      for (const p of bushPuffs) {
        ctx.beginPath();
        ctx.arc(p.cx, p.cy, p.r + 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillRect(-23, -16, 46, 16);

      ctx.fillStyle = d.variant === 0 ? '#3f8430' : '#4a9439';
      for (const p of bushPuffs) {
        ctx.beginPath();
        ctx.arc(p.cx, p.cy, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillRect(-21, -14, 42, 14);

      // Layered sunlit leaf crown
      ctx.fillStyle = d.variant === 0 ? '#5fa849' : '#6db954';
      ctx.beginPath();
      ctx.arc(-5, -28, 13, 0, Math.PI * 2);
      ctx.arc(12, -19, 9, 0, Math.PI * 2);
      ctx.fill();

      // Soft bottom AO shadow
      ctx.fillStyle = 'rgba(20, 48, 16, 0.3)';
      ctx.fillRect(-20, -6, 40, 6);

      // Little cream blossoms with amber centers
      for (const [fx, fy, fr] of [
        [-9, -22, 3.3],
        [10, -18, 2.9],
        [-2, -11, 2.5],
      ]) {
        ctx.fillStyle = '#fff8dc';
        ctx.beginPath();
        ctx.arc(fx, fy, fr, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(fx, fy, fr * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (d.kind === 'flower') {
      const petals = ['#f472b6', '#fbbf24', '#ffffff'];
      const color = petals[d.variant % petals.length];
      for (let i = -1; i <= 1; i++) {
        const fx = i * 10;
        const fh = 15 + (i === 0 ? 6 : 0);
        ctx.strokeStyle = '#3d7a2c';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(fx, 0);
        ctx.quadraticCurveTo(fx + sway * 0.6, -fh * 0.6, fx + sway, -fh);
        ctx.stroke();

        // Tiny petal ring
        ctx.fillStyle = color;
        for (let k = 0; k < 5; k++) {
          const a = (k * Math.PI * 2) / 5;
          ctx.beginPath();
          ctx.arc(fx + sway + Math.cos(a) * 3.2, -fh + Math.sin(a) * 3.2, 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(fx + sway, -fh, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (d.kind === 'sign') {
      ctx.fillStyle = tex.woodPlank ?? '#8b5e3c';
      ctx.strokeStyle = '#3d2a21';
      ctx.lineWidth = 2;
      ctx.fillRect(-4, -36, 8, 36);
      ctx.strokeRect(-4, -36, 8, 36);
      ctx.beginPath();
      ctx.moveTo(-18, -48);
      ctx.lineTo(14, -48);
      ctx.lineTo(24, -39);
      ctx.lineTo(14, -30);
      ctx.lineTo(-18, -30);
      ctx.closePath();
      ctx.fillStyle = tex.woodPlank ?? '#d4a373';
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 226, 178, 0.35)';
      ctx.fillRect(-16, -47, 29, 5);
      ctx.stroke();
      // Little painted arrow
      ctx.strokeStyle = '#2d1a10';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-9, -39);
      ctx.lineTo(10, -39);
      ctx.moveTo(5, -43);
      ctx.lineTo(10, -39);
      ctx.lineTo(5, -35);
      ctx.stroke();
    } else if (d.kind === 'rock') {
      // Contact shadow
      ctx.fillStyle = 'rgba(20, 24, 28, 0.22)';
      ctx.beginPath();
      ctx.ellipse(0, 1, 20, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      const rGrad = ctx.createLinearGradient(-12, -22, 12, 0);
      rGrad.addColorStop(0, '#c0c7d0');
      rGrad.addColorStop(0.55, '#8c96a2');
      rGrad.addColorStop(1, '#606b77');
      ctx.fillStyle = rGrad;
      ctx.strokeStyle = '#374151';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, -10, 18, 12, 0, Math.PI, Math.PI * 2);
      ctx.lineTo(18, 0);
      ctx.lineTo(-18, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Subtle granite speckles & moss tuft
      ctx.fillStyle = 'rgba(255,255,255,0.34)';
      ctx.beginPath();
      ctx.ellipse(-6, -13, 6.5, 3.6, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4e9639';
      ctx.beginPath();
      ctx.ellipse(9, -15, 5.5, 3, 0.35, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.kind === 'fence') {
      ctx.fillStyle = tex.woodPlank ?? '#c49a6c';
      ctx.strokeStyle = '#4a3222';
      ctx.lineWidth = 1.9;
      ctx.fillRect(-26, -24, 52, 6);
      ctx.strokeRect(-26, -24, 52, 6);
      ctx.fillRect(-26, -13, 52, 6);
      ctx.strokeRect(-26, -13, 52, 6);
      for (const px of [-20, 0, 20]) {
        ctx.fillRect(px - 4, -30, 8, 30);
        ctx.strokeRect(px - 4, -30, 8, 30);
        // Sunlit top cap highlight
        ctx.fillStyle = 'rgba(255, 232, 196, 0.35)';
        ctx.fillRect(px - 3, -29, 6, 4);
        ctx.fillStyle = tex.woodPlank ?? '#c49a6c';
      }
    }
    ctx.restore();
  }
}

export function drawBlock(
  ctx: CanvasRenderingContext2D,
  b: Block,
  map: MapDefinition,
  time: number
): void {
  const tex = getTextures(ctx);
  const bumpOffset = b.bumpTimer ? -Math.sin((b.bumpTimer / 0.22) * Math.PI) * 10 : 0;
  ctx.save();
  ctx.translate(b.x, b.y + bumpOffset);

  if (b.kind === 'ground') {
    const isForest = b.style === 'forest';
    const isMines = b.style === 'mines';
    const isCandy = b.style === 'candy';
    const isStorm = b.style === 'candy_storm';
    const isParadise = b.style === 'paradise';

    if (isParadise) {
      // Sunlit white-marble celestial terrace with golden veining & lush emerald turf cap
      const bodyGrad = ctx.createLinearGradient(0, 14, 0, Math.min(b.h, 210));
      bodyGrad.addColorStop(0, '#fffdf7');
      bodyGrad.addColorStop(0.28, '#f5efe2');
      bodyGrad.addColorStop(0.68, '#e6dcc8');
      bodyGrad.addColorStop(1, '#c8bba1');
      ctx.fillStyle = bodyGrad;
      ctx.fillRect(0, 14, b.w, b.h - 14);

      // Warm marble strata & carved frieze band
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.fillRect(0, 42, b.w, 8);
      ctx.fillStyle = 'rgba(217, 179, 98, 0.24)';
      ctx.fillRect(0, 50, b.w, 12);
      ctx.fillStyle = 'rgba(196, 177, 140, 0.26)';
      ctx.fillRect(0, 96, b.w, 10);

      // Subtle diagonal golden-grey marble veins
      ctx.strokeStyle = 'rgba(180, 152, 102, 0.24)';
      ctx.lineWidth = 1.4;
      for (let vx = 28; vx < b.w - 20; vx += 88) {
        ctx.beginPath();
        ctx.moveTo(vx, 22);
        ctx.quadraticCurveTo(vx + 16, 48, vx - 6, 76);
        ctx.quadraticCurveTo(vx + 10, 108, vx + 4, Math.min(b.h, 148));
        ctx.stroke();
      }

      // Carved golden frieze arches along cliff face
      ctx.strokeStyle = 'rgba(217, 119, 6, 0.28)';
      ctx.lineWidth = 1.8;
      for (let ax = 36; ax < b.w - 28; ax += 64) {
        ctx.beginPath();
        ctx.arc(ax, 84, 18, Math.PI, 0);
        ctx.stroke();
        ctx.fillStyle = 'rgba(250, 204, 21, 0.35)';
        ctx.beginPath();
        ctx.moveTo(ax, 54);
        ctx.lineTo(ax + 4, 59);
        ctx.lineTo(ax, 64);
        ctx.lineTo(ax - 4, 59);
        ctx.closePath();
        ctx.fill();
      }

      // Lush emerald-jade garden turf cap
      const capGrad = ctx.createLinearGradient(0, 0, 0, 22);
      capGrad.addColorStop(0, '#6ee7b7');
      capGrad.addColorStop(0.45, '#10b981');
      capGrad.addColorStop(1, '#047857');
      ctx.fillStyle = capGrad;
      ctx.beginPath();
      ctx.roundRect(-2, 0, b.w + 4, 20, [10, 10, 4, 4]);
      ctx.fill();

      // Scalloped hanging emerald moss & tiny blossom tufts
      for (let gx = 16; gx < b.w - 12; gx += 28) {
        const drop = 7 + ((gx * 5) % 9);
        ctx.fillStyle = gx % 56 === 16 ? '#059669' : '#10b981';
        ctx.beginPath();
        ctx.arc(gx, 16, 10.5, 0, Math.PI);
        ctx.fill();
        ctx.beginPath();
        ctx.roundRect(gx - 4.5, 14, 9, drop + 5, 4.5);
        ctx.fill();
      }

      // Bright sunlit dew highlight on top lip
      ctx.fillStyle = 'rgba(236, 253, 245, 0.72)';
      ctx.fillRect(6, 2.5, Math.max(0, b.w - 12), 4);

      // Tiny garden blossoms along top edge
      const flowerColors = ['#fef08a', '#fbcfe8', '#ffffff', '#bae6fd'];
      for (let fx = 24; fx < b.w - 18; fx += 40) {
        ctx.fillStyle = flowerColors[(fx / 40 | 0) % flowerColors.length];
        ctx.beginPath();
        ctx.arc(fx, 8 + ((fx * 3) % 5), 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(fx, 8 + ((fx * 3) % 5), 1.1, 0, Math.PI * 2);
        ctx.fill();
      }

      // Gold molding line right under turf cap
      ctx.fillStyle = '#eab308';
      ctx.fillRect(0, 19, b.w, 2.5);

      ctx.strokeStyle = '#926728';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, b.h);
      ctx.lineTo(0, 8);
      ctx.quadraticCurveTo(0, 0, 8, 0);
      ctx.lineTo(b.w - 8, 0);
      ctx.quadraticCurveTo(b.w, 0, b.w, 8);
      ctx.lineTo(b.w, b.h);
      ctx.stroke();
    } else if (isStorm) {
      // Dark licorice-plum sponge body with neon magenta/cyan icing drips
      const bodyGrad = ctx.createLinearGradient(0, 14, 0, Math.min(b.h, 190));
      bodyGrad.addColorStop(0, '#3b155e');
      bodyGrad.addColorStop(0.32, '#240c3d');
      bodyGrad.addColorStop(0.72, '#160728');
      bodyGrad.addColorStop(1, '#0b0317');
      ctx.fillStyle = bodyGrad;
      ctx.fillRect(0, 14, b.w, b.h - 14);

      ctx.fillStyle = 'rgba(192, 38, 211, 0.22)';
      ctx.fillRect(0, 48, b.w, 10);
      ctx.fillRect(0, 96, b.w, 8);

      // Subtle glowing licorice-frost cracks & lightning flecks along storm cliff face
      ctx.strokeStyle = 'rgba(103, 232, 249, 0.26)';
      ctx.lineWidth = 1.6;
      for (let cx = 36; cx < b.w - 30; cx += 92) {
        const ch = 18 + ((cx * 17) % 34);
        ctx.beginPath();
        ctx.moveTo(cx, 24);
        ctx.lineTo(cx + 8, 24 + ch * 0.45);
        ctx.lineTo(cx - 5, 24 + ch * 0.72);
        ctx.lineTo(cx + 3, 24 + ch);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(232, 121, 249, 0.16)';
      for (let sx = 12; sx < b.w; sx += 58) {
        ctx.fillRect(sx, 20, 18, b.h - 20);
      }

      // Electric-violet frosting cap
      const capGrad = ctx.createLinearGradient(0, 0, 0, 22);
      capGrad.addColorStop(0, '#e879f9');
      capGrad.addColorStop(0.45, '#9333ea');
      capGrad.addColorStop(1, '#4c1d95');
      ctx.fillStyle = capGrad;
      ctx.beginPath();
      ctx.roundRect(-2, 0, b.w + 4, 20, [10, 10, 5, 5]);
      ctx.fill();

      // Stormy dripping icing
      for (let gx = 14; gx < b.w - 10; gx += 28) {
        const drip = 8 + ((gx * 7) % 11);
        ctx.fillStyle = gx % 56 === 14 ? '#a21caf' : '#6b21a8';
        ctx.beginPath();
        ctx.arc(gx, 16, 10.5, 0, Math.PI);
        ctx.fill();
        ctx.beginPath();
        ctx.roundRect(gx - 5, 14, 10, drip + 6, 5);
        ctx.fill();
      }

      // Crisp cyan top edge highlight for unmistakable landing readability
      ctx.fillStyle = 'rgba(103, 232, 249, 0.85)';
      ctx.fillRect(6, 2.5, b.w - 12, 4);

      // Glowing neon storm sprinkles
      const stormSprinkles = ['#22d3ee', '#f472b6', '#fde047', '#38bdf8'];
      for (let sx = 24; sx < b.w - 18; sx += 34) {
        ctx.save();
        ctx.translate(sx, 8 + ((sx * 5) % 6));
        ctx.rotate((((sx * 13) % 11) - 5) * 0.18);
        ctx.fillStyle = stormSprinkles[(sx / 34 | 0) % stormSprinkles.length];
        ctx.beginPath();
        ctx.roundRect(-4.5, -1.8, 9, 3.6, 1.8);
        ctx.fill();
        ctx.restore();
      }

      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, b.h);
      ctx.lineTo(0, 8);
      ctx.quadraticCurveTo(0, 0, 8, 0);
      ctx.lineTo(b.w - 8, 0);
      ctx.quadraticCurveTo(b.w, 0, b.w, 8);
      ctx.lineTo(b.w, b.h);
      ctx.stroke();
    } else if (isCandy) {
      // Vanilla-strawberry sponge cake body with pastel gradient & sprinkles
      const bodyGrad = ctx.createLinearGradient(0, 14, 0, Math.min(b.h, 190));
      bodyGrad.addColorStop(0, '#ffd6e7');
      bodyGrad.addColorStop(0.28, '#ffbfd9');
      bodyGrad.addColorStop(0.68, '#f9a8d4');
      bodyGrad.addColorStop(1, '#e879a8');
      ctx.fillStyle = bodyGrad;
      ctx.fillRect(0, 14, b.w, b.h - 14);

      // Soft cream wafer layers inside sponge
      ctx.fillStyle = 'rgba(255, 250, 245, 0.55)';
      ctx.fillRect(0, 48, b.w, 12);
      ctx.fillRect(0, 96, b.w, 10);

      // Subtle vertical pastel stripes
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      for (let sx = 0; sx < b.w; sx += 56) {
        ctx.fillRect(sx, 18, 22, b.h - 18);
      }

      // Whipped strawberry cream cap
      const capGrad = ctx.createLinearGradient(0, 0, 0, 22);
      capGrad.addColorStop(0, '#fff7fb');
      capGrad.addColorStop(0.55, '#ffe4f0');
      capGrad.addColorStop(1, '#f9a8d4');
      ctx.fillStyle = capGrad;
      ctx.beginPath();
      ctx.roundRect(-2, 0, b.w + 4, 20, [10, 10, 5, 5]);
      ctx.fill();

      // Scalloped icing drips along top lip
      for (let gx = 14; gx < b.w - 10; gx += 28) {
        const drip = 7 + ((gx * 7) % 10);
        ctx.fillStyle = 'rgba(219, 39, 119, 0.16)';
        ctx.beginPath();
        ctx.arc(gx, 20 + drip * 0.25, 11, 0, Math.PI);
        ctx.fill();

        ctx.fillStyle = '#fff5fa';
        ctx.beginPath();
        ctx.arc(gx, 16, 10.5, 0, Math.PI);
        ctx.fill();
        ctx.beginPath();
        ctx.roundRect(gx - 5, 14, 10, drip + 6, 5);
        ctx.fill();
      }

      // Glossy top highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.fillRect(6, 3, b.w - 12, 4);

      // Rainbow sugar sprinkles dotted across icing
      const sprinkleColors = ['#f43f5e', '#38bdf8', '#facc15', '#34d399', '#a855f7'];
      for (let sx = 24; sx < b.w - 18; sx += 34) {
        ctx.save();
        ctx.translate(sx, 8 + ((sx * 5) % 6));
        ctx.rotate((((sx * 13) % 11) - 5) * 0.18);
        ctx.fillStyle = sprinkleColors[(sx / 34 | 0) % sprinkleColors.length];
        ctx.beginPath();
        ctx.roundRect(-4.5, -1.8, 9, 3.6, 1.8);
        ctx.fill();
        ctx.restore();
      }

      // Berry-chocolate outline
      ctx.strokeStyle = '#6b2147';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, b.h);
      ctx.lineTo(0, 8);
      ctx.quadraticCurveTo(0, 0, 8, 0);
      ctx.lineTo(b.w - 8, 0);
      ctx.quadraticCurveTo(b.w, 0, b.w, 8);
      ctx.lineTo(b.w, b.h);
      ctx.stroke();
    } else {
      // Textured soil body with geological strata, pebbles & organic grain
      ctx.fillStyle = isMines
        ? (tex.dirtMines ?? '#241838')
        : isForest
          ? (tex.dirtForest ?? '#3f2e2b')
          : (tex.dirtMeadow ?? map.theme.dirtMain);
      ctx.fillRect(0, 14, b.w, b.h - 14);

      // Subtle deep-earth vertical AO gradient for weight and depth
      const depthShade = ctx.createLinearGradient(0, 16, 0, Math.min(b.h, 190));
      depthShade.addColorStop(0, isMines ? 'rgba(10, 4, 22, 0.56)' : 'rgba(18, 10, 6, 0.42)');
      depthShade.addColorStop(0.16, 'rgba(18, 10, 6, 0.08)');
      depthShade.addColorStop(0.7, 'rgba(18, 10, 6, 0.06)');
      depthShade.addColorStop(1, isMines ? 'rgba(8, 3, 18, 0.64)' : 'rgba(18, 10, 6, 0.48)');
      ctx.fillStyle = depthShade;
      ctx.fillRect(0, 14, b.w, b.h - 14);

      // Tiny hanging roots / glittering ore seams beneath turf edge
      if (isMines) {
        ctx.strokeStyle = 'rgba(103, 232, 249, 0.28)';
        ctx.lineWidth = 1.6;
        for (let rx = 38; rx < b.w - 28; rx += 86) {
          const rl = 10 + ((rx * 13) % 18);
          ctx.beginPath();
          ctx.moveTo(rx, 24);
          ctx.lineTo(rx + 6, 24 + rl * 0.5);
          ctx.lineTo(rx - 4, 24 + rl);
          ctx.stroke();
        }
      } else {
        ctx.strokeStyle = isForest ? 'rgba(110, 231, 183, 0.22)' : 'rgba(66, 38, 18, 0.36)';
        ctx.lineWidth = 1.6;
        for (let rx = 28; rx < b.w - 20; rx += 64) {
          const rl = 10 + ((rx * 7) % 14);
          ctx.beginPath();
          ctx.moveTo(rx, 20);
          ctx.quadraticCurveTo(rx + 4, 20 + rl * 0.5, rx - 2, 20 + rl);
          ctx.stroke();
        }
      }

      // Dark turf / basalt lip edge band
      ctx.fillStyle = isMines ? '#1a102e' : isForest ? '#0f4c3a' : map.theme.grassEdge;
      ctx.fillRect(0, 12, b.w, 13);

      // Lush grass / emerald forest moss / dark-violet crystalline basalt cap gradient
      const capGrad = ctx.createLinearGradient(0, 0, 0, 20);
      if (isMines) {
        capGrad.addColorStop(0, '#7c3aed');
        capGrad.addColorStop(0.42, '#4c1d95');
        capGrad.addColorStop(1, '#261442');
      } else if (isForest) {
        capGrad.addColorStop(0, '#34d399');
        capGrad.addColorStop(0.55, '#198763');
        capGrad.addColorStop(1, '#0f5e46');
      } else {
        capGrad.addColorStop(0, '#85e04f');
        capGrad.addColorStop(0.55, map.theme.grassTop);
        capGrad.addColorStop(1, '#3f8f28');
      }
      ctx.fillStyle = capGrad;
      ctx.beginPath();
      ctx.roundRect(-2, 0, b.w + 4, 18, [8, 8, 4, 4]);
      ctx.fill();

      // Scalloped hanging grass / moss / jagged rock fringe
      if (isMines) {
        for (let gx = 14; gx < b.w - 10; gx += 28) {
          const h = 6 + ((gx * 7) % 8);
          ctx.fillStyle = '#241440';
          ctx.beginPath();
          ctx.moveTo(gx - 10, 16);
          ctx.lineTo(gx, 16 + h);
          ctx.lineTo(gx + 10, 16);
          ctx.closePath();
          ctx.fill();
        }
        // Subtle twinkling cyan diamond glints along rock surface
        ctx.fillStyle = 'rgba(165, 243, 252, 0.56)';
        for (let bx = 42; bx < b.w - 24; bx += 112) {
          ctx.beginPath();
          ctx.moveTo(bx, 2);
          ctx.lineTo(bx + 4, 5);
          ctx.lineTo(bx, 8);
          ctx.lineTo(bx - 4, 5);
          ctx.closePath();
          ctx.fill();
        }
      } else {
        for (let gx = 10; gx < b.w - 8; gx += 22) {
          const h = 8 + ((gx * 5) % 9);
          ctx.fillStyle = isForest ? 'rgba(6, 40, 32, 0.35)' : 'rgba(28, 60, 16, 0.28)';
          ctx.beginPath();
          ctx.arc(gx, 18, h * 0.68, 0, Math.PI);
          ctx.fill();

          ctx.fillStyle = isForest ? '#198763' : map.theme.grassTop;
          ctx.beginPath();
          ctx.arc(gx, 15.5, h * 0.62, 0, Math.PI);
          ctx.fill();
        }
      }

      // Soft mossy speckle overlay on forest turf
      if (isForest && tex.mossSurface) {
        ctx.fillStyle = tex.mossSurface;
        ctx.fillRect(2, 0, b.w - 4, 16);
      }

      // Top bright rim highlight
      ctx.fillStyle = isMines
        ? 'rgba(196, 181, 253, 0.45)'
        : isForest
          ? 'rgba(167, 243, 208, 0.5)'
          : 'rgba(232, 255, 168, 0.65)';
      ctx.fillRect(4, 2, b.w - 8, 3.8);

      // Subtle swaying grass blades along top edge (skipped for rocky mines)
      if (!isMines) {
        ctx.strokeStyle = isForest ? '#6ee7b7' : '#53a62e';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        const sway = Math.sin(time * 2.4 + b.x * 0.02) * 2.2;
        for (let bx = 24; bx < b.w - 18; bx += 52) {
          ctx.beginPath();
          ctx.moveTo(bx, 1);
          ctx.quadraticCurveTo(bx + sway * 0.5, -5, bx + sway, -9);
          ctx.moveTo(bx + 6, 1);
          ctx.quadraticCurveTo(bx + 6 + sway * 0.5, -4, bx + 8 + sway, -7);
          ctx.stroke();
        }
      }

      // Side & top outline
      ctx.strokeStyle = isMines ? '#0d061a' : isForest ? '#0b1e1a' : '#3d2a21';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, b.h);
      ctx.lineTo(0, 6);
      ctx.quadraticCurveTo(0, 0, 6, 0);
      ctx.lineTo(b.w - 6, 0);
      ctx.quadraticCurveTo(b.w, 0, b.w, 6);
      ctx.lineTo(b.w, b.h);
      ctx.stroke();
    }
  } else if (b.kind === 'brick') {
    const isCandy = b.style === 'candy';
    const isStorm = b.style === 'candy_storm';
    const isParadise = b.style === 'paradise';
    // Soft drop shadow beneath floating brick
    ctx.fillStyle = isStorm
      ? 'rgba(6, 3, 18, 0.42)'
      : isCandy
        ? 'rgba(131, 24, 67, 0.18)'
        : isParadise
          ? 'rgba(120, 90, 40, 0.2)'
          : 'rgba(20, 14, 10, 0.18)';
    ctx.beginPath();
    ctx.roundRect(2, 5, b.w, b.h, isCandy || isStorm || isParadise ? 9 : 7);
    ctx.fill();

    if (isParadise) {
      // Sculpted ivory-marble coffered block with golden trim & emerald inset
      const mGrad = ctx.createLinearGradient(0, 0, 0, b.h);
      mGrad.addColorStop(0, '#fffdf7');
      mGrad.addColorStop(0.55, '#f2e8d4');
      mGrad.addColorStop(1, '#d8c8a8');
      ctx.fillStyle = mGrad;
      ctx.beginPath();
      ctx.roundRect(0, 0, b.w, b.h, 8);
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.fillRect(4, 2, Math.max(0, b.w - 8), 5);

      ctx.strokeStyle = '#d4a33b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(6, 6, Math.max(4, b.w - 12), Math.max(4, b.h - 12), 4);
      ctx.stroke();

      // Golden diamond rosette
      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.moveTo(b.w / 2, b.h / 2 - 5);
      ctx.lineTo(b.w / 2 + 5, b.h / 2);
      ctx.lineTo(b.w / 2, b.h / 2 + 5);
      ctx.lineTo(b.w / 2 - 5, b.h / 2);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#926728';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(0, 0, b.w, b.h, 8);
      ctx.stroke();
    } else if (isStorm) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(0, 0, b.w, b.h, 8);
      ctx.clip();
      const wGrad = ctx.createLinearGradient(0, 0, 0, b.h);
      wGrad.addColorStop(0, '#7e22ce');
      wGrad.addColorStop(0.32, '#4c1d95');
      wGrad.addColorStop(0.32, '#1e1b4b');
      wGrad.addColorStop(0.55, '#311042');
      wGrad.addColorStop(0.55, '#6b21a8');
      wGrad.addColorStop(1, '#2e1065');
      ctx.fillStyle = wGrad;
      ctx.fillRect(0, 0, b.w, b.h);
      ctx.strokeStyle = 'rgba(103, 232, 249, 0.32)';
      ctx.lineWidth = 1.6;
      for (let rx = -b.h; rx < b.w + b.h; rx += 16) {
        ctx.beginPath();
        ctx.moveTo(rx, 0);
        ctx.lineTo(rx + b.h, b.h);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(103, 232, 249, 0.48)';
      ctx.fillRect(0, 0, b.w, 5);
      ctx.restore();
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(0, 0, b.w, b.h, 8);
      ctx.stroke();
    } else if (isCandy) {
      // Frosted strawberry wafer brick
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(0, 0, b.w, b.h, 8);
      ctx.clip();
      const wGrad = ctx.createLinearGradient(0, 0, 0, b.h);
      wGrad.addColorStop(0, '#fbcfe8');
      wGrad.addColorStop(0.32, '#f9a8d4');
      wGrad.addColorStop(0.32, '#fff5f7');
      wGrad.addColorStop(0.55, '#ffe4e6');
      wGrad.addColorStop(0.55, '#f472b6');
      wGrad.addColorStop(1, '#ec4899');
      ctx.fillStyle = wGrad;
      ctx.fillRect(0, 0, b.w, b.h);

      // Subtle crisscross wafer ridges
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
      ctx.lineWidth = 1.6;
      for (let rx = -b.h; rx < b.w + b.h; rx += 16) {
        ctx.beginPath();
        ctx.moveTo(rx, 0);
        ctx.lineTo(rx + b.h, b.h);
        ctx.stroke();
      }
      // Cream top sheen
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.fillRect(0, 0, b.w, 6);
      ctx.restore();

      ctx.strokeStyle = '#6b2147';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(0, 0, b.w, b.h, 8);
      ctx.stroke();
    } else {
      // Real terracotta running-bond brick texture
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(0, 0, b.w, b.h, 6);
      ctx.clip();
      ctx.fillStyle = tex.brickTerracotta ?? '#c86c43';
      ctx.fillRect(0, 0, b.w, b.h);

      // Top sunlit bevel & lower shadow lip
      ctx.fillStyle = 'rgba(255, 232, 198, 0.34)';
      ctx.fillRect(0, 0, b.w, 5);
      ctx.fillStyle = 'rgba(54, 20, 10, 0.3)';
      ctx.fillRect(0, b.h - 5, b.w, 5);
      ctx.restore();

      ctx.strokeStyle = '#3d2a21';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(0, 0, b.w, b.h, 6);
      ctx.stroke();
    }
  } else if (b.kind === 'crate') {
    const used = Boolean(b.used);
    const isCastle = b.style === 'castle';
    const isForest = b.style === 'forest';
    const isMines = b.style === 'mines';
    const isCandy = b.style === 'candy';
    const isStorm = b.style === 'candy_storm';
    const isParadise = b.style === 'paradise';

    // Subtle soft glow halo on active mystery crates
    if (!used) {
      const aura = ctx.createRadialGradient(b.w / 2, b.h / 2, 10, b.w / 2, b.h / 2, b.w * 0.92);
      if (isParadise) {
        aura.addColorStop(0, 'rgba(253, 224, 71, 0.5)');
        aura.addColorStop(1, 'rgba(253, 224, 71, 0)');
      } else if (isStorm) {
        aura.addColorStop(0, 'rgba(34, 211, 238, 0.48)');
        aura.addColorStop(1, 'rgba(34, 211, 238, 0)');
      } else if (isCandy) {
        aura.addColorStop(0, 'rgba(244, 114, 182, 0.42)');
        aura.addColorStop(1, 'rgba(244, 114, 182, 0)');
      } else if (isMines) {
        aura.addColorStop(0, 'rgba(103, 232, 249, 0.36)');
        aura.addColorStop(1, 'rgba(103, 232, 249, 0)');
      } else if (isForest) {
        aura.addColorStop(0, 'rgba(52, 211, 153, 0.32)');
        aura.addColorStop(1, 'rgba(52, 211, 153, 0)');
      } else {
        aura.addColorStop(0, 'rgba(250, 204, 21, 0.34)');
        aura.addColorStop(1, 'rgba(250, 204, 21, 0)');
      }
      ctx.fillStyle = aura;
      ctx.fillRect(-18, -18, b.w + 36, b.h + 36);
    }

    // Metallic / enameled gradient face
    const cGrad = ctx.createLinearGradient(0, 0, b.w, b.h);
    if (used) {
      cGrad.addColorStop(0, isParadise ? '#e8dfd0' : isStorm ? '#312e81' : isCandy ? '#e9d5df' : isMines ? '#3b2b54' : isCastle ? '#554a61' : isForest ? '#3d6159' : '#ad9781');
      cGrad.addColorStop(1, isParadise ? '#c7bba3' : isStorm ? '#1e1b4b' : isCandy ? '#c7a4b5' : isMines ? '#211730' : isCastle ? '#393042' : isForest ? '#263d38' : '#7b6857');
    } else if (isParadise) {
      cGrad.addColorStop(0, '#fffdf2');
      cGrad.addColorStop(0.5, '#fde68a');
      cGrad.addColorStop(1, '#d97706');
    } else if (isStorm) {
      cGrad.addColorStop(0, '#c026d3');
      cGrad.addColorStop(0.5, '#6d28d9');
      cGrad.addColorStop(1, '#1e1b4b');
    } else if (isCandy) {
      cGrad.addColorStop(0, '#fbcfe8');
      cGrad.addColorStop(0.5, '#f472b6');
      cGrad.addColorStop(1, '#db2777');
    } else if (isMines) {
      cGrad.addColorStop(0, '#c084fc');
      cGrad.addColorStop(0.55, '#7c3aed');
      cGrad.addColorStop(1, '#4c1d95');
    } else if (isForest) {
      cGrad.addColorStop(0, '#34d399');
      cGrad.addColorStop(0.55, '#10b981');
      cGrad.addColorStop(1, '#047857');
    } else if (isCastle) {
      cGrad.addColorStop(0, '#f59e0b');
      cGrad.addColorStop(0.55, '#d97706');
      cGrad.addColorStop(1, '#92400e');
    } else {
      cGrad.addColorStop(0, '#fde047');
      cGrad.addColorStop(0.45, '#f4b43e');
      cGrad.addColorStop(1, '#ca8a04');
    }
    ctx.fillStyle = cGrad;
    ctx.beginPath();
    ctx.roundRect(0, 0, b.w, b.h, 8);
    ctx.fill();

    // Ribbon cross on candy / paradise gift crates
    if ((isCandy || isStorm || isParadise) && !used) {
      ctx.fillStyle = isParadise ? 'rgba(16, 185, 129, 0.85)' : isStorm ? 'rgba(34, 211, 238, 0.92)' : 'rgba(254, 240, 138, 0.9)';
      ctx.fillRect(b.w / 2 - 4.5, 2, 9, b.h - 4);
      ctx.fillRect(2, b.h / 2 - 4.5, b.w - 4, 9);
    }

    // Diagonal metallic specular sheen on active crate
    if (!used) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(2, 2, b.w - 4, b.h - 4, 6);
      ctx.clip();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
      ctx.beginPath();
      ctx.moveTo(-4, 18);
      ctx.lineTo(18, -4);
      ctx.lineTo(30, -4);
      ctx.lineTo(-4, 30);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Inner recessed bevel frame
    ctx.strokeStyle = used
      ? (isParadise ? '#a39376' : isStorm ? '#312e81' : isCandy ? '#8d6478' : isMines ? '#160e24' : isCastle ? '#251d2e' : isForest ? '#192d29' : '#5e4d3e')
      : isParadise ? '#b45309' : isStorm ? '#22d3ee' : isCandy ? '#9d174d' : isMines ? '#2e1065' : isCastle ? '#6b3704' : isForest ? '#064e3b' : '#9a5e08';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(5, 5, b.w - 10, b.h - 10, 5);
    ctx.stroke();

    // Glossy corner rivets
    for (const [rx, ry] of [
      [9, 9],
      [b.w - 9, 9],
      [9, b.h - 9],
      [b.w - 9, b.h - 9],
    ]) {
      ctx.fillStyle = used ? (isStorm ? '#1e1b4b' : '#5b4855') : isParadise ? '#92400e' : isStorm ? '#0f0724' : isCandy ? '#831843' : isMines ? '#1e1b4b' : isForest ? '#022c22' : '#6c3f06';
      ctx.beginPath();
      ctx.arc(rx, ry, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.beginPath();
      ctx.arc(rx - 0.7, ry - 0.7, 1, 0, Math.PI * 2);
      ctx.fill();
    }

    if (!used) {
      const pulse = 1 + Math.sin(time * 5.2) * 0.06;
      ctx.save();
      ctx.translate(b.w / 2, b.h / 2 + 2);
      ctx.scale(pulse, pulse);
      ctx.font = '800 28px Rubik, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = isParadise ? '#78350f' : isStorm ? '#0f0724' : isCandy ? '#6b2147' : isMines ? '#1e1b4b' : isForest ? '#064e3b' : '#5c3405';
      ctx.lineWidth = 4;
      ctx.strokeText('?', 0, 1.5);
      ctx.fillStyle = isStorm ? '#67e8f9' : isMines ? '#a5f3fc' : '#fffdf2';
      ctx.fillText('?', 0, 0);
      ctx.restore();
    }

    ctx.strokeStyle = isParadise ? '#926728' : isStorm ? '#67e8f9' : isCandy ? '#6b2147' : isMines ? '#0d061a' : isCastle ? '#120b1a' : isForest ? '#0f2421' : '#3d2a21';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(0, 0, b.w, b.h, 8);
    ctx.stroke();
  } else if (b.kind === 'stone') {
    const isCastle = b.style === 'castle';
    const isForest = b.style === 'forest';
    const isMines = b.style === 'mines';
    const isCandy = b.style === 'candy';
    const isStorm = b.style === 'candy_storm';
    const isParadise = b.style === 'paradise';

    if (isParadise) {
      // Floating white-marble garden slab with emerald moss rim, gold trim & trailing ivy
      ctx.fillStyle = 'rgba(120, 90, 40, 0.2)';
      ctx.beginPath();
      ctx.roundRect(2, 6, b.w, b.h, 12);
      ctx.fill();

      const mGrad = ctx.createLinearGradient(0, 0, 0, b.h);
      mGrad.addColorStop(0, '#fffdf7');
      mGrad.addColorStop(0.5, '#f2e8d5');
      mGrad.addColorStop(1, '#d9ccb2');
      ctx.fillStyle = mGrad;
      ctx.beginPath();
      ctx.roundRect(0, 0, b.w, b.h, 11);
      ctx.fill();

      // Lush emerald strip on top
      const turfGrad = ctx.createLinearGradient(0, 0, 0, 11);
      turfGrad.addColorStop(0, '#6ee7b7');
      turfGrad.addColorStop(1, '#10b981');
      ctx.fillStyle = turfGrad;
      ctx.beginPath();
      ctx.roundRect(0, 0, b.w, Math.min(9, b.h * 0.42), [11, 11, 3, 3]);
      ctx.fill();

      // Golden filigree line
      ctx.fillStyle = '#eab308';
      ctx.fillRect(6, Math.min(9, b.h * 0.42), Math.max(0, b.w - 12), 2.5);

      if (b.oneWay) {
        // Gentle trailing emerald ivy tendrils underneath
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        for (let vx = 24; vx < b.w - 18; vx += 44) {
          const vl = 7 + ((vx * 5) % 8);
          ctx.beginPath();
          ctx.moveTo(vx, b.h - 2);
          ctx.quadraticCurveTo(vx + 4, b.h + vl * 0.5, vx - 2, b.h + vl);
          ctx.stroke();
          ctx.fillStyle = '#fbcfe8';
          ctx.beginPath();
          ctx.arc(vx - 2, b.h + vl, 2.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.strokeStyle = '#926728';
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.roundRect(0, 0, b.w, b.h, 11);
      ctx.stroke();
    } else if (isStorm) {
      // Dark thunder-marshmallow slab with electric cyan rim & violet drips
      ctx.fillStyle = 'rgba(6, 3, 18, 0.42)';
      ctx.beginPath();
      ctx.roundRect(2, 7, b.w, b.h, 12);
      ctx.fill();

      const mGrad = ctx.createLinearGradient(0, 0, 0, b.h);
      mGrad.addColorStop(0, '#4c1d95');
      mGrad.addColorStop(0.5, '#2e1065');
      mGrad.addColorStop(1, '#1e1b4b');
      ctx.fillStyle = mGrad;
      ctx.beginPath();
      ctx.roundRect(0, 0, b.w, b.h, 12);
      ctx.fill();

      // Electric magenta-cyan icing lip
      const icingGrad = ctx.createLinearGradient(0, 0, 0, 12);
      icingGrad.addColorStop(0, '#e879f9');
      icingGrad.addColorStop(1, '#9333ea');
      ctx.fillStyle = icingGrad;
      ctx.beginPath();
      ctx.roundRect(0, 0, b.w, Math.min(10, b.h * 0.45), [12, 12, 4, 4]);
      ctx.fill();

      ctx.fillStyle = 'rgba(103, 232, 249, 0.85)';
      ctx.fillRect(8, 2.5, Math.max(0, b.w - 16), 3);

      if (b.oneWay) {
        ctx.fillStyle = '#9333ea';
        for (let dx = 22; dx < b.w - 18; dx += 36) {
          const dl = 5 + ((dx * 7) % 8);
          ctx.beginPath();
          ctx.roundRect(dx - 4.5, b.h - 4, 9, dl + 4, 4.5);
          ctx.fill();
        }
      }

      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(0, 0, b.w, b.h, 12);
      ctx.stroke();
    } else if (isCandy) {
      // Fluffy pastel marshmallow / frosted cloud platform
      ctx.fillStyle = 'rgba(131, 24, 67, 0.16)';
      ctx.beginPath();
      ctx.roundRect(2, 6, b.w, b.h, 12);
      ctx.fill();

      const mGrad = ctx.createLinearGradient(0, 0, 0, b.h);
      mGrad.addColorStop(0, '#fff7fb');
      mGrad.addColorStop(0.45, '#fde4f2');
      mGrad.addColorStop(1, '#e9d5ff');
      ctx.fillStyle = mGrad;
      ctx.beginPath();
      ctx.roundRect(0, 0, b.w, b.h, 12);
      ctx.fill();

      // Strawberry icing strip on top
      const icingGrad = ctx.createLinearGradient(0, 0, 0, 12);
      icingGrad.addColorStop(0, '#f9a8d4');
      icingGrad.addColorStop(1, '#f472b6');
      ctx.fillStyle = icingGrad;
      ctx.beginPath();
      ctx.roundRect(0, 0, b.w, Math.min(11, b.h * 0.48), [12, 12, 4, 4]);
      ctx.fill();

      // Glossy icing highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.fillRect(8, 2.5, Math.max(0, b.w - 16), 3);

      // Cute pink icing drips under one-way marshmallow slabs
      if (b.oneWay) {
        ctx.fillStyle = '#f9a8d4';
        for (let dx = 22; dx < b.w - 18; dx += 36) {
          const dl = 5 + ((dx * 7) % 8);
          ctx.beginPath();
          ctx.roundRect(dx - 4.5, b.h - 4, 9, dl + 4, 4.5);
          ctx.fill();
        }
      }

      ctx.strokeStyle = '#6b2147';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(0, 0, b.w, b.h, 12);
      ctx.stroke();
    } else {
      // Subtle floating shadow under one-way stone ledges
      if (b.oneWay) {
        ctx.fillStyle = isMines || isCastle ? 'rgba(0, 0, 0, 0.32)' : 'rgba(12, 24, 22, 0.22)';
        ctx.beginPath();
        ctx.roundRect(2, 5, b.w, b.h, 6);
        ctx.fill();
      }

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(0, 0, b.w, b.h, 6);
      ctx.clip();

      // Seamless chiseled stone masonry pattern
      ctx.fillStyle = isMines
        ? (tex.stoneMines ?? '#2d1e47')
        : isCastle
          ? (tex.stoneCastle ?? '#3b314a')
          : isForest
            ? (tex.stoneForest ?? '#35544e')
            : (tex.stoneMeadow ?? '#9aa3ad');
      ctx.fillRect(0, 0, b.w, b.h);

      // Subtle vertical shading across block body
      const vShade = ctx.createLinearGradient(0, 0, 0, Math.min(b.h, 140));
      vShade.addColorStop(0, 'rgba(255, 255, 255, 0.1)');
      vShade.addColorStop(1, 'rgba(0, 0, 0, 0.28)');
      ctx.fillStyle = vShade;
      ctx.fillRect(0, 0, b.w, b.h);

      // Top readable rim / emerald moss strip / glowing amethyst edge
      if (isMines) {
        const mGrad = ctx.createLinearGradient(0, 0, 0, 8);
        mGrad.addColorStop(0, '#c4b5fd');
        mGrad.addColorStop(1, '#6d28d9');
        ctx.fillStyle = mGrad;
        ctx.fillRect(0, 0, b.w, 7);
      } else if (isForest) {
        const mGrad = ctx.createLinearGradient(0, 0, 0, 9);
        mGrad.addColorStop(0, '#6ee7b7');
        mGrad.addColorStop(1, '#10b981');
        ctx.fillStyle = mGrad;
        ctx.fillRect(0, 0, b.w, 8);
      } else if (isCastle) {
        ctx.fillStyle = 'rgba(216, 198, 245, 0.26)';
        ctx.fillRect(0, 0, b.w, 5);
      } else {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
        ctx.fillRect(0, 0, b.w, 5);
      }
      ctx.restore();

      // Hanging glowing crystal stalactites on mine one-way platforms
      if (isMines && b.oneWay) {
        for (let vx = 28; vx < b.w - 20; vx += 56) {
          const vl = 7 + ((vx * 11) % 10);
          ctx.fillStyle = vx % 112 === 28 ? '#22d3ee' : '#a855f7';
          ctx.beginPath();
          ctx.moveTo(vx - 4, b.h - 1);
          ctx.lineTo(vx, b.h + vl);
          ctx.lineTo(vx + 4, b.h - 1);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Hanging mossy tendrils on forest one-way platforms
      if (isForest && b.oneWay) {
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.65)';
        ctx.lineWidth = 2;
        for (let vx = 22; vx < b.w - 16; vx += 44) {
          const vl = 8 + ((vx * 11) % 14);
          ctx.beginPath();
          ctx.moveTo(vx, b.h - 2);
          ctx.quadraticCurveTo(vx + 3, b.h + vl * 0.5, vx - 1, b.h + vl);
          ctx.stroke();
        }
      }

      ctx.strokeStyle = isMines ? '#0d061a' : isCastle ? '#120b1a' : isForest ? '#0b1e1a' : '#2d3748';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(0, 0, b.w, b.h, 6);
      ctx.stroke();
    }
  } else if (b.kind === 'pipe') {
    const isCandy = b.style === 'candy';
    const isStorm = b.style === 'candy_storm';
    const isParadise = b.style === 'paradise';
    // Ground ambient shadow ring around pipe base
    ctx.fillStyle = isStorm
      ? 'rgba(6, 3, 18, 0.42)'
      : isCandy
        ? 'rgba(131, 24, 67, 0.22)'
        : isParadise
          ? 'rgba(120, 90, 40, 0.2)'
          : 'rgba(18, 32, 14, 0.26)';
    ctx.beginPath();
    ctx.ellipse(b.w / 2, b.h + 1, b.w * 0.56, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    if (isParadise) {
      // Fluted classical white-marble column with gilded cap
      const pGrad = ctx.createLinearGradient(6, 0, b.w - 6, 0);
      pGrad.addColorStop(0, '#cfc2a8');
      pGrad.addColorStop(0.24, '#fffdf7');
      pGrad.addColorStop(0.55, '#f2e8d4');
      pGrad.addColorStop(1, '#c0b090');
      ctx.fillStyle = pGrad;
      ctx.fillRect(6, 18, b.w - 12, b.h - 18);

      // Vertical flutes
      ctx.strokeStyle = 'rgba(146, 103, 40, 0.28)';
      ctx.lineWidth = 2;
      for (let fx = 14; fx < b.w - 12; fx += 10) {
        ctx.beginPath();
        ctx.moveTo(fx, 22);
        ctx.lineTo(fx, b.h - 4);
        ctx.stroke();
      }
      ctx.strokeStyle = '#926728';
      ctx.lineWidth = 2.4;
      ctx.strokeRect(6, 18, b.w - 12, b.h - 18);

      const lipGrad = ctx.createLinearGradient(0, 0, 0, 22);
      lipGrad.addColorStop(0, '#fef08a');
      lipGrad.addColorStop(0.45, '#eab308');
      lipGrad.addColorStop(1, '#b45309');
      ctx.fillStyle = lipGrad;
      ctx.beginPath();
      ctx.roundRect(0, 0, b.w, 22, 8);
      ctx.fill();
      ctx.stroke();
    } else if (isStorm) {
      // Black-licorice & neon-magenta storm pillar
      ctx.save();
      ctx.beginPath();
      ctx.rect(6, 18, b.w - 12, b.h - 18);
      ctx.clip();
      ctx.fillStyle = '#1e132c';
      ctx.fillRect(6, 18, b.w - 12, b.h - 18);
      ctx.fillStyle = '#c026d3';
      for (let sy = -b.w; sy < b.h + b.w; sy += 26) {
        ctx.beginPath();
        ctx.moveTo(4, sy);
        ctx.lineTo(b.w - 4, sy + 20);
        ctx.lineTo(b.w - 4, sy + 30);
        ctx.lineTo(4, sy + 10);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(6, 18, b.w - 12, b.h - 18);

      const lipGrad = ctx.createLinearGradient(0, 0, 0, 22);
      lipGrad.addColorStop(0, '#67e8f9');
      lipGrad.addColorStop(0.5, '#7e22ce');
      lipGrad.addColorStop(1, '#311042');
      ctx.fillStyle = lipGrad;
      ctx.beginPath();
      ctx.roundRect(0, 0, b.w, 22, 8);
      ctx.fill();
      ctx.stroke();
    } else if (isCandy) {
      // Peppermint candy-cane striped pillar
      ctx.save();
      ctx.beginPath();
      ctx.rect(6, 18, b.w - 12, b.h - 18);
      ctx.clip();
      ctx.fillStyle = '#fff5f8';
      ctx.fillRect(6, 18, b.w - 12, b.h - 18);
      ctx.fillStyle = '#f43f5e';
      for (let sy = -b.w; sy < b.h + b.w; sy += 26) {
        ctx.beginPath();
        ctx.moveTo(4, sy);
        ctx.lineTo(b.w - 4, sy + 20);
        ctx.lineTo(b.w - 4, sy + 32);
        ctx.lineTo(4, sy + 12);
        ctx.closePath();
        ctx.fill();
      }
      // Cylindrical highlight & shadow
      const cylGrad = ctx.createLinearGradient(6, 0, b.w - 6, 0);
      cylGrad.addColorStop(0, 'rgba(107, 33, 71, 0.25)');
      cylGrad.addColorStop(0.28, 'rgba(255, 255, 255, 0.4)');
      cylGrad.addColorStop(0.55, 'rgba(255, 255, 255, 0)');
      cylGrad.addColorStop(1, 'rgba(107, 33, 71, 0.28)');
      ctx.fillStyle = cylGrad;
      ctx.fillRect(6, 18, b.w - 12, b.h - 18);
      ctx.restore();

      ctx.strokeStyle = '#6b2147';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(6, 18, b.w - 12, b.h - 18);

      // Frosted pink collar lip
      const lipGrad = ctx.createLinearGradient(0, 0, 0, 22);
      lipGrad.addColorStop(0, '#fbcfe8');
      lipGrad.addColorStop(0.5, '#f472b6');
      lipGrad.addColorStop(1, '#db2777');
      ctx.fillStyle = lipGrad;
      ctx.beginPath();
      ctx.roundRect(0, 0, b.w, 22, 8);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.fillRect(10, 3, 14, 14);
      ctx.stroke();
    } else {
      // Glossy cylindrical enamel pipe gradient
      const pGrad = ctx.createLinearGradient(0, 0, b.w, 0);
      pGrad.addColorStop(0, '#235e1e');
      pGrad.addColorStop(0.18, '#53b842');
      pGrad.addColorStop(0.32, '#8ef06e');
      pGrad.addColorStop(0.55, '#42a336');
      pGrad.addColorStop(0.84, '#296e22');
      pGrad.addColorStop(1, '#1a4715');
      ctx.fillStyle = pGrad;
      ctx.fillRect(6, 18, b.w - 12, b.h - 18);

      // Crisp vertical specular reflection band
      ctx.fillStyle = 'rgba(255, 255, 240, 0.34)';
      ctx.fillRect(15, 22, 6, b.h - 24);

      // Shadow crease right under pipe lip
      ctx.fillStyle = 'rgba(12, 34, 10, 0.36)';
      ctx.fillRect(6, 22, b.w - 12, 7);

      ctx.strokeStyle = '#173014';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(6, 18, b.w - 12, b.h - 18);

      // Pipe lip collar with subtle rounded shine
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.roundRect(0, 0, b.w, 22, 6);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 240, 0.36)';
      ctx.fillRect(10, 3, 12, 16);
      ctx.stroke();

      // Corner rivets on lip collar for handcrafted mechanical look
      ctx.fillStyle = '#1e4a19';
      ctx.beginPath();
      ctx.arc(8, 11, 2, 0, Math.PI * 2);
      ctx.arc(b.w - 8, 11, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (b.kind === 'bounce') {
    const comp = b.bounceCompress ?? 0;
    const squashY = 1 - comp * 0.34;
    const squashX = 1 + comp * 0.2;
    ctx.translate(b.w / 2, b.h);
    ctx.scale(squashX, squashY);

    if (b.style === 'paradise') {
      // Blooming golden-turquoise lotus lily-pad trampoline
      const pulse = 0.78 + 0.22 * Math.sin(time * 4.4 + b.x * 0.02);
      const glow = ctx.createRadialGradient(0, -18, 4, 0, -18, 44);
      glow.addColorStop(0, `rgba(253, 224, 71, ${0.46 * pulse})`);
      glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, -18, 44, 0, Math.PI * 2);
      ctx.fill();

      // Emerald lotus leaf base
      ctx.fillStyle = '#059669';
      ctx.strokeStyle = '#064e3b';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, -7, 30, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Pink-gold lotus petals cradling the pad
      for (let i = -2; i <= 2; i++) {
        ctx.save();
        ctx.translate(i * 10, -12);
        ctx.rotate(i * 0.28);
        ctx.fillStyle = Math.abs(i) === 2 ? '#f9a8d4' : '#fbcfe8';
        ctx.strokeStyle = '#9d174d';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(0, -7, 7, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Radiant golden spring cushion
      const lGrad = ctx.createLinearGradient(-26, -32, 26, -12);
      lGrad.addColorStop(0, '#fef08a');
      lGrad.addColorStop(0.5, '#facc15');
      lGrad.addColorStop(1, '#10b981');
      ctx.fillStyle = lGrad;
      ctx.strokeStyle = '#926728';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-27, -30, 54, 19, [13, 13, 6, 6]);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#fffdf2';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-8, -17);
      ctx.lineTo(0, -24);
      ctx.lineTo(8, -17);
      ctx.stroke();
    } else if (b.style === 'candy_storm') {
      // Electric magenta-cyan plasma jelly bounce pad
      const pulse = 0.72 + 0.28 * Math.sin(time * 6.8 + b.x * 0.02);
      const glow = ctx.createRadialGradient(0, -18, 4, 0, -18, 46);
      glow.addColorStop(0, `rgba(34, 211, 238, ${0.58 * pulse})`);
      glow.addColorStop(1, 'rgba(34, 211, 238, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, -18, 46, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#1e1b4b';
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(-24, -13, 48, 13, 5);
      ctx.fill();
      ctx.stroke();

      const jGrad = ctx.createLinearGradient(-30, -32, 30, -10);
      jGrad.addColorStop(0, '#22d3ee');
      jGrad.addColorStop(0.5, '#c026d3');
      jGrad.addColorStop(1, '#f43f5e');
      ctx.fillStyle = jGrad;
      ctx.beginPath();
      ctx.roundRect(-30, -32, 60, 22, [14, 14, 6, 6]);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-9, -18);
      ctx.lineTo(0, -25);
      ctx.lineTo(9, -18);
      ctx.stroke();
    } else if (b.style === 'candy') {
      // Soft pink-mint jelly lollipop spring pad
      const pulse = 0.78 + 0.22 * Math.sin(time * 4.6 + b.x * 0.02);
      const glow = ctx.createRadialGradient(0, -18, 4, 0, -18, 40);
      glow.addColorStop(0, `rgba(249, 168, 212, ${0.46 * pulse})`);
      glow.addColorStop(1, 'rgba(249, 168, 212, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, -18, 40, 0, Math.PI * 2);
      ctx.fill();

      // Base shadow
      ctx.fillStyle = 'rgba(131, 24, 67, 0.22)';
      ctx.beginPath();
      ctx.ellipse(0, 1, 24, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Candy biscuit pedestal
      ctx.fillStyle = '#fff5f8';
      ctx.strokeStyle = '#6b2147';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(-24, -13, 48, 13, 5);
      ctx.fill();
      ctx.stroke();

      // Glossy jelly cushion dome
      const jGrad = ctx.createLinearGradient(-30, -32, 30, -10);
      jGrad.addColorStop(0, '#6ee7b7');
      jGrad.addColorStop(0.5, '#f472b6');
      jGrad.addColorStop(1, '#fb7185');
      ctx.fillStyle = jGrad;
      ctx.beginPath();
      ctx.roundRect(-30, -32, 60, 22, [14, 14, 6, 6]);
      ctx.fill();
      ctx.stroke();

      // Specular shine arc
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.beginPath();
      ctx.ellipse(-11, -26, 10, 3.2, -0.15, 0, Math.PI * 2);
      ctx.fill();

      // White upward bounce chevron
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-9, -18);
      ctx.lineTo(0, -25);
      ctx.lineTo(9, -18);
      ctx.stroke();
    } else if (b.style === 'mines') {
      // Glowing cyan-amethyst crystal spring pad
      const pulse = 0.72 + 0.28 * Math.sin(time * 4.8 + b.x * 0.02);
      const glow = ctx.createRadialGradient(0, -18, 4, 0, -18, 42);
      glow.addColorStop(0, `rgba(103, 232, 249, ${0.46 * pulse})`);
      glow.addColorStop(1, 'rgba(103, 232, 249, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, -18, 42, 0, Math.PI * 2);
      ctx.fill();

      // Basalt socket base
      ctx.fillStyle = '#24163b';
      ctx.strokeStyle = '#0d061a';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(-24, -12, 48, 12, 4);
      ctx.fill();
      ctx.stroke();

      // Glowing spring diamond pad cap
      const padGrad = ctx.createLinearGradient(-28, -28, 28, -10);
      padGrad.addColorStop(0, '#67e8f9');
      padGrad.addColorStop(0.5, '#c084fc');
      padGrad.addColorStop(1, '#22d3ee');
      ctx.fillStyle = padGrad;
      ctx.beginPath();
      ctx.moveTo(-30, -12);
      ctx.lineTo(-22, -30);
      ctx.lineTo(22, -30);
      ctx.lineTo(30, -12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Upward chevron glow hint
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-9, -18);
      ctx.lineTo(0, -25);
      ctx.lineTo(9, -18);
      ctx.stroke();
    } else {
      // Bouncy red/cream mushroom spring with dome shading & gills
      // Base shadow
      ctx.fillStyle = 'rgba(20, 14, 10, 0.24)';
      ctx.beginPath();
      ctx.ellipse(0, 1, 22, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cream stalk with warm cylindrical shading
      const stalkGrad = ctx.createLinearGradient(-14, 0, 14, 0);
      stalkGrad.addColorStop(0, '#d8c2a5');
      stalkGrad.addColorStop(0.42, '#fff3e0');
      stalkGrad.addColorStop(1, '#cbb190');
      ctx.fillStyle = stalkGrad;
      ctx.strokeStyle = '#3d2a21';
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.roundRect(-14, -20, 28, 20, 6);
      ctx.fill();
      ctx.stroke();

      // Dark ribbed mushroom gills underside
      ctx.fillStyle = '#b99374';
      ctx.beginPath();
      ctx.ellipse(0, -18, b.w / 2 + 1, 5.5, 0, 0, Math.PI);
      ctx.fill();

      // Velvety radial-shaded crimson cap
      const capGrad = ctx.createRadialGradient(-10, -28, 3, 0, -20, b.w * 0.62);
      capGrad.addColorStop(0, '#ff7b7b');
      capGrad.addColorStop(0.55, '#e04242');
      capGrad.addColorStop(1, '#9b2020');
      ctx.fillStyle = capGrad;
      ctx.beginPath();
      ctx.ellipse(0, -18, b.w / 2 + 2, 16.5, 0, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glossy cream spots with subtle bottom shadow
      for (const [sx, sy, sr] of [
        [-14, -25, 4.9],
        [0, -29, 5.3],
        [15, -24, 4.5],
      ]) {
        ctx.fillStyle = '#fff9ee';
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
      // Crisp specular shine arc on upper left dome
      ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
      ctx.beginPath();
      ctx.ellipse(-11, -30, 8, 3.2, -0.45, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

export function drawMovingPlatform(ctx: CanvasRenderingContext2D, p: MovingPlatform): void {
  if (p.style === 'paradise') {
    drawParadiseMovingPlatform(ctx, p);
    return;
  }
  if (p.style === 'candy_storm') {
    drawCandyStormMovingPlatform(ctx, p);
    return;
  }
  if (p.style === 'candy') {
    drawCandyMovingPlatform(ctx, p);
    return;
  }
  const tex = getTextures(ctx);
  const isCastle = p.style === 'castle';
  const isForest = p.style === 'forest';
  const isMines = p.style === 'mines';
  ctx.save();
  ctx.translate(p.x, p.y);

  // Soft drop shadow beneath suspended moving platform
  ctx.fillStyle = 'rgba(10, 8, 12, 0.28)';
  ctx.beginPath();
  ctx.roundRect(2, 6, p.w, p.h, 8);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, p.w, p.h, 8);
  ctx.clip();
  ctx.fillStyle = isMines
    ? (tex.stoneMines ?? '#31214a')
    : isCastle
      ? (tex.stoneCastle ?? '#4c4159')
      : isForest
        ? (tex.woodPlank ?? '#285e54')
        : (tex.woodPlank ?? '#c48a4d');
  ctx.fillRect(0, 0, p.w, p.h);

  // Forest emerald moss tint on raft body
  if (isForest) {
    ctx.fillStyle = 'rgba(15, 118, 110, 0.56)';
    ctx.fillRect(0, 0, p.w, p.h);
  }

  // Plank / iron / glowing crystal rim highlight
  ctx.fillStyle = isMines
    ? '#a855f7'
    : isCastle
      ? '#8b78a3'
      : isForest
        ? '#34d399'
        : 'rgba(255, 232, 194, 0.55)';
  ctx.fillRect(0, 0, p.w, 6);
  ctx.fillStyle = 'rgba(16, 10, 8, 0.34)';
  ctx.fillRect(0, p.h - 5, p.w, 5);
  ctx.restore();

  ctx.strokeStyle = isMines ? '#0d061a' : isCastle ? '#120b1a' : isForest ? '#0f2421' : '#3d2a21';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(0, 0, p.w, p.h, 8);
  ctx.stroke();

  // Bolts / amber furnace rivets / glowing fairy runes / cyan diamond studs
  ctx.fillStyle = isMines ? '#67e8f9' : isCastle ? '#f59e0b' : isForest ? '#67e8f9' : '#4a3525';
  ctx.beginPath();
  ctx.arc(12, p.h / 2, 3.2, 0, Math.PI * 2);
  ctx.arc(p.w - 12, p.h / 2, 3.2, 0, Math.PI * 2);
  ctx.fill();
  if (isMines || isCastle || isForest) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.beginPath();
    ctx.arc(11, p.h / 2 - 1, 1.1, 0, Math.PI * 2);
    ctx.arc(p.w - 13, p.h / 2 - 1, 1.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawCoin(ctx: CanvasRenderingContext2D, c: Coin, time: number): void {
  if (c.collected) return;
  const bob = Math.sin(time * 4.2 + c.phase) * 4.5;
  const spin = Math.cos(time * 3.6 + c.phase);
  const scaleX = Math.max(0.28, Math.abs(spin));

  ctx.save();
  ctx.translate(c.x, c.y + bob);

  // Soft golden aura halo behind medallion
  ctx.fillStyle = 'rgba(250, 204, 21, 0.22)';
  ctx.beginPath();
  ctx.arc(0, 0, 17, 0, Math.PI * 2);
  ctx.fill();

  ctx.scale(scaleX, 1);

  // Golden Labubu medallion coin
  ctx.fillStyle = '#facc15';
  ctx.strokeStyle = '#784808';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, 12.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Inner embossed ring
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, 8.2, 0, Math.PI * 2);
  ctx.stroke();

  // 4-point star emblem
  ctx.fillStyle = '#b45309';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? 5.2 : 1.7;
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

export function drawHeartPickup(
  ctx: CanvasRenderingContext2D,
  h: HeartPickup,
  time: number
): void {
  // Subtle fade/blink during final 2.2s before expiring
  if (h.life < 2.2 && Math.floor(h.life * 10) % 2 === 0) return;

  const bob = h.grounded ? Math.sin(time * 4.4 + h.phase) * 4.5 : 0;
  const pulse = 1 + Math.sin(time * 6.0 + h.phase) * 0.08;

  ctx.save();
  ctx.translate(h.x, h.y + bob);

  // Soft warm crimson-pink glow halo so it reads immediately against both sky and dark stone
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
  glow.addColorStop(0, 'rgba(251, 113, 133, 0.45)');
  glow.addColorStop(1, 'rgba(251, 113, 133, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.fill();

  ctx.scale(pulse, pulse);

  // Outlined glossy crimson heart
  ctx.beginPath();
  ctx.moveTo(0, 10);
  ctx.bezierCurveTo(-14, 1, -15, -10, -7, -12);
  ctx.bezierCurveTo(-2, -13, 0, -8, 0, -6);
  ctx.bezierCurveTo(0, -8, 2, -13, 7, -12);
  ctx.bezierCurveTo(15, -10, 14, 1, 0, 10);
  ctx.closePath();

  ctx.fillStyle = '#e11d48';
  ctx.strokeStyle = '#2d1f18';
  ctx.lineWidth = 2.4;
  ctx.fill();
  ctx.stroke();

  // Crisp highlight droplet
  ctx.fillStyle = 'rgba(255, 241, 242, 0.8)';
  ctx.beginPath();
  ctx.ellipse(-5.2, -5.8, 2.8, 1.8, -0.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy, time: number): void {
  if (!e.alive && e.koTimer <= 0) return;

  ctx.save();
  ctx.translate(e.x + e.w / 2, e.y + e.h);
  if (!e.alive) {
    ctx.scale(1, -0.8);
    ctx.globalAlpha = Math.max(0, e.koTimer / 0.45);
  } else if (e.kind === 'hopper' && e.telegraphTimer > 0) {
    // Visible crouch windup before hop
    ctx.scale(1 + e.telegraphTimer * 0.24, 1 - e.telegraphTimer * 0.28);
  }

  ctx.scale(e.dir, 1);

  if (drawForestEnemy(ctx, e, time)) {
    ctx.restore();
    return;
  }
  if (drawMinesEnemy(ctx, e, time)) {
    ctx.restore();
    return;
  }
  if (drawCandyEnemy(ctx, e, time)) {
    ctx.restore();
    return;
  }
  if (drawParadiseEnemy(ctx, e, time)) {
    ctx.restore();
    return;
  }

  if (e.kind === 'roller') {
    // Keep Monster "67" always readable left-to-right!
    ctx.scale(e.dir, 1); // undo outer mirror only for readable digits below
    const wobble = Math.sin(e.phase) * 2.5;
    const bounceY = Math.abs(Math.cos(e.phase)) * -3;

    // Little kicking cartoon feet
    ctx.fillStyle = '#2d1f18';
    ctx.beginPath();
    ctx.ellipse(-10, -3 + wobble, 5.5, 3.2, 0, 0, Math.PI * 2);
    ctx.ellipse(10, -3 - wobble, 5.5, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(0, bounceY - 2);

    // Subtle soft glow behind 67 monster so it pops nicely at night too
    ctx.fillStyle = 'rgba(251, 146, 60, 0.2)';
    ctx.beginPath();
    ctx.ellipse(0, -21, 27, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bold chunky digits "67" body with glossy orange-coral gradient
    const numGrad = ctx.createLinearGradient(0, -40, 0, -2);
    numGrad.addColorStop(0, '#ffa94d');
    numGrad.addColorStop(0.55, '#ff6b35');
    numGrad.addColorStop(1, '#c93818');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 42px Rubik, system-ui, sans-serif';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#2d1a14';
    ctx.lineWidth = 7.5;
    ctx.strokeText('67', 0, -21);
    ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : numGrad;
    ctx.fillText('67', 0, -21);

    // Expressive mischievous eyes (looking toward movement direction)
    const lookX = e.dir * 1.6;
    ctx.fillStyle = '#fffaf0';
    ctx.strokeStyle = '#2d1a14';
    ctx.lineWidth = 1.6;
    // Left eye on digit 6
    ctx.beginPath();
    ctx.arc(-9.5, -24, 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Right eye on digit 7
    ctx.beginPath();
    ctx.arc(8.5, -26, 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Pupils
    ctx.fillStyle = '#1f1612';
    ctx.beginPath();
    ctx.arc(-9.5 + lookX, -23.6, 2.1, 0, Math.PI * 2);
    ctx.arc(8.5 + lookX, -25.6, 2.1, 0, Math.PI * 2);
    ctx.fill();

    // Angry mischievous brows
    ctx.strokeStyle = '#2d1a14';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-14.5, -30);
    ctx.lineTo(-5.5, -27.5);
    ctx.moveTo(13.5, -32);
    ctx.lineTo(4.5, -29.5);
    ctx.stroke();

    ctx.restore();
  } else if (e.kind === 'hopper') {
    // Springy plum acorn puff
    ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#7c3f6b';
    ctx.strokeStyle = '#2e1627';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, -17, 17, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Acorn leaf cap
    ctx.fillStyle = '#4e7c33';
    ctx.beginPath();
    ctx.ellipse(0, -30, 14, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Telegraph ring glow on cheek
    if (e.telegraphTimer > 0) {
      ctx.fillStyle = 'rgba(251, 191, 36, 0.7)';
      ctx.beginPath();
      ctx.arc(0, -2, 16 * e.telegraphTimer, 0, Math.PI * 2);
      ctx.fill();
    }

    // Eyes
    ctx.fillStyle = '#fffaf0';
    ctx.beginPath();
    ctx.arc(-5, -16, 4.2, 0, Math.PI * 2);
    ctx.arc(6, -16, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#24131f';
    ctx.beginPath();
    ctx.arc(-4, -15, 2.0, 0, Math.PI * 2);
    ctx.arc(7, -15, 2.0, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'wasp') {
    // Buzzing hovering bee-wasp
    const flap = Math.sin(time * 28 + e.phase) * 0.48;
    ctx.save();
    ctx.translate(-2, -26);
    ctx.rotate(-0.4 + flap);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.strokeStyle = '#3d4f5c';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, -6, 10, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#f5b82e';
    ctx.strokeStyle = '#2d1f18';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, -16, 17, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Stripes
    ctx.fillStyle = '#2d1f18';
    ctx.fillRect(-10, -27, 5, 22);
    ctx.fillRect(-1, -28, 5, 24);

    // Eyes
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(9, -18, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1f1612';
    ctx.beginPath();
    ctx.arc(10.5, -18, 2.0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawCheckpoint(
  ctx: CanvasRenderingContext2D,
  cp: Checkpoint,
  time: number
): void {
  ctx.save();
  ctx.translate(cp.x, cp.y);

  // Pole
  ctx.fillStyle = '#5c4033';
  ctx.strokeStyle = '#2d1f18';
  ctx.lineWidth = 2;
  ctx.fillRect(-4, -82, 8, 82);
  ctx.strokeRect(-4, -82, 8, 82);

  // Pennant flag
  const wave = Math.sin(time * 5.2) * 3.5;
  ctx.fillStyle = cp.activated ? '#16a34a' : '#d6c6b8';
  ctx.beginPath();
  ctx.moveTo(4, -78);
  ctx.lineTo(42, -66 + wave);
  ctx.lineTo(4, -52);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Top orb
  ctx.fillStyle = cp.activated ? '#facc15' : '#9ca3af';
  ctx.beginPath();
  ctx.arc(0, -84, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawGoalFlag(
  ctx: CanvasRenderingContext2D,
  goal: FlagGoal,
  time: number
): void {
  ctx.save();
  ctx.translate(goal.x, goal.y);

  // Pedestal base
  ctx.fillStyle = '#7c5338';
  ctx.strokeStyle = '#2d1f18';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-22, -22, 44, 22, 6);
  ctx.fill();
  ctx.stroke();

  // Tall brass-tinted flagpole
  ctx.fillStyle = '#e5e7eb';
  ctx.fillRect(-5, -goal.h, 10, goal.h - 20);
  ctx.strokeRect(-5, -goal.h, 10, goal.h - 20);

  // Fluttering checkered finish banner
  const wave = Math.sin(time * 6.0) * 5;
  ctx.save();
  ctx.translate(5, -goal.h + 12);
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(34, -8 + wave, 68, 4 - wave * 0.5);
  ctx.lineTo(54, 24);
  ctx.lineTo(68, 44 - wave * 0.5);
  ctx.quadraticCurveTo(34, 34 + wave, 0, 44);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Golden star on finish banner
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 11 : 4.6;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const sx = 27 + Math.cos(a) * r;
    const sy = 22 + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Golden finial ball
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(0, -goal.h - 4, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}
