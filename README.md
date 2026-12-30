# Playverse Chess

Chess-only rebuild of Playverse. The old collection is preserved on the archive/playverse-v1 branch.

## Run locally

Use Node 24 and npm. Run `npm ci`, `npm test`, then `npm run dev`.
The development server uses an in-memory SQLite database and ignores identity headers. Use separate browser profiles to test casual matchmaking. The member tests simulate trusted identities. Hosted ChatGPT sign-in is available on the published Site only.

## Play

* Make a move as White or choose a side and a level. Stockfish runs in a local Web Worker. The two most accessible levels mix in random legal moves. Levels are difficulty presets without an official Elo calibration. Use arrow keys and Enter to play on a focused board.
* Review moves, download PGN, or go back to a position and choose **What if?** to try a variation against the computer. Use **Return to original game** to restore your board. The device keeps the last 20 completed local games. On a finished game choose **Analyze game** to run a short Stockfish search for each position. Select a turning point to replay it. Scores are approximate and can vary by device.
* Try the same Daily Five as other players each UTC day, solve mate-in-two lines, or work up the endless ladder. There are 253 mate-in-one and 120 mate-in-two starting positions. Scripts under tests generate positions from legal games. During practice a background worker simulates legal games to prepare the next puzzle. It checks for one mating move or a single forcing check that works against all replies. If a puzzle is not ready, play continues from the shuffled or mirrored starter collection. Positions may repeat.
* Casual games pair two guests or members. Rated games require two signed-in players. Bullet, Blitz and Rapid each have an independent leaderboard starting at 1200 Elo with K=32. Nearest available rating is preferred. Both players must move before a game counts for Elo. After three rated games between a pair on the same clock in a rolling 24-hour period, further results between them are casual until a slot opens. An empty queue waits for another human.
* Use **Online → Casual → Invite a friend** to create a one-use challenge. Leave the host tab open and have your friend open the link in another browser or on another device. The invitation needs a host heartbeat within 45 seconds. Cancel to invalidate it. Private games are casual.
* A guest cookie identifies the seat for up to 30 days. Local board, device history, appearance and guest progress stay on this device. Signed-in players sync maximum ladder level, mate-in-two progress, daily results, puzzle count and bot wins. Guest and member stats are separate. The server stores game history and displays generated aliases. Client-reported practice stats have no effect on competitive ratings.

## Build and hosting

`npm run build` emits dist/client and an ES module at dist/server/index.js. Serve the static assets and POST /api/play on the same origin. Apply the Drizzle migrations under drizzle/ to a D1 binding named DB. Use the managed Sites identity gateway. On other platforms replace the identity adapter and strip the trusted oai-authenticated-user-id header from incoming requests. Never forward a client-provided identity. Static hosting alone cannot support online chess.

The Worker validates moves, measures clocks and finalizes expired games when a participant next requests the game. Pairing and outcomes use conditional transactional writes. The launch version uses polling. It has no automated engine-cheat detection and has not been stress tested at high concurrency.

## Credits

Stockfish.js lite single-threaded 17.1 is distributed under GPLv3. The build copies its JS and WebAssembly unmodified from npm under shorter names. See [corresponding source and build instructions](https://github.com/nmrugg/stockfish.js/tree/602fd7e1a571a2be71f242942db90483731f2a1f) and the included /engine/COPYING.txt. Chess rules by chess.js. Typography by Outfit and Manrope. Icons by Lucide.

## Public board and static guest preview

[Open Playverse Chess](https://playverse-arcade.corkynashi128.chatgpt.site/). The optional Vercel guest build uses the repository root and `npm run build:guest`. It serves computer games, puzzles and pass-and-play locally. The Online button opens the hosted site for matchmaking, account services and rankings. The two origins have separate local storage.

For the offline desktop and mobile browser suite run `npx playwright install chromium` and `npm run test:browser`. Alternatively set CHROME_PATH to an existing Chromium binary. No real matches or accounts are used.
