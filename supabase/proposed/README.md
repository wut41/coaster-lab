# Proposed database changes (waiting for the owner's yes)

Nothing in this folder is a migration. None of it has been applied to the real Supabase project. `supabase/tests/run.sh`
applies each file twice to a throw-away local database and runs its tests, so a reviewer can see exactly what it does.
To apply one, the owner copies it into `supabase/migrations/` (or runs it in the SQL editor) after reading it.

| File | Review finding | What it does | Safe to apply now? |
|---|---|---|---|
| `10_15_1_reserved_names.sql` | L5 | Reserves "Coaster Sandbox" / "Coaster Playground", catches look-alike spellings (adm1n, 0wner, $upp0rt) and staff words with a prefix or suffix (AdminTeam, SupportBot2). | Yes. A read-only count on 2026-12-05 found 0 of the 5 existing player names would be affected. |
| `10_15_1_admin_two_step.sql` | M2 | The admin tools answer only after a 2-step (TOTP) sign-in. | **No, not yet.** The game has no 2-step sign-in screen, so this would lock the owner out of the admin tools. Do steps 1 to 3 below first. |

## Order for M2 (admin 2-step sign-in)

1. **Supabase dashboard → Authentication → Multi-Factor:** turn on TOTP (app authenticator). Free on every plan.
2. **Game 10.15.2 (to build):** after a password sign-in, an account that has a TOTP factor is asked for the 6-digit code
   (`POST /auth/v1/factors/{id}/challenge` then `/verify`), and the admin panel offers to set one up (`POST /auth/v1/factors`).
   Players without a factor see no change.
3. The owner enrols an authenticator app on the admin account from the game, signs out and back in with the code.
4. Then apply `10_15_1_admin_two_step.sql`. If anything goes wrong, re-running `03_live_2026-12-05.sql`'s `cl_ext`
   statement puts the old check back.

## Dashboard settings to check (owner's clicks, no code)

- **Authentication → Providers → Email:** minimum password length 8 (the game now asks for 8 on new passwords), and
  **Leaked password protection** on if the plan offers it.
- **Authentication → URL Configuration:** Site URL `https://coastersandbox.com`, redirect URLs listed exactly
  (`https://coastersandbox.com/` and, if used, the Cloudflare Pages address) rather than a `**` wildcard.
- **Authentication → Rate limits:** leave the email limits at their defaults or lower.
- **Account security:** 2-step sign-in on the Supabase, GitHub, Netlify / Cloudflare and email accounts themselves.
