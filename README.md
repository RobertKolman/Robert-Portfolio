# Robert Kolman portfolio

React/Vite bilingual portfolio based on Robert's previously supplied LinkedIn Profile.pdf. Historical roles have not been independently reverified. Interactive dashboard data is illustrative.

## Development
Node 24. `npm ci`, `npm run build`, `npm test`. Full preview: `npm run preview:full`.

## Contact by email
POST /api/inquiries validates the form and forwards it through Resend to KolmanRobert@seznam.cz. The visitor is Reply-To; sender is CONTACT_FROM. No inquiry database or disk is used. Success means the provider accepted the message, not confirmed inbox delivery. Email provider and mailbox retention still apply.

Set RESEND_API_KEY and CONTACT_FROM as server secrets. CONTACT_FROM must be a sender permitted by Resend, normally on a verified domain you own. Never put secrets in Vite variables or source. Without configuration the form reports failure and offers the direct email link. Honeypot and validation are present; provider limits apply. Dedicated public anti-abuse protection should be configured before opening a heavily trafficked endpoint.

## Render
Dockerfile and render.yaml define a free web service with no persistent disk. Import this folder as the repository root, configure the two required environment values, and deploy. PUBLIC_ORIGIN must be set to the canonical HTTPS origin when using a custom domain; otherwise RENDER_EXTERNAL_URL is used.

For this portfolio, set `PUBLIC_ORIGIN=https://kolmanrobert.cz` in the Render service's Environment settings and redeploy. The Blueprint contains this value, but services created manually do not automatically import changes to render.yaml. A mismatch between the browser's Origin and this configured origin returns 403 forbidden before contacting Resend. Open the canonical domain without www; alternate domains should redirect to it.

Language defaults to Czech. The browser's primary preferred language (`navigator.languages[0]`, falling back to `navigator.language`) selects Czech for `cs` and `sk`, and English for other languages. Missing language information falls back to Czech. OS language is used only insofar as the browser exposes it. An explicit flag selection persists and takes priority. Location and IP country do not affect language.

The former db/ and drizzle/ files are unused historical scaffolding; no migrations run. Local preview test records from the earlier version are ignored in .dev-data and are never included in deployment.

## Sites
The same Worker can run on Sites with RESEND_API_KEY and CONTACT_FROM configured. D1 is disabled. Production publication has not yet been completed.
