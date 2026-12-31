import type { Checkpoint, Enemy, FlagGoal, MovingPlatform, PropDecor } from './types';

function drawSunStar(
  ctx: CanvasRenderingContext2D,
  rOuter: number,
  rInner: number,
  points: number,
  fill: string,
  stroke?: string
): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? rOuter : rInner;
    const a = (i * Math.PI) / points - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }
}

export function drawParadiseSkyAndParallax(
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

  // 1. Luminous cerulean-to-ivory-gold celestial morning sky
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#38bdf8');
  sky.addColorStop(0.28, '#7dd3fc');
  sky.addColorStop(0.58, '#bae6fd');
  sky.addColorStop(0.82, '#fef3c7');
  sky.addColorStop(1, '#dcfce7');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // 2. Radiant golden sun halo + diagonal crepuscular god-rays
  const sunX = width * 0.68 - ((camX * 0.012) % 180);
  const sunY = height * 0.22;
  ctx.save();
  const halo = ctx.createRadialGradient(sunX, sunY, 16, sunX, sunY, 270);
  halo.addColorStop(0, 'rgba(255, 251, 235, 0.96)');
  halo.addColorStop(0.18, 'rgba(254, 240, 138, 0.58)');
  halo.addColorStop(0.52, 'rgba(253, 224, 71, 0.16)');
  halo.addColorStop(1, 'rgba(254, 249, 195, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 270, 0, Math.PI * 2);
  ctx.fill();

  // Gentle diagonal sunlit god-ray shafts
  ctx.save();
  ctx.translate(sunX, sunY);
  ctx.rotate(-0.18 + Math.sin(time * 0.22) * 0.03);
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 + time * 0.04;
    ctx.save();
    ctx.rotate(angle);
    const rayGrad = ctx.createLinearGradient(0, 0, 0, height * 1.15);
    rayGrad.addColorStop(0, 'rgba(255, 251, 235, 0.22)');
    rayGrad.addColorStop(0.55, 'rgba(254, 249, 195, 0.08)');
    rayGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = rayGrad;
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(14, 0);
    ctx.lineTo(68, height * 1.15);
    ctx.lineTo(-68, height * 1.15);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Crisp glowing sun core
  ctx.fillStyle = '#fffbeb';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 3. Soft pearly celestial clouds drifting peacefully
  const cloudWrap = width + 420;
  for (let i = 0; i < 7; i++) {
    const rawX = i * 260 + time * (9 + (i % 3) * 3) - camX * (0.04 + (i % 2) * 0.025);
    const cx = (((rawX % cloudWrap) + cloudWrap) % cloudWrap) - 210;
    const cy = 62 + (i % 3) * 48 + Math.sin(time * 0.7 + i) * 3;
    const sc = 0.85 + (i % 3) * 0.25;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sc, sc);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
    ctx.beginPath();
    ctx.arc(-36, 8, 22, 0, Math.PI * 2);
    ctx.arc(-10, -10, 30, 0, Math.PI * 2);
    ctx.arc(24, -4, 26, 0, Math.PI * 2);
    ctx.arc(46, 10, 18, 0, Math.PI * 2);
    ctx.roundRect(-54, 6, 114, 20, 10);
    ctx.fill();
    ctx.fillStyle = 'rgba(254, 243, 199, 0.65)';
    ctx.beginPath();
    ctx.ellipse(-10, -24, 18, 7, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 4. Far floating sky-garden islands with cascading turquoise waterfalls
  const islandSpacing = 440;
  const islandScroll = camX * 0.09;
  const iStart = Math.floor(islandScroll / islandSpacing) - 1;
  const iEnd = iStart + Math.ceil(width / islandSpacing) + 2;
  for (let i = iStart; i <= iEnd; i++) {
    const ix = i * islandSpacing - islandScroll + 160;
    const iy = height * 0.36 + (Math.abs(i * 47) % 68) + Math.sin(time * 0.65 + i) * 5;
    ctx.save();
    ctx.translate(ix, iy);

    // Sparkling cascading waterfall plunging into mist
    if (Math.abs(i) % 2 === 0) {
      const wfGrad = ctx.createLinearGradient(0, 8, 0, 210);
      wfGrad.addColorStop(0, 'rgba(103, 232, 249, 0.68)');
      wfGrad.addColorStop(0.55, 'rgba(56, 189, 248, 0.42)');
      wfGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = wfGrad;
      ctx.fillRect(-10, 8, 20, 202);
      // Shimmering white foam streaks sliding down waterfall
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      for (let f = 0; f < 4; f++) {
        const fy = 10 + ((time * 58 + f * 48 + i * 19) % 165);
        ctx.fillRect(-6 + (f % 3) * 5, fy, 3, 22);
      }
    }

    // Tapered alabaster-limestone floating island underside
    ctx.fillStyle = '#e7e5e4';
    ctx.beginPath();
    ctx.moveTo(-64, 8);
    ctx.lineTo(64, 8);
    ctx.lineTo(36, 44);
    ctx.lineTo(0, 62);
    ctx.lineTo(-34, 42);
    ctx.closePath();
    ctx.fill();
    // Lush emerald cap on floating island
    ctx.fillStyle = '#6ee7b7';
    ctx.beginPath();
    ctx.roundRect(-68, -4, 136, 16, 8);
    ctx.fill();
    // Tiny distant white-marble gazebo / blossom trees
    if (Math.abs(i) % 2 === 0) {
      ctx.fillStyle = '#fffbeb';
      ctx.fillRect(-18, -32, 36, 28);
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(0, -32, 20, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f9a8d4';
      ctx.beginPath();
      ctx.arc(-42, -16, 14, 0, Math.PI * 2);
      ctx.arc(42, -18, 13, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#34d399';
      ctx.beginPath();
      ctx.arc(-30, -14, 16, 0, Math.PI * 2);
      ctx.arc(24, -18, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fbcfe8';
      ctx.beginPath();
      ctx.arc(-2, -24, 15, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 5. Distant classical marble temple silhouettes & soaring white doves
  const templeSpacing = 760;
  const templeScroll = camX * 0.14;
  const tStart = Math.floor(templeScroll / templeSpacing) - 1;
  const tEnd = tStart + Math.ceil(width / templeSpacing) + 2;
  const tBase = height - 122;
  for (let i = tStart; i <= tEnd; i++) {
    const tx = i * templeSpacing - templeScroll + 260;
    ctx.save();
    ctx.translate(tx, tBase);
    ctx.fillStyle = 'rgba(255, 251, 235, 0.85)';
    // Stepped marble plinth
    ctx.fillRect(-74, -22, 148, 22);
    // Classical colonnade
    for (let c = -56; c <= 56; c += 28) {
      ctx.fillRect(c - 6, -98, 12, 76);
    }
    // Architrave & golden dome
    ctx.fillRect(-70, -110, 140, 14);
    ctx.fillStyle = '#fcd34d';
    ctx.beginPath();
    ctx.arc(0, -110, 44, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(-2.5, -172, 5, 22);
    ctx.beginPath();
    ctx.arc(0, -174, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Graceful distant white doves gliding across the sunlit sky
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const bx = (((i * 290 + time * (32 + (i % 3) * 8) - camX * 0.16) % (width + 180)) + (width + 180)) % (width + 180) - 90;
    const by = 115 + (i % 3) * 52 + Math.sin(time * 2.2 + i * 1.4) * 14;
    const flap = Math.sin(time * 6.8 + i * 2.1) * 7;
    ctx.beginPath();
    ctx.moveTo(bx - 12, by - flap);
    ctx.quadraticCurveTo(bx - 5, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 5, by - 5, bx + 12, by - flap);
    ctx.stroke();
  }

  // 6. Lush sunlit rolling emerald & mint hills with cypress silhouettes
  const drawGardenHill = (scroll: number, baseY: number, amp: number, freq: number, color: string, rim: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-20, height + 20);
    for (let x = -20; x <= width + 40; x += 28) {
      const wx = x + scroll;
      const y = baseY - Math.sin(wx * freq) * amp - Math.cos(wx * freq * 0.48) * amp * 0.45;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(width + 40, height + 20);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = rim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = -20; x <= width + 40; x += 28) {
      const wx = x + scroll;
      const y = baseY - Math.sin(wx * freq) * amp - Math.cos(wx * freq * 0.48) * amp * 0.45;
      if (x === -20) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  };

  drawGardenHill(camX * 0.18, height - 124, 34, 0.0042, '#86efac', 'rgba(255, 251, 235, 0.65)');
  drawGardenHill(camX * 0.3, height - 76, 26, 0.0056, '#4ade80', 'rgba(254, 240, 138, 0.55)');

  // Tall slender cypress trees along midground hill crest
  const cypSpacing = 175;
  const cypScroll = camX * 0.25;
  const cyStart = Math.floor(cypScroll / cypSpacing) - 1;
  const cyEnd = cyStart + Math.ceil(width / cypSpacing) + 2;
  for (let i = cyStart; i <= cyEnd; i++) {
    if (Math.abs(i) % 3 === 1) continue;
    const x = i * cypSpacing - cypScroll;
    const h = 58 + (Math.abs(i * 31) % 30);
    const by = height - 86;
    ctx.fillStyle = i % 2 === 0 ? '#059669' : '#10b981';
    ctx.beginPath();
    ctx.ellipse(x, by - h * 0.5, 11, h * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 7. Gentle floating sakura petals & sunlit golden dust motes in screen space
  const petalColors = ['#fbcfe8', '#fce7f3', '#fef08a', '#ffffff'];
  for (let i = 0; i < 26; i++) {
    const px = (((i * 119 - time * (28 + (i % 4) * 9) - camX * 0.34) % (width + 60)) + (width + 60)) % (width + 60) - 30;
    const py = (((i * 77 + time * (22 + (i % 3) * 8) + Math.sin(time * 1.9 + i) * 18) % (height + 40)) + (height + 40)) % (height + 40) - 20;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(time * 1.4 + i);
    ctx.fillStyle = petalColors[i % petalColors.length];
    ctx.beginPath();
    ctx.ellipse(0, 0, 4.8 + (i % 2) * 1.5, 2.7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

export function drawParadiseAmbientPetals(
  ctx: CanvasRenderingContext2D,
  minX: number,
  maxX: number,
  floorY: number,
  time: number,
  visLeft: number,
  visRight: number
): void {
  if (visRight < minX || visLeft > maxX) return;
  ctx.save();
  const start = Math.max(minX, Math.floor(visLeft / 120) * 120);
  const end = Math.min(maxX, visRight + 120);
  for (let x = start; x <= end; x += 120) {
    const idx = Math.round(x / 120);
    const px = x + Math.sin(time * 1.3 + idx * 1.7) * 42;
    const py = 120 + ((idx * 67 + time * 26) % Math.max(200, floorY - 120));
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(time * 1.8 + idx);
    ctx.fillStyle = idx % 3 === 0 ? 'rgba(254, 240, 138, 0.8)' : 'rgba(251, 207, 232, 0.82)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.2, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

export function drawParadiseDecor(ctx: CanvasRenderingContext2D, d: PropDecor, time: number): boolean {
  const s = d.scale;
  switch (d.kind) {
    case 'paradise_tree': {
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.scale(s, s);
      const sway = Math.sin(time * 1.5 + d.x * 0.01) * 2.5;
      // Graceful warm ivory-amber trunk
      ctx.fillStyle = '#92400e';
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-10, 0);
      ctx.quadraticCurveTo(-8, -38, -4 + sway * 0.3, -84);
      ctx.lineTo(6 + sway * 0.3, -84);
      ctx.quadraticCurveTo(9, -38, 12, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Layered sakura blossom / emerald paradise canopy
      const isSakura = d.variant % 2 === 0;
      const cDark = isSakura ? '#f472b6' : '#059669';
      const cMid = isSakura ? '#f9a8d4' : '#10b981';
      const cLight = isSakura ? '#fce7f3' : '#6ee7b7';
      ctx.save();
      ctx.translate(sway, -88);
      ctx.strokeStyle = isSakura ? '#9d174d' : '#064e3b';
      ctx.lineWidth = 2.4;
      for (const [bx, by, r, col] of [
        [-28, 10, 26, cDark],
        [28, 12, 24, cDark],
        [0, 14, 30, cDark],
        [-22, -6, 26, cMid],
        [20, -4, 25, cMid],
        [0, -18, 30, cMid],
        [-10, -24, 18, cLight],
        [14, -14, 15, cLight],
      ] as const) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(bx, by, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(-28, 10, 26, Math.PI * 0.55, Math.PI * 1.4);
      ctx.arc(0, -18, 30, Math.PI * 1.05, Math.PI * 1.95);
      ctx.arc(28, 12, 24, Math.PI * 1.65, Math.PI * 0.4);
      ctx.stroke();
      // Little golden sparkle berries
      ctx.fillStyle = '#fde047';
      for (const [gx, gy] of [[-18, 4], [12, -8], [4, 10], [-4, -16]]) {
        ctx.beginPath();
        ctx.arc(gx, gy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      ctx.restore();
      return true;
    }

    case 'marble_arch': {
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.scale(s, s);
      // Classical white-marble garden archway entwined with roses
      ctx.fillStyle = '#fffbeb';
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 2.4;
      for (const px of [-46, 46]) {
        ctx.fillRect(px - 10, -118, 20, 118);
        ctx.strokeRect(px - 10, -118, 20, 118);
        // Gold pedestal base & capital
        ctx.fillStyle = '#fcd34d';
        ctx.fillRect(px - 13, -12, 26, 12);
        ctx.strokeRect(px - 13, -12, 26, 12);
        ctx.fillRect(px - 14, -124, 28, 10);
        ctx.strokeRect(px - 14, -124, 28, 10);
        ctx.fillStyle = '#fffbeb';
      }
      // Graceful curved arch span
      ctx.strokeStyle = '#fffbeb';
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.arc(0, -120, 46, Math.PI, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, -120, 55, Math.PI, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -120, 37, Math.PI, Math.PI * 2);
      ctx.stroke();
      // Blooming garland ivy & pink roses across the arch
      for (let i = 0; i <= 8; i++) {
        const a = Math.PI + (i / 8) * Math.PI;
        const rx = Math.cos(a) * 46;
        const ry = -120 + Math.sin(a) * 46;
        ctx.fillStyle = '#10b981';
        ctx.beginPath();
        ctx.arc(rx, ry, 7.5, 0, Math.PI * 2);
        ctx.fill();
        if (i % 2 === 1) {
          ctx.fillStyle = i === 5 ? '#fde047' : '#fb7185';
          ctx.beginPath();
          ctx.arc(rx, ry - 1, 5.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
      return true;
    }

    case 'fountain': {
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.scale(s, s);
      // Marble basin
      ctx.fillStyle = '#fffbeb';
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(-42, -26, 84, 26, [6, 6, 12, 12]);
      ctx.fill();
      ctx.stroke();
      // Shimmering basin water
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-36, -24, 72, 7);
      // Central tiered pedestal
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(-10, -64, 20, 42);
      ctx.strokeRect(-10, -64, 20, 42);
      ctx.beginPath();
      ctx.roundRect(-24, -68, 48, 12, 6);
      ctx.fill();
      ctx.stroke();
      // Animated arcing turquoise water jets
      ctx.strokeStyle = '#a5f3fc';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      const lift = Math.sin(time * 7.2) * 4;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(0, -72);
        ctx.quadraticCurveTo(side * 22, -104 + lift, side * 30, -24);
        ctx.stroke();
      }
      // Top central spout plume
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(0, -82 + lift * 0.6, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return true;
    }

    case 'rose_bush': {
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.scale(s, s);
      ctx.fillStyle = '#059669';
      ctx.strokeStyle = '#064e3b';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(-18, -12, 16, 0, Math.PI * 2);
      ctx.arc(0, -20, 20, 0, Math.PI * 2);
      ctx.arc(18, -12, 16, 0, Math.PI * 2);
      ctx.roundRect(-30, -14, 60, 14, 7);
      ctx.fill();
      ctx.stroke();
      for (const [rx, ry, col] of [
        [-16, -16, '#fb7185'],
        [2, -24, '#fef08a'],
        [16, -14, '#f472b6'],
        [-2, -10, '#fff1f2'],
      ] as const) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(rx, ry, 5.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return true;
    }

    case 'golden_lantern': {
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.scale(s, s);
      // Warm glowing halo around lantern head
      const pulse = 0.85 + 0.15 * Math.sin(time * 3.8 + d.x);
      const glow = ctx.createRadialGradient(0, -78, 4, 0, -78, 40 * pulse);
      glow.addColorStop(0, 'rgba(254, 240, 138, 0.72)');
      glow.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, -78, 40 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#d97706';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2.2;
      ctx.fillRect(-3.5, -66, 7, 66);
      ctx.strokeRect(-3.5, -66, 7, 66);
      ctx.fillRect(-10, -8, 20, 8);
      ctx.strokeRect(-10, -8, 20, 8);
      // Glass globe
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(0, -78, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Tiny golden dome cap
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(-14, -84);
      ctx.lineTo(0, -98);
      ctx.lineTo(14, -84);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      return true;
    }

    case 'blossom_pillar': {
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.scale(s, s);
      ctx.fillStyle = '#fffbeb';
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 2.2;
      ctx.fillRect(-14, -46, 28, 46);
      ctx.strokeRect(-14, -46, 28, 46);
      ctx.fillStyle = '#fcd34d';
      ctx.fillRect(-18, -54, 36, 10);
      ctx.strokeRect(-18, -54, 36, 10);
      // Overflowing flower urn
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.arc(-8, -62, 10, 0, Math.PI * 2);
      ctx.arc(8, -62, 10, 0, Math.PI * 2);
      ctx.arc(0, -68, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.arc(-6, -68, 5, 0, Math.PI * 2);
      ctx.arc(8, -66, 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, -73, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return true;
    }

    case 'paradise_sign': {
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.scale(s, s);
      ctx.fillStyle = '#b45309';
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 2.2;
      ctx.fillRect(-4, -56, 8, 56);
      ctx.strokeRect(-4, -56, 8, 56);
      ctx.fillStyle = '#fffbeb';
      ctx.strokeStyle = '#d97706';
      ctx.beginPath();
      ctx.roundRect(-24, -64, 48, 28, 7);
      ctx.fill();
      ctx.stroke();
      drawSunStar(ctx, 9, 4, 5, '#f59e0b');
      ctx.restore();
      return true;
    }

    case 'sun_statue': {
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.scale(s, s);
      // Graceful golden obelisk with spinning sun halo
      ctx.fillStyle = '#fffbeb';
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 2.4;
      ctx.fillRect(-22, -16, 44, 16);
      ctx.strokeRect(-22, -16, 44, 16);
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.moveTo(-12, -16);
      ctx.lineTo(-6, -86);
      ctx.lineTo(0, -100);
      ctx.lineTo(6, -86);
      ctx.lineTo(12, -16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.save();
      ctx.translate(0, -112);
      ctx.rotate(time * 0.7);
      drawSunStar(ctx, 18, 8, 8, '#fde047', '#b45309');
      ctx.restore();
      ctx.restore();
      return true;
    }

    default:
      return false;
  }
}

export function drawParadiseEnemy(ctx: CanvasRenderingContext2D, e: Enemy, time: number): boolean {
  if (e.kind !== 'garden_beetle' && e.kind !== 'cherub_puff' && e.kind !== 'lotus_hopper') {
    return false;
  }
  const cx = e.x + e.w / 2;
  const cy = e.y + e.h / 2;

  ctx.save();
  ctx.translate(cx, cy);
  if (!e.alive) {
    ctx.globalAlpha = Math.max(0, e.koTimer / 0.45);
    ctx.scale(1.22, 0.42);
  }
  ctx.scale(e.dir, 1);

  if (e.kind === 'garden_beetle') {
    // Shiny emerald-and-gold paradise scarab
    const bob = e.alive ? Math.sin(e.phase) * 2.2 : 0;
    ctx.translate(0, bob);
    // Tiny golden legs
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i++) {
      const kick = Math.sin(e.phase * 1.4 + i) * 3;
      ctx.beginPath();
      ctx.moveTo(i * 10, 10);
      ctx.lineTo(i * 12, 18 + kick);
      ctx.stroke();
    }
    // Gilded emerald domed shell
    const sh = ctx.createRadialGradient(-4, -8, 4, 0, 0, 24);
    sh.addColorStop(0, '#6ee7b7');
    sh.addColorStop(0.55, '#059669');
    sh.addColorStop(1, '#064e3b');
    ctx.fillStyle = sh;
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(-2, 0, 21, 15.5, 0, Math.PI, Math.PI * 2);
    ctx.lineTo(19, 10);
    ctx.lineTo(-23, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Gold filigree dorsal stripe
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-2, -14);
    ctx.lineTo(-2, 9);
    ctx.stroke();
    // Golden horn & cute grumpy eye
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(16, 2);
    ctx.quadraticCurveTo(26, -6, 22, -14);
    ctx.lineTo(14, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(11, -1, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(12.2, -1, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'cherub_puff') {
    // Adorable winged golden cloud spirit with floating halo
    const flap = Math.sin(time * 12 + e.phase) * 0.45;
    // Floating golden halo above head
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, -23, 12, 4.2, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Feathered white-and-gold angel wings
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 12, -2);
      ctx.rotate(side * (-0.3 + flap));
      ctx.fillStyle = '#fffbeb';
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(side * 10, -4, 12, 7, side * -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    // Fluffy white-peach cloud body
    ctx.fillStyle = '#fffaf0';
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(-10, 4, 11, 0, Math.PI * 2);
    ctx.arc(10, 4, 11, 0, Math.PI * 2);
    ctx.arc(0, -4, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Rosy cheeks & cheeky little eyes
    ctx.fillStyle = '#fda4af';
    ctx.beginPath();
    ctx.arc(12, 3, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(6, -3, 2.8, 0, Math.PI * 2);
    ctx.arc(-4, -3, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(7, -4, 1.1, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Blooming pink-and-gold lotus hopper
    const sq = e.telegraphTimer > 0 ? 1 + e.telegraphTimer * 0.22 : 1;
    ctx.scale(sq, 1 / sq);
    // Soft glow ring when telegraphing a hop
    if (e.telegraphTimer > 0.1 && e.alive) {
      ctx.fillStyle = `rgba(254, 240, 138, ${0.35 * e.telegraphTimer})`;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();
    }
    // Emerald lily-pad leaf base
    ctx.fillStyle = '#10b981';
    ctx.strokeStyle = '#064e3b';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 16, 18, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Layered lotus petals
    for (const [px, ang, col] of [
      [-10, -0.45, '#f472b6'],
      [10, 0.45, '#f472b6'],
      [-5, -0.2, '#f9a8d4'],
      [5, 0.2, '#f9a8d4'],
      [0, 0, '#fce7f3'],
    ] as const) {
      ctx.save();
      ctx.translate(px, 6);
      ctx.rotate(ang);
      ctx.fillStyle = col;
      ctx.strokeStyle = '#9d174d';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.ellipse(0, -10, 8.5, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    // Golden center face
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(2, 2, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#451a03';
    ctx.beginPath();
    ctx.arc(4, 1, 2.2, 0, Math.PI * 2);
    ctx.arc(-1, 1, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  return true;
}

export function drawParadiseMovingPlatform(ctx: CanvasRenderingContext2D, p: MovingPlatform): void {
  ctx.save();
  ctx.translate(p.x, p.y);

  // Soft sunlit sky shadow
  ctx.fillStyle = 'rgba(6, 78, 59, 0.16)';
  ctx.beginPath();
  ctx.roundRect(2, 8, p.w, p.h, 12);
  ctx.fill();

  // Fluffy cloud underside cushions
  ctx.fillStyle = '#f0fdf4';
  const puffCount = Math.max(3, Math.round(p.w / 28));
  for (let i = 0; i < puffCount; i++) {
    const px = 14 + (i / Math.max(1, puffCount - 1)) * (p.w - 28);
    ctx.beginPath();
    ctx.arc(px, p.h - 4, 10, 0, Math.PI);
    ctx.fill();
  }

  // White-marble slab trimmed in gold & emerald top grass
  const grad = ctx.createLinearGradient(0, 0, 0, p.h);
  grad.addColorStop(0, '#fffbeb');
  grad.addColorStop(0.55, '#fef3c7');
  grad.addColorStop(1, '#e7e5e4');
  ctx.fillStyle = grad;
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(0, 0, p.w, p.h, 11);
  ctx.fill();
  ctx.stroke();

  // Fresh emerald moss top stripe
  ctx.fillStyle = '#34d399';
  ctx.beginPath();
  ctx.roundRect(3, 2, p.w - 6, 7.5, [8, 8, 3, 3]);
  ctx.fill();

  // Golden filigree diamond accents
  ctx.fillStyle = '#f59e0b';
  for (let i = 0; i < 3; i++) {
    const dx = p.w * (0.25 + i * 0.25);
    ctx.beginPath();
    ctx.moveTo(dx, p.h * 0.45);
    ctx.lineTo(dx + 5, p.h * 0.65);
    ctx.lineTo(dx, p.h * 0.85);
    ctx.lineTo(dx - 5, p.h * 0.65);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

export function drawParadiseCheckpoint(
  ctx: CanvasRenderingContext2D,
  cp: Checkpoint,
  time: number
): void {
  ctx.save();
  ctx.translate(cp.x, cp.y);

  // Gilded ivory marble pole
  ctx.fillStyle = '#fffbeb';
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 2.2;
  ctx.fillRect(-4, -84, 8, 84);
  ctx.fillStyle = '#fcd34d';
  for (let y = -74; y < -8; y += 16) {
    ctx.fillRect(-4, y, 8, 5);
  }
  ctx.strokeRect(-4, -84, 8, 84);

  // Flowing sky-aqua / golden pennant
  const wave = Math.sin(time * 4.8) * 3.5;
  ctx.fillStyle = cp.activated ? '#10b981' : '#e0f2fe';
  ctx.beginPath();
  ctx.moveTo(4, -80);
  ctx.lineTo(44, -67 + wave);
  ctx.lineTo(4, -52);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Spinning golden sunburst finial
  ctx.save();
  ctx.translate(0, -88);
  ctx.rotate(cp.activated ? time * 1.6 : 0);
  drawSunStar(ctx, 10, 5, 6, cp.activated ? '#fde047' : '#fcd34d', '#b45309');
  ctx.restore();

  ctx.restore();
}

export function drawParadiseGoalFlag(
  ctx: CanvasRenderingContext2D,
  goal: FlagGoal,
  time: number
): void {
  ctx.save();
  ctx.translate(goal.x, goal.y);

  // Stepped classical marble-and-gold pedestal
  ctx.fillStyle = '#fffbeb';
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-30, -20, 60, 20, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fcd34d';
  ctx.beginPath();
  ctx.roundRect(-22, -30, 44, 12, 5);
  ctx.fill();
  ctx.stroke();

  // Tall ivory & gold striped flagpole
  ctx.fillStyle = '#fffbeb';
  ctx.fillRect(-5.5, -goal.h, 11, goal.h - 28);
  ctx.fillStyle = '#f59e0b';
  for (let y = -goal.h + 12; y < -32; y += 20) {
    ctx.fillRect(-5.5, y, 11, 7);
  }
  ctx.strokeRect(-5.5, -goal.h, 11, goal.h - 28);

  // Grand fluttering emerald-turquoise paradise banner with golden sun emblem
  const wave = Math.sin(time * 5.2) * 5;
  ctx.save();
  ctx.translate(5.5, -goal.h + 12);
  ctx.fillStyle = '#10b981';
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(40, -10 + wave, 82, 4 - wave * 0.5);
  ctx.lineTo(64, 26);
  ctx.lineTo(82, 48 - wave * 0.5);
  ctx.quadraticCurveTo(40, 36 + wave, 0, 48);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Gold ribbon trim
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(2, 6);
  ctx.quadraticCurveTo(38, -2 + wave, 72, 9 - wave * 0.5);
  ctx.stroke();

  ctx.save();
  ctx.translate(32, 24);
  drawSunStar(ctx, 13.5, 6, 8, '#fef08a', '#b45309');
  ctx.restore();
  ctx.restore();

  // Radiant spinning golden sun-star finial
  ctx.save();
  ctx.translate(0, -goal.h - 8);
  ctx.rotate(time * 1.1);
  drawSunStar(ctx, 18, 8.5, 8, '#fde047', '#92400e');
  ctx.restore();

  ctx.restore();
}
