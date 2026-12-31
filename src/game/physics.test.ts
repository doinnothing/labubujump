import assert from 'node:assert/strict';
import test from 'node:test';
import { getBiomeBlendAtX, getCandyBiomeAtX } from './biomes';
import {
  createBossState,
  resolvePlayerBossCollision,
  resolvePlayerCottonCollision,
  resolvePlayerDiamondCollision,
  resolvePlayerFlyBossCollision,
  resolvePlayerLavaCollision,
  updateBoss,
  updateCandyFlyBoss,
  updateCottonProjectiles,
  updateDiamondProjectiles,
} from './boss';
import { LABUBU_CHARACTERS } from './characters';
import {
  getMapCheckpoints,
  getUnlockedCheckpointIds,
  unlockCheckpointForMap,
  type CheckpointStorageLike,
} from './checkpoints';
import { getDayNightState } from './dayNight';
import { MAPS } from './maps';
import { selectMusicMode } from './music';
import {
  HEART_DROP_CHANCE,
  HEART_FULL_HP_BONUS,
  PHYSICS,
  collectHeartPickups,
  collectRewardDrops,
  computeProgress,
  createBossRewardDrops,
  createInitialPlayer,
  estimateJumpMetrics,
  isOneWayPlatform,
  maybeCreateHeartPickup,
  revivePlayerAtCheckpoint,
  stepPlayer,
  updateEnemies,
  updateHeartPickups,
  updateMovingPlatforms,
  updateRewardDrops,
} from './physics';
import {
  createPiranhaStates,
  resolvePlayerPiranhaCollision,
  resolvePlayerRiverCollision,
  updatePiranhas,
} from './river';
import {
  applyUpgradeStats,
  canBuyUpgrade,
  findNearbyMerchant,
  getUpgradePrice,
  purchaseUpgrade,
} from './shop';
import type { Block, Coin, Enemy, InputState, MovingPlatform } from './types';

const NO_INPUT: InputState = {
  left: false,
  right: false,
  jumpHeld: false,
  jumpJustPressed: false,
  dashJustPressed: false,
};

const defaultStats = LABUBU_CHARACTERS[0].stats;

function makeGround(x = 0, y = 560, w = 800, h = 200): Block {
  return { id: 'g', x, y, w, h, kind: 'ground' };
}

test('all Labubu characters can clear starter map gaps comfortably', () => {
  const starter = MAPS[0];
  assert.equal(starter.unlocked, true);

  for (const ch of LABUBU_CHARACTERS) {
    const metrics = estimateJumpMetrics(ch.stats);
    assert.ok(metrics.apexHeight > 110, `${ch.id} apexHeight should exceed 110px`);
    assert.ok(metrics.singleGapReach > 210, `${ch.id} gap reach should exceed 210px`);
  }

  // Verify extended map length & that key gaps remain well within single-jump reach
  assert.ok(starter.worldWidth >= 9500, 'starter map should be extended past 9500px');
  assert.ok(PHYSICS.bounceVel <= -1000, 'mushroom bounce should launch higher');
  const g1 = starter.blocks.find((b) => b.id === 'g1')!;
  const g2 = starter.blocks.find((b) => b.id === 'g2')!;
  const g3 = starter.blocks.find((b) => b.id === 'g3')!;
  assert.equal(g2.x - (g1.x + g1.w), 100);
  assert.equal(g3.x - (g2.x + g2.w), 90);
  assert.ok(starter.goal.x > 9400);

  // Verify golden crate c3 above mp1 has ample headroom so Labubu fits underneath easily
  const c3 = starter.blocks.find((b) => b.id === 'c3')!;
  const mp1 = starter.movingPlatforms.find((m) => m.id === 'mp1')!;
  assert.ok(mp1.baseY - (c3.y + c3.h) >= 84, 'c3 must have comfortable clearance above mp1');
});

test('biomes blend smoothly across meadow, mountains, castle, and expanded dungeon wings', () => {
  assert.equal(getBiomeBlendAtX(200).id, 'meadow');
  assert.equal(getBiomeBlendAtX(4600).id, 'mountains');
  assert.equal(getBiomeBlendAtX(6100).id, 'mountains');
  assert.equal(getBiomeBlendAtX(8600).id, 'castle');
  assert.equal(getBiomeBlendAtX(10100).name, 'Мрачный замок');
  assert.equal(getBiomeBlendAtX(11600).name, 'Башня теней');
  assert.equal(getBiomeBlendAtX(13200).name, 'Огненная кузня');
  assert.equal(getBiomeBlendAtX(15400).name, 'Огненная кузня');
  assert.equal(getBiomeBlendAtX(16200).name, 'Логово дракона');
  assert.equal(getBiomeBlendAtX(17600).id, 'forest');
  assert.equal(getBiomeBlendAtX(17600).name, 'Дремучий лес');
  assert.equal(getBiomeBlendAtX(21000).id, 'forest');
  assert.equal(getBiomeBlendAtX(21000).name, 'Река пираний');
  assert.equal(getBiomeBlendAtX(24000).name, 'Древние руины');
  assert.equal(getBiomeBlendAtX(27100).name, 'Шепчущая чаща');
    assert.equal(getBiomeBlendAtX(30200).name, 'Священная поляна');
  assert.equal(getBiomeBlendAtX(32200).id, 'mines');
  assert.equal(getBiomeBlendAtX(32200).name, 'Спуск в шахту');
  assert.equal(getBiomeBlendAtX(34000).name, 'Аметистовые гроты');
  assert.equal(getBiomeBlendAtX(37500).name, 'Алмазные копи');
  assert.equal(getBiomeBlendAtX(41000).name, 'Глубинный разлом');
  assert.equal(getBiomeBlendAtX(43400).name, 'Зал Рудного голема');
  assert.equal(MAPS[0].worldWidth, 44960);
  assert.equal(MAPS[0].goal.x, 44640);
  assert.equal(MAPS[0].lavaPools?.length, 6);
  assert.equal(MAPS[0].riverPools?.length, 6);
  assert.equal(MAPS[0].piranhas?.length, 22);
  assert.equal(MAPS[0].merchants?.length, 3);
  assert.deepEqual(
    MAPS[0].merchants?.map((m) => m.id),
    ['m-castle', 'm-forest', 'm-mines']
  );
  assert.equal(MAPS[0].boss?.maxHp, 5);
  assert.ok(MAPS[0].boss!.x > 16500, 'dragon boss should sit at the very end of the expanded castle');
  assert.equal(MAPS[0].minesBoss?.maxHp, 8);
  assert.equal(MAPS[0].minesBoss?.name, 'Рудный голем');
  assert.ok(MAPS[0].minesBoss!.x > 43500, 'ore golem boss should sit at the end of the mines');
  const arenaW = MAPS[0].castle!.arenaEndX - MAPS[0].castle!.arenaStartX;
  assert.ok(arenaW >= 1200, `enlarged boss arena should be >= 1200px wide (got ${arenaW})`);
  const minesArenaW = MAPS[0].minesArena!.arenaEndX - MAPS[0].minesArena!.arenaStartX;
  assert.ok(minesArenaW >= 1200, `mines boss arena should be >= 1200px wide (got ${minesArenaW})`);
  assert.ok(
    MAPS[0].castle &&
      MAPS[0].minesArena &&
      MAPS[0].secondCheckpoint &&
      MAPS[0].thirdCheckpoint &&
      MAPS[0].fourthCheckpoint &&
      MAPS[0].fifthCheckpoint &&
      MAPS[0].sixthCheckpoint &&
      MAPS[0].seventhCheckpoint &&
      MAPS[0].eighthCheckpoint &&
      MAPS[0].ninthCheckpoint
  );
  const bonus = MAPS[0].blocks.reduce((s, b) => s + (b.bonusCoins ?? 0), 0);
  assert.equal(MAPS[0].coins.length + bonus, 323);
});

test('one-way floating platforms let player jump up from below while staying solid on top and blocking crates/enemies', () => {
  const ledge: Block = { id: 'p1', x: 960, y: 380, w: 192, h: 36, kind: 'brick' };
  const crate: Block = { id: 'c2', x: 1032, y: 274, w: 48, h: 48, kind: 'crate', bonusCoins: 3 };
  assert.equal(isOneWayPlatform(ledge), true);
  assert.equal(isOneWayPlatform(crate), false);

  // Player jumping straight UP from underneath passes right through ledge without head bonk
  const jumper = createInitialPlayer(1020, 395);
  jumper.vy = -520;
  stepPlayer(
    jumper,
    { ...NO_INPUT, jumpHeld: true },
    defaultStats,
    [ledge],
    [],
    [],
    [],
    { x: 5000, y: 560, activated: false },
    { x: 15510, y: 560, h: 220 },
    15720,
    720,
    1 / 60
  );
  assert.ok(jumper.vy < -400, 'player should keep rising smoothly through one-way ledge');
  assert.ok(jumper.y < 395);

  // Player descending onto top of ledge lands solidly on top
  const lander = createInitialPlayer(1020, 380 - PHYSICS.playerH - 2);
  lander.vy = 260;
  stepPlayer(
    lander,
    NO_INPUT,
    defaultStats,
    [ledge],
    [],
    [],
    [],
    { x: 5000, y: 560, activated: false },
    { x: 15510, y: 560, h: 220 },
    15720,
    720,
    1 / 60
  );
  assert.equal(lander.grounded, true);
  assert.equal(lander.y, 380 - PHYSICS.playerH);

  // Side approach while rising passes right past ledge side edge instead of hitting wall
  const sideRunner = createInitialPlayer(926, 384);
  sideRunner.vx = 300;
  sideRunner.vy = -200;
  stepPlayer(
    sideRunner,
    { ...NO_INPUT, right: true },
    defaultStats,
    [ledge],
    [],
    [],
    [],
    { x: 5000, y: 560, activated: false },
    { x: 15510, y: 560, h: 220 },
    15720,
    720,
    1 / 60
  );
  assert.ok(sideRunner.vx > 200, 'side of one-way ledge should not stop horizontal momentum');

  // Crate remains solid from below so hitting it awards bonus coins
  const hitter = createInitialPlayer(1038, 324);
  hitter.vy = -300;
  const ev = stepPlayer(
    hitter,
    NO_INPUT,
    defaultStats,
    [crate],
    [],
    [],
    [],
    { x: 5000, y: 560, activated: false },
    { x: 15510, y: 560, h: 220 },
    15720,
    720,
    1 / 60
  );
  assert.equal(ev.crateHit?.id, 'c2');
  assert.equal(hitter.coins, 3);
});

test('lava pool damages player and respawns at last safe checkpoint', () => {
  const p = createInitialPlayer(10020, 620);
  p.lastCheckpointX = 9800;
  p.lastCheckpointY = 500;
  const hit = resolvePlayerLavaCollision(p, MAPS[0].lavaPools!);
  assert.equal(hit, true);
  assert.equal(p.hp, 2);
  assert.equal(p.x, 9800);
  assert.equal(p.y, 500);
  assert.ok(p.invulnTimer > 0.5);
});

test('chubby dragon boss requires 5 stomps to defeat and stays flightless', () => {
  const cfg = MAPS[0].boss!;
  const boss = createBossState(cfg);
  const p = createInitialPlayer(cfg.x + 40, cfg.y - 40);

  // Trigger fight when player enters arena
  updateBoss(boss, cfg.triggerX + 20, 1 / 60);
  assert.equal(boss.active, true);
  assert.equal(boss.hp, 5);

  // Execute 5 distinct stomps waiting out invulnerability between hits
  for (let i = 1; i <= 5; i++) {
    p.x = boss.x + 40;
    p.y = boss.y - 20;
    p.vy = 280;
    const prevBottom = boss.y + 8;
    const res = resolvePlayerBossCollision(p, boss, [], prevBottom);
    if (i < 5) {
      assert.equal(res, 'stomped');
      assert.equal(boss.hp, 5 - i);
      assert.ok(p.vy < -500);
      // Immediate second overlap while invulnerable cannot deal double damage
      assert.equal(resolvePlayerBossCollision(p, boss, [], prevBottom), 'none');
      assert.equal(boss.hp, 5 - i);
      boss.invulnTimer = 0;
      boss.phase = 'patrol';
    } else {
      assert.equal(res, 'defeated');
      assert.equal(boss.hp, 0);
      assert.equal(boss.phase, 'defeated');
      assert.equal(p.mood, 'victory');
    }
  }

  // Verify dragon hop stays grounded / never flies endlessly
  const hopperBoss = createBossState(cfg);
  hopperBoss.active = true;
  hopperBoss.phase = 'hop';
  hopperBoss.vy = -515;
  hopperBoss.grounded = false;
  for (let t = 0; t < 180; t++) {
    updateBoss(hopperBoss, cfg.x, 1 / 60);
  }
  assert.equal(hopperBoss.y, hopperBoss.baseY);
  assert.equal(hopperBoss.grounded, true);
});

test('enemy underneath a solid platform cannot damage player standing on top', () => {
  const slab: Block = { id: 'slab', x: 200, y: 400, w: 200, h: 32, kind: 'stone' };
  const p = createInitialPlayer(260, 400 - PHYSICS.playerH);
  p.grounded = true;
  const enemy: Enemy = {
    id: 'under',
    kind: 'wasp',
    x: 256,
    y: 394, // eHit starts at y=399 (overlaps player feet at 400) while body sits inside/under slab (400..432)
    w: 40,
    h: 34,
    vx: 0,
    vy: 0,
    minX: 200,
    maxX: 360,
    baseY: 394,
    alive: true,
    koTimer: 0,
    koVy: 0,
    dir: 1,
    phase: 0,
    telegraphTimer: 0,
    grounded: false,
    hitFlash: 0,
  };

  const ev = stepPlayer(
    p,
    NO_INPUT,
    defaultStats,
    [slab],
    [],
    [],
    [enemy],
    { x: 5000, y: 560, activated: false },
    { x: 9500, y: 560, h: 200 },
    9820,
    720,
    1 / 60
  );

  assert.equal(ev.playerHurt, false);
  assert.equal(ev.enemyStomped, null);
  assert.equal(enemy.alive, true);
  assert.equal(p.hp, 3);
});

test('day-to-night cycle transitions cleanly into night at 60 seconds', () => {
  const day = getDayNightState(0);
  assert.equal(day.phaseLabel, 'day');
  assert.equal(day.nightFactor, 0);

  const sunset = getDayNightState(48);
  assert.equal(sunset.phaseLabel, 'sunset');
  assert.ok(sunset.sunsetFactor > 0.2);

  const night = getDayNightState(60);
  assert.equal(night.phaseLabel, 'night');
  assert.equal(night.nightFactor, 1);
  assert.ok(night.moonAlpha > 0.9);

  const dawn = getDayNightState(108);
  assert.equal(dawn.phaseLabel, 'dawn');
  const loopBack = getDayNightState(120);
  assert.equal(loopBack.phaseLabel, 'day');
});

test('coyote time lets player jump shortly after leaving a ledge', () => {
  const p = createInitialPlayer(100, 504);
  p.grounded = false;
  p.coyoteTimer = 0.08;

  const ev = stepPlayer(
    p,
    { ...NO_INPUT, jumpHeld: true, jumpJustPressed: true },
    defaultStats,
    [],
    [],
    [],
    [],
    { x: 1500, y: 560, activated: false },
    { x: 3000, y: 560, h: 200 },
    3200,
    720,
    1 / 60
  );

  assert.equal(ev.jumped, true);
  assert.ok(p.vy < -500);
});

test('jump buffering triggers jump on the first grounded frame', () => {
  const ground = makeGround();
  const p = createInitialPlayer(100, 502);
  p.vy = 280;
  p.doubleJumpReady = false;

  // Press jump slightly before landing (no double jump available)
  stepPlayer(
    p,
    { ...NO_INPUT, jumpHeld: true, jumpJustPressed: true },
    defaultStats,
    [ground],
    [],
    [],
    [],
    { x: 1500, y: 560, activated: false },
    { x: 3000, y: 560, h: 200 },
    3200,
    720,
    1 / 60
  );
  assert.equal(p.grounded, true);
  assert.ok(p.jumpBufferTimer > 0);

  // Next frame with jump held triggers buffered jump
  const ev = stepPlayer(
    p,
    { ...NO_INPUT, jumpHeld: true },
    defaultStats,
    [ground],
    [],
    [],
    [],
    { x: 1500, y: 560, activated: false },
    { x: 3000, y: 560, h: 200 },
    3200,
    720,
    1 / 60
  );
  assert.equal(ev.jumped, true);
  assert.ok(p.vy < -500);
});

test('collecting coins increments coin count and score', () => {
  const p = createInitialPlayer(100, 500);
  const coins: Coin[] = [{ id: 'c1', x: 118, y: 528, collected: false, phase: 0 }];

  const ev = stepPlayer(
    p,
    NO_INPUT,
    defaultStats,
    [makeGround()],
    [],
    coins,
    [],
    { x: 1500, y: 560, activated: false },
    { x: 3000, y: 560, h: 200 },
    3200,
    720,
    1 / 60
  );

  assert.equal(ev.coinsCollected, 1);
  assert.equal(p.coins, 1);
  assert.equal(p.score, 100);
  assert.equal(coins[0].collected, true);
});

test('stomping enemy defeats it and bounces player up', () => {
  const p = createInitialPlayer(200, 460);
  p.vy = 260;
  const enemy: Enemy = {
    id: 'e1',
    kind: 'roller',
    x: 200,
    y: 500,
    w: 40,
    h: 34,
    vx: 0,
    vy: 0,
    minX: 160,
    maxX: 280,
    baseY: 500,
    alive: true,
    koTimer: 0,
    koVy: 0,
    dir: 1,
    phase: 0,
    telegraphTimer: 0,
    grounded: true,
    hitFlash: 0,
  };

  const ev = stepPlayer(
    p,
    NO_INPUT,
    defaultStats,
    [makeGround()],
    [],
    [],
    [enemy],
    { x: 1500, y: 560, activated: false },
    { x: 3000, y: 560, h: 200 },
    3200,
    720,
    1 / 60
  );

  assert.equal(ev.enemyStomped?.id, 'e1');
  assert.equal(enemy.alive, false);
  assert.ok(p.vy < 0);
  assert.equal(p.stomps, 1);
  assert.equal(p.hp, 3);
});

test('side collision with enemy reduces HP and grants invulnerability', () => {
  const p = createInitialPlayer(200, 504);
  const enemy: Enemy = {
    id: 'e1',
    kind: 'roller',
    x: 222,
    y: 526,
    w: 40,
    h: 34,
    vx: 0,
    vy: 0,
    minX: 160,
    maxX: 280,
    baseY: 526,
    alive: true,
    koTimer: 0,
    koVy: 0,
    dir: -1,
    phase: 0,
    telegraphTimer: 0,
    grounded: true,
    hitFlash: 0,
  };

  const ev = stepPlayer(
    p,
    NO_INPUT,
    defaultStats,
    [makeGround()],
    [],
    [],
    [enemy],
    { x: 1500, y: 560, activated: false },
    { x: 3000, y: 560, h: 200 },
    3200,
    720,
    1 / 60
  );

  assert.equal(ev.playerHurt, true);
  assert.equal(p.hp, 2);
  assert.ok(p.invulnTimer > 0.5);
});

test('pit fall damages player and respawns at checkpoint if HP remains', () => {
  const p = createInitialPlayer(100, 950);
  p.lastCheckpointX = 640;
  p.lastCheckpointY = 480;

  const ev = stepPlayer(
    p,
    NO_INPUT,
    defaultStats,
    [],
    [],
    [],
    [],
    { x: 640, y: 560, activated: true },
    { x: 3000, y: 560, h: 200 },
    3200,
    720,
    1 / 60
  );

  assert.equal(ev.fellInPit, true);
  assert.equal(p.hp, 2);
  assert.equal(p.x, 640);
  assert.equal(p.y, 480);
});

test('reaching finish flag triggers victory and clamps progress to 1', () => {
  const p = createInitialPlayer(3120, 504);
  const ev = stepPlayer(
    p,
    NO_INPUT,
    defaultStats,
    [makeGround(2800, 560, 600, 200)],
    [],
    [],
    [],
    { x: 1690, y: 560, activated: true },
    { x: 3140, y: 560, h: 210 },
    3320,
    720,
    1 / 60
  );

  assert.equal(ev.reachedGoal, true);
  assert.equal(p.mood, 'victory');
  assert.equal(computeProgress(3300, 110, 3140), 1);
  assert.equal(computeProgress(0, 110, 3140), 0);
});

test('moving platforms and 3 enemy kinds animate deterministically', () => {
  const plat: MovingPlatform = {
    id: 'mp1',
    x: 100,
    y: 400,
    w: 100,
    h: 24,
    baseX: 100,
    baseY: 400,
    rangeX: 80,
    rangeY: 0,
    speed: 2,
    phase: 0,
    vx: 0,
    vy: 0,
  };
  updateMovingPlatforms([plat], Math.PI / 4, 1 / 60);
  assert.ok(plat.x > 170);

  const enemies: Enemy[] = [
    {
      id: 'r',
      kind: 'roller',
      x: 100,
      y: 526,
      w: 40,
      h: 34,
      vx: 0,
      vy: 0,
      minX: 80,
      maxX: 200,
      baseY: 526,
      alive: true,
      koTimer: 0,
      koVy: 0,
      dir: 1,
      phase: 0,
      telegraphTimer: 0,
      grounded: true,
      hitFlash: 0,
    },
    {
      id: 'w',
      kind: 'wasp',
      x: 300,
      y: 440,
      w: 40,
      h: 34,
      vx: 0,
      vy: 0,
      minX: 260,
      maxX: 380,
      baseY: 440,
      alive: true,
      koTimer: 0,
      koVy: 0,
      dir: 1,
      phase: 0,
      telegraphTimer: 0,
      grounded: false,
      hitFlash: 0,
    },
  ];
  updateEnemies(enemies, 0.25, 0.5);
  assert.ok(enemies[0].x > 100);
  assert.notEqual(enemies[1].y, 440);
  assert.equal(PHYSICS.playerH, 56);
});

test('rare heart drop spawns probabilistically, settles on ground, heals HP, and awards bonus at full HP', () => {
  const ground = makeGround(0, 560, 800, 200);
  const enemy = { x: 200, y: 520, w: 44, h: 38, kind: 'roller' as const };
  const wasp = { x: 300, y: 380, w: 40, h: 34, kind: 'wasp' as const };

  // Above threshold -> no drop
  assert.equal(maybeCreateHeartPickup(enemy, 'h-miss', () => HEART_DROP_CHANCE + 0.05), null);

  // Below threshold -> spawns heart
  const heart = maybeCreateHeartPickup(enemy, 'h-hit', () => HEART_DROP_CHANCE * 0.5);
  assert.ok(heart);
  assert.equal(heart.hover, false);

  const waspHeart = maybeCreateHeartPickup(wasp, 'h-wasp', () => 0.01);
  assert.ok(waspHeart);
  assert.equal(waspHeart.hover, true);

  // Update until ground heart lands on top of floor block
  const list = [heart];
  for (let i = 0; i < 120; i++) updateHeartPickups(list, [ground], 1 / 60);
  assert.equal(list.length, 1);
  assert.equal(list[0].grounded, true);
  assert.equal(list[0].y, 560 - 16);

  // Collecting while injured heals +1 HP (capped at maxHp)
  const injured = createInitialPlayer(heart.x - 16, heart.y - 24);
  injured.hp = 1;
  const r1 = collectHeartPickups(injured, list);
  assert.equal(r1.collected, 1);
  assert.equal(r1.healed, 1);
  assert.equal(injured.hp, 2);
  assert.equal(list.length, 0);

  // Collecting at full HP awards bonus score instead of exceeding maxHp
  const fullHeart = maybeCreateHeartPickup(enemy, 'h-full', () => 0.05)!;
  const fullList = [fullHeart];
  const healthy = createInitialPlayer(fullHeart.x - 16, fullHeart.y - 24);
  const r2 = collectHeartPickups(healthy, fullList);
  assert.equal(r2.collected, 1);
  assert.equal(r2.healed, 0);
  assert.equal(r2.bonusScore, HEART_FULL_HP_BONUS);
  assert.equal(healthy.hp, healthy.maxHp);
  assert.equal(healthy.score, HEART_FULL_HP_BONUS);
});

test('selectMusicMode switches cleanly between off, meadow, castle, boss, and forest moods', () => {
  assert.equal(selectMusicMode('title', false, false), 'off');
  assert.equal(selectMusicMode('paused', true, true), 'off');
  assert.equal(selectMusicMode('gameover', true, false), 'off');
  assert.equal(selectMusicMode('playing', false, false), 'meadow');
  assert.equal(selectMusicMode('playing', true, false), 'castle');
  assert.equal(selectMusicMode('playing', true, true), 'boss');
  assert.equal(selectMusicMode('playing', false, true), 'boss');
  assert.equal(selectMusicMode('playing', false, false, true), 'forest');
  assert.equal(selectMusicMode('playing', true, false, true), 'forest');
  assert.equal(selectMusicMode('playing', false, true, true), 'boss');
  assert.equal(selectMusicMode('playing', false, false, false, true), 'mines');
  assert.equal(selectMusicMode('playing', false, true, false, true), 'boss');
});

test('boss victory reward drops settle on ground and award gems plus crown bonus', () => {
  const ground = makeGround(16000, 560, 1200, 200);
  const drops = createBossRewardDrops(16600, 480);
  assert.equal(drops.length, 6);
  assert.equal(drops.filter((d) => d.kind === 'crown').length, 1);

  for (let i = 0; i < 150; i++) {
    updateRewardDrops(drops, [ground], 1 / 60);
  }
  assert.ok(drops.every((d) => d.grounded));
  assert.ok(drops.every((d) => d.y === 560 - 16));

  const crown = drops.find((d) => d.kind === 'crown')!;
  const p = createInitialPlayer(crown.x - 16, crown.y - 24);
  const res = collectRewardDrops(p, drops);
  assert.ok(res.count >= 1);
  assert.equal(res.hadCrown, true);
  assert.ok(p.score >= 500);
});

test('Mystic Forest custom enemies animate along distinct patrol and floating paths', () => {
  const shroom: Enemy = {
    id: 'sh',
    kind: 'shroom',
    x: 17800,
    y: 522,
    w: 42,
    h: 38,
    vx: 0,
    vy: 0,
    minX: 17700,
    maxX: 18000,
    baseY: 522,
    alive: true,
    koTimer: 0,
    koVy: 0,
    dir: 1,
    phase: 0,
    telegraphTimer: 0,
    grounded: true,
    hitFlash: 0,
  };
  const wisp: Enemy = {
    id: 'wi',
    kind: 'wisp',
    x: 18200,
    y: 420,
    w: 36,
    h: 36,
    vx: 0,
    vy: 0,
    minX: 18100,
    maxX: 18400,
    baseY: 420,
    alive: true,
    koTimer: 0,
    koVy: 0,
    dir: 1,
    phase: 0,
    telegraphTimer: 0,
    grounded: false,
    hitFlash: 0,
  };
  const beetle: Enemy = {
    id: 'be',
    kind: 'beetle',
    x: 18600,
    y: 524,
    w: 44,
    h: 36,
    vx: 0,
    vy: 0,
    minX: 18500,
    maxX: 18800,
    baseY: 524,
    alive: true,
    koTimer: 0,
    koVy: 0,
    dir: 1,
    phase: 0,
    telegraphTimer: 0,
    grounded: true,
    hitFlash: 0,
  };

  updateEnemies([shroom, wisp, beetle], 0.25, 0.7);
  assert.ok(shroom.x > 17800);
  assert.ok(wisp.x > 18200);
  assert.notEqual(wisp.y, 420);
  assert.ok(beetle.x > 18600);
});

test('biome merchant upgrades spend gold, grant 4th heart, scale stats, and keep collectible coin count intact', () => {
  const p = createInitialPlayer(9355, 504);
  p.coins = 110;
  p.gold = 110;
  p.hp = 2;

  const merchant = findNearbyMerchant(p.x, p.w, p.y, p.h, MAPS[0].merchants!);
  assert.equal(merchant?.id, 'm-castle');

  // Cannot buy extra heart when gold too low
  const broke = createInitialPlayer(9355, 504);
  broke.gold = 25;
  assert.equal(canBuyUpgrade('extra_heart', broke), false);

  // Buying extra heart grants maxHp = 4, heals +1, deducts 40 gold, leaves collected coins untouched
  const heartRes = purchaseUpgrade('extra_heart', p);
  assert.equal(heartRes.ok, true);
  assert.equal(p.maxHp, 4);
  assert.equal(p.hp, 3);
  assert.equal(p.gold, 70);
  assert.equal(p.coins, 110);
  assert.equal(getUpgradePrice('extra_heart', p.upgrades), null);

  // Buying speed boots & jump springs boosts effective Labubu stats
  assert.equal(purchaseUpgrade('speed_boots', p).ok, true);
  assert.equal(purchaseUpgrade('jump_spring', p).ok, true);
  const boosted = applyUpgradeStats(defaultStats, p.upgrades);
  assert.ok(boosted.speedMult > defaultStats.speedMult * 1.1);
  assert.ok(boosted.jumpMult > defaultStats.jumpMult * 1.08);
  assert.equal(p.gold, 5);
  assert.equal(getUpgradePrice('speed_boots', p.upgrades), 50);
  assert.equal(getUpgradePrice('jump_spring', p.upgrades), 55);

  const p5 = createInitialPlayer(9355, 504, 5);
  assert.equal(p5.hp, 5);
  assert.equal(p5.maxHp, 5);
  p5.gold = 50;
  assert.equal(purchaseUpgrade('extra_heart', p5).ok, true);
  assert.equal(p5.maxHp, 6);

  const p7 = createInitialPlayer(9355, 504, 7);
  assert.equal(p7.hp, 7);
  assert.equal(p7.maxHp, 7);
  p7.gold = 50;
  assert.equal(purchaseUpgrade('extra_heart', p7).ok, true);
  assert.equal(p7.maxHp, 8);
});

test('river pool damages player on fall and jumping piranhas telegraph then bite when airborne', () => {
  const p = createInitialPlayer(21000, 620);
  p.lastCheckpointX = 20840;
  p.lastCheckpointY = 500;
  const fell = resolvePlayerRiverCollision(p, MAPS[0].riverPools!);
  assert.equal(fell, true);
  assert.equal(p.hp, 2);
  assert.equal(p.x, 20840);
  assert.equal(p.y, 500);

  const piranhas = createPiranhaStates([
    { id: 'pir-t', x: 20825, waterY: 598, jumpHeight: 200, cycleDuration: 3.0, phaseOffset: 0 },
  ]);
  // At t=0.5s submerged
  updatePiranhas(piranhas, 0.5);
  assert.equal(piranhas[0].phase, 'submerged');
  // At t=1.45s telegraphing surface ripple
  updatePiranhas(piranhas, 1.45);
  assert.equal(piranhas[0].phase, 'telegraph');
  assert.ok(piranhas[0].telegraphAlpha > 0);
  // At t=2.375s peak airborne jump above water
  updatePiranhas(piranhas, 2.375);
  assert.equal(piranhas[0].phase, 'airborne');
  assert.ok(piranhas[0].y < 598 - 170);

  // Airborne piranha damages player without invuln
  const victim = createInitialPlayer(piranhas[0].x - 18, piranhas[0].y - 24);
  const bitten = resolvePlayerPiranhaCollision(victim, piranhas);
  assert.equal(bitten, true);
  assert.equal(victim.hp, 2);
  assert.ok(victim.vy < 0);
});

test('Ore Golem boss in deep Mines requires exactly 8 stomps to defeat and mine enemies animate', () => {
  const cfg = MAPS[0].minesBoss!;
  assert.equal(cfg.maxHp, 8);
  const golem = createBossState(cfg);
  const p = createInitialPlayer(cfg.x + 40, cfg.y - 40);

  updateBoss(golem, cfg.triggerX + 30, 1 / 60);
  assert.equal(golem.active, true);
  assert.equal(golem.hp, 8);

  for (let i = 1; i <= 8; i++) {
    p.x = golem.x + 40;
    p.y = golem.y - 20;
    p.vy = 280;
    const prevBottom = golem.y + 8;
    const res = resolvePlayerBossCollision(p, golem, [], prevBottom);
    if (i < 8) {
      assert.equal(res, 'stomped');
      assert.equal(golem.hp, 8 - i);
      golem.invulnTimer = 0;
      golem.phase = 'patrol';
    } else {
      assert.equal(res, 'defeated');
      assert.equal(golem.hp, 0);
      assert.equal(golem.phase, 'defeated');
    }
  }

  const mineMobs: Enemy[] = [
    {
      id: 'bat-t',
      kind: 'bat',
      x: 33850,
      y: 316,
      w: 42,
      h: 34,
      vx: 0,
      vy: 0,
      minX: 33750,
      maxX: 34050,
      baseY: 316,
      alive: true,
      koTimer: 0,
      koVy: 0,
      dir: 1,
      phase: 0,
      telegraphTimer: 0,
      grounded: false,
      hitFlash: 0,
    },
    {
      id: 'slime-t',
      kind: 'crystal_slime',
      x: 33400,
      y: 524,
      w: 44,
      h: 36,
      vx: 0,
      vy: 0,
      minX: 33300,
      maxX: 33600,
      baseY: 524,
      alive: true,
      koTimer: 0,
      koVy: 0,
      dir: 1,
      phase: 0,
      telegraphTimer: 0,
      grounded: true,
      hitFlash: 0,
    },
    {
      id: 'ob-t',
      kind: 'ore_beetle',
      x: 33900,
      y: 522,
      w: 44,
      h: 38,
      vx: 0,
      vy: 0,
      minX: 33700,
      maxX: 34050,
      baseY: 522,
      alive: true,
      koTimer: 0,
      koVy: 0,
      dir: 1,
      phase: 0,
      telegraphTimer: 0,
      grounded: true,
      hitFlash: 0,
    },
  ];
  updateEnemies(mineMobs, 0.25, 0.7);
  assert.ok(mineMobs[0].x > 33850);
  assert.notEqual(mineMobs[0].y, 316);
  assert.ok(mineMobs[1].x > 33400);
  assert.ok(mineMobs[2].x > 33900);
});

test('revivePlayerAtCheckpoint restores full HP, checkpoint coords, and preserves progress', () => {
  const p = createInitialPlayer(120, 504, 5);
  p.maxHp = 7; // includes upgraded extra hearts
  p.hp = 0;
  p.lastCheckpointX = 14200;
  p.lastCheckpointY = 480;
  p.checkpointReached = true;
  p.x = 16850;
  p.y = 740;
  p.vx = 320;
  p.vy = 610;
  p.grounded = true;
  p.onWall = 1;
  p.standingPlatformId = 'mp-1';
  p.coyoteTimer = 0.08;
  p.jumpBufferTimer = 0.1;
  p.dashBufferTimer = 0.05;
  p.dashTimer = 0.12;
  p.dashCooldown = 0.9;
  p.doubleJumpReady = false;
  p.invulnTimer = 0;
  p.hurtTimer = 0.4;
  p.hitFlashTimer = 0.2;
  p.scaleX = 1.25;
  p.scaleY = 0.78;
  p.mood = 'hurt';
  p.coins = 84;
  p.gold = 42;
  p.score = 12350;
  p.stomps = 19;
  p.upgrades.speed_boots = 2;
  p.upgrades.extra_heart = 2;

  revivePlayerAtCheckpoint(p);

  assert.equal(p.hp, 7);
  assert.equal(p.maxHp, 7);
  assert.equal(p.x, 14200);
  assert.equal(p.y, 480);
  assert.equal(p.vx, 0);
  assert.equal(p.vy, 0);
  assert.equal(p.grounded, false);
  assert.equal(p.onWall, 0);
  assert.equal(p.standingPlatformId, null);
  assert.equal(p.coyoteTimer, 0);
  assert.equal(p.jumpBufferTimer, 0);
  assert.equal(p.dashBufferTimer, 0);
  assert.equal(p.dashTimer, 0);
  assert.equal(p.dashCooldown, 0);
  assert.equal(p.doubleJumpReady, true);
  assert.equal(p.invulnTimer, 2.0);
  assert.equal(p.hurtTimer, 0);
  assert.equal(p.hitFlashTimer, 0);
  assert.equal(p.scaleX, 1);
  assert.equal(p.scaleY, 1);
  assert.equal(p.mood, 'idle');

  // Run progress stays intact
  assert.equal(p.coins, 84);
  assert.equal(p.gold, 42);
  assert.equal(p.score, 12350);
  assert.equal(p.stomps, 19);
  assert.equal(p.checkpointReached, true);
  assert.equal(p.upgrades.speed_boots, 2);
  assert.equal(p.upgrades.extra_heart, 2);
});

test('Ore Golem shoots escalating diamond projectiles and Mines rivals Mystic Forest density', () => {
  const cfg = MAPS[0].minesBoss!;
  const golem = createBossState(cfg);
  golem.active = true;
  golem.phase = 'telegraph';
  golem.phaseTimer = 0.01;
  golem.cycleCount = 0; // next cycleCount = 1 -> ranged volley

  const ev1 = updateBoss(golem, golem.x - 240, 0.02, { isRanged: true, playerCenterY: golem.y + 70 });
  assert.equal(ev1.shotDiamonds.length, 2);

  // Drop to <= 5 HP -> 3 shards
  golem.hp = 5;
  golem.phase = 'telegraph';
  golem.phaseTimer = 0.01;
  golem.cycleCount = 3; // next cycleCount = 4 -> 4 % 3 === 1
  const ev2 = updateBoss(golem, golem.x - 240, 0.02, { isRanged: true, playerCenterY: golem.y + 70 });
  assert.equal(ev2.shotDiamonds.length, 3);

  // Drop to <= 3 HP -> 4 shards
  golem.hp = 3;
  golem.phase = 'telegraph';
  golem.phaseTimer = 0.01;
  golem.cycleCount = 6; // next cycleCount = 7 -> 7 % 3 === 1
  const ev3 = updateBoss(golem, golem.x - 240, 0.02, { isRanged: true, playerCenterY: golem.y + 70 });
  assert.equal(ev3.shotDiamonds.length, 4);

  // Slam shoots 2 low dodgable side shards
  golem.phase = 'hop';
  golem.y = golem.baseY + 2;
  golem.vy = 200;
  const slamEv = updateBoss(golem, golem.x - 100, 0.02, { isRanged: true });
  assert.equal(slamEv.slammed, true);
  assert.equal(slamEv.shotDiamonds.length, 2);

  // Projectile motion & collision
  const p = createInitialPlayer(43500, 500, 5);
  const shards = [
    {
      id: 'd1',
      x: 43510,
      y: 510,
      w: 24,
      h: 24,
      vx: -300,
      vy: 0,
      angle: 0,
      spin: -6,
      life: 3,
      color: 'cyan' as const,
    },
  ];
  updateDiamondProjectiles(shards, 42960, 44360, 560, 1 / 60);
  assert.ok(shards[0].x < 43510);
  const hit = resolvePlayerDiamondCollision(p, shards);
  assert.ok(hit);
  assert.equal(p.hp, 4);
  assert.equal(shards.length, 0);

  // Mines has at least as many enemies as Mystic Forest
  const forestCount = MAPS[0].enemies.filter((e) => e.x >= 17280 && e.x < 31200).length;
  const minesCount = MAPS[0].enemies.filter((e) => e.x >= 32200 && e.x < 42940).length;
  assert.ok(minesCount >= forestCount, `Expected mines (${minesCount}) >= forest (${forestCount})`);
});

test('Level 2 (candy-clouds) has transition merchant, long harder dark storm biome, unique styling, and valid bridges', () => {
  const level2 = MAPS[1];
  assert.equal(level2.id, 'candy-clouds');
  assert.equal(level2.unlocked, true);
  assert.equal(level2.biomeMode, 'candy');
  assert.equal(level2.worldWidth, 38520);
  assert.equal(level2.goal.x, 38160);
  assert.equal(level2.difficulty, 'Средний');

  // No lava or piranha rivers in Level 2, and it hosts the dedicated Candy Fly boss arena
  assert.ok(!level2.lavaPools || level2.lavaPools.length === 0);
  assert.ok(!level2.riverPools || level2.riverPools.length === 0);
  assert.ok(!level2.boss);
  assert.ok(!level2.minesBoss);
  assert.ok(level2.candyArena);
  assert.ok(level2.candyBoss);
  assert.equal(level2.candyBoss.name, 'Конфетная муха');
  assert.equal(level2.candyBoss.maxHp, 10);

  // Elevated boss arena has lots of one-way platforms and bounce pads for aerial fighting
  const arenaOneWays = level2.blocks.filter(
    (b) => b.oneWay && b.x >= level2.candyArena!.arenaStartX && b.x + b.w <= level2.candyArena!.arenaEndX
  );
  const arenaBounces = level2.blocks.filter(
    (b) => b.kind === 'bounce' && b.x >= level2.candyArena!.arenaStartX && b.x + b.w <= level2.candyArena!.arenaEndX
  );
  assert.ok(arenaOneWays.length >= 10, `Expected >= 10 elevated arena platforms, got ${arenaOneWays.length}`);
  assert.ok(arenaBounces.length >= 4, `Expected >= 4 arena bounce pads, got ${arenaBounces.length}`);

  // Merchants placed before the dark storm biome and before entering Paradise Gardens
  assert.ok(level2.merchants && level2.merchants.length === 2);
  assert.equal(level2.merchants[0].id, 'm-candy-storm');
  assert.equal(level2.merchants[0].x, 11460);
  assert.equal(level2.merchants[0].y, 506);
  assert.equal(level2.merchants[1].id, 'm-paradise-gate');
  assert.equal(level2.merchants[1].x, 26575);
  assert.equal(level2.merchants[1].y, 484);

  // Nine scenic checkpoints spaced across candy, storm, boss pre-terrace, and Paradise Gardens
  assert.equal(level2.checkpoint.x, 3100);
  assert.equal(level2.secondCheckpoint?.x, 6120);
  assert.equal(level2.thirdCheckpoint?.x, 9020);
  assert.equal(level2.fourthCheckpoint?.x, 12160);
  assert.equal(level2.fifthCheckpoint?.x, 15360);
  assert.equal(level2.sixthCheckpoint?.x, 18520);
  assert.equal(level2.seventhCheckpoint?.x, 24455);
  assert.equal(level2.eighthCheckpoint?.x, 26905);
  assert.equal(level2.ninthCheckpoint?.x, 32290);

  // Distinct multi-elevation cloud & marble terrace design (not a single flat ground plane)
  const grounds = level2.blocks
    .filter((b) => b.kind === 'ground')
    .sort((a, b) => a.x - b.x);
  const distinctGroundHeights = new Set(grounds.map((g) => g.y));
  assert.ok(
    distinctGroundHeights.size >= 8,
    `Expected varied ground island heights (>= 8), got ${distinctGroundHeights.size}`
  );

  // All blocks and moving platforms use candy, candy_storm, or paradise styling
  assert.ok(
    level2.blocks.every((b) => b.style === 'candy' || b.style === 'candy_storm' || b.style === 'paradise')
  );
  assert.ok(
    level2.movingPlatforms.every((p) => p.style === 'candy' || p.style === 'candy_storm' || p.style === 'paradise')
  );
  assert.ok(
    level2.blocks.filter((b) => b.x >= 11995 && b.x < 26520).every((b) => b.style === 'candy_storm'),
    'All storm biome blocks should use candy_storm style'
  );
  assert.ok(
    level2.blocks.filter((b) => b.x >= 26520).every((b) => b.style === 'paradise'),
    'All Paradise Gardens blocks should use paradise style'
  );
  assert.ok(
    level2.movingPlatforms.filter((p) => p.baseX >= 11995 && p.baseX < 26520).every((p) => p.style === 'candy_storm'),
    'All storm biome moving platforms should use candy_storm style'
  );
  assert.ok(
    level2.movingPlatforms.filter((p) => p.baseX >= 26520).every((p) => p.style === 'paradise'),
    'All Paradise Gardens moving platforms should use paradise style'
  );

  // All 3 pastel candy, 3 dark storm, and 3 paradise garden enemies are present
  const kinds = new Set(level2.enemies.map((e) => e.kind));
  assert.ok(kinds.has('gummy_bear'));
  assert.ok(kinds.has('candy_puff'));
  assert.ok(kinds.has('lollipop_hopper'));
  assert.ok(kinds.has('dark_gummy_bear'));
  assert.ok(kinds.has('storm_puff'));
  assert.ok(kinds.has('licorice_hopper'));
  assert.ok(kinds.has('garden_beetle'));
  assert.ok(kinds.has('cherub_puff'));
  assert.ok(kinds.has('lotus_hopper'));

  const pastelCount = level2.enemies.filter((e) => e.x < 11900).length;
  const stormCount = level2.enemies.filter((e) => e.x >= 11900 && e.x < 26520).length;
  const paradiseCount = level2.enemies.filter((e) => e.x >= 26520).length;
  assert.ok(stormCount > pastelCount, `Expected storm enemies (${stormCount}) > pastel (${pastelCount})`);
  assert.ok(paradiseCount >= 24, `Expected >= 24 Paradise Gardens enemies, got ${paradiseCount}`);

  // Paradise gate merchant sits outside boss arena exit gate and before the garden arch
  const paradiseMerchant = level2.merchants?.find((m) => m.id === 'm-paradise-gate');
  assert.ok(paradiseMerchant, 'Expected Paradise Gardens gate merchant');
  assert.equal(paradiseMerchant.theme, 'paradise');
  assert.ok(
    paradiseMerchant.x >= level2.candyArena!.arenaEndX + 120,
    'Paradise merchant should sit safely outside the boss exit gate'
  );

  // Every Paradise Gardens coin crate has generous clearance above its supporting platform
  const paradiseCrates = level2.blocks.filter((b) => b.style === 'paradise' && b.kind === 'crate');
  const paradisePlatforms = level2.blocks.filter(
    (b) => b.style === 'paradise' && (b.kind === 'stone' || b.kind === 'ground')
  );
  for (const crate of paradiseCrates) {
    const under = paradisePlatforms
      .filter((p) => p.x < crate.x + crate.w && p.x + p.w > crate.x && p.y >= crate.y + crate.h)
      .sort((a, b) => a.y - b.y)[0];
    assert.ok(under, `Expected platform under crate ${crate.id}`);
    const clearance = under.y - (crate.y + crate.h);
    assert.ok(
      clearance >= PHYSICS.playerH + 24,
      `Crate ${crate.id} clearance (${clearance}px) is too low for player height (${PHYSICS.playerH}px)`
    );
  }

  // Every ground-to-ground gap is comfortably jumpable or bridged by moving platforms / floating islands / columns
  const bridgeBlocks = level2.blocks.filter((b) => b.oneWay || b.kind === 'pipe');
  for (let i = 1; i < grounds.length; i++) {
    const prevEnd = grounds[i - 1].x + grounds[i - 1].w;
    const nextStart = grounds[i].x;
    const gap = nextStart - prevEnd;
    const maxEasyGap = nextStart >= 11900 && nextStart < 26520 ? 190 : 140;
    if (gap > maxEasyGap) {
      const spans = [
        ...level2.movingPlatforms.map((mp) => ({
          start: mp.baseX - mp.rangeX,
          end: mp.baseX + mp.w + mp.rangeX,
        })),
        ...bridgeBlocks.map((b) => ({ start: b.x, end: b.x + b.w })),
      ].sort((a, b) => a.start - b.start);
      let coveredUntil = prevEnd;
      const maxHop = 175;
      for (const s of spans) {
        if (s.end <= coveredUntil) continue;
        if (s.start <= coveredUntil + maxHop) {
          coveredUntil = Math.max(coveredUntil, s.end);
        }
      }
      assert.ok(
        coveredUntil + maxHop >= nextStart,
        `Wide gap (${gap}px) from ${prevEnd} to ${nextStart} is not bridged (reached ${coveredUntil})`
      );
    } else {
      assert.ok(gap <= maxEasyGap, `Expected gap <= ${maxEasyGap}px, got ${gap}px`);
    }
  }
});

test('candy biomes, storm biomes, music modes, and candy enemies behave properly', () => {
  assert.equal(getCandyBiomeAtX(100).name, 'Розовые облака');
  assert.equal(getCandyBiomeAtX(3800).name, 'Сахарная вата');
  assert.equal(getCandyBiomeAtX(7200).name, 'Леденцовая роща');
  assert.equal(getCandyBiomeAtX(9800).name, 'Конфетный пик');
  assert.equal(getCandyBiomeAtX(11500).name, 'Грозовая застава');
  assert.equal(getCandyBiomeAtX(12500).name, 'Штормовые тучи');
  assert.equal(getCandyBiomeAtX(16000).name, 'Лакричная бездна');
  assert.equal(getCandyBiomeAtX(19000).name, 'Чёрный зефир');
  assert.equal(getCandyBiomeAtX(21000).name, 'Эпицентр бури');
  assert.equal(getCandyBiomeAtX(25000).name, 'Гнездо мухи');
  assert.equal(getCandyBiomeAtX(27000).name, 'Райские сады');
  assert.equal(getCandyBiomeAtX(29200).name, 'Золотая терраса');
  assert.equal(getCandyBiomeAtX(31500).name, 'Долина фонтанов');
  assert.equal(getCandyBiomeAtX(33800).name, 'Зеркальные пруды');
  assert.equal(getCandyBiomeAtX(36800).name, 'Небесная роща');
  assert.equal(getCandyBiomeAtX(100).candy, 1);
  assert.equal(getCandyBiomeAtX(100).candyStorm, 0);
  assert.equal(getCandyBiomeAtX(100).paradise, 0);
  assert.ok(getCandyBiomeAtX(11890).candyStorm > 0 && getCandyBiomeAtX(11890).candyStorm < 1);
  assert.equal(getCandyBiomeAtX(12500).candyStorm, 1);
  assert.equal(getCandyBiomeAtX(27000).paradise, 1);
  assert.equal(getCandyBiomeAtX(27000).candyStorm, 0);
  assert.equal(getBiomeBlendAtX(100).candy, 0);

  assert.equal(selectMusicMode('playing', false, false, false, false, true, false), 'candy');
  assert.equal(selectMusicMode('playing', false, false, false, false, true, true), 'candy_storm');
  assert.equal(selectMusicMode('playing', false, false, false, false, true, false, true), 'paradise');
  assert.equal(selectMusicMode('playing', false, true, false, false, true, false, true), 'boss');
  assert.equal(selectMusicMode('playing', false, true, false, false, true, true), 'boss');
  assert.equal(selectMusicMode('title', false, false, false, false, true, true), 'off');

  const bear = {
    id: 'tb',
    kind: 'gummy_bear' as const,
    x: 200,
    y: 520,
    w: 44,
    h: 40,
    vx: 0,
    vy: 0,
    minX: 100,
    maxX: 300,
    baseY: 520,
    dir: 1 as const,
    alive: true,
    koTimer: 0,
    koVy: 0,
    phase: 0,
    hopTimer: 0,
    telegraphTimer: 0,
    grounded: true,
    hitFlash: 0,
  };
  const puff = {
    id: 'tp',
    kind: 'candy_puff' as const,
    x: 200,
    y: 440,
    w: 48,
    h: 36,
    vx: 0,
    vy: 0,
    minX: 100,
    maxX: 300,
    baseY: 440,
    dir: -1 as const,
    alive: true,
    koTimer: 0,
    koVy: 0,
    phase: 0,
    hopTimer: 0,
    telegraphTimer: 0,
    grounded: false,
    hitFlash: 0,
  };
  const hopper = {
    id: 'th',
    kind: 'lollipop_hopper' as const,
    x: 200,
    y: 514,
    w: 40,
    h: 46,
    vx: 0,
    vy: 0,
    minX: 100,
    maxX: 300,
    baseY: 514,
    dir: 1 as const,
    alive: true,
    koTimer: 0,
    koVy: 0,
    phase: 1.9,
    hopTimer: 0.01,
    telegraphTimer: 0,
    grounded: true,
    hitFlash: 0,
  };
  const darkBear = {
    ...bear,
    id: 'tdb',
    kind: 'dark_gummy_bear' as const,
  };
  const stormPuff = {
    ...puff,
    id: 'tsp',
    kind: 'storm_puff' as const,
  };
  const licoriceHopper = {
    ...hopper,
    id: 'tlh',
    kind: 'licorice_hopper' as const,
    phase: 1.15,
    hopTimer: 0.01,
  };

  updateEnemies([bear, puff, hopper, darkBear, stormPuff, licoriceHopper], 0.05, 1.0);
  assert.ok(bear.x > 200, 'gummy_bear should move forward');
  assert.ok(puff.x < 200, 'candy_puff should float forward');
  assert.ok(hopper.telegraphTimer > 0, 'lollipop_hopper should telegraph before hopping');
  assert.ok(darkBear.x > 200, 'dark_gummy_bear should move forward');
  assert.ok(stormPuff.x < 200, 'storm_puff should float forward');
  assert.ok(licoriceHopper.telegraphTimer > 0, 'licorice_hopper should telegraph before hopping');

  const drop = maybeCreateHeartPickup(puff, 'h-puff', () => 0.01);
  assert.ok(drop);
  assert.equal(drop.hover, true, 'candy_puff heart drops should hover');

  const stormDrop = maybeCreateHeartPickup(stormPuff, 'h-storm-puff', () => 0.01);
  assert.ok(stormDrop);
  assert.equal(stormDrop.hover, true, 'storm_puff heart drops should hover');

  const gardenBeetle = {
    id: 'tgb',
    kind: 'garden_beetle' as const,
    x: 200,
    y: 480,
    w: 44,
    h: 36,
    vx: 0,
    vy: 0,
    minX: 100,
    maxX: 300,
    baseY: 480,
    phase: 0,
    alive: true,
    koTimer: 0,
    koVy: 0,
    dir: 1 as const,
    telegraphTimer: 0,
    grounded: true,
    hitFlash: 0,
  };
  const cherubPuff = {
    ...gardenBeetle,
    id: 'tcp',
    kind: 'cherub_puff' as const,
    y: 340,
    w: 48,
    h: 38,
    baseY: 340,
    dir: -1 as const,
    grounded: false,
  };
  const lotusHopper = {
    ...gardenBeetle,
    id: 'tlh',
    kind: 'lotus_hopper' as const,
    y: 440,
    w: 42,
    h: 44,
    baseY: 440,
    phase: 1.5,
    hopTimer: 0.01,
  };

  updateEnemies([gardenBeetle, cherubPuff, lotusHopper], 0.05, 1.0);
  assert.ok(gardenBeetle.x > 200, 'garden_beetle should patrol calmly forward');
  assert.ok(cherubPuff.x < 200, 'cherub_puff should float gently forward');
  assert.ok(lotusHopper.telegraphTimer > 0, 'lotus_hopper should telegraph before hopping');

  const cherubDrop = maybeCreateHeartPickup(cherubPuff, 'h-cherub', () => 0.01);
  assert.ok(cherubDrop);
  assert.equal(cherubDrop.hover, true, 'cherub_puff heart drops should hover');
});

test('Candy Fly boss has 10 HP, shoots cotton candy, pauses 1s before dashing for 2 HP damage', () => {
  const level2 = MAPS[1];
  const cfg = level2.candyBoss!;
  const fly = createBossState(cfg, {
    arenaFloorY: level2.candyArena!.floorY,
    flyMinY: 112,
    flyMaxY: level2.candyArena!.floorY - cfg.h - 24,
  });
  assert.equal(fly.maxHp, 10);
  assert.equal(fly.hp, 10);

  // Trigger fight
  const wake = updateCandyFlyBoss(fly, cfg.triggerX + 40, 320, 1 / 60);
  assert.equal(wake.roared, true);
  assert.equal(fly.active, true);
  assert.equal(fly.phase, 'patrol');

  // Step through hovering until she shoots cotton candy AND enters 1s dash telegraph
  let sawShot = false;
  let sawTelegraph = false;
  for (let i = 0; i < 400; i++) {
    const ev = updateCandyFlyBoss(fly, 25300, 320, 1 / 60);
    if (ev.shotCotton.length > 0) sawShot = true;
    if (ev.telegraphed) {
      sawTelegraph = true;
      break;
    }
  }
  assert.ok(sawShot, 'Candy Fly should fire cotton candy projectiles while fluttering');
  assert.ok(sawTelegraph, 'Candy Fly should enter telegraph pause before dashing');
  assert.equal(fly.phase, 'telegraph');
  assert.equal(fly.vx, 0);
  assert.equal(fly.vy, 0);
  assert.ok(Math.abs(fly.phaseTimer - 1.0) < 0.05, `Expected ~1.0s pause, got ${fly.phaseTimer}`);

  // Confirm she stays frozen during the 1-second pause and then dashes
  let sawDash = false;
  for (let i = 0; i < 70; i++) {
    const ev = updateCandyFlyBoss(fly, 25300, 320, 1 / 60);
    if (i < 50) {
      assert.equal(fly.vx, 0, 'Fly must pause stationary before dashing');
      assert.equal(fly.vy, 0, 'Fly must pause stationary before dashing');
    }
    if (ev.dashed) {
      sawDash = true;
      break;
    }
  }
  assert.ok(sawDash, 'Candy Fly should launch a dash after pausing for 1 second');
  assert.equal(fly.phase, 'dash');
  assert.ok(Math.hypot(fly.vx, fly.vy) >= 600, 'Dash should be a fast burst');

  // Dash impact deals 2 HP immediately!
  const player = createInitialPlayer(fly.x + 30, fly.y + 30, 5);
  const dashRes = resolvePlayerFlyBossCollision(player, fly, [], player.y + player.h);
  assert.equal(dashRes, 'dash_hurt');
  assert.equal(player.hp, 3, 'Dash hit must deal 2 HP damage immediately');
  assert.equal(player.damageTaken, 2);

  // Cotton candy projectile moves and deals 1 HP damage
  const p2 = createInitialPlayer(25500, 300, 5);
  const shots = [
    {
      id: 'ct-1',
      x: 25510,
      y: 310,
      w: 28,
      h: 28,
      vx: -300,
      vy: 0,
      angle: 0,
      spin: -4.8,
      life: 3,
      wobblePhase: 0,
    },
  ];
  updateCottonProjectiles(shots, 24820, 26420, 484, 1 / 60);
  assert.ok(shots[0].x < 25510);
  const cHit = resolvePlayerCottonCollision(p2, shots);
  assert.ok(cHit);
  assert.equal(p2.hp, 4);

  // Exactly 10 stomps defeat the Candy Fly boss
  fly.phase = 'patrol';
  fly.x = 25400;
  fly.y = 260;
  const stomper = createInitialPlayer(25430, 260 - 52, 5);
  for (let i = 1; i <= 10; i++) {
    fly.invulnTimer = 0;
    fly.phase = 'patrol';
    stomper.x = fly.x + 30;
    stomper.y = fly.y - 36;
    stomper.vy = 220;
    const prevBottom = fly.y + 4;
    const res = resolvePlayerFlyBossCollision(stomper, fly, [], prevBottom);
    if (i < 10) {
      assert.equal(res, 'stomped');
      assert.equal(fly.hp, 10 - i);
    } else {
      assert.equal(res, 'defeated');
      assert.equal(fly.hp, 0);
      assert.equal(fly.phase, 'defeated');
    }
  }
});

test('checkpoint registry lists all 10 spots per level, unlocks sequentially, isolates maps, and survives bad storage', () => {
  const memory = new Map<string, string>();
  const storage: CheckpointStorageLike = {
    getItem: (k) => memory.get(k) ?? null,
    setItem: (k, v) => {
      memory.set(k, v);
    },
  };

  const level1 = MAPS[0];
  const level2 = MAPS[1];

  const l1List = getMapCheckpoints(level1);
  const l2List = getMapCheckpoints(level2);
  assert.equal(l1List.length, 10);
  assert.equal(l2List.length, 10);
  assert.equal(l1List[0].id, 'start');
  assert.equal(l1List[0].progressPercent, 0);
  assert.equal(l1List[2].label, 'Замок');
  assert.equal(l1List[4].label, 'Лес');
  assert.equal(l2List[4].label, 'Шторм');
  assert.equal(l2List[7].label, 'Гнездо');
  assert.equal(l2List[8].label, 'Сады');
  assert.equal(l2List[9].label, 'Роща');

  // Verify boss-gate boundary expectations for skipping past defeated bosses
  assert.ok(l1List[3].x < level1.castle!.arenaEndX);
  assert.ok(l1List[4].x >= level1.castle!.arenaEndX);
  assert.ok(l2List[7].x < level2.candyArena!.arenaEndX);
  assert.ok(l2List[8].x >= level2.candyArena!.arenaEndX);

  // Initially only 'start' is unlocked on both maps
  assert.deepEqual(getUnlockedCheckpointIds(level1, storage), ['start']);
  assert.deepEqual(getUnlockedCheckpointIds(level2, storage), ['start']);

  // Unlocking cp4 on Level 1 unlocks start..cp4 and keeps Level 2 untouched
  const unlockedL1 = unlockCheckpointForMap(level1, 'cp4', storage);
  assert.deepEqual(unlockedL1, ['start', 'cp1', 'cp2', 'cp3', 'cp4']);
  assert.deepEqual(getUnlockedCheckpointIds(level1, storage), ['start', 'cp1', 'cp2', 'cp3', 'cp4']);
  assert.deepEqual(getUnlockedCheckpointIds(level2, storage), ['start']);

  // Unlocking cp8 (Paradise Gardens) on Level 2 persists independently
  unlockCheckpointForMap(level2, 'cp8', storage);
  assert.deepEqual(getUnlockedCheckpointIds(level2, storage), [
    'start',
    'cp1',
    'cp2',
    'cp3',
    'cp4',
    'cp5',
    'cp6',
    'cp7',
    'cp8',
  ]);

  // Corrupted JSON storage falls back gracefully to ['start']
  const badStorage: CheckpointStorageLike = {
    getItem: () => '{broken json',
    setItem: () => {},
  };
  assert.deepEqual(getUnlockedCheckpointIds(level1, badStorage), ['start']);
});

