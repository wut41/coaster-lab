-- Tests for the PROPOSED 10_15_1_reserved_names.sql (run by run.sh after it). Every check prints PASS or FAIL.
create schema t7;
create function t7.ok(c boolean, name text) returns void language plpgsql as $$
begin raise notice '%', (case when c is true then 'PASS ' else 'FAIL ' end) || name; end $$;
select t7.ok(not exists (select 1 from unnest(array['Admin','A.d.m.i.n','admin7','owner','Moderator','CoasterLab fan','Staff 2']) n where not public.cl_name_reserved(n)),
  'L5-1 everything the live check refused is still refused');
select t7.ok(not exists (select 1 from unnest(array['Coaster Sandbox','coastersandbox_dev','The Coaster Playground','C0aster Sandb0x']) n where not public.cl_name_reserved(n)),
  'L5-2 the game''s current and old names are reserved, look-alike spellings too');
select t7.ok(not exists (select 1 from unnest(array['adm1n','4dmin','0wner','5taff','$upp0rt','m0d','r00t','@dmin','adm|n','Adm!n','Deve1oper']) n where not public.cl_name_reserved(n)),
  'L5-3 look-alike spellings of staff words are refused');
select t7.ok(not exists (select 1 from unnest(array['AdminTeam','official_mod','SupportBot2','the_owner','RealAdmin','staff-account','ModDev','Developer']) n where not public.cl_name_reserved(n)),
  'L5-4 staff words with a short prefix or suffix are refused');
select t7.ok(not exists (select 1 from unnest(array['Evelyn','Rootbeer','Modern Mike','Systematic','Ella','Stafford','LoopKing99','Tom','Coaster Queen','Sandbox Sam','Nullah']) n where public.cl_name_reserved(n)),
  'L5-5 ordinary names (including ones that only contain a staff word) are still allowed');
select t7.ok(not has_function_privilege('anon', 'public.cl_name_reserved(text)', 'execute')
  and not has_function_privilege('authenticated', 'public.cl_name_reserved(text)', 'execute'),
  'L5-6 the check still cannot be called from the API');
select t7.ok(public.cl_name_reserved(null) is false and public.cl_name_reserved('') is false, 'L5-7 an empty name is not reserved (other checks handle it)');
drop schema t7 cascade;
