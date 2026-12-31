export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';
export type GameOutcome = 'none' | 'victory' | 'defeat';

export type LabubuId = 'cocoa' | 'cream' | 'matcha' | 'berry' | 'blueberry';

export interface LabubuPalette {
  furMain: string;
  furDark: string;
  furLight: string;
  furEdge: string;
  faceSkin: string;
  faceShade: string;
  earInner: string;
  earSlot: string;
  blush: string;
  nose: string;
  eyeIris: string;
  eyeStar: string;
  teeth: string;
  medalFill: string;
  medalRim: string;
  strap: string;
  accentUi: string;
}

export interface LabubuStats {
  speedMult: number;
  jumpMult: number;
  dashMult: number;
  airControlMult: number;
  gravityMult: number;
  /** Display ratings 1..5 */
  speedRating: number;
  jumpRating: number;
  agilityRating: number;
}

export interface LabubuCharacter {
  id: LabubuId;
  name: string;
  subtitle: string;
  traitLabel: string;
  palette: LabubuPalette;
  stats: LabubuStats;
}

export type BlockKind = 'ground' | 'brick' | 'crate' | 'stone' | 'pipe' | 'bounce';

export interface Block {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: BlockKind;
  style?: 'default' | 'castle' | 'forest' | 'mines' | 'candy' | 'candy_storm' | 'paradise';
  /** If true, player can jump up through from underneath while top remains solid (enemies remain blocked) */
  oneWay?: boolean;
  used?: boolean;
  bumpTimer?: number;
  bounceCompress?: number;
  /** Bonus coins popped when hit from below (crates) */
  bonusCoins?: number;
}

export interface LavaPool {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface RiverPool {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PiranhaConfig {
  id: string;
  x: number;
  /** Water surface Y line where piranha erupts & dives back in */
  waterY: number;
  /** Peak height above waterY */
  jumpHeight: number;
  /** Total loop duration in seconds (submerged + telegraph + leap) */
  cycleDuration: number;
  /** Initial phase offset in seconds */
  phaseOffset: number;
}

export interface PiranhaState {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  vy: number;
  waterY: number;
  jumpHeight: number;
  cycleDuration: number;
  phaseOffset: number;
  /** 'submerged' | 'telegraph' | 'airborne' */
  phase: 'submerged' | 'telegraph' | 'airborne';
  /** 0..1 warning ripple strength while telegraphing */
  telegraphAlpha: number;
  /** Pitch angle in radians for visual nose-up / nose-down dive */
  angle: number;
  chompPhase: number;
}

export type MerchantTheme = 'alpine' | 'canyon' | 'castle' | 'dungeon' | 'forest' | 'river' | 'mines' | 'candy' | 'candy_storm' | 'paradise';

export interface MerchantDef {
  id: string;
  name: string;
  greeting: string;
  x: number;
  y: number;
  theme: MerchantTheme;
}

export type ShopUpgradeId = 'extra_heart' | 'speed_boots' | 'jump_spring' | 'dash_charm' | 'heal_potion';

export interface UpgradeLevels {
  extra_heart: number;
  speed_boots: number;
  jump_spring: number;
  dash_charm: number;
}

export interface CastleConfig {
  /** World X where the gothic entrance archway stands */
  gateX: number;
  /** World X where interior dark-fantasy background fully takes over */
  interiorStartX: number;
  /** World X where the boss arena starts (portcullis shuts behind player) */
  arenaStartX: number;
  /** World X right wall/exit archway of boss arena */
  arenaEndX: number;
  /** Ground Y inside castle */
  floorY: number;
  /** Wall torch world positions for moody flickering lighting */
  torches: { x: number; y: number }[];
  /** Tattered hanging banners inside castle */
  banners: { x: number; y: number; h: number }[];
}

export type BossPhase = 'dormant' | 'patrol' | 'telegraph' | 'charge' | 'dash' | 'hop' | 'hurt' | 'defeated';

export interface BossConfig {
  id: string;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  maxHp: number;
  minX: number;
  maxX: number;
  baseY: number;
  triggerX: number;
}

export interface BossState {
  id: string;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  dir: 1 | -1;
  hp: number;
  maxHp: number;
  minX: number;
  maxX: number;
  baseY: number;
  triggerX: number;
  active: boolean;
  phase: BossPhase;
  phaseTimer: number;
  cycleCount: number;
  invulnTimer: number;
  hitFlash: number;
  walkCycle: number;
  squashX: number;
  squashY: number;
  defeatTimer: number;
  grounded: boolean;
  roaredOnTrigger: boolean;
  /** Optional flying-boss timers & locked dash vector */
  hoverPhase?: number;
  shotTimer?: number;
  dashTimer?: number;
  dashTargetVx?: number;
  dashTargetVy?: number;
  arenaFloorY?: number;
  flyMinY?: number;
  flyMaxY?: number;
}

export interface MovingPlatform {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  baseX: number;
  baseY: number;
  rangeX: number;
  rangeY: number;
  speed: number;
  phase: number;
  vx: number;
  vy: number;
  style?: 'default' | 'castle' | 'forest' | 'mines' | 'candy' | 'candy_storm' | 'paradise';
}

export interface Coin {
  id: string;
  x: number;
  y: number;
  collected: boolean;
  phase: number;
  /** Optional pop animation for coins spawned from crates */
  popY?: number;
  popVy?: number;
  value?: number;
}

export interface HeartPickup {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  grounded: boolean;
  /** If true (e.g., dropped by an aerial wasp), floats gently instead of falling into a pit */
  hover: boolean;
  life: number;
  maxLife: number;
  phase: number;
}

/** Bouncing treasure reward dropped when a boss is defeated */
export interface RewardDrop {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  grounded: boolean;
  kind: 'gem' | 'crown';
  scoreValue: number;
  phase: number;
}

/** Glowing faceted crystal shard launched by the Ore Golem boss */
export interface DiamondProjectile {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  life: number;
  color: 'cyan' | 'amethyst';
}

/** Fluffy stormy cotton-candy glob shot by the Candy Fly boss */
export interface CottonProjectile {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  life: number;
  wobblePhase: number;
}

export type EnemyKind =
  | 'hopper'
  | 'roller'
  | 'wasp'
  | 'shroom'
  | 'wisp'
  | 'beetle'
  | 'bat'
  | 'crystal_slime'
  | 'ore_beetle'
  | 'gummy_bear'
  | 'candy_puff'
  | 'lollipop_hopper'
  | 'dark_gummy_bear'
  | 'storm_puff'
  | 'licorice_hopper'
  | 'garden_beetle'
  | 'cherub_puff'
  | 'lotus_hopper';

export interface Enemy {
  id: string;
  kind: EnemyKind;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  minX: number;
  maxX: number;
  baseY: number;
  alive: boolean;
  /** Seconds remaining in KO animation before hidden */
  koTimer: number;
  koVy: number;
  dir: 1 | -1;
  phase: number;
  /** Visual telegraph timer before a lunge/hop */
  telegraphTimer: number;
  grounded: boolean;
  hitFlash: number;
}

export interface Checkpoint {
  x: number;
  y: number;
  activated: boolean;
}

export interface FlagGoal {
  x: number;
  y: number;
  h: number;
}

export interface PropDecor {
  x: number;
  y: number;
  kind:
    | 'bush'
    | 'flower'
    | 'sign'
    | 'tree'
    | 'rock'
    | 'fence'
    | 'ftree'
    | 'fshroom'
    | 'fern'
    | 'flantern'
    | 'fruin'
    | 'mbeam'
    | 'mdiamond'
    | 'mamethyst'
    | 'more'
    | 'mlantern'
    | 'mcart'
    | 'mrail'
    | 'msign'
    | 'cotton_tree'
    | 'lollipop'
    | 'candy_cane'
    | 'macaron'
    | 'gummy_bush'
    | 'candy_sign'
    | 'sugar_flower'
    | 'cupcake'
    | 'storm_tree'
    | 'dark_lollipop'
    | 'licorice_cane'
    | 'dark_macaron'
    | 'storm_bush'
    | 'storm_sign'
    | 'dark_cupcake'
    | 'paradise_tree'
    | 'marble_arch'
    | 'fountain'
    | 'rose_bush'
    | 'golden_lantern'
    | 'blossom_pillar'
    | 'paradise_sign'
    | 'sun_statue';
  scale: number;
  variant: number;
}

export interface MapTheme {
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  sunColor: string;
  hillFar: string;
  hillMid: string;
  hillNear: string;
  grassTop: string;
  grassEdge: string;
  dirtMain: string;
  dirtDark: string;
}

export interface MapDefinition {
  id: string;
  name: string;
  subtitle: string;
  difficulty: string;
  unlocked: boolean;
  worldWidth: number;
  worldHeight: number;
  biomeMode?: 'default' | 'candy';
  spawnX: number;
  spawnY: number;
  theme: MapTheme;
  blocks: Omit<Block, 'used' | 'bumpTimer' | 'bounceCompress'>[];
  movingPlatforms: Omit<MovingPlatform, 'vx' | 'vy'>[];
  lavaPools?: LavaPool[];
  riverPools?: RiverPool[];
  piranhas?: PiranhaConfig[];
  merchants?: MerchantDef[];
  castle?: CastleConfig;
  boss?: BossConfig;
  minesArena?: {
    descentStartX: number;
    descentEndX: number;
    arenaStartX: number;
    arenaEndX: number;
    floorY: number;
  };
  minesBoss?: BossConfig;
  candyArena?: {
    arenaStartX: number;
    arenaEndX: number;
    floorY: number;
  };
  candyBoss?: BossConfig;
  coins: Omit<Coin, 'collected'>[];
  enemies: Omit<
    Enemy,
    'vx' | 'vy' | 'alive' | 'koTimer' | 'koVy' | 'dir' | 'telegraphTimer' | 'grounded' | 'hitFlash'
  >[];
  checkpoint: Omit<Checkpoint, 'activated'>;
  secondCheckpoint?: Omit<Checkpoint, 'activated'>;
  thirdCheckpoint?: Omit<Checkpoint, 'activated'>;
  fourthCheckpoint?: Omit<Checkpoint, 'activated'>;
  fifthCheckpoint?: Omit<Checkpoint, 'activated'>;
  sixthCheckpoint?: Omit<Checkpoint, 'activated'>;
  seventhCheckpoint?: Omit<Checkpoint, 'activated'>;
  eighthCheckpoint?: Omit<Checkpoint, 'activated'>;
  ninthCheckpoint?: Omit<Checkpoint, 'activated'>;
  goal: FlagGoal;
  decor: PropDecor[];
}

export type PlayerMood = 'idle' | 'run' | 'jump' | 'fall' | 'dash' | 'hurt' | 'victory';

export interface PlayerState {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  onWall: -1 | 0 | 1;
  coyoteTimer: number;
  jumpBufferTimer: number;
  doubleJumpReady: boolean;
  dashTimer: number;
  dashCooldown: number;
  dashBufferTimer: number;
  invulnTimer: number;
  hurtTimer: number;
  hitFlashTimer: number;
  scaleX: number;
  scaleY: number;
  runCycle: number;
  earLag: number;
  medalSwing: number;
  blinkTimer: number;
  mood: PlayerMood;
  hp: number;
  maxHp: number;
  coins: number;
  /** Spendable coins remaining for merchant upgrades */
  gold: number;
  upgrades: UpgradeLevels;
  score: number;
  combo: number;
  comboTimer: number;
  stomps: number;
  damageTaken: number;
  standingPlatformId: string | null;
  lastCheckpointX: number;
  lastCheckpointY: number;
  checkpointReached: boolean;
}

export interface CheckpointOption {
  id: string;
  label: string;
  biomeName: string;
  x: number;
  y: number;
  progressPercent: number;
}

export interface OnlinePlayerSummary {
  id: string;
  nickname: string;
  characterId: LabubuId;
  isHost: boolean;
  isSelf: boolean;
}

export interface OnlineSnapshot {
  configured: boolean;
  status: 'offline' | 'connecting' | 'connected' | 'error';
  roomCode: string | null;
  inviteUrl: string | null;
  isHost: boolean;
  roomStatus: 'lobby' | 'playing';
  players: OnlinePlayerSummary[];
  error: string | null;
}

export interface HudSnapshot {
  phase: GamePhase;
  outcome: GameOutcome;
  characterId: LabubuId;
  nickname: string;
  online: OnlineSnapshot;
  mapId: string;
  mapName: string;
  biomeName: string;
  inCastle: boolean;
  bossActive: boolean;
  bossName: string;
  bossHp: number;
  bossMaxHp: number;
  hp: number;
  maxHp: number;
  startingHp: 3 | 5 | 7;
  coins: number;
  /** Spendable coins available at merchants */
  gold: number;
  totalCoins: number;
  upgrades: UpgradeLevels;
  nearbyMerchant: MerchantDef | null;
  shopOpen: boolean;
  score: number;
  bestScore: number;
  elapsed: number;
  progress: number;
  dashReady: boolean;
  dashCharge: number;
  muted: boolean;
  damageTaken: number;
  stomps: number;
  checkpointReached: boolean;
  selectedCheckpointId: string;
  unlockedCheckpointIds: string[];
  startCheckpointLabel: string;
  isNewBest: boolean;
  canRevive: boolean;
  reviveUsed: boolean;
}

export interface InputState {
  left: boolean;
  right: boolean;
  jumpHeld: boolean;
  jumpJustPressed: boolean;
  dashJustPressed: boolean;
}
