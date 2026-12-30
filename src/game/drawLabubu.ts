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
  const steps = Math.min(48, bumps * 4);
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
 * Subtle curved fur stroke ticks for authentic sculpted plush texture.
 */
function drawFurTuft(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dx: number,
  dy: number,
  color: string,
  width = 1.25
): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + dx * 0.55, y + dy * 0.2, x + dx, y + dy);
  ctx.stroke();
}

/**
 * Draws the upgraded collector-grade 2D Labubu character in local space:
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
  const breathe = isMoving ? 0 : Math.sin(idleTime * 3.1) * 1.15;
  const stride = isMoving ? Math.sin(runCycle) : 0;
  const bob = isMoving ? Math.abs(Math.sin(runCycle)) * -2.6 : 0;
  const strideLiftA = isMoving ? Math.max(0, Math.cos(runCycle)) * 5.6 : isAir ? 4.4 : 0;
  const strideLiftB = isMoving ? Math.max(0, -Math.cos(runCycle)) * 5.6 : isAir ? 2.2 : 0;
  const headTilt =
    mood === 'dash'
      ? 0.16
      : isMoving
        ? 0.05 + Math.sin(runCycle * 2) * 0.028
        : mood === 'victory'
          ? Math.sin(idleTime * 7) * 0.075
          : mood === 'hurt'
            ? -0.14
            : Math.sin(idleTime * 1.7) * 0.022;

  ctx.translate(0, bob);

  // Subtle translucent speed-lines behind Labubu during dash
  if (mood === 'dash') {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 250, 224, 0.72)';
    ctx.lineCap = 'round';
    ctx.lineWidth = 2.6;
    for (const [sy, len, a] of [
      [-58, 22, 0.65],
      [-40, 28, 0.85],
      [-22, 18, 0.55],
    ]) {
      ctx.globalAlpha = a;
      ctx.beginPath();
      ctx.moveTo(-18, sy);
      ctx.lineTo(-18 - len, sy + 1);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 1. Small fluffy stub tail peeking out behind with soft shading
  ctx.save();
  ctx.translate(-12.5, -13.5 + breathe * 0.45);
  const tailGrad = ctx.createRadialGradient(-1.5, -1.5, 0.8, 0, 0, 6);
  tailGrad.addColorStop(0, palette.furLight);
  tailGrad.addColorStop(0.55, palette.furMain);
  tailGrad.addColorStop(1, palette.furDark);
  traceFluffyOval(ctx, 0, 0, 5.6, 5.0, 7, 0.18, 0.35);
  ctx.fillStyle = tailGrad;
  ctx.fill();
  ctx.lineWidth = 1.75;
  ctx.strokeStyle = palette.furEdge;
  ctx.stroke();
  ctx.restore();

  // Reusable helper for sculpted plush leg + fluffy ankle cuff + 3-toed vinyl foot
  const drawLeg = (hipX: number, swingX: number, liftY: number, shade: boolean) => {
    ctx.save();
    ctx.translate(hipX + swingX, -liftY);

    // Sculpted peach vinyl foot with soft radial gloss
    const footGrad = ctx.createRadialGradient(1.2, -4.0, 0.8, 2.2, -2.5, 7.2);
    footGrad.addColorStop(0, '#fff5eb');
    footGrad.addColorStop(0.32, palette.faceSkin);
    footGrad.addColorStop(1, palette.faceShade);
    ctx.fillStyle = footGrad;
    ctx.strokeStyle = palette.furEdge;
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.ellipse(2.6, -2.8, 6.9, 3.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Subtle tiny toe bump contours
    ctx.strokeStyle = palette.faceShade;
    ctx.lineWidth = 1.15;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(2.4, -0.1);
    ctx.lineTo(2.3, -3.2);
    ctx.moveTo(5.6, -0.7);
    ctx.lineTo(5.2, -3.2);
    ctx.stroke();

    // Glossy toe shine dot
    ctx.fillStyle = 'rgba(255,255,255,0.48)';
    ctx.beginPath();
    ctx.ellipse(0.6, -4.0, 2.0, 0.9, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // Plush stub leg with cylindrical shading
    const legGrad = ctx.createLinearGradient(-7.2, 0, 7.2, 0);
    if (shade) {
      legGrad.addColorStop(0, palette.furDark);
      legGrad.addColorStop(0.5, palette.furMain);
      legGrad.addColorStop(1, palette.furDark);
    } else {
      legGrad.addColorStop(0, palette.furLight);
      legGrad.addColorStop(0.45, palette.furMain);
      legGrad.addColorStop(1, palette.furDark);
    }
    ctx.beginPath();
    ctx.roundRect(-7.2, -18.2, 14.4, 15.6, 6.8);
    ctx.fillStyle = legGrad;
    ctx.fill();
    ctx.lineWidth = 2.0;
    ctx.strokeStyle = palette.furEdge;
    ctx.stroke();

    // Fluffy plush ankle cuff ring (collector-toy signature detail)
    traceFluffyOval(ctx, 0.2, -5.2, 7.1, 2.5, 6, 0.14, 0.4);
    ctx.fillStyle = shade ? palette.furMain : palette.furLight;
    ctx.globalAlpha = shade ? 0.45 : 0.38;
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.restore();
  };

  // Reusable helper for plush arm + fluffy cuff + sculpted vinyl paw
  const drawArm = (shoulderX: number, swingAngle: number, shade: boolean) => {
    ctx.save();
    ctx.translate(shoulderX, -29.5 + breathe * 0.65);
    ctx.rotate(swingAngle);

    // Sculpted peach vinyl hand with thumb nub & highlight
    const handGrad = ctx.createRadialGradient(-1.0, 13.5, 0.5, 0, 14.8, 4.5);
    handGrad.addColorStop(0, '#fff5eb');
    handGrad.addColorStop(0.4, palette.faceSkin);
    handGrad.addColorStop(1, palette.faceShade);
    ctx.fillStyle = handGrad;
    ctx.strokeStyle = palette.furEdge;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 14.8, 4.0, 3.5, 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tiny finger separation ticks
    ctx.strokeStyle = palette.faceShade;
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(-1.3, 15.5);
    ctx.lineTo(-1.3, 17.6);
    ctx.moveTo(1.2, 15.6);
    ctx.lineTo(1.1, 17.6);
    ctx.stroke();

    // Fluffy plush sleeve/arm with warm gradient
    const armGrad = ctx.createLinearGradient(-5, -2, 5, 13);
    if (shade) {
      armGrad.addColorStop(0, palette.furMain);
      armGrad.addColorStop(1, palette.furDark);
    } else {
      armGrad.addColorStop(0, palette.furLight);
      armGrad.addColorStop(0.5, palette.furMain);
      armGrad.addColorStop(1, palette.furDark);
    }
    ctx.beginPath();
    ctx.roundRect(-5.0, -2.2, 10.0, 16.0, 5.2);
    ctx.fillStyle = armGrad;
    ctx.fill();
    ctx.lineWidth = 2.0;
    ctx.strokeStyle = palette.furEdge;
    ctx.stroke();

    // Subtle fluffy wrist cuff highlight
    ctx.beginPath();
    ctx.ellipse(0, 11.4, 4.7, 1.8, 0, 0, Math.PI * 2);
    ctx.fillStyle = shade ? palette.furMain : palette.furLight;
    ctx.globalAlpha = 0.36;
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.restore();
  };

  // 2. Back leg
  drawLeg(-6.6, -stride * 7.2, strideLiftB, true);

  // 3. Back arm
  const backArmAngle =
    mood === 'dash'
      ? -1.05
      : isAir
        ? -0.72
        : mood === 'victory'
          ? -2.45
          : 0.25 - stride * 0.58;
  const frontArmAngle =
    mood === 'dash'
      ? 0.92
      : isAir
        ? 0.62
        : mood === 'victory'
          ? 2.35
          : -0.22 + stride * 0.58;

  drawArm(11.4, backArmAngle, true);

  // 4. Plush round torso with multi-tone radial shading & soft belly patch
  ctx.save();
  ctx.translate(0, -21.2 + breathe * 0.52);
  const torsoGrad = ctx.createRadialGradient(-4.5, -5.5, 2, 0, 0, 18);
  torsoGrad.addColorStop(0, palette.furLight);
  torsoGrad.addColorStop(0.55, palette.furMain);
  torsoGrad.addColorStop(1, palette.furDark);
  traceFluffyOval(ctx, 0, 0, 15.2, 14.2, 14, 0.068, 0.2);
  ctx.fillStyle = torsoGrad;
  ctx.fill();
  ctx.lineWidth = 2.15;
  ctx.strokeStyle = palette.furEdge;
  ctx.stroke();

  // Soft lighter belly patch with subtle plush stitch line
  const bellyGrad = ctx.createRadialGradient(0.5, 0.5, 1, 1.5, 2.8, 10.5);
  bellyGrad.addColorStop(0, palette.furLight);
  bellyGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.beginPath();
  ctx.ellipse(1.5, 2.6, 9.8, 8.8, 0, 0, Math.PI * 2);
  ctx.fillStyle = bellyGrad;
  ctx.globalAlpha = 0.42;
  ctx.fill();
  ctx.globalAlpha = 1;

  // Delicate center plush seam stitching
  ctx.strokeStyle = palette.furDark;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 1.05;
  ctx.setLineDash([2.2, 2.4]);
  ctx.beginPath();
  ctx.moveTo(1.5, -6.5);
  ctx.lineTo(1.5, 10.5);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;

  // Under-chin ambient occlusion shadow cast by big hood
  ctx.fillStyle = palette.furDark;
  ctx.globalAlpha = 0.46;
  ctx.beginPath();
  ctx.ellipse(0, -10.2, 12.2, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();

  // 5. Front leg
  drawLeg(6.6, stride * 7.2, strideLiftA, false);

  // 6. Signature swinging golden neck medallion ("The Monsters" charm)
  ctx.save();
  ctx.translate(3.8, -32 + breathe * 0.68);
  ctx.rotate(medalSwing + Math.sin(idleTime * 2.1) * 0.045);

  // Braided cord strap
  ctx.strokeStyle = palette.strap;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-2.5, -2.5);
  ctx.quadraticCurveTo(0, 3.0, 0, 5.2);
  ctx.moveTo(2.5, -2.5);
  ctx.quadraticCurveTo(0, 3.0, 0, 5.2);
  ctx.stroke();

  // Soft cast shadow under medallion
  ctx.fillStyle = 'rgba(28, 18, 12, 0.28)';
  ctx.beginPath();
  ctx.arc(0.5, 9.8, 4.6, 0, Math.PI * 2);
  ctx.fill();

  // Metallic bevel medallion disc
  const medalGrad = ctx.createRadialGradient(-1.6, 7.0, 0.6, 0, 8.8, 5.2);
  medalGrad.addColorStop(0, '#fff7cc');
  medalGrad.addColorStop(0.45, palette.medalFill);
  medalGrad.addColorStop(1, palette.medalRim);
  ctx.beginPath();
  ctx.arc(0, 8.8, 4.8, 0, Math.PI * 2);
  ctx.fillStyle = medalGrad;
  ctx.fill();
  ctx.lineWidth = 1.45;
  ctx.strokeStyle = palette.medalRim;
  ctx.stroke();

  // Engraved inner ring & tiny star emblem
  ctx.strokeStyle = 'rgba(255, 250, 224, 0.58)';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.arc(0, 8.8, 3.3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = palette.medalRim;
  drawFourPointStar(ctx, 0, 8.8, 1.8, 0.65);

  // Specular glint
  ctx.beginPath();
  ctx.arc(-1.6, 7.1, 1.2, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.fill();
  ctx.restore();

  // 7. Front arm
  drawArm(-11.4, frontArmAngle, false);

  // 8. Head group (sculpted plush hood + tall bunny ears + glossy vinyl face)
  ctx.save();
  ctx.translate(0, -49.5 + breathe);
  ctx.rotate(headTilt);

  // Tall fluffy bunny ears with gradient hollow, inner crease & backlit edge
  const drawEar = (offsetX: number, baseAngle: number, lagSign: number) => {
    ctx.save();
    const earFlop =
      earLag * 0.19 * lagSign +
      (mood === 'dash' ? -0.18 : 0) +
      Math.sin(idleTime * 2.4 + offsetX) * 0.025;
    ctx.translate(offsetX, -14.5);
    ctx.rotate(baseAngle + earFlop);

    // Outer fluffy ear silhouette with directional gradient
    const earGrad = ctx.createLinearGradient(-9, -28, 9, 2);
    earGrad.addColorStop(0, palette.furLight);
    earGrad.addColorStop(0.45, palette.furMain);
    earGrad.addColorStop(1, palette.furDark);
    traceFluffyOval(ctx, 0, -14.5, 8.8, 16.4, 11, 0.095, 0.5);
    ctx.fillStyle = earGrad;
    ctx.fill();
    ctx.lineWidth = 2.15;
    ctx.strokeStyle = palette.furEdge;
    ctx.stroke();

    // Warm rim-light highlight hugging upper-left outer edge of ear
    ctx.strokeStyle = palette.furLight;
    ctx.globalAlpha = 0.62;
    ctx.lineWidth = 1.9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-0.8, -17.5, 6.2, Math.PI * 0.92, Math.PI * 1.48);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Inner peach ear hollow with sculpted concave gradient
    const hollowGrad = ctx.createLinearGradient(-3, -22, 4, -2);
    hollowGrad.addColorStop(0, palette.faceShade);
    hollowGrad.addColorStop(0.55, palette.earInner);
    hollowGrad.addColorStop(1, '#fff3e6');
    ctx.beginPath();
    ctx.ellipse(0.6, -12.4, 4.7, 10.4, 0, 0, Math.PI * 2);
    ctx.fillStyle = hollowGrad;
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = palette.faceShade;
    ctx.stroke();

    // Dark vertical inner center slot (iconic Labubu silhouette cue)
    ctx.beginPath();
    ctx.ellipse(0.85, -10.8, 1.95, 5.4, 0, 0, Math.PI * 2);
    ctx.fillStyle = palette.earSlot;
    ctx.fill();

    // Subtle ear tip fur notch tufts
    drawFurTuft(ctx, -3.2, -26.5, -1.6, -3.4, palette.furEdge, 1.2);
    drawFurTuft(ctx, 2.2, -27.2, 1.4, -3.2, palette.furEdge, 1.2);

    ctx.restore();
  };

  drawEar(-8.8, -0.12, -1);
  drawEar(8.8, 0.12, 1);

  // Fluffy plush hood around head with lush multi-tone shading
  const hoodGrad = ctx.createRadialGradient(-7.5, -10.5, 3.5, 0, 1, 27);
  hoodGrad.addColorStop(0, palette.furLight);
  hoodGrad.addColorStop(0.52, palette.furMain);
  hoodGrad.addColorStop(1, palette.furDark);
  traceFluffyOval(ctx, 0, 0, 24.4, 21.2, 18, 0.08, 0.15);
  ctx.fillStyle = hoodGrad;
  ctx.fill();
  ctx.lineWidth = 2.35;
  ctx.strokeStyle = palette.furEdge;
  ctx.stroke();

  // Warm rim highlight crest on upper-left plush hood
  ctx.beginPath();
  ctx.ellipse(-6.5, -12.2, 12.2, 5.2, -0.22, 0, Math.PI * 2);
  ctx.fillStyle = palette.furLight;
  ctx.globalAlpha = 0.55;
  ctx.fill();
  ctx.globalAlpha = 1;

  // Delicate curved cheek plush fluff ticks on left & right hood rim
  drawFurTuft(ctx, -19.2, 0.5, -3.4, 1.8, palette.furDark, 1.45);
  drawFurTuft(ctx, -18.0, 6.2, -3.2, 2.2, palette.furDark, 1.35);
  drawFurTuft(ctx, 19.6, 0.5, 3.2, 1.6, palette.furDark, 1.45);
  drawFurTuft(ctx, 18.4, 6.0, 3.0, 2.0, palette.furDark, 1.35);

  // Soft fur drop shadow below hood chin edge
  ctx.beginPath();
  ctx.ellipse(0, 14.5, 16.0, 5.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = palette.furDark;
  ctx.globalAlpha = 0.5;
  ctx.fill();
  ctx.globalAlpha = 1;

  // Creamy-peach oval vinyl face (prominent, dimensional & glossy)
  const faceX = 1.4;
  const faceY = 2.5;
  ctx.save();
  const faceGrad = ctx.createRadialGradient(faceX - 4.5, faceY - 5.2, 2.0, faceX, faceY + 1, 20.5);
  faceGrad.addColorStop(0, '#fff7ee');
  faceGrad.addColorStop(0.32, palette.faceSkin);
  faceGrad.addColorStop(0.84, palette.faceSkin);
  faceGrad.addColorStop(1, palette.faceShade);
  ctx.beginPath();
  ctx.ellipse(faceX, faceY, 18.8, 14.7, 0, 0, Math.PI * 2);
  ctx.fillStyle = faceGrad;
  ctx.fill();
  ctx.lineWidth = 2.05;
  ctx.strokeStyle = palette.furEdge;
  ctx.stroke();

  // Clip inner facial lighting so forehead AO & blush stay crisp inside vinyl mask
  ctx.beginPath();
  ctx.ellipse(faceX, faceY, 18.2, 14.1, 0, 0, Math.PI * 2);
  ctx.clip();

  // Soft plush overhang shadow along top of forehead
  ctx.beginPath();
  ctx.ellipse(faceX, faceY - 10.6, 16.2, 5.8, 0, 0, Math.PI * 2);
  ctx.fillStyle = palette.faceShade;
  ctx.globalAlpha = 0.52;
  ctx.fill();
  ctx.globalAlpha = 1;

  // Glossy vinyl specular reflection on upper-left cheek/temple
  ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.beginPath();
  ctx.ellipse(faceX - 8.2, faceY - 5.5, 4.6, 2.2, -0.35, 0, Math.PI * 2);
  ctx.fill();

  // Soft-edged radial rosy cheeks (so much nicer than flat ovals!)
  for (const bx of [faceX - 11.4, faceX + 11.4]) {
    const blushGrad = ctx.createRadialGradient(bx, faceY + 2.8, 0.5, bx, faceY + 2.8, 5.2);
    blushGrad.addColorStop(0, palette.blush);
    blushGrad.addColorStop(1, 'rgba(255, 160, 160, 0)');
    ctx.fillStyle = blushGrad;
    ctx.beginPath();
    ctx.ellipse(bx, faceY + 2.8, 5.2, 3.3, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Expressive mood-reactive brow ridges
  ctx.strokeStyle = palette.faceShade;
  ctx.lineWidth = 2.15;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (mood === 'dash') {
    // Determined fierce parkour brows!
    ctx.moveTo(faceX - 11.6, faceY - 7.8);
    ctx.lineTo(faceX - 2.6, faceY - 5.2);
    ctx.moveTo(faceX + 2.6, faceY - 5.2);
    ctx.lineTo(faceX + 11.6, faceY - 7.8);
  } else if (mood === 'victory' || mood === 'jump') {
    // Excited lifted brows
    ctx.moveTo(faceX - 11.4, faceY - 7.8);
    ctx.quadraticCurveTo(faceX - 7.0, faceY - 9.2, faceX - 3.0, faceY - 7.0);
    ctx.moveTo(faceX + 3.0, faceY - 7.0);
    ctx.quadraticCurveTo(faceX + 7.0, faceY - 9.2, faceX + 11.4, faceY - 7.8);
  } else {
    // Classic playful mischievous brows
    ctx.moveTo(faceX - 11.6, faceY - 6.8);
    ctx.quadraticCurveTo(faceX - 7.0, faceY - 4.7, faceX - 2.8, faceY - 6.0);
    ctx.moveTo(faceX + 2.8, faceY - 6.0);
    ctx.quadraticCurveTo(faceX + 7.0, faceY - 4.7, faceX + 11.6, faceY - 6.8);
  }
  ctx.stroke();

  // Big glossy Labubu eyes with layered iris depth & golden 4-point star sparkles
  const drawEye = (ex: number, ey: number) => {
    if (mood === 'hurt') {
      ctx.strokeStyle = palette.eyeIris;
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - 4.4, ey - 3.4);
      ctx.lineTo(ex + 4.4, ey + 3.4);
      ctx.moveTo(ex + 4.4, ey - 3.4);
      ctx.lineTo(ex - 4.4, ey + 3.4);
      ctx.stroke();
      return;
    }

    if (blinking) {
      ctx.strokeStyle = palette.eyeIris;
      ctx.lineWidth = 2.45;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(ex, ey + 1.2, 4.8, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      return;
    }

    // Crisp white sclera oval with subtle cool upper lid shadow
    ctx.beginPath();
    ctx.ellipse(ex, ey, 5.7, 7.2, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#fffdfa';
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(182, 160, 150, 0.24)';
    ctx.fillRect(ex - 7, ey - 8, 14, 4.2);
    ctx.restore();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = palette.furEdge;
    ctx.stroke();

    // Multi-layered glossy iris/pupil
    const lookX = mood === 'dash' ? 1.35 : 0.75;
    const lookY = mood === 'jump' ? -1.0 : mood === 'fall' ? 1.0 : 0;
    const px = ex + lookX;
    const py = ey + lookY;

    const irisGrad = ctx.createRadialGradient(px - 0.8, py - 1.2, 0.5, px, py + 0.5, 5.5);
    irisGrad.addColorStop(0, '#0f0a09');
    irisGrad.addColorStop(0.68, palette.eyeIris);
    irisGrad.addColorStop(1, '#5c3c2a');
    ctx.beginPath();
    ctx.ellipse(px, py, 4.15, 5.3, 0, 0, Math.PI * 2);
    ctx.fillStyle = irisGrad;
    ctx.fill();

    // Warm lower iris bounce crescent
    ctx.strokeStyle = 'rgba(255, 224, 178, 0.36)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(px, py + 1.0, 2.9, Math.PI * 0.22, Math.PI * 0.78);
    ctx.stroke();

    // Signature dual gold 4-point sparkle stars inside pupil
    ctx.fillStyle = palette.eyeStar;
    drawFourPointStar(ctx, px - 0.9, py - 1.35, 2.55, 0.76);
    drawFourPointStar(ctx, px + 1.55, py + 1.85, 1.45, 0.45);

    // Crisp glossy white upper catchlight dot
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.beginPath();
    ctx.ellipse(px - 2.0, py - 2.4, 1.15, 0.9, -0.4, 0, Math.PI * 2);
    ctx.fill();
  };

  drawEye(faceX - 6.9, faceY - 0.5);
  drawEye(faceX + 6.9, faceY - 0.5);

  // Subtle adorable freckles around nose bridge
  ctx.fillStyle = 'rgba(176, 108, 84, 0.58)';
  for (const [fx, fy, fr] of [
    [faceX - 3.3, faceY + 1.9, 0.75],
    [faceX + 3.3, faceY + 1.9, 0.75],
    [faceX - 2.0, faceY + 0.75, 0.65],
    [faceX + 2.0, faceY + 0.75, 0.65],
    [faceX - 4.4, faceY + 0.95, 0.58],
    [faceX + 4.4, faceY + 0.95, 0.58],
  ]) {
    ctx.beginPath();
    ctx.arc(fx, fy, fr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Glossy sculpted button nose with tiny white catchlight
  ctx.fillStyle = palette.nose;
  ctx.beginPath();
  ctx.ellipse(faceX, faceY + 3.35, 2.55, 1.75, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.beginPath();
  ctx.ellipse(faceX - 0.7, faceY + 2.75, 0.95, 0.52, -0.25, 0, Math.PI * 2);
  ctx.fill();

  // Signature wide mischievous grin with 9 sharp shaded ivory triangular teeth
  ctx.strokeStyle = palette.furEdge;
  ctx.lineWidth = 1.75;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(faceX - 14.0, faceY + 5.1);
  ctx.quadraticCurveTo(faceX, faceY + 13.8, faceX + 14.0, faceY + 5.1);
  ctx.stroke();

  // Cute tiny smile dimple flicks at mouth corners
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(faceX - 14.4, faceY + 4.0);
  ctx.lineTo(faceX - 13.5, faceY + 5.6);
  ctx.moveTo(faceX + 14.4, faceY + 4.0);
  ctx.lineTo(faceX + 13.5, faceY + 5.6);
  ctx.stroke();

  const teethCount = 9;
  for (let i = 0; i < teethCount; i++) {
    const t0 = i / teethCount;
    const t1 = (i + 1) / teethCount;
    const tm = (t0 + t1) / 2;

    const pt = (t: number) => {
      const omt = 1 - t;
      const sx = omt * omt * (faceX - 13.4) + 2 * omt * t * faceX + t * t * (faceX + 13.4);
      const sy = omt * omt * (faceY + 5.4) + 2 * omt * t * (faceY + 13.6) + t * t * (faceY + 5.4);
      return { sx, sy };
    };
    const p0 = pt(t0);
    const p1 = pt(t1);
    const pm = pt(tm);
    const toothLen = i === 0 || i === teethCount - 1 ? 2.5 : 3.45;
    const tGrad = ctx.createLinearGradient(pm.sx, pm.sy, pm.sx, pm.sy + toothLen);
    tGrad.addColorStop(0, '#e8e0d8');
    tGrad.addColorStop(0.35, palette.teeth);
    tGrad.addColorStop(1, '#ffffff');
    ctx.beginPath();
    ctx.moveTo(p0.sx, p0.sy);
    ctx.lineTo(pm.sx, pm.sy + toothLen);
    ctx.lineTo(p1.sx, p1.sy);
    ctx.closePath();
    ctx.fillStyle = tGrad;
    ctx.fill();
    ctx.lineWidth = 0.85;
    ctx.strokeStyle = 'rgba(45, 31, 24, 0.58)';
    ctx.stroke();
  }

  // Re-stroke top grin line crisply so teeth sit cleanly tucked behind upper lip
  ctx.beginPath();
  ctx.moveTo(faceX - 13.8, faceY + 5.1);
  ctx.quadraticCurveTo(faceX, faceY + 13.7, faceX + 13.8, faceY + 5.1);
  ctx.strokeStyle = palette.furEdge;
  ctx.lineWidth = 1.65;
  ctx.stroke();

  ctx.restore(); // end face clip + face

  // Cute plush forehead fur bangs overlapping top of vinyl face with soft highlights
  for (let i = -2; i <= 2; i++) {
    const bx = faceX + i * 5.25;
    const by = -10.5 + Math.abs(i) * 1.15;
    const bGrad = ctx.createRadialGradient(bx - 1, by - 1.2, 0.6, bx, by, 4.2);
    bGrad.addColorStop(0, palette.furLight);
    bGrad.addColorStop(0.7, palette.furMain);
    bGrad.addColorStop(1, palette.furDark);
    ctx.fillStyle = bGrad;
    ctx.beginPath();
    ctx.arc(bx, by, 4.0, 0, Math.PI * 2);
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
  ctx.fillStyle = 'rgba(45, 31, 24, 0.16)';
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
