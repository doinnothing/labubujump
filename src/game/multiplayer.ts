import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js';
import type {
  HeartPickup,
  LabubuId,
  OnlinePlayerSummary,
  OnlineSnapshot,
  PlayerMood,
} from './types';

export type SharedEntityKind = 'coin' | 'crate' | 'enemy' | 'checkpoint' | 'drop';
export type BossKey = 'dragon' | 'ore_golem' | 'candy_fly';

export interface BossRoomState {
  hp: number;
  maxHp: number;
  defeated: boolean;
}

export interface RoomRow {
  code: string;
  map_id: string;
  host_id: string;
  status: 'lobby' | 'playing';
  selected_checkpoint_id: string;
  collected_coins: string[];
  used_crates: string[];
  defeated_enemies: string[];
  activated_checkpoints: string[];
  claimed_drops: string[];
  boss_states: Record<string, BossRoomState> | null;
  run_version: number;
}

export interface RemotePlayerPayload {
  id: string;
  nickname: string;
  characterId: LabubuId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  mood: PlayerMood;
  runCycle: number;
  earLag: number;
  medalSwing: number;
  scaleX: number;
  scaleY: number;
  blinking: boolean;
  hitFlash: boolean;
  grounded: boolean;
  hp: number;
  maxHp: number;
}

export interface EntityClaimEvent {
  kind: SharedEntityKind;
  entityId: string;
  byId: string;
  byNick: string;
  x?: number;
  y?: number;
}

export interface BossUpdateEvent {
  bossKey: BossKey;
  hp: number;
  maxHp: number;
  defeated: boolean;
  byId: string;
  byNick: string;
  x?: number;
  y?: number;
}

export interface RoomStartEvent {
  mapId: string;
  status: 'lobby' | 'playing';
  checkpointId: string;
  reset: boolean;
  runVersion: number;
}

export interface MultiplayerCallbacks {
  onSnapshot: (snapshot: OnlineSnapshot) => void;
  onInitialRoomState: (room: RoomRow) => void;
  onRemotePlayer: (payload: RemotePlayerPayload) => void;
  onRemotePlayerLeft: (playerId: string) => void;
  onEntityClaimed: (event: EntityClaimEvent) => void;
  onBossUpdate: (event: BossUpdateEvent) => void;
  onHeartSpawn: (heart: HeartPickup) => void;
  onRoomStateChanged: (event: RoomStartEvent) => void;
}

const NICKNAME_STORAGE_KEY = 'labubu-parkour:nickname';
const PLAYER_ID_SESSION_KEY = 'labubu-parkour:player-id';
const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ROOM_CODE_REGEX = /^[A-Z0-9]{4,8}$/;
const MAX_NICKNAME_LENGTH = 18;

export function sanitizeNickname(raw: string): string {
  const cleaned = raw.replace(/\s+/g, ' ').trim().slice(0, MAX_NICKNAME_LENGTH);
  return cleaned;
}

export function sanitizeRoomCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

export function isValidRoomCode(code: string): boolean {
  return ROOM_CODE_REGEX.test(code);
}

export function loadSavedNickname(): string {
  try {
    return sanitizeNickname(localStorage.getItem(NICKNAME_STORAGE_KEY) ?? '');
  } catch {
    return '';
  }
}

export function saveNickname(nickname: string): string {
  const clean = sanitizeNickname(nickname);
  try {
    localStorage.setItem(NICKNAME_STORAGE_KEY, clean);
  } catch {
    // Ignore storage quota errors
  }
  return clean;
}

function getOrCreatePlayerId(): string {
  try {
    const existing = sessionStorage.getItem(PLAYER_ID_SESSION_KEY);
    if (existing && existing.length >= 6 && existing.length <= 64) {
      return existing;
    }
    const created =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    sessionStorage.setItem(PLAYER_ID_SESSION_KEY, created);
    return created;
  } catch {
    return `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }
}

function generateRoomCode(): string {
  let code = '';
  const values = new Uint8Array(6);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(values);
    for (let i = 0; i < 6; i++) {
      code += ROOM_CODE_ALPHABET[values[i] % ROOM_CODE_ALPHABET.length];
    }
  } else {
    for (let i = 0; i < 6; i++) {
      code += ROOM_CODE_ALPHABET[Math.floor(Math.random() * ROOM_CODE_ALPHABET.length)];
    }
  }
  return code;
}

function buildInviteUrl(code: string): string {
  if (typeof window === 'undefined') return `?room=${encodeURIComponent(code)}`;
  const url = new URL(window.location.href);
  url.searchParams.delete('autostart');
  url.searchParams.delete('warp');
  url.searchParams.delete('shop');
  url.searchParams.set('room', code);
  return url.toString();
}

function syncUrlRoomParam(code: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    const url = new URL(window.location.href);
    if (code) {
      url.searchParams.set('room', code);
    } else {
      url.searchParams.delete('room');
    }
    window.history.replaceState({}, '', url.toString());
  } catch {
    // Ignore history errors in restricted frames
  }
}

function readSupabaseConfig(): { url: string; anonKey: string } | null {
  const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
  const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';
  if (!url || !anonKey) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
  } catch {
    return null;
  }
  return { url, anonKey };
}

interface PresenceMeta {
  id: string;
  nickname: string;
  characterId: LabubuId;
  isHost: boolean;
}

export class SupabaseMultiplayerClient {
  private client: SupabaseClient | null = null;
  private channel: RealtimeChannel | null = null;
  private callbacks: MultiplayerCallbacks;
  private playerId: string;
  private nickname: string;
  private characterId: LabubuId;
  private roomCode: string | null = null;
  private hostId: string | null = null;
  private roomStatus: 'lobby' | 'playing' = 'lobby';
  private status: OnlineSnapshot['status'] = 'offline';
  private error: string | null = null;
  private players: OnlinePlayerSummary[] = [];
  private configured: boolean;
  private lastPositionSentAt = 0;

  // Idempotent in-memory guards matching Postgres state for the current run
  public claimedCoins = new Set<string>();
  public usedCrates = new Set<string>();
  public defeatedEnemies = new Set<string>();
  public activatedCheckpoints = new Set<string>();
  public claimedDrops = new Set<string>();

  constructor(
    callbacks: MultiplayerCallbacks,
    initialNickname: string,
    initialCharacterId: LabubuId
  ) {
    this.callbacks = callbacks;
    this.playerId = getOrCreatePlayerId();
    this.nickname = sanitizeNickname(initialNickname);
    this.characterId = initialCharacterId;

    const cfg = readSupabaseConfig();
    this.configured = Boolean(cfg);
    if (cfg) {
      this.client = createClient(cfg.url, cfg.anonKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
        realtime: {
          params: {
            eventsPerSecond: 30,
          },
        },
      });
    }
  }

  public isConfigured(): boolean {
    return this.configured;
  }

  public isConnected(): boolean {
    return this.status === 'connected' && this.roomCode !== null && this.channel !== null;
  }

  public isHost(): boolean {
    return this.roomCode !== null && this.hostId === this.playerId;
  }

  public getRoomCode(): string | null {
    return this.roomCode;
  }

  public getPlayerId(): string {
    return this.playerId;
  }

  public getDisplayName(): string {
    return this.nickname || `Лабубу ${this.playerId.slice(0, 4).toUpperCase()}`;
  }

  public getSnapshot(): OnlineSnapshot {
    return {
      configured: this.configured,
      status: this.status,
      roomCode: this.roomCode,
      inviteUrl: this.roomCode ? buildInviteUrl(this.roomCode) : null,
      isHost: this.isHost(),
      roomStatus: this.roomStatus,
      players: [...this.players],
      error: this.error,
    };
  }

  private emitSnapshot(): void {
    this.callbacks.onSnapshot(this.getSnapshot());
  }

  private resetClaimCaches(room?: RoomRow): void {
    this.claimedCoins = new Set(room?.collected_coins ?? []);
    this.usedCrates = new Set(room?.used_crates ?? []);
    this.defeatedEnemies = new Set(room?.defeated_enemies ?? []);
    this.activatedCheckpoints = new Set(room?.activated_checkpoints ?? []);
    this.claimedDrops = new Set(room?.claimed_drops ?? []);
  }

  public async updateProfile(nickname: string, characterId: LabubuId): Promise<void> {
    this.nickname = sanitizeNickname(nickname);
    this.characterId = characterId;
    if (this.channel && this.status === 'connected') {
      try {
        await this.channel.track({
          id: this.playerId,
          nickname: this.getDisplayName(),
          characterId: this.characterId,
          isHost: this.isHost(),
        } satisfies PresenceMeta);
      } catch {
        // Ignore transient presence errors
      }
    }
    this.refreshPresenceList();
  }

  public async createRoom(mapId: string, checkpointId: string): Promise<boolean> {
    if (!this.client) {
      this.status = 'error';
      this.error = 'Supabase не настроен. Добавь VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY.';
      this.emitSnapshot();
      return false;
    }

    await this.leaveRoom();
    this.status = 'connecting';
    this.error = null;
    this.emitSnapshot();

    // Try a few times in the rare event of a room code collision
    for (let attempt = 0; attempt < 4; attempt++) {
      const code = generateRoomCode();
      const { data, error } = await this.client
        .from('game_rooms')
        .insert({
          code,
          map_id: mapId,
          host_id: this.playerId,
          status: 'lobby',
          selected_checkpoint_id: checkpointId,
        })
        .select('*')
        .single();

      if (error) {
        if (error.code === '23505') continue;
        this.status = 'error';
        this.error = this.formatSupabaseError(error.message);
        this.emitSnapshot();
        return false;
      }

      if (data) {
        const room = data as RoomRow;
        await this.attachChannel(room);
        return true;
      }
    }

    this.status = 'error';
    this.error = 'Не удалось создать код комнаты. Попробуй ещё раз.';
    this.emitSnapshot();
    return false;
  }

  public async joinRoom(rawCode: string): Promise<boolean> {
    const code = sanitizeRoomCode(rawCode);
    if (!isValidRoomCode(code)) {
      this.status = 'error';
      this.error = 'Код комнаты должен содержать 4–8 букв или цифр.';
      this.emitSnapshot();
      return false;
    }

    if (!this.client) {
      this.status = 'error';
      this.error = 'Supabase не настроен. Добавь VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY.';
      this.emitSnapshot();
      return false;
    }

    await this.leaveRoom();
    this.status = 'connecting';
    this.error = null;
    this.emitSnapshot();

    const { data, error } = await this.client
      .from('game_rooms')
      .select('*')
      .eq('code', code)
      .maybeSingle();

    if (error) {
      this.status = 'error';
      this.error = this.formatSupabaseError(error.message);
      this.emitSnapshot();
      return false;
    }

    if (!data) {
      this.status = 'error';
      this.error = `Комната ${code} не найдена.`;
      this.emitSnapshot();
      return false;
    }

    await this.attachChannel(data as RoomRow);
    return true;
  }

  private async attachChannel(room: RoomRow): Promise<void> {
    if (!this.client) return;

    this.roomCode = room.code;
    this.hostId = room.host_id;
    this.roomStatus = room.status;
    this.resetClaimCaches(room);
    syncUrlRoomParam(room.code);

    const channel = this.client.channel(`room:${room.code}`, {
      config: {
        presence: { key: this.playerId },
        broadcast: { self: false, ack: false },
      },
    });
    this.channel = channel;

    channel
      .on('presence', { event: 'sync' }, () => {
        this.refreshPresenceList();
      })
      .on('presence', { event: 'leave' }, ({ key }) => {
        if (key && key !== this.playerId) {
          this.callbacks.onRemotePlayerLeft(key);
        }
        this.refreshPresenceList();
      })
      .on('broadcast', { event: 'player_state' }, ({ payload }) => {
        if (!payload || typeof payload !== 'object') return;
        const p = payload as RemotePlayerPayload;
        if (!p.id || p.id === this.playerId) return;
        this.callbacks.onRemotePlayer(p);
      })
      .on('broadcast', { event: 'entity_claimed' }, ({ payload }) => {
        if (!payload || typeof payload !== 'object') return;
        const ev = payload as EntityClaimEvent;
        if (!ev.entityId || !ev.kind) return;
        this.markLocalCache(ev.kind, ev.entityId);
        this.callbacks.onEntityClaimed(ev);
      })
      .on('broadcast', { event: 'boss_update' }, ({ payload }) => {
        if (!payload || typeof payload !== 'object') return;
        const ev = payload as BossUpdateEvent;
        if (!ev.bossKey) return;
        this.callbacks.onBossUpdate(ev);
      })
      .on('broadcast', { event: 'heart_spawn' }, ({ payload }) => {
        if (!payload || typeof payload !== 'object') return;
        this.callbacks.onHeartSpawn(payload as HeartPickup);
      })
      .on('broadcast', { event: 'room_state' }, ({ payload }) => {
        if (!payload || typeof payload !== 'object') return;
        const ev = payload as RoomStartEvent;
        this.roomStatus = ev.status;
        if (ev.reset) {
          this.resetClaimCaches();
        }
        this.callbacks.onRoomStateChanged(ev);
        this.emitSnapshot();
      });

    await new Promise<void>((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        resolve();
      };

      channel.subscribe(async (state) => {
        if (state === 'SUBSCRIBED') {
          this.status = 'connected';
          this.error = null;
          await channel.track({
            id: this.playerId,
            nickname: this.getDisplayName(),
            characterId: this.characterId,
            isHost: this.isHost(),
          } satisfies PresenceMeta);
          this.refreshPresenceList();
          this.callbacks.onInitialRoomState(room);
          this.emitSnapshot();
          done();
        } else if (state === 'CHANNEL_ERROR' || state === 'TIMED_OUT') {
          this.status = 'error';
          this.error = 'Не удалось подключиться к каналу комнаты.';
          this.emitSnapshot();
          done();
        }
      });

      setTimeout(done, 6000);
    });
  }

  private refreshPresenceList(): void {
    if (!this.channel) {
      this.players = [];
      this.emitSnapshot();
      return;
    }

    const state = this.channel.presenceState<PresenceMeta>();
    const map = new Map<string, OnlinePlayerSummary>();
    for (const [key, entries] of Object.entries(state)) {
      const latest = entries[entries.length - 1];
      if (!latest) continue;
      map.set(key, {
        id: latest.id || key,
        nickname: sanitizeNickname(latest.nickname || '') || 'Лабубу',
        characterId: latest.characterId || 'cocoa',
        isHost: (latest.id || key) === this.hostId,
        isSelf: (latest.id || key) === this.playerId,
      });
    }

    // Always include self while connected
    if (!map.has(this.playerId) && this.roomCode) {
      map.set(this.playerId, {
        id: this.playerId,
        nickname: this.getDisplayName(),
        characterId: this.characterId,
        isHost: this.isHost(),
        isSelf: true,
      });
    }

    this.players = Array.from(map.values()).sort((a, b) => {
      if (a.isHost !== b.isHost) return a.isHost ? -1 : 1;
      if (a.isSelf !== b.isSelf) return a.isSelf ? -1 : 1;
      return a.nickname.localeCompare(b.nickname, 'ru');
    });
    this.emitSnapshot();
  }

  private markLocalCache(kind: SharedEntityKind, entityId: string): void {
    if (kind === 'coin') this.claimedCoins.add(entityId);
    else if (kind === 'crate') this.usedCrates.add(entityId);
    else if (kind === 'enemy') this.defeatedEnemies.add(entityId);
    else if (kind === 'checkpoint') this.activatedCheckpoints.add(entityId);
    else if (kind === 'drop') this.claimedDrops.add(entityId);
  }

  private isInLocalCache(kind: SharedEntityKind, entityId: string): boolean {
    if (kind === 'coin') return this.claimedCoins.has(entityId);
    if (kind === 'crate') return this.usedCrates.has(entityId);
    if (kind === 'enemy') return this.defeatedEnemies.has(entityId);
    if (kind === 'checkpoint') return this.activatedCheckpoints.has(entityId);
    return this.claimedDrops.has(entityId);
  }

  public sendPlayerState(payload: Omit<RemotePlayerPayload, 'id' | 'nickname'>): void {
    if (!this.channel || this.status !== 'connected') return;
    const now = performance.now();
    if (now - this.lastPositionSentAt < 50) return;
    this.lastPositionSentAt = now;

    void this.channel.send({
      type: 'broadcast',
      event: 'player_state',
      payload: {
        ...payload,
        id: this.playerId,
        nickname: this.getDisplayName(),
      } satisfies RemotePlayerPayload,
    });
  }

  /**
   * Optimistically claims a shared world entity, broadcasts immediately for low latency,
   * and confirms atomically via Postgres RPC so only ONE player wins simultaneous grabs.
   */
  public async claimSharedEntity(
    kind: SharedEntityKind,
    entityId: string,
    x?: number,
    y?: number
  ): Promise<boolean> {
    if (!this.client || !this.channel || !this.roomCode) return true;
    if (this.isInLocalCache(kind, entityId)) return false;

    this.markLocalCache(kind, entityId);

    const { data, error } = await this.client.rpc('claim_room_entity', {
      p_code: this.roomCode,
      p_kind: kind,
      p_entity_id: entityId,
    });

    if (error) {
      // Keep local claim to avoid blocking gameplay on transient network errors,
      // and broadcast best-effort.
      void this.channel.send({
        type: 'broadcast',
        event: 'entity_claimed',
        payload: {
          kind,
          entityId,
          byId: this.playerId,
          byNick: this.getDisplayName(),
          x,
          y,
        } satisfies EntityClaimEvent,
      });
      return true;
    }

    const won = Boolean(data);
    if (won) {
      void this.channel.send({
        type: 'broadcast',
        event: 'entity_claimed',
        payload: {
          kind,
          entityId,
          byId: this.playerId,
          byNick: this.getDisplayName(),
          x,
          y,
        } satisfies EntityClaimEvent,
      });
      return true;
    }

    // Another player won the atomic claim in Postgres — keep marked claimed so it stays gone.
    return false;
  }

  public async claimBossHit(
    bossKey: BossKey,
    maxHp: number,
    x?: number,
    y?: number
  ): Promise<{ applied: boolean; hp: number; maxHp: number; defeated: boolean } | null> {
    if (!this.client || !this.channel || !this.roomCode) return null;
    const { data, error } = await this.client.rpc('damage_room_boss', {
      p_code: this.roomCode,
      p_boss_key: bossKey,
      p_max_hp: maxHp,
    });
    if (error || !data) return null;
    const res = data as { applied: boolean; hp: number; maxHp: number; defeated: boolean };
    if (res.applied || res.defeated) {
      void this.channel.send({
        type: 'broadcast',
        event: 'boss_update',
        payload: {
          bossKey,
          hp: res.hp,
          maxHp: res.maxHp,
          defeated: res.defeated,
          byId: this.playerId,
          byNick: this.getDisplayName(),
          x,
          y,
        } satisfies BossUpdateEvent,
      });
    }
    return res;
  }

  public broadcastHeartSpawn(heart: HeartPickup): void {
    if (!this.channel || this.status !== 'connected') return;
    void this.channel.send({
      type: 'broadcast',
      event: 'heart_spawn',
      payload: heart,
    });
  }

  public async setRoomStateAsHost(
    mapId: string,
    status: 'lobby' | 'playing',
    checkpointId: string,
    reset: boolean
  ): Promise<boolean> {
    if (!this.client || !this.channel || !this.roomCode || !this.isHost()) return false;
    const { data, error } = await this.client.rpc('set_room_state', {
      p_code: this.roomCode,
      p_host_id: this.playerId,
      p_map_id: mapId,
      p_status: status,
      p_checkpoint_id: checkpointId,
      p_reset: reset,
    });
    if (error || !data) {
      this.error = error ? this.formatSupabaseError(error.message) : 'Не удалось обновить комнату.';
      this.emitSnapshot();
      return false;
    }
    const row = data as RoomRow;
    this.roomStatus = row.status;
    if (reset) {
      this.resetClaimCaches();
    }
    void this.channel.send({
      type: 'broadcast',
      event: 'room_state',
      payload: {
        mapId: row.map_id,
        status: row.status,
        checkpointId: row.selected_checkpoint_id,
        reset,
        runVersion: row.run_version,
      } satisfies RoomStartEvent,
    });
    this.emitSnapshot();
    return true;
  }

  public async resyncRoomFromDb(): Promise<RoomRow | null> {
    if (!this.client || !this.roomCode) return null;
    const { data, error } = await this.client
      .from('game_rooms')
      .select('*')
      .eq('code', this.roomCode)
      .maybeSingle();
    if (error || !data) return null;
    const room = data as RoomRow;
    this.resetClaimCaches(room);
    this.roomStatus = room.status;
    this.emitSnapshot();
    return room;
  }

  public async leaveRoom(): Promise<void> {
    if (this.channel && this.client) {
      try {
        await this.client.removeChannel(this.channel);
      } catch {
        // Ignore teardown errors
      }
    }
    this.channel = null;
    this.roomCode = null;
    this.hostId = null;
    this.roomStatus = 'lobby';
    this.status = 'offline';
    this.error = null;
    this.players = [];
    this.resetClaimCaches();
    syncUrlRoomParam(null);
    this.emitSnapshot();
  }

  public destroy(): void {
    if (this.channel && this.client) {
      void this.client.removeChannel(this.channel);
    }
    this.channel = null;
  }

  private formatSupabaseError(msg: string): string {
    const lower = msg.toLowerCase();
    if (lower.includes('relation') && lower.includes('game_rooms')) {
      return 'Таблица game_rooms не создана. Выполни supabase/schema.sql в SQL Editor.';
    }
    if (lower.includes('failed to fetch') || lower.includes('network')) {
      return 'Нет соединения с Supabase. Проверь URL и доступность сети.';
    }
    return msg;
  }
}
