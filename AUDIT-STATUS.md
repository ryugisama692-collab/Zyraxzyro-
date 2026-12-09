# Zyroxzyra rebuild — audit checkpoint

Date: 2026-12-10
Branch: audit/zyroxzyra-rebuild-2026-12-10

## Recovery and preservation
- Recovered the Studio HTML from the repository main branch: `ZyroXzyra_Studio_dengan_Zyra_AI.html` (1,859,981 characters).
- Recovered the AI backend source from the repository main branch: `api-worker.js` (10,046 characters).
- Preserved copies in this audit branch:
  - `backups/recovered-main-html-from-github-main.html`
  - `backups/recovered-api-worker-from-github-main.js`
- The live main Cloudflare Worker is intentionally in maintenance mode (version 45, HTTP 503 expected).
- The previous live Worker version 44 remains listed in Cloudflare version history. Its metadata confirms the D1 binding was present. This checkpoint does not claim the version's source code has been exported.
- D1 schema and aggregate row counts were inspected read-only. No database writes or deletions were made.

## Findings confirmed from the recovered frontend
- The Studio HTML contains a consent gate, not the Google sign-in or package-selection flow.
- The HTML contains no Google OAuth client ID, no obvious login/package page, and no localStorage-based account/session flow.
- The Zyra AI form has a submit handler that calls `preventDefault()`; a normal form navigation is therefore not explained by the visible handler alone.
- The chat client posts to the AI Worker `/api/chat` endpoint and requests streaming responses.
- The Studio generator posts to the AI Worker `/api/generate` endpoint.
- The AI client currently depends on the stream being SSE and parses each `data:` line. This needs end-to-end testing against the deployed AI Worker.
- No obvious hard-coded OAuth private key, API key, Stripe secret, or Xendit secret pattern was found in the recovered frontend/backend source scan. This is a pattern scan, not a full secret audit.

## D1 read-only snapshot summary
- Tables include users, sessions, orders, vouchers, voucher_redemptions, admin_voucher_requests, change_requests, usage_events, and site_settings.
- Observed counts: users 5; sessions 2; orders 0; vouchers 3; usage_events 4; change_requests 0.
- Existing plan assignments include rakyat, bangsawan, and raja.
- Owner account email lookup succeeded; the role summary shows one admin-flagged account.
- No personal row contents, session tokens, or voucher codes are included in this report.

## Work still required before production release
1. Recover/export the exact pre-maintenance main Worker source or reconstruct its routes from a verified source; do not replace it with an unverified rewrite.
2. Audit Google OAuth callback, session creation/expiry, owner/admin authorization, and CSRF/origin handling.
3. Audit package selection, plan entitlements, quotas, renewal/reset rules, and UI visibility.
4. Audit payment order lifecycle; keep Xendit/QRIS disabled until explicitly configured and tested.
5. Audit admin change-request approval flow and ensure only the owner can approve.
6. Fix and test Zyra AI chat streaming and storyboard generation end to end.
7. Test Studio rendering, animation duration limits, downloads, mobile layout, and browser compatibility.
8. Add automated smoke tests and verify the Netlify deployment separately; it is not controlled by the Cloudflare Worker maintenance page.

## Release rule
Do not remove maintenance mode or announce completion until the restored/rebuilt Worker, AI backend, auth, package page, role controls, D1 behavior, and Studio flows pass their tests.

## Additional high-priority security finding
- The recovered Studio HTML calls the AI Worker directly from the browser at `https://zyraxzyro.ryugisama692.workers.dev/api/chat` and `/api/generate`.
- The recovered AI Worker source exposes those endpoints without an application session check, plan check, quota check, or rate limit. CORS is also wildcard.
- Therefore the current frontend-to-AI architecture can bypass any package/plan restrictions implemented only in the main Worker. This is a confirmed design gap in the recovered source and must be fixed before release.
- Required fix: route all AI requests through authenticated same-origin main-Worker endpoints; verify session, user status, plan entitlement, daily usage and rate limits there; protect the AI backend with a server-only service binding or secret; never place the secret in browser code.
- Do not enable the public AI endpoints in production until this protection is implemented and tested.

## Agreed package rules recovered from prior project decisions
- Rakyat: free; restricted model selection; no Zyra AI; 2 animation renders per 24-hour cycle, each up to 2 minutes.
- Bangsawan: Rp50,000; expanded model access; Zyra AI enabled; 1–10 videos/day (each max 2 minutes); 40 Zyra AI tokens/day; one chat message consumes one token.
- Raja: Rp99,000; all standard features; 100 Zyra AI tokens/day.
- Admin: trusted staff role; access to all models and presets; unlimited daily Zyra AI credits and renders; max render duration remains 2 minutes. Admin stays below Owner and cannot alter core system, plans, payments, or Owner access without Owner approval.
- Owner: full authority, including approving/rejecting important Admin change requests.
- Payment status: paid plans are temporarily activated by package-specific vouchers; QRIS/payment gateway is not to be enabled yet. Voucher validation must enforce package, usage limit, and expiry.
