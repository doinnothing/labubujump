import { getBiomeBlendAtX, getCandyBiomeAtX } from './biomes';
import { computeProgress } from './physics';
import type { CheckpointOption, MapDefinition } from './types';

export const UNLOCKED_CHECKPOINTS_STORAGE_KEY = 'labubu-parkour:unlocked-checkpoints';

export interface CheckpointStorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const CHECKPOINT_SLOTS = [
  { id: 'cp1', key: 'checkpoint' },
  { id: 'cp2', key: 'secondCheckpoint' },
  { id: 'cp3', key: 'thirdCheckpoint' },
  { id: 'cp4', key: 'fourthCheckpoint' },
  { id: 'cp5', key: 'fifthCheckpoint' },
  { id: 'cp6', key: 'sixthCheckpoint' },
  { id: 'cp7', key: 'seventhCheckpoint' },
  { id: 'cp8', key: 'eighthCheckpoint' },
  { id: 'cp9', key: 'ninthCheckpoint' },
] as const;

export function getCheckpointLabel(map: MapDefinition, id: string): string {
  const isCandy = map.biomeMode === 'candy';
  switch (id) {
    case 'start':
      return 'Старт';
    case 'cp1':
      return 'Чекпоинт';
    case 'cp2':
      return isCandy ? 'Конфетки' : 'Замок';
    case 'cp3':
      return isCandy ? 'Пик' : 'Башня';
    case 'cp4':
      return isCandy ? 'Шторм' : 'Лес';
    case 'cp5':
      return isCandy ? 'Гроза' : 'Руины';
    case 'cp6':
      return isCandy ? 'Вихрь' : 'Чаща';
    case 'cp7':
      return isCandy ? 'Гнездо' : 'Шахты';
    case 'cp8':
      return isCandy ? 'Сады' : 'Гроты';
    case 'cp9':
      return isCandy ? 'Роща' : 'Копи';
    default:
      return 'Старт';
  }
}

export function getMapCheckpoints(map: MapDefinition): CheckpointOption[] {
  const startBiome =
    map.biomeMode === 'candy'
      ? getCandyBiomeAtX(map.spawnX).name
      : getBiomeBlendAtX(map.spawnX).name;

  const list: CheckpointOption[] = [
    {
      id: 'start',
      label: 'Старт',
      biomeName: startBiome,
      x: map.spawnX,
      y: map.spawnY,
      progressPercent: 0,
    },
  ];

  for (const slot of CHECKPOINT_SLOTS) {
    const cp = map[slot.key];
    if (!cp) continue;
    const biomeName =
      map.biomeMode === 'candy'
        ? getCandyBiomeAtX(cp.x).name
        : getBiomeBlendAtX(cp.x).name;
    list.push({
      id: slot.id,
      label: getCheckpointLabel(map, slot.id),
      biomeName,
      x: cp.x,
      y: cp.y,
      progressPercent: Math.max(
        1,
        Math.min(99, Math.round(computeProgress(cp.x, map.spawnX, map.goal.x) * 100))
      ),
    });
  }

  return list;
}

function getDefaultStorage(): CheckpointStorageLike | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

function readUnlockedMap(storage: CheckpointStorageLike | null): Record<string, string[]> {
  if (!storage) return {};
  try {
    const raw = storage.getItem(UNLOCKED_CHECKPOINTS_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const result: Record<string, string[]> = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (Array.isArray(value)) {
        result[key] = value.filter((item): item is string => typeof item === 'string');
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function getUnlockedCheckpointIds(
  map: MapDefinition,
  storage: CheckpointStorageLike | null = getDefaultStorage()
): string[] {
  const options = getMapCheckpoints(map);
  const validIds = new Set(options.map((c) => c.id));
  const stored = readUnlockedMap(storage)[map.id] ?? [];
  const unlocked = new Set<string>(['start']);
  for (const id of stored) {
    if (validIds.has(id)) {
      unlocked.add(id);
    }
  }
  return options.map((c) => c.id).filter((id) => unlocked.has(id));
}

export function unlockCheckpointForMap(
  map: MapDefinition,
  checkpointId: string,
  storage: CheckpointStorageLike | null = getDefaultStorage()
): string[] {
  const options = getMapCheckpoints(map);
  const targetIndex = options.findIndex((c) => c.id === checkpointId);
  const current = new Set(getUnlockedCheckpointIds(map, storage));
  if (targetIndex < 0) {
    return options.map((c) => c.id).filter((id) => current.has(id));
  }

  for (let i = 0; i <= targetIndex; i++) {
    current.add(options[i].id);
  }

  const ordered = options.map((c) => c.id).filter((id) => current.has(id));
  if (storage) {
    try {
      const all = readUnlockedMap(storage);
      all[map.id] = ordered;
      storage.setItem(UNLOCKED_CHECKPOINTS_STORAGE_KEY, JSON.stringify(all));
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }
  return ordered;
}
