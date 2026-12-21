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

create index if not exists idx_private_boards_owner on public.private_boards (owner_id);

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
