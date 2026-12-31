import type {
  Block,
  Coin,
  Enemy,
  FlagGoal,
  HeartPickup,
  InputState,
  LabubuStats,
  MovingPlatform,
  PlayerState,
  RewardDrop,
} from './types';

export const PHYSICS = {
  gravity: 1580,
  fallGravityMult: 1.24,
  maxFallSpeed: 860,
  baseRunSpeed: 315,
  groundAccel: 2400,
  groundDecel: 2200,
  airAccel: 1650,
  airDecel: 720,
  baseJumpVel: -620,
  doubleJumpVel: -545,
  bounceVel: -1050,
  stompBounceVel: -475,
  jumpCutMult: 0.48,
  coyoteDuration: 0.11,
  jumpBufferDuration: 0.12,
  dashSpeed: 575,
  dashDuration: 0.15,
  dashCooldown: 0.85,
  dashBufferDuration: 0.1,
  wallSlideSpeed: 165,
  wallJumpVx: 330,
  wallJumpVy: -575,
  playerW: 36,
  playerH: 56,
  invulnDuration: 1.25,
  hurtDuration: 0.28,
  comboWindow: 2.2,
  pitKillOffset: 180,
} as const;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface StepEvents {
  jumped: boolean;
  doubleJumped: boolean;
  wallJumped: boolean;
  landed: boolean;
  landSpeed: number;
  dashed: boolean;
  bounced: boolean;
  crateHit: Block | null;
  coinsCollected: number;
  collectedCoinIds?: string[];
  enemyStomped: Enemy | null;
  playerHurt: boolean;
  fellInPit: boolean;
  checkpointActivated: boolean;
  reachedGoal: boolean;
}

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/**
 * Floating horizontal ledge platforms (brick/stone slabs wider than a single tile
 * and <= 44px thick, or explicitly marked `oneWay: true`) let the player jump UP
 * through from below without bonking or hitting side walls, while staying solid
 * from above. Solid crates, pipes, 48x48 brick blocks, staircases, and ground stay
 * solid on all sides. Monsters/enemies remain blocked by ALL solid blocks.
 */
export function isOneWayPlatform(b: Block): boolean {
  if (b.oneWay === true) return true;
  if (b.oneWay === false) return false;
  return (b.kind === 'brick' || b.kind === 'stone') && b.w >= 90 && b.h <= 44;
}

export function estimateJumpMetrics(stats: LabubuStats): { apexHeight: number; singleGapReach: number } {
  const g = PHYSICS.gravity * stats.gravityMult;
  const v = Math.abs(PHYSICS.baseJumpVel * stats.jumpMult);
  const apexHeight = (v * v) / (2 * g);
  const airTime = (2 * v) / g;
  const singleGapReach = PHYSICS.baseRunSpeed * stats.speedMult * airTime;
  return { apexHeight, singleGapReach };
}

export function createInitialPlayer(spawnX: number, spawnY: number, startingHp = 3): PlayerState {
  return {
    x: spawnX,
    y: spawnY,
    w: PHYSICS.playerW,
    h: PHYSICS.playerH,
    vx: 0,
    vy: 0,
    facing: 1,
    grounded: false,
    onWall: 0,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    doubleJumpReady: true,
    dashTimer: 0,
    dashCooldown: 0,
    dashBufferTimer: 0,
    invulnTimer: 0,
    hurtTimer: 0,
    hitFlashTimer: 0,
    scaleX: 1,
    scaleY: 1,
    runCycle: 0,
    earLag: 0,
    medalSwing: 0,
    blinkTimer: 2.6,
    mood: 'idle',
    hp: startingHp,
    maxHp: startingHp,
    coins: 0,
    gold: 0,
    upgrades: {
      extra_heart: 0,
      speed_boots: 0,
      jump_spring: 0,
      dash_charm: 0,
    },
    score: 0,
    combo: 0,
    comboTimer: 0,
    stomps: 0,
    damageTaken: 0,
    standingPlatformId: null,
    lastCheckpointX: spawnX,
    lastCheckpointY: spawnY,
    checkpointReached: false,
  };
}

export function updateMovingPlatforms(platforms: MovingPlatform[], time: number, dt: number): void {
  for (const p of platforms) {
    const prevX = p.x;
    const prevY = p.y;
    const offset = Math.sin(time * p.speed + p.phase);
    p.x = p.baseX + offset * p.rangeX;
    p.y = p.baseY + offset * p.rangeY;
    if (dt > 0) {
      p.vx = (p.x - prevX) / dt;
      p.vy = (p.y - prevY) / dt;
    } else {
      p.vx = 0;
      p.vy = 0;
    }
  }
}

export function updateEnemies(enemies: Enemy[], dt: number, time: number): void {
  for (const e of enemies) {
    if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);

    if (!e.alive) {
      if (e.koTimer > 0) {
        e.koTimer = Math.max(0, e.koTimer - dt);
        e.koVy += 1100 * dt;
        e.y += e.koVy * dt;
      }
      continue;
    }

    if (e.kind === 'roller') {
      // Policy 1: Steady ground patrol with edge flip
      const speed = 78;
      e.vx = e.dir * speed;
      e.x += e.vx * dt;
      if (e.x <= e.minX) {
        e.x = e.minX;
        e.dir = 1;
      } else if (e.x + e.w >= e.maxX + e.w) {
        e.x = e.maxX;
        e.dir = -1;
      }
      e.phase += dt * 7;
    } else if (e.kind === 'hopper') {
      // Policy 2: Periodic crouch telegraph -> vertical hop & horizontal drift
      e.phase += dt;
      if (e.grounded) {
        e.vx = 0;
        const cycle = e.phase % 2.1;
        if (cycle > 1.55) {
          e.telegraphTimer = Math.min(1, (cycle - 1.55) / 0.45);
        } else {
          e.telegraphTimer = 0;
        }
        if (cycle >= 2.0) {
          e.grounded = false;
          e.vy = -445;
          e.vx = e.dir * 82;
          e.telegraphTimer = 0;
        }
      } else {
        e.vy += 1260 * dt;
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        if (e.x <= e.minX) {
          e.x = e.minX;
          e.dir = 1;
          e.vx = Math.abs(e.vx);
        } else if (e.x >= e.maxX) {
          e.x = e.maxX;
          e.dir = -1;
          e.vx = -Math.abs(e.vx);
        }
        if (e.y >= e.baseY) {
          e.y = e.baseY;
          e.vy = 0;
          e.grounded = true;
          e.dir = e.dir === 1 ? -1 : 1;
        }
      }
    } else if (e.kind === 'wasp') {
      // Policy 3: Hovering sine-wave aerial patrol
      const speed = 92;
      e.vx = e.dir * speed;
      e.x += e.vx * dt;
      if (e.x <= e.minX) {
        e.x = e.minX;
        e.dir = 1;
      } else if (e.x >= e.maxX) {
        e.x = e.maxX;
        e.dir = -1;
      }
      e.y = e.baseY + Math.sin(time * 3.1 + e.phase) * 28;
    } else if (e.kind === 'shroom') {
      // Forest Mob 1: Steady glowing mushroom patrol
      const speed = 64;
      e.vx = e.dir * speed;
      e.x += e.vx * dt;
      if (e.x <= e.minX) {
        e.x = e.minX;
        e.dir = 1;
      } else if (e.x >= e.maxX) {
        e.x = e.maxX;
        e.dir = -1;
      }
      e.phase += dt * 6.4;
    } else if (e.kind === 'wisp') {
      // Forest Mob 2: Ethereal figure-8 spirit drift
      const speed = 78;
      e.vx = e.dir * speed;
      e.x += e.vx * dt;
      if (e.x <= e.minX) {
        e.x = e.minX;
        e.dir = 1;
      } else if (e.x >= e.maxX) {
        e.x = e.maxX;
        e.dir = -1;
      }
      e.y = e.baseY + Math.sin(time * 2.5 + e.phase) * 32;
    } else if (e.kind === 'beetle') {
      // Forest Mob 3: Armored beetle that marches & does periodic mini-hops
      if (e.grounded) {
        const speed = 72;
        e.vx = e.dir * speed;
        e.x += e.vx * dt;
        e.phase += dt * 7;
        if (e.x <= e.minX) {
          e.x = e.minX;
          e.dir = 1;
        } else if (e.x >= e.maxX) {
          e.x = e.maxX;
          e.dir = -1;
        }
        const cycle = (e.phase * 0.16) % 2.4;
        if (cycle > 1.95) {
          e.telegraphTimer = Math.min(1, (cycle - 1.95) / 0.4);
        } else {
          e.telegraphTimer = 0;
        }
        if (cycle >= 2.34) {
          e.grounded = false;
          e.vy = -310;
          e.telegraphTimer = 0;
        }
      } else {
        e.vy += 1180 * dt;
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        if (e.x <= e.minX) {
          e.x = e.minX;
          e.dir = 1;
          e.vx = Math.abs(e.vx);
        } else if (e.x >= e.maxX) {
          e.x = e.maxX;
          e.dir = -1;
          e.vx = -Math.abs(e.vx);
        }
        if (e.y >= e.baseY) {
          e.y = e.baseY;
          e.vy = 0;
          e.grounded = true;
        }
      }
    } else if (e.kind === 'bat') {
      // Mine Mob 1: Fast swooping cave bat patrol
      const speed = 132;
      e.vx = e.dir * speed;
      e.x += e.vx * dt;
      if (e.x <= e.minX) {
        e.x = e.minX;
        e.dir = 1;
      } else if (e.x >= e.maxX) {
        e.x = e.maxX;
        e.dir = -1;
      }
      e.y = e.baseY + Math.sin(time * 4.4 + e.phase) * 44;
    } else if (e.kind === 'crystal_slime') {
      // Mine Mob 2: Brisk bouncing crystal slime patrol
      const speed = 92;
      e.vx = e.dir * speed;
      e.x += e.vx * dt;
      if (e.x <= e.minX) {
        e.x = e.minX;
        e.dir = 1;
      } else if (e.x >= e.maxX) {
        e.x = e.maxX;
        e.dir = -1;
      }
      e.phase += dt * 8.6;
    } else if (e.kind === 'ore_beetle') {
      // Mine Mob 3: Aggressive armored basalt ore beetle with frequent hops
      if (e.grounded) {
        const speed = 104;
        e.vx = e.dir * speed;
        e.x += e.vx * dt;
        e.phase += dt * 8.4;
        if (e.x <= e.minX) {
          e.x = e.minX;
          e.dir = 1;
        } else if (e.x >= e.maxX) {
          e.x = e.maxX;
          e.dir = -1;
        }
        const cycle = (e.phase * 0.19) % 1.9;
        if (cycle > 1.48) {
          e.telegraphTimer = Math.min(1, (cycle - 1.48) / 0.36);
        } else {
          e.telegraphTimer = 0;
        }
        if (cycle >= 1.84) {
          e.grounded = false;
          e.vy = -375;
          e.telegraphTimer = 0;
        }
      } else {
        e.vy += 1200 * dt;
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        if (e.x <= e.minX) {
          e.x = e.minX;
          e.dir = 1;
          e.vx = Math.abs(e.vx);
        } else if (e.x >= e.maxX) {
          e.x = e.maxX;
          e.dir = -1;
          e.vx = -Math.abs(e.vx);
        }
        if (e.y >= e.baseY) {
          e.y = e.baseY;
          e.vy = 0;
          e.grounded = true;
        }
      }
    } else if (e.kind === 'gummy_bear') {
      // Candy Mob 1: Plump, gentle waddling jelly bear patrol (easy speed)
      const speed = 56;
      e.vx = e.dir * speed;
      e.x += e.vx * dt;
      if (e.x <= e.minX) {
        e.x = e.minX;
        e.dir = 1;
      } else if (e.x >= e.maxX) {
        e.x = e.maxX;
        e.dir = -1;
      }
      e.phase += dt * 5.8;
    } else if (e.kind === 'candy_puff') {
      // Candy Mob 2: Fluffy floating cotton-candy cloud drifting on a calm sine wave
      const speed = 62;
      e.vx = e.dir * speed;
      e.x += e.vx * dt;
      if (e.x <= e.minX) {
        e.x = e.minX;
        e.dir = 1;
      } else if (e.x >= e.maxX) {
        e.x = e.maxX;
        e.dir = -1;
      }
      e.y = e.baseY + Math.sin(time * 2.3 + e.phase) * 22;
    } else if (e.kind === 'lollipop_hopper') {
      // Candy Mob 3: Cheerful swirling lollipop that telegraphs and does gentle hops
      e.phase += dt;
      if (e.grounded) {
        e.vx = 0;
        const cycle = e.phase % 2.4;
        if (cycle > 1.8) {
          e.telegraphTimer = Math.min(1, (cycle - 1.8) / 0.5);
        } else {
          e.telegraphTimer = 0;
        }
        if (cycle >= 2.3) {
          e.grounded = false;
          e.vy = -355;
          e.vx = e.dir * 66;
          e.telegraphTimer = 0;
        }
      } else {
        e.vy += 1160 * dt;
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        if (e.x <= e.minX) {
          e.x = e.minX;
          e.dir = 1;
          e.vx = Math.abs(e.vx);
        } else if (e.x >= e.maxX) {
          e.x = e.maxX;
          e.dir = -1;
          e.vx = -Math.abs(e.vx);
        }
        if (e.y >= e.baseY) {
          e.y = e.baseY;
          e.vy = 0;
          e.grounded = true;
          e.dir = e.dir === 1 ? -1 : 1;
        }
      }
    } else if (e.kind === 'dark_gummy_bear') {
      // Storm Mob 1: Aggressive fast shadow-berry gummy bear patrol
      const speed = 114;
      e.vx = e.dir * speed;
      e.x += e.vx * dt;
      if (e.x <= e.minX) {
        e.x = e.minX;
        e.dir = 1;
      } else if (e.x >= e.maxX) {
        e.x = e.maxX;
        e.dir = -1;
      }
      e.phase += dt * 10.5;
    } else if (e.kind === 'storm_puff') {
      // Storm Mob 2: Crackling dark thundercloud puff swooping faster on a wide sine wave
      const speed = 122;
      e.vx = e.dir * speed;
      e.x += e.vx * dt;
      if (e.x <= e.minX) {
        e.x = e.minX;
        e.dir = 1;
      } else if (e.x >= e.maxX) {
        e.x = e.maxX;
        e.dir = -1;
      }
      e.y = e.baseY + Math.sin(time * 3.8 + e.phase) * 30;
    } else if (e.kind === 'licorice_hopper') {
      // Storm Mob 3: Fierce black-licorice hopper with rapid telegraph and tall lunging leap
      e.phase += dt;
      if (e.grounded) {
        e.vx = 0;
        const cycle = e.phase % 1.45;
        if (cycle > 1.0) {
          e.telegraphTimer = Math.min(1, (cycle - 1.0) / 0.38);
        } else {
          e.telegraphTimer = 0;
        }
        if (cycle >= 1.38) {
          e.grounded = false;
          e.vy = -445;
          e.vx = e.dir * 132;
          e.telegraphTimer = 0;
        }
      } else {
        e.vy += 1240 * dt;
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        if (e.x <= e.minX) {
          e.x = e.minX;
          e.dir = 1;
          e.vx = Math.abs(e.vx);
        } else if (e.x >= e.maxX) {
          e.x = e.maxX;
          e.dir = -1;
          e.vx = -Math.abs(e.vx);
        }
        if (e.y >= e.baseY) {
          e.y = e.baseY;
          e.vy = 0;
          e.grounded = true;
          e.dir = e.dir === 1 ? -1 : 1;
        }
      }
    } else if (e.kind === 'garden_beetle') {
      // Paradise Mob 1: Calm gilded-emerald scarab gliding along marble terraces
      const speed = 74;
      e.vx = e.dir * speed;
      e.x += e.vx * dt;
      if (e.x <= e.minX) {
        e.x = e.minX;
        e.dir = 1;
      } else if (e.x >= e.maxX) {
        e.x = e.maxX;
        e.dir = -1;
      }
      e.phase += dt * 7.2;
    } else if (e.kind === 'cherub_puff') {
      // Paradise Mob 2: Winged golden cloud spirit floating softly along a graceful sine wave
      const speed = 76;
      e.vx = e.dir * speed;
      e.x += e.vx * dt;
      if (e.x <= e.minX) {
        e.x = e.minX;
        e.dir = 1;
      } else if (e.x >= e.maxX) {
        e.x = e.maxX;
        e.dir = -1;
      }
      e.y = e.baseY + Math.sin(time * 2.5 + e.phase) * 20;
    } else if (e.kind === 'lotus_hopper') {
      // Paradise Mob 3: Blooming lotus bud hopper with gentle glowing telegraph and medium leap
      e.phase += dt;
      if (e.grounded) {
        e.vx = 0;
        const cycle = e.phase % 2.05;
        if (cycle > 1.48) {
          e.telegraphTimer = Math.min(1, (cycle - 1.48) / 0.5);
        } else {
          e.telegraphTimer = 0;
        }
        if (cycle >= 1.98) {
          e.grounded = false;
          e.vy = -380;
          e.vx = e.dir * 88;
          e.telegraphTimer = 0;
        }
      } else {
        e.vy += 1120 * dt;
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        if (e.x <= e.minX) {
          e.x = e.minX;
          e.dir = 1;
          e.vx = Math.abs(e.vx);
        } else if (e.x >= e.maxX) {
          e.x = e.maxX;
          e.dir = -1;
          e.vx = -Math.abs(e.vx);
        }
        if (e.y >= e.baseY) {
          e.y = e.baseY;
          e.vy = 0;
          e.grounded = true;
          e.dir = e.dir === 1 ? -1 : 1;
        }
      }
    }
  }
}

export function stepPlayer(
  player: PlayerState,
  input: InputState,
  stats: LabubuStats,
  blocks: Block[],
  platforms: MovingPlatform[],
  coins: Coin[],
  enemies: Enemy[],
  checkpoint: { x: number; y: number; activated: boolean },
  goal: FlagGoal,
  worldWidth: number,
  worldHeight: number,
  dt: number
): StepEvents {
  const events: StepEvents = {
    jumped: false,
    doubleJumped: false,
    wallJumped: false,
    landed: false,
    landSpeed: 0,
    dashed: false,
    bounced: false,
    crateHit: null,
    coinsCollected: 0,
    collectedCoinIds: [],
    enemyStomped: null,
    playerHurt: false,
    fellInPit: false,
    checkpointActivated: false,
    reachedGoal: false,
  };

  // Timers
  if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);
  if (player.hurtTimer > 0) player.hurtTimer = Math.max(0, player.hurtTimer - dt);
  if (player.hitFlashTimer > 0) player.hitFlashTimer = Math.max(0, player.hitFlashTimer - dt);
  if (player.dashCooldown > 0) player.dashCooldown = Math.max(0, player.dashCooldown - dt);
  if (player.comboTimer > 0) {
    player.comboTimer = Math.max(0, player.comboTimer - dt);
    if (player.comboTimer === 0) player.combo = 0;
  }

  // Edge-triggered buffers
  if (input.jumpJustPressed) {
    player.jumpBufferTimer = PHYSICS.jumpBufferDuration;
  } else if (player.jumpBufferTimer > 0) {
    player.jumpBufferTimer = Math.max(0, player.jumpBufferTimer - dt);
  }

  if (input.dashJustPressed) {
    player.dashBufferTimer = PHYSICS.dashBufferDuration;
  } else if (player.dashBufferTimer > 0) {
    player.dashBufferTimer = Math.max(0, player.dashBufferTimer - dt);
  }

  // Ride moving platform if standing on it
  if (player.grounded && player.standingPlatformId) {
    const plat = platforms.find((p) => p.id === player.standingPlatformId);
    if (plat) {
      player.x += plat.vx * dt;
      player.y = plat.y - player.h;
    }
  }

  const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (moveDir !== 0 && player.hurtTimer <= 0 && player.dashTimer <= 0) {
    player.facing = moveDir as 1 | -1;
  }

  // Dash initiation
  if (
    player.dashBufferTimer > 0 &&
    player.dashCooldown <= 0 &&
    player.hurtTimer <= 0
  ) {
    player.dashTimer = PHYSICS.dashDuration;
    player.dashCooldown = PHYSICS.dashCooldown * (player.upgrades.dash_charm > 0 ? 0.7 : 1);
    player.dashBufferTimer = 0;
    player.vx = player.facing * PHYSICS.dashSpeed * stats.dashMult;
    player.vy = Math.min(player.vy, 0) * 0.25;
    player.scaleX = 1.24;
    player.scaleY = 0.8;
    events.dashed = true;
  }

  if (player.dashTimer > 0) {
    player.dashTimer = Math.max(0, player.dashTimer - dt);
    player.vx = player.facing * PHYSICS.dashSpeed * stats.dashMult;
    player.vy = 0;
  } else {
    // Horizontal acceleration & deceleration
    const maxSpeed = PHYSICS.baseRunSpeed * stats.speedMult;
    const accel = player.grounded
      ? PHYSICS.groundAccel
      : PHYSICS.airAccel * stats.airControlMult;
    const decel = player.grounded
      ? PHYSICS.groundDecel
      : PHYSICS.airDecel * stats.airControlMult;

    if (player.hurtTimer <= 0) {
      if (moveDir !== 0) {
        const target = moveDir * maxSpeed;
        const delta = target - player.vx;
        const step = Math.sign(delta) * Math.min(Math.abs(delta), accel * dt);
        player.vx += step;
      } else {
        const step = Math.min(Math.abs(player.vx), decel * dt);
        player.vx -= Math.sign(player.vx) * step;
      }
    }

    // Coyote timer
    if (player.grounded) {
      player.coyoteTimer = PHYSICS.coyoteDuration;
      player.doubleJumpReady = true;
    } else if (player.coyoteTimer > 0) {
      player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
    }

    // Jump / Wall-jump / Double-jump
    if (player.jumpBufferTimer > 0 && player.hurtTimer <= 0) {
      if (player.coyoteTimer > 0) {
        player.vy = PHYSICS.baseJumpVel * stats.jumpMult;
        player.grounded = false;
        player.coyoteTimer = 0;
        player.jumpBufferTimer = 0;
        player.standingPlatformId = null;
        player.scaleX = 0.82;
        player.scaleY = 1.22;
        events.jumped = true;
      } else if (player.onWall !== 0) {
        player.vx = -player.onWall * PHYSICS.wallJumpVx * stats.speedMult;
        player.vy = PHYSICS.wallJumpVy * stats.jumpMult;
        player.facing = (-player.onWall) as 1 | -1;
        player.jumpBufferTimer = 0;
        player.doubleJumpReady = true;
        player.scaleX = 0.82;
        player.scaleY = 1.2;
        events.wallJumped = true;
      } else if (player.doubleJumpReady) {
        player.vy = PHYSICS.doubleJumpVel * stats.jumpMult;
        player.doubleJumpReady = false;
        player.jumpBufferTimer = 0;
        player.scaleX = 0.84;
        player.scaleY = 1.18;
        events.doubleJumped = true;
      }
    }

    // Variable jump height cut on early release
    if (!input.jumpHeld && player.vy < -180) {
      player.vy *= Math.pow(PHYSICS.jumpCutMult, dt * 16);
    }

    // Gravity
    const gravMult = player.vy > 0 ? PHYSICS.fallGravityMult : 1.0;
    player.vy += PHYSICS.gravity * stats.gravityMult * gravMult * dt;
    if (player.onWall !== 0 && !player.grounded && player.vy > PHYSICS.wallSlideSpeed) {
      player.vy = PHYSICS.wallSlideSpeed;
    } else if (player.vy > PHYSICS.maxFallSpeed) {
      player.vy = PHYSICS.maxFallSpeed;
    }
  }

  // Horizontal move & collision against solid blocks
  player.x += player.vx * dt;
  player.onWall = 0;

  if (player.x < 8) {
    player.x = 8;
    if (player.vx < 0) player.vx = 0;
  }
  if (player.x + player.w > worldWidth - 8) {
    player.x = worldWidth - 8 - player.w;
    if (player.vx > 0) player.vx = 0;
  }

  for (const b of blocks) {
    if (b.kind === 'bounce' || isOneWayPlatform(b)) continue;
    if (rectsOverlap(player, b)) {
      if (player.vx > 0) {
        player.x = b.x - player.w;
        player.vx = 0;
        if (!player.grounded && b.h >= 48) player.onWall = 1;
      } else if (player.vx < 0) {
        player.x = b.x + b.w;
        player.vx = 0;
        if (!player.grounded && b.h >= 48) player.onWall = -1;
      }
    }
  }

  // Vertical move & collision
  const wasGrounded = player.grounded;
  const prevBottom = player.y + player.h;
  const prevVy = player.vy;
  player.y += player.vy * dt;
  player.grounded = false;
  player.standingPlatformId = null;

  for (const b of blocks) {
    if (!rectsOverlap(player, b)) continue;

    if (b.kind === 'bounce') {
      if (player.vy >= 0 && prevBottom <= b.y + 18) {
        player.y = b.y - player.h;
        player.vy = PHYSICS.bounceVel * (0.94 + stats.jumpMult * 0.06);
        player.grounded = false;
        player.doubleJumpReady = true;
        player.scaleX = 0.78;
        player.scaleY = 1.28;
        b.bounceCompress = 1.0;
        events.bounced = true;
      }
      continue;
    }

    if (isOneWayPlatform(b)) {
      // Jump straight UP through from below; land solidly only when descending across the top edge
      if (player.vy >= 0 && prevBottom <= b.y + 14) {
        player.y = b.y - player.h;
        player.vy = 0;
        player.grounded = true;
        if (!wasGrounded) {
          events.landed = true;
          events.landSpeed = prevVy;
          const squash = Math.min(0.26, prevVy / 2300);
          player.scaleX = 1 + squash;
          player.scaleY = 1 - squash * 0.85;
        }
      }
      continue;
    }

    if (player.vy > 0) {
      player.y = b.y - player.h;
      player.vy = 0;
      player.grounded = true;
      if (!wasGrounded) {
        events.landed = true;
        events.landSpeed = prevVy;
        const squash = Math.min(0.28, prevVy / 2200);
        player.scaleX = 1 + squash;
        player.scaleY = 1 - squash * 0.85;
      }
    } else if (player.vy < 0) {
      player.y = b.y + b.h;
      player.vy = 40;
      if (b.kind === 'crate' && !b.used) {
        b.used = true;
        b.bumpTimer = 0.22;
        events.crateHit = b;
        const bonus = b.bonusCoins ?? 2;
        player.coins += bonus;
        player.gold += bonus;
        player.score += bonus * 100;
        events.coinsCollected += bonus;
      } else if (b.kind === 'brick' || b.kind === 'crate') {
        b.bumpTimer = 0.16;
      }
    }
  }

  // One-way top collision with moving platforms
  if (player.vy >= 0) {
    for (const p of platforms) {
      const horizOverlap = player.x + player.w > p.x + 4 && player.x < p.x + p.w - 4;
      const crossedTop = prevBottom <= p.y + 12 && player.y + player.h >= p.y;
      if (horizOverlap && crossedTop) {
        player.y = p.y - player.h;
        player.vy = 0;
        player.grounded = true;
        player.standingPlatformId = p.id;
        if (!wasGrounded) {
          events.landed = true;
          events.landSpeed = prevVy;
          const squash = Math.min(0.24, prevVy / 2400);
          player.scaleX = 1 + squash;
          player.scaleY = 1 - squash * 0.85;
        }
      }
    }
  }

  // Block spring timers
  for (const b of blocks) {
    if (b.bumpTimer && b.bumpTimer > 0) b.bumpTimer = Math.max(0, b.bumpTimer - dt);
    if (b.bounceCompress && b.bounceCompress > 0) {
      b.bounceCompress = Math.max(0, b.bounceCompress - dt * 5.2);
    }
  }

  // Collectible coins
  const pCenterX = player.x + player.w / 2;
  const pCenterY = player.y + player.h / 2;
  for (const c of coins) {
    if (c.collected) continue;
    const dx = pCenterX - c.x;
    const dy = pCenterY - c.y;
    if (dx * dx + dy * dy <= 34 * 34) {
      c.collected = true;
      const value = c.value ?? 1;
      player.coins += value;
      player.gold += value;
      player.score += 100 * value;
      events.coinsCollected += value;
      events.collectedCoinIds?.push(c.id);
    }
  }

  // Enemies collision (stomp vs hurt) with solid-block barrier protection
  for (const e of enemies) {
    if (!e.alive) continue;

    // Slightly inset enemy hurtbox so brushing outlines never feels unfair
    const eInset = 5;
    const eHit: Rect = {
      x: e.x + eInset,
      y: e.y + eInset,
      w: Math.max(8, e.w - eInset * 2),
      h: Math.max(8, e.h - eInset),
    };
    if (!rectsOverlap(player, eHit)) continue;

    // Never allow an enemy to hurt the player through a solid platform/floor/wall between them
    let blockedBySolid = false;
    const pBottom = player.y + player.h;
    const eTop = e.y;
    const eBottom = e.y + e.h;
    const minY = Math.min(player.y, eTop);
    const maxY = Math.max(pBottom, eBottom);
    const horizMidMin = Math.min(pCenterX, e.x + e.w / 2);
    const horizMidMax = Math.max(pCenterX, e.x + e.w / 2);

    for (const b of blocks) {
      if (b.kind === 'bounce') continue;
      const bRight = b.x + b.w;
      const bBottom = b.y + b.h;

      // Case 1: Player stands above a solid slab/block while enemy is inside/underneath it
      const playerOnOrAboveBlock = prevBottom <= b.y + 8 || pBottom <= b.y + 10;
      const eCenterY = eTop + e.h / 2;
      const enemyBelowBlockTop = eTop >= b.y + 4 || eCenterY >= b.y + 4 || eBottom > bBottom;
      const overlapX = player.x + player.w > b.x + 2 && player.x < bRight - 2;
      const enemyOverlapX = e.x + e.w > b.x + 2 && e.x < bRight - 2;
      if (playerOnOrAboveBlock && enemyBelowBlockTop && overlapX && enemyOverlapX) {
        blockedBySolid = true;
        break;
      }

      // Case 2: Solid wall block strictly separates horizontal centers
      if (
        b.y < maxY - 6 &&
        bBottom > minY + 6 &&
        b.x >= horizMidMin - 4 &&
        bRight <= horizMidMax + 4
      ) {
        blockedBySolid = true;
        break;
      }
    }
    if (blockedBySolid) continue;

    const stompThreshold = e.y + e.h * 0.64;
    const isTopStomp =
      prevBottom <= stompThreshold + 10 &&
      (player.vy >= -20 || player.grounded || player.dashTimer > 0) &&
      pBottom <= e.y + e.h * 0.78;

    if (isTopStomp || player.dashTimer > 0) {
      e.alive = false;
      e.koTimer = 0.45;
      e.koVy = -260;
      e.hitFlash = 0.12;
      player.stomps += 1;
      player.combo += 1;
      player.comboTimer = PHYSICS.comboWindow;
      const bonus = 150 * Math.min(player.combo, 4);
      player.score += bonus;
      if (player.dashTimer <= 0) {
        player.vy = PHYSICS.stompBounceVel;
        player.doubleJumpReady = true;
      }
      player.scaleX = 1.2;
      player.scaleY = 0.78;
      events.enemyStomped = e;
    } else if (player.invulnTimer <= 0) {
      applyDamage(player, e.x + e.w / 2 > pCenterX ? -1 : 1);
      events.playerHurt = true;
    }
  }

  // Checkpoint activation
  if (!checkpoint.activated && Math.abs(pCenterX - checkpoint.x) <= 96) {
    checkpoint.activated = true;
    player.checkpointReached = true;
    player.lastCheckpointX = checkpoint.x - player.w / 2;
    player.lastCheckpointY = checkpoint.y - player.h - 4;
    player.score += 200;
    events.checkpointActivated = true;
  }

  // Pit fall
  if (player.y > worldHeight + PHYSICS.pitKillOffset) {
    events.fellInPit = true;
    player.hp = Math.max(0, player.hp - 1);
    player.damageTaken += 1;
    player.combo = 0;
    if (player.hp > 0) {
      player.x = player.lastCheckpointX;
      player.y = player.lastCheckpointY;
      player.vx = 0;
      player.vy = 0;
      player.invulnTimer = PHYSICS.invulnDuration;
      player.hurtTimer = 0.18;
      player.doubleJumpReady = true;
      events.playerHurt = true;
    }
  }

  // Victory goal check
  if (pCenterX >= goal.x - 18 && pCenterX <= goal.x + 56 && player.y + player.h >= goal.y - goal.h) {
    events.reachedGoal = true;
    player.mood = 'victory';
    player.vx = 0;
  }

  // Squash-and-stretch damping & distance-synced animation
  const damp = 1 - Math.exp(-14 * dt);
  player.scaleX += (1 - player.scaleX) * damp;
  player.scaleY += (1 - player.scaleY) * damp;

  if (player.grounded && Math.abs(player.vx) > 15) {
    player.runCycle += Math.abs(player.vx) * dt * 0.048;
  } else if (!player.grounded) {
    player.runCycle += dt * 2.2;
  }

  const targetEarLag = Math.max(-1, Math.min(1, player.vy / 650));
  player.earLag += (targetEarLag - player.earLag) * (1 - Math.exp(-12 * dt));

  const targetSwing = Math.max(-0.6, Math.min(0.6, -player.vx / 520));
  player.medalSwing += (targetSwing - player.medalSwing) * (1 - Math.exp(-10 * dt));

  player.blinkTimer -= dt;
  if (player.blinkTimer <= -0.13) {
    player.blinkTimer = 2.4 + (Math.abs(Math.sin(player.x * 0.07)) * 2.2);
  }

  // Mood
  if (!events.reachedGoal) {
    if (player.hurtTimer > 0) player.mood = 'hurt';
    else if (player.dashTimer > 0) player.mood = 'dash';
    else if (!player.grounded && player.vy < 0) player.mood = 'jump';
    else if (!player.grounded && player.vy >= 0) player.mood = 'fall';
    else if (Math.abs(player.vx) > 20) player.mood = 'run';
    else player.mood = 'idle';
  }

  return events;
}

export function applyDamage(player: PlayerState, knockDir: number, amount = 1): void {
  const dmg = Math.max(1, Math.round(amount));
  player.hp = Math.max(0, player.hp - dmg);
  player.damageTaken += dmg;
  player.combo = 0;
  player.invulnTimer = PHYSICS.invulnDuration;
  player.hurtTimer = PHYSICS.hurtDuration;
  player.hitFlashTimer = 0.08;
  player.vx = knockDir * 240;
  player.vy = -340;
  player.grounded = false;
  player.scaleX = 1.18;
  player.scaleY = 0.84;
}

export function computeProgress(playerX: number, spawnX: number, goalX: number): number {
  const span = Math.max(1, goalX - spawnX);
  return Math.max(0, Math.min(1, (playerX - spawnX) / span));
}

export const HEART_DROP_CHANCE = 0.25;
export const HEART_PICKUP_LIFE = 10.5;
export const HEART_FULL_HP_BONUS = 150;

/**
 * Rolls for a rare heart drop when an enemy is defeated.
 * Injectable `rng` keeps probability tests completely deterministic.
 */
export function maybeCreateHeartPickup(
  enemy: Pick<Enemy, 'x' | 'y' | 'w' | 'h' | 'kind'>,
  id: string,
  rng: () => number = Math.random
): HeartPickup | null {
  if (rng() >= HEART_DROP_CHANCE) return null;
  const hover =
    enemy.kind === 'wasp' ||
    enemy.kind === 'wisp' ||
    enemy.kind === 'bat' ||
    enemy.kind === 'candy_puff' ||
    enemy.kind === 'storm_puff' ||
    enemy.kind === 'cherub_puff';
  return {
    id,
    x: enemy.x + enemy.w / 2,
    y: enemy.y + enemy.h * 0.4,
    vx: 0,
    vy: hover ? -140 : -280,
    grounded: false,
    hover,
    life: HEART_PICKUP_LIFE,
    maxLife: HEART_PICKUP_LIFE,
    phase: rng() * Math.PI * 2,
  };
}

export function updateHeartPickups(
  pickups: HeartPickup[],
  blocks: Block[],
  dt: number
): void {
  for (let i = pickups.length - 1; i >= 0; i--) {
    const h = pickups[i];
    h.life -= dt;
    if (h.life <= 0) {
      pickups.splice(i, 1);
      continue;
    }

    if (h.hover) {
      if (h.vy < 0) {
        h.vy += 420 * dt;
        h.y += h.vy * dt;
        if (h.vy > 0) h.vy = 0;
      }
      h.grounded = true;
      continue;
    }

    if (!h.grounded) {
      const prevBottom = h.y + 13;
      h.vy = Math.min(540, h.vy + 980 * dt);
      h.y += h.vy * dt;
      const bottom = h.y + 13;

      for (const b of blocks) {
        if (b.kind === 'bounce') continue;
        if (h.x + 11 > b.x && h.x - 11 < b.x + b.w && h.vy >= 0) {
          if (prevBottom <= b.y + 14 && bottom >= b.y) {
            h.y = b.y - 16;
            h.vy = 0;
            h.grounded = true;
            break;
          }
        }
      }
    }
  }
}

export interface HeartCollectResult {
  collected: number;
  healed: number;
  bonusScore: number;
  lastX: number;
  lastY: number;
  claimedIds?: string[];
}

export function collectHeartPickups(
  player: PlayerState,
  pickups: HeartPickup[]
): HeartCollectResult {
  const result: HeartCollectResult = {
    collected: 0,
    healed: 0,
    bonusScore: 0,
    lastX: 0,
    lastY: 0,
    claimedIds: [],
  };
  const pcx = player.x + player.w / 2;
  const pcy = player.y + player.h / 2;

  for (let i = pickups.length - 1; i >= 0; i--) {
    const h = pickups[i];
    const dx = pcx - h.x;
    const dy = pcy - h.y;
    if (dx * dx + dy * dy <= 34 * 34) {
      result.collected += 1;
      result.lastX = h.x;
      result.lastY = h.y;
      result.claimedIds?.push(h.id);
      if (player.hp < player.maxHp) {
        player.hp = Math.min(player.maxHp, player.hp + 1);
        result.healed += 1;
      } else {
        player.score += HEART_FULL_HP_BONUS;
        result.bonusScore += HEART_FULL_HP_BONUS;
      }
      pickups.splice(i, 1);
    }
  }
  return result;
}

/**
 * Generates a small celebratory shower of bouncing treasure gems + 1 golden crown
 * when the dragon boss is defeated.
 */
export function createBossRewardDrops(centerX: number, centerY: number): RewardDrop[] {
  const velocities = [-210, -130, -55, 0, 65, 145];
  return velocities.map((vx, i) => ({
    id: `boss-reward-${i}`,
    x: centerX + (i - 2.5) * 14,
    y: centerY - 12,
    vx,
    vy: i === 3 ? -460 : -340 - (i % 3) * 45,
    grounded: false,
    kind: i === 3 ? 'crown' : 'gem',
    scoreValue: i === 3 ? 500 : 200,
    phase: i * 1.1,
  }));
}

export function updateRewardDrops(
  drops: RewardDrop[],
  blocks: Block[],
  dt: number
): void {
  for (const r of drops) {
    if (r.grounded) continue;
    const prevBottom = r.y + 12;
    r.vy = Math.min(580, r.vy + 1050 * dt);
    r.x += r.vx * dt;
    r.y += r.vy * dt;
    const bottom = r.y + 12;

    for (const b of blocks) {
      if (b.kind === 'bounce') continue;
      if (r.x + 10 > b.x && r.x - 10 < b.x + b.w && r.vy >= 0) {
        if (prevBottom <= b.y + 14 && bottom >= b.y) {
          r.y = b.y - 16;
          r.vy = 0;
          r.vx = 0;
          r.grounded = true;
          break;
        }
      }
    }
  }
}

export function collectRewardDrops(
  player: PlayerState,
  drops: RewardDrop[]
): { count: number; score: number; lastX: number; lastY: number; hadCrown: boolean; claimedIds?: string[] } {
  let count = 0;
  let score = 0;
  let lastX = 0;
  let lastY = 0;
  let hadCrown = false;
  const claimedIds: string[] = [];
  const pcx = player.x + player.w / 2;
  const pcy = player.y + player.h / 2;

  for (let i = drops.length - 1; i >= 0; i--) {
    const r = drops[i];
    const dx = pcx - r.x;
    const dy = pcy - r.y;
    if (dx * dx + dy * dy <= 38 * 38) {
      count += 1;
      score += r.scoreValue;
      lastX = r.x;
      lastY = r.y;
      claimedIds.push(r.id);
      if (r.kind === 'crown') hadCrown = true;
      player.score += r.scoreValue;
      drops.splice(i, 1);
    }
  }
  return { count, score, lastX, lastY, hadCrown, claimedIds };
}

export function revivePlayerAtCheckpoint(player: PlayerState): void {
  player.hp = player.maxHp;
  player.x = player.lastCheckpointX;
  player.y = player.lastCheckpointY;
  player.vx = 0;
  player.vy = 0;
  player.grounded = false;
  player.onWall = 0;
  player.standingPlatformId = null;
  player.coyoteTimer = 0;
  player.jumpBufferTimer = 0;
  player.dashBufferTimer = 0;
  player.dashTimer = 0;
  player.dashCooldown = 0;
  player.doubleJumpReady = true;
  player.invulnTimer = 2.0;
  player.hurtTimer = 0;
  player.hitFlashTimer = 0;
  player.scaleX = 1;
  player.scaleY = 1;
  player.mood = 'idle';
}

