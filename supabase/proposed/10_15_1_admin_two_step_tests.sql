-- Tests for the PROPOSED 10_15_1_admin_two_step.sql (run by run.sh after it). Every check prints PASS or FAIL.
create schema t8;
create function t8.ok(c boolean, name text) returns void language plpgsql as $$
begin raise notice '%', (case when c is true then 'PASS ' else 'FAIL ' end) || name; end $$;
create function t8.who(uid uuid, aal text) returns void language plpgsql as $$ begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated', 'aal', aal)::text, false); end $$;
grant usage on schema t8 to authenticated; grant execute on all functions in schema t8 to authenticated;
set role authenticated;
select t8.who('00000000-0000-4000-8000-0000000000ad', 'aal1');
select t8.ok(public.cl_ext('a', '{}') is null and public.cl_ext('k', '{}') is null, 'M2-1 the admin signed in with a password only gets nothing');
select t8.who('00000000-0000-4000-8000-0000000000ad', 'aal2');
select t8.ok(public.cl_ext('a', '{}') = 'true'::jsonb, 'M2-2 the admin after a 2-step sign-in gets answers');
select t8.who('00000000-0000-4000-8000-0000000000e6', 'aal2');
select t8.ok(public.cl_ext('a', '{}') is null, 'M2-3 a player who is not the admin still gets nothing, 2-step or not');
reset role;
select t8.ok((select count(*) from csx.audit where op = 'kit') = 0, 'M2-4 the refused kit request wrote no audit row and returned no kit');
select t8.ok(not has_function_privilege('anon', 'public.cl_ext(text, jsonb)', 'execute'), 'M2-5 signed-out callers still cannot run cl_ext');
drop schema t8 cascade;
