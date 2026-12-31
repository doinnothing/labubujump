export type BiomeId =
  | 'meadow'
  | 'mountains'
  | 'canyon'
  | 'castle'
  | 'dungeon'
  | 'forest'
  | 'mines'
  | 'candy'
  | 'candy_storm'
  | 'paradise';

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
  /** 0..1 deep dark-violet crystal & diamond mines past the forest */
  mines: number;
  /** 0..1 pastel pink cotton-candy cloud world (Level 2) */
  candy: number;
  /** 0..1 dark stormy candy nightmare biome (Level 2, Biome 2) */
  candyStorm: number;
  /** 0..1 radiant celestial Paradise Gardens biome after Candy Fly boss (Level 2, Biome 3) */
  paradise: number;
}

export function getCandyBiomeAtX(worldX: number): BiomeBlend {
  const toStorm = smoothstep((worldX - 11480) / 820);
  const paradise = smoothstep((worldX - 26220) / 680);
  const candyStorm = toStorm * (1 - paradise);
  const candy = (1 - toStorm) * (1 - paradise);

  let id: BiomeId = paradise >= 0.5 ? 'paradise' : candyStorm >= 0.5 ? 'candy_storm' : 'candy';
  let name = 'Розовые облака';
  if (worldX >= 35600) {
    name = 'Небесная роща';
  } else if (worldX >= 32700) {
    name = 'Зеркальные пруды';
  } else if (worldX >= 30700) {
    name = 'Долина фонтанов';
  } else if (worldX >= 28600) {
    name = 'Золотая терраса';
  } else if (worldX >= 26420) {
    name = 'Райские сады';
  } else if (worldX >= 24750) {
    name = 'Гнездо мухи';
  } else if (worldX >= 20400) {
    name = 'Эпицентр бури';
  } else if (worldX >= 17900) {
    name = 'Чёрный зефир';
  } else if (worldX >= 15000) {
    name = 'Лакричная бездна';
  } else if (worldX >= 12000) {
    name = 'Штормовые тучи';
  } else if (worldX >= 11350) {
    name = 'Грозовая застава';
  } else if (worldX >= 8850) {
    name = 'Конфетный пик';
  } else if (worldX >= 5900) {
    name = 'Леденцовая роща';
  } else if (worldX >= 2950) {
    name = 'Сахарная вата';
  }
  return {
    id,
    name,
    meadow: 0,
    mountains: 0,
    canyon: 0,
    castle: 0,
    dungeon: 0,
    tower: 0,
    forge: 0,
    forest: 0,
    mines: 0,
    candy,
    candyStorm,
    paradise,
  };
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
 *  - 29920..31450: Священная поляна (sacred glade approach to minehead)
 *  - 31450..33200: Спуск в шахту (timber shaft descent & miner merchant)
 *  - 33200..36600: Аметистовые гроты (dark-violet caverns & amethyst geodes)
 *  - 36600..39900: Алмазные копи (diamond & gold ore seams, lifts, minecarts)
 *  - 39900..42850: Глубинный разлом (dense late-mine crystal gauntlet)
 *  - 42850..44960: Зал Рудного голема (8-HP boss arena & finish flag)
 */
export function getBiomeBlendAtX(worldX: number): BiomeBlend {
  // Generous smoothstep blend zones so backgrounds glide seamlessly with no sharp pops
  const outerBlendW = 1400;

  const toMountains = smoothstep((worldX - (3800 - outerBlendW / 2)) / outerBlendW);
  const toCastle = smoothstep((worldX - (7100 - outerBlendW / 2)) / outerBlendW);
  const toDungeon = smoothstep((worldX - 8850) / 860);
  const toForest = smoothstep((worldX - 16820) / 960);
  const toMines = smoothstep((worldX - 31320) / 1080);

  // Smooth internal castle mood transitions (wide 820px fades, no abrupt color snaps)
  const inTower = smoothstep((worldX - 10850) / 820) * (1 - smoothstep((worldX - 12250) / 820));
  const inForge = smoothstep((worldX - 12250) / 820) * (1 - smoothstep((worldX - 15410) / 820));

  const outdoor = (1 - toDungeon) * (1 - toForest);
  const meadow = (1 - toMountains) * outdoor;
  const mountains = toMountains * (1 - toCastle) * outdoor;
  const canyon = 0;
  const castle = toCastle * outdoor;
  const dungeon = toDungeon * (1 - toForest);
  const forest = toForest * (1 - toMines);
  const mines = toMines;

  let id: BiomeId = 'meadow';
  let name = 'Солнечная поляна';
  if (mines >= 0.5) {
    id = 'mines';
    if (worldX >= 42850) {
      name = 'Зал Рудного голема';
    } else if (worldX >= 39900) {
      name = 'Глубинный разлом';
    } else if (worldX >= 36600) {
      name = 'Алмазные копи';
    } else if (worldX >= 33200) {
      name = 'Аметистовые гроты';
    } else {
      name = 'Спуск в шахту';
    }
  } else if (forest >= 0.5) {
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
    mines,
    candy: 0,
    candyStorm: 0,
    paradise: 0,
  };
}
