-- Build a GOAT — Hybrid Social Leaderboard Schema (Supabase / PostgreSQL)
-- Run once in the Supabase SQL Editor. Idempotent where possible.
--
-- Identity model:
--   iOS players authenticate silently via Apple Game Center (teamPlayerID + displayName).
--   Web players get a persistent guest player_id ('web_...') and editable display_name.
--   Every player gets an auto-generated 6-character Friend Code (e.g. 'BG7K4P') for easy
--   friend search alongside Game Center display name search.
--
-- Leaderboards:
--   All-Time GOAT Score on Pro ('pro') and Hall of Fame ('hof') — personal best per player.
--   Friends Leaderboard + Custom Private Friend Leaderboards (joinable by 6-char invite code).

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  player_id text primary key,
  display_name text not null check (char_length(trim(display_name)) between 1 and 32),
  friend_code text not null unique,
  avatar_look jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_display_name_lower
  on public.profiles (lower(display_name));

create table if not exists public.career_scores (
  id uuid primary key default gen_random_uuid(),
  player_id text not null references public.profiles(player_id) on delete cascade,
  diff text not null check (diff in ('pro', 'hof')),
  goat_score integer not null check (goat_score >= 0 and goat_score <= 2500),
  build_name text not null check (char_length(trim(build_name)) between 1 and 40),
  archetype text not null default '',
  tier text not null default '',
  rings integer not null default 0 check (rings >= 0 and rings <= 30),
  mvps integer not null default 0 check (mvps >= 0 and mvps <= 30),
  ppg numeric(4,1) not null default 0 check (ppg >= 0 and ppg <= 100),
  peak_ovr integer not null default 70 check (peak_ovr between 35 and 99),
  seasons integer not null default 1 check (seasons between 1 and 35),
  avatar_look jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_career_scores_diff_score
  on public.career_scores (diff, goat_score desc, created_at asc);

create index if not exists idx_career_scores_player_diff
  on public.career_scores (player_id, diff, goat_score desc);

create table if not exists public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id text not null references public.profiles(player_id) on delete cascade,
  addressee_id text not null references public.profiles(player_id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  check (requester_id <> addressee_id)
);

create unique index if not exists idx_friendships_pair
  on public.friendships (least(requester_id, addressee_id), greatest(requester_id, addressee_id));

create index if not exists idx_friendships_requester on public.friendships (requester_id, status);
create index if not exists idx_friendships_addressee on public.friendships (addressee_id, status);

create table if not exists public.private_boards (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 32),
  invite_code text not null unique,
  owner_id text not null references public.profiles(player_id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists idx_private_boards_owner on public.private_boards (owner_id);

create table if not exists public.private_board_members (
  board_id uuid not null references public.private_boards(id) on delete cascade,
  player_id text not null references public.profiles(player_id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (board_id, player_id)
);

create index if not exists idx_pbm_player on public.private_board_members (player_id);

-- ---------------------------------------------------------------------------
-- Row Level Security (lock direct table access; clients call validated RPCs)
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.career_scores enable row level security;
alter table public.friendships enable row level security;
alter table public.private_boards enable row level security;
alter table public.private_board_members enable row level security;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create or replace function public._gen_code(len integer default 6)
returns text
language plpgsql
set search_path = public, extensions
as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  out_code text := '';
  i integer;
  b bytea;
begin
  b := extensions.gen_random_bytes(len);
  for i in 0..len-1 loop
    out_code := out_code || substr(alphabet, (get_byte(b, i) % length(alphabet)) + 1, 1);
  end loop;
  return out_code;
end;
$$;

-- Personal best career per player & difficulty (security_invoker so RLS is respected; accessed via validated RPCs)
create or replace view public.leaderboard_best
with (security_invoker = true) as
select distinct on (cs.player_id, cs.diff)
  cs.id,
  cs.player_id,
  p.display_name,
  p.friend_code,
  cs.diff,
  cs.goat_score,
  cs.build_name,
  cs.archetype,
  cs.tier,
  cs.rings,
  cs.mvps,
  cs.ppg,
  cs.peak_ovr,
  cs.seasons,
  coalesce(cs.avatar_look, p.avatar_look) as avatar_look,
  cs.created_at
from public.career_scores cs
join public.profiles p on p.player_id = cs.player_id
order by cs.player_id, cs.diff, cs.goat_score desc, cs.created_at asc;

revoke all on public.leaderboard_best from anon, authenticated;

-- ---------------------------------------------------------------------------
-- RPC: Profile sync (Game Center displayName + unique Friend Code)
-- ---------------------------------------------------------------------------

create or replace function public.upsert_profile(
  p_player_id text,
  p_display_name text,
  p_avatar_look jsonb default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  clean_id text := trim(coalesce(p_player_id, ''));
  clean_name text := left(trim(coalesce(p_display_name, '')), 32);
  rec public.profiles%rowtype;
  code text;
  tries integer := 0;
begin
  if clean_id = '' then
    raise exception 'player_id required';
  end if;
  if clean_name = '' then
    clean_name := 'GOAT Player';
  end if;

  select * into rec from public.profiles where player_id = clean_id;
  if found then
    update public.profiles
      set display_name = clean_name,
          avatar_look = coalesce(p_avatar_look, avatar_look),
          updated_at = now()
      where player_id = clean_id
      returning * into rec;
  else
    loop
      tries := tries + 1;
      code := public._gen_code(6);
      begin
        insert into public.profiles (player_id, display_name, friend_code, avatar_look)
        values (clean_id, clean_name, code, p_avatar_look)
        returning * into rec;
        exit;
      exception when unique_violation then
        if tries > 10 then raise; end if;
      end;
    end loop;
  end if;

  return jsonb_build_object(
    'player_id', rec.player_id,
    'display_name', rec.display_name,
    'friend_code', rec.friend_code,
    'avatar_look', rec.avatar_look
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: Submit a finished Pro / Hall of Fame career
-- ---------------------------------------------------------------------------

create or replace function public.submit_career_score(
  p_player_id text,
  p_display_name text,
  p_diff text,
  p_goat_score integer,
  p_build_name text,
  p_archetype text default '',
  p_tier text default '',
  p_rings integer default 0,
  p_mvps integer default 0,
  p_ppg numeric default 0,
  p_peak_ovr integer default 70,
  p_seasons integer default 1,
  p_avatar_look jsonb default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  prof jsonb;
  best_rank integer;
begin
  if p_diff not in ('pro', 'hof') then
    raise exception 'diff must be pro or hof';
  end if;

  prof := public.upsert_profile(p_player_id, p_display_name, p_avatar_look);

  insert into public.career_scores (
    player_id, diff, goat_score, build_name, archetype, tier,
    rings, mvps, ppg, peak_ovr, seasons, avatar_look
  ) values (
    trim(p_player_id),
    p_diff,
    greatest(0, least(2500, coalesce(p_goat_score, 0))),
    left(coalesce(nullif(trim(p_build_name), ''), 'Prospect'), 40),
    left(coalesce(p_archetype, ''), 40),
    left(coalesce(p_tier, ''), 32),
    greatest(0, least(30, coalesce(p_rings, 0))),
    greatest(0, least(30, coalesce(p_mvps, 0))),
    greatest(0, least(100, round(coalesce(p_ppg, 0)::numeric, 1))),
    greatest(35, least(99, coalesce(p_peak_ovr, 70))),
    greatest(1, least(35, coalesce(p_seasons, 1))),
    p_avatar_look
  );

  select rk into best_rank from (
    select player_id, rank() over (order by goat_score desc, created_at asc) as rk
    from public.leaderboard_best
    where diff = p_diff
  ) ranked
  where player_id = trim(p_player_id);

  return jsonb_build_object(
    'ok', true,
    'rank', best_rank,
    'profile', prof
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: Global Leaderboard (Top N + caller's own rank)
-- ---------------------------------------------------------------------------

create or replace function public.get_global_leaderboard(
  p_diff text default 'pro',
  p_limit integer default 50,
  p_player_id text default null
)
returns jsonb
language sql
security definer
set search_path = public
as $$
with ranked as (
  select
    row_number() over (order by goat_score desc, created_at asc) as rank,
    player_id,
    display_name,
    friend_code,
    diff,
    goat_score,
    build_name,
    archetype,
    tier,
    rings,
    mvps,
    ppg,
    peak_ovr,
    seasons,
    avatar_look,
    created_at
  from public.leaderboard_best
  where diff = case when p_diff = 'hof' then 'hof' else 'pro' end
)
select jsonb_build_object(
  'entries', coalesce((
    select jsonb_agg(to_jsonb(r) order by r.rank)
    from (select * from ranked order by rank limit greatest(1, least(100, coalesce(p_limit, 50)))) r
  ), '[]'::jsonb),
  'me', (
    select to_jsonb(r) from ranked r where r.player_id = trim(coalesce(p_player_id, '')) limit 1
  ),
  'total', (select count(*) from ranked)
);
$$;

-- ---------------------------------------------------------------------------
-- RPC: Find Friends (by Friend Code or Game Center display name)
-- ---------------------------------------------------------------------------

create or replace function public.search_players(
  p_query text,
  p_player_id text
)
returns jsonb
language sql
security definer
set search_path = public
as $$
with q as (
  select trim(coalesce(p_query, '')) as raw,
         upper(regexp_replace(trim(coalesce(p_query, '')), '[^A-Za-z0-9]', '', 'g')) as code,
         trim(coalesce(p_player_id, '')) as me
),
matches as (
  select
    p.player_id,
    p.display_name,
    p.friend_code,
    p.avatar_look,
    (select max(cs.goat_score) from public.career_scores cs where cs.player_id = p.player_id) as best_score,
    (
      select f.status from public.friendships f
      where (f.requester_id = q.me and f.addressee_id = p.player_id)
         or (f.addressee_id = q.me and f.requester_id = p.player_id)
      limit 1
    ) as friend_status
  from public.profiles p, q
  where p.player_id <> q.me
    and char_length(q.raw) >= 2
    and (
      p.friend_code = q.code
      or lower(p.display_name) like '%' || lower(q.raw) || '%'
    )
  order by (p.friend_code = q.code) desc, best_score desc nulls last, p.display_name asc
  limit 20
)
select coalesce(jsonb_agg(to_jsonb(matches)), '[]'::jsonb) from matches;
$$;

-- ---------------------------------------------------------------------------
-- RPC: Friend requests & Friends Leaderboard
-- ---------------------------------------------------------------------------

create or replace function public.request_friend(
  p_requester_id text,
  p_target_id text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  req text := trim(coalesce(p_requester_id, ''));
  tgt text := trim(coalesce(p_target_id, ''));
  existing public.friendships%rowtype;
begin
  if req = '' or tgt = '' or req = tgt then
    return jsonb_build_object('ok', false, 'error', 'Invalid player');
  end if;

  select * into existing from public.friendships
  where (requester_id = req and addressee_id = tgt)
     or (requester_id = tgt and addressee_id = req)
  limit 1;

  if found then
    if existing.status = 'accepted' then
      return jsonb_build_object('ok', true, 'status', 'accepted');
    elsif existing.addressee_id = req then
      update public.friendships set status = 'accepted' where id = existing.id;
      return jsonb_build_object('ok', true, 'status', 'accepted');
    else
      return jsonb_build_object('ok', true, 'status', 'pending');
    end if;
  end if;

  insert into public.friendships (requester_id, addressee_id, status)
  values (req, tgt, 'pending');

  return jsonb_build_object('ok', true, 'status', 'pending');
end;
$$;

create or replace function public.respond_friend(
  p_player_id text,
  p_friendship_id uuid,
  p_accept boolean
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_accept then
    update public.friendships
      set status = 'accepted'
      where id = p_friendship_id and addressee_id = trim(p_player_id);
  else
    delete from public.friendships
      where id = p_friendship_id and (addressee_id = trim(p_player_id) or requester_id = trim(p_player_id));
  end if;
  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.remove_friend(
  p_player_id text,
  p_friend_id text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.friendships
  where (requester_id = trim(p_player_id) and addressee_id = trim(p_friend_id))
     or (addressee_id = trim(p_player_id) and requester_id = trim(p_friend_id));
  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.get_friends_bundle(
  p_player_id text,
  p_diff text default 'pro'
)
returns jsonb
language sql
security definer
set search_path = public
as $$
with me as (select trim(coalesce(p_player_id, '')) as id, case when p_diff = 'hof' then 'hof' else 'pro' end as d),
accepted_ids as (
  select case when f.requester_id = me.id then f.addressee_id else f.requester_id end as pid
  from public.friendships f, me
  where f.status = 'accepted' and (f.requester_id = me.id or f.addressee_id = me.id)
  union
  select me.id from me where me.id <> ''
),
board as (
  select
    row_number() over (order by lb.goat_score desc nulls last, p.display_name asc) as rank,
    p.player_id,
    p.display_name,
    p.friend_code,
    lb.goat_score,
    lb.build_name,
    lb.archetype,
    lb.tier,
    lb.rings,
    lb.mvps,
    lb.ppg,
    lb.peak_ovr,
    lb.seasons,
    coalesce(lb.avatar_look, p.avatar_look) as avatar_look
  from accepted_ids a
  join public.profiles p on p.player_id = a.pid
  cross join me
  left join public.leaderboard_best lb on lb.player_id = p.player_id and lb.diff = me.d
),
incoming as (
  select f.id, p.player_id, p.display_name, p.friend_code, p.avatar_look, f.created_at
  from public.friendships f
  join public.profiles p on p.player_id = f.requester_id
  cross join me
  where f.addressee_id = me.id and f.status = 'pending'
  order by f.created_at desc
),
outgoing as (
  select f.id, p.player_id, p.display_name, p.friend_code, p.avatar_look, f.created_at
  from public.friendships f
  join public.profiles p on p.player_id = f.addressee_id
  cross join me
  where f.requester_id = me.id and f.status = 'pending'
  order by f.created_at desc
)
select jsonb_build_object(
  'entries', coalesce((select jsonb_agg(to_jsonb(b) order by b.rank) from board b), '[]'::jsonb),
  'incoming', coalesce((select jsonb_agg(to_jsonb(i)) from incoming i), '[]'::jsonb),
  'outgoing', coalesce((select jsonb_agg(to_jsonb(o)) from outgoing o), '[]'::jsonb)
);
$$;

-- ---------------------------------------------------------------------------
-- RPC: Private Friend Leaderboards (Leagues)
-- ---------------------------------------------------------------------------

create or replace function public.create_private_board(
  p_owner_id text,
  p_name text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  owner text := trim(coalesce(p_owner_id, ''));
  bname text := left(trim(coalesce(p_name, '')), 32);
  code text;
  rec public.private_boards%rowtype;
  tries integer := 0;
begin
  if owner = '' or bname = '' then
    return jsonb_build_object('ok', false, 'error', 'Board name is required');
  end if;

  loop
    tries := tries + 1;
    code := public._gen_code(6);
    begin
      insert into public.private_boards (name, invite_code, owner_id)
      values (bname, code, owner)
      returning * into rec;
      exit;
    exception when unique_violation then
      if tries > 10 then raise; end if;
    end;
  end loop;

  insert into public.private_board_members (board_id, player_id)
  values (rec.id, owner)
  on conflict do nothing;

  return jsonb_build_object(
    'ok', true,
    'board', jsonb_build_object(
      'id', rec.id,
      'name', rec.name,
      'invite_code', rec.invite_code,
      'owner_id', rec.owner_id,
      'member_count', 1
    )
  );
end;
$$;

create or replace function public.join_private_board(
  p_player_id text,
  p_invite_code text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  pid text := trim(coalesce(p_player_id, ''));
  code text := upper(regexp_replace(trim(coalesce(p_invite_code, '')), '[^A-Za-z0-9]', '', 'g'));
  rec public.private_boards%rowtype;
begin
  if pid = '' or code = '' then
    return jsonb_build_object('ok', false, 'error', 'Enter an invite code');
  end if;

  select * into rec from public.private_boards where invite_code = code limit 1;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'No private leaderboard found with code ' || code);
  end if;

  insert into public.private_board_members (board_id, player_id)
  values (rec.id, pid)
  on conflict do nothing;

  return jsonb_build_object(
    'ok', true,
    'board', jsonb_build_object('id', rec.id, 'name', rec.name, 'invite_code', rec.invite_code, 'owner_id', rec.owner_id)
  );
end;
$$;

create or replace function public.add_friend_to_board(
  p_owner_id text,
  p_board_id uuid,
  p_friend_id text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  ok_member boolean;
begin
  select exists(
    select 1 from public.private_board_members
    where board_id = p_board_id and player_id = trim(p_owner_id)
  ) into ok_member;
  if not ok_member then
    return jsonb_build_object('ok', false, 'error', 'Not a member of this leaderboard');
  end if;
  insert into public.private_board_members (board_id, player_id)
  values (p_board_id, trim(p_friend_id))
  on conflict do nothing;
  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.leave_private_board(
  p_player_id text,
  p_board_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  rem integer;
begin
  delete from public.private_board_members
  where board_id = p_board_id and player_id = trim(p_player_id);

  select count(*) into rem from public.private_board_members where board_id = p_board_id;
  if rem = 0 then
    delete from public.private_boards where id = p_board_id;
  end if;
  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.get_private_boards(
  p_player_id text
)
returns jsonb
language sql
security definer
set search_path = public
as $$
select coalesce(jsonb_agg(jsonb_build_object(
  'id', b.id,
  'name', b.name,
  'invite_code', b.invite_code,
  'owner_id', b.owner_id,
  'member_count', (select count(*) from public.private_board_members m2 where m2.board_id = b.id),
  'created_at', b.created_at
) order by b.created_at desc), '[]'::jsonb)
from public.private_board_members m
join public.private_boards b on b.id = m.board_id
where m.player_id = trim(coalesce(p_player_id, ''));
$$;

create or replace function public.get_private_board_standings(
  p_board_id uuid,
  p_diff text default 'pro'
)
returns jsonb
language sql
security definer
set search_path = public
as $$
with d as (select case when p_diff = 'hof' then 'hof' else 'pro' end as diff),
rows as (
  select
    row_number() over (order by lb.goat_score desc nulls last, p.display_name asc) as rank,
    p.player_id,
    p.display_name,
    p.friend_code,
    lb.goat_score,
    lb.build_name,
    lb.archetype,
    lb.tier,
    lb.rings,
    lb.mvps,
    lb.ppg,
    lb.peak_ovr,
    lb.seasons,
    coalesce(lb.avatar_look, p.avatar_look) as avatar_look
  from public.private_board_members m
  join public.profiles p on p.player_id = m.player_id
  cross join d
  left join public.leaderboard_best lb on lb.player_id = p.player_id and lb.diff = d.diff
  where m.board_id = p_board_id
)
select coalesce(jsonb_agg(to_jsonb(rows) order by rows.rank), '[]'::jsonb) from rows;
$$;

-- Allow anon & authenticated Supabase API clients to invoke the RPCs
revoke all on function public._gen_code(integer) from public, anon, authenticated;
grant execute on function public.upsert_profile(text, text, jsonb) to anon, authenticated;
grant execute on function public.submit_career_score(text, text, text, integer, text, text, text, integer, integer, numeric, integer, integer, jsonb) to anon, authenticated;
grant execute on function public.get_global_leaderboard(text, integer, text) to anon, authenticated;
grant execute on function public.search_players(text, text) to anon, authenticated;
grant execute on function public.request_friend(text, text) to anon, authenticated;
grant execute on function public.respond_friend(text, uuid, boolean) to anon, authenticated;
grant execute on function public.remove_friend(text, text) to anon, authenticated;
grant execute on function public.get_friends_bundle(text, text) to anon, authenticated;
grant execute on function public.create_private_board(text, text) to anon, authenticated;
grant execute on function public.join_private_board(text, text) to anon, authenticated;
grant execute on function public.add_friend_to_board(text, uuid, text) to anon, authenticated;
grant execute on function public.leave_private_board(text, uuid) to anon, authenticated;
grant execute on function public.get_private_boards(text) to anon, authenticated;
grant execute on function public.get_private_board_standings(uuid, text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Phase 3A Migration: Profile Prestige Cosmetics, Ranked Starting 5 & Weekly Challenges
-- Idempotent additions (safe on both fresh installs and existing v1.0.4+ databases)
-- ---------------------------------------------------------------------------

alter table public.profiles
  add column if not exists equipped_frame text not null default 'hardwood',
  add column if not exists equipped_title text not null default '',
  add column if not exists equipped_cosmetics jsonb not null default '[]'::jsonb;

create or replace view public.leaderboard_best
with (security_invoker = true) as
select distinct on (cs.player_id, cs.diff)
  cs.id,
  cs.player_id,
  p.display_name,
  p.friend_code,
  cs.diff,
  cs.goat_score,
  cs.build_name,
  cs.archetype,
  cs.tier,
  cs.rings,
  cs.mvps,
  cs.ppg,
  cs.peak_ovr,
  cs.seasons,
  coalesce(cs.avatar_look, p.avatar_look) as avatar_look,
  cs.created_at,
  p.equipped_frame,
  p.equipped_title,
  p.equipped_cosmetics
from public.career_scores cs
join public.profiles p on p.player_id = cs.player_id
order by cs.player_id, cs.diff, cs.goat_score desc, cs.created_at asc;

revoke all on public.leaderboard_best from anon, authenticated;

create or replace function public.save_profile_cosmetics(
  p_player_id text,
  p_frame text default 'hardwood',
  p_title text default '',
  p_cosmetics jsonb default '[]'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  pid text := trim(coalesce(p_player_id, ''));
  clean_frame text := left(coalesce(nullif(trim(p_frame), ''), 'hardwood'), 32);
  clean_title text := left(trim(coalesce(p_title, '')), 32);
  clean_cos jsonb := case when jsonb_typeof(p_cosmetics) = 'array' then p_cosmetics else '[]'::jsonb end;
begin
  if pid = '' then
    return jsonb_build_object('ok', false, 'error', 'player_id required');
  end if;
  update public.profiles
    set equipped_frame = clean_frame,
        equipped_title = clean_title,
        equipped_cosmetics = clean_cos,
        updated_at = now()
    where player_id = pid;
  return jsonb_build_object('ok', true, 'frame', clean_frame, 'title', clean_title, 'cosmetics', clean_cos);
end;
$$;

create or replace function public.get_global_leaderboard(
  p_diff text default 'pro',
  p_limit integer default 50,
  p_player_id text default null
)
returns jsonb
language sql
security definer
set search_path = public
as $$
with ranked as (
  select
    row_number() over (order by goat_score desc, created_at asc) as rank,
    player_id,
    display_name,
    friend_code,
    diff,
    goat_score,
    build_name,
    archetype,
    tier,
    rings,
    mvps,
    ppg,
    peak_ovr,
    seasons,
    avatar_look,
    equipped_frame,
    equipped_title,
    equipped_cosmetics,
    created_at
  from public.leaderboard_best
  where diff = case when p_diff = 'hof' then 'hof' else 'pro' end
)
select jsonb_build_object(
  'entries', coalesce((
    select jsonb_agg(to_jsonb(r) order by r.rank)
    from (select * from ranked order by rank limit greatest(1, least(100, coalesce(p_limit, 50)))) r
  ), '[]'::jsonb),
  'me', (
    select to_jsonb(r) from ranked r where r.player_id = trim(coalesce(p_player_id, '')) limit 1
  ),
  'total', (select count(*) from ranked)
);
$$;

create or replace function public.get_friends_bundle(
  p_player_id text,
  p_diff text default 'pro'
)
returns jsonb
language sql
security definer
set search_path = public
as $$
with me as (select trim(coalesce(p_player_id, '')) as id, case when p_diff = 'hof' then 'hof' else 'pro' end as d),
accepted_ids as (
  select case when f.requester_id = me.id then f.addressee_id else f.requester_id end as pid
  from public.friendships f, me
  where f.status = 'accepted' and (f.requester_id = me.id or f.addressee_id = me.id)
  union
  select me.id from me where me.id <> ''
),
board as (
  select
    row_number() over (order by lb.goat_score desc nulls last, p.display_name asc) as rank,
    p.player_id,
    p.display_name,
    p.friend_code,
    lb.goat_score,
    lb.build_name,
    lb.archetype,
    lb.tier,
    lb.rings,
    lb.mvps,
    lb.ppg,
    lb.peak_ovr,
    lb.seasons,
    coalesce(lb.avatar_look, p.avatar_look) as avatar_look,
    p.equipped_frame,
    p.equipped_title,
    p.equipped_cosmetics
  from accepted_ids a
  join public.profiles p on p.player_id = a.pid
  cross join me
  left join public.leaderboard_best lb on lb.player_id = p.player_id and lb.diff = me.d
),
incoming as (
  select f.id, p.player_id, p.display_name, p.friend_code, p.avatar_look, f.created_at
  from public.friendships f
  join public.profiles p on p.player_id = f.requester_id
  cross join me
  where f.addressee_id = me.id and f.status = 'pending'
  order by f.created_at desc
),
outgoing as (
  select f.id, p.player_id, p.display_name, p.friend_code, p.avatar_look, f.created_at
  from public.friendships f
  join public.profiles p on p.player_id = f.addressee_id
  cross join me
  where f.requester_id = me.id and f.status = 'pending'
  order by f.created_at desc
)
select jsonb_build_object(
  'entries', coalesce((select jsonb_agg(to_jsonb(b) order by b.rank) from board b), '[]'::jsonb),
  'incoming', coalesce((select jsonb_agg(to_jsonb(i)) from incoming i), '[]'::jsonb),
  'outgoing', coalesce((select jsonb_agg(to_jsonb(o)) from outgoing o), '[]'::jsonb)
);
$$;

create or replace function public.get_private_board_standings(
  p_board_id uuid,
  p_diff text default 'pro'
)
returns jsonb
language sql
security definer
set search_path = public
as $$
with d as (select case when p_diff = 'hof' then 'hof' else 'pro' end as diff),
rows as (
  select
    row_number() over (order by lb.goat_score desc nulls last, p.display_name asc) as rank,
    p.player_id,
    p.display_name,
    p.friend_code,
    lb.goat_score,
    lb.build_name,
    lb.archetype,
    lb.tier,
    lb.rings,
    lb.mvps,
    lb.ppg,
    lb.peak_ovr,
    lb.seasons,
    coalesce(lb.avatar_look, p.avatar_look) as avatar_look,
    p.equipped_frame,
    p.equipped_title,
    p.equipped_cosmetics
  from public.private_board_members m
  join public.profiles p on p.player_id = m.player_id
  cross join d
  left join public.leaderboard_best lb on lb.player_id = p.player_id and lb.diff = d.diff
  where m.board_id = p_board_id
)
select coalesce(jsonb_agg(to_jsonb(rows) order by rows.rank), '[]'::jsonb) from rows;
$$;

-- ---------------------------------------------------------------------------
-- Ranked Starting 5 Tables & RPCs (challenger-only MMR updates; defenders never lose MMR offline)
-- ---------------------------------------------------------------------------

create table if not exists public.ranked_squads (
  player_id text primary key references public.profiles(player_id) on delete cascade,
  revision integer not null default 1,
  squad jsonb not null,
  team_ovr integer not null default 85 check (team_ovr between 40 and 99),
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

create index if not exists idx_ranked_squads_active
  on public.ranked_squads (active, updated_at desc);

create table if not exists public.ranked_ratings (
  season_id date not null,
  player_id text not null references public.profiles(player_id) on delete cascade,
  mmr integer not null default 1000 check (mmr between 100 and 3500),
  peak_mmr integer not null default 1000 check (peak_mmr between 100 and 3500),
  wins integer not null default 0 check (wins >= 0),
  losses integer not null default 0 check (losses >= 0),
  human_games integer not null default 0 check (human_games >= 0),
  last_match_at timestamptz,
  primary key (season_id, player_id)
);

create index if not exists idx_ranked_ratings_ladder
  on public.ranked_ratings (season_id, mmr desc, human_games desc, player_id);

create table if not exists public.ranked_matches (
  id uuid primary key default gen_random_uuid(),
  season_id date not null,
  challenger_id text not null references public.profiles(player_id) on delete cascade,
  opponent_id text references public.profiles(player_id) on delete set null,
  bot_id text,
  challenger_won boolean not null,
  wins_a integer not null check (wins_a between 0 and 4),
  wins_b integer not null check (wins_b between 0 and 4),
  mmr_before integer not null check (mmr_before between 100 and 3500),
  mmr_delta integer not null check (mmr_delta between -60 and 60),
  summary jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  check ((opponent_id is not null and bot_id is null) or (opponent_id is null and bot_id is not null))
);

create index if not exists idx_ranked_matches_challenger
  on public.ranked_matches (challenger_id, created_at desc);

create index if not exists idx_ranked_matches_opponent
  on public.ranked_matches (opponent_id, created_at desc);

alter table public.ranked_squads enable row level security;
alter table public.ranked_ratings enable row level security;
alter table public.ranked_matches enable row level security;

create or replace function public.save_ranked_squad(
  p_player_id text,
  p_squad jsonb,
  p_team_ovr integer default 85
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  pid text := trim(coalesce(p_player_id, ''));
  rev integer;
begin
  if pid = '' then
    return jsonb_build_object('ok', false, 'error', 'player_id required');
  end if;
  if jsonb_typeof(p_squad) <> 'array' or jsonb_array_length(p_squad) <> 5 then
    return jsonb_build_object('ok', false, 'error', 'squad must be a 5-card array');
  end if;

  insert into public.ranked_squads (player_id, revision, squad, team_ovr, active, updated_at)
  values (pid, 1, p_squad, greatest(40, least(99, coalesce(p_team_ovr, 85))), true, now())
  on conflict (player_id) do update
    set revision = public.ranked_squads.revision + 1,
        squad = excluded.squad,
        team_ovr = excluded.team_ovr,
        active = true,
        updated_at = now()
  returning revision into rev;

  return jsonb_build_object('ok', true, 'revision', rev);
end;
$$;

create or replace function public.find_ranked_opponent(
  p_player_id text,
  p_season_id date,
  p_mmr integer default 1000,
  p_exclude_ids text[] default '{}'
)
returns jsonb
language sql
security definer
set search_path = public
as $$
with me as (
  select trim(coalesce(p_player_id, '')) as pid,
         greatest(100, least(3500, coalesce(p_mmr, 1000))) as mmr,
         coalesce(p_exclude_ids, '{}'::text[]) as excl
),
candidates as (
  select
    s.player_id,
    p.display_name,
    p.friend_code,
    p.equipped_frame,
    p.equipped_title,
    p.equipped_cosmetics,
    s.squad,
    s.team_ovr,
    coalesce(r.mmr, 1000) as mmr,
    s.updated_at,
    case
      when abs(coalesce(r.mmr, 1000) - me.mmr) <= 75 and s.updated_at >= now() - interval '7 days' then 1
      when abs(coalesce(r.mmr, 1000) - me.mmr) <= 150 and s.updated_at >= now() - interval '14 days' then 2
      when abs(coalesce(r.mmr, 1000) - me.mmr) <= 250 and s.updated_at >= now() - interval '21 days' then 3
      else 4
    end as tier
  from public.ranked_squads s
  join public.profiles p on p.player_id = s.player_id
  left join public.ranked_ratings r on r.player_id = s.player_id and r.season_id = p_season_id
  cross join me
  where s.active = true
    and s.player_id <> me.pid
    and not (s.player_id = any(me.excl))
    and s.updated_at >= now() - interval '21 days'
    and abs(coalesce(r.mmr, 1000) - me.mmr) <= 250
),
picked as (
  select * from candidates
  order by tier asc, abs(mmr - (select mmr from me)) asc, updated_at desc
  limit 1
)
select case
  when exists(select 1 from picked) then
    jsonb_build_object('found', true, 'opponent', (select to_jsonb(picked) from picked limit 1))
  else
    jsonb_build_object('found', false, 'opponent', null)
end;
$$;

create or replace function public.submit_ranked_match(
  p_player_id text,
  p_season_id date,
  p_opponent_id text default null,
  p_bot_id text default null,
  p_challenger_won boolean default false,
  p_wins_a integer default 0,
  p_wins_b integer default 0,
  p_mmr_delta integer default 0,
  p_summary jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  pid text := trim(coalesce(p_player_id, ''));
  opp text := nullif(trim(coalesce(p_opponent_id, '')), '');
  bot text := nullif(trim(coalesce(p_bot_id, '')), '');
  wa integer := greatest(0, least(4, coalesce(p_wins_a, 0)));
  wb integer := greatest(0, least(4, coalesce(p_wins_b, 0)));
  delta integer := greatest(-60, least(60, coalesce(p_mmr_delta, 0)));
  cur_mmr integer := 1000;
  new_mmr integer;
  mid uuid;
begin
  if pid = '' then
    return jsonb_build_object('ok', false, 'error', 'player_id required');
  end if;
  if (opp is null and bot is null) or (opp is not null and bot is not null) then
    return jsonb_build_object('ok', false, 'error', 'specify exactly one of opponent_id or bot_id');
  end if;

  insert into public.ranked_ratings (season_id, player_id, mmr, peak_mmr)
  values (p_season_id, pid, 1000, 1000)
  on conflict (season_id, player_id) do nothing;

  select mmr into cur_mmr from public.ranked_ratings
  where season_id = p_season_id and player_id = pid
  for update;

  -- Enforce AI 1150 MMR ceiling server-side
  if bot is not null and delta > 0 then
    if cur_mmr >= 1150 then delta := 0;
    else delta := least(delta, 1150 - cur_mmr);
    end if;
  end if;

  new_mmr := greatest(100, least(3500, cur_mmr + delta));

  -- Challenger-only MMR update (defender never loses MMR while offline)
  update public.ranked_ratings
    set mmr = new_mmr,
        peak_mmr = greatest(peak_mmr, new_mmr),
        wins = wins + case when p_challenger_won then 1 else 0 end,
        losses = losses + case when p_challenger_won then 0 else 1 end,
        human_games = human_games + case when opp is not null then 1 else 0 end,
        last_match_at = now()
    where season_id = p_season_id and player_id = pid;

  insert into public.ranked_matches (
    season_id, challenger_id, opponent_id, bot_id,
    challenger_won, wins_a, wins_b, mmr_before, mmr_delta, summary
  ) values (
    p_season_id, pid, opp, bot,
    p_challenger_won, wa, wb, cur_mmr, new_mmr - cur_mmr, coalesce(p_summary, '{}'::jsonb)
  ) returning id into mid;

  return jsonb_build_object('ok', true, 'match_id', mid, 'mmr', new_mmr, 'delta', new_mmr - cur_mmr);
end;
$$;

create or replace function public.get_ranked_leaderboard(
  p_season_id date,
  p_limit integer default 50,
  p_player_id text default null
)
returns jsonb
language sql
security definer
set search_path = public
as $$
with ranked as (
  select
    row_number() over (order by r.mmr desc, r.human_games desc, r.player_id asc) as rank,
    r.player_id,
    p.display_name,
    p.friend_code,
    p.avatar_look,
    p.equipped_frame,
    p.equipped_title,
    p.equipped_cosmetics,
    r.mmr,
    r.peak_mmr,
    r.wins,
    r.losses,
    r.human_games,
    s.team_ovr
  from public.ranked_ratings r
  join public.profiles p on p.player_id = r.player_id
  left join public.ranked_squads s on s.player_id = r.player_id
  where r.season_id = p_season_id
)
select jsonb_build_object(
  'entries', coalesce((
    select jsonb_agg(to_jsonb(r) order by r.rank)
    from (select * from ranked order by rank limit greatest(1, least(100, coalesce(p_limit, 50)))) r
  ), '[]'::jsonb),
  'me', (
    select to_jsonb(r) from ranked r where r.player_id = trim(coalesce(p_player_id, '')) limit 1
  ),
  'total', (select count(*) from ranked)
);
$$;

create or replace function public.get_ranked_defense_log(
  p_player_id text,
  p_limit integer default 20
)
returns jsonb
language sql
security definer
set search_path = public
as $$
select coalesce(jsonb_agg(to_jsonb(d) order by d.created_at desc), '[]'::jsonb)
from (
  select
    m.id,
    m.season_id,
    m.challenger_id,
    p.display_name as challenger_name,
    p.equipped_frame as challenger_frame,
    m.challenger_won,
    not m.challenger_won as defense_won,
    m.wins_a,
    m.wins_b,
    m.summary,
    m.created_at
  from public.ranked_matches m
  join public.profiles p on p.player_id = m.challenger_id
  where m.opponent_id = trim(coalesce(p_player_id, ''))
  order by m.created_at desc
  limit greatest(1, least(50, coalesce(p_limit, 20)))
) d;
$$;

-- ---------------------------------------------------------------------------
-- Weekly Featured Challenges Table & RPCs
-- ---------------------------------------------------------------------------

create table if not exists public.weekly_entries (
  week_id text not null,
  challenge_id text not null,
  player_id text not null references public.profiles(player_id) on delete cascade,
  best_score integer not null check (best_score >= 0 and best_score <= 50000),
  attempts integer not null default 1 check (attempts between 1 and 3),
  medal text not null default '',
  build_name text not null default '',
  archetype text not null default '',
  avatar_look jsonb,
  submitted_at timestamptz not null default now(),
  primary key (week_id, player_id)
);

create index if not exists idx_weekly_entries_rank
  on public.weekly_entries (week_id, best_score desc, attempts asc, submitted_at asc);

alter table public.weekly_entries enable row level security;

create or replace function public.submit_weekly_entry(
  p_player_id text,
  p_display_name text,
  p_week_id text,
  p_challenge_id text,
  p_score integer,
  p_medal text default '',
  p_build_name text default '',
  p_archetype text default '',
  p_avatar_look jsonb default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  pid text := trim(coalesce(p_player_id, ''));
  wid text := left(trim(coalesce(p_week_id, '')), 16);
  cid text := left(trim(coalesce(p_challenge_id, '')), 32);
  sc integer := greatest(0, least(50000, coalesce(p_score, 0)));
  existing public.weekly_entries%rowtype;
  my_rank integer;
  total_n integer;
begin
  if pid = '' or wid = '' or cid = '' then
    return jsonb_build_object('ok', false, 'error', 'player_id, week_id and challenge_id required');
  end if;

  perform public.upsert_profile(pid, p_display_name, p_avatar_look);

  select * into existing from public.weekly_entries where week_id = wid and player_id = pid for update;
  if found then
    if existing.attempts >= 3 then
      return jsonb_build_object('ok', false, 'error', 'Maximum 3 weekly attempts already submitted', 'best_score', existing.best_score, 'attempts', existing.attempts);
    end if;
    update public.weekly_entries
      set attempts = existing.attempts + 1,
          best_score = greatest(existing.best_score, sc),
          medal = case when sc >= existing.best_score then left(coalesce(p_medal, ''), 24) else existing.medal end,
          build_name = case when sc >= existing.best_score then left(coalesce(p_build_name, ''), 40) else existing.build_name end,
          archetype = case when sc >= existing.best_score then left(coalesce(p_archetype, ''), 40) else existing.archetype end,
          avatar_look = case when sc >= existing.best_score then coalesce(p_avatar_look, existing.avatar_look) else existing.avatar_look end,
          submitted_at = case when sc > existing.best_score then now() else existing.submitted_at end
      where week_id = wid and player_id = pid;
  else
    insert into public.weekly_entries (week_id, challenge_id, player_id, best_score, attempts, medal, build_name, archetype, avatar_look)
    values (wid, cid, pid, sc, 1, left(coalesce(p_medal, ''), 24), left(coalesce(p_build_name, ''), 40), left(coalesce(p_archetype, ''), 40), p_avatar_look);
  end if;

  select count(*) into total_n from public.weekly_entries where week_id = wid;
  select rk into my_rank from (
    select player_id, row_number() over (order by best_score desc, attempts asc, submitted_at asc) as rk
    from public.weekly_entries where week_id = wid
  ) r where player_id = pid;

  return jsonb_build_object('ok', true, 'rank', my_rank, 'total', total_n);
end;
$$;

create or replace function public.get_weekly_leaderboard(
  p_week_id text,
  p_limit integer default 50,
  p_player_id text default null
)
returns jsonb
language sql
security definer
set search_path = public
as $$
with ranked as (
  select
    row_number() over (order by e.best_score desc, e.attempts asc, e.submitted_at asc) as rank,
    e.player_id,
    p.display_name,
    p.friend_code,
    p.equipped_frame,
    p.equipped_title,
    p.equipped_cosmetics,
    e.challenge_id,
    e.best_score,
    e.attempts,
    e.medal,
    e.build_name,
    e.archetype,
    coalesce(e.avatar_look, p.avatar_look) as avatar_look,
    e.submitted_at
  from public.weekly_entries e
  join public.profiles p on p.player_id = e.player_id
  where e.week_id = trim(coalesce(p_week_id, ''))
)
select jsonb_build_object(
  'entries', coalesce((
    select jsonb_agg(to_jsonb(r) order by r.rank)
    from (select * from ranked order by rank limit greatest(1, least(100, coalesce(p_limit, 50)))) r
  ), '[]'::jsonb),
  'me', (
    select to_jsonb(r) from ranked r where r.player_id = trim(coalesce(p_player_id, '')) limit 1
  ),
  'total', (select count(*) from ranked)
);
$$;

grant execute on function public.save_profile_cosmetics(text, text, text, jsonb) to anon, authenticated;
grant execute on function public.save_ranked_squad(text, jsonb, integer) to anon, authenticated;
grant execute on function public.find_ranked_opponent(text, date, integer, text[]) to anon, authenticated;
grant execute on function public.submit_ranked_match(text, date, text, text, boolean, integer, integer, integer, jsonb) to anon, authenticated;
grant execute on function public.get_ranked_leaderboard(date, integer, text) to anon, authenticated;
grant execute on function public.get_ranked_defense_log(text, integer) to anon, authenticated;
grant execute on function public.submit_weekly_entry(text, text, text, text, integer, text, text, text, jsonb) to anon, authenticated;
grant execute on function public.get_weekly_leaderboard(text, integer, text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- v1.2.0 Migration: GOAT Difficulty Leaderboards & Ranked Engine v2 Metadata
-- Idempotent additions (safe on both existing live databases and fresh installs)
-- ---------------------------------------------------------------------------

-- 1. Expand career_scores difficulty constraint to include 'goat'
alter table public.career_scores
  drop constraint if exists career_scores_diff_check;

alter table public.career_scores
  add constraint career_scores_diff_check check (diff in ('pro', 'hof', 'goat'));

create or replace function public.submit_career_score(
  p_player_id text,
  p_display_name text,
  p_diff text,
  p_goat_score integer,
  p_build_name text,
  p_archetype text default '',
  p_tier text default '',
  p_rings integer default 0,
  p_mvps integer default 0,
  p_ppg numeric default 0,
  p_peak_ovr integer default 70,
  p_seasons integer default 1,
  p_avatar_look jsonb default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  prof jsonb;
  best_rank integer;
begin
  if p_diff not in ('pro', 'hof', 'goat') then
    raise exception 'diff must be pro, hof, or goat';
  end if;

  prof := public.upsert_profile(p_player_id, p_display_name, p_avatar_look);

  insert into public.career_scores (
    player_id, diff, goat_score, build_name, archetype, tier,
    rings, mvps, ppg, peak_ovr, seasons, avatar_look
  ) values (
    trim(p_player_id),
    p_diff,
    greatest(0, least(2500, coalesce(p_goat_score, 0))),
    left(coalesce(nullif(trim(p_build_name), ''), 'Prospect'), 40),
    left(coalesce(p_archetype, ''), 40),
    left(coalesce(p_tier, ''), 32),
    greatest(0, least(30, coalesce(p_rings, 0))),
    greatest(0, least(30, coalesce(p_mvps, 0))),
    greatest(0, least(100, round(coalesce(p_ppg, 0)::numeric, 1))),
    greatest(35, least(99, coalesce(p_peak_ovr, 70))),
    greatest(1, least(35, coalesce(p_seasons, 1))),
    p_avatar_look
  );

  select rk into best_rank from (
    select player_id, rank() over (order by goat_score desc, created_at asc) as rk
    from public.leaderboard_best
    where diff = p_diff
  ) ranked
  where player_id = trim(p_player_id);

  return jsonb_build_object(
    'ok', true,
    'rank', best_rank,
    'profile', prof
  );
end;
$$;

create or replace function public.get_global_leaderboard(
  p_diff text default 'pro',
  p_limit integer default 50,
  p_player_id text default null
)
returns jsonb
language sql
security definer
set search_path = public
as $$
with ranked as (
  select
    row_number() over (order by goat_score desc, created_at asc) as rank,
    player_id,
    display_name,
    friend_code,
    diff,
    goat_score,
    build_name,
    archetype,
    tier,
    rings,
    mvps,
    ppg,
    peak_ovr,
    seasons,
    avatar_look,
    equipped_frame,
    equipped_title,
    equipped_cosmetics,
    created_at
  from public.leaderboard_best
  where diff = case when p_diff in ('pro', 'hof', 'goat') then p_diff else 'pro' end
)
select jsonb_build_object(
  'entries', coalesce((
    select jsonb_agg(to_jsonb(r) order by r.rank)
    from (select * from ranked order by rank limit greatest(1, least(100, coalesce(p_limit, 50)))) r
  ), '[]'::jsonb),
  'me', (
    select to_jsonb(r) from ranked r where r.player_id = trim(coalesce(p_player_id, '')) limit 1
  ),
  'total', (select count(*) from ranked)
);
$$;

create or replace function public.get_friends_bundle(
  p_player_id text,
  p_diff text default 'pro'
)
returns jsonb
language sql
security definer
set search_path = public
as $$
with me as (
  select trim(coalesce(p_player_id, '')) as id,
         case when p_diff in ('pro', 'hof', 'goat') then p_diff else 'pro' end as d
),
accepted_ids as (
  select case when f.requester_id = me.id then f.addressee_id else f.requester_id end as pid
  from public.friendships f, me
  where f.status = 'accepted' and (f.requester_id = me.id or f.addressee_id = me.id)
  union
  select me.id from me where me.id <> ''
),
board as (
  select
    row_number() over (order by lb.goat_score desc nulls last, p.display_name asc) as rank,
    p.player_id,
    p.display_name,
    p.friend_code,
    lb.goat_score,
    lb.build_name,
    lb.archetype,
    lb.tier,
    lb.rings,
    lb.mvps,
    lb.ppg,
    lb.peak_ovr,
    lb.seasons,
    coalesce(lb.avatar_look, p.avatar_look) as avatar_look,
    p.equipped_frame,
    p.equipped_title,
    p.equipped_cosmetics
  from accepted_ids a
  join public.profiles p on p.player_id = a.pid
  cross join me
  left join public.leaderboard_best lb on lb.player_id = p.player_id and lb.diff = me.d
),
incoming as (
  select f.id, p.player_id, p.display_name, p.friend_code, p.avatar_look, f.created_at
  from public.friendships f
  join public.profiles p on p.player_id = f.requester_id
  cross join me
  where f.addressee_id = me.id and f.status = 'pending'
  order by f.created_at desc
),
outgoing as (
  select f.id, p.player_id, p.display_name, p.friend_code, p.avatar_look, f.created_at
  from public.friendships f
  join public.profiles p on p.player_id = f.addressee_id
  cross join me
  where f.requester_id = me.id and f.status = 'pending'
  order by f.created_at desc
)
select jsonb_build_object(
  'entries', coalesce((select jsonb_agg(to_jsonb(b) order by b.rank) from board b), '[]'::jsonb),
  'incoming', coalesce((select jsonb_agg(to_jsonb(i)) from incoming i), '[]'::jsonb),
  'outgoing', coalesce((select jsonb_agg(to_jsonb(o)) from outgoing o), '[]'::jsonb)
);
$$;

create or replace function public.get_private_board_standings(
  p_board_id uuid,
  p_diff text default 'pro'
)
returns jsonb
language sql
security definer
set search_path = public
as $$
with d as (select case when p_diff in ('pro', 'hof', 'goat') then p_diff else 'pro' end as diff),
rows as (
  select
    row_number() over (order by lb.goat_score desc nulls last, p.display_name asc) as rank,
    p.player_id,
    p.display_name,
    p.friend_code,
    lb.goat_score,
    lb.build_name,
    lb.archetype,
    lb.tier,
    lb.rings,
    lb.mvps,
    lb.ppg,
    lb.peak_ovr,
    lb.seasons,
    coalesce(lb.avatar_look, p.avatar_look) as avatar_look,
    p.equipped_frame,
    p.equipped_title,
    p.equipped_cosmetics
  from public.private_board_members m
  join public.profiles p on p.player_id = m.player_id
  cross join d
  left join public.leaderboard_best lb on lb.player_id = p.player_id and lb.diff = d.diff
  where m.board_id = p_board_id
)
select coalesce(jsonb_agg(to_jsonb(rows) order by rows.rank), '[]'::jsonb) from rows;
$$;

-- 2. Ranked Engine v2 metadata on ranked_squads & ranked_matches
alter table public.ranked_squads
  add column if not exists engine_version integer not null default 2,
  add column if not exists style_id text not null default 'hybrid',
  add column if not exists chemistry integer not null default 0;

alter table public.ranked_matches
  add column if not exists engine_version integer not null default 2,
  add column if not exists match_seed text,
  add column if not exists chem_a integer not null default 0,
  add column if not exists chem_b integer not null default 0,
  add column if not exists result_digest text;

-- Drop older parameter-count overloads cleanly so PostgREST RPC dispatch stays unambiguous
drop function if exists public.save_ranked_squad(text, jsonb, integer);
drop function if exists public.find_ranked_opponent(text, date, integer, text[]);
drop function if exists public.submit_ranked_match(text, date, text, text, boolean, integer, integer, integer, jsonb);

create or replace function public.save_ranked_squad(
  p_player_id text,
  p_squad jsonb,
  p_team_ovr integer default 85,
  p_engine_version integer default 2,
  p_style_id text default 'hybrid',
  p_chemistry integer default 0
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  pid text := trim(coalesce(p_player_id, ''));
  clean_style text := left(coalesce(nullif(trim(p_style_id), ''), 'hybrid'), 24);
  clean_chem integer := greatest(-10, least(10, coalesce(p_chemistry, 0)));
  clean_ev integer := greatest(1, least(99, coalesce(p_engine_version, 2)));
  rev integer;
begin
  if pid = '' then
    return jsonb_build_object('ok', false, 'error', 'player_id required');
  end if;
  if jsonb_typeof(p_squad) <> 'array' or jsonb_array_length(p_squad) <> 5 then
    return jsonb_build_object('ok', false, 'error', 'squad must be a 5-card array');
  end if;

  insert into public.ranked_squads (
    player_id, revision, squad, team_ovr, active, engine_version, style_id, chemistry, updated_at
  )
  values (
    pid, 1, p_squad, greatest(40, least(99, coalesce(p_team_ovr, 85))), true,
    clean_ev, clean_style, clean_chem, now()
  )
  on conflict (player_id) do update
    set revision = public.ranked_squads.revision + 1,
        squad = excluded.squad,
        team_ovr = excluded.team_ovr,
        active = true,
        engine_version = excluded.engine_version,
        style_id = excluded.style_id,
        chemistry = excluded.chemistry,
        updated_at = now()
  returning revision into rev;

  return jsonb_build_object('ok', true, 'revision', rev, 'engine_version', clean_ev, 'style_id', clean_style, 'chemistry', clean_chem);
end;
$$;

create or replace function public.find_ranked_opponent(
  p_player_id text,
  p_season_id date,
  p_mmr integer default 1000,
  p_exclude_ids text[] default '{}',
  p_team_ovr integer default null,
  p_engine_version integer default 2
)
returns jsonb
language sql
security definer
set search_path = public
as $$
with me as (
  select trim(coalesce(p_player_id, '')) as pid,
         greatest(100, least(3500, coalesce(p_mmr, 1000))) as mmr,
         coalesce(p_exclude_ids, '{}'::text[]) as excl,
         p_team_ovr as ovr,
         coalesce(p_engine_version, 2) as ev
),
candidates as (
  select
    s.player_id,
    p.display_name,
    p.friend_code,
    p.equipped_frame,
    p.equipped_title,
    p.equipped_cosmetics,
    s.squad,
    s.team_ovr,
    s.engine_version,
    s.style_id,
    s.chemistry,
    coalesce(r.mmr, 1000) as mmr,
    s.updated_at,
    case when s.engine_version = me.ev then 0 else 1 end as ev_tier,
    case
      when abs(coalesce(r.mmr, 1000) - me.mmr) <= 75 and s.updated_at >= now() - interval '7 days' then 1
      when abs(coalesce(r.mmr, 1000) - me.mmr) <= 150 and s.updated_at >= now() - interval '14 days' then 2
      when abs(coalesce(r.mmr, 1000) - me.mmr) <= 250 and s.updated_at >= now() - interval '21 days' then 3
      else 4
    end as tier,
    case when me.ovr is not null then abs(s.team_ovr - me.ovr) else 0 end as ovr_gap
  from public.ranked_squads s
  join public.profiles p on p.player_id = s.player_id
  left join public.ranked_ratings r on r.player_id = s.player_id and r.season_id = p_season_id
  cross join me
  where s.active = true
    and s.player_id <> me.pid
    and not (s.player_id = any(me.excl))
    and s.updated_at >= now() - interval '21 days'
    and abs(coalesce(r.mmr, 1000) - me.mmr) <= 250
),
picked as (
  select * from candidates
  order by ev_tier asc, tier asc, ovr_gap asc, abs(mmr - (select mmr from me)) asc, updated_at desc
  limit 1
)
select case
  when exists(select 1 from picked) then
    jsonb_build_object('found', true, 'opponent', (select to_jsonb(picked) from picked limit 1))
  else
    jsonb_build_object('found', false, 'opponent', null)
end;
$$;

create or replace function public.submit_ranked_match(
  p_player_id text,
  p_season_id date,
  p_opponent_id text default null,
  p_bot_id text default null,
  p_challenger_won boolean default false,
  p_wins_a integer default 0,
  p_wins_b integer default 0,
  p_mmr_delta integer default 0,
  p_summary jsonb default '{}'::jsonb,
  p_engine_version integer default 2,
  p_match_seed text default null,
  p_chem_a integer default 0,
  p_chem_b integer default 0,
  p_result_digest text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  pid text := trim(coalesce(p_player_id, ''));
  opp text := nullif(trim(coalesce(p_opponent_id, '')), '');
  bot text := nullif(trim(coalesce(p_bot_id, '')), '');
  wa integer := greatest(0, least(4, coalesce(p_wins_a, 0)));
  wb integer := greatest(0, least(4, coalesce(p_wins_b, 0)));
  delta integer := greatest(-60, least(60, coalesce(p_mmr_delta, 0)));
  clean_ev integer := greatest(1, least(99, coalesce(p_engine_version, 2)));
  clean_ca integer := greatest(-10, least(10, coalesce(p_chem_a, 0)));
  clean_cb integer := greatest(-10, least(10, coalesce(p_chem_b, 0)));
  cur_mmr integer := 1000;
  new_mmr integer;
  mid uuid;
begin
  if pid = '' then
    return jsonb_build_object('ok', false, 'error', 'player_id required');
  end if;
  if (opp is null and bot is null) or (opp is not null and bot is not null) then
    return jsonb_build_object('ok', false, 'error', 'specify exactly one of opponent_id or bot_id');
  end if;

  insert into public.ranked_ratings (season_id, player_id, mmr, peak_mmr)
  values (p_season_id, pid, 1000, 1000)
  on conflict (season_id, player_id) do nothing;

  select mmr into cur_mmr from public.ranked_ratings
  where season_id = p_season_id and player_id = pid
  for update;

  -- Enforce AI 1150 MMR ceiling server-side
  if bot is not null and delta > 0 then
    if cur_mmr >= 1150 then delta := 0;
    else delta := least(delta, 1150 - cur_mmr);
    end if;
  end if;

  new_mmr := greatest(100, least(3500, cur_mmr + delta));

  -- Challenger-only MMR update (defender never loses MMR while offline)
  update public.ranked_ratings
    set mmr = new_mmr,
        peak_mmr = greatest(peak_mmr, new_mmr),
        wins = wins + case when p_challenger_won then 1 else 0 end,
        losses = losses + case when p_challenger_won then 0 else 1 end,
        human_games = human_games + case when opp is not null then 1 else 0 end,
        last_match_at = now()
    where season_id = p_season_id and player_id = pid;

  insert into public.ranked_matches (
    season_id, challenger_id, opponent_id, bot_id,
    challenger_won, wins_a, wins_b, mmr_before, mmr_delta, summary,
    engine_version, match_seed, chem_a, chem_b, result_digest
  ) values (
    p_season_id, pid, opp, bot,
    p_challenger_won, wa, wb, cur_mmr, new_mmr - cur_mmr, coalesce(p_summary, '{}'::jsonb),
    clean_ev, left(coalesce(p_match_seed, ''), 64), clean_ca, clean_cb, left(coalesce(p_result_digest, ''), 64)
  ) returning id into mid;

  return jsonb_build_object('ok', true, 'match_id', mid, 'mmr', new_mmr, 'delta', new_mmr - cur_mmr, 'engine_version', clean_ev);
end;
$$;

grant execute on function public.save_ranked_squad(text, jsonb, integer, integer, text, integer) to anon, authenticated;
grant execute on function public.find_ranked_opponent(text, date, integer, text[], integer, integer) to anon, authenticated;
grant execute on function public.submit_ranked_match(text, date, text, text, boolean, integer, integer, integer, jsonb, integer, text, integer, integer, text) to anon, authenticated;

-- ============================================================================
-- v1.2.1 Defense Cooldown Shield Migration (idempotent)
-- Adds ranked_squads.defense_shield_until (4h after defense loss, 30m breather
-- after defense win; skips seed_test_% squads), filters shielded opponents in
-- find_ranked_opponent, sets cooldown in submit_ranked_match, and exposes
-- get_ranked_defense_status(p_player_id).
-- ============================================================================
alter table public.ranked_squads
  add column if not exists defense_shield_until timestamptz;

create or replace function public.find_ranked_opponent(
  p_player_id text,
  p_season_id date,
  p_mmr integer default 1000,
  p_exclude_ids text[] default '{}',
  p_team_ovr integer default null,
  p_engine_version integer default 2
)
returns jsonb
language sql
security definer
set search_path = public
as $$
with me as (
  select trim(coalesce(p_player_id, '')) as pid,
         greatest(100, least(3500, coalesce(p_mmr, 1000))) as mmr,
         coalesce(p_exclude_ids, '{}'::text[]) as excl,
         p_team_ovr as ovr,
         coalesce(p_engine_version, 2) as ev
),
candidates as (
  select
    s.player_id,
    p.display_name,
    p.friend_code,
    p.equipped_frame,
    p.equipped_title,
    p.equipped_cosmetics,
    s.squad,
    s.team_ovr,
    s.engine_version,
    s.style_id,
    s.chemistry,
    coalesce(r.mmr, 1000) as mmr,
    s.updated_at,
    case when s.engine_version = me.ev then 0 else 1 end as ev_tier,
    case
      when abs(coalesce(r.mmr, 1000) - me.mmr) <= 75 and s.updated_at >= now() - interval '7 days' then 1
      when abs(coalesce(r.mmr, 1000) - me.mmr) <= 150 and s.updated_at >= now() - interval '14 days' then 2
      when abs(coalesce(r.mmr, 1000) - me.mmr) <= 250 and s.updated_at >= now() - interval '21 days' then 3
      else 4
    end as tier,
    case when me.ovr is not null then abs(s.team_ovr - me.ovr) else 0 end as ovr_gap
  from public.ranked_squads s
  join public.profiles p on p.player_id = s.player_id
  left join public.ranked_ratings r on r.player_id = s.player_id and r.season_id = p_season_id
  cross join me
  where s.active = true
    and s.player_id <> me.pid
    and not (s.player_id = any(me.excl))
    and s.updated_at >= now() - interval '21 days'
    and abs(coalesce(r.mmr, 1000) - me.mmr) <= 250
    and (
      s.defense_shield_until is null
      or s.defense_shield_until <= now()
      or s.player_id like 'seed_test_%'
    )
),
picked as (
  select * from candidates
  order by ev_tier asc, tier asc, ovr_gap asc, abs(mmr - (select mmr from me)) asc, updated_at desc
  limit 1
)
select case
  when exists(select 1 from picked) then
    jsonb_build_object('found', true, 'opponent', (select to_jsonb(picked) from picked limit 1))
  else
    jsonb_build_object('found', false, 'opponent', null)
end;
$$;

create or replace function public.submit_ranked_match(
  p_player_id text,
  p_season_id date,
  p_opponent_id text default null,
  p_bot_id text default null,
  p_challenger_won boolean default false,
  p_wins_a integer default 0,
  p_wins_b integer default 0,
  p_mmr_delta integer default 0,
  p_summary jsonb default '{}'::jsonb,
  p_engine_version integer default 2,
  p_match_seed text default null,
  p_chem_a integer default 0,
  p_chem_b integer default 0,
  p_result_digest text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  pid text := trim(coalesce(p_player_id, ''));
  opp text := nullif(trim(coalesce(p_opponent_id, '')), '');
  bot text := nullif(trim(coalesce(p_bot_id, '')), '');
  wa integer := greatest(0, least(4, coalesce(p_wins_a, 0)));
  wb integer := greatest(0, least(4, coalesce(p_wins_b, 0)));
  delta integer := greatest(-60, least(60, coalesce(p_mmr_delta, 0)));
  clean_ev integer := greatest(1, least(99, coalesce(p_engine_version, 2)));
  clean_ca integer := greatest(-10, least(10, coalesce(p_chem_a, 0)));
  clean_cb integer := greatest(-10, least(10, coalesce(p_chem_b, 0)));
  cur_mmr integer := 1000;
  new_mmr integer;
  mid uuid;
begin
  if pid = '' then
    return jsonb_build_object('ok', false, 'error', 'player_id required');
  end if;
  if (opp is null and bot is null) or (opp is not null and bot is not null) then
    return jsonb_build_object('ok', false, 'error', 'specify exactly one of opponent_id or bot_id');
  end if;

  insert into public.ranked_ratings (season_id, player_id, mmr, peak_mmr)
  values (p_season_id, pid, 1000, 1000)
  on conflict (season_id, player_id) do nothing;

  select mmr into cur_mmr from public.ranked_ratings
  where season_id = p_season_id and player_id = pid
  for update;

  -- Enforce AI 1150 MMR ceiling server-side
  if bot is not null and delta > 0 then
    if cur_mmr >= 1150 then delta := 0;
    else delta := least(delta, 1150 - cur_mmr);
    end if;
  end if;

  new_mmr := greatest(100, least(3500, cur_mmr + delta));

  -- Challenger-only MMR update (defender never loses MMR while offline)
  update public.ranked_ratings
    set mmr = new_mmr,
        peak_mmr = greatest(peak_mmr, new_mmr),
        wins = wins + case when p_challenger_won then 1 else 0 end,
        losses = losses + case when p_challenger_won then 0 else 1 end,
        human_games = human_games + case when opp is not null then 1 else 0 end,
        last_match_at = now()
    where season_id = p_season_id and player_id = pid;

  insert into public.ranked_matches (
    season_id, challenger_id, opponent_id, bot_id,
    challenger_won, wins_a, wins_b, mmr_before, mmr_delta, summary,
    engine_version, match_seed, chem_a, chem_b, result_digest
  ) values (
    p_season_id, pid, opp, bot,
    p_challenger_won, wa, wb, cur_mmr, new_mmr - cur_mmr, coalesce(p_summary, '{}'::jsonb),
    clean_ev, left(coalesce(p_match_seed, ''), 64), clean_ca, clean_cb, left(coalesce(p_result_digest, ''), 64)
  ) returning id into mid;

  -- Defense Cooldown Shield: 4h after defense loss, 30m breather after defense win (skip seed_test_%)
  if opp is not null and opp not like 'seed_test_%' then
    update public.ranked_squads
      set defense_shield_until = greatest(
        coalesce(defense_shield_until, now()),
        now() + case when p_challenger_won then interval '4 hours' else interval '30 minutes' end
      )
      where player_id = opp;
  end if;

  return jsonb_build_object('ok', true, 'match_id', mid, 'mmr', new_mmr, 'delta', new_mmr - cur_mmr, 'engine_version', clean_ev);
end;
$$;

create or replace function public.get_ranked_defense_status(
  p_player_id text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  pid text := trim(coalesce(p_player_id, ''));
  shield_until timestamptz;
  rem_secs integer := 0;
begin
  if pid = '' then
    return jsonb_build_object('ok', false, 'defense_shield_until', null, 'shield_active', false, 'shield_remaining_seconds', 0);
  end if;

  select s.defense_shield_until into shield_until
  from public.ranked_squads s
  where s.player_id = pid;

  if shield_until is not null and shield_until > now() then
    rem_secs := greatest(0, floor(extract(epoch from (shield_until - now())))::integer);
  else
    shield_until := null;
    rem_secs := 0;
  end if;

  return jsonb_build_object(
    'ok', true,
    'defense_shield_until', shield_until,
    'shield_active', rem_secs > 0,
    'shield_remaining_seconds', rem_secs
  );
end;
$$;

grant execute on function public.find_ranked_opponent(text, date, integer, text[], integer, integer) to anon, authenticated;
grant execute on function public.submit_ranked_match(text, date, text, text, boolean, integer, integer, integer, jsonb, integer, text, integer, integer, text) to anon, authenticated;
grant execute on function public.get_ranked_defense_status(text) to anon, authenticated;

-- ============================================================================
-- v1.2.2 Over-99 OVR Parallel Upgrades Migration (idempotent)
-- Raises ranked_squads.team_ovr ceiling from 99 -> 104 (99 base + 5 max parallel)
-- and updates save_ranked_squad() clamp to match live Supabase 1:1.
-- ============================================================================
alter table public.ranked_squads
  drop constraint if exists ranked_squads_team_ovr_check;

alter table public.ranked_squads
  add constraint ranked_squads_team_ovr_check check (team_ovr between 40 and 104);

create or replace function public.save_ranked_squad(
  p_player_id text,
  p_squad jsonb,
  p_team_ovr integer default 85,
  p_engine_version integer default 2,
  p_style_id text default 'hybrid',
  p_chemistry integer default 0
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  pid text := trim(coalesce(p_player_id, ''));
  clean_style text := left(coalesce(nullif(trim(p_style_id), ''), 'hybrid'), 24);
  clean_chem integer := greatest(-10, least(10, coalesce(p_chemistry, 0)));
  clean_ev integer := greatest(1, least(99, coalesce(p_engine_version, 2)));
  rev integer;
begin
  if pid = '' then
    return jsonb_build_object('ok', false, 'error', 'player_id required');
  end if;
  if jsonb_typeof(p_squad) <> 'array' or jsonb_array_length(p_squad) <> 5 then
    return jsonb_build_object('ok', false, 'error', 'squad must be a 5-card array');
  end if;

  insert into public.ranked_squads (
    player_id, revision, squad, team_ovr, active, engine_version, style_id, chemistry, updated_at
  )
  values (
    pid, 1, p_squad, greatest(40, least(104, coalesce(p_team_ovr, 85))), true,
    clean_ev, clean_style, clean_chem, now()
  )
  on conflict (player_id) do update
    set revision = public.ranked_squads.revision + 1,
        squad = excluded.squad,
        team_ovr = excluded.team_ovr,
        active = true,
        engine_version = excluded.engine_version,
        style_id = excluded.style_id,
        chemistry = excluded.chemistry,
        updated_at = now()
  returning revision into rev;

  return jsonb_build_object('ok', true, 'revision', rev, 'engine_version', clean_ev, 'style_id', clean_style, 'chemistry', clean_chem);
end;
$$;

grant execute on function public.save_ranked_squad(text, jsonb, integer, integer, text, integer) to anon, authenticated;

-- ============================================================================
-- v1.2.2 Chemistry 0-100 Scale Migration (idempotent)
-- Defaults chemistry / chem_a / chem_b to 50 (range 0..100), migrates any
-- legacy -10..10 rows via 50 + val * 5, and updates save_ranked_squad +
-- submit_ranked_match clamps to match live Supabase 1:1.
-- ============================================================================
alter table public.ranked_squads
  alter column chemistry set default 50;

alter table public.ranked_matches
  alter column chem_a set default 50,
  alter column chem_b set default 50;

update public.ranked_squads
  set chemistry = greatest(0, least(100, 50 + chemistry * 5))
  where chemistry between -10 and 10;

update public.ranked_matches
  set chem_a = case when chem_a between -10 and 10 then greatest(0, least(100, 50 + chem_a * 5)) else greatest(0, least(100, chem_a)) end,
      chem_b = case when chem_b between -10 and 10 then greatest(0, least(100, 50 + chem_b * 5)) else greatest(0, least(100, chem_b)) end
  where chem_a between -10 and 10 or chem_b between -10 and 10;

alter table public.ranked_squads
  drop constraint if exists ranked_squads_chemistry_check;
alter table public.ranked_squads
  add constraint ranked_squads_chemistry_check check (chemistry between 0 and 100);

create or replace function public.save_ranked_squad(
  p_player_id text,
  p_squad jsonb,
  p_team_ovr integer default 85,
  p_engine_version integer default 2,
  p_style_id text default 'hybrid',
  p_chemistry integer default 50
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  pid text := trim(coalesce(p_player_id, ''));
  clean_style text := left(coalesce(nullif(trim(p_style_id), ''), 'hybrid'), 24);
  clean_chem integer := greatest(0, least(100, coalesce(p_chemistry, 50)));
  clean_ev integer := greatest(1, least(99, coalesce(p_engine_version, 2)));
  rev integer;
begin
  if pid = '' then
    return jsonb_build_object('ok', false, 'error', 'player_id required');
  end if;
  if jsonb_typeof(p_squad) <> 'array' or jsonb_array_length(p_squad) <> 5 then
    return jsonb_build_object('ok', false, 'error', 'squad must be a 5-card array');
  end if;

  insert into public.ranked_squads (
    player_id, revision, squad, team_ovr, active, engine_version, style_id, chemistry, updated_at
  )
  values (
    pid, 1, p_squad, greatest(40, least(104, coalesce(p_team_ovr, 85))), true,
    clean_ev, clean_style, clean_chem, now()
  )
  on conflict (player_id) do update
    set revision = public.ranked_squads.revision + 1,
        squad = excluded.squad,
        team_ovr = excluded.team_ovr,
        active = true,
        engine_version = excluded.engine_version,
        style_id = excluded.style_id,
        chemistry = excluded.chemistry,
        updated_at = now()
  returning revision into rev;

  return jsonb_build_object('ok', true, 'revision', rev, 'engine_version', clean_ev, 'style_id', clean_style, 'chemistry', clean_chem);
end;
$$;

create or replace function public.submit_ranked_match(
  p_player_id text,
  p_season_id date,
  p_opponent_id text default null,
  p_bot_id text default null,
  p_challenger_won boolean default false,
  p_wins_a integer default 0,
  p_wins_b integer default 0,
  p_mmr_delta integer default 0,
  p_summary jsonb default '{}'::jsonb,
  p_engine_version integer default 2,
  p_match_seed text default null,
  p_chem_a integer default 50,
  p_chem_b integer default 50,
  p_result_digest text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  pid text := trim(coalesce(p_player_id, ''));
  opp text := nullif(trim(coalesce(p_opponent_id, '')), '');
  bot text := nullif(trim(coalesce(p_bot_id, '')), '');
  wa integer := greatest(0, least(4, coalesce(p_wins_a, 0)));
  wb integer := greatest(0, least(4, coalesce(p_wins_b, 0)));
  delta integer := greatest(-60, least(60, coalesce(p_mmr_delta, 0)));
  clean_ev integer := greatest(1, least(99, coalesce(p_engine_version, 2)));
  clean_ca integer := greatest(0, least(100, coalesce(p_chem_a, 50)));
  clean_cb integer := greatest(0, least(100, coalesce(p_chem_b, 50)));
  cur_mmr integer := 1000;
  new_mmr integer;
  mid uuid;
begin
  if pid = '' then
    return jsonb_build_object('ok', false, 'error', 'player_id required');
  end if;
  if (opp is null and bot is null) or (opp is not null and bot is not null) then
    return jsonb_build_object('ok', false, 'error', 'specify exactly one of opponent_id or bot_id');
  end if;

  insert into public.ranked_ratings (season_id, player_id, mmr, peak_mmr)
  values (p_season_id, pid, 1000, 1000)
  on conflict (season_id, player_id) do nothing;

  select mmr into cur_mmr from public.ranked_ratings
  where season_id = p_season_id and player_id = pid
  for update;

  -- Enforce AI 1150 MMR ceiling server-side
  if bot is not null and delta > 0 then
    if cur_mmr >= 1150 then delta := 0;
    else delta := least(delta, 1150 - cur_mmr);
    end if;
  end if;

  new_mmr := greatest(100, least(3500, cur_mmr + delta));

  -- Challenger-only MMR update (defender never loses MMR while offline)
  update public.ranked_ratings
    set mmr = new_mmr,
        peak_mmr = greatest(peak_mmr, new_mmr),
        wins = wins + case when p_challenger_won then 1 else 0 end,
        losses = losses + case when p_challenger_won then 0 else 1 end,
        human_games = human_games + case when opp is not null then 1 else 0 end,
        last_match_at = now()
    where season_id = p_season_id and player_id = pid;

  insert into public.ranked_matches (
    season_id, challenger_id, opponent_id, bot_id,
    challenger_won, wins_a, wins_b, mmr_before, mmr_delta, summary,
    engine_version, match_seed, chem_a, chem_b, result_digest
  ) values (
    p_season_id, pid, opp, bot,
    p_challenger_won, wa, wb, cur_mmr, new_mmr - cur_mmr, coalesce(p_summary, '{}'::jsonb),
    clean_ev, left(coalesce(p_match_seed, ''), 64), clean_ca, clean_cb, left(coalesce(p_result_digest, ''), 64)
  ) returning id into mid;

  -- Defense Cooldown Shield: 4h after defense loss, 30m breather after defense win (skip seed_test_%)
  if opp is not null and opp not like 'seed_test_%' then
    update public.ranked_squads
      set defense_shield_until = greatest(
        coalesce(defense_shield_until, now()),
        now() + case when p_challenger_won then interval '4 hours' else interval '30 minutes' end
      )
      where player_id = opp;
  end if;

  return jsonb_build_object('ok', true, 'match_id', mid, 'mmr', new_mmr, 'delta', new_mmr - cur_mmr, 'engine_version', clean_ev);
end;
$$;

grant execute on function public.save_ranked_squad(text, jsonb, integer, integer, text, integer) to anon, authenticated;
grant execute on function public.submit_ranked_match(text, date, text, text, boolean, integer, integer, integer, jsonb, integer, text, integer, integer, text) to anon, authenticated;

-- ============================================================================
-- v1.2.3 Referrals Migration (idempotent)
-- Adds public.referrals (+50 Gems & +50 PP per friend up to 10 friends for the
-- referrer, +25 free Gems for the invitee, auto-adds accepted friendship) plus
-- redeem_referral_code, get_referral_status, and claim_referral_rewards RPCs.
-- ============================================================================
create table if not exists public.referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_id text not null references public.profiles(player_id) on delete cascade,
  invitee_id text not null unique references public.profiles(player_id) on delete cascade,
  code_used text not null,
  referrer_rewarded boolean not null default false,
  created_at timestamptz not null default now(),
  constraint referrals_no_self check (referrer_id <> invitee_id)
);

create index if not exists idx_referrals_referrer on public.referrals(referrer_id, referrer_rewarded);

alter table public.referrals enable row level security;

create or replace function public.redeem_referral_code(
  p_player_id text,
  p_code text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  pid text := trim(coalesce(p_player_id, ''));
  clean text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  ref_id text;
  ref_name text;
begin
  if pid = '' then
    return jsonb_build_object('ok', false, 'error', 'Missing player profile');
  end if;
  if length(clean) < 4 then
    return jsonb_build_object('ok', false, 'error', 'Invalid invite code');
  end if;
  if not exists (select 1 from public.profiles where player_id = pid) then
    return jsonb_build_object('ok', false, 'error', 'Missing player profile');
  end if;
  if exists (select 1 from public.referrals where invitee_id = pid) then
    return jsonb_build_object('ok', false, 'error', 'You have already redeemed an invite code');
  end if;

  select player_id, display_name into ref_id, ref_name
  from public.profiles
  where upper(friend_code) = clean
  limit 1;

  if ref_id is null then
    return jsonb_build_object('ok', false, 'error', 'Invite code not found');
  end if;
  if ref_id = pid then
    return jsonb_build_object('ok', false, 'error', 'You cannot redeem your own invite code');
  end if;

  insert into public.referrals (referrer_id, invitee_id, code_used)
  values (ref_id, pid, clean);

  -- Auto-connect referrer and invitee as friends if not already connected
  insert into public.friendships (requester_id, addressee_id, status)
  values (least(ref_id, pid), greatest(ref_id, pid), 'accepted')
  on conflict do nothing;

  return jsonb_build_object(
    'ok', true,
    'gems_awarded', 25,
    'referrer_id', ref_id,
    'referrer_name', ref_name
  );
end;
$$;

create or replace function public.get_referral_status(
  p_player_id text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  pid text := trim(coalesce(p_player_id, ''));
  inv_cnt integer := 0;
  rew_cnt integer := 0;
  unclaimed integer := 0;
  cap integer := 10;
  did_redeem boolean := false;
  ref_name text := null;
begin
  if pid = '' then
    return jsonb_build_object(
      'invited_count', 0, 'rewarded_count', 0, 'reward_cap', cap,
      'unclaimed_count', 0, 'redeemed', false, 'redeemed_by', null
    );
  end if;

  select count(*)::integer,
         count(*) filter (where referrer_rewarded)::integer
    into inv_cnt, rew_cnt
  from public.referrals
  where referrer_id = pid;

  unclaimed := greatest(0, least(inv_cnt, cap) - rew_cnt);

  select true, p.display_name
    into did_redeem, ref_name
  from public.referrals r
  join public.profiles p on p.player_id = r.referrer_id
  where r.invitee_id = pid
  limit 1;

  return jsonb_build_object(
    'invited_count', coalesce(inv_cnt, 0),
    'rewarded_count', coalesce(rew_cnt, 0),
    'reward_cap', cap,
    'unclaimed_count', coalesce(unclaimed, 0),
    'redeemed', coalesce(did_redeem, false),
    'redeemed_by', ref_name
  );
end;
$$;

create or replace function public.claim_referral_rewards(
  p_player_id text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  pid text := trim(coalesce(p_player_id, ''));
  cap integer := 10;
  already_rew integer := 0;
  avail integer := 0;
  claimed integer := 0;
begin
  if pid = '' then
    return jsonb_build_object('claimed_count', 0, 'gems_awarded', 0, 'pp_awarded', 0, 'rewarded_total', 0, 'reward_cap', cap);
  end if;

  select count(*) filter (where referrer_rewarded)::integer into already_rew
  from public.referrals
  where referrer_id = pid;

  avail := greatest(0, cap - coalesce(already_rew, 0));

  if avail > 0 then
    with to_claim as (
      select id from public.referrals
      where referrer_id = pid and not referrer_rewarded
      order by created_at asc
      limit avail
      for update skip locked
    )
    update public.referrals r
      set referrer_rewarded = true
    from to_claim c
    where r.id = c.id;

    get diagnostics claimed = row_count;
  end if;

  return jsonb_build_object(
    'claimed_count', claimed,
    'gems_awarded', claimed * 50,
    'pp_awarded', claimed * 50,
    'rewarded_total', coalesce(already_rew, 0) + claimed,
    'reward_cap', cap
  );
end;
$$;

grant execute on function public.redeem_referral_code(text, text) to anon, authenticated;
grant execute on function public.get_referral_status(text) to anon, authenticated;
grant execute on function public.claim_referral_rewards(text) to anon, authenticated;

-- ============================================================================
-- v1.2.4 Live Dev Message Board + Monthly Top-5 Leaderboard Rewards (idempotent)
-- Adds dev_announcements (seeded with pinned Thank You post), monthly_lb_snapshots,
-- monthly_lb_payouts, RLS, _ensure_monthly_lb_snapshot, get_dev_announcements,
-- get_monthly_lb_rewards, and claim_monthly_lb_rewards.
-- ============================================================================
create table if not exists public.dev_announcements (
  id uuid primary key default gen_random_uuid(),
  tag text not null default 'Update',
  title text not null,
  body text not null,
  author text not null default 'Unleashed Gaming',
  pinned boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_dev_announcements_order
  on public.dev_announcements (active, pinned desc, created_at desc);

alter table public.dev_announcements enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'dev_announcements' and policyname = 'dev_announcements_public_read'
  ) then
    create policy dev_announcements_public_read on public.dev_announcements
      for select to anon, authenticated using (active = true);
  end if;
end;
$$;

insert into public.dev_announcements (id, tag, title, body, author, pinned, active)
values (
  '9e18bdd4-7eef-4678-9ce1-319a76ff7067',
  'Thank You',
  'Thank You for Playing Build a GOAT!',
  'A huge thank you to everyone who has been playing Build a GOAT — it has been amazing to see! I could not keep pushing out these updates without everyone''s support, and I hope you all enjoy everything in this new update!',
  'Unleashed Gaming',
  true,
  true
)
on conflict (id) do nothing;

create table if not exists public.monthly_lb_snapshots (
  month_start date not null,
  diff text not null check (diff in ('pro', 'hof', 'goat')),
  snapshotted_at timestamptz not null default now(),
  primary key (month_start, diff)
);

create table if not exists public.monthly_lb_payouts (
  id uuid primary key default gen_random_uuid(),
  month_start date not null,
  diff text not null check (diff in ('pro', 'hof', 'goat')),
  rank integer not null check (rank between 1 and 5),
  player_id text not null references public.profiles(player_id) on delete cascade,
  goat_score integer not null default 0,
  gems integer not null default 0,
  gtp integer not null default 0,
  pp integer not null default 0,
  tokens integer not null default 0,
  claimed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (month_start, diff, player_id)
);

create index if not exists idx_monthly_lb_payouts_player
  on public.monthly_lb_payouts (player_id, claimed_at, month_start desc);

alter table public.monthly_lb_snapshots enable row level security;
alter table public.monthly_lb_payouts enable row level security;

create or replace function public._ensure_monthly_lb_snapshot(
  p_month date
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  m_start date := date_trunc('month', p_month)::date;
  d text;
begin
  if m_start >= date_trunc('month', now() at time zone 'utc')::date then
    return;
  end if;

  foreach d in array array['pro', 'hof', 'goat'] loop
    if exists (select 1 from public.monthly_lb_snapshots where month_start = m_start and diff = d) then
      continue;
    end if;

    insert into public.monthly_lb_snapshots (month_start, diff)
    values (m_start, d)
    on conflict (month_start, diff) do nothing;

    with best_per_player as (
      select distinct on (cs.player_id)
        cs.player_id,
        cs.goat_score,
        cs.created_at
      from public.career_scores cs
      where cs.diff = d
      order by cs.player_id, cs.goat_score desc, cs.created_at asc
    ),
    top5 as (
      select
        player_id,
        goat_score,
        row_number() over (order by goat_score desc, created_at asc)::integer as rk
      from best_per_player
      order by goat_score desc, created_at asc
      limit 5
    )
    insert into public.monthly_lb_payouts (month_start, diff, rank, player_id, goat_score, gems, gtp, pp, tokens)
    select
      m_start,
      d,
      t.rk,
      t.player_id,
      t.goat_score,
      case d
        when 'pro'  then case t.rk when 1 then 25  when 2 then 18 when 3 then 15 else 10 end
        when 'hof'  then case t.rk when 1 then 50  when 2 then 35 when 3 then 25 else 18 end
        when 'goat' then case t.rk when 1 then 100 when 2 then 75 when 3 then 60 else 45 end
      end,
      case d
        when 'pro'  then case t.rk when 1 then 25  when 2 then 20 when 3 then 15 else 10 end
        when 'hof'  then case t.rk when 1 then 50  when 2 then 35 when 3 then 25 else 18 end
        when 'goat' then case t.rk when 1 then 100 when 2 then 75 when 3 then 60 else 45 end
      end,
      case d
        when 'pro'  then 0
        when 'hof'  then case t.rk when 1 then 25  when 2 then 20 when 3 then 15 else 10 end
        when 'goat' then case t.rk when 1 then 75  when 2 then 55 when 3 then 45 else 30 end
      end,
      case when d = 'goat' and t.rk in (1, 2) then 1 else 0 end
    from top5 t
    on conflict (month_start, diff, player_id) do nothing;
  end loop;
end;
$$;

create or replace function public.get_dev_announcements(
  p_limit integer default 20
)
returns jsonb
language sql
security definer
set search_path = public
as $$
  select coalesce(jsonb_agg(to_jsonb(a)), '[]'::jsonb)
  from (
    select id, tag, title, body, author, pinned, created_at
    from public.dev_announcements
    where active = true
    order by pinned desc, created_at desc
    limit greatest(1, least(50, coalesce(p_limit, 20)))
  ) a;
$$;

create or replace function public.get_monthly_lb_rewards(
  p_player_id text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  pid text := trim(coalesce(p_player_id, ''));
  cur_m date := date_trunc('month', now() at time zone 'utc')::date;
  prev_m date := (cur_m - interval '1 month')::date;
  next_payout timestamptz := ((cur_m + interval '1 month') at time zone 'utc');
  pend jsonb := '[]'::jsonb;
  rec jsonb := '[]'::jsonb;
begin
  perform public._ensure_monthly_lb_snapshot(prev_m);

  if pid <> '' then
    select coalesce(jsonb_agg(to_jsonb(p) order by p.month_start desc, p.diff, p.rank), '[]'::jsonb)
      into pend
    from (
      select id, month_start, diff, rank, goat_score, gems, gtp, pp, tokens
      from public.monthly_lb_payouts
      where player_id = pid and claimed_at is null
    ) p;

    select coalesce(jsonb_agg(to_jsonb(r)), '[]'::jsonb)
      into rec
    from (
      select id, month_start, diff, rank, goat_score, gems, gtp, pp, tokens, claimed_at
      from public.monthly_lb_payouts
      where player_id = pid and claimed_at is not null
      order by claimed_at desc
      limit 12
    ) r;
  end if;

  return jsonb_build_object(
    'current_month', cur_m,
    'next_payout_at', next_payout,
    'pending', pend,
    'recent_claimed', rec
  );
end;
$$;

create or replace function public.claim_monthly_lb_rewards(
  p_player_id text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  pid text := trim(coalesce(p_player_id, ''));
  cur_m date := date_trunc('month', now() at time zone 'utc')::date;
  prev_m date := (cur_m - interval '1 month')::date;
  items jsonb := '[]'::jsonb;
  cnt integer := 0;
  tot_gems integer := 0;
  tot_gtp integer := 0;
  tot_pp integer := 0;
  tot_tok integer := 0;
begin
  if pid = '' then
    return jsonb_build_object('claimed_count', 0, 'gems', 0, 'gtp', 0, 'pp', 0, 'tokens', 0, 'items', '[]'::jsonb);
  end if;

  perform public._ensure_monthly_lb_snapshot(prev_m);

  with claimed as (
    update public.monthly_lb_payouts
      set claimed_at = now()
    where player_id = pid and claimed_at is null
    returning id, month_start, diff, rank, goat_score, gems, gtp, pp, tokens
  )
  select
    count(*)::integer,
    coalesce(sum(gems), 0)::integer,
    coalesce(sum(gtp), 0)::integer,
    coalesce(sum(pp), 0)::integer,
    coalesce(sum(tokens), 0)::integer,
    coalesce(jsonb_agg(to_jsonb(claimed) order by month_start desc, diff, rank), '[]'::jsonb)
  into cnt, tot_gems, tot_gtp, tot_pp, tot_tok, items
  from claimed;

  return jsonb_build_object(
    'claimed_count', coalesce(cnt, 0),
    'gems', coalesce(tot_gems, 0),
    'gtp', coalesce(tot_gtp, 0),
    'pp', coalesce(tot_pp, 0),
    'tokens', coalesce(tot_tok, 0),
    'items', coalesce(items, '[]'::jsonb)
  );
end;
$$;

grant execute on function public.get_dev_announcements(integer) to anon, authenticated;
grant execute on function public.get_monthly_lb_rewards(text) to anon, authenticated;
grant execute on function public.claim_monthly_lb_rewards(text) to anon, authenticated;
