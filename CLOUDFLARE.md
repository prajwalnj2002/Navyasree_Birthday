# Cloudflare Workers preview (branch `feature/cloudflare-workers`)

Built with the OpenNext adapter (`@opennextjs/cloudflare`). Vercel/master are unaffected.

Dashboard settings (Workers & Pages > the Worker > Settings):
- Build command: `npx opennextjs-cloudflare build`
- Deploy command: `npx wrangler deploy` (use `npx wrangler versions upload` for non-production branches)
- Secrets (Variables and Secrets, type "Secret"): `AUTH_USERNAME`, `AUTH_PASSWORD_HASH`, `AUTH_SESSION_SECRET`, `CLOUDINARY_API_SECRET`
- Build variable: `NEXT_PUBLIC_WEB3FORMS_KEY`
- Never commit secrets; `.dev.vars` is git-ignored.

`wrangler.jsonc` sets `assets.run_worker_first` so the login check also protects files in `public/`.
