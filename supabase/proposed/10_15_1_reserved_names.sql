-- PROPOSED, NOT APPLIED. Coaster Sandbox 10.15.1, security review finding L5: a wider reserved-name check.
-- This is not a migration: nothing in this folder runs against the real project until the owner says yes and it is
-- copied into supabase/migrations. Tested by supabase/tests/run.sh (see 10_15_1_reserved_names_tests.sql).
--
-- What changes compared with the live cl_name_reserved (03_live_2026-12-05.sql):
--  1. The current name "Coaster Sandbox" and the old "Coaster Playground" are reserved anywhere in a name, like
--     "CoasterLab" already is.
--  2. Look-alike spellings are caught: digits and symbols that read as letters (0 o, 1 i or l, 3 e, 4 a, 5 s, 7 t,
--     @ a, $ s, | i or l, ! i) are turned into those letters and the name is checked again. "adm1n", "0wner", "5taff" and
--     "$upp0rt" are refused. The plain spelling is still checked too, so "admin7" stays refused.
--  3. Staff words with a short prefix or suffix are caught: "the", "real" or "official" in front, and "team",
--     "official", "dev", "staff", "account", "bot", "support" or "help" behind, with or without digits
--     ("AdminTeam", "official_mod", "SupportBot2"). Ordinary names that only contain such a word ("Rootbeer",
--     "Modern", "Systematic") are not touched, because the whole name has to be the word plus one of those parts.
--  4. "developer" joins the list of reserved words.
-- Same name, argument and answer type, so cl_profiles_clean and cl_publish_park pick it up with no other change.
-- Players who already have such a name keep it; they are only stopped when they next change their name or publish
-- under it. Before applying, the owner can count them with the read-only query at the end of this file.
create or replace function public.cl_name_reserved(p text) returns boolean
language sql immutable set search_path = '' as $$
  with r as (select lower(public.cl_plain(p)) as raw),
  v as (
    select regexp_replace(raw, '[^a-z0-9]', '', 'g') as k from r
    union all select regexp_replace(translate(raw, '013457@$|!', 'oieastasii'), '[^a-z0-9]', '', 'g') from r
    union all select regexp_replace(translate(raw, '013457@$|!', 'oleastasli'), '[^a-z0-9]', '', 'g') from r)
  select coalesce(bool_or(
       k in ('admin', 'administrator', 'moderator', 'mod', 'owner', 'staff', 'support', 'official', 'system', 'anonymous',
             'supabase', 'null', 'undefined', 'root', 'superuser', 'webmaster', 'security', 'helpdesk', 'developer')
    or k ~ '(coasterlab|coastersandbox|coasterplayground)'
    or k ~ '^(the|real|official)?(admin|administrator|moderator|mod|owner|staff|support|official|system|developer|root|superuser|webmaster|security|helpdesk)(team|official|dev|staff|account|bot|support|help)?[0-9]*$'
  ), false) from v $$;
revoke execute on function public.cl_name_reserved(text) from public, anon, authenticated;

-- Read-only, for the owner to run before applying (prints a number only, no names):
--   select count(*) from public.profiles where public.cl_name_reserved(username);
