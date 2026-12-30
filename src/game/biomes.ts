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
 *  Pre-castle outdoor pacing is intentionally calm with wide cross-fades:
 *  - 0..3800: Солнечная поляна (wide sunlit woodland start)
 *  - 3800..7100: Альпийские горы (grand alpine range)
 *  - 7100..9580: Башни замка (castle exterior approach)
 *  - 9580..11280: Мрачный замок (foyer & first lava halls)
 *  - 11280..12660: Башня теней (indigo stained glass & multi-tier climbs)
 *  - 12660..15820: Огненная кузня (molten ember forge & bounce canyons)
 *  - 15820..17160: Логово дракона (enlarged boss throne arena)
 *  - 17160..20920: Дремучий лес (dense enchanted forest with butterflies & custom mobs)
 *  - 20920..23680: Река пираний (wide enchanted rapids with leaping piranhas & rafts)
 *  - 23680..26860: Древние руины (druid ruins, pillars & mushroom bounce canyon)
 *  - 26860..29920: Шепчущая чаща (intense late-forest gauntlet)
 *  - 29920..31600: Священная поляна (sacred glade finale & finish flagpole)
 */
export function getBiomeBlendAtX(worldX: number): BiomeBlend {
  // Generous smoothstep blend zones so backgrounds glide seamlessly with no sharp pops
  const outerBlendW = 1400;

  const toMountains = smoothstep((worldX - (3800 - outerBlendW / 2)) / outerBlendW);
  const toCastle = smoothstep((worldX - (7100 - outerBlendW / 2)) / outerBlendW);
  const toDungeon = smoothstep((worldX - 8850) / 860);
  const toForest = smoothstep((worldX - 16820) / 960);

  // Smooth internal castle mood transitions (wide 820px fades, no abrupt color snaps)
  const inTower = smoothstep((worldX - 10850) / 820) * (1 - smoothstep((worldX - 12250) / 820));
  const inForge = smoothstep((worldX - 12250) / 820) * (1 - smoothstep((worldX - 15410) / 820));

  const outdoor = (1 - toDungeon) * (1 - toForest);
  const meadow = (1 - toMountains) * outdoor;
  const mountains = toMountains * (1 - toCastle) * outdoor;
  const canyon = 0;
  const castle = toCastle * outdoor;
  const dungeon = toDungeon * (1 - toForest);
  const forest = toForest;

  let id: BiomeId = 'meadow';
  let name = 'Солнечная поляна';
  if (forest >= 0.5) {
    id = 'forest';
    if (worldX >= 29920) {
      name = 'Священная поляна';
    } else if (worldX >= 26860) {
      name = 'Шепчущая чаща';
    } else if (worldX >= 23680) {
      name = 'Древние руины';
    } else if (worldX >= 20920) {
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
