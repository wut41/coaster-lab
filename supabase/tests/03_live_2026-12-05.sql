-- Test rig + public record. The migrations applied to the live project (celqksoohozvqbdktapm) after the 10.0 and 10.1
-- migrations, copied from supabase_migrations.schema_migrations on 2026-12-05 (read-only), in the order they were
-- applied. Live migration list after 02_live_2026-11-27.sql:
--   20261127224018 coaster_lab_10_parks_and_accounts  (= supabase/migrations/20261113000000_..., applied by run.sh)
--   20261127224256 coaster_lab_10_1_hardening          (= supabase/migrations/20261115000000_..., applied by run.sh)
--   20261127224359 coaster_lab_10_10_1_release_hardening · 20261127224546 coaster_lab_10_10_1_cl_plain_exact_text
--   20261201220919 bug_reports_10_10_5 · 20261201222703 bug_reports_one_per_hour · 20261202214711 play_counter_10_10_6
--   20261203225125 cs_admin_v10_10_8 · 20261203230741 cl_ext_v10_10_9
-- This repository is public, so three things are NOT copied word for word (marked [REDACTED] below):
--   * cs_admin_v10_10_8 adds the owner's account by its email address. Here a made-up address stands in for it.
--   * cl_ext_v10_10_9 stores the admin kit's code in csx.kit. Here a placeholder stands in for it.
--   * 10_10_1_release_hardening wrote cl_plain's character list with the literal invisible characters; the very next
--     live migration (cl_plain_exact_text) restates it with \uXXXX escapes, so that version is used in both places.
-- The server secret in public.cl_secret is never in any file: the migration makes a fresh random one when it runs.

-- (test rig only) a column the live auth.users has and cl_ext reads, and the owner account cs_admin_v10_10_8 looks up
alter table auth.users add column if not exists last_sign_in_at timestamptz;
insert into auth.users (id, email, raw_user_meta_data)
values ('00000000-0000-4000-8000-0000000000ad', 'owner@example.invalid', '{"username":"Park Keeper"}')
on conflict (id) do nothing;


-- ===== 20261127224359 coaster_lab_10_10_1_release_hardening
-- Coaster Lab 10.10.1: release hardening for the park cloud and accounts (2026-11-27).
-- Run AFTER 20261113000000_coaster_lab_10_parks_and_accounts.sql and 20261115000000_coaster_lab_10_1_hardening.sql.
-- Same function names, arguments and answers, so the 10.0, 10.1 and 10.10.x game files keep working. Safe to run
-- more than once. Every change below closes an attack that supabase/tests/20_attacks.sql makes and that got through
-- before this file (the check names are in brackets).
--
-- WHAT IT CHANGES, AND WHY
--  1. Rate limits can no longer be reset by the browser [L2, L3]. The caller fingerprint used to fall back to
--     x-real-ip and to the FIRST address in x-forwarded-for, both of which a browser can write itself. It now uses
--     cf-connecting-ip (set by Cloudflare in front of the Supabase API; every request in the live API log has it), or
--     else only the LAST x-forwarded-for hop (added by the proxy, not the browser). IPv6 callers are counted per /64,
--     the block one household or one cloud server gets, instead of per address (a /64 holds 2^64 addresses).
--  2. Network fingerprints are keyed with a server secret [F1, F2]. A plain SHA-256 of an IPv4 address can be
--     reversed by hashing all 2^32 addresses in minutes, so "the address is never stored" was not true in practice.
--     The secret is created by this file, lives in public.cl_secret, and no API role can read it.
--  3. Names cannot pretend to be staff or another player, or hide characters [N1-N7]. Text is NFKC-normalised
--     (full-width letters U+FF21... become plain "Admin") and invisible / direction-changing characters are removed (zero-width
--     spaces and joiners, right-to-left overrides and isolates, tag characters, variation selectors, Hangul fillers,
--     soft hyphens). Signed-out parks credited to a staff-like name or to a registered player's name are shown as
--     "Anonymous". More staff-like names are reserved (anything containing "coasterlab", admin1, admin2, ...).
--  4. Players can no longer write the tables directly [D1, D2, D4, D5]. PostgREST exposes every table a role holds a
--     grant on, so a player could skip the park check, the save limit and the revision counter by writing cl_saves
--     with a plain REST call, rename themselves without the name-change limit, or fill the unused coasters table.
--     All writes now go through the functions; reading and deleting your own saves still works.
--  5. The leaderboard (the most expensive call: it ranks every park) is limited per connection [L6].
--  6. The device label stored with a save is cleaned [V1]; all names are cut to size before they are processed.
--  7. Defence in depth from the 2026-11-27 report (H4): no API role keeps any privilege on vip_purchases.
--
-- TO UNDO: run 20261115000000_coaster_lab_10_1_hardening.sql again (it restores its versions of the functions), then
--   drop function if exists public.cl_plain(text); drop table if exists public.cl_secret;
--   grant insert, update on public.cl_saves to authenticated; grant update (username) on public.profiles to authenticated;
--   grant insert, update, delete on public.coasters to authenticated;

-- ============================================================ 1 · the server secret and the caller fingerprint
create table if not exists public.cl_secret (
  id smallint primary key check (id = 1),
  k text not null check (char_length(k) >= 64),
  created_at timestamptz not null default now()
);
alter table public.cl_secret enable row level security;
revoke all on table public.cl_secret from public, anon, authenticated, service_role;
-- 4 x 122 random bits from the server's strong random source, hashed to 64 hex characters. Kept on later runs.
insert into public.cl_secret (id, k)
values (1, encode(sha256(convert_to(gen_random_uuid()::text || gen_random_uuid()::text || gen_random_uuid()::text || gen_random_uuid()::text, 'UTF8')), 'hex'))
on conflict (id) do nothing;

create or replace function public.cl_caller() returns text
language plpgsql stable security definer set search_path = '' as $$
declare h jsonb; ip text; a inet; v_k text;
begin
  begin h := nullif(current_setting('request.headers', true), '')::jsonb; exception when others then h := null; end;
  -- cf-connecting-ip: written by Cloudflare (a value the browser sends is replaced). Without it, only the last
  -- x-forwarded-for hop: everything before it, and x-real-ip, is whatever the browser chose to send.
  ip := nullif(btrim(left(coalesce(h ->> 'cf-connecting-ip', ''), 64)), '');
  if ip is null then ip := nullif(btrim(regexp_replace(left(coalesce(h ->> 'x-forwarded-for', ''), 2000), '^.*,', '')), ''); end if;
  ip := coalesce(left(ip, 64), 'unknown');
  begin a := ip::inet; exception when others then a := null; end;
  if a is not null then
    if family(a) = 6 and not (a <<= '::ffff:0:0/96'::inet) then ip := host(network(set_masklen(a, 64))) || '/64';-- one household / one server
    else ip := host(a); end if;-- IPv4, including IPv4 written as ::ffff:a.b.c.d
  end if;
  select s.k into v_k from public.cl_secret s where s.id = 1;
  return public.cl_hash('ip:' || coalesce(v_k, '') || ':' || ip);
end $$;
revoke execute on function public.cl_caller() from public, anon, authenticated;

-- ============================================================ 2 · text: normalised, nothing invisible, cut to size
-- NFKC (full-width and other compatibility look-alikes become plain letters), then remove C1 controls, soft hyphen,
-- combining grapheme joiner, Arabic letter mark, Hangul fillers, Khmer / Mongolian invisible vowels and selectors,
-- zero-width space / non-joiner / joiner, left-to-right and right-to-left marks, line and paragraph separators,
-- direction embeddings, overrides and isolates, word joiner and invisible operators, braille blank, variation
-- selectors, the byte-order mark, interlinear annotation marks, tag characters and supplementary variation selectors.
create or replace function public.cl_plain(p text) returns text
language sql immutable set search_path = '' as $$
  select regexp_replace(normalize(left(coalesce(p, ''), 1000), NFKC),
    -- [record] live text had the literal invisible characters here; this is the escaped list from 20261127224546
    '[\u0080-\u009F\u00AD\u034F\u061C\u115F\u1160\u17B4\u17B5\u180B-\u180F\u200B-\u200F\u2028-\u202E\u2060-\u206F\u2800\u3164\uFE00-\uFE0F\uFEFF\uFFA0\uFFF0-\uFFFC\U000E0000-\U000E007F\U000E0100-\U000E01EF]',
    '', 'g') $$;
revoke execute on function public.cl_plain(text) from public, anon, authenticated;

create or replace function public.cl_clean(p text, n int, dflt text) returns text
language sql immutable set search_path = '' as $$
  select coalesce(nullif(btrim(left(regexp_replace(public.cl_plain(p), '[[:cntrl:]<>"&]', '', 'g'), n)), ''), dflt) $$;
revoke execute on function public.cl_clean(text, int, text) from public, anon, authenticated;

create or replace function public.cl_name(p text) returns text
language sql immutable set search_path = '' as $$
  select btrim(left(btrim(regexp_replace(regexp_replace(public.cl_plain(p), '[[:cntrl:]<>"&`\\]', '', 'g'), '\s+', ' ', 'g')), 24)) $$;
revoke execute on function public.cl_name(text) from public, anon, authenticated;

create or replace function public.cl_name_reserved(p text) returns boolean
language sql immutable set search_path = '' as $$
  select k in ('admin', 'administrator', 'moderator', 'mod', 'owner', 'staff', 'support', 'official', 'system', 'anonymous', 'supabase',
               'null', 'undefined', 'root', 'superuser', 'webmaster', 'security', 'helpdesk')
      or k like '%coasterlab%'
      or k ~ '^(admin|administrator|moderator|mod|owner|staff|support|official|system)[0-9]+$'
  from (select regexp_replace(lower(public.cl_plain(p)), '[^a-z0-9]', '', 'g') as k) x $$;
revoke execute on function public.cl_name_reserved(text) from public, anon, authenticated;

-- ============================================================ 3 · shared parks
-- (the 10.1 version, with one change: a signed-out author name that is staff-like or a registered player's name is
-- published as "Anonymous")
create or replace function public.cl_publish_park(p_owner_key text, p_park_key text, p_name text, p_author text, p_data jsonb, p_stats jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_owner text; v_uid uuid := auth.uid(); v_id uuid; v_upd timestamptz; v_code text; v_user uuid; v_n int; v_author text; v_name text;
  v_ip text := public.cl_caller(); v_stats jsonb;
begin
  if p_owner_key is null or p_owner_key !~ '^[A-Za-z0-9_-]{32,128}$' then raise exception 'bad owner key'; end if;
  if p_park_key is null or p_park_key !~ '^[A-Za-z0-9]{4,40}$' then raise exception 'bad park key'; end if;
  if not public.cl_park_ok(p_data) then raise exception 'park data is missing, too large or not a Coaster Lab park'; end if;
  if p_stats is null or jsonb_typeof(p_stats) <> 'object' or octet_length(p_stats::text) > 4000 then raise exception 'bad stats'; end if;
  v_stats := public.cl_stats_clean(p_stats);
  v_owner := public.cl_hash(p_owner_key);
  if v_uid is not null then select username into v_name from public.profiles where id = v_uid; end if;
  if v_name is not null then v_author := public.cl_clean(v_name, 24, 'Anonymous');
  else
    v_author := public.cl_clean(p_author, 24, 'Anonymous');
    if public.cl_name_reserved(v_author) or exists (select 1 from public.profiles where lower(username) = lower(v_author)) then v_author := 'Anonymous'; end if;
  end if;
  select id, updated_at, code, user_id into v_id, v_upd, v_code, v_user from public.cl_parks
    where park_key = p_park_key and (owner_hash = v_owner or (v_uid is not null and user_id = v_uid))
    order by (user_id is not distinct from v_uid) desc limit 1;
  if found then
    if v_user is not null and v_user is distinct from v_uid then raise exception 'this park belongs to an account: sign in to that account to update it'; end if;
    if v_upd > now() - interval '15 seconds' then raise exception 'please wait a few seconds before publishing again'; end if;
    if not public.cl_allow('upd', coalesce(v_uid::text, v_ip), 40, interval '1 hour') then raise exception 'slow down: this park was updated very often in the last hour, try again later'; end if;
    update public.cl_parks set name = public.cl_clean(p_name, 40, 'My Park'), author = v_author, data = p_data, stats = v_stats, updated_at = now(), user_id = coalesce(user_id, v_uid) where id = v_id;
    return jsonb_build_object('code', v_code, 'updated', true, 'member', v_uid is not null);
  end if;
  select count(*) into v_n from public.cl_parks where (owner_hash = v_owner and user_id is null) or (v_uid is not null and user_id = v_uid);
  if v_n >= 5 then raise exception 'you can publish at most 5 parks: remove one first'; end if;
  if v_uid is null then
    select count(*) into v_n from public.cl_parks where creator_hash = v_ip and user_id is null;
    if v_n >= 10 then raise exception 'this connection has published its share of parks: sign in to publish more, or remove one first'; end if;
  end if;
  if not public.cl_allow('new', v_ip, 6, interval '1 hour') or not public.cl_allow('newd', v_ip, 20, interval '1 day') then raise exception 'slow down: too many new parks from this connection, try again later'; end if;
  select count(*) into v_n from public.cl_parks where created_at > now() - interval '1 minute';
  if v_n >= 60 then raise exception 'the cloud is busy, try again in a minute'; end if;
  for i in 1..10 loop
    v_code := '';
    for j in 1..6 loop v_code := v_code || substr('23456789ABCDEFGHJKLMNPQRSTUVWXYZ', 1 + floor(random() * 32)::int, 1); end loop;
    begin
      insert into public.cl_parks (code, owner_hash, park_key, name, author, data, stats, user_id, creator_hash)
      values (v_code, v_owner, p_park_key, public.cl_clean(p_name, 40, 'My Park'), v_author, p_data, v_stats, v_uid, v_ip);
      return jsonb_build_object('code', v_code, 'updated', false, 'member', v_uid is not null);
    exception when unique_violation then
      if exists (select 1 from public.cl_parks where owner_hash = v_owner and park_key = p_park_key) then raise exception 'this park was already published from this device by another account'; end if;
    end;
  end loop;
  raise exception 'could not create a park code, try again';
end $$;

-- leaderboards (the 10.1 query, unchanged), now limited per connection: 1800 an hour is one every two seconds; the
-- game asks at most every 20 seconds while the Share tab is open. It now runs as plpgsql (it writes the counter), so
-- PostgREST must be called with POST, which is what the game does.
create or replace function public.cl_list_parks(p_sort text default 'top', p_limit int default 20) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare r jsonb;
begin
  if not public.cl_allow('list', public.cl_caller(), 1800, interval '1 hour') then raise exception 'slow down: the park lists were asked for very often from this connection, try again in a few minutes'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('code', t.code, 'name', t.name, 'author', t.author, 'stats', t.stats, 'visits', t.visits, 'updated', t.updated, 'stars', t.stars, 'votes', t.votes, 'member', t.member) order by t.ord), '[]'::jsonb) into r from (
    select p.code, public.cl_clean(p.name, 40, 'My Park') as name, public.cl_clean(p.author, 24, 'Anonymous') as author, public.cl_stats_clean(p.stats) as stats, p.visits, p.updated_at as updated,
      round(coalesce(rt.avg, 0), 2) as stars, coalesce(rt.n, 0) as votes, (p.user_id is not null) as member,
      row_number() over (order by
        case when p_sort = 'visits' then p.visits::numeric
             when p_sort = 'rating' then coalesce(public.cl_num(p.stats, 'rating', 0, 100), 0)
             when p_sort = 'new' then extract(epoch from p.updated_at)::numeric
             else (coalesce(rt.avg, 0) * coalesce(rt.n, 0) + 9) / (coalesce(rt.n, 0) + 3) end desc, p.updated_at desc) as ord
    from public.cl_parks p
    left join (select park_id, avg(stars) as avg, count(*) as n from public.cl_park_ratings group by park_id) rt on rt.park_id = p.id
    order by ord limit least(greatest(coalesce(p_limit, 20), 1), 50)) t;
  return r;
end $$;

-- ============================================================ 4 · player accounts
-- (the 10.1 version, with one change: the device label is cleaned like any other text)
create or replace function public.cl_save_put(p_slot text, p_data jsonb, p_meta jsonb default '{}'::jsonb, p_device text default '', p_base_rev bigint default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v public.cl_saves; v_dev text := public.cl_clean(p_device, 40, '');
begin
  if v_uid is null then raise exception 'sign in first'; end if;
  if p_slot is null or p_slot not in ('career', 'sandbox') then raise exception 'bad slot'; end if;
  if not public.cl_park_ok(p_data) then raise exception 'park data is missing, too large or not a Coaster Lab park'; end if;
  if p_meta is not null and (jsonb_typeof(p_meta) <> 'object' or octet_length(p_meta::text) > 2000) then raise exception 'bad summary'; end if;
  if not public.cl_allow('save', v_uid::text, 240, interval '1 hour') then raise exception 'slow down: too many saves in the last hour, the next one will go through later'; end if;
  select * into v from public.cl_saves where user_id = v_uid and slot = p_slot for update;
  if found then
    if p_base_rev is distinct from v.rev then
      return jsonb_build_object('conflict', true, 'rev', v.rev, 'meta', v.meta, 'device', v.device, 'updated', v.updated_at);
    end if;
    update public.cl_saves set data = p_data, meta = coalesce(p_meta, '{}'::jsonb), device = v_dev, rev = v.rev + 1, updated_at = now()
      where user_id = v_uid and slot = p_slot;
    return jsonb_build_object('rev', v.rev + 1, 'updated', now());
  end if;
  begin
    insert into public.cl_saves (user_id, slot, data, meta, device) values (v_uid, p_slot, p_data, coalesce(p_meta, '{}'::jsonb), v_dev);
  exception when unique_violation then
    select * into v from public.cl_saves where user_id = v_uid and slot = p_slot;
    return jsonb_build_object('conflict', true, 'rev', v.rev, 'meta', v.meta, 'device', v.device, 'updated', v.updated_at);
  end;
  return jsonb_build_object('rev', 1, 'updated', now());
end $$;

-- ============================================================ 5 · writes go through the functions only
-- cl_saves: players keep SELECT (cl_me, cl_save_get) and DELETE (cl_save_delete) on their own rows; every write is
-- cl_save_put (park check, 240 an hour, revision counter).
revoke insert, update, truncate, references, trigger on table public.cl_saves from authenticated;
-- profiles: players keep SELECT on their own row (cl_me); the name changes only through cl_set_username.
revoke update on table public.profiles from authenticated;
revoke update (username) on table public.profiles from authenticated;
-- coasters: no build reads or writes it. Grant the writes again when a feature needs them.
revoke insert, update, delete, truncate, references, trigger on table public.coasters from authenticated;
-- vip_purchases (production only; written and read by the VIP Edge Functions with the service role)
do $$ begin
  if to_regclass('public.vip_purchases') is not null then revoke all on table public.vip_purchases from anon, authenticated; end if;
end $$;

-- ============================================================ 6 · who may call what (stated again in full)
revoke execute on function public.cl_publish_park(text, text, text, text, jsonb, jsonb) from public;
revoke execute on function public.cl_list_parks(text, int) from public;
grant execute on function public.cl_publish_park(text, text, text, text, jsonb, jsonb) to anon, authenticated;
grant execute on function public.cl_list_parks(text, int) to anon, authenticated;
revoke execute on function public.cl_save_put(text, jsonb, jsonb, text, bigint) from public, anon;
grant execute on function public.cl_save_put(text, jsonb, jsonb, text, bigint) to authenticated;

-- ===== 20261127224546 coaster_lab_10_10_1_cl_plain_exact_text
-- Restates public.cl_plain exactly as in 20261127000000_coaster_lab_10_10_1_release_hardening.sql. Same behaviour; the
-- stored text now uses the \uXXXX escapes of the file instead of the literal invisible characters a copy step had
-- written (the backslash is built with chr(92) so no tool can turn the escapes into characters on the way).
do $do$
begin
  execute replace($f$create or replace function public.cl_plain(p text) returns text
language sql immutable set search_path = '' as $$
  select regexp_replace(normalize(left(coalesce(p, ''), 1000), NFKC),
    '[~u0080-~u009F~u00AD~u034F~u061C~u115F~u1160~u17B4~u17B5~u180B-~u180F~u200B-~u200F~u2028-~u202E~u2060-~u206F~u2800~u3164~uFE00-~uFE0F~uFEFF~uFFA0~uFFF0-~uFFFC~U000E0000-~U000E007F~U000E0100-~U000E01EF]',
    '', 'g') $$ $f$, '~', chr(92));
end $do$;
revoke execute on function public.cl_plain(text) from public, anon, authenticated;

-- ===== 20261201220919 bug_reports_10_10_5
create table if not exists public.bug_reports (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  message text not null check (char_length(message) between 5 and 1000),
  activity text check (activity is null or char_length(activity) <= 40),
  game_version text check (game_version is null or char_length(game_version) <= 20),
  device jsonb not null default '{}'::jsonb check (jsonb_typeof(device) = 'object' and pg_column_size(device) <= 4000),
  device_hash text check (device_hash is null or char_length(device_hash) <= 64),
  user_id uuid,
  status text not null default 'new' check (status in ('new', 'seen', 'fixed', 'not a bug'))
);
alter table public.bug_reports enable row level security;
revoke all on table public.bug_reports from public, anon, authenticated;
create index if not exists bug_reports_created_idx on public.bug_reports (created_at desc);

create or replace function public.submit_bug_report(
  p_message text, p_activity text default null, p_version text default null,
  p_device jsonb default '{}'::jsonb, p_device_id text default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_msg text; v_dev jsonb; v_hash text; v_n int;
begin
  v_msg := btrim(regexp_replace(coalesce(p_message, ''), '[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]', '', 'g'));
  if char_length(v_msg) < 5 then raise exception 'too_short' using errcode = '22023'; end if;
  v_msg := left(v_msg, 1000);
  v_dev := case when p_device is not null and jsonb_typeof(p_device) = 'object' and pg_column_size(p_device) <= 4000
                then p_device else '{}'::jsonb end;
  v_hash := case when p_device_id ~ '^[0-9a-f]{16,64}$' then public.cl_hash('bug:' || p_device_id) else null end;

  if not public.cl_allow('bug', public.cl_caller(), 5, interval '1 hour') then
    raise exception 'rate_limited' using errcode = 'P0001'; end if;
  if v_hash is not null and not public.cl_allow('bugdev', v_hash, 5, interval '1 hour') then
    raise exception 'rate_limited' using errcode = 'P0001'; end if;
  select count(*) into v_n from public.bug_reports where created_at > now() - interval '1 day';
  if v_n >= 300 then raise exception 'daily_cap' using errcode = 'P0001'; end if;

  insert into public.bug_reports (message, activity, game_version, device, device_hash, user_id)
  values (v_msg,
          left(nullif(btrim(regexp_replace(coalesce(p_activity, ''), '[^A-Za-z0-9 &/-]', '', 'g')), ''), 40),
          left(nullif(btrim(regexp_replace(coalesce(p_version, ''), '[^0-9A-Za-z.\-]', '', 'g')), ''), 20),
          v_dev, v_hash, auth.uid());
  return jsonb_build_object('ok', true);
end $$;
revoke execute on function public.submit_bug_report(text, text, text, jsonb, text) from public;
grant execute on function public.submit_bug_report(text, text, text, jsonb, text) to anon, authenticated;

-- ===== 20261201222703 bug_reports_one_per_hour
create or replace function public.submit_bug_report(
  p_message text, p_activity text default null, p_version text default null,
  p_device jsonb default '{}'::jsonb, p_device_id text default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_msg text; v_dev jsonb; v_hash text; v_n int;
begin
  v_msg := btrim(regexp_replace(coalesce(p_message, ''), '[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]', '', 'g'));
  if char_length(v_msg) < 5 then raise exception 'too_short' using errcode = '22023'; end if;
  v_msg := left(v_msg, 1000);
  v_dev := case when p_device is not null and jsonb_typeof(p_device) = 'object' and pg_column_size(p_device) <= 4000
                then p_device else '{}'::jsonb end;
  v_hash := case when p_device_id ~ '^[0-9a-f]{16,64}$' then public.cl_hash('bug:' || p_device_id) else null end;

  if not public.cl_allow('bug', public.cl_caller(), 1, interval '1 hour') then
    raise exception 'rate_limited' using errcode = 'P0001'; end if;
  if v_hash is not null and not public.cl_allow('bugdev', v_hash, 1, interval '1 hour') then
    raise exception 'rate_limited' using errcode = 'P0001'; end if;
  select count(*) into v_n from public.bug_reports where created_at > now() - interval '1 day';
  if v_n >= 300 then raise exception 'daily_cap' using errcode = 'P0001'; end if;

  insert into public.bug_reports (message, activity, game_version, device, device_hash, user_id)
  values (v_msg,
          left(nullif(btrim(regexp_replace(coalesce(p_activity, ''), '[^A-Za-z0-9 &/-]', '', 'g')), ''), 40),
          left(nullif(btrim(regexp_replace(coalesce(p_version, ''), '[^0-9A-Za-z.\-]', '', 'g')), ''), 20),
          v_dev, v_hash, auth.uid());
  return jsonb_build_object('ok', true);
end $$;
revoke execute on function public.submit_bug_report(text, text, text, jsonb, text) from public;
grant execute on function public.submit_bug_report(text, text, text, jsonb, text) to anon, authenticated;

-- ===== 20261202214711 play_counter_10_10_6
-- Coaster Sandbox 10.10.6: anonymous play counter. See db/play_counter_10_10_6.sql for notes.
-- TO UNDO:
--   drop view if exists public.play_stats_daily;
--   drop function if exists public.play_start(uuid, text, text, text, boolean, text);
--   drop function if exists public.play_ping(uuid, text);
--   drop table if exists public.play_sessions;

create table if not exists public.play_sessions (
  id uuid primary key,
  started_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  device_hash text not null check (char_length(device_hash) = 64),
  first_visit boolean not null default false,
  platform text not null check (platform in ('phone', 'tablet', 'computer', 'other')),
  browser text check (browser is null or char_length(browser) <= 20),
  signed_in boolean not null default false,
  game_version text check (game_version is null or char_length(game_version) <= 20)
);
alter table public.play_sessions enable row level security;
revoke all on table public.play_sessions from public, anon, authenticated;
create index if not exists play_sessions_started_idx on public.play_sessions (started_at desc);
create index if not exists play_sessions_device_idx on public.play_sessions (device_hash);

create or replace function public.play_start(
  p_session uuid, p_device_id text, p_platform text default 'other', p_browser text default null,
  p_signed_in boolean default false, p_version text default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_hash text; v_first boolean; v_n int;
begin
  if p_session is null or p_device_id is null or p_device_id !~ '^[0-9a-f]{32}$' then
    raise exception 'bad_request' using errcode = '22023'; end if;
  v_hash := public.cl_hash('play:' || p_device_id);
  if not public.cl_allow('play', public.cl_caller(), 60, interval '1 hour') then
    raise exception 'rate_limited' using errcode = 'P0001'; end if;
  if not public.cl_allow('playdev', v_hash, 20, interval '1 hour') then
    raise exception 'rate_limited' using errcode = 'P0001'; end if;
  select count(*) into v_n from public.play_sessions where started_at > now() - interval '1 day';
  if v_n >= 20000 then raise exception 'daily_cap' using errcode = 'P0001'; end if;
  v_first := not exists (select 1 from public.play_sessions s where s.device_hash = v_hash);
  insert into public.play_sessions (id, device_hash, first_visit, platform, browser, signed_in, game_version)
  values (p_session, v_hash, v_first,
          case when p_platform in ('phone', 'tablet', 'computer') then p_platform else 'other' end,
          left(nullif(regexp_replace(coalesce(p_browser, ''), '[^A-Za-z ]', '', 'g'), ''), 20),
          coalesce(p_signed_in, false),
          left(nullif(regexp_replace(coalesce(p_version, ''), '[^0-9A-Za-z.\-]', '', 'g'), ''), 20))
  on conflict (id) do nothing;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.play_ping(p_session uuid, p_device_id text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_n int;
begin
  if p_session is null or p_device_id is null or p_device_id !~ '^[0-9a-f]{32}$' then
    raise exception 'bad_request' using errcode = '22023'; end if;
  if not public.cl_allow('playping', public.cl_caller(), 600, interval '1 hour') then
    raise exception 'rate_limited' using errcode = 'P0001'; end if;
  update public.play_sessions s set last_seen_at = now()
   where s.id = p_session and s.device_hash = public.cl_hash('play:' || p_device_id)
     and s.started_at > now() - interval '4 hours' and s.last_seen_at < now() - interval '50 seconds';
  get diagnostics v_n = row_count;
  return jsonb_build_object('ok', v_n > 0);
end $$;

revoke execute on function public.play_start(uuid, text, text, text, boolean, text) from public;
revoke execute on function public.play_ping(uuid, text) from public;
grant execute on function public.play_start(uuid, text, text, text, boolean, text) to anon, authenticated;
grant execute on function public.play_ping(uuid, text) to anon, authenticated;

create or replace view public.play_stats_daily with (security_invoker = true) as
select (s.started_at at time zone 'America/New_York')::date as day,
       count(*) as plays,
       count(distinct s.device_hash) as players,
       count(*) filter (where s.first_visit) as new_players,
       count(distinct s.device_hash) filter (where s.platform = 'phone') as phone_players,
       count(distinct s.device_hash) filter (where s.platform = 'tablet') as tablet_players,
       count(distinct s.device_hash) filter (where s.platform = 'computer') as computer_players,
       count(*) filter (where s.signed_in) as signed_in_plays,
       round((percentile_cont(0.5) within group (order by extract(epoch from s.last_seen_at - s.started_at)) / 60)::numeric, 1) as median_minutes,
       round((sum(extract(epoch from s.last_seen_at - s.started_at)) / 60)::numeric, 0) as total_minutes
  from public.play_sessions s
 group by 1
 order by 1 desc;
revoke all on table public.play_stats_daily from public, anon, authenticated;

-- ===== 20261203225125 cs_admin_v10_10_8
-- Coaster Sandbox V10.10.8: admin access for ONE account (the owner's).
-- Everything an admin can see or change on the server is checked here, in the database, against the signed-in
-- player's own session. The browser cannot grant itself admin: there is no admin flag, password or key in the page.

-- 1. Who is an admin. No player (signed in or not) can read or change this table: no policies, no grants.
create table public.cs_admins (
  user_id  uuid primary key references auth.users (id) on delete cascade,
  note     text,
  added_at timestamptz not null default now()
);
alter table public.cs_admins enable row level security;
revoke all on table public.cs_admins from public, anon, authenticated;
comment on table public.cs_admins is 'Coaster Sandbox admins. No client access; change only from the dashboard / SQL editor.';

insert into public.cs_admins (user_id, note)
-- [REDACTED] production looks up the owner's own sign-in email here; a made-up address stands in for it.
select id, 'owner' from auth.users where lower(email) = 'owner@example.invalid';

do $$ begin
  if (select count(*) from public.cs_admins) <> 1 then raise exception 'Admin account not found: nothing applied'; end if;
end $$;

-- 2. Is the signed-in player an admin? (false when signed out, or for any other account)
create function public.cs_is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select auth.uid()) is not null
    and exists (select 1 from public.cs_admins a where a.user_id = (select auth.uid())), false)
$$;

-- shared guard for the admin functions below
create function public.cs_admin_guard()
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.cs_is_admin() then raise exception 'Admins only' using errcode = '42501'; end if;
end $$;

-- 3. Game overview for the admin panel: counts only, no emails or other player details.
create function public.cs_admin_overview()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.cs_admin_guard();
  return jsonb_build_object(
    'players',        (select count(*) from auth.users),
    'players_7d',     (select count(*) from auth.users where created_at > now() - interval '7 days'),
    'active_7d',      (select count(*) from auth.users where last_sign_in_at > now() - interval '7 days'),
    'bugs',           (select count(*) from public.bug_reports),
    'bugs_24h',       (select count(*) from public.bug_reports where created_at > now() - interval '24 hours'),
    'parks',          (select count(*) from public.cl_parks),
    'plays', coalesce((select jsonb_agg(jsonb_build_object('day', d.day, 'plays', d.plays, 'players', d.players,
                         'new', d.new_players, 'minutes', d.median_minutes) order by d.day desc)
                       from (select * from public.play_stats_daily order by day desc limit 7) d), '[]'::jsonb),
    'at', now());
end $$;

-- 4. Latest bug reports (message, version, device), newest first.
create function public.cs_admin_bug_reports(p_limit integer default 20)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.cs_admin_guard();
  return coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'at', b.created_at, 'message', left(b.message, 600),
           'activity', left(b.activity, 200), 'version', left(b.game_version, 40), 'device', b.device,
           'status', b.status, 'signed_in', b.user_id is not null) order by b.created_at desc)
    from (select * from public.bug_reports order by created_at desc limit greatest(1, least(coalesce(p_limit, 20), 100))) b),
    '[]'::jsonb);
end $$;

-- 5. Published parks, newest first, and removing one (moderation).
create function public.cs_admin_parks(p_limit integer default 30)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.cs_admin_guard();
  return coalesce((select jsonb_agg(jsonb_build_object('code', p.code, 'name', p.name, 'author', p.author,
           'visits', p.visits, 'at', p.created_at) order by p.created_at desc)
    from (select * from public.cl_parks order by created_at desc limit greatest(1, least(coalesce(p_limit, 30), 100))) p),
    '[]'::jsonb);
end $$;

create function public.cs_admin_remove_park(p_code text)
returns boolean language plpgsql volatile security definer set search_path = '' as $$
begin
  perform public.cs_admin_guard();
  delete from public.cl_parks where code = upper(btrim(coalesce(p_code, '')));
  return found;
end $$;

-- Only signed-in players may even call these (each one still refuses anyone who is not an admin).
revoke all on function public.cs_is_admin(), public.cs_admin_guard(), public.cs_admin_overview(),
  public.cs_admin_bug_reports(integer), public.cs_admin_parks(integer), public.cs_admin_remove_park(text)
  from public, anon, authenticated;
grant execute on function public.cs_is_admin(), public.cs_admin_overview(), public.cs_admin_bug_reports(integer),
  public.cs_admin_parks(integer), public.cs_admin_remove_park(text) to authenticated;

-- ===== 20261203230741 cl_ext_v10_10_9
-- Coaster Sandbox V10.10.9: hide the admin tools from the public API and from the game page.
create schema csx;
revoke all on schema csx from public, anon, authenticated;

drop function public.cs_admin_remove_park(text);
drop function public.cs_admin_parks(integer);
drop function public.cs_admin_bug_reports(integer);
drop function public.cs_admin_overview();
drop function public.cs_admin_guard();
drop function public.cs_is_admin();

alter table public.cs_admins set schema csx;
revoke all on table csx.cs_admins from public, anon, authenticated;
do $$ begin
  if (select count(*) from csx.cs_admins) <> 1 then raise exception 'Expected exactly one admin: nothing applied'; end if;
end $$;

create table csx.kit (
  id         smallint primary key default 1 check (id = 1),
  code       text not null,
  updated_at timestamptz not null default now()
);
create table csx.audit (
  id      bigint generated always as identity primary key,
  at      timestamptz not null default now(),
  user_id uuid,
  op      text not null,
  arg     jsonb
);
alter table csx.kit enable row level security;
alter table csx.audit enable row level security;
revoke all on table csx.kit, csx.audit from public, anon, authenticated;
revoke all on sequence csx.audit_id_seq from public, anon, authenticated;

insert into csx.kit (id, code) values (1, $kit$-- [REDACTED] the admin kit's code is not kept in this public repository$kit$);

create function public.cl_ext(p_op text, p_arg jsonb default '{}'::jsonb)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid  uuid := (select auth.uid());
  v_n    integer;
  v_code text;
  v_r    jsonb;
begin
  if v_uid is null or not exists (select 1 from csx.cs_admins a where a.user_id = v_uid) then
    return null;
  end if;
  v_n := 30;
  if jsonb_typeof(p_arg -> 'n') = 'number' then
    v_n := greatest(1, least(100, floor((p_arg ->> 'n')::numeric)))::integer;
  end if;
  case p_op
    when 'a' then
      return to_jsonb(true);
    when 'k' then
      insert into csx.audit (user_id, op) values (v_uid, 'kit');
      return (select to_jsonb(k.code) from csx.kit k where k.id = 1);
    when 'o' then
      return jsonb_build_object(
        'players',    (select count(*) from auth.users),
        'players_7d', (select count(*) from auth.users where created_at > now() - interval '7 days'),
        'active_7d',  (select count(*) from auth.users where last_sign_in_at > now() - interval '7 days'),
        'bugs',       (select count(*) from public.bug_reports),
        'bugs_24h',   (select count(*) from public.bug_reports where created_at > now() - interval '24 hours'),
        'parks',      (select count(*) from public.cl_parks),
        'plays', coalesce((select jsonb_agg(jsonb_build_object('day', d.day, 'plays', d.plays, 'players', d.players,
                             'new', d.new_players, 'minutes', d.median_minutes) order by d.day desc)
                           from (select * from public.play_stats_daily order by day desc limit 7) d), '[]'::jsonb),
        'at', now());
    when 'b' then
      return coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'at', b.created_at, 'message', left(b.message, 600),
               'activity', left(b.activity, 200), 'version', left(b.game_version, 40), 'device', b.device,
               'status', b.status, 'signed_in', b.user_id is not null) order by b.created_at desc)
        from (select * from public.bug_reports order by created_at desc limit v_n) b), '[]'::jsonb);
    when 'p' then
      return coalesce((select jsonb_agg(jsonb_build_object('code', p.code, 'name', p.name, 'author', p.author,
               'visits', p.visits, 'at', p.created_at) order by p.created_at desc)
        from (select * from public.cl_parks order by created_at desc limit v_n) p), '[]'::jsonb);
    when 'r' then
      v_code := upper(left(regexp_replace(coalesce(p_arg ->> 'code', ''), '[^A-Za-z0-9]', '', 'g'), 20));
      if v_code = '' then return to_jsonb(false); end if;
      delete from public.cl_parks where code = v_code;
      v_r := to_jsonb(found);
      insert into csx.audit (user_id, op, arg) values (v_uid, 'remove_park', jsonb_build_object('code', v_code, 'removed', v_r));
      return v_r;
    else
      return null;
  end case;
end $$;

revoke all on function public.cl_ext(text, jsonb) from public, anon, authenticated;
grant execute on function public.cl_ext(text, jsonb) to authenticated;
comment on function public.cl_ext(text, jsonb) is 'Account features. Returns null unless the caller is allowed.';
