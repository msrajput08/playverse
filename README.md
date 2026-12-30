# Playverse

A browser arcade with 54 games and interactive activities. Play immediately as a guest, or use an optional nickname and password to sync favorites, completed rounds, best scores and badges.

![Playverse lobby](docs/lobby.webp)

[Phone layout](docs/phone.webp) · [Chess on a phone](docs/chess.webp)

## Run locally

Use JDK 21, Maven 3.9 and Node.js 24 with npm. On Windows run `start.cmd` from the checkout. Use `start.cmd rebuild` after pulling changes. The script caches the packaged app between runs.

For a manual build on Windows, macOS or Linux run these commands in the repository root.

```sh
cd web
npm ci
npm test
npm run build
cd ..
mvn clean package
java -jar target/playverse-0.1.0.jar --server.address=127.0.0.1
```

Open [localhost:8080](http://localhost:8080). The Spring Boot jar includes the built frontend. The first run creates a local H2 database under `data/`. Keep this directory private. Set `DB_URL` to a PostgreSQL JDBC URL and set `DB_USER` and `DB_PASSWORD` to use an existing dedicated PostgreSQL database instead. The app creates its players table on startup.

For frontend development run the server as above and use `npm run dev` inside `web/`. Vite proxies API and room requests. Rebuild the jar to serve frontend changes on port 8080.

## Play together

1. Choose Chess, Color Rush, Tic-Tac-Toe, Four in a Row, Reversi, Last Crystal, Quick Draw, Number Clash or Typing Race.
2. Choose Computer, Same device or Private room. Color Rush is an original color and number matching game.
3. For a private match, open the invite URL in a second browser window. A QR code is available for a second device when the server is reachable on both devices. A localhost invite only works on the host computer.
4. Keep both windows open. Leaving or restarting ends the room. Treat the link as private. No chat, public matchmaking or profile directory is provided.

Find the Impostor, Silent Movie and Dots & Boxes are local group activities. The daily challenge rotates by UTC date. The quiz bank is finite. Generated Sudoku, maze, arithmetic and logic variations use seeds and may repeat. Brain games are for recreation. Lab simulations are simplified teaching models.

## Test

Run the following from `web/`. Browser checks require the packaged application on localhost:8080 and create and remove a temporary account. Use a test database.

```sh
npm test
npx playwright install chromium
node test/browser.mjs
```

Set `CHROMIUM` to use an existing Chromium executable. The smoke test opens every catalog entry, checks narrow-screen controls, tests sign-up and synced favorites, deletes the test profile, and plays an invite-only match in two independent browser contexts. It does not exercise every game to completion. Unit tests cover game outcomes, generated maze paths and Sudoku solvability.

## Project layout

| Path | Purpose |
| --- | --- |
| web/src/catalog.ts | Catalog IDs, categories, rules and seeded randomness |
| web/src/main.tsx | React lobby, search, daily play, account and player views |
| web/src/rules.ts and Duel.tsx | Local and remote two-seat game rules, chess.js, bots and room lifecycle |
| web/src/Puzzle.tsx and puzzles.ts | Logic, creative tools and puzzle generation |
| web/src/Quiz.tsx, Studio.tsx and Lab.tsx | Riddles, party games, simulations and science |
| web/src/Arcade.tsx, Break.tsx, Solar.tsx and Blocks.tsx | Canvas, Phaser, Three.js and Matter.js activities loaded on demand |
| src/main/java/playverse | Spring Boot API, Spring Security, JDBC and WebSockets |

## Release scope

This is a development build. Guest stats use IndexedDB. Account profiles are separate and progress updates use last-write-wins. No mid-game resume, password recovery, friend list or public leaderboard yet. Hindi and Marathi cover lobby navigation and filters. Game content and most other controls are English. The first release includes a subset of the longer-term catalog.

Private rooms run in memory on a single server. Browser clients enforce game rules and report scores. This is suitable for casual matches with trusted friends. For public competitive play move game state, hidden cards, scoring and timers to authoritative server logic. Add request throttling, resource limits, monitoring, backup and restore tests, secure HTTPS configuration, privacy review for young players and production accessibility testing before public operation. No ads or payment integration is enabled.

## Vercel guest preview

Import the repository at its root. The tracked vercel.json installs the web dependencies, runs the guest build and serves web/dist. This build keeps all activities, device-local progress, bots and same-device play. The Guest button opens personal progress. It skips the Java API and hides network rooms and account controls. Use the Spring Boot package above for those features.
