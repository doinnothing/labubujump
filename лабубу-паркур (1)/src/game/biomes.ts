export type BiomeId = 'meadow' | 'mountains' | 'canyon' | 'castle' | 'dungeon' | 'forest';

export interface BiomeBlend {
  id: BiomeId;
  name: string;
  meadow: number;
  mountains: number;
  canyon: number;
  castle: number;
  dungeon: number;
  /** 0..1 shift inside castle: deep violet tower mood */
  tower: number;
  /** 0..1 shift inside castle: fiery orange-crimson forge mood */
  forge: number;
  /** 0..1 enchanted misty mystic forest past the castle exit */
  forest: number;
}

function smoothstep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

/**
 * Smoothly blends scenic background landmarks across the extended first map:
 *  - 0..2700: Солнечная поляна
 *  - 2700..5100: Альпийские горы
 *  - 5100..7400: Закатный каньон
 *  - 7400..9580: Башни замка (exterior approach)
 *  - 9580..11280: Мрачный замок (foyer & first lava halls)
 *  - 11280..12660: Башня теней (indigo stained glass & multi-tier jump-through climbs)
 *  - 12660..15820: Огненная кузня (molten ember forge, bounce canyons & obsidian chasm)
 *  - 15820..17160: Логово дракона (enlarged boss throne arena)
 *  - 17160..20400: Дремучий лес (enchanted forest with butterflies & custom mobs)
 *  - 20400..22200: Река пираний (enchanted river with jumping piranhas & moving rafts)
 *  - 22200..23700: Древние руины (druid ruins & mushroom bounce canyon)
 *  - 23700..24800: Священная поляна (sacred glade & finish flagpole)
 */
export function getBiomeBlendAtX(worldX: number): BiomeBlend {
  const blendW = 460;

  const toMountains = smoothstep((worldX - (2700 - blendW / 2)) / blendW);
  const toCanyon = smoothstep((worldX - (5100 - blendW / 2)) / blendW);
  const toCastle = smoothstep((worldX - (7400 - blendW / 2)) / blendW);
  const toDungeon = smoothstep((worldX - 9480) / 220);
  const toForest = smoothstep((worldX - 17080) / 240);

  const inTower = smoothstep((worldX - 11100) / 360) * (1 - smoothstep((worldX - 12520) / 360));
  const inForge = smoothstep((worldX - 12520) / 360) * (1 - smoothstep((worldX - 15640) / 360));

  const meadow = (1 - toMountains) * (1 - toDungeon) * (1 - toForest);
  const mountains = toMountains * (1 - toCanyon) * (1 - toDungeon) * (1 - toForest);
  const canyon = toCanyon * (1 - toCastle) * (1 - toDungeon) * (1 - toForest);
  const castle = toCastle * (1 - toDungeon) * (1 - toForest);
  const dungeon = toDungeon * (1 - toForest);
  const forest = toForest;

  let id: BiomeId = 'meadow';
  let name = 'Солнечная поляна';
  if (forest >= 0.5) {
    id = 'forest';
    if (worldX >= 23700) {
      name = 'Священная поляна';
    } else if (worldX >= 22200) {
      name = 'Древние руины';
    } else if (worldX >= 20400) {
      name = 'Река пираний';
    } else {
      name = 'Дремучий лес';
    }
  } else if (worldX >= 15820) {
    id = 'dungeon';
    name = 'Логово дракона';
  } else if (worldX >= 12660) {
    id = 'dungeon';
    name = 'Огненная кузня';
  } else if (worldX >= 11280) {
    id = 'dungeon';
    name = 'Башня теней';
  } else if (dungeon >= 0.5) {
    id = 'dungeon';
    name = 'Мрачный замок';
  } else if (castle >= 0.5) {
    id = 'castle';
    name = 'Башни замка';
  } else if (canyon >= 0.5) {
    id = 'canyon';
    name = 'Закатный каньон';
  } else if (mountains >= 0.5) {
    id = 'mountains';
    name = 'Альпийские горы';
  }

  return {
    id,
    name,
    meadow,
    mountains,
    canyon,
    castle,
    dungeon,
    tower: inTower,
    forge: inForge,
    forest,
  };
}
