import { getTextures } from './textures';
import type { MerchantDef, MerchantTheme, PiranhaState, RiverPool } from './types';

const STALL_PALETTES: Record<
  MerchantTheme,
  { awningA: string; awningB: string; cloak: string; hood: string; glow: string }
> = {
  alpine: { awningA: '#3b82f6', awningB: '#eff6ff', cloak: '#1d4ed8', hood: '#bfdbfe', glow: '#93c5fd' },
  canyon: { awningA: '#d97706', awningB: '#fef3c7', cloak: '#b45309', hood: '#fde68a', glow: '#fbbf24' },
  castle: { awningA: '#6d28d9', awningB: '#f5f3ff', cloak: '#5b21b6', hood: '#ddd6fe', glow: '#c4b5fd' },
  dungeon: { awningA: '#991b1b', awningB: '#fef2f2', cloak: '#7f1d1d', hood: '#fecaca', glow: '#fb923c' },
  forest: { awningA: '#059669', awningB: '#ecfdf5', cloak: '#047857', hood: '#a7f3d0', glow: '#6ee7b7' },
  river: { awningA: '#0d9488', awningB: '#f0fdfa', cloak: '#0f766e', hood: '#99f6e4', glow: '#5eead4' },
  mines: { awningA: '#7c3aed', awningB: '#ede9fe', cloak: '#4c1d95', hood: '#c4b5fd', glow: '#67e8f9' },
  candy: { awningA: '#f472b6', awningB: '#fff1f2', cloak: '#ec4899', hood: '#fbcfe8', glow: '#f9a8d4' },
  candy_storm: { awningA: '#581c87', awningB: '#1e1b4b', cloak: '#a21caf', hood: '#f0abfc', glow: '#22d3ee' },
  paradise: { awningA: '#10b981', awningB: '#fffbeb', cloak: '#047857', hood: '#fef08a', glow: '#6ee7b7' },
};

export function drawMerchantStall(
  ctx: CanvasRenderingContext2D,
  merchant: MerchantDef,
  time: number,
  isNearby: boolean
): void {
  const pal = STALL_PALETTES[merchant.theme];
  const bob = Math.sin(time * 2.8 + merchant.x * 0.01) * 2.2;
  const wave = Math.sin(time * 5.4 + merchant.x) * 0.16;

  ctx.save();
  ctx.translate(merchant.x, merchant.y);

  // Warm welcoming aura behind stall (brighter when player approaches)
  const auraR = isNearby ? 105 : 78;
  const aura = ctx.createRadialGradient(0, -56, 8, 0, -56, auraR);
  aura.addColorStop(0, isNearby ? `${pal.glow}66` : `${pal.glow}38`);
  aura.addColorStop(1, `${pal.glow}00`);
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, -56, auraR, 0, Math.PI * 2);
  ctx.fill();

  // Contact shadow
  ctx.fillStyle = 'rgba(20, 14, 12, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 1, 56, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Back wooden support posts
  ctx.fillStyle = '#5c3d2e';
  ctx.strokeStyle = '#261710';
  ctx.lineWidth = 2.4;
  ctx.fillRect(-44, -112, 8, 112);
  ctx.strokeRect(-44, -112, 8, 112);
  ctx.fillRect(36, -112, 8, 112);
  ctx.strokeRect(36, -112, 8, 112);

  // Friendly hooded wanderer NPC behind counter
  ctx.save();
  ctx.translate(0, -38 + bob);
  // Cloak body
  ctx.fillStyle = pal.cloak;
  ctx.beginPath();
  ctx.moveTo(-18, 8);
  ctx.quadraticCurveTo(-20, -24, 0, -30);
  ctx.quadraticCurveTo(20, -24, 18, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Waving cute paw
  ctx.save();
  ctx.translate(15, -14);
  ctx.rotate(-0.45 + wave);
  ctx.fillStyle = pal.hood;
  ctx.beginPath();
  ctx.ellipse(8, -2, 6, 4.5, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Rounded cozy hood + tiny bunny/fox ears
  ctx.fillStyle = pal.cloak;
  ctx.beginPath();
  ctx.arc(0, -36, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Ear tufts peeking out of hood
  for (const dir of [-1, 1]) {
    ctx.fillStyle = pal.cloak;
    ctx.beginPath();
    ctx.ellipse(dir * 10, -52, 5, 9, dir * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Warm shadowed face oval with bright friendly eyes
  ctx.fillStyle = '#241815';
  ctx.beginPath();
  ctx.ellipse(0, -35, 11, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const blink = Math.sin(time * 0.9 + merchant.x) > 0.98;
  ctx.fillStyle = '#fef08a';
  if (blink) {
    ctx.fillRect(-6, -36, 4, 1.5);
    ctx.fillRect(2, -36, 4, 1.5);
  } else {
    ctx.beginPath();
    ctx.arc(-4.2, -35.5, 2.5, 0, Math.PI * 2);
    ctx.arc(4.2, -35.5, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Wooden front shop counter with real wood plank texture
  const tex = getTextures(ctx);
  ctx.fillStyle = tex.woodPlank ?? '#8d5b3e';
  ctx.fillRect(-48, -38, 96, 38);
  // Darkened under-lip AO shadow below counter top
  ctx.fillStyle = 'rgba(28, 14, 8, 0.34)';
  ctx.fillRect(-48, -36, 96, 7);
  ctx.strokeRect(-48, -38, 96, 38);

  // Corner iron braces
  ctx.fillStyle = '#3f3530';
  ctx.fillRect(-46, -12, 8, 10);
  ctx.fillRect(38, -12, 8, 10);

  // Top plank trim with sunlit bevel
  ctx.fillStyle = tex.woodPlank ?? '#b47c54';
  ctx.strokeStyle = '#261710';
  ctx.lineWidth = 2.4;
  ctx.fillRect(-52, -43, 104, 8);
  ctx.fillStyle = 'rgba(255, 228, 192, 0.32)';
  ctx.fillRect(-50, -42, 100, 3);
  ctx.strokeRect(-52, -43, 104, 8);

  // Cute wares displayed on the counter (heart vial, gold coin, boot/feather charm)
  // Heart potion
  ctx.fillStyle = '#fb7185';
  ctx.beginPath();
  ctx.arc(-30, -50, 6.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(-32.5, -59, 5, 4);
  // Tiny shiny coin stack
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.ellipse(28, -46, 6.5, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(28, -50, 6.5, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Striped fabric awning canopy
  const stripeW = 20;
  for (let i = 0; i < 6; i++) {
    const sx = -60 + i * stripeW;
    ctx.fillStyle = i % 2 === 0 ? pal.awningA : pal.awningB;
    ctx.beginPath();
    ctx.moveTo(sx + 6, -124);
    ctx.lineTo(sx + stripeW + 6 - 12 * (i === 5 ? 0.5 : 0), -124);
    ctx.lineTo(sx + stripeW, -96);
    ctx.quadraticCurveTo(sx + stripeW / 2, -88, sx, -96);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Hanging glowing lantern on right post
  const lSway = Math.sin(time * 2.4 + merchant.x) * 3;
  ctx.fillStyle = '#fef08a';
  ctx.strokeStyle = '#261710';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(43 + lSway * 0.4, -84, 12, 16, 4);
  ctx.fill();
  ctx.stroke();
  const lGlow = ctx.createRadialGradient(49 + lSway * 0.4, -76, 1, 49 + lSway * 0.4, -76, 26);
  lGlow.addColorStop(0, 'rgba(254, 240, 138, 0.55)');
  lGlow.addColorStop(1, 'rgba(254, 240, 138, 0)');
  ctx.fillStyle = lGlow;
  ctx.beginPath();
  ctx.arc(49 + lSway * 0.4, -76, 26, 0, Math.PI * 2);
  ctx.fill();

  // Floating sign label above stall (crisp "[E] Лавка" prompt when nearby)
  const floatY = -146 + Math.sin(time * 4.2) * 3.5;
  ctx.font = '800 13px Rubik, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const label = isNearby ? '[E] Лавка' : 'Лавка';
  const tw = ctx.measureText(label).width;
  const bw = tw + 22;
  ctx.fillStyle = isNearby ? '#fef08a' : 'rgba(45, 31, 24, 0.85)';
  ctx.strokeStyle = isNearby ? '#2d1f18' : 'rgba(255, 250, 240, 0.65)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-bw / 2, floatY - 12, bw, 24, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = isNearby ? '#2d1f18' : '#fef9c3';
  ctx.fillText(label, 0, floatY + 0.5);

  ctx.restore();
}

export function drawRiverPool(
  ctx: CanvasRenderingContext2D,
  river: RiverPool,
  time: number
): void {
  ctx.save();

  // Subtle emerald-cyan surface mist glow above river
  const mist = ctx.createLinearGradient(0, river.y - 34, 0, river.y + 12);
  mist.addColorStop(0, 'rgba(94, 234, 212, 0)');
  mist.addColorStop(1, 'rgba(94, 234, 212, 0.28)');
  ctx.fillStyle = mist;
  ctx.fillRect(river.x, river.y - 34, river.w, 46);

  // Deep flowing water body gradient
  const grad = ctx.createLinearGradient(0, river.y, 0, river.y + river.h);
  grad.addColorStop(0, '#14b8a6');
  grad.addColorStop(0.28, '#0f766e');
  grad.addColorStop(0.75, '#0b3f47');
  grad.addColorStop(1, '#062026');
  ctx.fillStyle = grad;

  // Animated wavy surface crest path
  ctx.beginPath();
  ctx.moveTo(river.x, river.y + river.h);
  ctx.lineTo(river.x, river.y + 6);
  const step = 22;
  for (let x = 0; x <= river.w; x += step) {
    const wave =
      Math.sin((x + time * 85) * 0.045) * 4.2 +
      Math.cos((x - time * 55) * 0.085) * 2.1;
    ctx.lineTo(river.x + x, river.y + wave);
  }
  ctx.lineTo(river.x + river.w, river.y + river.h);
  ctx.closePath();
  ctx.fill();

  // Shimmering white-aqua foam ribbon along the surface
  ctx.strokeStyle = 'rgba(204, 251, 241, 0.85)';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  for (let x = 0; x <= river.w; x += step) {
    const wave =
      Math.sin((x + time * 85) * 0.045) * 4.2 +
      Math.cos((x - time * 55) * 0.085) * 2.1;
    if (x === 0) ctx.moveTo(river.x + x, river.y + wave);
    else ctx.lineTo(river.x + x, river.y + wave);
  }
  ctx.stroke();

  // Submerged flowing caustic ribbons & light streaks
  ctx.fillStyle = 'rgba(153, 246, 228, 0.28)';
  const streakCount = Math.max(5, Math.floor(river.w / 85));
  for (let i = 0; i < streakCount; i++) {
    const sx = river.x + (((i * 97 + time * (42 + (i % 3) * 14)) % (river.w - 30)) + 15);
    const sy = river.y + 18 + (i % 4) * 18;
    ctx.beginPath();
    ctx.ellipse(sx, sy, 24 + (i % 3) * 9, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Drifting enchanted lily pads with tiny pink lotus blossoms
  const padCount = Math.max(2, Math.floor(river.w / 240));
  for (let i = 0; i < padCount; i++) {
    const px = river.x + 70 + i * (river.w / padCount) + Math.sin(time * 0.9 + i * 2.1) * 12;
    const py = river.y + 3 + Math.sin(time * 2.2 + i) * 2;
    ctx.fillStyle = '#16a34a';
    ctx.strokeStyle = '#064e3b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(px, py, 17, 5, 0, 0.2, Math.PI * 2 - 0.2);
    ctx.lineTo(px, py);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Lotus flower on alternating pads
    if (i % 2 === 0) {
      ctx.fillStyle = '#fda4af';
      ctx.beginPath();
      ctx.ellipse(px - 4, py - 4, 4.5, 2.8, -0.3, 0, Math.PI * 2);
      ctx.ellipse(px + 4, py - 4, 4.5, 2.8, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(px, py - 4.5, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

export function drawPiranha(
  ctx: CanvasRenderingContext2D,
  p: PiranhaState,
  time: number
): void {
  // Draw bubbling surface warning telegraph while submerged & about to leap!
  if (p.phase === 'telegraph' && p.telegraphAlpha > 0.05) {
    ctx.save();
    ctx.translate(p.x, p.waterY);
    ctx.globalAlpha = p.telegraphAlpha;
    // Expanding aqua-white warning ring
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, 14 + (1 - p.telegraphAlpha) * 20, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Rising alert splash droplets
    ctx.fillStyle = '#fda4af';
    for (const dx of [-10, 0, 10]) {
      const dy = -6 - Math.abs(Math.sin(time * 18 + dx)) * 12 * p.telegraphAlpha;
      ctx.beginPath();
      ctx.arc(dx, dy, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (p.phase !== 'airborne') return;

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);

  const chomp = Math.abs(Math.sin(p.chompPhase)) * 0.34;
  const tailWag = Math.sin(p.chompPhase * 1.4) * 5;

  // Tail fin (vibrant crimson-coral)
  ctx.fillStyle = '#f43f5e';
  ctx.strokeStyle = '#240f17';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, 12);
  ctx.lineTo(-14 + tailWag * 0.6, 28);
  ctx.lineTo(0, 22);
  ctx.lineTo(14 + tailWag * 0.6, 28);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Spiny dorsal fin along back
  ctx.fillStyle = '#fb7185';
  ctx.beginPath();
  ctx.moveTo(-14, 4);
  ctx.lineTo(-22, -6);
  ctx.lineTo(-10, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Main chubby fish body with iridescent teal gradient & shimmering scale arcs
  const fGrad = ctx.createRadialGradient(-5, -6, 3, 0, 0, 22);
  fGrad.addColorStop(0, '#2dd4bf');
  fGrad.addColorStop(0.55, '#0f766e');
  fGrad.addColorStop(1, '#0b3f47');
  ctx.fillStyle = fGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, 17, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Delicate scale crescent texture on flank
  ctx.strokeStyle = 'rgba(153, 246, 228, 0.38)';
  ctx.lineWidth = 1.2;
  for (const [sx, sy] of [
    [-7, -2],
    [-2, 3],
    [-7, 8],
    [0, -6],
  ]) {
    ctx.beginPath();
    ctx.arc(sx, sy, 4, -0.6, Math.PI * 0.6);
    ctx.stroke();
  }

  // Bright crimson belly stripe
  ctx.fillStyle = '#e11d48';
  ctx.beginPath();
  ctx.ellipse(4, 2, 11, 16, 0.15, -Math.PI * 0.4, Math.PI * 0.55);
  ctx.closePath();
  ctx.fill();

  // Snapping toothy jaw at nose (pointing straight upward along negative Y!)
  ctx.fillStyle = '#4c0519';
  ctx.beginPath();
  ctx.moveTo(-10, -12);
  ctx.lineTo(10, -12);
  ctx.lineTo(6 + chomp * 8, -24);
  ctx.lineTo(-6 - chomp * 8, -24);
  ctx.closePath();
  ctx.fill();

  // Razor white fangs!
  ctx.fillStyle = '#ffffff';
  for (const tx of [-7, -2, 3, 7]) {
    ctx.beginPath();
    ctx.moveTo(tx - 2.2, -13);
    ctx.lineTo(tx, -21);
    ctx.lineTo(tx + 2.2, -13);
    ctx.closePath();
    ctx.fill();
  }

  // Fierce golden-white eye
  ctx.fillStyle = '#fef08a';
  ctx.strokeStyle = '#240f17';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(6, -6, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#240f17';
  ctx.beginPath();
  ctx.arc(7, -8, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Crisp glossy specular highlight dot
  ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.beginPath();
  ctx.ellipse(-6, -3, 3.2, 6.2, -0.35, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
