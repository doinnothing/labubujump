import type { BiomeBlend } from './biomes';
import type { DayNightState } from './dayNight';
import { drawForestDecor, drawForestEnemy } from './drawForest';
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

  // Subtle warm diagonal sunbeams (fade out into night)
  if (sunHeight > 0.15) {
    ctx.save();
    ctx.globalAlpha = sunHeight;
    ctx.fillStyle = 'rgba(255, 250, 214, 0.09)';
    for (let i = 0; i < 3; i++) {
      const bx = sunX - 180 + i * 115;
      ctx.beginPath();
      ctx.moveTo(bx, 0);
      ctx.lineTo(bx + 68, 0);
      ctx.lineTo(bx - 160, height);
      ctx.lineTo(bx - 240, height);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Sun halo & disc (sinks below horizon at night)
  if (sunHeight > 0.05) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, sunHeight * 1.2);
    const halo = ctx.createRadialGradient(sunX, sunY, 16, sunX, sunY, 145);
    halo.addColorStop(0, 'rgba(255, 245, 196, 0.82)');
    halo.addColorStop(0.4, 'rgba(255, 236, 173, 0.3)');
    halo.addColorStop(1, 'rgba(255, 236, 173, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 145, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = dayNight && dayNight.sunsetFactor > 0.2 ? '#ffbf75' : t.sunColor;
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
    const mHalo = ctx.createRadialGradient(moonX, moonY, 12, moonX, moonY, 105);
    mHalo.addColorStop(0, 'rgba(235, 244, 255, 0.45)');
    mHalo.addColorStop(0.5, 'rgba(196, 220, 255, 0.16)');
    mHalo.addColorStop(1, 'rgba(196, 220, 255, 0)');
    ctx.fillStyle = mHalo;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 105, 0, Math.PI * 2);
    ctx.fill();

    // Moon disc
    ctx.fillStyle = '#fff9e6';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 34, 0, Math.PI * 2);
    ctx.fill();

    // Subtle crescent shadow cutout tinted with night sky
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

  // === REGIONAL LANDSCAPE BACKGROUNDS (smoothly cross-faded along Map 1!) ===
  if (biome && biome.mountains > 0.02) {
    ctx.save();
    ctx.globalAlpha = biome.mountains;
    drawMountainRange(ctx, width, height, camX * 0.12, night);
    ctx.restore();
  }

  if (biome && biome.canyon > 0.02) {
    ctx.save();
    ctx.globalAlpha = biome.canyon;
    drawCanyonMesas(ctx, width, height, camX * 0.15, night);
    ctx.restore();
  }

  if (biome && biome.castle > 0.02) {
    ctx.save();
    ctx.globalAlpha = biome.castle;
    drawCastleSilhouette(ctx, width, height, camX * 0.16, night, time);
    ctx.restore();
  }

  // Far rolling hills
  drawHillLayer(ctx, width, height, camX * 0.14, height - 155, 42, 0.0038, dayNight?.hillFar ?? t.hillFar);
  // Subtle distant pine tree silhouettes on far hill ridge
  drawDistantPines(
    ctx,
    width,
    height - 150,
    camX * 0.2,
    night > 0.5 ? 'rgba(20, 38, 46, 0.72)' : 'rgba(92, 138, 98, 0.48)'
  );
  // Mid hills
  drawHillLayer(ctx, width, height, camX * 0.28, height - 105, 34, 0.0056, dayNight?.hillMid ?? t.hillMid);
  // Near meadow ridge
  drawHillLayer(ctx, width, height, camX * 0.45, height - 62, 22, 0.0082, dayNight?.hillNear ?? t.hillNear);
}

function drawMountainRange(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  scrollX: number,
  night: number
): void {
  const base = height - 135;
  const rockBack = night > 0.5 ? '#263854' : '#6f8ea8';
  const rockFront = night > 0.5 ? '#314666' : '#85a4bd';
  const snowColor = night > 0.5 ? '#b8cce0' : '#f4f8fc';
  const snowShade = night > 0.5 ? '#8ca6c4' : '#d6e4f2';

  const drawPeak = (cx: number, peakH: number, halfW: number, color: string) => {
    const shadeColor = night > 0.5 ? '#1c2b42' : '#587691';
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
  const backColor = night > 0.5 ? '#4a3548' : '#d48c6a';
  const frontColor = night > 0.5 ? '#3b2b3d' : '#b8684b';
  const stripeColor = night > 0.5 ? '#5e4359' : '#e6a883';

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
  const wallColor = night > 0.5 ? '#2c354f' : '#7b879c';
  const roofColor = night > 0.5 ? '#3a2b4c' : '#586985';
  const flagColor = night > 0.5 ? '#fbbf24' : '#dc2626';
  const windowColor = night > 0.35 ? '#fde68a' : '#dbeafe';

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
    // Textured soil body with geological strata, pebbles & organic grain
    ctx.fillStyle = isForest ? (tex.dirtForest ?? '#3f2e2b') : (tex.dirtMeadow ?? map.theme.dirtMain);
    ctx.fillRect(0, 14, b.w, b.h - 14);

    // Subtle deep-earth vertical AO gradient for weight and depth
    const depthShade = ctx.createLinearGradient(0, 16, 0, Math.min(b.h, 190));
    depthShade.addColorStop(0, 'rgba(18, 10, 6, 0.42)');
    depthShade.addColorStop(0.16, 'rgba(18, 10, 6, 0.08)');
    depthShade.addColorStop(0.7, 'rgba(18, 10, 6, 0.06)');
    depthShade.addColorStop(1, 'rgba(18, 10, 6, 0.48)');
    ctx.fillStyle = depthShade;
    ctx.fillRect(0, 14, b.w, b.h - 14);

    // Tiny hanging roots beneath turf edge
    ctx.strokeStyle = isForest ? 'rgba(110, 231, 183, 0.22)' : 'rgba(66, 38, 18, 0.36)';
    ctx.lineWidth = 1.6;
    for (let rx = 28; rx < b.w - 20; rx += 64) {
      const rl = 10 + ((rx * 7) % 14);
      ctx.beginPath();
      ctx.moveTo(rx, 20);
      ctx.quadraticCurveTo(rx + 4, 20 + rl * 0.5, rx - 2, 20 + rl);
      ctx.stroke();
    }

    // Dark turf edge band under grass lip
    ctx.fillStyle = isForest ? '#0f4c3a' : map.theme.grassEdge;
    ctx.fillRect(0, 12, b.w, 13);

    // Lush grass / emerald forest moss cap gradient
    const capGrad = ctx.createLinearGradient(0, 0, 0, 20);
    if (isForest) {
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

    // Scalloped hanging grass / moss blades with subtle shadows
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

    // Soft mossy speckle overlay on forest turf
    if (isForest && tex.mossSurface) {
      ctx.fillStyle = tex.mossSurface;
      ctx.fillRect(2, 0, b.w - 4, 16);
    }

    // Top bright rim highlight
    ctx.fillStyle = isForest ? 'rgba(167, 243, 208, 0.5)' : 'rgba(232, 255, 168, 0.65)';
    ctx.fillRect(4, 2, b.w - 8, 3.8);

    // Subtle swaying grass blades along top edge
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

    // Side & top outline
    ctx.strokeStyle = isForest ? '#0b1e1a' : '#3d2a21';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, b.h);
    ctx.lineTo(0, 6);
    ctx.quadraticCurveTo(0, 0, 6, 0);
    ctx.lineTo(b.w - 6, 0);
    ctx.quadraticCurveTo(b.w, 0, b.w, 6);
    ctx.lineTo(b.w, b.h);
    ctx.stroke();
  } else if (b.kind === 'brick') {
    // Soft drop shadow beneath floating brick
    ctx.fillStyle = 'rgba(20, 14, 10, 0.18)';
    ctx.beginPath();
    ctx.roundRect(2, 5, b.w, b.h, 7);
    ctx.fill();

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
  } else if (b.kind === 'crate') {
    const used = Boolean(b.used);
    const isCastle = b.style === 'castle';
    const isForest = b.style === 'forest';

    // Subtle soft glow halo on active mystery crates
    if (!used) {
      const aura = ctx.createRadialGradient(b.w / 2, b.h / 2, 10, b.w / 2, b.h / 2, b.w * 0.92);
      if (isForest) {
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
      cGrad.addColorStop(0, isCastle ? '#554a61' : isForest ? '#3d6159' : '#ad9781');
      cGrad.addColorStop(1, isCastle ? '#393042' : isForest ? '#263d38' : '#7b6857');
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
      ? (isCastle ? '#251d2e' : isForest ? '#192d29' : '#5e4d3e')
      : isCastle ? '#6b3704' : isForest ? '#064e3b' : '#9a5e08';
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
      ctx.fillStyle = used ? '#2a2233' : isForest ? '#022c22' : '#6c3f06';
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
      ctx.strokeStyle = isForest ? '#064e3b' : '#5c3405';
      ctx.lineWidth = 4;
      ctx.strokeText('?', 0, 1.5);
      ctx.fillStyle = '#fffdf2';
      ctx.fillText('?', 0, 0);
      ctx.restore();
    }

    ctx.strokeStyle = isCastle ? '#120b1a' : isForest ? '#0f2421' : '#3d2a21';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(0, 0, b.w, b.h, 8);
    ctx.stroke();
  } else if (b.kind === 'stone') {
    const isCastle = b.style === 'castle';
    const isForest = b.style === 'forest';

    // Subtle floating shadow under one-way stone ledges
    if (b.oneWay) {
      ctx.fillStyle = isCastle ? 'rgba(0, 0, 0, 0.28)' : 'rgba(12, 24, 22, 0.22)';
      ctx.beginPath();
      ctx.roundRect(2, 5, b.w, b.h, 6);
      ctx.fill();
    }

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(0, 0, b.w, b.h, 6);
    ctx.clip();

    // Seamless chiseled stone masonry pattern
    ctx.fillStyle = isCastle
      ? (tex.stoneCastle ?? '#3b314a')
      : isForest
        ? (tex.stoneForest ?? '#35544e')
        : (tex.stoneMeadow ?? '#9aa3ad');
    ctx.fillRect(0, 0, b.w, b.h);

    // Subtle vertical shading across block body
    const vShade = ctx.createLinearGradient(0, 0, 0, Math.min(b.h, 140));
    vShade.addColorStop(0, 'rgba(255, 255, 255, 0.1)');
    vShade.addColorStop(1, 'rgba(0, 0, 0, 0.26)');
    ctx.fillStyle = vShade;
    ctx.fillRect(0, 0, b.w, b.h);

    // Top readable rim / emerald moss strip / castle iron bevel
    if (isForest) {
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

    ctx.strokeStyle = isCastle ? '#120b1a' : isForest ? '#0b1e1a' : '#2d3748';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(0, 0, b.w, b.h, 6);
    ctx.stroke();
  } else if (b.kind === 'pipe') {
    // Ground ambient shadow ring around pipe base
    ctx.fillStyle = 'rgba(18, 32, 14, 0.26)';
    ctx.beginPath();
    ctx.ellipse(b.w / 2, b.h + 1, b.w * 0.56, 6, 0, 0, Math.PI * 2);
    ctx.fill();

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
  } else if (b.kind === 'bounce') {
    // Bouncy red/cream mushroom spring with dome shading & gills
    const comp = b.bounceCompress ?? 0;
    const squashY = 1 - comp * 0.34;
    const squashX = 1 + comp * 0.2;
    ctx.translate(b.w / 2, b.h);
    ctx.scale(squashX, squashY);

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

  ctx.restore();
}

export function drawMovingPlatform(ctx: CanvasRenderingContext2D, p: MovingPlatform): void {
  const tex = getTextures(ctx);
  const isCastle = p.style === 'castle';
  const isForest = p.style === 'forest';
  ctx.save();
  ctx.translate(p.x, p.y);

  // Soft drop shadow beneath suspended moving platform
  ctx.fillStyle = 'rgba(10, 8, 12, 0.24)';
  ctx.beginPath();
  ctx.roundRect(2, 6, p.w, p.h, 8);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, p.w, p.h, 8);
  ctx.clip();
  ctx.fillStyle = isCastle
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

  // Plank / iron / glowing moss rim highlight
  ctx.fillStyle = isCastle ? '#8b78a3' : isForest ? '#34d399' : 'rgba(255, 232, 194, 0.55)';
  ctx.fillRect(0, 0, p.w, 6);
  ctx.fillStyle = 'rgba(16, 10, 8, 0.3)';
  ctx.fillRect(0, p.h - 5, p.w, 5);
  ctx.restore();

  ctx.strokeStyle = isCastle ? '#120b1a' : isForest ? '#0f2421' : '#3d2a21';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(0, 0, p.w, p.h, 8);
  ctx.stroke();

  // Bolts / amber furnace rivets / glowing fairy runes
  ctx.fillStyle = isCastle ? '#f59e0b' : isForest ? '#67e8f9' : '#4a3525';
  ctx.beginPath();
  ctx.arc(12, p.h / 2, 3.2, 0, Math.PI * 2);
  ctx.arc(p.w - 12, p.h / 2, 3.2, 0, Math.PI * 2);
  ctx.fill();
  if (isCastle || isForest) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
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
