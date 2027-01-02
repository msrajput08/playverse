# Playverse Chess

Chess-only rebuild of Playverse. The old collection is preserved on the archive/playverse-v1 branch.

## Run locally

Use Node 24 and npm. Run `npm ci`, `npm test`, then `npm run dev`.
The development server uses an in-memory SQLite database and ignores identity headers. Use separate browser profiles to test casual matchmaking. The member tests simulate trusted identities. Hosted ChatGPT sign-in is available on the published Site only.

## Play

* Make a move as White or choose a side and a level. Stockfish runs in a local Web Worker. The two most accessible levels mix in random legal moves. Levels are difficulty presets without an official Elo calibration. Use arrow keys and Enter to play on a focused board.
* Review moves, download PGN, or go back to a position and choose **What if?** to try a variation against the computer. Use **Return to original game** to restore your board. The device keeps the last 20 completed local games. On a finished game choose **Analyze game** to run a short Stockfish search for each position. Select a turning point to replay it. Scores are approximate and can vary by device.
* Try the Daily Five each UTC day, solve mate-in-two lines, or work up the endless ladder. There are 253 mate-in-one and 120 mate-in-two starting positions. Scripts under tests generate positions from legal games. During practice a background worker simulates legal games to prepare the next puzzle. It checks for one mating move or a single forcing check that works against all replies. A position is marked consumed on Continue. The starter deck and generated positions are checked against the same history, including reflected boards and swapped colors. When the deck runs out the next puzzle waits for the generator. Previously solved daily positions are replaced for that player. Generation can take longer on slower devices. History starts with this release, stays in local storage for guests, and syncs for members. Clearing storage, simultaneous sessions and interrupted sync can cause repeats.
* Casual games pair two guests or members. Rated games require two signed-in players. Bullet, Blitz and Rapid each have an independent leaderboard starting at 1200 Elo with K=32. Nearest available rating is preferred. Both players must move before a game counts for Elo. After three rated games between a pair on the same clock in a rolling 24-hour period, further results between them are casual until a slot opens. An empty queue waits for another human.
* Use **Online → Casual → Invite a friend** to create a one-use challenge. Leave the host tab open and have your friend open the link in another browser or on another device. The invitation needs a host heartbeat within 45 seconds. Cancel to invalidate it. Private games are casual.
* A guest cookie identifies the seat for up to 30 days. Local board, device history, appearance and guest progress stay on this device. Signed-in players sync maximum ladder level, mate-in-two progress, daily results, puzzle count and bot wins. Guest and member stats are separate. The server stores game history and displays a generated alias until the player chooses a public username. Client-reported practice stats have no effect on competitive ratings.

## Player dashboard

Open **Account** or [Player dashboard](https://playverse.minty-12-shar.workers.dev/#dashboard) while signed in. Overview shows current ratings and practice progress. History combines replays on the device and up to 25 completed online games. Select **Set username** or **Edit** to choose a public name. Choose a nickname and keep personal information private.

Use **Friends → Add friend** with the exact username. Your friend can accept or decline. The menu beside a name lets you block further friend requests. To play together, select **Challenge**, choose a clock and confirm. Keep that tab open. The recipient can open **Friends → Join game** and confirm to start the clock. Friend challenges are casual and reserved for that account. General invitation links remain available to guests.

## Build and hosting

`npm run build` emits dist/client and an ES module at dist/server/index.js. Serve the static assets and POST /api/play on the same origin. Apply the Drizzle migrations under drizzle/ to a D1 binding named DB. Use the managed Sites identity gateway. On other platforms replace the identity adapter and strip the trusted oai-authenticated-user-id header from incoming requests. Never forward a client-provided identity. Static hosting alone cannot support online chess.

The Worker validates moves, measures clocks and finalizes expired games when a participant next requests the game. Pairing and outcomes use conditional transactional writes. The default board is 2D. The optional 3D table uses Three.js with original procedural geometry and falls back to 2D without WebGL 2. Change the viewing angle, material or board in Style. The public Cloudflare deployment sends account, online and leaderboard actions to the public game server. Its analytics and search configuration stay on that origin.

## Private fair-play review

On rated games, the Worker samples server-observed move times and compares decisions to a bounded tactical search after the first 12 plies. Automatic alerts and opponent reports on completed rated games enter fair_review. The screen relies on chess.js 1.4 internals. Retest before upgrading. Never sanction a player based on a score. The thresholds are experimental and have no measured real-world error rate. Network lag, forced lines and player strength can skew results.

For deeper review an authorized operator can export a private JSON array of finished rated matches from D1 for the same players and time control. Include id, mode, rated, result, white, black, moves and samples. Replace participant IDs with consistent pseudonyms. Keep the file outside source control. Run `npm run fair:review -- /private/path/matches.json 12` from the project root. The offline Stockfish pass measures top-one and top-three agreement, loss and timing across games. It filters checks, low choice counts, nearly equivalent moves and lopsided positions. It cannot change results or ratings. Delete exports when done.

## Repeatable load test

On Node 24 run `npm ci --prefix tests/load`, `npm run build`, then `node tests/load/run.mjs 2000 64`. The two arguments control simulated members and maximum in-flight requests. The harness uses the production Worker bundle in an isolated workerd process, a fresh local D1 database and loopback HTTP. It verifies pairings, moves, polling, idempotent results, seat release and rating totals. It omits the public network, managed authentication and provider quotas. Its throughput is specific to the test machine.

## Credits

Stockfish.js lite single-threaded 17.1 is distributed under GPLv3. The build copies its JS and WebAssembly unmodified from npm under shorter names. See [corresponding source and build instructions](https://github.com/nmrugg/stockfish.js/tree/602fd7e1a571a2be71f242942db90483731f2a1f) and the included /engine/COPYING.txt. Chess rules by chess.js. Typography by Outfit and Manrope. Icons by Lucide.

## Public board and static guest preview

[Open Playverse Chess](https://onlinechess-ten.vercel.app/) · [Cloudflare site](https://playverse.minty-12-shar.workers.dev/). Vercel uses the repository root and `npm run build:vercel` to serve `dist/vercel`. The public Worker still serves its own full frontend and the shared API and WebSocket relay. The guest-only bundle remains available with `npm run build:guest`. See [deployment notes](docs/operations.md#vercel-frontend) for origin and session requirements.

For the offline desktop and mobile browser suite run `npx playwright install chromium` and `npm run test:browser`. Alternatively set CHROME_PATH to an existing Chromium binary. No real matches or accounts are used.

## Release and operator guide

The public Cloudflare asset host and room relay and managed game Worker have distinct deployments. The [public site](https://playverse.minty-12-shar.workers.dev/) handles guest seats through the restricted guest bridge. The account and game service owns sign-in, matches and D1. Keep the managed hosting manifest private to its existing deployment checkout. Use the static output only on a public asset host. Never expose a Worker that trusts incoming identity headers directly to the internet.

* [Analytics, privacy, release and verification](docs/operations.md)
* [Embedding and host messages](docs/widget.md)
* [Portal builds and submission checks](docs/portals.md)

### Fast play and practice

- Enable **Appearance → Premove** to queue one move while a computer or online opponent thinks. Select a piece and destination or drag. The blue squares show the queued move. Cancel with Escape, right click or the cancel button. The move only runs if legal after the very next reply. Premoves default to off and are never persisted across reloads.
- After a finished game select **Analyze game → Move practice**. Stockfish ranks turning points. Drag the analysis chart to choose another position. Practice uses an independent board, and estimates are from the side making the retry. M indicates a forced mate in the engine search.
- Two connected players receive signed game updates over a hibernating WebSocket room. See [game room deployment](docs/operations.md#game-rooms). Older clients and disconnected rooms use bounded HTTP long polling on the existing Worker and D1. A waiting opponent gets up to eleven seat-scoped checks per request. The cadence counts database time and backs off during long turns. A changed snapshot includes public seat details in the same query. Background tabs check less often. The server retains control over clocks, results and move validation. Account for higher database reads when monitoring usage. Held polls include intentional wait time in API duration stats.
- After running *npm run build*, run *node tests/latency.mjs* to measure ten moves between two Chromium seats. Set CHROME_PATH if using a custom browser binary. The benchmark uses a local database, intercepts network requests and measures the frame after the remote board updates. Set PV_DB_DELAY_MS=45 to add a reproducible 45 ms delay to each read, returning write or batch. It does not measure real internet latency.

- A local move appears immediately. The live status confirms it after server validation. If the reply is lost, a fresh game snapshot confirms the exact move at that ply before the preview clears. The client never resubmits it automatically. The active clock displays tenths below ten seconds.
- New 3D boards default to 26° tilt. Appearance keeps your chosen angle and animation preference. Dragging skips the travel animation for the dropped piece. Castling moves the rook too. Reduced motion is respected in both board views. Dismiss the result with **View board** to inspect the position.

## Website publishing

See [AdSense preparation and the optional Cloudflare Pages build](docs/adsense.md) for the public pages, verification settings and release checks.
