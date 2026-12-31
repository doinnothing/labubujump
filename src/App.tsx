import { useEffect, useRef, useState } from 'react';
import { Flag, Heart, Pause, Play, RotateCcw, Store, Users, Volume2, VolumeX, ArrowLeft, ArrowRight, ArrowUp, Zap } from 'lucide-react';
import { CharacterSelectCard } from './components/CharacterSelectCard';
import { CheckpointModal } from './components/CheckpointModal';
import { OnlineModal } from './components/OnlineModal';
import { ShopModal } from './components/ShopModal';
import { getMapCheckpoints } from './game/checkpoints';
import { LABUBU_CHARACTERS, getCharacterById } from './game/characters';
import { LabubuGameEngine } from './game/engine';
import { MAPS } from './game/maps';
import { createEmptyUpgrades } from './game/shop';
import type { HudSnapshot, LabubuId } from './game/types';

function formatTime(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(whole / 60);
  const secs = whole % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function HeartIcon({ full, compact = false }: { full: boolean; compact?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={compact ? 'w-5 h-5 sm:w-6 sm:h-6 drop-shadow-sm shrink-0' : 'w-6 h-6 sm:w-7 sm:h-7 drop-shadow-sm shrink-0'}
      aria-hidden="true"
    >
      <path
        d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
        fill={full ? '#e11d48' : 'rgba(45, 31, 24, 0.25)'}
        stroke="#2d1f18"
        strokeWidth="2"
      />
      {full && (
        <ellipse cx="8.2" cy="7.8" rx="1.9" ry="1.2" fill="rgba(255,255,255,0.65)" transform="rotate(-24 8.2 7.8)" />
      )}
    </svg>
  );
}

function MedallionIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-6 h-6 drop-shadow-sm" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" fill="#facc15" stroke="#2d1f18" strokeWidth="2.2" />
      <circle cx="12" cy="12" r="6" fill="none" stroke="#fef08a" strokeWidth="1.5" />
      <path d="M12 7.5l1.3 3.2L16.5 12l-3.2 1.3L12 16.5l-1.3-3.2L7.5 12l3.2-1.3z" fill="#b45309" />
    </svg>
  );
}

function TitleEmblem() {
  return (
    <svg
      viewBox="0 0 540 112"
      className="w-[320px] sm:w-[460px] md:w-[500px] h-auto drop-shadow-[0_6px_0_rgba(61,42,33,0.9)]"
      role="img"
      aria-label="Labubu Jump"
    >
      {/* Subtle rounded wooden signboard backing accent ears */}
      <g transform="translate(270 58)">
        <text
          x="0"
          y="-6"
          textAnchor="middle"
          fontFamily="Rubik, system-ui, sans-serif"
          fontWeight="800"
          fontSize="58"
          letterSpacing="2"
          fill="#fffaf0"
          stroke="#3d2a21"
          strokeWidth="12"
          strokeLinejoin="round"
          paintOrder="stroke fill"
        >
          LABUBU
        </text>
        <text
          x="0"
          y="40"
          textAnchor="middle"
          fontFamily="Rubik, system-ui, sans-serif"
          fontWeight="800"
          fontSize="38"
          letterSpacing="6"
          fill="#facc15"
          stroke="#3d2a21"
          strokeWidth="9"
          strokeLinejoin="round"
          paintOrder="stroke fill"
        >
          JUMP
        </text>
      </g>
    </svg>
  );
}

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  outcome: 'none',
  characterId: 'cocoa',
  nickname: '',
  online: {
    configured: false,
    status: 'offline',
    roomCode: null,
    inviteUrl: null,
    isHost: false,
    roomStatus: 'lobby',
    players: [],
    error: null,
  },
  mapId: MAPS[0].id,
  mapName: MAPS[0].name,
  biomeName: 'Солнечная поляна',
  inCastle: false,
  bossActive: false,
  bossName: '',
  bossHp: 0,
  bossMaxHp: 0,
  hp: 3,
  maxHp: 3,
  startingHp: 3,
  coins: 0,
  gold: 0,
  totalCoins: 323,
  upgrades: createEmptyUpgrades(),
  nearbyMerchant: null,
  shopOpen: false,
  score: 0,
  bestScore: 0,
  elapsed: 0,
  progress: 0,
  dashReady: true,
  dashCharge: 1,
  muted: false,
  damageTaken: 0,
  stomps: 0,
  checkpointReached: false,
  selectedCheckpointId: 'start',
  unlockedCheckpointIds: ['start'],
  startCheckpointLabel: 'Старт',
  isNewBest: false,
  canRevive: true,
  reviveUsed: false,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<LabubuGameEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [checkpointModalOpen, setCheckpointModalOpen] = useState(false);
  const [onlineModalOpen, setOnlineModalOpen] = useState(false);

  useEffect(() => {
    if (!mountRef.current) return;
    const engine = new LabubuGameEngine(mountRef.current, {
      onHudUpdate: (snapshot) => setHud(snapshot),
    });
    engineRef.current = engine;

    const inviteCode = engine.getInviteRoomCodeFromUrl();
    if (inviteCode) {
      setOnlineModalOpen(true);
      void engine.joinOnlineRoom(inviteCode);
    }

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const handleSelectCharacter = (id: LabubuId) => {
    engineRef.current?.setCharacter(id);
  };

  const handleSelectMap = (mapId: string) => {
    engineRef.current?.setMap(mapId);
  };

  const activeChar = getCharacterById(hud.characterId);
  const unlockedMaps = MAPS.filter((m) => m.unlocked);
  const currentMapIndex = unlockedMaps.findIndex((m) => m.id === hud.mapId);
  const activeMap = unlockedMaps[currentMapIndex] ?? unlockedMaps[0];
  const activeMapCheckpoints = getMapCheckpoints(activeMap);
  const nextMap =
    currentMapIndex >= 0 && currentMapIndex + 1 < unlockedMaps.length
      ? unlockedMaps[currentMapIndex + 1]
      : null;

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Isolated Canvas2D game viewport */}
      <div ref={mountRef} className="absolute inset-0" />

      {/* TITLE SCREEN OVERLAY */}
      {hud.phase === 'title' && (
        <div className="fixed inset-0 safe-pad-screen sm:p-6 flex flex-col justify-between pointer-events-none overflow-y-auto">
          {/* Top-right Online + sound buttons */}
          <div className="flex items-center justify-end gap-2 pointer-events-auto shrink-0">
            <button
              type="button"
              tabIndex={-1}
              data-testid="open-online-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                setOnlineModalOpen(true);
              }}
              className={`game-icon-btn h-10 sm:h-11 px-3 sm:px-3.5 rounded-xl flex items-center gap-1.5 font-display text-xs sm:text-sm font-extrabold cursor-pointer whitespace-nowrap ${
                hud.online.status === 'connected' ? 'border-[#4d7c0f] bg-[#ecfccb]/95' : ''
              }`}
            >
              <Users className="w-4 h-4 shrink-0" />
              <span>
                {hud.online.status === 'connected'
                  ? `Онлайн · ${hud.online.players.length}`
                  : 'Онлайн'}
              </span>
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label={hud.muted ? 'Включить звук' : 'Выключить звук'}
              onClick={(e) => {
                e.currentTarget.blur();
                engineRef.current?.toggleMute();
              }}
              className="game-icon-btn w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center cursor-pointer"
            >
              {hud.muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>
          </div>

          {/* Center upper negative-space composition leaving resting Labubu and ground clearly visible */}
          <div className="flex flex-col items-center justify-start gap-2 sm:gap-2.5 my-1 sm:mt-4 sm:mb-auto shrink-0">
            <div className="scale-[0.86] sm:scale-100 origin-center -my-2 sm:my-0">
              <TitleEmblem />
            </div>

            <div className="game-panel rounded-2xl p-3 sm:p-4 w-full max-w-[650px] pointer-events-auto flex flex-col gap-2.5 sm:gap-3">
              {/* Character Picker */}
              <div className="flex flex-col gap-1.5">
                <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 px-0.5">
                  <span className="font-display text-sm font-bold text-[#2d1f18]">
                    Выбери Лабубу
                  </span>
                  <span className="text-[11px] sm:text-xs font-bold text-[#685245]">
                    {activeChar.name} · Скорость {activeChar.stats.speedRating}/5 · Прыжок {activeChar.stats.jumpRating}/5
                  </span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5 sm:gap-2">
                  {LABUBU_CHARACTERS.map((char) => (
                    <CharacterSelectCard
                      key={char.id}
                      character={char}
                      selected={hud.characterId === char.id}
                      onSelect={handleSelectCharacter}
                    />
                  ))}
                </div>
              </div>

              {/* Map & Starting HP */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-baseline justify-between gap-2 px-0.5">
                    <span className="font-display text-sm font-bold text-[#2d1f18]">
                      Уровень
                    </span>
                    <button
                      type="button"
                      data-testid="open-checkpoint-btn"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        setCheckpointModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-extrabold text-[#5c4033] hover:text-[#2d1f18] underline decoration-[#5c4033]/40 hover:decoration-[#2d1f18] underline-offset-2 cursor-pointer whitespace-nowrap shrink-0 tabular-nums"
                    >
                      <Flag className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {hud.startCheckpointLabel} · {hud.unlockedCheckpointIds.length}/{activeMapCheckpoints.length}
                      </span>
                    </button>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {unlockedMaps.map((m, idx) => (
                      <button
                        key={m.id}
                        type="button"
                        data-map-choice={m.id}
                        data-selected={hud.mapId === m.id ? 'true' : 'false'}
                        onClick={(e) => {
                          e.currentTarget.blur();
                          handleSelectMap(m.id);
                        }}
                        className="map-chip flex items-center justify-start gap-2 rounded-xl px-3 py-1.5 text-left cursor-pointer"
                      >
                        <div className="font-display text-sm font-bold text-[#2d1f18] truncate">
                          {idx + 1}. {m.name}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="font-display text-sm font-bold text-[#2d1f18] px-0.5">
                    Стартовое HP
                  </span>
                  <div className="grid grid-cols-3 gap-1.5 h-full">
                    {([3, 5, 7] as const).map((hpVal) => (
                      <button
                        key={hpVal}
                        type="button"
                        data-hp-choice={hpVal}
                        data-selected={hud.startingHp === hpVal ? 'true' : 'false'}
                        aria-pressed={hud.startingHp === hpVal}
                        onClick={(e) => {
                          e.currentTarget.blur();
                          engineRef.current?.setStartingHp(hpVal);
                        }}
                        className="map-chip flex items-center justify-center gap-1 rounded-xl px-2 py-2 font-display text-sm font-extrabold text-[#2d1f18] cursor-pointer"
                      >
                        <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
                          <path
                            d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                            fill="#e11d48"
                            stroke="#2d1f18"
                            strokeWidth="2"
                          />
                        </svg>
                        <span>{hpVal}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Primary CTA */}
              <div className="flex items-center justify-between gap-3 pt-0.5">
                <div className="text-xs font-bold text-[#685245] font-mono-num">
                  {hud.bestScore > 0 ? `Рекорд: ${hud.bestScore}` : activeMap.subtitle}
                </div>
                <button
                  type="button"
                  data-start="true"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    engineRef.current?.startGame();
                  }}
                  className="game-btn-primary font-display text-base sm:text-lg font-extrabold px-6 sm:px-8 py-2 rounded-xl flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Play className="w-5 h-5 fill-current" />
                  Играть
                </button>
              </div>
            </div>
          </div>

          {/* Flat borderless bottom control hint */}
          <div className="text-center text-xs sm:text-sm font-bold text-[#fffaf0] hud-text-shadow pt-1 shrink-0">
            <span className="desktop-hint-auto hidden sm:inline">
              A/D или ←/→ Бег · Пробел/W Прыжок (×2) · Shift Рывок · Esc Пауза
            </span>
            <span className="mobile-hint-auto sm:hidden">
              Стрелки — бег · ↑ Прыжок (×2) · ⚡ Рывок
            </span>
          </div>
          {/* CHECKPOINT PICKER MODAL */}
          {checkpointModalOpen && (
            <CheckpointModal
              mapName={activeMap.name}
              checkpoints={activeMapCheckpoints}
              unlockedIds={hud.unlockedCheckpointIds}
              selectedId={hud.selectedCheckpointId}
              onSelect={(id) => engineRef.current?.setStartCheckpoint(id)}
              onClose={() => setCheckpointModalOpen(false)}
            />
          )}
        </div>
      )}

      {/* ACTIVE PLAYING HUD */}
      {hud.phase === 'playing' && (
        <div className="fixed inset-0 safe-pad-screen sm:p-5 pointer-events-none flex flex-col justify-between">
          {/* Top perimeter clusters */}
          <div className="flex items-start justify-between gap-2 sm:gap-4">
            {/* Top-left: Vitality + Medallions + Score */}
            <div className="flex flex-col gap-1 sm:gap-1.5 min-w-0">
              <div
                className="flex flex-wrap items-center gap-0.5 sm:gap-1 max-w-[168px] sm:max-w-none"
                aria-label={`Здоровье: ${hud.hp} из ${hud.maxHp}`}
              >
                {Array.from({ length: hud.maxHp }).map((_, i) => (
                  <HeartIcon key={i} full={i < hud.hp} compact={hud.maxHp > 4} />
                ))}
              </div>
              <div className="flex items-center gap-2.5 sm:gap-4">
                <div className="flex items-center gap-1 sm:gap-1.5" aria-label={`Монеты: ${hud.coins} из ${hud.totalCoins}`}>
                  <MedallionIcon />
                  <span className="font-mono-num text-base sm:text-xl font-bold text-[#fffaf0] hud-text-shadow">
                    {hud.coins}/{hud.totalCoins}
                  </span>
                  {hud.gold !== hud.coins && (
                    <span className="hidden sm:inline text-[11px] font-extrabold text-[#fef08a] hud-text-shadow whitespace-nowrap">
                      ({hud.gold} в кошельке)
                    </span>
                  )}
                </div>
                <div className="flex flex-col leading-none">
                  <span className="text-[9px] sm:text-[10px] font-extrabold tracking-wider text-[#fef3c7] hud-text-shadow uppercase">
                    Очки
                  </span>
                  <span
                    data-testid="hud-score"
                    className="font-mono-num text-lg sm:text-2xl font-bold text-[#fffaf0] hud-text-shadow"
                  >
                    {hud.score}
                  </span>
                </div>
              </div>
            </div>

            {/* Top-center: Compact map progress & timer + boss HP bar inside dragon arena */}
            <div className="flex flex-col items-center gap-1 pt-0.5 shrink-0">
              <div className="flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-xs font-extrabold text-[#fffaf0] hud-text-shadow whitespace-nowrap">
                <span className="max-w-[115px] sm:max-w-none truncate">{hud.biomeName}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">{formatTime(hud.elapsed)}</span>
              </div>
              <div className="w-24 sm:w-44 h-2 sm:h-2.5 rounded-full bg-[#3d2a21]/45 border border-[#3d2a21] overflow-hidden">
                <div
                  className="h-full bg-[#facc15] origin-left"
                  style={{ transform: `scaleX(${Math.max(0.03, hud.progress)})` }}
                />
              </div>

              {hud.bossActive && (
                <div
                  data-testid="boss-hp-bar"
                  className="flex flex-col items-center gap-1 mt-1 px-3 py-1.5 rounded-xl bg-[#160d1f]/90 border-2 border-[#f59e0b]/80"
                >
                  <div className="flex items-center gap-2 text-[11px] sm:text-xs font-extrabold tracking-wide text-[#fef08a] uppercase whitespace-nowrap">
                    <span>{hud.bossName}</span>
                    <span className="font-mono-num text-[#fffaf0]">
                      {hud.bossHp}/{hud.bossMaxHp}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 sm:gap-1.5" aria-label={`Здоровье босса: ${hud.bossHp} из ${hud.bossMaxHp}`}>
                    {Array.from({ length: hud.bossMaxHp }).map((_, i) => (
                      <span
                        key={i}
                        className={`${
                          hud.bossMaxHp >= 10
                            ? 'w-2.5 sm:w-5'
                            : hud.bossMaxHp > 5
                              ? 'w-4 sm:w-6'
                              : 'w-7 sm:w-9'
                        } h-3 rounded-sm border border-[#120a18] ${
                          i < hud.bossHp
                            ? hud.bossMaxHp >= 10
                              ? 'bg-gradient-to-b from-[#f472b6] to-[#9333ea]'
                              : hud.bossMaxHp > 5
                                ? 'bg-gradient-to-b from-[#67e8f9] to-[#7c3aed]'
                                : 'bg-gradient-to-b from-[#fb7185] to-[#be123c]'
                            : 'bg-[#2c1e38]'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Top-right: Utility icon buttons */}
            <div className="flex items-center gap-2 pointer-events-auto">
              <button
                type="button"
                tabIndex={-1}
                aria-label="Онлайн-комната"
                data-testid="hud-online-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  setOnlineModalOpen(true);
                }}
                className={`game-icon-btn h-10 px-2.5 rounded-lg flex items-center gap-1.5 font-display text-xs font-extrabold cursor-pointer whitespace-nowrap ${
                  hud.online.status === 'connected' ? 'border-[#4d7c0f] bg-[#ecfccb]/95' : ''
                }`}
              >
                <Users className="w-4 h-4 shrink-0" />
                {hud.online.status === 'connected' && (
                  <span className="font-mono-num">{hud.online.players.length}</span>
                )}
              </button>
              <button
                type="button"
                tabIndex={-1}
                aria-label={hud.muted ? 'Включить звук' : 'Выключить звук'}
                onClick={(e) => {
                  e.currentTarget.blur();
                  engineRef.current?.toggleMute();
                }}
                className="game-icon-btn w-10 h-10 rounded-lg flex items-center justify-center cursor-pointer"
              >
                {hud.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                tabIndex={-1}
                aria-label="Начать заново"
                onClick={(e) => {
                  e.currentTarget.blur();
                  engineRef.current?.startGame();
                }}
                className="game-icon-btn w-10 h-10 rounded-lg flex items-center justify-center cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                aria-label="Пауза"
                onClick={(e) => {
                  e.currentTarget.blur();
                  engineRef.current?.pauseGame();
                }}
                className="game-icon-btn w-10 h-10 rounded-lg flex items-center justify-center cursor-pointer"
              >
                <Pause className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Bottom row: dash readiness cue (desktop) & touch controls (mobile / tablets) */}
          <div className="flex items-end justify-between gap-4">
            {/* Mobile / touch movement pad with pointer capture */}
            <div className="touch-controls-auto flex lg:hidden items-center gap-2.5 pointer-events-auto">
              <button
                type="button"
                aria-label="Влево"
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => {
                  e.preventDefault();
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {
                    // Ignore capture errors on synthetic events
                  }
                  engineRef.current?.setTouchControl('left', true, e.pointerId);
                }}
                onPointerUp={(e) => engineRef.current?.setTouchControl('left', false, e.pointerId)}
                onPointerCancel={(e) => engineRef.current?.setTouchControl('left', false, e.pointerId)}
                onPointerLeave={(e) => engineRef.current?.setTouchControl('left', false, e.pointerId)}
                onLostPointerCapture={(e) => engineRef.current?.setTouchControl('left', false, e.pointerId)}
                className="touch-control-btn game-icon-btn w-15 h-15 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center opacity-85 active:opacity-100 select-none"
              >
                <ArrowLeft className="w-7 h-7" />
              </button>
              <button
                type="button"
                aria-label="Вправо"
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => {
                  e.preventDefault();
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {
                    // Ignore capture errors on synthetic events
                  }
                  engineRef.current?.setTouchControl('right', true, e.pointerId);
                }}
                onPointerUp={(e) => engineRef.current?.setTouchControl('right', false, e.pointerId)}
                onPointerCancel={(e) => engineRef.current?.setTouchControl('right', false, e.pointerId)}
                onPointerLeave={(e) => engineRef.current?.setTouchControl('right', false, e.pointerId)}
                onLostPointerCapture={(e) => engineRef.current?.setTouchControl('right', false, e.pointerId)}
                className="touch-control-btn game-icon-btn w-15 h-15 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center opacity-85 active:opacity-100 select-none"
              >
                <ArrowRight className="w-7 h-7" />
              </button>
            </div>

            {/* Subtle dash readiness bar on desktop */}
            <div className="desktop-hint-auto hidden lg:flex items-center gap-2 text-xs font-extrabold text-[#fffaf0] hud-text-shadow">
              <Zap className="w-4 h-4 text-[#facc15]" />
              <span>Рывок [Shift]</span>
              <div className="w-20 h-2 rounded-full bg-[#3d2a21]/45 border border-[#3d2a21] overflow-hidden">
                <div
                  className="h-full bg-[#fde047] origin-left"
                  style={{ transform: `scaleX(${hud.dashCharge})` }}
                />
              </div>
            </div>

            {/* Mobile / touch action pad */}
            <div className="touch-controls-auto flex lg:hidden items-center gap-2.5 pointer-events-auto">
              <button
                type="button"
                aria-label="Рывок"
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => {
                  e.preventDefault();
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {
                    // Ignore capture errors on synthetic events
                  }
                  engineRef.current?.setTouchControl('dash', true, e.pointerId);
                }}
                onPointerUp={(e) => engineRef.current?.setTouchControl('dash', false, e.pointerId)}
                onPointerCancel={(e) => engineRef.current?.setTouchControl('dash', false, e.pointerId)}
                onPointerLeave={(e) => engineRef.current?.setTouchControl('dash', false, e.pointerId)}
                onLostPointerCapture={(e) => engineRef.current?.setTouchControl('dash', false, e.pointerId)}
                className={`touch-control-btn game-icon-btn w-14 h-14 sm:w-15 sm:h-15 rounded-2xl flex items-center justify-center select-none ${
                  hud.dashReady ? 'opacity-90' : 'opacity-50'
                }`}
              >
                <Zap className={`w-6 h-6 ${hud.dashReady ? 'text-[#d97706] fill-[#fde047]' : ''}`} />
              </button>
              <button
                type="button"
                aria-label="Прыжок"
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => {
                  e.preventDefault();
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {
                    // Ignore capture errors on synthetic events
                  }
                  engineRef.current?.setTouchControl('jump', true, e.pointerId);
                }}
                onPointerUp={(e) => engineRef.current?.setTouchControl('jump', false, e.pointerId)}
                onPointerCancel={(e) => engineRef.current?.setTouchControl('jump', false, e.pointerId)}
                onPointerLeave={(e) => engineRef.current?.setTouchControl('jump', false, e.pointerId)}
                onLostPointerCapture={(e) => engineRef.current?.setTouchControl('jump', false, e.pointerId)}
                className="touch-control-btn game-btn-primary w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-2xl flex items-center justify-center opacity-90 active:opacity-100 select-none"
              >
                <ArrowUp className="w-8 h-8" />
              </button>
            </div>
            {/* Floating merchant quick-open button when standing next to a stall */}
            {hud.nearbyMerchant && !hud.shopOpen && (
              <div className="fixed bottom-24 lg:bottom-16 left-1/2 -translate-x-1/2 pointer-events-auto z-20">
                <button
                  type="button"
                  data-testid="open-shop-btn"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    engineRef.current?.openShop();
                  }}
                  className="game-btn-primary font-display text-sm sm:text-base font-extrabold px-5 py-2 rounded-xl flex items-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <Store className="w-4 h-4 sm:w-5 sm:h-5" />
                  {hud.nearbyMerchant.name} · Открыть [E]
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MERCHANT SHOP MODAL */}
      {hud.phase === 'playing' && hud.shopOpen && hud.nearbyMerchant && (
        <ShopModal
          merchant={hud.nearbyMerchant}
          gold={hud.gold}
          hp={hud.hp}
          maxHp={hud.maxHp}
          upgrades={hud.upgrades}
          onBuy={(id) => engineRef.current?.buyUpgrade(id)}
          onClose={() => engineRef.current?.closeShop()}
        />
      )}

      {/* PAUSE MODAL */}
      {hud.phase === 'paused' && (
        <div className="fixed inset-0 bg-[#2d1f18]/40 flex items-center justify-center p-4">
          <div className="game-panel rounded-2xl p-6 w-full max-w-[360px] flex flex-col gap-5 text-center">
            <div>
              <h2 className="font-display text-3xl font-extrabold text-[#2d1f18]">
                Пауза
              </h2>
              <p className="text-sm font-bold text-[#685245] mt-1">
                {hud.mapName}
                {hud.selectedCheckpointId !== 'start' ? ` · ${hud.startCheckpointLabel}` : ''}
                {' · '}
                {activeChar.name}
              </p>
            </div>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  engineRef.current?.resumeGame();
                }}
                className="game-btn-primary font-display text-base font-extrabold py-2.5 rounded-xl cursor-pointer"
              >
                Продолжить
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  engineRef.current?.startGame();
                }}
                className="game-btn-secondary font-display text-base font-bold py-2.5 rounded-xl cursor-pointer"
              >
                Заново
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  engineRef.current?.returnToTitle();
                }}
                className="game-btn-secondary font-display text-base font-bold py-2.5 rounded-xl cursor-pointer"
              >
                В меню
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VICTORY / GAME OVER MODAL */}
      {hud.phase === 'gameover' && (
        <div className="fixed inset-0 bg-[#2d1f18]/45 flex items-center justify-center p-4">
          <div className="game-panel rounded-2xl p-6 w-full max-w-[400px] flex flex-col gap-5 text-center">
            <div>
              <h2 className="font-display text-3xl font-extrabold text-[#2d1f18]">
                {hud.outcome === 'victory' ? 'Уровень пройден!' : 'Попробуй ещё раз'}
              </h2>
              <p className="text-sm font-bold text-[#685245] mt-1">
                {hud.mapName} · {activeChar.name}
                {hud.isNewBest ? ' · Новый рекорд!' : ''}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl border border-[#5c4033]/25 bg-[#fffdf7] py-2.5 px-2">
                <div className="text-[11px] font-bold text-[#685245]">
                  {hud.outcome === 'victory' ? 'Время' : 'Путь'}
                </div>
                <div className="font-mono-num text-xl font-bold text-[#2d1f18]">
                  {hud.outcome === 'victory'
                    ? formatTime(hud.elapsed)
                    : `${Math.round(hud.progress * 100)}%`}
                </div>
              </div>
              <div className="rounded-xl border border-[#5c4033]/25 bg-[#fffdf7] py-2.5 px-2">
                <div className="text-[11px] font-bold text-[#685245]">Монеты</div>
                <div className="font-mono-num text-xl font-bold text-[#2d1f18]">
                  {hud.coins}/{hud.totalCoins}
                </div>
              </div>
              <div className="rounded-xl border border-[#5c4033]/25 bg-[#fffdf7] py-2.5 px-2">
                <div className="text-[11px] font-bold text-[#685245]">Очки</div>
                <div className="font-mono-num text-xl font-bold text-[#2d1f18]">
                  {hud.score}
                </div>
              </div>
            </div>

            <div className="text-xs font-bold text-[#685245] font-mono-num">
              Лучший результат: {hud.bestScore} · Побеждено врагов: {hud.stomps}
            </div>

            {hud.outcome === 'defeat' && hud.reviveUsed && (
              <div className="text-xs font-bold text-[#8a6d5c] -mt-2">
                Возрождение использовано
              </div>
            )}

            <div className="flex flex-col gap-2.5">
              {hud.outcome === 'defeat' && hud.canRevive ? (
                <>
                  <button
                    type="button"
                    data-revive="true"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      engineRef.current?.reviveGame();
                    }}
                    className="game-btn-primary font-display text-base font-extrabold py-2.5 rounded-xl cursor-pointer inline-flex items-center justify-center gap-2"
                  >
                    <Heart className="w-4 h-4 fill-current" />
                    Возродиться (1/1)
                  </button>
                  <button
                    type="button"
                    data-start="true"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      engineRef.current?.startGame();
                    }}
                    className="game-btn-secondary font-display text-base font-bold py-2.5 rounded-xl cursor-pointer"
                  >
                    Попробовать снова
                  </button>
                </>
              ) : hud.outcome === 'victory' && nextMap ? (
                <>
                  <button
                    type="button"
                    data-next-level={nextMap.id}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      engineRef.current?.playMap(nextMap.id);
                    }}
                    className="game-btn-primary font-display text-base font-extrabold py-2.5 rounded-xl cursor-pointer inline-flex items-center justify-center gap-2"
                  >
                    Следующий уровень: {nextMap.name}
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>
                  <button
                    type="button"
                    data-start="true"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      engineRef.current?.startGame();
                    }}
                    className="game-btn-secondary font-display text-base font-bold py-2.5 rounded-xl cursor-pointer"
                  >
                    Играть снова
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  data-start="true"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    engineRef.current?.startGame();
                  }}
                  className="game-btn-primary font-display text-base font-extrabold py-2.5 rounded-xl cursor-pointer"
                >
                  {hud.outcome === 'victory' ? 'Играть снова' : 'Попробовать снова'}
                </button>
              )}
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  engineRef.current?.returnToTitle();
                }}
                className="game-btn-secondary font-display text-base font-bold py-2.5 rounded-xl cursor-pointer"
              >
                Выбрать Лабубу
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ONLINE MULTIPLAYER ROOM MODAL */}
      {onlineModalOpen && (
        <OnlineModal
          online={hud.online}
          nickname={hud.nickname}
          mapName={hud.mapName}
          onNicknameChange={(name) => engineRef.current?.setNickname(name)}
          onCreateRoom={() =>
            engineRef.current ? engineRef.current.createOnlineRoom() : Promise.resolve(false)
          }
          onJoinRoom={(code) =>
            engineRef.current ? engineRef.current.joinOnlineRoom(code) : Promise.resolve(false)
          }
          onLeaveRoom={() =>
            engineRef.current ? engineRef.current.leaveOnlineRoom() : Promise.resolve()
          }
          onStartOnlineGame={() => engineRef.current?.startOnlineGame()}
          onResetOnlineRun={() => engineRef.current?.resetOnlineRun()}
          onClose={() => setOnlineModalOpen(false)}
        />
      )}
    </div>
  );
}
