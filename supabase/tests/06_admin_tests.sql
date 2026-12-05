-- Tests for the live 10.10.1 to 10.10.9 pieces (run by run.sh after 03_live_2026-12-05.sql). Every check prints PASS or
-- FAIL. Each one calls the database the way a browser can: as `anon` (signed out) or `authenticated` (signed in).
create schema t6;
create function t6.ok(c boolean, name text) returns void language plpgsql as $$
begin raise notice '%', (case when c is true then 'PASS ' else 'FAIL ' end) || name; end $$;
create function t6.who(uid uuid, ip text) returns void language plpgsql as $$ begin
  perform set_config('request.jwt.claims', case when uid is null then '{"role":"anon"}'
    else json_build_object('sub', uid, 'role', 'authenticated', 'aal', 'aal1')::text end, false);
  perform set_config('request.headers', json_build_object('cf-connecting-ip', ip)::text, false); end $$;
create function t6.ext(op text, arg jsonb default '{}') returns jsonb language plpgsql as $$
begin return public.cl_ext(op, arg); end $$;
grant usage on schema t6 to anon, authenticated; grant execute on all functions in schema t6 to anon, authenticated;
insert into auth.users (id, email, raw_user_meta_data)
values ('00000000-0000-4000-8000-0000000000e6', 'eve6@example.test', '{"username":"Evelyn"}') on conflict (id) do nothing;
insert into public.cl_parks (code, owner_hash, park_key, name, data)
values ('KPARK7', repeat('c', 64), 'kpark7', 'Keep me', '{}') on conflict do nothing;

-- ============================================================ U · who can reach what
select t6.ok(not has_function_privilege('anon', 'public.cl_ext(text, jsonb)', 'execute')
  and has_function_privilege('authenticated', 'public.cl_ext(text, jsonb)', 'execute'),
  'U1 cl_ext: signed-out callers cannot run it at all; signed-in players can call it (it answers them null)');
select t6.ok(not has_schema_privilege('anon', 'csx', 'usage') and not has_schema_privilege('authenticated', 'csx', 'usage'),
  'U2 the csx schema (admin list, kit, audit log) cannot be used by anon or authenticated');
select t6.ok(not exists (select 1
  from unnest(array['csx.kit','csx.audit','csx.cs_admins','public.cl_secret','public.bug_reports','public.play_sessions','public.play_stats_daily']) tb,
       unnest(array['anon','authenticated']) r, unnest(array['select','insert','update','delete']) pr
  where has_table_privilege(r, tb, pr)),
  'U3 no API role can read or write the admin list, kit, audit log, server secret, bug reports or play tables');
select t6.ok(not exists (select 1 from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'cs\_%')
  and to_regclass('public.cs_admins') is null,
  'U4 the 10.10.8 public cs_admin functions and table are gone (moved or dropped by 10.10.9)');
select t6.ok(not has_function_privilege('anon', 'public.cl_caller()', 'execute')
  and not has_function_privilege('authenticated', 'public.cl_caller()', 'execute')
  and not has_function_privilege('anon', 'public.cl_name_reserved(text)', 'execute'),
  'U5 helper functions (cl_caller, cl_name_reserved) cannot be called from the API');
select t6.ok((select count(*) from csx.cs_admins) = 1, 'U6 exactly one admin account exists');

-- ============================================================ V · cl_ext answers
set role authenticated; select t6.who('00000000-0000-4000-8000-0000000000e6', '198.51.100.41');
select t6.ok(t6.ext('a') is null and t6.ext('k') is null and t6.ext('o') is null and t6.ext('b') is null
  and t6.ext('p') is null and t6.ext('r', '{"code":"KPARK7"}') is null and t6.ext('zz') is null,
  'V1 a signed-in player who is not the admin gets null from every cl_ext op');
reset role;
select t6.ok(exists (select 1 from public.cl_parks where code = 'KPARK7') and not exists (select 1 from csx.audit),
  'V2 ... removed no park and wrote nothing to the audit log');
set role anon; select t6.who(null, '198.51.100.42');
do $$ begin perform public.cl_ext('a', '{}'); perform t6.ok(false, 'V3 a signed-out caller is refused');
exception when insufficient_privilege then perform t6.ok(true, 'V3 a signed-out caller is refused (permission denied)'); end $$;
reset role;
set role authenticated; select t6.who('00000000-0000-4000-8000-0000000000ad', '198.51.100.43');
select t6.ok(t6.ext('a') = 'true'::jsonb and jsonb_typeof(t6.ext('o')) = 'object' and jsonb_typeof(t6.ext('b')) = 'array',
  'V4 the admin account gets answers from a, o and b');
select t6.ok(t6.ext('r', '{"code":"KPARK7"}') = 'true'::jsonb, 'V5 the admin can remove a park');
reset role;
select t6.ok((select count(*) from csx.audit where op = 'remove_park' and arg ->> 'code' = 'KPARK7') = 1,
  'V6 ... and that removal is in the audit log');

-- ============================================================ W · bug reports (10.15.1 sends no device id unless ticked)
set role anon; select t6.who(null, '198.51.100.44');
select t6.ok(public.submit_bug_report('A report sent with no device id.', 'Riding', '10.15.1', '{}'::jsonb, null) ->> 'ok' = 'true',
  'W1 a signed-out bug report with no device id is accepted');
reset role;
select t6.ok((select device_hash is null and device = '{}'::jsonb and user_id is null from public.bug_reports order by id desc limit 1),
  'W2 ... and stores no device hash, device info or account');
set role anon; select t6.who(null, '198.51.100.44');
do $$ begin perform public.submit_bug_report('A second report in the same hour.', 'Riding', '10.15.1', '{}'::jsonb, null);
  perform t6.ok(false, 'W3 a second report from the same network inside an hour is refused');
exception when others then perform t6.ok(sqlerrm = 'rate_limited', 'W3 a second report from the same network inside an hour is refused'); end $$;
reset role;

-- ============================================================ X · reserved names (live list)
select t6.ok(public.cl_name_reserved('Admin') and public.cl_name_reserved('A.d.m.i.n') and public.cl_name_reserved('admin7')
  and public.cl_name_reserved('CoasterLab fan') and not public.cl_name_reserved('Evelyn'),
  'X1 the live reserved-name check catches admin, dotted admin, admin7 and CoasterLab, and lets ordinary names through');
do $$ begin raise notice 'INFO X2 not reserved on the live list yet (proposal in supabase/proposed/): Coaster Sandbox=%, adm1n=%, 0wner=%',
  public.cl_name_reserved('Coaster Sandbox'), public.cl_name_reserved('adm1n'), public.cl_name_reserved('0wner'); end $$;

drop schema t6 cascade;
