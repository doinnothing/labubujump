import { Footprints, Heart, Sparkles, TrendingUp, X, Zap } from 'lucide-react';
import {
  SHOP_ITEMS,
  canBuyUpgrade,
  getUpgradeLevel,
  getUpgradePrice,
  type ShopItemDef,
} from '../game/shop';
import type { MerchantDef, ShopUpgradeId, UpgradeLevels } from '../game/types';

interface ShopModalProps {
  merchant: MerchantDef;
  gold: number;
  hp: number;
  maxHp: number;
  upgrades: UpgradeLevels;
  onBuy: (id: ShopUpgradeId) => void;
  onClose: () => void;
}

function ShopItemIcon({ icon }: { icon: ShopItemDef['icon'] }) {
  switch (icon) {
    case 'heart':
      return <Heart className="w-5 h-5 text-[#e11d48] fill-[#fb7185]" />;
    case 'speed':
      return <Footprints className="w-5 h-5 text-[#0284c7]" />;
    case 'jump':
      return <TrendingUp className="w-5 h-5 text-[#059669]" />;
    case 'dash':
      return <Zap className="w-5 h-5 text-[#d97706] fill-[#fde047]" />;
    case 'potion':
      return <Sparkles className="w-5 h-5 text-[#be123c]" />;
  }
}

export function ShopModal({
  merchant,
  gold,
  hp,
  maxHp,
  upgrades,
  onBuy,
  onClose,
}: ShopModalProps) {
  return (
    <div
      className="fixed inset-0 z-30 safe-pad-screen bg-[#2d1f18]/50 flex items-center justify-center p-3 sm:p-4 pointer-events-auto overflow-y-auto"
      data-testid="shop-modal"
    >
      <div className="game-panel rounded-2xl p-4 sm:p-5 w-full max-w-[460px] max-h-[calc(100dvh-1.5rem)] overflow-y-auto flex flex-col gap-3 sm:gap-3.5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-extrabold text-[#2d1f18] leading-tight">
              {merchant.name}
            </h2>
            <p className="text-xs sm:text-sm font-semibold text-[#685245] mt-0.5">
              {merchant.greeting}
            </p>
          </div>
          <button
            type="button"
            aria-label="Закрыть лавку"
            onClick={onClose}
            className="game-icon-btn w-9 h-9 rounded-lg flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Spendable coins balance & HP indicator */}
        <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#fff7d6] border-2 border-[#3d2a21]/25">
          <div className="flex items-center gap-2 font-display font-bold text-[#2d1f18] text-sm">
            <span className="w-5 h-5 rounded-full bg-[#facc15] border-2 border-[#3d2a21] inline-flex items-center justify-center text-[10px] font-black text-[#713f12]">
              ★
            </span>
            <span>Доступно монет:</span>
            <span data-testid="shop-gold" className="font-mono-num text-base font-extrabold text-[#92400e]">
              {gold}
            </span>
          </div>
          <div className="text-xs font-extrabold text-[#685245] font-mono-num">
            Жизни: {hp}/{maxHp}
          </div>
        </div>

        {/* Upgrade rows */}
        <div className="flex flex-col gap-2">
          {SHOP_ITEMS.map((item) => {
            const level = getUpgradeLevel(item.id, upgrades);
            const price = getUpgradePrice(item.id, upgrades);
            const isMaxed = item.maxLevel > 0 && level >= item.maxLevel;
            const isFullPotion = item.id === 'heal_potion' && hp >= maxHp;
            const affordable = canBuyUpgrade(item.id, {
              gold,
              hp,
              maxHp,
              upgrades,
            } as Parameters<typeof canBuyUpgrade>[1]);

            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-xl border-2 border-[#3d2a21]/20 bg-[#fffdf7] px-3 py-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#f5efe2] border border-[#3d2a21]/20 flex items-center justify-center shrink-0">
                    <ShopItemIcon icon={item.icon} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-display text-sm font-extrabold text-[#2d1f18] truncate">
                        {item.name}
                      </span>
                      {item.maxLevel > 0 && (
                        <div className="flex items-center gap-1 shrink-0" aria-label={`Уровень ${level} из ${item.maxLevel}`}>
                          {Array.from({ length: item.maxLevel }).map((_, i) => (
                            <span
                              key={i}
                              className={`w-2.5 h-2.5 rounded-full border border-[#3d2a21] ${
                                i < level ? 'bg-[#10b981]' : 'bg-[#e5dccb]'
                              }`}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="text-[11px] font-semibold text-[#685245] leading-snug">
                      {item.description}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!affordable}
                  data-buy={item.id}
                  onClick={() => onBuy(item.id)}
                  className={`font-display text-xs sm:text-sm font-extrabold px-3 py-2 rounded-xl whitespace-nowrap shrink-0 border-2 transition-transform ${
                    affordable
                      ? 'game-btn-primary cursor-pointer active:translate-y-0.5'
                      : 'bg-[#e7e0d2] border-[#3d2a21]/25 text-[#857567] cursor-not-allowed'
                  }`}
                >
                  {isMaxed
                    ? 'Куплено'
                    : isFullPotion
                      ? 'Полно'
                      : `${price} монет`}
                </button>
              </div>
            );
          })}
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="game-btn-secondary font-display text-sm font-extrabold px-5 py-2 rounded-xl cursor-pointer"
          >
            В путь [E / Esc]
          </button>
        </div>
      </div>
    </div>
  );
}
