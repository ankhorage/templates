---
'@ankhorage/templates': minor
---

Declare Acquisition with separate Neon development and production databases and Neon Auth environments, without a Supabase Vault requirement or public sign-up, and a compute-free Cloudflare Workers production environment (Worker entry `dist/worker/index.js`, public static assets `dist/web`). Server-side secrets, including `ANKH_AUTH_ALLOWED_SUBJECTS`, are control-plane credential references only. Other templates keep their Supabase configuration.
Acquisition now ships a declarative sign-in screen with a SignInForm, a `/sign-in` route, an `auth.signIn` submit action and post-sign-in navigation to the configured post-sign-in route.
