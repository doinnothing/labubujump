import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  Link2,
  Loader2,
  LogOut,
  Play,
  RotateCcw,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { getCharacterById } from '../game/characters';
import { sanitizeRoomCode } from '../game/multiplayer';
import type { OnlineSnapshot } from '../game/types';

interface OnlineModalProps {
  online: OnlineSnapshot;
  nickname: string;
  mapName: string;
  onNicknameChange: (name: string) => void;
  onCreateRoom: () => Promise<boolean>;
  onJoinRoom: (code: string) => Promise<boolean>;
  onLeaveRoom: () => Promise<void>;
  onStartOnlineGame: () => void;
  onResetOnlineRun: () => void;
  onClose: () => void;
}

export function OnlineModal({
  online,
  nickname,
  mapName,
  onNicknameChange,
  onCreateRoom,
  onJoinRoom,
  onLeaveRoom,
  onStartOnlineGame,
  onResetOnlineRun,
  onClose,
}: OnlineModalProps) {
  const [joinCode, setJoinCode] = useState('');
  const [copiedField, setCopiedField] = useState<'code' | 'link' | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const copyText = async (value: string, field: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => {
        setCopiedField((prev) => (prev === field ? null : prev));
      }, 1800);
    } catch {
      // Fallback selection-free silent ignore when clipboard API is blocked
    }
  };

  const handleCreate = async () => {
    if (busy || !online.configured) return;
    setBusy(true);
    try {
      await onCreateRoom();
    } finally {
      setBusy(false);
    }
  };

  const handleJoin = async () => {
    const clean = sanitizeRoomCode(joinCode);
    if (busy || !clean) return;
    setBusy(true);
    try {
      const ok = await onJoinRoom(clean);
      if (ok) setJoinCode('');
    } finally {
      setBusy(false);
    }
  };

  const handleLeave = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await onLeaveRoom();
    } finally {
      setBusy(false);
    }
  };

  const inRoom = online.status === 'connected' && Boolean(online.roomCode);

  return (
    <div
      className="fixed inset-0 z-40 safe-pad-screen bg-[#2d1f18]/50 flex items-center justify-center p-3 sm:p-4 pointer-events-auto overflow-y-auto"
      data-testid="online-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Онлайн-комната"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="game-panel rounded-2xl p-4 sm:p-5 w-full max-w-[470px] max-h-[calc(100dvh-1.5rem)] flex flex-col gap-3.5 overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 className="font-display text-2xl font-extrabold text-[#2d1f18] leading-tight flex items-center gap-2">
              <Users className="w-5 h-5 text-[#d97706] shrink-0" />
              <span>Онлайн-комната</span>
            </h2>
            <p className="text-xs sm:text-sm font-semibold text-[#685245] mt-0.5">
              {inRoom
                ? `Общий мир · ${mapName}`
                : 'Монеты, ящики, враги и боссы — общие для всех'}
            </p>
          </div>
          <button
            type="button"
            aria-label="Закрыть онлайн-меню"
            onClick={onClose}
            className="game-icon-btn w-10 h-10 rounded-lg flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Nickname input */}
        <div className="flex flex-col gap-1">
          <label
            htmlFor="labubu-nickname-input"
            className="font-display text-sm font-bold text-[#2d1f18] px-0.5"
          >
            Твой ник над головой
          </label>
          <input
            id="labubu-nickname-input"
            type="text"
            maxLength={18}
            value={nickname}
            onChange={(e) => onNicknameChange(e.target.value)}
            placeholder="Например: Пушистик"
            className="w-full rounded-xl border-2 border-[#5c4033]/35 bg-[#fffdf7] px-3 py-2 font-display text-sm font-bold text-[#2d1f18] placeholder:text-[#9c8879] focus:border-[#3d2a21] focus:outline-none select-text"
          />
        </div>

        {/* Supabase not configured notice (no API key inputs in UI) */}
        {!online.configured && (
          <div className="rounded-xl border-2 border-[#b45309]/40 bg-[#fef3c7] px-3.5 py-2.5 flex items-start gap-2.5 text-xs font-bold text-[#5c4033]">
            <WifiOff className="w-4 h-4 text-[#b45309] shrink-0 mt-0.5" />
            <div className="leading-snug">
              Supabase ещё не подключён. Добавь переменные{' '}
              <span className="font-mono-num text-[#2d1f18]">VITE_SUPABASE_URL</span> и{' '}
              <span className="font-mono-num text-[#2d1f18]">VITE_SUPABASE_ANON_KEY</span> в
              настройки окружения и выполни SQL из{' '}
              <span className="font-mono-num text-[#2d1f18]">supabase/schema.sql</span>.
            </div>
          </div>
        )}

        {/* Error banner */}
        {online.error && (
          <div className="rounded-xl border-2 border-[#be123c]/35 bg-[#ffe4e6] px-3 py-2 text-xs font-bold text-[#881337]">
            {online.error}
          </div>
        )}

        {!inRoom ? (
          <div className="flex flex-col gap-3">
            <button
              type="button"
              disabled={!online.configured || busy || online.status === 'connecting'}
              onClick={handleCreate}
              className="game-btn-primary font-display text-base font-extrabold py-2.5 rounded-xl flex items-center justify-center gap-2 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed"
            >
              {busy || online.status === 'connecting' ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Wifi className="w-5 h-5" />
              )}
              <span>Создать комнату</span>
            </button>

            <div className="flex items-center gap-2 text-[11px] font-bold text-[#857567] px-1">
              <div className="h-px flex-1 bg-[#5c4033]/20" />
              <span>или войти по коду</span>
              <div className="h-px flex-1 bg-[#5c4033]/20" />
            </div>

            <div className="flex items-stretch gap-2">
              <input
                type="text"
                maxLength={8}
                value={joinCode}
                onChange={(e) => setJoinCode(sanitizeRoomCode(e.target.value))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void handleJoin();
                  }
                }}
                placeholder="КОД КОМНАТЫ"
                className="flex-1 min-w-0 rounded-xl border-2 border-[#5c4033]/35 bg-[#fffdf7] px-3 py-2 font-mono-num text-base font-bold tracking-widest text-[#2d1f18] uppercase placeholder:text-[#9c8879] placeholder:tracking-normal placeholder:font-display placeholder:text-sm focus:border-[#3d2a21] focus:outline-none select-text"
              />
              <button
                type="button"
                disabled={!online.configured || !joinCode || busy || online.status === 'connecting'}
                onClick={handleJoin}
                className="game-btn-secondary font-display text-sm font-extrabold px-4 py-2 rounded-xl cursor-pointer whitespace-nowrap disabled:opacity-55 disabled:cursor-not-allowed"
              >
                Войти
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {/* Room code + invite link */}
            <div className="rounded-xl border-2 border-[#5c4033]/25 bg-[#fffdf7] p-3 flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] font-bold text-[#685245] uppercase tracking-wider">
                    Код комнаты
                  </div>
                  <div
                    data-testid="online-room-code"
                    className="font-mono-num text-2xl font-extrabold tracking-[0.18em] text-[#2d1f18]"
                  >
                    {online.roomCode}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => online.roomCode && void copyText(online.roomCode, 'code')}
                  className="game-btn-secondary font-display text-xs font-extrabold px-3 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  {copiedField === 'code' ? (
                    <>
                      <Check className="w-4 h-4 text-[#4d7c0f]" />
                      <span>Скопировано</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Копировать код</span>
                    </>
                  )}
                </button>
              </div>

              {online.inviteUrl && (
                <div className="flex items-center gap-2 pt-2 border-t border-[#5c4033]/15">
                  <div className="flex-1 min-w-0 flex items-center gap-1.5 text-xs font-mono-num font-bold text-[#5c4033] truncate">
                    <Link2 className="w-4 h-4 shrink-0 text-[#d97706]" />
                    <span className="truncate">{online.inviteUrl}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => online.inviteUrl && void copyText(online.inviteUrl, 'link')}
                    className="game-btn-secondary font-display text-xs font-extrabold px-3 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {copiedField === 'link' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#4d7c0f]" />
                        <span>Готово</span>
                      </>
                    ) : (
                      <span>Ссылка</span>
                    )}
                  </button>
                </div>
              )}
            </div>

            {/* Players in room */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between px-0.5">
                <span className="font-display text-sm font-bold text-[#2d1f18]">
                  Игроки ({online.players.length})
                </span>
                <span className="text-[11px] font-bold text-[#4d7c0f]">
                  {online.roomStatus === 'playing' ? 'В игре' : 'В лобби'}
                </span>
              </div>
              <div className="flex flex-col gap-1.5 max-h-[168px] overflow-y-auto pr-0.5">
                {online.players.map((p) => {
                  const char = getCharacterById(p.characterId);
                  return (
                    <div
                      key={p.id}
                      className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 border-2 ${
                        p.isSelf
                          ? 'bg-[#fef3c7]/80 border-[#3d2a21]/35'
                          : 'bg-[#fffdf7] border-[#5c4033]/20'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-4 h-4 rounded-full border-2 border-[#3d2a21] shrink-0"
                          style={{ backgroundColor: char.palette.furMain }}
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <div className="font-display text-sm font-extrabold text-[#2d1f18] truncate flex items-center gap-1.5">
                            <span className="truncate">{p.nickname}</span>
                            {p.isSelf && (
                              <span className="text-[10px] font-bold text-[#685245] shrink-0">
                                (ты)
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-bold text-[#685245] truncate">
                            {char.name}
                          </div>
                        </div>
                      </div>
                      {p.isHost && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#b45309] shrink-0">
                          <Crown className="w-3.5 h-3.5" />
                          Хост
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Room actions */}
            <div className="flex flex-col gap-2 pt-0.5">
              {online.isHost ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onStartOnlineGame();
                      onClose();
                    }}
                    className="flex-1 game-btn-primary font-display text-sm sm:text-base font-extrabold py-2.5 rounded-xl flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>{online.roomStatus === 'playing' ? 'Вернуться в игру' : 'Начать вместе'}</span>
                  </button>
                  {online.roomStatus === 'playing' && (
                    <button
                      type="button"
                      title="Сбросить уровень и вернуть все монеты и врагов"
                      onClick={() => {
                        onResetOnlineRun();
                        onClose();
                      }}
                      className="game-btn-secondary font-display text-xs font-extrabold px-3 py-2.5 rounded-xl flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Сброс</span>
                    </button>
                  )}
                </div>
              ) : online.roomStatus === 'playing' ? (
                <button
                  type="button"
                  onClick={() => {
                    onStartOnlineGame();
                    onClose();
                  }}
                  className="game-btn-primary font-display text-sm sm:text-base font-extrabold py-2.5 rounded-xl flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Войти в игру</span>
                </button>
              ) : (
                <div className="rounded-xl bg-[#f5efe2] border border-[#5c4033]/20 px-3 py-2 text-center text-xs font-bold text-[#685245]">
                  Ждём, пока хост нажмёт «Начать вместе»…
                </div>
              )}

              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleLeave}
                  className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#be123c] hover:text-[#9f1239] px-1 py-1 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Выйти из комнаты</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="game-btn-secondary font-display text-xs font-extrabold px-4 py-1.5 rounded-xl cursor-pointer"
                >
                  Закрыть
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
