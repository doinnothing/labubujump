-- =====================================================================
-- Labubu Jump — Supabase Online Co-op Schema
-- Скопируйте весь этот файл в Supabase Dashboard -> SQL Editor -> Run
-- =====================================================================

-- 1. Таблица игровых комнат и общего состояния мира
create table if not exists public.game_rooms (
  code text primary key check (code ~ '^[A-Z0-9]{4,8}$'),
  map_id text not null default 'sunny-meadow' check (length(map_id) between 1 and 60),
  host_id text not null check (length(host_id) between 1 and 80),
  status text not null default 'lobby' check (status in ('lobby', 'playing')),
  selected_checkpoint_id text not null default 'start' check (length(selected_checkpoint_id) between 1 and 40),
  collected_coins text[] not null default '{}',
  used_crates text[] not null default '{}',
  defeated_enemies text[] not null default '{}',
  activated_checkpoints text[] not null default '{}',
  claimed_drops text[] not null default '{}',
  boss_states jsonb not null default '{}'::jsonb,
  run_version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Индекс для быстрой очистки старых комнат
create index if not exists game_rooms_updated_at_idx on public.game_rooms (updated_at);

-- 2. Включаем Row Level Security (RLS)
alter table public.game_rooms enable row level security;

-- Чтение комнаты по коду (доступно любому игроку, знающему код комнаты)
drop policy if exists "game_rooms_select" on public.game_rooms;
create policy "game_rooms_select"
  on public.game_rooms
  for select
  to anon, authenticated
  using (true);

-- Создание новой комнаты с базовой валидацией полей
drop policy if exists "game_rooms_insert" on public.game_rooms;
create policy "game_rooms_insert"
  on public.game_rooms
  for insert
  to anon, authenticated
  with check (
    code ~ '^[A-Z0-9]{4,8}$'
    and length(host_id) between 1 and 80
    and length(map_id) between 1 and 60
    and status in ('lobby', 'playing')
    and cardinality(collected_coins) = 0
    and cardinality(used_crates) = 0
    and cardinality(defeated_enemies) = 0
    and cardinality(activated_checkpoints) = 0
    and cardinality(claimed_drops) = 0
  );

-- Прямой UPDATE закрыт: все изменения общего мира идут только через атомарные RPC ниже
drop policy if exists "game_rooms_update" on public.game_rooms;

-- 3. Атомарная функция захвата общего объекта (монета, ящик, враг, чекпоинт, дроп)
-- Гарантирует, что при одновременном касании двумя игроками награду получит ТОЛЬКО ОДИН.
create or replace function public.claim_room_entity(
  p_code text,
  p_kind text,
  p_entity_id text
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.game_rooms%rowtype;
  v_exists boolean := false;
begin
  if p_code is null or p_code !~ '^[A-Z0-9]{4,8}$' then
    raise exception 'Invalid room code';
  end if;
  if p_entity_id is null or length(p_entity_id) < 1 or length(p_entity_id) > 80 then
    raise exception 'Invalid entity id';
  end if;
  if p_kind not in ('coin', 'crate', 'enemy', 'checkpoint', 'drop') then
    raise exception 'Invalid entity kind';
  end if;

  select * into v_room
  from public.game_rooms
  where code = p_code
  for update;

  if not found then
    return false;
  end if;

  if p_kind = 'coin' then
    v_exists := p_entity_id = any(v_room.collected_coins);
    if v_exists or cardinality(v_room.collected_coins) >= 4000 then
      return false;
    end if;
    update public.game_rooms
      set collected_coins = array_append(collected_coins, p_entity_id),
          updated_at = now()
      where code = p_code;

  elsif p_kind = 'crate' then
    v_exists := p_entity_id = any(v_room.used_crates);
    if v_exists or cardinality(v_room.used_crates) >= 1000 then
      return false;
    end if;
    update public.game_rooms
      set used_crates = array_append(used_crates, p_entity_id),
          updated_at = now()
      where code = p_code;

  elsif p_kind = 'enemy' then
    v_exists := p_entity_id = any(v_room.defeated_enemies);
    if v_exists or cardinality(v_room.defeated_enemies) >= 2000 then
      return false;
    end if;
    update public.game_rooms
      set defeated_enemies = array_append(defeated_enemies, p_entity_id),
          updated_at = now()
      where code = p_code;

  elsif p_kind = 'checkpoint' then
    v_exists := p_entity_id = any(v_room.activated_checkpoints);
    if v_exists or cardinality(v_room.activated_checkpoints) >= 100 then
      return false;
    end if;
    update public.game_rooms
      set activated_checkpoints = array_append(activated_checkpoints, p_entity_id),
          updated_at = now()
      where code = p_code;

  elsif p_kind = 'drop' then
    v_exists := p_entity_id = any(v_room.claimed_drops);
    if v_exists or cardinality(v_room.claimed_drops) >= 2000 then
      return false;
    end if;
    update public.game_rooms
      set claimed_drops = array_append(claimed_drops, p_entity_id),
          updated_at = now()
      where code = p_code;
  end if;

  return true;
end;
$$;

-- 4. Атомарная функция урона общему боссу
create or replace function public.damage_room_boss(
  p_code text,
  p_boss_key text,
  p_max_hp integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.game_rooms%rowtype;
  v_current jsonb;
  v_hp integer;
  v_max_hp integer;
  v_defeated boolean;
  v_next jsonb;
begin
  if p_code is null or p_code !~ '^[A-Z0-9]{4,8}$' then
    raise exception 'Invalid room code';
  end if;
  if p_boss_key not in ('dragon', 'ore_golem', 'candy_fly') then
    raise exception 'Invalid boss key';
  end if;
  v_max_hp := greatest(1, least(coalesce(p_max_hp, 5), 50));

  select * into v_room
  from public.game_rooms
  where code = p_code
  for update;

  if not found then
    return jsonb_build_object('applied', false, 'hp', v_max_hp, 'maxHp', v_max_hp, 'defeated', false);
  end if;

  v_current := v_room.boss_states -> p_boss_key;
  if v_current is null then
    v_hp := v_max_hp;
    v_defeated := false;
  else
    v_hp := coalesce((v_current ->> 'hp')::integer, v_max_hp);
    v_defeated := coalesce((v_current ->> 'defeated')::boolean, false);
  end if;

  if v_defeated or v_hp <= 0 then
    return jsonb_build_object('applied', false, 'hp', 0, 'maxHp', v_max_hp, 'defeated', true);
  end if;

  v_hp := greatest(0, v_hp - 1);
  v_defeated := (v_hp = 0);

  v_next := jsonb_set(
    v_room.boss_states,
    array[p_boss_key],
    jsonb_build_object('hp', v_hp, 'maxHp', v_max_hp, 'defeated', v_defeated),
    true
  );

  update public.game_rooms
    set boss_states = v_next,
        updated_at = now()
    where code = p_code;

  return jsonb_build_object('applied', true, 'hp', v_hp, 'maxHp', v_max_hp, 'defeated', v_defeated);
end;
$$;

-- 5. Функция управления комнатой (старт / смена карты / сброс общего мира) — только для хоста
create or replace function public.set_room_state(
  p_code text,
  p_host_id text,
  p_map_id text,
  p_status text,
  p_checkpoint_id text,
  p_reset boolean default false
)
returns public.game_rooms
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.game_rooms%rowtype;
begin
  if p_code is null or p_code !~ '^[A-Z0-9]{4,8}$' then
    raise exception 'Invalid room code';
  end if;
  if p_status not in ('lobby', 'playing') then
    raise exception 'Invalid status';
  end if;
  if p_map_id is null or length(p_map_id) < 1 or length(p_map_id) > 60 then
    raise exception 'Invalid map id';
  end if;
  if p_checkpoint_id is null or length(p_checkpoint_id) < 1 or length(p_checkpoint_id) > 40 then
    raise exception 'Invalid checkpoint id';
  end if;

  select * into v_room
  from public.game_rooms
  where code = p_code
  for update;

  if not found then
    raise exception 'Room not found';
  end if;

  if v_room.host_id <> p_host_id then
    raise exception 'Only host can change room state';
  end if;

  if p_reset then
    update public.game_rooms
      set map_id = p_map_id,
          status = p_status,
          selected_checkpoint_id = p_checkpoint_id,
          collected_coins = '{}',
          used_crates = '{}',
          defeated_enemies = '{}',
          activated_checkpoints = '{}',
          claimed_drops = '{}',
          boss_states = '{}'::jsonb,
          run_version = run_version + 1,
          updated_at = now()
      where code = p_code
      returning * into v_room;
  else
    update public.game_rooms
      set map_id = p_map_id,
          status = p_status,
          selected_checkpoint_id = p_checkpoint_id,
          updated_at = now()
      where code = p_code
      returning * into v_room;
  end if;

  return v_room;
end;
$$;

-- Разрешаем вызов RPC ролям anon и authenticated
grant execute on function public.claim_room_entity(text, text, text) to anon, authenticated;
grant execute on function public.damage_room_boss(text, text, integer) to anon, authenticated;
grant execute on function public.set_room_state(text, text, text, text, text, boolean) to anon, authenticated;

-- 6. Включаем Realtime для таблицы комнат (Broadcast и Presence работают по умолчанию)
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'game_rooms'
  ) then
    alter publication supabase_realtime add table public.game_rooms;
  end if;
end $$;
