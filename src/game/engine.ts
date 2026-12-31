import { GameAudio } from './audio';
import { getBiomeBlendAtX, getCandyBiomeAtX } from './biomes';
import {
  getCheckpointLabel,
  getMapCheckpoints,
  getUnlockedCheckpointIds,
  unlockCheckpointForMap,
} from './checkpoints';
import {
  drawCandyCheckpoint,
  drawCandyFlyBoss,
  drawCandyGoalFlag,
  drawCandySkyAndParallax,
  drawCandyStormCheckpoint,
  drawCandyStormExitGate,
  drawCandyStormGoalFlag,
  drawCandyStormSkyAndParallax,
  drawCottonProjectile,
} from './drawCandy';
import {
  drawParadiseAmbientPetals,
  drawParadiseCheckpoint,
  drawParadiseGoalFlag,
  drawParadiseSkyAndParallax,
} from './drawParadise';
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
import { getCharacterById } from './characters';
import { getDayNightState } from './dayNight';
import {
  drawCastleGate,
  drawCastleInteriorBg,
  drawCastleProps,
  drawDragonBoss,
  drawLavaPool,
} from './drawCastle';
import {
  drawCastleExitGate,
  drawForestButterfliesWorld,
  drawMysticForestBg,
  drawRewardDrop,
} from './drawForest';
import {
  drawDiamondProjectile,
  drawMinesBg,
  drawMinesEntranceShaft,
  drawMinesExitGate,
  drawOreGolemBoss,
} from './drawMines';
import {
  drawMerchantStall,
  drawPiranha,
  drawRiverPool,
} from './drawMerchant';
import { drawLabubu } from './drawLabubu';
import {
  drawBlock,
  drawCheckpoint,
  drawCoin,
  drawDecor,
  drawEnemy,
  drawGoalFlag,
  drawHeartPickup,
  drawMovingPlatform,
  drawSkyAndParallax,
} from './drawWorld';
import { getMapById } from './maps';
import { selectMusicMode } from './music';
import {
  PHYSICS,
  collectHeartPickups,
  collectRewardDrops,
  computeProgress,
  createBossRewardDrops,
  createInitialPlayer,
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
  findNearbyMerchant,
  purchaseUpgrade,
} from './shop';
import {
  SupabaseMultiplayerClient,
  isValidRoomCode,
  loadSavedNickname,
  sanitizeNickname,
  sanitizeRoomCode,
  saveNickname,
  type BossKey,
  type BossUpdateEvent,
  type EntityClaimEvent,
  type RemotePlayerPayload,
  type RoomRow,
  type RoomStartEvent,
} from './multiplayer';
import type {
  Block,
  BossState,
  Checkpoint,
  Coin,
  CottonProjectile,
  DiamondProjectile,
  Enemy,
  GameOutcome,
  GamePhase,
  HeartPickup,
  HudSnapshot,
  InputState,
  LabubuId,
  MapDefinition,
  MerchantDef,
  MovingPlatform,
  PiranhaState,
  PlayerState,
  PlayerMood,
  RewardDrop,
  ShopUpgradeId,
} from './types';

interface RemotePlayerState {
  id: string;
  nickname: string;
  characterId: LabubuId;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  mood: PlayerMood;
  runCycle: number;
  earLag: number;
  medalSwing: number;
  scaleX: number;
  scaleY: number;
  blinking: boolean;
  hitFlash: boolean;
  grounded: boolean;
  lastSeenAt: number;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  gravity: number;
  shape: 'circle' | 'star';
}

interface FloatingText {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  text: string;
  color: string;
}

const PARTICLE_POOL_SIZE = 160;
const FLOAT_TEXT_POOL_SIZE = 16;
const BEST_SCORE_PREFIX = 'labubu_parkour_best_v1_';

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
}

export class LabubuGameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private audio = new GameAudio();

  private rafId: number | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private lastTimestamp = 0;
  private worldTime = 0;
  private runElapsed = 0;
  private hitstopTimer = 0;
  private defeatDelayTimer = 0;
  private reviveUsed = false;
  private trauma = 0;
  private hudEmitAccum = 0;

  private viewW = 1280;
  private viewH = 720;
  private worldScale = 1;
  private camX = 0;
  private camY = 0;
  private camVx = 0;
  private camVy = 0;
  private camLookAhead = 72;

  private phase: GamePhase = 'title';
  private outcome: GameOutcome = 'none';
  private characterId: LabubuId = 'cocoa';
  private startingHp: 3 | 5 | 7 = 3;
  private selectedCheckpointId = 'start';
  private unlockedCheckpointIds: string[] = ['start'];
  private map: MapDefinition = getMapById('sunny-meadow');

  private blocks: Block[] = [];
  private platforms: MovingPlatform[] = [];
  private coins: Coin[] = [];
  private hearts: HeartPickup[] = [];
  private rewardDrops: RewardDrop[] = [];
  private heartCounter = 0;
  private enemies: Enemy[] = [];
  private checkpoint: Checkpoint = { x: 0, y: 0, activated: false };
  private secondCheckpoint: Checkpoint | null = null;
  private thirdCheckpoint: Checkpoint | null = null;
  private fourthCheckpoint: Checkpoint | null = null;
  private fifthCheckpoint: Checkpoint | null = null;
  private sixthCheckpoint: Checkpoint | null = null;
  private seventhCheckpoint: Checkpoint | null = null;
  private eighthCheckpoint: Checkpoint | null = null;
  private ninthCheckpoint: Checkpoint | null = null;
  private piranhas: PiranhaState[] = [];
  private boss: BossState | null = null;
  private minesBoss: BossState | null = null;
  private candyBoss: BossState | null = null;
  private diamondProjectiles: DiamondProjectile[] = [];
  private diamondSeq = 0;
  private cottonProjectiles: CottonProjectile[] = [];
  private cottonSeq = 0;
  private exitGateOpen = 0;
  private minesExitOpen = 0;
  private candyExitOpen = 0;
  private shopOpen = false;
  private nearbyMerchant: MerchantDef | null = null;
  private totalCoins = 0;
  private player: PlayerState = createInitialPlayer(110, 496);
  private bestScore = 0;
  private isNewBest = false;

  // Fixed zero-GC pools
  private particles: Particle[] = [];
  private particleCursor = 0;
  private floatTexts: FloatingText[] = [];
  private floatCursor = 0;

  // Unified input state
  private keys = new Set<string>();
  private touchLeftIds = new Set<number>();
  private touchRightIds = new Set<number>();
  private touchJumpIds = new Set<number>();
  private jumpQueued = false;
  private dashQueued = false;

  private frozenSnapshot: HudSnapshot | null = null;
  private nickname = '';
  private multiplayer: SupabaseMultiplayerClient;
  private remotePlayers = new Map<string, RemotePlayerState>();
  private lastKnownRunVersion = 0;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.canvas = document.createElement('canvas');
    this.canvas.setAttribute('data-testid', 'game-canvas');
    this.canvas.style.display = 'block';
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.canvas.tabIndex = 0;
    this.canvas.style.outline = 'none';
    container.appendChild(this.canvas);

    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas2D context unavailable');
    this.ctx = ctx;

    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        life: 0,
        maxLife: 1,
        size: 4,
        color: '#fff',
        gravity: 400,
        shape: 'circle',
      });
    }

    for (let i = 0; i < FLOAT_TEXT_POOL_SIZE; i++) {
      this.floatTexts.push({
        active: false,
        x: 0,
        y: 0,
        vy: -55,
        life: 0,
        maxLife: 0.9,
        text: '',
        color: '#fff',
      });
    }

    this.nickname = loadSavedNickname();
    this.multiplayer = new SupabaseMultiplayerClient(
      {
        onSnapshot: () => this.emitHud(true),
        onInitialRoomState: (room) => this.handleInitialRoomState(room),
        onRemotePlayer: (payload) => this.handleRemotePlayer(payload),
        onRemotePlayerLeft: (playerId) => {
          this.remotePlayers.delete(playerId);
        },
        onEntityClaimed: (event) => this.handleRemoteEntityClaimed(event),
        onBossUpdate: (event) => this.handleRemoteBossUpdate(event),
        onHeartSpawn: (heart) => this.handleRemoteHeartSpawn(heart),
        onRoomStateChanged: (event) => this.handleRoomStateChanged(event),
      },
      this.nickname,
      this.characterId
    );

    this.loadLevelState(this.map.id);
    this.syncBodyState('title');
    this.bindEvents();
    this.handleResize();
    this.emitHud(true);

    // Respect ?map=<id> and ?autostart=1 (and optional ?warp=gate|lava|boss for instant inspection)
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const mapParam = params.get('map');
      if (mapParam) {
        this.map = getMapById(mapParam);
        this.loadLevelState(this.map.id);
        this.emitHud(true);
      }
      if (params.get('autostart') === '1') {
        this.startGame();
        const warp = params.get('warp');
        if (warp === 'gate' && this.map.castle) {
          this.warpPlayer(this.map.castle.gateX - 180, this.map.castle.floorY - PHYSICS.playerH);
        } else if (warp === 'lava' && this.map.lavaPools && this.map.lavaPools.length > 0) {
          this.warpPlayer(this.map.lavaPools[0].x - 90, this.map.castle ? this.map.castle.floorY - PHYSICS.playerH : this.map.spawnY);
        } else if (warp === 'tower') {
          this.warpPlayer(11310, this.map.castle ? this.map.castle.floorY - PHYSICS.playerH : this.map.spawnY);
        } else if (warp === 'forge') {
          this.warpPlayer(12590, this.map.castle ? this.map.castle.floorY - PHYSICS.playerH : this.map.spawnY);
        } else if (warp === 'chasm') {
          this.warpPlayer(14490, this.map.castle ? this.map.castle.floorY - PHYSICS.playerH : this.map.spawnY);
        } else if (warp === 'royal') {
          this.warpPlayer(15290, this.map.castle ? this.map.castle.floorY - PHYSICS.playerH : this.map.spawnY);
        } else if (warp === 'boss' && this.map.boss) {
          this.warpPlayer(this.map.boss.triggerX + 30, this.map.castle ? this.map.castle.floorY - PHYSICS.playerH : this.map.spawnY);
          this.boss!.active = true;
          this.boss!.phase = 'patrol';
          this.boss!.phaseTimer = 1.4;
        } else if (warp === 'exit' && this.map.castle) {
          const floorY = this.map.castle.floorY;
          if (this.boss) {
            this.boss.active = true;
            this.boss.hp = 0;
            this.boss.phase = 'defeated';
            this.rewardDrops = createBossRewardDrops(this.boss.x + this.boss.w / 2, floorY - 60);
            this.hearts.push({
              id: 'boss-heart',
              x: this.boss.x + this.boss.w / 2,
              y: floorY - 36,
              vx: 0,
              vy: -140,
              hover: false,
              life: 30,
              maxLife: 30,
              grounded: false,
              phase: 0,
            });
          }
          this.exitGateOpen = 1;
          this.warpPlayer(16860, floorY - PHYSICS.playerH);
        } else if (warp === 'forest') {
          if (this.boss) {
            this.boss.hp = 0;
            this.boss.phase = 'defeated';
          }
          this.exitGateOpen = 1;
          this.warpPlayer(17480, 560 - PHYSICS.playerH);
        } else if (warp === 'forest-deep') {
          if (this.boss) {
            this.boss.hp = 0;
            this.boss.phase = 'defeated';
          }
          this.exitGateOpen = 1;
          this.warpPlayer(19260, 560 - PHYSICS.playerH);
        } else if (warp === 'merchant') {
          this.player.coins = 95;
          this.player.gold = 95;
          this.warpPlayer(9355, 560 - PHYSICS.playerH);
          this.nearbyMerchant = findNearbyMerchant(
            this.player.x,
            this.player.w,
            this.player.y,
            this.player.h,
            this.map.merchants ?? []
          );
          if (params.get('shop') === '1' && this.nearbyMerchant) {
            this.shopOpen = true;
          }
          this.emitHud(true);
        } else if (warp === 'merchant-forest') {
          if (this.boss) {
            this.boss.hp = 0;
            this.boss.phase = 'defeated';
          }
          this.exitGateOpen = 1;
          this.player.coins = 120;
          this.player.gold = 120;
          this.warpPlayer(17535, 560 - PHYSICS.playerH);
          this.nearbyMerchant = findNearbyMerchant(
            this.player.x,
            this.player.w,
            this.player.y,
            this.player.h,
            this.map.merchants ?? []
          );
          this.emitHud(true);
        } else if (warp === 'river') {
          if (this.boss) {
            this.boss.hp = 0;
            this.boss.phase = 'defeated';
          }
          this.exitGateOpen = 1;
          this.warpPlayer(20840, 560 - PHYSICS.playerH);
        } else if (warp === 'ruins') {
          if (this.boss) {
            this.boss.hp = 0;
            this.boss.phase = 'defeated';
          }
          this.exitGateOpen = 1;
          this.warpPlayer(23760, 560 - PHYSICS.playerH);
        } else if (warp === 'thicket') {
          if (this.boss) {
            this.boss.hp = 0;
            this.boss.phase = 'defeated';
          }
          this.exitGateOpen = 1;
          this.warpPlayer(26920, 560 - PHYSICS.playerH);
        } else if (warp === 'glade') {
          if (this.boss) {
            this.boss.hp = 0;
            this.boss.phase = 'defeated';
          }
          this.exitGateOpen = 1;
          this.warpPlayer(30120, 560 - PHYSICS.playerH);
        } else if (warp === 'mines') {
          if (this.boss) {
            this.boss.hp = 0;
            this.boss.phase = 'defeated';
          }
          this.exitGateOpen = 1;
          this.warpPlayer(31380, 448 - PHYSICS.playerH);
        } else if (warp === 'mines-boss') {
          if (this.boss) {
            this.boss.hp = 0;
            this.boss.phase = 'defeated';
          }
          this.exitGateOpen = 1;
          this.warpPlayer(43020, 560 - PHYSICS.playerH);
        } else if (warp === 'storm' && this.map.biomeMode === 'candy') {
          this.player.coins = 120;
          this.player.gold = 120;
          this.warpPlayer(11340, 506 - PHYSICS.playerH);
          this.nearbyMerchant = findNearbyMerchant(
            this.player.x,
            this.player.w,
            this.player.y,
            this.player.h,
            this.map.merchants ?? []
          );
          this.emitHud(true);
        } else if (warp === 'candy-boss' && this.map.candyArena) {
          this.warpPlayer(this.map.candyArena.arenaStartX + 120, this.map.candyArena.floorY - PHYSICS.playerH);
          this.emitHud(true);
        } else if (warp === 'paradise' && this.map.biomeMode === 'candy') {
          if (this.candyBoss) {
            this.candyBoss.active = true;
            this.candyBoss.hp = 0;
            this.candyBoss.phase = 'defeated';
          }
          this.candyExitOpen = 1;
          this.warpPlayer(26620, 484 - PHYSICS.playerH);
          this.emitHud(true);
        }
        this.syncMusicMode();
      }
    }

    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private warpPlayer(x: number, y: number): void {
    this.player.x = x;
    this.player.y = y;
    this.player.lastCheckpointX = x;
    this.player.lastCheckpointY = y;
    const viewWorldW = this.viewW / Math.max(0.5, this.worldScale);
    const maxCamX = Math.max(0, this.map.worldWidth - viewWorldW);
    this.camX = Math.max(0, Math.min(maxCamX, x - viewWorldW * 0.28));
    this.camVx = 0;
    this.emitHud(true);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.resizeObserver?.disconnect();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    window.removeEventListener('pagehide', this.onWindowBlur);
    window.removeEventListener('contextmenu', this.onWindowBlur);
    window.removeEventListener('pointerup', this.onGlobalPointerUp);
    window.removeEventListener('pointercancel', this.onGlobalPointerUp);
    window.removeEventListener('touchcancel', this.onWindowBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.multiplayer.destroy();
    this.audio.destroy();
    this.canvas.remove();
  }

  public setCharacter(id: LabubuId): void {
    this.characterId = id;
    void this.multiplayer.updateProfile(this.nickname, this.characterId);
    this.emitHud(true);
  }

  public setNickname(name: string): void {
    this.nickname = saveNickname(name);
    void this.multiplayer.updateProfile(this.nickname, this.characterId);
    this.emitHud(true);
  }

  public getInviteRoomCodeFromUrl(): string | null {
    if (typeof window === 'undefined') return null;
    const raw = new URLSearchParams(window.location.search).get('room');
    if (!raw) return null;
    const clean = sanitizeRoomCode(raw);
    return isValidRoomCode(clean) ? clean : null;
  }

  public async createOnlineRoom(): Promise<boolean> {
    this.remotePlayers.clear();
    return this.multiplayer.createRoom(this.map.id, this.selectedCheckpointId);
  }

  public async joinOnlineRoom(code: string): Promise<boolean> {
    this.remotePlayers.clear();
    return this.multiplayer.joinRoom(code);
  }

  public async leaveOnlineRoom(): Promise<void> {
    this.remotePlayers.clear();
    await this.multiplayer.leaveRoom();
    this.emitHud(true);
  }

  public startOnlineGame(): void {
    if (!this.multiplayer.isConnected()) {
      this.startGame();
      return;
    }
    const snap = this.multiplayer.getSnapshot();
    if (snap.isHost && snap.roomStatus === 'lobby') {
      void this.multiplayer.setRoomStateAsHost(
        this.map.id,
        'playing',
        this.selectedCheckpointId,
        true
      );
      this.startGameInternal(true);
      return;
    }
    // Entering an already-running shared room: sync latest claimed state instead of wiping it
    void this.multiplayer.resyncRoomFromDb().then((room) => {
      this.startGameInternal(false);
      if (room) {
        this.applyRoomStateToWorld(room);
      }
    });
  }

  public resetOnlineRun(): void {
    if (!this.multiplayer.isConnected()) {
      this.startGame();
      return;
    }
    if (this.multiplayer.isHost()) {
      void this.multiplayer.setRoomStateAsHost(
        this.map.id,
        'playing',
        this.selectedCheckpointId,
        true
      );
    }
    this.startGameInternal(true);
  }

  private handleInitialRoomState(room: RoomRow): void {
    this.lastKnownRunVersion = room.run_version;
    this.map = getMapById(room.map_id);
    this.selectedCheckpointId = room.selected_checkpoint_id || 'start';
    this.loadLevelState(this.map.id);
    if (this.selectedCheckpointId !== 'start') {
      this.applyStartCheckpoint(this.selectedCheckpointId);
    }
    this.applyRoomStateToWorld(room);
    if (room.status === 'playing' && !this.multiplayer.isHost()) {
      this.startGameInternal(false);
      this.applyRoomStateToWorld(room);
    } else {
      this.emitHud(true);
    }
  }

  private handleRoomStateChanged(ev: RoomStartEvent): void {
    const isNewRun = ev.reset || ev.runVersion !== this.lastKnownRunVersion;
    this.lastKnownRunVersion = ev.runVersion;
    this.map = getMapById(ev.mapId);
    this.selectedCheckpointId = ev.checkpointId || 'start';
    if (ev.status === 'playing') {
      if (isNewRun || this.phase !== 'playing') {
        this.startGameInternal(false);
      }
      if (!ev.reset) {
        void this.multiplayer.resyncRoomFromDb().then((room) => {
          if (room) this.applyRoomStateToWorld(room);
        });
      }
    } else {
      this.returnToTitle();
    }
  }

  private applyRoomStateToWorld(room: RoomRow): void {
    const coinSet = new Set(room.collected_coins ?? []);
    for (const c of this.coins) {
      if (coinSet.has(c.id)) c.collected = true;
    }

    const crateSet = new Set(room.used_crates ?? []);
    for (const b of this.blocks) {
      if (b.kind === 'crate' && crateSet.has(b.id)) b.used = true;
    }

    const enemySet = new Set(room.defeated_enemies ?? []);
    for (const e of this.enemies) {
      if (enemySet.has(e.id)) {
        e.alive = false;
        e.koTimer = 0;
      }
    }

    const cpSet = new Set(room.activated_checkpoints ?? []);
    const cpSlots: Array<[string, Checkpoint | null]> = [
      ['cp1', this.checkpoint],
      ['cp2', this.secondCheckpoint],
      ['cp3', this.thirdCheckpoint],
      ['cp4', this.fourthCheckpoint],
      ['cp5', this.fifthCheckpoint],
      ['cp6', this.sixthCheckpoint],
      ['cp7', this.seventhCheckpoint],
      ['cp8', this.eighthCheckpoint],
      ['cp9', this.ninthCheckpoint],
    ];
    for (const [id, cp] of cpSlots) {
      if (cp && cpSet.has(id)) {
        cp.activated = true;
        this.player.checkpointReached = true;
      }
    }

    const dropSet = new Set(room.claimed_drops ?? []);
    this.hearts = this.hearts.filter((h) => !dropSet.has(h.id));
    this.rewardDrops = this.rewardDrops.filter((r) => !dropSet.has(r.id));

    const bosses = room.boss_states ?? {};
    const applyBoss = (boss: BossState | null, key: BossKey, openGate: () => void) => {
      if (!boss) return;
      const st = bosses[key];
      if (!st) return;
      boss.hp = Math.max(0, Math.min(boss.maxHp, st.hp));
      if (st.defeated || boss.hp <= 0) {
        boss.hp = 0;
        boss.phase = 'defeated';
        boss.active = false;
        openGate();
      }
    };
    applyBoss(this.boss, 'dragon', () => {
      this.exitGateOpen = 1;
    });
    applyBoss(this.minesBoss, 'ore_golem', () => {
      this.minesExitOpen = 1;
    });
    applyBoss(this.candyBoss, 'candy_fly', () => {
      this.candyExitOpen = 1;
    });
  }

  private handleRemotePlayer(p: RemotePlayerPayload): void {
    const existing = this.remotePlayers.get(p.id);
    const now = this.worldTime;
    if (!existing) {
      this.remotePlayers.set(p.id, {
        id: p.id,
        nickname: sanitizeNickname(p.nickname) || 'Лабубу',
        characterId: p.characterId,
        x: p.x,
        y: p.y,
        targetX: p.x,
        targetY: p.y,
        vx: p.vx,
        vy: p.vy,
        facing: p.facing,
        mood: p.mood,
        runCycle: p.runCycle,
        earLag: p.earLag,
        medalSwing: p.medalSwing,
        scaleX: p.scaleX,
        scaleY: p.scaleY,
        blinking: p.blinking,
        hitFlash: p.hitFlash,
        grounded: p.grounded,
        lastSeenAt: now,
      });
      return;
    }

    // Snap if very far (respawn/checkpoint warp)
    const dist = Math.hypot(p.x - existing.x, p.y - existing.y);
    if (dist > 320) {
      existing.x = p.x;
      existing.y = p.y;
    }
    existing.nickname = sanitizeNickname(p.nickname) || existing.nickname;
    existing.characterId = p.characterId;
    existing.targetX = p.x;
    existing.targetY = p.y;
    existing.vx = p.vx;
    existing.vy = p.vy;
    existing.facing = p.facing;
    existing.mood = p.mood;
    existing.runCycle = p.runCycle;
    existing.earLag = p.earLag;
    existing.medalSwing = p.medalSwing;
    existing.scaleX = p.scaleX;
    existing.scaleY = p.scaleY;
    existing.blinking = p.blinking;
    existing.hitFlash = p.hitFlash;
    existing.grounded = p.grounded;
    existing.lastSeenAt = now;
  }

  private handleRemoteEntityClaimed(ev: EntityClaimEvent): void {
    const isOther = ev.byId !== this.multiplayer.getPlayerId();
    if (ev.kind === 'coin') {
      const coin = this.coins.find((c) => c.id === ev.entityId);
      if (coin && !coin.collected) {
        coin.collected = true;
        if (isOther) {
          this.spawnBurst(coin.x, coin.y, 5, '#fde047', 85, 'star');
        }
      }
    } else if (ev.kind === 'crate') {
      const block = this.blocks.find((b) => b.id === ev.entityId && b.kind === 'crate');
      if (block && !block.used) {
        block.used = true;
        block.bumpTimer = 0.2;
        if (isOther) {
          this.spawnBurst(block.x + block.w / 2, block.y, 8, '#facc15', 130, 'star');
        }
      }
    } else if (ev.kind === 'enemy') {
      const enemy = this.enemies.find((e) => e.id === ev.entityId);
      if (enemy && enemy.alive) {
        enemy.alive = false;
        enemy.koTimer = 0.35;
        enemy.koVy = -220;
        enemy.hitFlash = 0.12;
        if (isOther) {
          this.spawnBurst(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, 10, '#fffaf0', 140, 'star');
          this.spawnFloatingText(enemy.x + enemy.w / 2, enemy.y - 12, ev.byNick, '#fef3c7');
        }
      }
    } else if (ev.kind === 'checkpoint') {
      const cpMap: Record<string, Checkpoint | null> = {
        cp1: this.checkpoint,
        cp2: this.secondCheckpoint,
        cp3: this.thirdCheckpoint,
        cp4: this.fourthCheckpoint,
        cp5: this.fifthCheckpoint,
        cp6: this.sixthCheckpoint,
        cp7: this.seventhCheckpoint,
        cp8: this.eighthCheckpoint,
        cp9: this.ninthCheckpoint,
      };
      const cp = cpMap[ev.entityId];
      if (cp && !cp.activated) {
        cp.activated = true;
        this.unlockedCheckpointIds = unlockCheckpointForMap(this.map, ev.entityId);
        this.player.checkpointReached = true;
        this.player.lastCheckpointX = cp.x - this.player.w / 2;
        this.player.lastCheckpointY = cp.y - this.player.h - 4;
        if (isOther) {
          this.spawnBurst(cp.x, cp.y - 60, 12, '#86efac', 150, 'star');
          this.spawnFloatingText(cp.x, cp.y - 96, `${ev.byNick}: чекпоинт!`, '#bbf7d0');
        }
      }
    } else if (ev.kind === 'drop') {
      this.hearts = this.hearts.filter((h) => h.id !== ev.entityId);
      this.rewardDrops = this.rewardDrops.filter((r) => r.id !== ev.entityId);
    }
  }

  private handleRemoteBossUpdate(ev: BossUpdateEvent): void {
    const target =
      ev.bossKey === 'dragon'
        ? this.boss
        : ev.bossKey === 'ore_golem'
          ? this.minesBoss
          : this.candyBoss;
    if (!target) return;
    target.hp = Math.max(0, Math.min(target.maxHp, ev.hp));
    target.hitFlash = 0.16;
    if (ev.defeated || target.hp <= 0) {
      const wasDefeated = target.phase === 'defeated';
      target.hp = 0;
      target.phase = 'defeated';
      target.active = false;
      if (!wasDefeated) {
        const bx = target.x + target.w / 2;
        const by = target.y + target.h / 2;
        this.spawnBurst(bx, by, 28, '#facc15', 260, 'star');
        this.spawnFloatingText(bx, by - 58, `${ev.byNick} победил босса!`, '#a7f3d0');
        this.audio.playBossVictoryFanfare();
        if (ev.bossKey === 'dragon') {
          this.rewardDrops.push(...createBossRewardDrops(bx, by));
          this.hearts.push({
            id: 'boss-heart',
            x: bx,
            y: by - 24,
            vx: 0,
            vy: -320,
            hover: false,
            life: 30,
            maxLife: 30,
            grounded: false,
            phase: 0,
          });
        } else if (ev.bossKey === 'ore_golem') {
          this.diamondProjectiles = [];
          this.rewardDrops.push(...createBossRewardDrops(bx, by));
        } else if (ev.bossKey === 'candy_fly') {
          this.cottonProjectiles = [];
          this.rewardDrops.push(...createBossRewardDrops(bx, by));
        }
      }
      if (ev.bossKey === 'dragon') this.exitGateOpen = Math.max(this.exitGateOpen, 0.05);
      if (ev.bossKey === 'ore_golem') this.minesExitOpen = Math.max(this.minesExitOpen, 0.05);
      if (ev.bossKey === 'candy_fly') this.candyExitOpen = Math.max(this.candyExitOpen, 0.05);
    }
    this.emitHud(true);
  }

  private handleRemoteHeartSpawn(heart: HeartPickup): void {
    if (this.multiplayer.claimedDrops.has(heart.id)) return;
    if (this.hearts.some((h) => h.id === heart.id)) return;
    this.hearts.push({ ...heart });
  }

  public setStartingHp(hp: 3 | 5 | 7): void {
    this.startingHp = hp;
    try {
      localStorage.setItem('labubu-parkour:starting-hp', String(hp));
    } catch {
      // Ignore storage quota errors
    }
    if (this.phase === 'title') {
      this.player.maxHp = hp;
      this.player.hp = hp;
    }
    this.emitHud(true);
  }

  public setStartCheckpoint(checkpointId: string): void {
    const unlocked = getUnlockedCheckpointIds(this.map);
    this.unlockedCheckpointIds = unlocked;
    if (!unlocked.includes(checkpointId)) return;
    this.selectedCheckpointId = checkpointId;
    this.emitHud(true);
  }

  public setMap(mapId: string): void {
    this.map = getMapById(mapId);
    this.selectedCheckpointId = 'start';
    this.loadLevelState(this.map.id);
    this.syncMusicMode();
    this.emitHud(true);
  }

  public playMap(mapId: string): void {
    this.map = getMapById(mapId);
    this.selectedCheckpointId = 'start';
    this.startGame();
  }

  private getBiomeAtX(worldX: number) {
    return this.map.biomeMode === 'candy' ? getCandyBiomeAtX(worldX) : getBiomeBlendAtX(worldX);
  }

  public toggleMute(): void {
    this.audio.muted = !this.audio.muted;
    this.emitHud(true);
  }

  private applyStartCheckpoint(checkpointId: string): void {
    const options = getMapCheckpoints(this.map);
    const targetIdx = options.findIndex((c) => c.id === checkpointId);
    if (targetIdx <= 0) return;
    const target = options[targetIdx];

    const cpSlots: Array<[string, Checkpoint | null]> = [
      ['cp1', this.checkpoint],
      ['cp2', this.secondCheckpoint],
      ['cp3', this.thirdCheckpoint],
      ['cp4', this.fourthCheckpoint],
      ['cp5', this.fifthCheckpoint],
      ['cp6', this.sixthCheckpoint],
      ['cp7', this.seventhCheckpoint],
      ['cp8', this.eighthCheckpoint],
      ['cp9', this.ninthCheckpoint],
    ];
    for (const [id, cp] of cpSlots) {
      if (!cp) continue;
      const idx = options.findIndex((c) => c.id === id);
      if (idx >= 0 && idx <= targetIdx) {
        cp.activated = true;
      }
    }

    // Automatically open any boss arenas and exit gates located behind the chosen checkpoint
    if (this.map.castle && this.boss && target.x >= this.map.castle.arenaEndX) {
      this.boss.hp = 0;
      this.boss.phase = 'defeated';
      this.boss.active = false;
      this.exitGateOpen = 1;
    }
    if (this.map.minesArena && this.minesBoss && target.x >= this.map.minesArena.arenaEndX) {
      this.minesBoss.hp = 0;
      this.minesBoss.phase = 'defeated';
      this.minesBoss.active = false;
      this.minesExitOpen = 1;
    }
    if (this.map.candyArena && this.candyBoss && target.x >= this.map.candyArena.arenaEndX) {
      this.candyBoss.hp = 0;
      this.candyBoss.phase = 'defeated';
      this.candyBoss.active = false;
      this.candyExitOpen = 1;
    }

    const spawnX = target.x - this.player.w / 2;
    const spawnY = target.y - this.player.h - 4;
    this.player.x = spawnX;
    this.player.y = spawnY;
    this.player.lastCheckpointX = spawnX;
    this.player.lastCheckpointY = spawnY;
    this.player.checkpointReached = true;

    const viewWorldW = this.viewW / Math.max(0.5, this.worldScale);
    const maxCamX = Math.max(0, this.map.worldWidth - viewWorldW);
    this.camX = Math.max(0, Math.min(maxCamX, spawnX - viewWorldW * 0.28));
    this.camVx = 0;
    this.camY = 0;
    this.camVy = 0;
  }

  public startGame(): void {
    if (this.multiplayer.isConnected() && this.multiplayer.isHost()) {
      void this.multiplayer.setRoomStateAsHost(
        this.map.id,
        'playing',
        this.selectedCheckpointId,
        true
      );
    }
    this.startGameInternal(true);
  }

  private startGameInternal(clearRemotePositions: boolean): void {
    this.audio.unlock();
    this.loadLevelState(this.map.id);
    if (this.selectedCheckpointId !== 'start') {
      this.applyStartCheckpoint(this.selectedCheckpointId);
    }
    if (clearRemotePositions) {
      this.remotePlayers.clear();
    }
    this.clearHeldInputs();
    this.outcome = 'none';
    this.isNewBest = false;
    this.frozenSnapshot = null;
    this.defeatDelayTimer = 0;
    this.hitstopTimer = 0;
    this.runElapsed = 0;
    this.phase = 'playing';
    this.syncBodyState('playing');
    this.syncMusicMode();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this.canvas.focus({ preventScroll: true });
    this.emitHud(true);
  }

  public pauseGame(): void {
    if (this.phase !== 'playing') return;
    this.clearHeldInputs();
    this.phase = 'paused';
    this.syncBodyState('paused');
    this.syncMusicMode();
    this.audio.updateLavaAmbience(0, 0);
    this.emitHud(true);
  }

  public resumeGame(): void {
    if (this.phase !== 'paused') return;
    this.clearHeldInputs();
    this.phase = 'playing';
    this.syncBodyState('playing');
    this.syncMusicMode();
    this.canvas.focus({ preventScroll: true });
    this.emitHud(true);
  }

  public reviveGame(): void {
    if (this.phase !== 'gameover' || this.outcome !== 'defeat' || this.reviveUsed) return;
    this.reviveUsed = true;
    this.audio.unlock();

    revivePlayerAtCheckpoint(this.player);

    const resetUndefeatedBoss = (b: BossState | null) => {
      if (!b || b.phase === 'defeated' || !b.active) return;
      b.active = false;
      b.phase = 'dormant';
      b.phaseTimer = 0;
      b.vx = 0;
      b.vy = 0;
      b.y = b.baseY;
      b.grounded = true;
      b.invulnTimer = 0;
      b.hitFlash = 0;
    };
    resetUndefeatedBoss(this.boss);
    resetUndefeatedBoss(this.minesBoss);
    resetUndefeatedBoss(this.candyBoss);
    this.diamondProjectiles = [];
    this.cottonProjectiles = [];

    this.clearHeldInputs();
    this.outcome = 'none';
    this.frozenSnapshot = null;
    this.defeatDelayTimer = 0;
    this.hitstopTimer = 0;
    this.trauma = 0;

    const viewWorldW = this.viewW / Math.max(0.5, this.worldScale);
    const maxCamX = Math.max(0, this.map.worldWidth - viewWorldW);
    this.camX = Math.max(0, Math.min(maxCamX, this.player.x - viewWorldW * 0.42));
    this.camY = 0;
    this.camVx = 0;
    this.camVy = 0;

    this.phase = 'playing';
    this.syncBodyState('playing');
    this.syncMusicMode();

    const cx = this.player.x + this.player.w / 2;
    const cy = this.player.y + this.player.h / 2;
    this.spawnBurst(cx, cy, 18, '#facc15', 220, 'star');
    this.spawnBurst(cx, cy, 12, '#fb7185', 160, 'star');
    this.spawnFloatingText(cx, this.player.y - 16, 'Возрождение!', '#fef08a');
    this.audio.playRevive();

    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this.canvas.focus({ preventScroll: true });
    this.emitHud(true);
  }

  public openShop(): void {
    if (this.phase !== 'playing' || !this.nearbyMerchant) return;
    this.clearHeldInputs();
    this.shopOpen = true;
    this.audio.updateLavaAmbience(0, 0);
    this.emitHud(true);
  }

  public closeShop(): void {
    if (!this.shopOpen) return;
    this.clearHeldInputs();
    this.shopOpen = false;
    this.canvas.focus({ preventScroll: true });
    this.emitHud(true);
  }

  public buyUpgrade(id: ShopUpgradeId): void {
    if (this.phase !== 'playing' || !this.shopOpen) return;
    const res = purchaseUpgrade(id, this.player);
    if (!res.ok) return;
    this.audio.playShopBuy();
    this.spawnBurst(
      this.player.x + this.player.w / 2,
      this.player.y + 18,
      14,
      id === 'extra_heart' || id === 'heal_potion' ? '#fb7185' : '#fde047',
      155,
      'star'
    );
    this.spawnFloatingText(this.player.x + this.player.w / 2, this.player.y - 16, res.label, '#fef08a');
    this.emitHud(true);
  }

  public returnToTitle(): void {
    this.clearHeldInputs();
    this.outcome = 'none';
    this.frozenSnapshot = null;
    this.defeatDelayTimer = 0;
    this.shopOpen = false;
    this.nearbyMerchant = null;
    this.loadLevelState(this.map.id);
    this.phase = 'title';
    this.syncBodyState('title');
    this.syncMusicMode();
    this.audio.updateLavaAmbience(0, 0);
    this.emitHud(true);
  }

  public setTouchControl(
    control: 'left' | 'right' | 'jump' | 'dash',
    active: boolean,
    pointerId = -1
  ): void {
    if (control === 'left') {
      if (active) this.touchLeftIds.add(pointerId);
      else this.touchLeftIds.delete(pointerId);
    }
    if (control === 'right') {
      if (active) this.touchRightIds.add(pointerId);
      else this.touchRightIds.delete(pointerId);
    }
    if (control === 'jump') {
      const wasHeld = this.touchJumpIds.size > 0;
      if (active) {
        if (!wasHeld) this.jumpQueued = true;
        this.touchJumpIds.add(pointerId);
      } else {
        this.touchJumpIds.delete(pointerId);
      }
    }
    if (control === 'dash' && active) {
      this.dashQueued = true;
    }
  }

  private syncBodyState(state: GamePhase): void {
    document.body.dataset.state = state;
  }

  private loadBestScore(mapId: string): number {
    try {
      const raw = localStorage.getItem(`${BEST_SCORE_PREFIX}${mapId}`);
      return raw ? Math.max(0, parseInt(raw, 10) || 0) : 0;
    } catch {
      return 0;
    }
  }

  private saveBestScore(mapId: string, score: number): void {
    try {
      localStorage.setItem(`${BEST_SCORE_PREFIX}${mapId}`, String(Math.round(score)));
    } catch {
      // Ignore storage quota errors
    }
  }

  private loadLevelState(mapId: string): void {
    this.map = getMapById(mapId);
    this.bestScore = this.loadBestScore(this.map.id);
    this.blocks = this.map.blocks.map((b) => ({
      ...b,
      used: false,
      bumpTimer: 0,
      bounceCompress: 0,
    }));
    this.platforms = this.map.movingPlatforms.map((p) => ({
      ...p,
      vx: 0,
      vy: 0,
    }));
    this.coins = this.map.coins.map((c) => ({
      ...c,
      collected: false,
    }));
    this.hearts = [];
    this.rewardDrops = [];
    this.heartCounter = 0;
    this.enemies = this.map.enemies.map((e) => ({
      ...e,
      vx: 0,
      vy: 0,
      alive: true,
      koTimer: 0,
      koVy: 0,
      dir: -1,
      telegraphTimer: 0,
      grounded:
        e.kind !== 'wasp' &&
        e.kind !== 'wisp' &&
        e.kind !== 'bat' &&
        e.kind !== 'candy_puff' &&
        e.kind !== 'storm_puff' &&
        e.kind !== 'cherub_puff',
      hitFlash: 0,
    }));
    this.checkpoint = {
      ...this.map.checkpoint,
      activated: false,
    };
    this.secondCheckpoint = this.map.secondCheckpoint
      ? { ...this.map.secondCheckpoint, activated: false }
      : null;
    this.thirdCheckpoint = this.map.thirdCheckpoint
      ? { ...this.map.thirdCheckpoint, activated: false }
      : null;
    this.fourthCheckpoint = this.map.fourthCheckpoint
      ? { ...this.map.fourthCheckpoint, activated: false }
      : null;
    this.fifthCheckpoint = this.map.fifthCheckpoint
      ? { ...this.map.fifthCheckpoint, activated: false }
      : null;
    this.sixthCheckpoint = this.map.sixthCheckpoint
      ? { ...this.map.sixthCheckpoint, activated: false }
      : null;
    this.seventhCheckpoint = this.map.seventhCheckpoint
      ? { ...this.map.seventhCheckpoint, activated: false }
      : null;
    this.eighthCheckpoint = this.map.eighthCheckpoint
      ? { ...this.map.eighthCheckpoint, activated: false }
      : null;
    this.ninthCheckpoint = this.map.ninthCheckpoint
      ? { ...this.map.ninthCheckpoint, activated: false }
      : null;
    this.piranhas = createPiranhaStates(this.map.piranhas ?? []);
    this.boss = this.map.boss ? createBossState(this.map.boss) : null;
    this.minesBoss = this.map.minesBoss ? createBossState(this.map.minesBoss) : null;
    this.candyBoss = this.map.candyBoss
      ? createBossState(this.map.candyBoss, {
          arenaFloorY: this.map.candyArena?.floorY ?? 484,
          flyMinY: 112,
          flyMaxY: (this.map.candyArena?.floorY ?? 484) - this.map.candyBoss.h - 24,
        })
      : null;
    this.diamondProjectiles = [];
    this.diamondSeq = 0;
    this.cottonProjectiles = [];
    this.cottonSeq = 0;
    this.exitGateOpen = 0;
    this.minesExitOpen = 0;
    this.candyExitOpen = 0;
    this.shopOpen = false;
    this.nearbyMerchant = null;
    this.reviveUsed = false;

    const crateCoins = this.blocks.reduce((sum, b) => sum + (b.kind === 'crate' ? b.bonusCoins ?? 2 : 0), 0);
    this.totalCoins = this.coins.length + crateCoins;

    try {
      const savedHp = Number(localStorage.getItem('labubu-parkour:starting-hp'));
      if (savedHp === 3 || savedHp === 5 || savedHp === 7) {
        this.startingHp = savedHp;
      }
    } catch {
      // Ignore storage errors
    }

    this.unlockedCheckpointIds = getUnlockedCheckpointIds(this.map);
    if (!this.unlockedCheckpointIds.includes(this.selectedCheckpointId)) {
      this.selectedCheckpointId = 'start';
    }

    this.player = createInitialPlayer(this.map.spawnX, this.map.spawnY, this.startingHp);
    // Reset pools
    for (const p of this.particles) p.active = false;
    for (const ft of this.floatTexts) ft.active = false;

    this.camX = 0;
    this.camY = 0;
    this.camVx = 0;
    this.camVy = 0;
    this.camLookAhead = 72;
  }

  private clearHeldInputs(): void {
    this.keys.clear();
    this.touchLeftIds.clear();
    this.touchRightIds.clear();
    this.touchJumpIds.clear();
    this.jumpQueued = false;
    this.dashQueued = false;
  }

  private bindEvents(): void {
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    window.addEventListener('pagehide', this.onWindowBlur);
    window.addEventListener('contextmenu', this.onWindowBlur);
    window.addEventListener('pointerup', this.onGlobalPointerUp);
    window.addEventListener('pointercancel', this.onGlobalPointerUp);
    window.addEventListener('touchcancel', this.onWindowBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
  }

  private handleResize(): void {
    const rect = this.container.getBoundingClientRect();
    this.viewW = Math.max(320, Math.round(rect.width));
    this.viewH = Math.max(240, Math.round(rect.height));
    const isTouchOrNarrow =
      this.viewW < 820 || (typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches);
    const dprCap = isTouchOrNarrow ? 1.5 : 2;
    const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
    this.canvas.width = Math.round(this.viewW * dpr);
    this.canvas.height = Math.round(this.viewH * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Increase framing scale noticeably on portrait & landscape phones while keeping desktop untouched
    const isPhonePortrait = this.viewW < 680;
    const isPhoneLandscape = this.viewH < 540 && this.viewW >= 680;
    const scaleByH = isPhoneLandscape ? this.viewH / 465 : this.viewH / 680;
    const scaleByW = isPhonePortrait ? this.viewW / 420 : 1.22;
    this.worldScale = Math.max(0.76, Math.min(1.22, scaleByH, scaleByW));
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
    ) {
      return;
    }

    if (typeof document !== 'undefined' && !document.hasFocus()) {
      this.clearHeldInputs();
      return;
    }

    const code = e.code;

    // Prevent stuck movement keys when macOS Command or Ctrl/OS shortcuts intercept keyup
    if (code === 'MetaLeft' || code === 'MetaRight' || e.key === 'Meta') {
      this.clearHeldInputs();
      return;
    }
    if (e.metaKey || e.ctrlKey) {
      return;
    }

    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }

    if (code === 'KeyM' && !e.repeat) {
      this.toggleMute();
      return;
    }

    if (this.phase === 'title') {
      if ((code === 'Enter' || code === 'Space') && !e.repeat) {
        this.startGame();
      }
      return;
    }

    if (this.phase === 'gameover') {
      if ((code === 'Enter' || code === 'Space') && !e.repeat) {
        if (this.outcome === 'defeat' && !this.reviveUsed) {
          this.reviveGame();
        } else {
          this.startGame();
        }
      }
      return;
    }

    if ((code === 'Escape' || code === 'KeyP') && !e.repeat) {
      if (this.shopOpen) {
        this.closeShop();
      } else if (this.phase === 'playing') {
        this.pauseGame();
      } else if (this.phase === 'paused') {
        this.resumeGame();
      }
      return;
    }

    if (this.shopOpen) {
      if ((code === 'KeyE' || code === 'KeyF') && !e.repeat) {
        this.closeShop();
      }
      return;
    }

    if ((code === 'KeyE' || code === 'KeyF') && !e.repeat && this.phase === 'playing' && this.nearbyMerchant) {
      this.openShop();
      return;
    }

    if (code === 'KeyR' && !e.repeat && (this.phase === 'playing' || this.phase === 'paused')) {
      this.startGame();
      return;
    }

    if (!e.repeat) {
      if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
        this.jumpQueued = true;
      }
      if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyE' || code === 'KeyK') {
        this.dashQueued = true;
      }
    }

    // Do not latch movement when Alt is held (prevents Alt+Shift layout switch sticking)
    if (e.altKey) return;

    this.keys.add(code);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    if (e.code === 'MetaLeft' || e.code === 'MetaRight' || e.key === 'Meta') {
      this.clearHeldInputs();
      return;
    }
    this.keys.delete(e.code);
    // Layout-agnostic release safeguard (Latin & Cyrillic WASD)
    const k = e.key.toLowerCase();
    if (k === 'a' || k === 'ф') this.keys.delete('KeyA');
    if (k === 'd' || k === 'в') this.keys.delete('KeyD');
    if (k === 'w' || k === 'ц') this.keys.delete('KeyW');
  };

  private onGlobalPointerUp = (e: PointerEvent): void => {
    this.touchLeftIds.delete(e.pointerId);
    this.touchRightIds.delete(e.pointerId);
    this.touchJumpIds.delete(e.pointerId);
  };

  private onWindowBlur = (): void => {
    this.clearHeldInputs();
  };

  private onVisibilityChange = (): void => {
    if (document.hidden) this.clearHeldInputs();
  };

  private spawnParticle(
    x: number,
    y: number,
    vx: number,
    vy: number,
    color: string,
    size: number,
    maxLife: number,
    gravity = 420,
    shape: 'circle' | 'star' = 'circle'
  ): void {
    const p = this.particles[this.particleCursor];
    this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;
    p.active = true;
    p.x = x;
    p.y = y;
    p.vx = vx;
    p.vy = vy;
    p.color = color;
    p.size = size;
    p.life = maxLife;
    p.maxLife = maxLife;
    p.gravity = gravity;
    p.shape = shape;
  }

  private spawnBurst(
    x: number,
    y: number,
    count: number,
    color: string,
    speed: number,
    shape: 'circle' | 'star' = 'circle'
  ): void {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = speed * (0.45 + Math.random() * 0.7);
      this.spawnParticle(
        x,
        y,
        Math.cos(a) * spd,
        Math.sin(a) * spd - 40,
        color,
        3.5 + Math.random() * 3.5,
        0.3 + Math.random() * 0.25,
        shape === 'star' ? 240 : 480,
        shape
      );
    }
  }

  private spawnFloatingText(x: number, y: number, text: string, color = '#fffaf0'): void {
    const ft = this.floatTexts[this.floatCursor];
    this.floatCursor = (this.floatCursor + 1) % FLOAT_TEXT_POOL_SIZE;
    ft.active = true;
    ft.x = x;
    ft.y = y;
    ft.vy = -58;
    ft.life = 0.85;
    ft.maxLife = 0.85;
    ft.text = text;
    ft.color = color;
  }

  private loop = (timestamp: number): void => {
    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    this.worldTime += dt;
    this.updateParticles(dt);

    if (this.trauma > 0) {
      this.trauma = Math.max(0, this.trauma - dt * 2.6);
    }

    if (this.phase === 'title') {
      // Gentle living world behind the title screen
      updateMovingPlatforms(this.platforms, this.worldTime, dt);
      updateEnemies(this.enemies, dt, this.worldTime);
      this.player.blinkTimer -= dt;
      if (this.player.blinkTimer <= -0.13) {
        this.player.blinkTimer = 2.6 + Math.random() * 2;
      }
      // Smoothly frame the resting Labubu on the left-center terrace
      this.camX = 0;
      this.camY = 0;
    } else if (this.phase === 'playing') {
      if (this.shopOpen) {
        // Keep river piranhas gently animating behind the shop pause
        updatePiranhas(this.piranhas, this.worldTime);
      } else if (this.defeatDelayTimer > 0) {
        this.defeatDelayTimer = Math.max(0, this.defeatDelayTimer - dt);
        if (this.defeatDelayTimer === 0) {
          this.finalizeOutcome('defeat');
        }
      } else if (this.hitstopTimer > 0) {
        this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      } else {
        this.stepGameplay(dt);
      }

      this.hudEmitAccum += dt;
      if (this.hudEmitAccum >= 0.08) {
        this.hudEmitAccum = 0;
        this.emitHud(false);
      }
    }

    this.render();
    this.rafId = requestAnimationFrame(this.loop);
  };

  private stepGameplay(dt: number): void {
    this.runElapsed += dt;
    const character = getCharacterById(this.characterId);

    updateMovingPlatforms(this.platforms, this.worldTime, dt);
    updateEnemies(this.enemies, dt, this.worldTime);

    const input: InputState = {
      left:
        this.keys.has('ArrowLeft') ||
        this.keys.has('KeyA') ||
        this.touchLeftIds.size > 0,
      right:
        this.keys.has('ArrowRight') ||
        this.keys.has('KeyD') ||
        this.touchRightIds.size > 0,
      jumpHeld:
        this.keys.has('Space') ||
        this.keys.has('ArrowUp') ||
        this.keys.has('KeyW') ||
        this.touchJumpIds.size > 0,
      jumpJustPressed: this.jumpQueued,
      dashJustPressed: this.dashQueued,
    };
    this.jumpQueued = false;
    this.dashQueued = false;

    const prevBottom = this.player.y + this.player.h;
    const effectiveStats = applyUpgradeStats(character.stats, this.player.upgrades);
    const events = stepPlayer(
      this.player,
      input,
      effectiveStats,
      this.blocks,
      this.platforms,
      this.coins,
      this.enemies,
      this.checkpoint,
      this.map.goal,
      this.map.worldWidth,
      this.map.worldHeight,
      dt
    );

    // Check nearby biome merchant for "[E] Лавка" interaction prompt
    const prevMerchantId = this.nearbyMerchant?.id ?? null;
    this.nearbyMerchant = findNearbyMerchant(
      this.player.x,
      this.player.w,
      this.player.y,
      this.player.h,
      this.map.merchants ?? []
    );
    if ((this.nearbyMerchant?.id ?? null) !== prevMerchantId) {
      this.emitHud(true);
    }

    // Keep player inside the dragon arena while the boss fight is active; open exit gate after defeat
    if (this.boss && this.map.castle) {
      if (this.boss.phase !== 'defeated') {
        const rightLockX = this.map.castle.arenaEndX - this.player.w - 4;
        if (this.player.x > rightLockX) {
          this.player.x = rightLockX;
          if (this.player.vx > 0) this.player.vx = 0;
        }
        if (this.boss.active) {
          const lockX = this.map.castle.arenaStartX + 12;
          if (this.player.x < lockX) {
            this.player.x = lockX;
            if (this.player.vx < 0) this.player.vx = 0;
          }
        }
      } else if (this.exitGateOpen < 1) {
        this.exitGateOpen = Math.min(1, this.exitGateOpen + dt * 0.9);
      }
    }

    // Keep player inside the Ore Golem arena while the boss fight is active; open barrier after defeat
    if (this.minesBoss && this.map.minesArena) {
      if (this.minesBoss.phase !== 'defeated') {
        const rightLockX = this.map.minesArena.arenaEndX - this.player.w - 4;
        if (this.player.x > rightLockX) {
          this.player.x = rightLockX;
          if (this.player.vx > 0) this.player.vx = 0;
        }
        if (this.minesBoss.active) {
          const lockX = this.map.minesArena.arenaStartX + 12;
          if (this.player.x < lockX) {
            this.player.x = lockX;
            if (this.player.vx < 0) this.player.vx = 0;
          }
        }
      } else if (this.minesExitOpen < 1) {
        this.minesExitOpen = Math.min(1, this.minesExitOpen + dt * 0.9);
      }
    }

    // Keep player inside the elevated Candy Fly arena while the boss fight is active; open barrier after defeat
    if (this.candyBoss && this.map.candyArena) {
      if (this.candyBoss.phase !== 'defeated') {
        const rightLockX = this.map.candyArena.arenaEndX - this.player.w - 4;
        if (this.player.x > rightLockX) {
          this.player.x = rightLockX;
          if (this.player.vx > 0) this.player.vx = 0;
        }
        if (this.candyBoss.active) {
          const lockX = this.map.candyArena.arenaStartX + 12;
          if (this.player.x < lockX) {
            this.player.x = lockX;
            if (this.player.vx < 0) this.player.vx = 0;
          }
        }
      } else if (this.candyExitOpen < 1) {
        this.candyExitOpen = Math.min(1, this.candyExitOpen + dt * 0.9);
      }
    }

    // Castle entrance, Shadow Tower, Mystic Forest, Ruins, Whispering Thicket, Mines, Storm & Paradise checkpoints
    for (const [id, cp, label] of [
      ['cp2', this.secondCheckpoint, this.map.biomeMode === 'candy' ? 'Конфетки!' : 'Замок!'],
      ['cp3', this.thirdCheckpoint, this.map.biomeMode === 'candy' ? 'Пик!' : 'Башня!'],
      ['cp4', this.fourthCheckpoint, this.map.biomeMode === 'candy' ? 'Шторм!' : 'Лес!'],
      ['cp5', this.fifthCheckpoint, this.map.biomeMode === 'candy' ? 'Гроза!' : 'Руины!'],
      ['cp6', this.sixthCheckpoint, this.map.biomeMode === 'candy' ? 'Вихрь!' : 'Чаща!'],
      ['cp7', this.seventhCheckpoint, this.map.biomeMode === 'candy' ? 'Гнездо!' : 'Шахты!'],
      ['cp8', this.eighthCheckpoint, this.map.biomeMode === 'candy' ? 'Сады!' : 'Гроты!'],
      ['cp9', this.ninthCheckpoint, this.map.biomeMode === 'candy' ? 'Роща!' : 'Копи!'],
    ] as const) {
      if (cp && !cp.activated) {
        const pcx = this.player.x + this.player.w / 2;
        if (Math.abs(pcx - cp.x) <= 96) {
          cp.activated = true;
          this.unlockedCheckpointIds = unlockCheckpointForMap(this.map, id);
          this.player.checkpointReached = true;
          this.player.lastCheckpointX = cp.x - this.player.w / 2;
          this.player.lastCheckpointY = cp.y - this.player.h - 4;
          this.player.score += 250;
          this.audio.playCheckpoint();
          const isParadiseCp = label === 'Сады!' || label === 'Роща!';
          const isStormCp = label === 'Шторм!' || label === 'Гроза!' || label === 'Вихрь!' || label === 'Гнездо!';
          const isCandyCp = label === 'Конфетки!' || label === 'Пик!';
          const isForestCp = label === 'Лес!' || label === 'Руины!' || label === 'Чаща!';
          const isMineCp = label === 'Шахты!' || label === 'Гроты!' || label === 'Копи!';
          const burstColor = isParadiseCp ? '#facc15' : isStormCp ? '#22d3ee' : isCandyCp ? '#f9a8d4' : isMineCp ? '#67e8f9' : isForestCp ? '#6ee7b7' : '#fde047';
          const textColor = isParadiseCp ? '#fef9c3' : isStormCp ? '#f5d0fe' : isCandyCp ? '#fbcfe8' : isMineCp ? '#cffafe' : isForestCp ? '#a7f3d0' : '#fef08a';
          this.spawnBurst(cp.x, cp.y - 60, 14, burstColor, 165, 'star');
          this.spawnFloatingText(cp.x, cp.y - 96, label, textColor);
          if (this.multiplayer.isConnected()) {
            void this.multiplayer.claimSharedEntity('checkpoint', id, cp.x, cp.y);
          }
          this.emitHud(true);
        }
      }
    }

    // Lava pool hazard checks & proximity-based bubbling lava ambience inside castle
    if (this.map.lavaPools && this.map.lavaPools.length > 0) {
      const px = this.player.x + this.player.w / 2;
      let minDist = Infinity;
      for (const lava of this.map.lavaPools) {
        const clampedX = Math.max(lava.x, Math.min(lava.x + lava.w, px));
        const d = Math.abs(px - clampedX);
        if (d < minDist) minDist = d;
      }
      const hearRadius = 620;
      const prox = minDist < hearRadius ? 1 - minDist / hearRadius : 0;
      this.audio.updateLavaAmbience(this.shopOpen ? 0 : prox, dt);

      if (this.player.hp > 0) {
        const burned = resolvePlayerLavaCollision(this.player, this.map.lavaPools);
        if (burned) {
          this.audio.playLavaBurn();
          this.hitstopTimer = 0.06;
          this.trauma = Math.min(1, this.trauma + 0.65);
          this.spawnBurst(this.player.x + this.player.w / 2, this.player.y + this.player.h, 16, '#ff7b00', 190);
          this.emitHud(true);
        }
      }
    } else {
      this.audio.updateLavaAmbience(0, dt);
    }

    // Jumping piranhas & enchanted river water checks
    if (this.piranhas.length > 0) {
      const splashes = updatePiranhas(this.piranhas, this.worldTime);
      for (const s of splashes) {
        const dist = Math.abs(s.x - this.player.x);
        if (dist < 760) {
          this.spawnBurst(s.x, s.y, 7, '#a5f3fc', 135);
          const falloff = Math.max(0.22, 1 - dist / 760);
          this.audio.playSplash(falloff);
        }
      }
      if (this.player.hp > 0 && resolvePlayerPiranhaCollision(this.player, this.piranhas)) {
        this.audio.playPiranhaBite();
        this.hitstopTimer = 0.055;
        this.trauma = Math.min(1, this.trauma + 0.52);
        this.spawnBurst(this.player.x + this.player.w / 2, this.player.y + 24, 14, '#fda4af', 180);
        this.emitHud(true);
      }
    }

    if (this.map.riverPools && this.map.riverPools.length > 0 && this.player.hp > 0) {
      if (resolvePlayerRiverCollision(this.player, this.map.riverPools)) {
        this.audio.playSplash(1.1);
        this.hitstopTimer = 0.06;
        this.trauma = Math.min(1, this.trauma + 0.55);
        this.spawnBurst(this.player.x + this.player.w / 2, this.player.y + this.player.h, 16, '#67e8f9', 180);
        this.emitHud(true);
      }
    }

    // Chubby flightless dragon boss AI & 5-stomp combat
    if (this.boss && this.boss.phase !== 'defeated') {
      const bEvents = updateBoss(this.boss, this.player.x + this.player.w / 2, dt);
      if (bEvents.roared) {
        this.audio.playBossRoar();
        this.trauma = Math.min(1, this.trauma + 0.35);
      }
      if (bEvents.slammed) {
        this.audio.playStomp();
        this.trauma = Math.min(1, this.trauma + 0.42);
        this.spawnBurst(this.boss.x + this.boss.w / 2, this.boss.y + this.boss.h, 12, '#c8a88d', 150);
      }

      const bCol = resolvePlayerBossCollision(this.player, this.boss, this.blocks, prevBottom);
      if (bCol === 'stomped') {
        this.audio.playBossHit();
        this.hitstopTimer = 0.07;
        this.trauma = Math.min(1, this.trauma + 0.58);
        const bx = this.boss.x + this.boss.w / 2;
        const by = this.boss.y + 18;
        this.spawnBurst(bx, by, 18, '#facc15', 220, 'star');
        this.spawnFloatingText(bx, by - 24, `БУМ! ${this.boss.hp}/${this.boss.maxHp}`, '#fde047');
        if (this.multiplayer.isConnected()) {
          void this.multiplayer.claimBossHit('dragon', this.boss.maxHp, bx, by);
        }
        this.emitHud(true);
      } else if (bCol === 'defeated') {
        this.audio.playBossVictoryFanfare();
        this.hitstopTimer = 0.12;
        this.trauma = 1;
        const bx = this.boss.x + this.boss.w / 2;
        const by = this.boss.y + this.boss.h / 2;
        this.spawnBurst(bx, by, 34, '#facc15', 290, 'star');
        this.spawnBurst(bx, by, 24, '#ff6b1a', 240);
        this.spawnBurst(bx, by, 18, '#6ee7b7', 220, 'star');
        this.spawnFloatingText(bx, by - 58, 'ВЫХОД ОТКРЫТ! →', '#a7f3d0');
        this.rewardDrops.push(...createBossRewardDrops(bx, by));
        this.hearts.push({
          id: 'boss-heart',
          x: bx,
          y: by - 24,
          vx: 0,
          vy: -320,
          hover: false,
          life: 30,
          maxLife: 30,
          grounded: false,
          phase: 0,
        });
        if (this.multiplayer.isConnected()) {
          void this.multiplayer.claimBossHit('dragon', this.boss.maxHp, bx, by);
        }
        this.emitHud(true);
      } else if (bCol === 'hurt') {
        this.audio.playHurt();
        this.hitstopTimer = 0.06;
        this.trauma = Math.min(1, this.trauma + 0.6);
        this.spawnBurst(this.player.x + this.player.w / 2, this.player.y + 24, 14, '#fda4af', 180);
        this.emitHud(true);
      }
    } else if (this.boss && this.boss.phase === 'defeated') {
      updateBoss(this.boss, this.player.x + this.player.w / 2, dt);
    }

    // Ore Golem boss AI & 8-stomp combat with dodgable diamond projectiles
    if (this.minesBoss && this.minesBoss.phase !== 'defeated') {
      const mEvents = updateBoss(this.minesBoss, this.player.x + this.player.w / 2, dt, {
        isRanged: true,
        playerCenterY: this.player.y + this.player.h / 2,
      });
      if (mEvents.roared) {
        this.audio.playBossRoar();
        this.trauma = Math.min(1, this.trauma + 0.38);
      }
      if (mEvents.slammed) {
        this.audio.playStomp();
        this.trauma = Math.min(1, this.trauma + 0.48);
        this.spawnBurst(this.minesBoss.x + this.minesBoss.w / 2, this.minesBoss.y + this.minesBoss.h, 14, '#c084fc', 165);
      }
      if (mEvents.shotDiamonds.length > 0) {
        this.audio.playCrystalShot();
        const originBaseX = this.minesBoss.x + this.minesBoss.w / 2;
        const originBaseY = this.minesBoss.y;
        for (const spec of mEvents.shotDiamonds) {
          this.diamondSeq += 1;
          const sz = 24;
          const sx = originBaseX + spec.offsetX - sz / 2;
          const sy = originBaseY + spec.offsetY - sz / 2;
          this.diamondProjectiles.push({
            id: `dm-${this.diamondSeq}`,
            x: sx,
            y: sy,
            w: sz,
            h: sz,
            vx: spec.vx,
            vy: spec.vy,
            angle: 0,
            spin: spec.vx >= 0 ? 7.2 : -7.2,
            life: 4.5,
            color: spec.color,
          });
          this.spawnBurst(
            sx + sz / 2,
            sy + sz / 2,
            5,
            spec.color === 'cyan' ? '#67e8f9' : '#c084fc',
            120,
            'star'
          );
        }
      }

      const mCol = resolvePlayerBossCollision(this.player, this.minesBoss, this.blocks, prevBottom);
      if (mCol === 'stomped') {
        this.audio.playBossHit();
        this.hitstopTimer = 0.07;
        this.trauma = Math.min(1, this.trauma + 0.62);
        const bx = this.minesBoss.x + this.minesBoss.w / 2;
        const by = this.minesBoss.y + 18;
        this.spawnBurst(bx, by, 20, '#67e8f9', 235, 'star');
        this.spawnBurst(bx, by, 10, '#c084fc', 190);
        this.spawnFloatingText(bx, by - 26, `ХРУСТ! ${this.minesBoss.hp}/${this.minesBoss.maxHp}`, '#a5f3fc');
        if (this.multiplayer.isConnected()) {
          void this.multiplayer.claimBossHit('ore_golem', this.minesBoss.maxHp, bx, by);
        }
        this.emitHud(true);
      } else if (mCol === 'defeated') {
        this.audio.playBossVictoryFanfare();
        this.hitstopTimer = 0.14;
        this.trauma = 1;
        // Shatter any remaining diamond shards into celebratory sparkles
        for (const dp of this.diamondProjectiles) {
          this.spawnBurst(dp.x + dp.w / 2, dp.y + dp.h / 2, 6, '#67e8f9', 150, 'star');
        }
        this.diamondProjectiles = [];
        const bx = this.minesBoss.x + this.minesBoss.w / 2;
        const by = this.minesBoss.y + this.minesBoss.h / 2;
        this.spawnBurst(bx, by, 38, '#67e8f9', 310, 'star');
        this.spawnBurst(bx, by, 28, '#c084fc', 260, 'star');
        this.spawnBurst(bx, by, 22, '#facc15', 220);
        this.spawnFloatingText(bx, by - 62, 'ФИНИШ ОТКРЫТ! →', '#cffafe');
        this.rewardDrops.push(...createBossRewardDrops(bx, by));
        this.hearts.push({
          id: 'mines-boss-heart',
          x: bx,
          y: by - 24,
          vx: 0,
          vy: -320,
          hover: false,
          life: 30,
          maxLife: 30,
          grounded: false,
          phase: 0,
        });
        if (this.multiplayer.isConnected()) {
          void this.multiplayer.claimBossHit('ore_golem', this.minesBoss.maxHp, bx, by);
        }
        this.emitHud(true);
      } else if (mCol === 'hurt') {
        this.audio.playHurt();
        this.hitstopTimer = 0.06;
        this.trauma = Math.min(1, this.trauma + 0.6);
        this.spawnBurst(this.player.x + this.player.w / 2, this.player.y + 24, 14, '#e879f9', 180);
        this.emitHud(true);
      }
    } else if (this.minesBoss && this.minesBoss.phase === 'defeated') {
      updateBoss(this.minesBoss, this.player.x + this.player.w / 2, dt);
    }

    // Update & collide Ore Golem's flying diamond shards
    if (this.diamondProjectiles.length > 0 && this.map.minesArena) {
      const ma = this.map.minesArena;
      updateDiamondProjectiles(this.diamondProjectiles, ma.arenaStartX, ma.arenaEndX, ma.floorY, dt);
      const hitShard = resolvePlayerDiamondCollision(this.player, this.diamondProjectiles);
      if (hitShard) {
        this.audio.playHurt();
        this.hitstopTimer = 0.055;
        this.trauma = Math.min(1, this.trauma + 0.52);
        this.spawnBurst(
          hitShard.x + hitShard.w / 2,
          hitShard.y + hitShard.h / 2,
          14,
          hitShard.color === 'cyan' ? '#67e8f9' : '#e879f9',
          200,
          'star'
        );
        this.emitHud(true);
      }
    }

    // Flying Candy Fly boss AI (10 HP, cotton-candy shots, 1s pause + 2-HP dash)
    if (this.candyBoss && this.candyBoss.phase !== 'defeated') {
      const fEvents = updateCandyFlyBoss(
        this.candyBoss,
        this.player.x + this.player.w / 2,
        this.player.y + this.player.h / 2,
        dt
      );
      if (fEvents.roared) {
        this.audio.playFlyBuzzDash();
        this.trauma = Math.min(1, this.trauma + 0.36);
      }
      if (fEvents.telegraphed) {
        this.audio.playFlyTelegraph();
        this.spawnFloatingText(
          this.candyBoss.x + this.candyBoss.w / 2,
          this.candyBoss.y - 26,
          'РЫВОК!',
          '#fda4af'
        );
      }
      if (fEvents.dashed) {
        this.audio.playFlyBuzzDash();
        this.trauma = Math.min(1, this.trauma + 0.32);
        this.spawnBurst(
          this.candyBoss.x + this.candyBoss.w / 2,
          this.candyBoss.y + this.candyBoss.h / 2,
          12,
          '#f43f5e',
          190
        );
      }
      if (fEvents.shotCotton.length > 0) {
        this.audio.playCottonShot();
        const originBaseX = this.candyBoss.x + this.candyBoss.w / 2;
        const originBaseY = this.candyBoss.y + this.candyBoss.h / 2;
        for (const spec of fEvents.shotCotton) {
          this.cottonSeq += 1;
          const sz = 28;
          const sx = originBaseX + spec.offsetX - sz / 2;
          const sy = originBaseY + spec.offsetY - sz / 2;
          this.cottonProjectiles.push({
            id: `ct-${this.cottonSeq}`,
            x: sx,
            y: sy,
            w: sz,
            h: sz,
            vx: spec.vx,
            vy: spec.vy,
            angle: 0,
            spin: spec.vx >= 0 ? 4.8 : -4.8,
            life: 4.8,
            wobblePhase: this.cottonSeq * 0.9,
          });
          this.spawnBurst(sx + sz / 2, sy + sz / 2, 5, '#f9a8d4', 110);
        }
      }

      const fCol = resolvePlayerFlyBossCollision(this.player, this.candyBoss, this.blocks, prevBottom);
      if (fCol === 'stomped') {
        this.audio.playBossHit();
        this.hitstopTimer = 0.068;
        this.trauma = Math.min(1, this.trauma + 0.58);
        const bx = this.candyBoss.x + this.candyBoss.w / 2;
        const by = this.candyBoss.y + 18;
        this.spawnBurst(bx, by, 18, '#f472b6', 235, 'star');
        this.spawnBurst(bx, by, 10, '#22d3ee', 190);
        this.spawnFloatingText(bx, by - 26, `ШМЯК! ${this.candyBoss.hp}/${this.candyBoss.maxHp}`, '#f9a8d4');
        if (this.multiplayer.isConnected()) {
          void this.multiplayer.claimBossHit('candy_fly', this.candyBoss.maxHp, bx, by);
        }
        this.emitHud(true);
      } else if (fCol === 'defeated') {
        this.audio.playBossVictoryFanfare();
        this.hitstopTimer = 0.14;
        this.trauma = 1;
        for (const cp of this.cottonProjectiles) {
          this.spawnBurst(cp.x + cp.w / 2, cp.y + cp.h / 2, 6, '#f9a8d4', 150, 'star');
        }
        this.cottonProjectiles = [];
        const bx = this.candyBoss.x + this.candyBoss.w / 2;
        const by = this.candyBoss.y + this.candyBoss.h / 2;
        this.spawnBurst(bx, by, 38, '#f472b6', 310, 'star');
        this.spawnBurst(bx, by, 28, '#22d3ee', 260, 'star');
        this.spawnBurst(bx, by, 24, '#facc15', 220);
        this.spawnFloatingText(bx, by - 64, 'ФИНИШ ОТКРЫТ! →', '#fbcfe8');
        this.rewardDrops.push(...createBossRewardDrops(bx, by));
        this.hearts.push({
          id: 'candy-boss-heart',
          x: bx,
          y: by - 24,
          vx: 0,
          vy: -320,
          hover: false,
          life: 30,
          maxLife: 30,
          grounded: false,
          phase: 0,
        });
        if (this.multiplayer.isConnected()) {
          void this.multiplayer.claimBossHit('candy_fly', this.candyBoss.maxHp, bx, by);
        }
        this.emitHud(true);
      } else if (fCol === 'dash_hurt') {
        this.audio.playHurt();
        this.hitstopTimer = 0.085;
        this.trauma = Math.min(1, this.trauma + 0.85);
        this.spawnBurst(this.player.x + this.player.w / 2, this.player.y + 24, 20, '#f43f5e', 240);
        this.spawnFloatingText(this.player.x + this.player.w / 2, this.player.y - 16, '-2 ❤', '#fb7185');
        this.emitHud(true);
      } else if (fCol === 'hurt') {
        this.audio.playHurt();
        this.hitstopTimer = 0.06;
        this.trauma = Math.min(1, this.trauma + 0.56);
        this.spawnBurst(this.player.x + this.player.w / 2, this.player.y + 24, 14, '#f472b6', 180);
        this.emitHud(true);
      }
    } else if (this.candyBoss && this.candyBoss.phase === 'defeated') {
      updateCandyFlyBoss(
        this.candyBoss,
        this.player.x + this.player.w / 2,
        this.player.y + this.player.h / 2,
        dt
      );
    }

    // Update & collide Candy Fly's fluffy cotton-candy projectiles
    if (this.cottonProjectiles.length > 0 && this.map.candyArena) {
      const ca = this.map.candyArena;
      updateCottonProjectiles(this.cottonProjectiles, ca.arenaStartX, ca.arenaEndX, ca.floorY, dt);
      const hitCotton = resolvePlayerCottonCollision(this.player, this.cottonProjectiles);
      if (hitCotton) {
        this.audio.playHurt();
        this.hitstopTimer = 0.055;
        this.trauma = Math.min(1, this.trauma + 0.5);
        this.spawnBurst(
          hitCotton.x + hitCotton.w / 2,
          hitCotton.y + hitCotton.h / 2,
          14,
          '#f9a8d4',
          190
        );
        this.emitHud(true);
      }
    }

    const px = this.player.x + this.player.w / 2;
    const py = this.player.y + this.player.h;

    if (events.jumped) {
      this.audio.playJump(false);
      this.spawnBurst(px, py, 5, '#e8e0d0', 90);
    }
    if (events.doubleJumped) {
      this.audio.playJump(true);
      this.spawnBurst(px, py - 8, 8, character.palette.eyeStar, 120, 'star');
    }
    if (events.wallJumped) {
      this.audio.playJump(true);
      this.spawnBurst(px, py - 24, 6, '#f5efe6', 110);
    }
    if (events.dashed) {
      this.audio.playDash();
      this.spawnBurst(px, py - 24, 7, character.palette.furLight, 130);
    }
    if (events.landed && events.landSpeed > 260) {
      this.spawnBurst(px, py, 5, '#dfd4c1', 85);
    }
    if (events.bounced) {
      this.audio.playBounce();
      this.trauma = Math.min(1, this.trauma + 0.28);
      this.spawnBurst(px, py, 10, '#fef08a', 150, 'star');
    }
    if (events.crateHit) {
      this.audio.playCoin();
      this.spawnBurst(
        events.crateHit.x + events.crateHit.w / 2,
        events.crateHit.y,
        10,
        '#facc15',
        165,
        'star'
      );
      const bonus = events.crateHit.bonusCoins ?? 2;
      this.spawnFloatingText(
        events.crateHit.x + events.crateHit.w / 2,
        events.crateHit.y - 12,
        `+${bonus} монет`,
        '#fde047'
      );
      if (this.multiplayer.isConnected()) {
        const crate = events.crateHit;
        void this.multiplayer
          .claimSharedEntity('crate', crate.id, crate.x + crate.w / 2, crate.y)
          .then((won) => {
            if (!won) {
              this.player.coins = Math.max(0, this.player.coins - bonus);
              this.player.gold = Math.max(0, this.player.gold - bonus);
              this.player.score = Math.max(0, this.player.score - bonus * 100);
              this.emitHud(true);
            }
          });
      }
    } else if (events.coinsCollected > 0) {
      this.audio.playCoin();
      this.spawnBurst(px, py - 28, 6, '#fde047', 110, 'star');
      if (this.multiplayer.isConnected() && events.collectedCoinIds) {
        for (const coinId of events.collectedCoinIds) {
          const coinObj = this.coins.find((c) => c.id === coinId);
          const value = coinObj?.value ?? 1;
          void this.multiplayer
            .claimSharedEntity('coin', coinId, coinObj?.x, coinObj?.y)
            .then((won) => {
              if (!won) {
                this.player.coins = Math.max(0, this.player.coins - value);
                this.player.gold = Math.max(0, this.player.gold - value);
                this.player.score = Math.max(0, this.player.score - 100 * value);
                this.emitHud(true);
              }
            });
        }
      }
    }
    if (events.enemyStomped) {
      this.audio.playStomp();
      this.hitstopTimer = 0.045;
      this.trauma = Math.min(1, this.trauma + 0.34);
      const stomped = events.enemyStomped;
      const ex = stomped.x + stomped.w / 2;
      const ey = stomped.y + stomped.h / 2;
      this.spawnBurst(ex, ey, 14, '#fffaf0', 175, 'star');
      const bonus = 150 * Math.min(this.player.combo, 4);
      this.spawnFloatingText(ex, ey - 16, `+${bonus}`, '#fef08a');

      const tryDropHeart = () => {
        const heartId = this.multiplayer.isConnected()
          ? `heart-${stomped.id}`
          : `heart-${++this.heartCounter}`;
        const dropped = maybeCreateHeartPickup(stomped, heartId);
        if (dropped) {
          this.hearts.push(dropped);
          this.spawnBurst(ex, ey - 8, 8, '#fb7185', 110, 'star');
          if (this.multiplayer.isConnected()) {
            this.multiplayer.broadcastHeartSpawn(dropped);
          }
        }
      };

      if (this.multiplayer.isConnected()) {
        void this.multiplayer
          .claimSharedEntity('enemy', stomped.id, ex, ey)
          .then((won) => {
            if (won) {
              tryDropHeart();
            } else {
              this.player.score = Math.max(0, this.player.score - bonus);
              this.player.stomps = Math.max(0, this.player.stomps - 1);
              this.emitHud(true);
            }
          });
      } else {
        tryDropHeart();
      }
    }

    // Update & collect dropped heart pickups
    updateHeartPickups(this.hearts, this.blocks, dt);
    const heartRes = collectHeartPickups(this.player, this.hearts);
    if (heartRes.collected > 0) {
      this.audio.playHeartPickup();
      this.spawnBurst(heartRes.lastX, heartRes.lastY, 12, '#fb7185', 145, 'star');
      this.spawnFloatingText(
        heartRes.lastX,
        heartRes.lastY - 18,
        heartRes.healed > 0 ? '+1 ❤' : `+${heartRes.bonusScore}`,
        heartRes.healed > 0 ? '#fda4af' : '#fde047'
      );
      if (this.multiplayer.isConnected() && heartRes.claimedIds) {
        for (const hId of heartRes.claimedIds) {
          void this.multiplayer.claimSharedEntity('drop', hId, heartRes.lastX, heartRes.lastY);
        }
      }
    }

    // Update & collect boss victory treasure drops
    updateRewardDrops(this.rewardDrops, this.blocks, dt);
    const rewardRes = collectRewardDrops(this.player, this.rewardDrops);
    if (rewardRes.count > 0) {
      this.audio.playGemPickup();
      this.spawnBurst(
        rewardRes.lastX,
        rewardRes.lastY,
        rewardRes.hadCrown ? 18 : 11,
        rewardRes.hadCrown ? '#fde047' : '#67e8f9',
        165,
        'star'
      );
      this.spawnFloatingText(
        rewardRes.lastX,
        rewardRes.lastY - 18,
        `+${rewardRes.score}`,
        rewardRes.hadCrown ? '#fef08a' : '#a5f3fc'
      );
      if (this.multiplayer.isConnected() && rewardRes.claimedIds) {
        for (const rId of rewardRes.claimedIds) {
          void this.multiplayer.claimSharedEntity('drop', rId, rewardRes.lastX, rewardRes.lastY);
        }
      }
    }

    if (events.checkpointActivated) {
      this.unlockedCheckpointIds = unlockCheckpointForMap(this.map, 'cp1');
      this.audio.playCheckpoint();
      this.spawnBurst(this.checkpoint.x, this.checkpoint.y - 60, 14, '#86efac', 165, 'star');
      this.spawnFloatingText(this.checkpoint.x, this.checkpoint.y - 96, 'Чекпоинт!', '#bbf7d0');
      if (this.multiplayer.isConnected()) {
        void this.multiplayer.claimSharedEntity('checkpoint', 'cp1', this.checkpoint.x, this.checkpoint.y);
      }
    }
    if (events.playerHurt) {
      this.audio.playHurt();
      this.hitstopTimer = 0.055;
      this.trauma = Math.min(1, this.trauma + 0.55);
      this.spawnBurst(px, py - 28, 12, '#fda4af', 180);
    }

    // Keep adaptive lo-fi soundtrack synchronized with outdoor / castle / boss / forest state
    this.syncMusicMode();

    // Immediate discrete HUD push on key events
    if (
      events.coinsCollected > 0 ||
      events.enemyStomped ||
      heartRes.collected > 0 ||
      rewardRes.count > 0 ||
      events.playerHurt ||
      events.checkpointActivated
    ) {
      this.emitHud(true);
    }

    // Silky critically-damped lookahead camera with subtle vertical follow
    const viewWorldW = this.viewW / this.worldScale;
    const speedRatio = Math.max(-1, Math.min(1, this.player.vx / PHYSICS.baseRunSpeed));
    const desiredLook =
      Math.abs(this.player.vx) > 25 ? speedRatio * 128 : this.player.facing * 68;
    this.camLookAhead += (desiredLook - this.camLookAhead) * (1 - Math.exp(-3.4 * dt));

    const maxCamX = Math.max(0, this.map.worldWidth - viewWorldW);
    const targetCamX = Math.max(
      0,
      Math.min(maxCamX, this.player.x + this.player.w / 2 + this.camLookAhead - viewWorldW * 0.44)
    );

    // Critically-damped spring follow horizontally (eliminates harsh start/stop snaps)
    const omegaX = 6.2;
    const dx = targetCamX - this.camX;
    if (Math.abs(dx) > 4 || Math.abs(this.camVx) > 2) {
      const accelX = omegaX * omegaX * dx - 2 * omegaX * this.camVx;
      this.camVx += accelX * dt;
      this.camX += this.camVx * dt;
      if (this.camX < 0) {
        this.camX = 0;
        this.camVx = 0;
      } else if (this.camX > maxCamX) {
        this.camX = maxCamX;
        this.camVx = 0;
      }
    } else {
      this.camVx *= 0.85;
    }

    // Gentle vertical follow on high jumps / super mushroom bounces
    const targetCamY = Math.min(0, Math.max(-210, (this.player.y - 300) * 0.62));
    const omegaY = 5.4;
    const dy = targetCamY - this.camY;
    const accelY = omegaY * omegaY * dy - 2 * omegaY * this.camVy;
    this.camVy += accelY * dt;
    this.camY += this.camVy * dt;
    if (this.camY > 0) {
      this.camY = 0;
      this.camVy = 0;
    }

    // Smoothly interpolate remote players & broadcast local position at ~20Hz
    if (this.multiplayer.isConnected()) {
      const interp = 1 - Math.exp(-16 * dt);
      for (const [id, rp] of this.remotePlayers) {
        if (this.worldTime - rp.lastSeenAt > 12) {
          this.remotePlayers.delete(id);
          continue;
        }
        rp.x += (rp.targetX - rp.x) * interp;
        rp.y += (rp.targetY - rp.y) * interp;
      }
      this.multiplayer.sendPlayerState({
        characterId: this.characterId,
        x: Math.round(this.player.x * 10) / 10,
        y: Math.round(this.player.y * 10) / 10,
        vx: Math.round(this.player.vx),
        vy: Math.round(this.player.vy),
        facing: this.player.facing,
        mood: this.player.mood,
        runCycle: Math.round(this.player.runCycle * 100) / 100,
        earLag: Math.round(this.player.earLag * 100) / 100,
        medalSwing: Math.round(this.player.medalSwing * 100) / 100,
        scaleX: Math.round(this.player.scaleX * 100) / 100,
        scaleY: Math.round(this.player.scaleY * 100) / 100,
        blinking: this.player.blinkTimer < 0,
        hitFlash: this.player.hitFlashTimer > 0,
        grounded: this.player.grounded,
        hp: this.player.hp,
        maxHp: this.player.maxHp,
      });
    }

    // Outcome transitions — reach the finish flag past the Mystic Forest!
    if (events.reachedGoal) {
      this.player.score += Math.max(0, Math.round(900 - this.runElapsed * 6));
      this.spawnBurst(this.map.goal.x, this.map.goal.y - 120, 28, '#facc15', 230, 'star');
      this.spawnBurst(this.map.goal.x, this.map.goal.y - 120, 18, '#6ee7b7', 190, 'star');
      this.finalizeOutcome('victory');
    } else if (this.player.hp <= 0 && this.defeatDelayTimer <= 0) {
      this.defeatDelayTimer = 0.48;
      this.emitHud(true);
    }
  }

  private finalizeOutcome(outcome: GameOutcome): void {
    this.clearHeldInputs();
    this.outcome = outcome;
    if (outcome === 'victory') {
      this.audio.playVictory();
    } else {
      this.audio.playDefeat();
    }

    if (this.player.score > this.bestScore) {
      this.bestScore = this.player.score;
      this.isNewBest = true;
      this.saveBestScore(this.map.id, this.bestScore);
    }

    this.phase = 'gameover';
    this.syncBodyState('gameover');
    this.syncMusicMode();
    this.audio.updateLavaAmbience(0, 0);
    this.frozenSnapshot = this.buildHudSnapshot();
    this.callbacks.onHudUpdate(this.frozenSnapshot);
  }

  private getActiveBoss(): BossState | null {
    if (this.candyBoss && this.candyBoss.active && this.candyBoss.phase !== 'defeated') {
      return this.candyBoss;
    }
    if (this.minesBoss && this.minesBoss.active && this.minesBoss.phase !== 'defeated') {
      return this.minesBoss;
    }
    if (this.boss && this.boss.active && this.boss.phase !== 'defeated') {
      return this.boss;
    }
    return null;
  }

  private syncMusicMode(): void {
    const biome = this.getBiomeAtX(this.player.x);
    const inCastle = biome.dungeon >= 0.5;
    const inForest = biome.forest >= 0.5;
    const inMines = biome.mines >= 0.5;
    const inCandy = biome.candy >= 0.5;
    const inCandyStorm = biome.candyStorm >= 0.5;
    const inParadise = biome.paradise >= 0.5;
    const bossActive = Boolean(this.getActiveBoss());
    this.audio.setMusicMode(
      selectMusicMode(this.phase, inCastle, bossActive, inForest, inMines, inCandy, inCandyStorm, inParadise)
    );
  }

  private updateParticles(dt: number): void {
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    for (const ft of this.floatTexts) {
      if (!ft.active) continue;
      ft.life -= dt;
      if (ft.life <= 0) {
        ft.active = false;
        continue;
      }
      ft.y += ft.vy * dt;
    }
  }

  private buildHudSnapshot(): HudSnapshot {
    const dashCd = PHYSICS.dashCooldown * (this.player.upgrades.dash_charm > 0 ? 0.7 : 1);
    const dashCharge = Math.max(0, Math.min(1, 1 - this.player.dashCooldown / dashCd));
    const biome = this.getBiomeAtX(this.player.x);
    const inCastle = biome.dungeon >= 0.5;
    const activeBoss = this.getActiveBoss();
    const bossActive = Boolean(activeBoss);
    return {
      phase: this.phase,
      outcome: this.outcome,
      characterId: this.characterId,
      nickname: this.nickname,
      online: this.multiplayer.getSnapshot(),
      mapId: this.map.id,
      mapName: this.map.name,
      biomeName: biome.name,
      inCastle,
      bossActive,
      bossName: activeBoss?.name ?? '',
      bossHp: activeBoss?.hp ?? 0,
      bossMaxHp: activeBoss?.maxHp ?? 0,
      hp: this.player.hp,
      maxHp: this.player.maxHp,
      startingHp: this.startingHp,
      coins: this.player.coins,
      gold: this.player.gold,
      totalCoins: this.totalCoins,
      upgrades: { ...this.player.upgrades },
      nearbyMerchant: this.nearbyMerchant,
      shopOpen: this.shopOpen,
      score: Math.round(this.player.score),
      bestScore: Math.round(this.bestScore),
      elapsed: this.runElapsed,
      progress: computeProgress(this.player.x, this.map.spawnX, this.map.goal.x),
      dashReady: this.player.dashCooldown <= 0,
      dashCharge,
      muted: this.audio.muted,
      damageTaken: this.player.damageTaken,
      stomps: this.player.stomps,
      checkpointReached: this.player.checkpointReached,
      selectedCheckpointId: this.selectedCheckpointId,
      unlockedCheckpointIds: [...this.unlockedCheckpointIds],
      startCheckpointLabel: getCheckpointLabel(this.map, this.selectedCheckpointId),
      isNewBest: this.isNewBest,
      canRevive: !this.reviveUsed,
      reviveUsed: this.reviveUsed,
    };
  }

  private emitHud(force: boolean): void {
    if (this.phase === 'gameover' && this.frozenSnapshot && !force) {
      this.callbacks.onHudUpdate(this.frozenSnapshot);
      return;
    }
    this.callbacks.onHudUpdate(this.buildHudSnapshot());
  }

  private render(): void {
    const ctx = this.ctx;
    const w = this.viewW;
    const h = this.viewH;

    const isCandy = this.map.biomeMode === 'candy';
    const dayNight = getDayNightState(this.phase === 'title' ? 0 : this.runElapsed);
    const biome = this.getBiomeAtX(
      this.phase === 'title' ? 0 : this.camX + (this.viewW / this.worldScale) * 0.4
    );

    // 1. Sky & parallax hills with smooth regional biome landmarks (screen-space)
    if (isCandy) {
      drawCandySkyAndParallax(ctx, w, h, this.camX, this.worldTime);
      if (biome.candyStorm > 0.01) {
        drawCandyStormSkyAndParallax(ctx, w, h, this.camX, this.worldTime, biome.candyStorm);
      }
      if (biome.paradise > 0.01) {
        drawParadiseSkyAndParallax(ctx, w, h, this.camX, this.worldTime, biome.paradise);
      }
    } else {
      drawSkyAndParallax(ctx, w, h, this.camX, this.worldTime, this.map, dayNight, biome);
    }

    // Subtle sunlit pollen motes by day / glowing fireflies by night (fade out inside castle / candy sky)
    if (!isCandy && biome.dungeon < 0.95) {
      ctx.save();
      ctx.globalAlpha = 1 - biome.dungeon;
      const isNight = dayNight.nightFactor > 0.4;
      ctx.fillStyle = isNight
        ? `rgba(254, 240, 138, ${0.45 + 0.35 * Math.sin(this.worldTime * 4)})`
        : 'rgba(255, 251, 224, 0.55)';
      for (let i = 0; i < 16; i++) {
        const mx = (((i * 197 + this.worldTime * (12 + (i % 4) * 4) - this.camX * 0.32) % (w + 40)) + (w + 40)) % (w + 40) - 20;
        const my = (((i * 89 - this.worldTime * (7 + (i % 3) * 3)) % (h * 0.78)) + h * 0.78) % (h * 0.78) + 28;
        const mr = (isNight ? 2.1 : 1.6) + (i % 3) * 0.85;
        ctx.beginPath();
        ctx.arc(mx, my, mr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 1b. Dark fantasy castle interior smoothly cross-fading over outdoor sky
    if (biome.dungeon > 0.01) {
      drawCastleInteriorBg(
        ctx,
        w,
        h,
        this.camX,
        this.worldTime,
        biome.dungeon,
        biome.tower,
        biome.forge
      );
    }

    // 1c. Enchanted Mystic Forest twilight backdrop past the castle exit
    if (biome.forest > 0.01) {
      drawMysticForestBg(ctx, w, h, this.camX, this.worldTime, biome.forest);
    }

    // 1d. Moody dark-violet Mines backdrop with cached diamond & ore veins
    if (biome.mines > 0.01) {
      drawMinesBg(ctx, w, h, this.camX, this.worldTime, biome.mines);
    }

    // 2. World transform anchored cleanly to bottom of viewport so ground sits consistently
    const shakeAmt = this.trauma * this.trauma * 10;
    const shakeX = shakeAmt * (Math.random() * 2 - 1);
    const shakeY = shakeAmt * (Math.random() * 2 - 1);
    const isNarrowMobile = this.viewW < 768 && this.phase === 'playing';
    const mobileLift = isNarrowMobile ? Math.min(68, this.viewH * 0.085) : 0;
    const verticalOffset = h - this.map.worldHeight * this.worldScale + 48 * this.worldScale - mobileLift;
    const viewWorldW = w / this.worldScale;
    const visLeft = this.camX - 200;
    const visRight = this.camX + viewWorldW + 200;

    ctx.save();
    ctx.translate(shakeX, verticalOffset + shakeY);
    ctx.scale(this.worldScale, this.worldScale);
    ctx.translate(-this.camX, -this.camY);

    // Decor behind platforms (culled strictly to camera viewport)
    const visibleDecor = this.map.decor.filter((d) => d.x >= visLeft - 140 && d.x <= visRight + 140);
    if (visibleDecor.length > 0) {
      drawDecor(ctx, visibleDecor, this.worldTime);
    }

    // Castle entrance solid wall facade first, then interior banners, torches, portcullis & exit gate
    if (this.map.castle && this.map.castle.arenaEndX + 260 >= visLeft && this.map.castle.gateX - 220 <= visRight) {
      const arenaLocked = Boolean(this.boss && this.boss.active && this.boss.phase !== 'defeated');
      drawCastleGate(
        ctx,
        this.map.castle.gateX,
        this.map.castle.floorY,
        this.worldTime,
        this.map.castle.arenaEndX + 180,
        Math.min(1, biome.dungeon + biome.forest)
      );
      drawCastleProps(ctx, this.map.castle, this.worldTime, arenaLocked);
      drawCastleExitGate(
        ctx,
        this.map.castle.arenaEndX,
        this.map.castle.floorY,
        this.worldTime,
        this.exitGateOpen
      );
    }

    // Mines timber shaft entrance & Ore Golem amethyst exit barrier
    if (this.map.minesArena) {
      const ma = this.map.minesArena;
      if (ma.descentEndX + 260 >= visLeft && ma.descentStartX - 120 <= visRight) {
        drawMinesEntranceShaft(ctx, ma.descentStartX, ma.descentEndX, ma.floorY, this.worldTime);
      }
      if (ma.arenaEndX + 100 >= visLeft && ma.arenaEndX - 100 <= visRight) {
        drawMinesExitGate(ctx, ma.arenaEndX, ma.floorY, this.worldTime, this.minesExitOpen);
      }
    }

    // Elevated Candy Fly storm exit energy barrier guarding the Level 2 finish flag
    if (this.map.candyArena) {
      const ca = this.map.candyArena;
      if (ca.arenaEndX + 100 >= visLeft && ca.arenaEndX - 100 <= visRight) {
        drawCandyStormExitGate(ctx, ca.arenaEndX, ca.floorY, this.worldTime, this.candyExitOpen);
      }
    }

    // Checkpoints & finish flag (culled to camera viewport)
    for (const cp of [
      this.checkpoint,
      this.secondCheckpoint,
      this.thirdCheckpoint,
      this.fourthCheckpoint,
      this.fifthCheckpoint,
      this.sixthCheckpoint,
      this.seventhCheckpoint,
      this.eighthCheckpoint,
      this.ninthCheckpoint,
    ]) {
      if (cp && cp.x >= visLeft && cp.x <= visRight) {
        if (isCandy && cp.x >= 26420) drawParadiseCheckpoint(ctx, cp, this.worldTime);
        else if (isCandy && cp.x >= 11700) drawCandyStormCheckpoint(ctx, cp, this.worldTime);
        else if (isCandy) drawCandyCheckpoint(ctx, cp, this.worldTime);
        else drawCheckpoint(ctx, cp, this.worldTime);
      }
    }
    if (this.map.goal.x >= visLeft && this.map.goal.x <= visRight) {
      if (isCandy && this.map.goal.x >= 26420) drawParadiseGoalFlag(ctx, this.map.goal, this.worldTime);
      else if (isCandy && this.map.goal.x >= 11700) drawCandyStormGoalFlag(ctx, this.map.goal, this.worldTime);
      else if (isCandy) drawCandyGoalFlag(ctx, this.map.goal, this.worldTime);
      else drawGoalFlag(ctx, this.map.goal, this.worldTime);
    }

    // Biome-transition merchant stalls (friendly NPC upgrades)
    if (this.map.merchants) {
      for (const m of this.map.merchants) {
        if (m.x >= visLeft && m.x <= visRight) {
          drawMerchantStall(ctx, m, this.worldTime, this.nearbyMerchant?.id === m.id);
        }
      }
    }

    // Glowing molten lava pools beneath castle bridges
    if (this.map.lavaPools) {
      for (const lava of this.map.lavaPools) {
        if (lava.x + lava.w >= visLeft && lava.x <= visRight) {
          drawLavaPool(ctx, lava, this.worldTime);
        }
      }
    }

    // Enchanted emerald rivers & jumping piranhas in expanded Mystic Forest
    if (this.map.riverPools) {
      for (const river of this.map.riverPools) {
        if (river.x + river.w >= visLeft && river.x <= visRight) {
          drawRiverPool(ctx, river, this.worldTime);
        }
      }
    }
    for (const pir of this.piranhas) {
      if (pir.x >= visLeft && pir.x <= visRight) {
        drawPiranha(ctx, pir, this.worldTime);
      }
    }

    // Blocks (culled)
    for (const b of this.blocks) {
      if (b.x + b.w >= visLeft && b.x <= visRight) {
        drawBlock(ctx, b, this.map, this.worldTime);
      }
    }

    // Moving platforms (culled)
    for (const p of this.platforms) {
      if (p.x + p.w >= visLeft && p.x <= visRight) {
        drawMovingPlatform(ctx, p);
      }
    }

    // Coins (culled)
    for (const c of this.coins) {
      if (!c.collected && c.x >= visLeft && c.x <= visRight) {
        drawCoin(ctx, c, this.worldTime);
      }
    }

    // Chubby flightless dragon boss
    if (this.boss && this.boss.x + this.boss.w >= visLeft && this.boss.x <= visRight) {
      drawDragonBoss(ctx, this.boss, this.worldTime);
    }

    // Monumental 8-HP Ore Golem boss in deep Mines chamber
    if (this.minesBoss && this.minesBoss.x + this.minesBoss.w >= visLeft && this.minesBoss.x <= visRight) {
      drawOreGolemBoss(ctx, this.minesBoss, this.worldTime);
    }

    // Glowing spinning diamond projectiles fired by Ore Golem
    for (const dp of this.diamondProjectiles) {
      if (dp.x + dp.w >= visLeft && dp.x <= visRight) {
        drawDiamondProjectile(ctx, dp, this.worldTime);
      }
    }

    // Flying 10-HP angry fat Candy Fly boss in the elevated storm arena
    if (this.candyBoss && this.candyBoss.x + this.candyBoss.w >= visLeft - 380 && this.candyBoss.x <= visRight + 380) {
      drawCandyFlyBoss(ctx, this.candyBoss, this.worldTime);
    }

    // Stormy cotton-candy projectiles shot by the Candy Fly
    for (const cp of this.cottonProjectiles) {
      if (cp.x + cp.w >= visLeft && cp.x <= visRight) {
        drawCottonProjectile(ctx, cp, this.worldTime);
      }
    }

    // Rare heart drops from defeated enemies (and guaranteed boss reward heart)
    for (const hp of this.hearts) {
      if (hp.x >= visLeft && hp.x <= visRight) {
        drawHeartPickup(ctx, hp, this.worldTime);
      }
    }

    // Boss victory treasure gems & golden crown
    for (const r of this.rewardDrops) {
      if (r.x >= visLeft && r.x <= visRight) {
        drawRewardDrop(ctx, r, this.worldTime);
      }
    }

    // Enemies (culled)
    for (const e of this.enemies) {
      if (e.x + e.w >= visLeft && e.x <= visRight) {
        drawEnemy(ctx, e, this.worldTime);
      }
    }

    // Magical fluttering forest butterflies (strictly culled to visible screen & Mystic Forest range!)
    drawForestButterfliesWorld(ctx, 17280, 31480, 560, this.worldTime, visLeft, visRight);

    // Drifting sakura petals & golden pollen across the Paradise Gardens
    if (isCandy) {
      drawParadiseAmbientPetals(ctx, 26420, this.map.worldWidth, 560, this.worldTime, visLeft, visRight);
    }

    // Soft warm glow behind Labubu during night, inside dark castle, twilight forest, deep mines, or candy storm
    const glowStrength = isCandy
      ? biome.candyStorm * 0.85
      : Math.max(
          dayNight.nightFactor,
          biome.dungeon * 0.9,
          biome.forest * 0.72,
          biome.mines * 0.88
        );
    if (glowStrength > 0.25) {
      const gx = this.player.x + this.player.w / 2;
      const gy = this.player.y + this.player.h * 0.45;
      const pGlow = ctx.createRadialGradient(gx, gy, 12, gx, gy, 122);
      pGlow.addColorStop(0, `rgba(255, 232, 180, ${glowStrength * 0.36})`);
      pGlow.addColorStop(1, 'rgba(255, 232, 180, 0)');
      ctx.fillStyle = pGlow;
      ctx.beginPath();
      ctx.arc(gx, gy, 122, 0, Math.PI * 2);
      ctx.fill();
    }

    // Grounded contact shadow beneath Labubu
    if (this.player.grounded) {
      ctx.fillStyle = 'rgba(45, 31, 24, 0.22)';
      ctx.beginPath();
      ctx.ellipse(
        this.player.x + this.player.w / 2,
        this.player.y + this.player.h + 1,
        18 * this.player.scaleX,
        5,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }

    // Remote online teammates rendered behind local player with their nickname tag above head
    if (this.remotePlayers.size > 0) {
      for (const rp of this.remotePlayers.values()) {
        if (rp.x + 60 < visLeft || rp.x - 60 > visRight) continue;
        const rChar = getCharacterById(rp.characterId);
        if (rp.grounded) {
          ctx.fillStyle = 'rgba(45, 31, 24, 0.18)';
          ctx.beginPath();
          ctx.ellipse(
            rp.x + this.player.w / 2,
            rp.y + this.player.h + 1,
            17 * rp.scaleX,
            4.5,
            0,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
        ctx.save();
        ctx.globalAlpha = 0.92;
        drawLabubu(ctx, rp.x + this.player.w / 2, rp.y + this.player.h, 0.92, {
          palette: rChar.palette,
          mood: rp.mood,
          facing: rp.facing,
          runCycle: rp.runCycle,
          earLag: rp.earLag,
          medalSwing: rp.medalSwing,
          scaleX: rp.scaleX,
          scaleY: rp.scaleY,
          blinking: rp.blinking,
          hitFlash: rp.hitFlash,
          idleTime: this.worldTime,
        });
        ctx.restore();
        this.drawNicknameTag(ctx, rp.x + this.player.w / 2, rp.y - 46, rp.nickname, false);
      }
    }

    // Selected Labubu player character
    const character = getCharacterById(this.characterId);
    const invulnFlicker =
      this.player.invulnTimer > 0 && Math.floor(this.player.invulnTimer * 14) % 2 === 0;
    if (!invulnFlicker) {
      drawLabubu(
        ctx,
        this.player.x + this.player.w / 2,
        this.player.y + this.player.h,
        0.94,
        {
          palette: character.palette,
          mood: this.player.mood,
          facing: this.player.facing,
          runCycle: this.player.runCycle,
          earLag: this.player.earLag,
          medalSwing: this.player.medalSwing,
          scaleX: this.player.scaleX,
          scaleY: this.player.scaleY,
          blinking: this.player.blinkTimer < 0,
          hitFlash: this.player.hitFlashTimer > 0,
          idleTime: this.worldTime,
        }
      );
    }

    // Show nickname above local Labubu when set or connected online
    const localLabel = this.nickname || (this.multiplayer.isConnected() ? this.multiplayer.getDisplayName() : '');
    if (localLabel && (this.phase === 'playing' || this.phase === 'title')) {
      this.drawNicknameTag(
        ctx,
        this.player.x + this.player.w / 2,
        this.player.y - 48,
        localLabel,
        true
      );
    }

    // Pooled particles
    for (const p of this.particles) {
      if (!p.active) continue;
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      if (p.shape === 'star') {
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const r = i % 2 === 0 ? p.size * 1.4 : p.size * 0.5;
          const a = (i * Math.PI) / 4;
          if (i === 0) ctx.moveTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r);
          else ctx.lineTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // Floating score popups
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 18px Rubik, system-ui, sans-serif';
    for (const ft of this.floatTexts) {
      if (!ft.active) continue;
      const alpha = Math.max(0, Math.min(1, (ft.life / ft.maxLife) * 1.3));
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#2d1f18';
      ctx.lineWidth = 4;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;

    ctx.restore();

    // Subtle atmospheric twilight/night tint over the outdoor daytime world only
    const tintFactor = isCandy
      ? 0
      : dayNight.nightFactor * (1 - biome.dungeon) * (1 - biome.forest) * (1 - biome.mines);
    if (tintFactor > 0.05) {
      ctx.fillStyle = `rgba(12, 24, 52, ${tintFactor * 0.24})`;
      ctx.fillRect(0, 0, w, h);
    }
  }

  private drawNicknameTag(
    ctx: CanvasRenderingContext2D,
    centerX: number,
    y: number,
    label: string,
    isSelf: boolean
  ): void {
    const clean = label.trim().slice(0, 18);
    if (!clean) return;
    ctx.save();
    ctx.font = '800 13px Rubik, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const textW = ctx.measureText(clean).width;
    const padX = 8;
    const boxW = Math.max(36, textW + padX * 2);
    const boxH = 22;
    const bx = centerX - boxW / 2;
    const by = y - boxH / 2;

    ctx.fillStyle = isSelf ? 'rgba(61, 42, 33, 0.88)' : 'rgba(255, 250, 240, 0.92)';
    ctx.strokeStyle = isSelf ? '#facc15' : '#3d2a21';
    ctx.lineWidth = isSelf ? 2 : 1.75;
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isSelf ? '#fffaf0' : '#2d1f18';
    ctx.fillText(clean, centerX, y + 0.5);
    ctx.restore();
  }
}
