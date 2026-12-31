import { useEffect } from 'react';
import { Check, Flag, Lock, X } from 'lucide-react';
import type { CheckpointOption } from '../game/types';

interface CheckpointModalProps {
  mapName: string;
  checkpoints: CheckpointOption[];
  unlockedIds: string[];
  selectedId: string;
  onSelect: (id: string) => void;
  onClose: () => void;
}

export function CheckpointModal({
  mapName,
  checkpoints,
  unlockedIds,
  selectedId,
  onSelect,
  onClose,
}: CheckpointModalProps) {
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

  const unlockedSet = new Set(unlockedIds);
  const unlockedCount = checkpoints.filter((cp) => unlockedSet.has(cp.id)).length;

  return (
    <div
      className="fixed inset-0 z-30 safe-pad-screen bg-[#2d1f18]/50 flex items-center justify-center p-3 sm:p-4 pointer-events-auto overflow-y-auto"
      data-testid="checkpoint-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Выбор стартового чекпоинта"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="game-panel rounded-2xl p-4 sm:p-5 w-full max-w-[460px] max-h-[calc(100dvh-1.5rem)] flex flex-col gap-3 sm:gap-3.5">
        <div className="flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 className="font-display text-2xl font-extrabold text-[#2d1f18] leading-tight">
              Стартовый чекпоинт
            </h2>
            <p className="text-xs sm:text-sm font-semibold text-[#685245] mt-0.5 tabular-nums">
              {mapName} · Открыто {unlockedCount} из {checkpoints.length}
            </p>
          </div>
          <button
            type="button"
            aria-label="Закрыть выбор чекпоинта"
            onClick={onClose}
            className="game-icon-btn w-10 h-10 rounded-lg flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-col gap-2 overflow-y-auto pr-0.5">
          {checkpoints.map((cp) => {
            const isUnlocked = unlockedSet.has(cp.id);
            const isSelected = cp.id === selectedId;

            return (
              <button
                key={cp.id}
                type="button"
                disabled={!isUnlocked}
                data-checkpoint-choice={cp.id}
                data-selected={isSelected ? 'true' : 'false'}
                onClick={() => {
                  if (!isUnlocked) return;
                  onSelect(cp.id);
                  onClose();
                }}
                className={`min-h-[52px] w-full flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-transform ${
                  isSelected
                    ? 'map-chip cursor-pointer'
                    : isUnlocked
                      ? 'bg-[#fffdf7] border-2 border-[#3d2a21]/20 hover:border-[#3d2a21]/45 cursor-pointer active:translate-y-0.5'
                      : 'bg-[#ede6d8]/75 border-2 border-[#3d2a21]/12 text-[#857567] cursor-not-allowed'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border ${
                      isSelected
                        ? 'bg-[#facc15] border-[#3d2a21] text-[#2d1f18]'
                        : isUnlocked
                          ? 'bg-[#f5efe2] border-[#3d2a21]/20 text-[#5c4033]'
                          : 'bg-[#e3dac8] border-[#3d2a21]/15 text-[#857567]'
                    }`}
                  >
                    {isUnlocked ? (
                      <Flag className="w-4 h-4" />
                    ) : (
                      <Lock className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div
                      className={`font-display text-sm font-extrabold truncate ${
                        isUnlocked ? 'text-[#2d1f18]' : 'text-[#736355]'
                      }`}
                    >
                      {cp.id === 'start' ? 'Старт (начало уровня)' : cp.label}
                    </div>
                    <div className="text-[11px] font-bold text-[#685245] tabular-nums truncate">
                      <span>{cp.biomeName}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{cp.progressPercent}%</span>
                      {!isUnlocked && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span>Закрыто</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="shrink-0 flex items-center">
                  {isSelected ? (
                    <span className="text-xs font-extrabold text-[#2d1f18] flex items-center gap-1 whitespace-nowrap">
                      <Check className="w-4 h-4" />
                      Выбрано
                    </span>
                  ) : isUnlocked ? (
                    <span className="text-xs font-bold text-[#685245] whitespace-nowrap">
                      Выбрать
                    </span>
                  ) : (
                    <span className="text-xs font-bold text-[#857567] whitespace-nowrap">
                      Закрыто
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-3 pt-1 shrink-0">
          <span className="text-[11px] font-semibold text-[#685245]">
            Пройдённые боссы и ворота позади будут открыты
          </span>
          <button
            type="button"
            onClick={onClose}
            className="game-btn-secondary font-display text-sm font-extrabold px-4 py-2 rounded-xl cursor-pointer whitespace-nowrap shrink-0"
          >
            Закрыть
          </button>
        </div>
      </div>
    </div>
  );
}
