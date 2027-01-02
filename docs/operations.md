# Operations

Use Node 24 and the lockfile. Deploy the managed Worker before releasing client changes. Preserve its existing DB binding, identity gateway and audience. The managed migration runner applies the ordered SQL files under `drizzle/`. For a separately managed D1 installation, back up first and apply unapplied migrations once in order. Migration 0003 adds counters, one preference table, two indexes and the nullable matches.started column. It never rewrites old games. If reverting, restore the previous app version and leave these additive schema changes in place.

## Owner access

Open [Analytics](https://playverse.minty-12-shar.workers.dev/admin/analytics/). The static landing page sends you to the authenticated game host. Sign in at top level. The Worker requires that exact host, both managed identity headers and a case-insensitive match with the server secret PLAYVERSE_OWNER_EMAIL. Missing configuration disables access. The dashboard HTML is bundled only in the Worker. The report and preference endpoints repeat the same check and reject cross-origin preference changes. No admin content is cached. The public static project, local Vite and arbitrary deployments cannot authenticate a dashboard. To rotate access, replace the managed secret and redeploy. Never set it through VITE variables.

Optional Cloudflare GraphQL reporting uses CF_ACCOUNT_ID, CF_ANALYTICS_TOKEN with read-only account analytics access and optionally CF_SCRIPT_NAME (default playverse) in the server environment. Redeploy after setting them. See [Workers metrics](https://developers.cloudflare.com/analytics/graphql-api/tutorials/querying-workers-metrics/). Missing access or plan limits are shown separately. Invocation totals can be sampled, overlap traffic or exclude static assets. Do not sum them with the other panels.

## Reading the numbers

All ranges include both UTC dates, up to 366 days. The chart metric changes when you select a card. Drag or use arrow keys on the day slider. CSV exports the current range's underlying nonempty groups. No account data, URLs, chat, board positions, IP addresses or stable browser IDs are in the counters.

* Public page requests count successful HTML GETs on the public game and embed routes from rollout onward, including reloads and potentially bots. The edge Worker skips identifiable prefetches, background cache fills, non-document assets, private paths and offline opens. It passes a headerless increment to the TRAFFIC Durable Object after serving HTML. The new playverse-pages-v1 Wrangler migration adds one SQLite object class alongside existing rooms. It stores one UTC day and total per row, without IDs, URLs, client headers or per-request records. No D1 migration is needed. Keep the run_worker_first patterns in sync with the catalog. Each eligible HTML load uses a Worker invocation and a background counter call, so monitor the free quotas. A failed count never delays game loading.
* The owner report reads totals with a signed 30-second date-range grant from the existing authority. The edge verifies the signature and grant type with the existing pinned public key. A failed read shows Unavailable. The public_request CSV metric is separate from request on the game host. No historical backfill or unique visitor estimate is made.
* Game host requests count game Worker page handlers only. Game API totals measure POST requests including polls, grouped by route and HTTP status class. The mean measures Worker handling before the background counter write, excluding client networking. Report time includes D1 and any Cloudflare lookup. This is a current check, not an uptime monitor. Writes are best effort. Set edge rate limits on the public events endpoint if available.
* Online starts use successful D1 pairings. Finishes use the final update of games with a result. They are counted by event date, so starts and finishes can differ. Only finishes are available for pre-migration matches. Missing counters before rollout aren't evidence of no traffic.
* Optional browser views, channel, local game activity, puzzles and engagement require a positive choice in Analytics settings. Global Privacy Control and Do Not Track suppress collection. Changing to Decline forgets the local return day and stops new events. Google Tag Manager has its own configured destinations and runs only on consenting main pages. Never include invitation data in analytics. The owner pause switch rejects new optional D1 writes without interfering with gameplay, consent choices or separate tag configuration.
* Visible sessions end on hide or exit and are capped at 24 hours. A return means the consenting storage area was observed on an earlier UTC day. Clearing or partitioning storage and interrupted page exits affect these estimates. No person-level or unique visitor count is inferred. The server stores only daily counts and total milliseconds. Aggregate history remains until removed by the database owner.
* Referral hosts are categorized locally. Distribution uses embed or allowlisted utm_source values (itch, playgama, crazygames, poki, gamepix, y8, gamedistribution). Public events are client reports and can be lost or spoofed. Isolated portal games send no events to our API. Use publisher consoles for their internal play counts.

## PWA and checks

Deploy the static output with HTTPS, the generated sw.js and the manifest at the origin root. Allow the first successful online load to finish before disconnecting. The cache includes local fonts, scripts, boards, generator and Stockfish. Public localized game routes can use the cached shell offline. Online play, accounts, rankings, external links, analytics and sharing require connectivity. Only allowlisted assets are cached. A new content hash creates a new cache. Updates install silently. The current game is never reloaded for an update. The browser activates the new offline cache after the last tab using the previous worker closes. Online navigations revalidate the HTML. Long-running tabs check for updates on return after an hour. Install through the browser menu where supported.

Run node tests/load/traffic.mjs after installing the tests/load dependencies to check public totals with disposable local storage. Run npm test, npm run build:guest, npm run test:delivery, npm run test:routes, npm run test:browser and npm run test:portals. Set CHROME_PATH to Chromium when using a standalone installation. Browser tests use isolated origins and disposable data. The delivery suite covers opt-in, withdrawal, widget messaging, chart access, owner simulation, CSV, cache exclusions and offline play. Inspect a real signed-in owner session separately. The loopback performance harness is documented in the main README. Do not point it at production.

## Game rooms

The managed game Worker keeps D1, guest and member authentication, the chess rules, rating changes and clocks. POST requests still commit moves there. The public Worker in edge/index.js serves the public client build and routes /api/room to a SQLite-backed Durable Object per game. Portal archives and embedded games do not subscribe.

1. Deploy the authority with PLAYVERSE_ROOM_SIGNING_KEY set as a secret P-256 private JWK. The pinned public verification key is in edge/index.js. On rotation, publish the corresponding public key on the relay. Never pass a private key to the frontend, logs, Git or the public Worker.
2. For the public playverse Worker run npm ci and npm run build on Node 24. Deploy only dist/client as static assets. The dist/server bundle belongs to the managed identity gateway and must stay outside the public assets directory. The separate build:guest command remains available for offline guest hosts. Deploy from the repository root with npx wrangler deploy using wrangler.jsonc. Keep its ROOMS binding and SQLite migration. No D1 migration is required. Use --dry-run to validate before deploying. The account gateway and /api/play stay on the managed origin.
3. Join a private match from two different browser profiles. A Live indicator with the WebSocket tooltip on **both** seats confirms pairing. Test a move, a chat message, a disconnect, a reconnect and a result. An ordinary Live label alone can indicate HTTP fallback.

Only a current participant receives a signed 30-minute subscription. The browser sends the ticket as a WebSocket subprotocol over TLS. Do not log handshake headers. Both the direct server notification and a client-forwarded copy carry a signed, short-lived server snapshot. The room verifies signatures, scopes updates to the exact match and suppresses duplicate versions. Attachments survive hibernation. The room stores no game history. The client checks the authoritative position after pairing, on visibility changes, near clock expiry and at intervals of up to 12 seconds. A missing key, unsupported room or unpaired opponent leaves normal HTTP synchronization available.

For an isolated test run npm ci --prefix tests/load and npm run build. Set CHROME_PATH to Chromium and compare PV_ROOMS=1 PV_DB_DELAY_MS=45 node tests/latency.mjs against PV_DB_DELAY_MS=45 node tests/latency.mjs. The harness connects two intercepted Chromium sessions to local workerd with disposable keys, tests event forwarding and reconnect, and reports the first opponent frame. It excludes WAN routing and uses simulated database delay. The direct publish route and socket delivery are also tested independently. CPU, API writes, room duration and request quotas depend on traffic. Watch account usage before increasing distribution.

## Email player accounts

The Cloudflare website serves /account/ as an isolated entry point with no analytics.
The player can register, log in, log out or recover access with a single-use code.
Each email is an unverified, case-insensitive login identifier. There is no outbound email,
inbox verification or automatic account linking. Do not send mail or grant ownership
based on these identifiers. Managed identities and the analytics owner gate are unchanged.
Existing players must use their original sign-in to reach their previous history.
Portal ZIPs and embeds remain guest-only.

Deploy the game service with migration 0004 and a persistent random 32-byte or
longer PLAYER_KEY secret before releasing the public Worker. Keep that secret stable.
It keys email lookups and credential verifiers. Losing or overwriting it would lock
players out. Rotation would require a separate migration plan. Never log request
bodies, session headers, cookies, proofs or recovery codes.

The public Worker proxies only the two player routes. Its opaque 14-day session
cookie is Secure, host-only and HttpOnly. The readable random change marker only
detects account switches. The server looks up a digest of the session and checks
the current account generation on every member request. A password reset rotates
the recovery code and invalidates all previous generations. Password derivation uses
browser PBKDF2-SHA256 (600k iterations, scoped to the login), followed by independent
server PBKDF2-SHA256 with a random salt (100k iterations) and a secret HMAC.
Treat the browser proof as password-equivalent. Registration may reveal that a login
identifier is taken. Do not use account creation as evidence of verified email.

Run npm test and npm run build, then node tests/account-browser.mjs with Playwright
Chromium available. The browser test uses a disposable local database and intercepts
all traffic. Run a Wrangler dry run to check the public bindings. A public-domain
cutover also requires updating the origin allowlist and player links.

## Player dashboard and sessions

Apply additive migration 0005_player_dashboard after 0004 on the game service before shipping the public client. Existing aliases and accounts are preserved. Names use an ASCII letter first, then letters, digits or underscores, with 3–20 characters in total. The normalized name has a unique index. Local progress continues to use the initial alias. Player IDs, ratings, history and friend relationships are independent of renames.

Only members may send requests, manage contacts and reserve friend challenges. Each pair has one relationship. The receiver can accept or decline. Either participant may remove a friend or block further friend requests and challenges. Blocking does not filter public matchmaking. Declined, cancelled and removed requests have a 24-hour cooldown. The service allows 15 add attempts and 6 rename attempts per player per ten minutes. Relationship references rotate when a new request starts. Claims recheck both participants and the accepted relationship in the match insertion statement.

The account badge shows incoming requests and game challenges on sync. Opening the dashboard, returning to the tab and manual refresh update the list. Visible dashboards refresh every 12 seconds. No contact import, inbox delivery or push notifications are required.

The email session marker is checked on focus, storage changes, page restoration and API calls. An expired session can only invalidate its corresponding marker. A history outage leaves a loaded player profile available. The existing-account link remembers that host preference for up to 14 days in this browser. Choosing email sign-in clears it. Credentials never move between the two browser origins. Old signed-in tabs may need a reload after release.

## Vercel frontend

Use Node 24, repository root, Other framework and the build and output settings in vercel.json. Only dist/vercel belongs on Vercel. Never upload dist/server, D1 credentials, signing keys or admin secrets to the static host.

1. Confirm the production alias of the Vercel project before enabling its origin on Cloudflare. The configured production alias is `https://onlinechess-ten.vercel.app`. If Vercel assigns another hostname, set the exact HTTPS origin in src/hosts.js and rebuild both hosts. No wildcard origins. Preview URLs run with guest capabilities.
2. The public Worker needs the /api/frontend/* routing rule in wrangler.jsonc. The four external rewrites keep member and login requests on the browser's origin and forward only their designated operations. The relay validates short-lived signed tickets on the existing Cloudflare WebSocket endpoint. No database migration is needed.
3. Confirm a fresh email sign-in, a second tab, a private invitation and Live on both devices on the assigned domain. Check logout and recovery. Browser cookies, local game history, analytics choices, PWA installation and guest seats are per origin. Sign in with the same credentials to access the existing server profile. Previously issued links continue to open the original host.
4. Consented analytics events pass through the bridge. The anonymous Cloudflare page counter only measures HTML served by that Worker. It excludes static Vercel page views. The owner dashboard remains on its original protected host.
5. To roll back the frontend, use the previous Vercel production deployment or keep using the existing Worker site. Remove the old origin from the relay and proxy before relinquishing the Vercel domain.

Run npm test and npm run test:vercel with Playwright Chromium installed. The browser tests reproduce the configured rewrites locally. For local WebSocket integration run npm ci --prefix tests/load, node tests/load/account.mjs and PV_ROOMS=1 node tests/latency.mjs --vercel. These tests use disposable data and do not measure public network latency.

### Verify a shared release

Connect both production projects to the main branch of `msrajput08/playverse`. Push once. The Vercel project can keep the name `onlinechess`. Do not push a duplicate commit to a second repository. The Worker uses `npm run build` and the root Wrangler configuration.

After both builds finish, run `node tools/verify-release.mjs` from a clean checkout of the deployed commit, or pass the full commit SHA as the first argument. This read-only check requests both release markers and the matching start pages. If CI has neither a commit environment variable nor Git metadata, the marker contains null and verification fails. Check the provider build logs before retiring a previous deployment source. The managed account service is released separately.
