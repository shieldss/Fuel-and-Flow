# Fuel & Flow accounts — staged rollout

This is an independent account Worker. It does not replace the private sync,
push or MCP/coach Workers. The PWA still works offline without an account.
This release is **not configured for deployment** out of the box.

## Google and Cloudflare configuration

1. In your Google Cloud project, configure the OAuth consent screen and a **Web application** OAuth client. Add the exact HTTPS web origin of the PWA (currently https://shieldss.github.io). Prefer a dedicated origin for a production health app: projects on the same origin share browser storage and script trust. The client ID is public; this flow does not need a Google client secret or Google Drive access.
2. Copy `account-worker/wrangler.example.toml` to `account-worker/wrangler.toml` outside version control or use a private local config. Set `APP_ORIGIN`, `GOOGLE_CLIENT_ID` and the allowed stable Google subject ID(s) or authoritative verified Gmail/Workspace address(es). Keep public signup off and health sync disabled initially. A subject ID is preferred over email because email can change.
3. From a trusted terminal authenticated to your Cloudflare account, create two independent random 32-byte hexadecimal keys (for example `openssl rand -hex 32`). Store each in a secure password manager. Set them via `npx wrangler secret put ACCOUNT_MASTER_KEY --config account-worker/wrangler.toml` and `npx wrangler secret put ACCOUNT_AUTH_KEY --config account-worker/wrangler.toml`. Never commit, paste into the PWA, or expose either key. Retain a secure backup of the master key; losing it makes the cloud diary unreadable. Rotation requires a deliberate re-encryption migration, not replacing the secret.
4. Deploy a staging Worker with `npx wrangler deploy --config account-worker/wrangler.toml`. Set the public HTTPS Worker origin and the matching Google Web OAuth client ID in `account-config.js`. If hosting/staging origin differs, update allowed Google and Worker origins. Test in staging before merging or deploying production. Keep Google sign-in discoverable in More → Backups & data.
5. Test two allowed Google accounts, two browser profiles, expired/replayed sign-in, offline edits, sign-out/revocation, first-sync conflicts, an empty new browser, backup export, large diary, and compare existing meal-plan and coach flows. Validate actual Cloudflare Durable Object transactions and GIS popups on Android/desktop. Add authentication endpoint rate limits (Cloudflare managed rate limiting or equivalent), account deletion/export and session/device management before enabling public signups. No health data should be sent until the separate consent and deletion workflow is implemented and verified.

## What is stored

Google signs identity tokens; the Worker checks signature, issuer, audience,
expiration, issued-at, nonce and its private allowlist. The account is addressed
by a SHA-256 digest of the stable Google subject, never an email-supplied
identifier. An opaque bearer session is issued (web 24 hours, Android 30 days
with rotation); only a hash of its secret is stored server-side. Web sessions
are held in sessionStorage, so reopening/installing another browser may require
sign-in again. Sign-out revokes that session, not the Google account.

A separate SQLite-backed Durable Object stores each account. Diary records
are encrypted before storage using AES-256-GCM, a fresh IV, per-account HKDF
key derivation from the Worker secret, and authenticated account/kind/revision
metadata. Authenticated reads decrypt on the Worker; this is **managed
encryption, not end-to-end encryption**. Operators with the Worker secret
and ciphertext can decrypt. HTTPS protects transport; do not log tokens,
health data or diary bodies. Local browser data remains unencrypted by this
scheme, including the local merge baseline. Sign-out retains the local diary,
and a linked browser profile cannot switch to a different account without
a deliberate export and clearing app-site storage. Do not use a shared browser
profile. A failed network logout may leave the server session alive until expiry.

Sync includes the diary, meals, plans, groceries, hydration, training, macro
goals, profile, appearance and normal settings. Backup timestamps/reminders,
food lookup endpoint, private sync/push/coach credentials and ChatGPT sharing
consent remain device-specific. The existing revision-based three-way merge
previews conflicts and uses compare-and-swap writes. Accounts do not change
the JSON meal-plan import format.

## Migration (explicit, reversible locally)

On the original device, use the current private sync to reconcile your diary
and download a full backup. Forget private pairing **on that device only**,
then sign in using Google and preview the first account sync. Confirm the
merged data only after reviewing any conflicts. Repeat for other devices
using the same account, preserving independent local edits as needed. Do not
run both sync modes in the same browser. Keep the old Worker and backup until
verification succeeds; no legacy data is automatically deleted. Automatic
meal-plan receipt waits for successful account sync if the browser is linked.

## Versioned API

All paths HTTPS; JSON; successful authenticated replies use no-store.
The client must not submit an account ID to select whose data is read.

- POST /v1/auth/challenge — body `{"client":"web"}` (web origin) or
  `{"client":"android"}` (native); returns signed challenge and 5-minute nonce.
- POST /v1/auth/google — body `{"challenge":"...","idToken":"..."}`;
  returns accountId, scope, token, expiresAt (epoch milliseconds), email/name.
- GET /v1/account — validates bearer session and returns accountId/scope.
- POST /v1/auth/logout — revoke current session.
- POST /v1/auth/refresh — rotate an unexpired native session.
- GET /v1/diary — web scope only; returns `{rev:0,record:null}` for new account.
- PUT /v1/diary — web scope only; `{rev,record}`, returns next rev or HTTP 409.
- GET/PUT /v1/health/snapshot — reserved, disabled by default, only for a
  later consent-gated Android companion. Not a complete Health Connect API.

## Fuel & Flow Connect integration contract (future separate Kotlin app)

Register an Android OAuth client in the same Google Cloud project using the
actual Android application ID and signing certificate SHA-1 (debug and release
as appropriate). Use Android Credential Manager / Google ID to request a token
with the **same Web OAuth server client ID** and challenge nonce above.
Exchange over HTTPS; never store a Google ID token, password, or Worker key in
the APK. Store the revocable application token with Android Keystore-backed
encryption; disable backup of credentials. Sign-out must clear token, queued
uploads and background work; show expired session and require reauthentication.

The native scope cannot read or write the diary endpoint. Health permissions
are separate, app-local and explicit. Before implementing uploads, define
source-aware record identifiers, update/delete tombstones, incremental Health
Connect changes tokens, timezone handling and deduplication; never sum
overlapping device totals. Design WorkManager jobs with constraints/backoff,
consent gating, foreground sync, status, account disconnect and data deletion.
The experimental snapshot schema is version 1, timezone, up to 90 unique
calendar dates, optional steps, sleepMinutes, weightKg, exerciseMinutes.
It is revisioned but is not a production incremental import contract.
Dashboard provenance/manual override and APK installation are subsequent
work. Do not enable ENABLE_HEALTH_SYNC or distribute an APK from this phase.

## Tests

Run `npm test`, including `tests/account-sync.test.js`. New tests exercise
cryptographic binding, synthetic signed Google tokens, scope, nonce replay,
revision conflicts, hashed sessions, settings exclusions, disabled health
uploads, and bearer transport. The memory storage double is not a substitute
for deployed Cloudflare transaction and Google end-to-end tests.
