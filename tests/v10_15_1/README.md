# 10.15.1 tests

    node t151.mjs coaster_sandbox_v10_15_1.html v10_15_1_site/index.html v10_15_1_site/three-0.160.0.module.js

28 checks with a fake Supabase (nothing is sent anywhere): sign-in link for another account (Not me / Yes), signed-out
link, own reset link, link error codes, bug reports with and without device info, the Settings privacy section, no
Content-Security-Policy violations, and the website copy loading three.js from its own site.
