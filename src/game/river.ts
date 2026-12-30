import { rectsOverlap } from './physics';
import type { PiranhaConfig, PiranhaState, PlayerState, RiverPool } from './types';

export interface SplashEvent {
  x: number;
  y: number;
}

const TELEGRAPH_DURATION = 0.55;
const AIR_DURATION = 1.25;

export function createPiranhaStates(configs: PiranhaConfig[]): PiranhaState[] {
  return configs.map((cfg) => ({
    id: cfg.id,
    x: cfg.x,
    y: cfg.waterY + 42,
    w: 44,
    h: 34,
    vy: 0,
    waterY: cfg.waterY,
    jumpHeight: cfg.jumpHeight,
    cycleDuration: Math.max(2.2, cfg.cycleDuration),
    phaseOffset: cfg.phaseOffset,
    phase: 'submerged',
    telegraphAlpha: 0,
    angle: -Math.PI / 2,
    chompPhase: cfg.phaseOffset * 5,
  }));
}

/**
 * Deterministic jumping piranha simulation:
 * submerged -> surface ripple telegraph -> crisp parabolic jump arc -> splash dive.
 */
export function updatePiranhas(piranhas: PiranhaState[], worldTime: number): SplashEvent[] {
  const splashes: SplashEvent[] = [];

  for (const p of piranhas) {
    const prevPhase = p.phase;
    const raw = (worldTime + p.phaseOffset) % p.cycleDuration;
    const t = raw < 0 ? raw + p.cycleDuration : raw;
    const subEnd = Math.max(0.2, p.cycleDuration - TELEGRAPH_DURATION - AIR_DURATION);
    const teleEnd = subEnd + TELEGRAPH_DURATION;

    p.chompPhase = worldTime * 14 + p.phaseOffset;

    if (t < subEnd) {
      p.phase = 'submerged';
      p.telegraphAlpha = 0;
      p.y = p.waterY + 44;
      p.vy = 0;
      p.angle = -Math.PI / 2;
    } else if (t < teleEnd) {
      p.phase = 'telegraph';
      const u = (t - subEnd) / TELEGRAPH_DURATION;
      p.telegraphAlpha = Math.sin(u * Math.PI);
      p.y = p.waterY + 36;
      p.vy = 0;
      p.angle = -Math.PI / 2;
    } else {
      p.phase = 'airborne';
      p.telegraphAlpha = 0;
      const u = (t - teleEnd) / AIR_DURATION; // 0..1
      // Smooth parabolic leap peaking at u = 0.5
      const height = 4 * u * (1 - u) * p.jumpHeight;
      const deriv = 4 * (1 - 2 * u) * p.jumpHeight; // positive going up
      p.y = p.waterY - height - p.h * 0.35;
      p.vy = -deriv;
      // Rotate smoothly from straight-up on ascent to nose-down on dive
      p.angle = Math.max(-1.25, Math.min(1.25, (u - 0.5) * 2.5));
    }

    if (prevPhase !== 'airborne' && p.phase === 'airborne') {
      splashes.push({ x: p.x, y: p.waterY });
    } else if (prevPhase === 'airborne' && p.phase !== 'airborne') {
      splashes.push({ x: p.x, y: p.waterY });
    }
  }

  return splashes;
}

export function resolvePlayerRiverCollision(
  player: PlayerState,
  rivers: RiverPool[]
): boolean {
  const footY = player.y + player.h;
  const cx = player.x + player.w / 2;
  for (const r of rivers) {
    if (cx > r.x + 8 && cx < r.x + r.w - 8 && footY >= r.y + 18) {
      player.hp = Math.max(0, player.hp - 1);
      player.damageTaken += 1;
      player.combo = 0;
      player.invulnTimer = 1.3;
      player.hurtTimer = 0.25;
      player.hitFlashTimer = 0.25;
      player.mood = 'hurt';
      if (player.hp > 0) {
        player.x = player.lastCheckpointX;
        player.y = player.lastCheckpointY;
        player.vx = 0;
        player.vy = 0;
        player.grounded = false;
      }
      return true;
    }
  }
  return false;
}

export function resolvePlayerPiranhaCollision(
  player: PlayerState,
  piranhas: PiranhaState[]
): boolean {
  if (player.invulnTimer > 0) return false;
  const pCenterX = player.x + player.w / 2;

  for (const p of piranhas) {
    if (p.phase !== 'airborne') continue;
    // Only collide while visibly above the waterline
    if (p.y > p.waterY - 4) continue;
    const hitBox = {
      x: p.x - p.w * 0.36,
      y: p.y - p.h * 0.36,
      w: p.w * 0.72,
      h: p.h * 0.72,
    };
    if (rectsOverlap(player, hitBox)) {
      player.hp = Math.max(0, player.hp - 1);
      player.damageTaken += 1;
      player.combo = 0;
      player.invulnTimer = 1.25;
      player.hurtTimer = 0.26;
      player.hitFlashTimer = 0.22;
      player.mood = 'hurt';
      const pushDir = pCenterX < p.x ? -1 : 1;
      player.vx = pushDir * 240;
      player.vy = -360;
      player.grounded = false;
      return true;
    }
  }
  return false;
}
