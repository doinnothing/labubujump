import type {
  LabubuStats,
  MerchantDef,
  PlayerState,
  ShopUpgradeId,
  UpgradeLevels,
} from './types';

export interface ShopItemDef {
  id: ShopUpgradeId;
  name: string;
  description: string;
  /** Price per level (index = current level) */
  prices: readonly number[];
  /** 0 means repeatable consumable */
  maxLevel: number;
  icon: 'heart' | 'speed' | 'jump' | 'dash' | 'potion';
}

export const MERCHANT_INTERACT_RADIUS = 112;

export const SHOP_ITEMS: readonly ShopItemDef[] = [
  {
    id: 'extra_heart',
    name: 'Доп. сердечко',
    description: '+1 макс. жизнь (до 4 сердечек) и лечение',
    prices: [40],
    maxLevel: 1,
    icon: 'heart',
  },
  {
    id: 'speed_boots',
    name: 'Сапоги ветра',
    description: '+12% к скорости бега за уровень',
    prices: [30, 50],
    maxLevel: 2,
    icon: 'speed',
  },
  {
    id: 'jump_spring',
    name: 'Пружинки',
    description: '+9% к высоте прыжка за уровень',
    prices: [35, 55],
    maxLevel: 2,
    icon: 'jump',
  },
  {
    id: 'dash_charm',
    name: 'Амулет рывка',
    description: 'Быстрее перезарядка и длиннее рывок',
    prices: [28],
    maxLevel: 1,
    icon: 'dash',
  },
  {
    id: 'heal_potion',
    name: 'Эликсир жизни',
    description: 'Полностью восстанавливает здоровье',
    prices: [18],
    maxLevel: 0,
    icon: 'potion',
  },
] as const;

export function createEmptyUpgrades(): UpgradeLevels {
  return {
    extra_heart: 0,
    speed_boots: 0,
    jump_spring: 0,
    dash_charm: 0,
  };
}

export function getShopItem(id: ShopUpgradeId): ShopItemDef {
  return SHOP_ITEMS.find((item) => item.id === id)!;
}

export function getUpgradeLevel(id: ShopUpgradeId, upgrades: UpgradeLevels): number {
  if (id === 'heal_potion') return 0;
  return upgrades[id];
}

export function getUpgradePrice(id: ShopUpgradeId, upgrades: UpgradeLevels): number | null {
  const item = getShopItem(id);
  if (item.maxLevel === 0) return item.prices[0];
  const level = getUpgradeLevel(id, upgrades);
  if (level >= item.maxLevel) return null;
  return item.prices[Math.min(level, item.prices.length - 1)];
}

export function canBuyUpgrade(id: ShopUpgradeId, player: PlayerState): boolean {
  const price = getUpgradePrice(id, player.upgrades);
  if (price === null || player.gold < price) return false;
  if (id === 'heal_potion' && player.hp >= player.maxHp) return false;
  return true;
}

export interface PurchaseResult {
  ok: boolean;
  price: number;
  label: string;
}

export function purchaseUpgrade(id: ShopUpgradeId, player: PlayerState): PurchaseResult {
  const price = getUpgradePrice(id, player.upgrades);
  if (price === null || !canBuyUpgrade(id, player)) {
    return { ok: false, price: 0, label: '' };
  }

  player.gold -= price;
  switch (id) {
    case 'extra_heart':
      player.upgrades.extra_heart = 1;
      player.maxHp = Math.min(4, player.maxHp + 1);
      player.hp = Math.min(player.maxHp, player.hp + 1);
      return { ok: true, price, label: '+1 ❤ макс.' };
    case 'speed_boots':
      player.upgrades.speed_boots += 1;
      return { ok: true, price, label: 'Скорость +' };
    case 'jump_spring':
      player.upgrades.jump_spring += 1;
      return { ok: true, price, label: 'Прыжок +' };
    case 'dash_charm':
      player.upgrades.dash_charm = 1;
      player.dashCooldown = 0;
      return { ok: true, price, label: 'Рывок +' };
    case 'heal_potion':
      player.hp = player.maxHp;
      return { ok: true, price, label: 'Здоровье полно!' };
  }
}

export function applyUpgradeStats(baseStats: LabubuStats, upgrades: UpgradeLevels): LabubuStats {
  const speedBonus = 1 + upgrades.speed_boots * 0.12;
  const jumpBonus = 1 + upgrades.jump_spring * 0.09;
  const dashBonus = upgrades.dash_charm > 0 ? 1.15 : 1;
  return {
    ...baseStats,
    speedMult: baseStats.speedMult * speedBonus,
    jumpMult: baseStats.jumpMult * jumpBonus,
    dashMult: baseStats.dashMult * dashBonus,
  };
}

export function findNearbyMerchant(
  playerX: number,
  playerW: number,
  playerY: number,
  playerH: number,
  merchants: MerchantDef[]
): MerchantDef | null {
  const pcx = playerX + playerW / 2;
  const pFootY = playerY + playerH;
  for (const m of merchants) {
    if (Math.abs(pcx - m.x) <= MERCHANT_INTERACT_RADIUS && Math.abs(pFootY - m.y) <= 120) {
      return m;
    }
  }
  return null;
}
