# Distribution builds

Run npm ci on Node 24 with the zip executable on PATH. Run npm run build:portals for all targets or use the commands below. Upload the contents of a single dist/PlayVerse-TARGET.zip as an HTML5 game. Each archive starts with index.html at its root and includes relative assets, local fonts, Stockfish.js lite single-thread WASM, license files and the source reference. Serve over HTTPS with application/wasm and JavaScript MIME types. Opening from file URLs will block workers.

Portal games support computer, local, 2D, optional WebGL 3D, puzzles, timed challenge and language controls. Online accounts, network matchmaking, rankings, external sharing, web analytics and web service worker registration stay outside the portal builds. Guest persistence depends on host storage policy. A blocked SDK falls back to guest play. Playgama uses memory only if Bridge storage is unavailable.

| Command | Integration and release check |
| --- | --- |
| npm run build:playgama | [Bridge required steps](https://wiki.playgama.com/playgama/bridge-sdk/api) and [qualification](https://wiki.playgama.com/playgama/game-requirements/technical-requirements). The official stable v2 script is first in head. The root JSON config declares level_completed. Storage restoration precedes app import. Progress reflects initialization, restored state, imported game and first interactive frame. Check platform language, saves after relaunch, audio, pause, game_ready, gameplay messages and supported interstitials in Qualification. |
| npm run build:itch | [HTML5 upload](https://itch.io/docs/creators/html5). Select HTML, playable in browser, responsive iframe and fullscreen. No SDK or external runtime asset needed. |
| npm run build:crazygames | [SDK v3](https://docs.crazygames.com/sdk/intro/) handles init, settings, loading and gameplay start/stop. Test basic launch in the developer portal. Validate any full-launch ad or save requirements separately. |
| npm run build:poki | [Poki HTML5 SDK](https://developers.poki.com/guide/sdk-html5) handles init, loading finished, gameplay and commercial breaks. Validate in Poki Inspector and obtain publisher acceptance. |
| npm run build:gamepix | [GamePix v3](https://partners.gamepix.com/sdk/doc/javascript) uses manual loading, game start, pause/resume and interstitials. Run the Testing Toolkit. |
| npm run build:y8 | [Y8 initialization](https://docs.y8.com/sdk/intro/). Supply Y8_APP_ID at build time to enable initialization. Without it the ZIP is a guest preview. No Y8 ads are requested. |
| npm run build:gamedistribution | [GD HTML5](https://github.com/GameDistribution/GD-HTML5) requires GD_GAME_ID at build time. This enables GD_OPTIONS, pause/resume and interstitial requests. Without an ID the ZIP is a guest preview. |

The build-time platform IDs are public identifiers. Never use dashboard passwords or secret tokens. Example for Bash
```sh
Y8_APP_ID="your-issued-app-id" npm run build:y8
GD_GAME_ID="your-issued-game-id" npm run build:gamedistribution
```

Test each archive on its intended platform before submission. No automated test confers approval. The local tests mock SDK callbacks. To test Playgama with the official package instead, set BRIDGE_JS to the absolute path of @playgama/bridge/dist/playgama-bridge.js and run node tests/portals.mjs playgama. The test intercepts the CDN URL, blocks real telemetry and the remote clock and uses a disposable browser. It never requests paid advertising.

Use **Pass & play** in the portal navigation for two people sharing one device. The game keeps this board separate from the Play tab. If an iframe blocks access to local storage, both games can still resume during the current session. Reloading that frame can clear unsaved games. The portal regression suite exercises both players and switches between the boards, including an itch.io frame with storage disabled.

For an existing HTML5 listing update its game file in place. Keep public play links stable. If you originally submitted a hosted link, check it before starting a new application. The downloadable portal editions have no remote matchmaking. Use the full website when describing or demonstrating online games.
