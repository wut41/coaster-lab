-- PROPOSED, NOT APPLIED. Coaster Sandbox 10.15.1, security review finding M2: the admin tools should need a 2-step
-- (TOTP) sign-in, not only a password. This is not a migration and must NOT be applied yet:
--   * the game's sign-in has no 2-step screen today, so applying this now would lock the owner out of the admin tools;
--   * the owner first has to turn on TOTP in the Supabase dashboard and enrol an authenticator app (see README.md).
-- What it does: cl_ext answers only when the admin's session has finished a 2-step sign-in ("aal2" in the session
-- token, which Supabase sets only after a TOTP code was checked). Everything else in cl_ext stays word for word: the
-- function is read back from the database and only its admin check line is changed.
do $do$
declare
  v_old text := 'not exists (select 1 from csx.cs_admins a where a.user_id = v_uid) then';
  v_new text := 'not exists (select 1 from csx.cs_admins a where a.user_id = v_uid)'
             || ' or coalesce((select auth.jwt()) ->> ''aal'', '''') <> ''aal2'' then';
  v_def text := pg_get_functiondef('public.cl_ext(text, jsonb)'::regprocedure);
begin
  if position(v_new in v_def) > 0 then raise notice 'cl_ext already asks for a 2-step sign-in'; return; end if;
  if position(v_old in v_def) = 0 then raise exception 'cl_ext is not the 10.10.9 version: nothing changed'; end if;
  execute replace(v_def, v_old, v_new);
end $do$;
revoke all on function public.cl_ext(text, jsonb) from public, anon, authenticated;
grant execute on function public.cl_ext(text, jsonb) to authenticated;
