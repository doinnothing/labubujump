import { PHYSICS, applyDamage, rectsOverlap, type Rect } from './physics';
import type { Block, BossConfig, BossState, DiamondProjectile, LavaPool, PlayerState } from './types';

export function createBossState(cfg: BossConfig): BossState {
  return {
    id: cfg.id,
    name: cfg.name,
    x: cfg.x,
    y: cfg.y,
    w: cfg.w,
    h: cfg.h,
    vx: 0,
    vy: 0,
    dir: -1,
    hp: cfg.maxHp,
    maxHp: cfg.maxHp,
    minX: cfg.minX,
    maxX: cfg.maxX,
    baseY: cfg.baseY,
    triggerX: cfg.triggerX,
    active: false,
    phase: 'dormant',
    phaseTimer: 0,
    cycleCount: 0,
    invulnTimer: 0,
    hitFlash: 0,
    walkCycle: 0,
    squashX: 1,
    squashY: 1,
    defeatTimer: 0,
    grounded: true,
    roaredOnTrigger: false,
  };
}

export interface DiamondShotSpec {
  offsetX: number;
  offsetY: number;
  vx: number;
  vy: number;
  color: 'cyan' | 'amethyst';
}

export interface BossStepEvents {
  roared: boolean;
  slammed: boolean;
  shotDiamonds: DiamondShotSpec[];
}

export function updateBoss(
  boss: BossState,
  playerCenterX: number,
  dt: number,
  options?: { isRanged?: boolean; playerCenterY?: number }
): BossStepEvents {
  const events: BossStepEvents = { roared: false, slammed: false, shotDiamonds: [] };
  const isRanged = Boolean(options?.isRanged);
  const targetY = options?.playerCenterY ?? boss.baseY + boss.h * 0.65;

  if (boss.hitFlash > 0) boss.hitFlash = Math.max(0, boss.hitFlash - dt);
  if (boss.invulnTimer > 0) boss.invulnTimer = Math.max(0, boss.invulnTimer - dt);

  // Smooth squash & stretch recovery
  const damp = 1 - Math.exp(-10 * dt);
  boss.squashX += (1 - boss.squashX) * damp;
  boss.squashY += (1 - boss.squashY) * damp;

  if (boss.phase === 'defeated') {
    if (boss.defeatTimer > 0) {
      boss.defeatTimer = Math.max(0, boss.defeatTimer - dt);
    }
    boss.vx *= Math.pow(0.05, dt);
    boss.vy += 1200 * dt;
    boss.y = Math.min(boss.baseY, boss.y + boss.vy * dt);
    return events;
  }

  // Trigger fight when player enters arena
  if (!boss.active) {
    boss.walkCycle += dt * 1.4;
    if (playerCenterX >= boss.triggerX) {
      boss.active = true;
      boss.phase = 'patrol';
      boss.phaseTimer = 1.6;
      boss.dir = playerCenterX < boss.x + boss.w / 2 ? -1 : 1;
      if (!boss.roaredOnTrigger) {
        boss.roaredOnTrigger = true;
        events.roared = true;
      }
    }
    return events;
  }

  const rage = Math.min(4.2, (boss.maxHp - boss.hp) * (4.2 / Math.max(4, boss.maxHp))); // smooth normalized rage 0..4.2
  const bossCenterX = boss.x + boss.w / 2;

  if (boss.phase === 'hurt') {
    boss.phaseTimer -= dt;
    boss.vx *= Math.pow(0.04, dt);
    boss.x = Math.max(boss.minX, Math.min(boss.maxX, boss.x + boss.vx * dt));
    if (boss.phaseTimer <= 0) {
      boss.phase = 'patrol';
      boss.phaseTimer = Math.max(0.85, 1.5 - rage * 0.16);
      boss.dir = playerCenterX < bossCenterX ? -1 : 1;
    }
    return events;
  }

  if (boss.phase === 'patrol') {
    const speed = 78 + rage * 16;
    boss.vx = boss.dir * speed;
    boss.x += boss.vx * dt;
    boss.walkCycle += dt * (5.8 + rage * 0.9);

    if (boss.x <= boss.minX) {
      boss.x = boss.minX;
      boss.dir = 1;
    } else if (boss.x >= boss.maxX) {
      boss.x = boss.maxX;
      boss.dir = -1;
    }

    boss.phaseTimer -= dt;
    if (boss.phaseTimer <= 0) {
      boss.phase = 'telegraph';
      boss.phaseTimer = Math.max(0.48, 0.72 - rage * 0.05);
      boss.vx = 0;
      boss.dir = playerCenterX < bossCenterX ? -1 : 1;
      boss.squashX = 1.18;
      boss.squashY = 0.84;
    }
  } else if (boss.phase === 'telegraph') {
    boss.phaseTimer -= dt;
    boss.squashX = 1.14 + Math.sin(boss.phaseTimer * 28) * 0.04;
    boss.squashY = 0.86 - Math.sin(boss.phaseTimer * 28) * 0.04;
    if (boss.phaseTimer <= 0) {
      boss.cycleCount += 1;
      if (isRanged && boss.cycleCount % 3 === 1) {
        // Ranged diamond shard volley aimed toward player, escalating as HP drops!
        const hpFrac = boss.hp / Math.max(1, boss.maxHp);
        const speed = 345 + rage * 28;
        const originX = boss.x + boss.w / 2 + boss.dir * 26;
        const originY = boss.y + boss.h * 0.48;
        const dx = playerCenterX - originX;
        const dy = targetY - originY;
        const baseAngle = Math.atan2(dy, dx);

        const spreadOffsets =
          hpFrac <= 0.375
            ? [-0.32, -0.11, 0.11, 0.32]
            : hpFrac <= 0.625
              ? [-0.26, 0, 0.26]
              : [-0.14, 0.14];

        spreadOffsets.forEach((off, idx) => {
          const ang = baseAngle + off;
          events.shotDiamonds.push({
            offsetX: boss.dir * 26,
            offsetY: boss.h * 0.48,
            vx: Math.cos(ang) * speed,
            vy: Math.sin(ang) * speed,
            color: idx % 2 === 0 ? 'cyan' : 'amethyst',
          });
        });

        boss.phase = 'patrol';
        boss.phaseTimer = Math.max(0.85, 1.45 - rage * 0.14);
        boss.vx = -boss.dir * 45;
        boss.squashX = 1.22;
        boss.squashY = 0.8;
        events.roared = true;
      } else if (boss.cycleCount % 2 === 0) {
        boss.phase = 'hop';
        boss.vy = -515;
        boss.vx = boss.dir * (165 + rage * 18);
        boss.grounded = false;
        boss.squashX = 0.84;
        boss.squashY = 1.18;
        events.roared = true;
      } else {
        boss.phase = 'charge';
        boss.phaseTimer = 1.15;
        boss.vx = boss.dir * (225 + rage * 22);
        boss.squashX = 1.16;
        boss.squashY = 0.88;
        events.roared = true;
      }
    }
  } else if (boss.phase === 'charge') {
    boss.x += boss.vx * dt;
    boss.walkCycle += dt * (11.5 + rage * 1.1);
    boss.phaseTimer -= dt;

    if (boss.x <= boss.minX) {
      boss.x = boss.minX;
      boss.dir = 1;
      boss.vx = 0;
      boss.phase = 'patrol';
      boss.phaseTimer = Math.max(1.0, 1.8 - rage * 0.16);
      boss.squashX = 1.2;
      boss.squashY = 0.82;
      events.slammed = true;
    } else if (boss.x >= boss.maxX) {
      boss.x = boss.maxX;
      boss.dir = -1;
      boss.vx = 0;
      boss.phase = 'patrol';
      boss.phaseTimer = Math.max(1.0, 1.8 - rage * 0.16);
      boss.squashX = 1.2;
      boss.squashY = 0.82;
      events.slammed = true;
    } else if (boss.phaseTimer <= 0) {
      boss.phase = 'patrol';
      boss.phaseTimer = Math.max(1.0, 1.75 - rage * 0.15);
    }
  } else if (boss.phase === 'hop') {
    // Clumsy heavy arc — never flies!
    boss.vy += 1280 * dt;
    boss.x += boss.vx * dt;
    boss.y += boss.vy * dt;

    if (boss.x <= boss.minX) {
      boss.x = boss.minX;
      boss.vx = Math.abs(boss.vx) * 0.5;
      boss.dir = 1;
    } else if (boss.x >= boss.maxX) {
      boss.x = boss.maxX;
      boss.vx = -Math.abs(boss.vx) * 0.5;
      boss.dir = -1;
    }

    if (boss.y >= boss.baseY) {
      boss.y = boss.baseY;
      boss.vy = 0;
      boss.vx = 0;
      boss.grounded = true;
      boss.squashX = 1.28;
      boss.squashY = 0.74;
      boss.phase = 'patrol';
      boss.phaseTimer = Math.max(1.0, 1.8 - rage * 0.16);
      events.slammed = true;
      if (isRanged) {
        // Heavy boulder slam kicks up 2 low dodgable diamond shards left & right!
        const shockSpeed = 305 + rage * 22;
        events.shotDiamonds.push(
          { offsetX: -24, offsetY: boss.h - 26, vx: -shockSpeed, vy: -18, color: 'amethyst' },
          { offsetX: 24, offsetY: boss.h - 26, vx: shockSpeed, vy: -18, color: 'amethyst' }
        );
      }
    }
  }

  return events;
}

export type BossCollisionResult = 'none' | 'stomped' | 'defeated' | 'hurt';

export function resolvePlayerBossCollision(
  player: PlayerState,
  boss: BossState,
  blocks: Block[],
  prevBottom: number
): BossCollisionResult {
  if (!boss.active || boss.phase === 'defeated') return 'none';

  // Generous inset hurtbox so grazing the dragon's snout/tail edge feels fair
  const hit: Rect = {
    x: boss.x + 12,
    y: boss.y + 10,
    w: boss.w - 24,
    h: boss.h - 14,
  };
  if (!rectsOverlap(player, hit)) return 'none';

  // Protect player standing on top of elevated stone arena ledges
  const pBottom = player.y + player.h;
  for (const b of blocks) {
    if (b.kind === 'bounce') continue;
    const bRight = b.x + b.w;
    const overlapX = player.x + player.w > b.x + 2 && player.x < bRight - 2;
    const bossOverlapX = boss.x + boss.w > b.x + 4 && boss.x < bRight - 4;
    if ((prevBottom <= b.y + 8 || pBottom <= b.y + 10) && boss.y + boss.h / 2 >= b.y + 4 && overlapX && bossOverlapX) {
      return 'none';
    }
  }

  const stompZoneY = boss.y + boss.h * 0.56;
  const isStomp =
    prevBottom <= stompZoneY + 14 &&
    (player.vy >= -30 || player.grounded) &&
    pBottom <= boss.y + boss.h * 0.78;

  if (isStomp) {
    if (boss.invulnTimer > 0) {
      // Safe bounce off even while boss flashes invulnerable
      player.vy = -560;
      player.doubleJumpReady = true;
      return 'none';
    }

    boss.hp = Math.max(0, boss.hp - 1);
    boss.hitFlash = 0.22;
    boss.invulnTimer = 1.05;
    boss.squashX = 1.32;
    boss.squashY = 0.68;

    player.vy = -640;
    player.grounded = false;
    player.doubleJumpReady = true;
    player.scaleX = 1.24;
    player.scaleY = 0.76;
    player.stomps += 1;
    player.score += 350;

    if (boss.hp <= 0) {
      boss.phase = 'defeated';
      boss.defeatTimer = 1.25;
      boss.vy = -260;
      boss.vx = -boss.dir * 80;
      player.score += 1500;
      player.mood = 'victory';
      return 'defeated';
    }

    boss.phase = 'hurt';
    boss.phaseTimer = 0.55;
    boss.vx = (boss.x + boss.w / 2 > player.x + player.w / 2 ? 1 : -1) * 140;
    return 'stomped';
  }

  if (player.invulnTimer <= 0 && boss.invulnTimer <= 0) {
    const knockDir = boss.x + boss.w / 2 > player.x + player.w / 2 ? -1 : 1;
    applyDamage(player, knockDir);
    return 'hurt';
  }

  return 'none';
}

export function resolvePlayerLavaCollision(
  player: PlayerState,
  lavaPools: LavaPool[]
): boolean {
  const feetRect: Rect = {
    x: player.x + 6,
    y: player.y + 12,
    w: player.w - 12,
    h: player.h - 14,
  };
  for (const lava of lavaPools) {
    if (rectsOverlap(feetRect, lava)) {
      player.hp = Math.max(0, player.hp - 1);
      player.damageTaken += 1;
      player.combo = 0;
      if (player.hp > 0) {
        player.x = player.lastCheckpointX;
        player.y = player.lastCheckpointY;
        player.vx = 0;
        player.vy = 0;
        player.invulnTimer = PHYSICS.invulnDuration;
        player.hurtTimer = 0.22;
        player.doubleJumpReady = true;
      }
      return true;
    }
  }
  return false;
}

export function updateDiamondProjectiles(
  projectiles: DiamondProjectile[],
  minX: number,
  maxX: number,
  floorY: number,
  dt: number
): void {
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.angle += p.spin * dt;
    p.life -= dt;
    if (
      p.life <= 0 ||
      p.x + p.w < minX - 160 ||
      p.x > maxX + 160 ||
      p.y > floorY + 24 ||
      p.y < -120
    ) {
      projectiles.splice(i, 1);
    }
  }
}

export function resolvePlayerDiamondCollision(
  player: PlayerState,
  projectiles: DiamondProjectile[]
): DiamondProjectile | null {
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    // Slightly forgiving inset hitbox for crisp dodging
    const hitRect: Rect = {
      x: p.x + 5,
      y: p.y + 5,
      w: Math.max(8, p.w - 10),
      h: Math.max(8, p.h - 10),
    };
    if (!rectsOverlap(player, hitRect)) continue;
    projectiles.splice(i, 1);
    if (player.invulnTimer <= 0) {
      const knockDir = p.vx >= 0 ? 1 : -1;
      applyDamage(player, knockDir);
      return p;
    }
  }
  return null;
}

