import type { LabubuPalette, PlayerMood } from './types';

export interface LabubuDrawOptions {
  palette: LabubuPalette;
  mood?: PlayerMood;
  facing?: 1 | -1;
  runCycle?: number;
  earLag?: number;
  medalSwing?: number;
  scaleX?: number;
  scaleY?: number;
  blinking?: boolean;
  hitFlash?: boolean;
  idleTime?: number;
  showShadow?: boolean;
}

/**
 * Draws a fluffy scalloped circle/oval silhouette matching the Labubu plush suit.
 */
function traceFluffyOval(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  bumps: number,
  bumpAmp: number,
  phase = 0
): void {
  ctx.beginPath();
  const steps = Math.min(36, bumps * 3);
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const wave = Math.abs(Math.sin((t * bumps) / 2 + phase));
    const rMod = 1 + wave * bumpAmp;
    const px = cx + Math.cos(t) * rx * rMod;
    const py = cy + Math.sin(t) * ry * rMod;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number
): void {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

/**
 * Draws the 2D Labubu character in local space:
 * origin (0, 0) is bottom-center of the feet.
 * Approximate total height (with tall ears) is ~88 local units,
 * head+body is ~66 local units.
 */
export function drawLabubu(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  opts: LabubuDrawOptions
): void {
  const {
    palette,
    mood = 'idle',
    facing = 1,
    runCycle = 0,
    earLag = 0,
    medalSwing = 0,
    scaleX = 1,
    scaleY = 1,
    blinking = false,
    hitFlash = false,
    idleTime = 0,
  } = opts;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * scale * scaleX, scale * scaleY);

  const isMoving = mood === 'run';
  const isAir = mood === 'jump' || mood === 'fall' || mood === 'dash';
  const breathe = isMoving ? 0 : Math.sin(idleTime * 3.1) * 1.1;
  const stride = isMoving ? Math.sin(runCycle) : 0;
  const strideLiftA = isMoving ? Math.max(0, Math.cos(runCycle)) * 5 : isAir ? 4 : 0;
  const strideLiftB = isMoving ? Math.max(0, -Math.cos(runCycle)) * 5 : isAir ? 2 : 0;
  const headTilt =
    mood === 'dash'
      ? 0.14
      : isMoving
        ? 0.04 + Math.sin(runCycle * 2) * 0.025
        : mood === 'victory'
          ? Math.sin(idleTime * 7) * 0.06
          : Math.sin(idleTime * 1.7) * 0.018;

  // 1. Small fluffy stub tail peeking out behind
  ctx.save();
  ctx.translate(-12, -13 + breathe * 0.4);
  traceFluffyOval(ctx, 0, 0, 5.2, 4.6, 6, 0.16, 0.3);
  ctx.fillStyle = palette.furDark;
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = palette.furEdge;
  ctx.stroke();
  ctx.restore();

  // 2. Back leg + clawed peach toes
  const drawLeg = (hipX: number, swingX: number, liftY: number, shade: boolean) => {
    ctx.save();
    ctx.translate(hipX + swingX, -liftY);
    // Tiny peach foot with 3 toes
    ctx.fillStyle = palette.faceSkin;
    ctx.strokeStyle = palette.furEdge;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.ellipse(2.2, -2.5, 6.2, 3.0, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Toe notches
    ctx.beginPath();
    ctx.moveTo(2.4, -0.2);
    ctx.lineTo(2.4, -2.8);
    ctx.moveTo(5.2, -0.7);
    ctx.lineTo(4.9, -2.9);
    ctx.strokeStyle = palette.faceShade;
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // Plush stub leg
    ctx.beginPath();
    ctx.roundRect(-6.8, -17, 13.6, 15.2, 6.5);
    ctx.fillStyle = shade ? palette.furDark : palette.furMain;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = palette.furEdge;
    ctx.stroke();
    ctx.restore();
  };

  drawLeg(-6.5, -stride * 7, strideLiftB, true);

  // 3. Back arm + tiny peach hand
  const drawArm = (shoulderX: number, swingAngle: number, shade: boolean) => {
    ctx.save();
    ctx.translate(shoulderX, -29 + breathe * 0.6);
    ctx.rotate(swingAngle);
    // Peach tiny hand
    ctx.fillStyle = palette.faceSkin;
    ctx.strokeStyle = palette.furEdge;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 14.5, 3.7, 3.2, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Fluffy plush sleeve/arm
    ctx.beginPath();
    ctx.roundRect(-4.8, -2, 9.6, 16, 5);
    ctx.fillStyle = shade ? palette.furDark : palette.furMain;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = palette.furEdge;
    ctx.stroke();
    ctx.restore();
  };

  const backArmAngle = isAir
    ? -0.65
    : mood === 'victory'
      ? -2.35
      : 0.24 - stride * 0.55;
  const frontArmAngle = isAir
    ? 0.55
    : mood === 'victory'
      ? 2.25
      : -0.22 + stride * 0.55;

  drawArm(11, backArmAngle, true);

  // 4. Torso (round plush suit)
  ctx.save();
  ctx.translate(0, -21 + breathe * 0.5);
  traceFluffyOval(ctx, 0, 0, 14.8, 13.8, 12, 0.06, 0.2);
  ctx.fillStyle = palette.furMain;
  ctx.fill();
  ctx.lineWidth = 2.1;
  ctx.strokeStyle = palette.furEdge;
  ctx.stroke();

  // Belly plush shading
  ctx.beginPath();
  ctx.ellipse(1.5, 2.5, 9.5, 8.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = palette.furLight;
  ctx.globalAlpha = 0.25;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();

  // 5. Front leg
  drawLeg(6.5, stride * 7, strideLiftA, false);

  // 6. Signature round neck medallion ("The Monsters" charm)
  ctx.save();
  ctx.translate(4, -31.5 + breathe * 0.65);
  ctx.rotate(medalSwing + Math.sin(idleTime * 2.1) * 0.04);
  ctx.strokeStyle = palette.strap;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -2);
  ctx.lineTo(0, 5.5);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 8.5, 4.3, 0, Math.PI * 2);
  ctx.fillStyle = palette.medalFill;
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = palette.medalRim;
  ctx.stroke();

  // Specular glint on coin
  ctx.beginPath();
  ctx.arc(-1.3, 7.2, 1.3, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.fill();
  ctx.restore();

  // 7. Front arm
  drawArm(-11, frontArmAngle, false);

  // 8. Head group (big hood + tall bunny ears + vinyl face)
  ctx.save();
  ctx.translate(0, -49 + breathe);
  ctx.rotate(headTilt);

  // Tall fluffy ears with peach inner hollows and dark center slots
  const drawEar = (offsetX: number, baseAngle: number, lagSign: number) => {
    ctx.save();
    const earFlop = earLag * 0.16 * lagSign + Math.sin(idleTime * 2.4 + offsetX) * 0.02;
    ctx.translate(offsetX, -15);
    ctx.rotate(baseAngle + earFlop);

    // Outer fluffy ear silhouette
    traceFluffyOval(ctx, 0, -14, 8.4, 15.6, 9, 0.09, 0.5);
    ctx.fillStyle = palette.furMain;
    ctx.fill();
    ctx.lineWidth = 2.1;
    ctx.strokeStyle = palette.furEdge;
    ctx.stroke();

    // Soft top fur highlight
    ctx.beginPath();
    ctx.ellipse(-2.1, -18, 3.2, 7.2, 0.1, 0, Math.PI * 2);
    ctx.fillStyle = palette.furLight;
    ctx.globalAlpha = 0.45;
    ctx.fill();
    ctx.globalAlpha = 1;

    // Inner peach ear hollow
    ctx.beginPath();
    ctx.ellipse(0.6, -12, 4.4, 9.8, 0, 0, Math.PI * 2);
    ctx.fillStyle = palette.earInner;
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = palette.faceShade;
    ctx.stroke();

    // Dark vertical inner center slot (iconic Labubu detail)
    ctx.beginPath();
    ctx.ellipse(0.8, -10.5, 1.8, 5.1, 0, 0, Math.PI * 2);
    ctx.fillStyle = palette.earSlot;
    ctx.fill();

    ctx.restore();
  };

  drawEar(-8.5, -0.11, -1);
  drawEar(8.5, 0.11, 1);

  // Fluffy plush hood around the head
  traceFluffyOval(ctx, 0, 0, 23.6, 20.6, 16, 0.075, 0.15);
  ctx.fillStyle = palette.furMain;
  ctx.fill();
  ctx.lineWidth = 2.3;
  ctx.strokeStyle = palette.furEdge;
  ctx.stroke();

  // Top-left plush highlight puff
  ctx.beginPath();
  ctx.ellipse(-6, -11, 11.5, 5.2, -0.22, 0, Math.PI * 2);
  ctx.fillStyle = palette.furLight;
  ctx.globalAlpha = 0.45;
  ctx.fill();
  ctx.globalAlpha = 1;

  // Lower fur collar shadow
  ctx.beginPath();
  ctx.ellipse(0, 14, 15, 5.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = palette.furDark;
  ctx.globalAlpha = 0.45;
  ctx.fill();
  ctx.globalAlpha = 1;

  // Creamy-peach oval vinyl face (prominent & expressive like reference)
  const faceX = 1.4;
  const faceY = 2.6;
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(faceX, faceY, 18.4, 14.3, 0, 0, Math.PI * 2);
  ctx.fillStyle = palette.faceSkin;
  ctx.fill();
  ctx.lineWidth = 2.0;
  ctx.strokeStyle = palette.furEdge;
  ctx.stroke();

  // Inner soft forehead & cheek shading
  ctx.beginPath();
  ctx.ellipse(faceX, faceY - 8.5, 13.5, 5.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = palette.faceShade;
  ctx.globalAlpha = 0.38;
  ctx.fill();
  ctx.globalAlpha = 1;

  // Subtle mischievous brow ridges
  ctx.strokeStyle = palette.faceShade;
  ctx.lineWidth = 2.0;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(faceX - 11.2, faceY - 6.6);
  ctx.quadraticCurveTo(faceX - 6.8, faceY - 4.8, faceX - 3.0, faceY - 5.8);
  ctx.moveTo(faceX + 3.0, faceY - 5.8);
  ctx.quadraticCurveTo(faceX + 6.8, faceY - 4.8, faceX + 11.2, faceY - 6.6);
  ctx.stroke();

  // Rosy cheeks
  ctx.fillStyle = palette.blush;
  ctx.beginPath();
  ctx.ellipse(faceX - 11.6, faceY + 2.8, 3.8, 2.2, 0, 0, Math.PI * 2);
  ctx.ellipse(faceX + 11.6, faceY + 2.8, 3.8, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Big glossy Labubu eyes with golden 4-point star sparkles
  const drawEye = (ex: number, ey: number) => {
    if (mood === 'hurt') {
      ctx.strokeStyle = palette.eyeIris;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(ex - 4.2, ey - 3.2);
      ctx.lineTo(ex + 4.2, ey + 3.2);
      ctx.moveTo(ex + 4.2, ey - 3.2);
      ctx.lineTo(ex - 4.2, ey + 3.2);
      ctx.stroke();
      return;
    }

    if (blinking) {
      ctx.strokeStyle = palette.eyeIris;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(ex, ey + 1, 4.6, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      return;
    }

    // White sclera oval
    ctx.beginPath();
    ctx.ellipse(ex, ey, 5.5, 6.9, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#fffdf9';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = palette.furEdge;
    ctx.stroke();

    // Oversized glossy black/espresso pupil
    const lookX = mood === 'dash' ? 1.2 : 0.7;
    const lookY = mood === 'jump' ? -0.9 : mood === 'fall' ? 0.9 : 0;
    ctx.beginPath();
    ctx.ellipse(ex + lookX, ey + lookY, 3.9, 5.0, 0, 0, Math.PI * 2);
    ctx.fillStyle = palette.eyeIris;
    ctx.fill();

    // Signature gold 4-point sparkle stars inside pupil
    ctx.fillStyle = palette.eyeStar;
    drawFourPointStar(ctx, ex + lookX - 0.8, ey + lookY - 1.3, 2.3, 0.72);
    drawFourPointStar(ctx, ex + lookX + 1.5, ey + lookY + 1.7, 1.35, 0.44);
  };

  drawEye(faceX - 6.8, faceY - 0.4);
  drawEye(faceX + 6.8, faceY - 0.4);

  // Tiny freckles + small dark oval nose
  ctx.fillStyle = 'rgba(176, 108, 84, 0.6)';
  ctx.beginPath();
  ctx.arc(faceX - 3.0, faceY + 1.8, 0.75, 0, Math.PI * 2);
  ctx.arc(faceX + 3.0, faceY + 1.8, 0.75, 0, Math.PI * 2);
  ctx.arc(faceX - 1.8, faceY + 0.8, 0.65, 0, Math.PI * 2);
  ctx.arc(faceX + 1.8, faceY + 0.8, 0.65, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = palette.nose;
  ctx.beginPath();
  ctx.ellipse(faceX, faceY + 3.3, 2.4, 1.65, 0, 0, Math.PI * 2);
  ctx.fill();

  // Signature wide mischievous grin with 9 sharp white triangular teeth
  ctx.beginPath();
  ctx.moveTo(faceX - 13.8, faceY + 5.2);
  ctx.quadraticCurveTo(faceX, faceY + 13.6, faceX + 13.8, faceY + 5.2);
  ctx.strokeStyle = palette.furEdge;
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.stroke();

  const teethCount = 9;
  for (let i = 0; i < teethCount; i++) {
    const t0 = i / teethCount;
    const t1 = (i + 1) / teethCount;
    const tm = (t0 + t1) / 2;

    const pt = (t: number) => {
      const omt = 1 - t;
      const sx = omt * omt * (faceX - 13.2) + 2 * omt * t * faceX + t * t * (faceX + 13.2);
      const sy = omt * omt * (faceY + 5.4) + 2 * omt * t * (faceY + 13.4) + t * t * (faceY + 5.4);
      return { sx, sy };
    };
    const p0 = pt(t0);
    const p1 = pt(t1);
    const pm = pt(tm);
    // Outward tooth tip pointing slightly downward along smile normal
    const toothLen = i === 0 || i === teethCount - 1 ? 2.4 : 3.2;
    ctx.beginPath();
    ctx.moveTo(p0.sx, p0.sy);
    ctx.lineTo(pm.sx, pm.sy + toothLen);
    ctx.lineTo(p1.sx, p1.sy);
    ctx.closePath();
    ctx.fillStyle = palette.teeth;
    ctx.fill();
    ctx.lineWidth = 0.85;
    ctx.strokeStyle = 'rgba(45, 31, 24, 0.55)';
    ctx.stroke();
  }

  // Re-stroke top grin line crisply
  ctx.beginPath();
  ctx.moveTo(faceX - 13.6, faceY + 5.2);
  ctx.quadraticCurveTo(faceX, faceY + 13.5, faceX + 13.6, faceY + 5.2);
  ctx.strokeStyle = palette.furEdge;
  ctx.lineWidth = 1.45;
  ctx.stroke();

  ctx.restore(); // end face

  // Cute plush forehead fur bangs overlapping top of vinyl face
  ctx.fillStyle = palette.furMain;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.arc(faceX + i * 5.2, -10.4 + Math.abs(i) * 1.1, 3.8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore(); // end head

  // Optional brief white hit flash overlay on hurt
  if (hitFlash) {
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.fillRect(-40, -100, 80, 110);
    ctx.globalCompositeOperation = 'source-over';
  }

  ctx.restore();
}

/**
 * Renders a centered static Labubu portrait inside a square canvas for UI selectors.
 */
export function drawLabubuPortrait(
  canvas: HTMLCanvasElement,
  palette: LabubuPalette,
  size = 84
): void {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = size * dpr;
  canvas.height = size * dpr;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, size, size);

  // Soft warm oval ground shadow
  ctx.fillStyle = 'rgba(45, 31, 24, 0.14)';
  ctx.beginPath();
  ctx.ellipse(size / 2, size - 4, size * 0.25, size * 0.055, 0, 0, Math.PI * 2);
  ctx.fill();

  drawLabubu(ctx, size / 2, size - 4, size / 104, {
    palette,
    mood: 'idle',
    facing: 1,
    idleTime: 0.4,
  });
}
