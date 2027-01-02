import { sections, siteLinks } from "../src/siteLinks.js";
import { lessons, exercise } from "./lessons.mjs";

const email = "monty.08.raj@gmail.com";
const contact = `<a href="mailto:${email}">${email}</a>`;
const learn = lessons
  .map(
    ({ slug, title, description }, i) =>
      `<a class="lesson" href="/learn/${slug}/"><small>LESSON 0${i + 1}</small><strong>${title} →</strong>${description}</a>`,
  )
  .join("");

function contentFor(origin) {
  return {
    "/learn/": [
      "Practise opening defence, back-rank mates and knight forks with annotated positions, hints and solutions.",
      `<p>Look at each position before opening the hint. Choose a move, name your opponent’s strongest reply and decide what you expect to have left on the board. Then compare your calculation with the solution.</p>
    ${learn}
    <h2>Read the moves</h2>
    <p>Files run from a to h, and ranks run from 1 to 8. Find e4 by following the e-file up to the fourth rank. K stands for king, Q for queen, R for rook, B for bishop and N for knight. A pawn move starts with its file.</p>
    <p>In <strong>Nxd5</strong>, a knight captures on d5. A plus sign means check, and # means checkmate. In <strong>3…g6</strong>, the dots mean it is Black’s third move.</p>
    <h2>Review a game in five minutes</h2>
    <p>Finish a <a href="/chess-vs-computer/">computer game</a> and replay it before opening analysis. Find the first move where the reply surprised you. Write down the threat you missed. Now choose <strong>Analyze game</strong> and compare your idea with the suggested move. On the graph, a rise favours White, even if you played Black.</p>
    <p>Return to the position before the mistake and try <strong>What if?</strong> to play your alternative. Check whether the same threat still works. Pick <strong>Return to original game</strong> to compare the lines, or download the PGN to keep your game.</p>`,
    ],
    "/about/": [
      "How Playverse Chess combines local games, online matches and puzzle training in the browser.",
      `<p>Playverse Chess is a browser chess project for players who want to try a move, see the reply and play the position again. You can start without an account. For a first game, share a board with a friend or choose a side against the computer.</p>
    <h2>Choose a board</h2>
    <p><a href="/two-player-chess/">Two-player chess</a> lets you pass one device between moves. For a friend elsewhere, <a href="${origin}/chess-with-friends/">create a private challenge</a>. Keep the host tab open until your friend joins. A private match is casual, so it won’t change your rating.</p>
    <h2>What makes a puzzle?</h2>
    <p>Our practice deck starts with positions from simulated legal games. The generator looks for a unique mating move or a forcing check with a mate available after every reply. That second test matters. A tactic that works only when the opponent cooperates would teach the wrong lesson.</p>
    <p><a href="/daily-chess-puzzle/">Daily Five</a> changes at midnight UTC. For practice without a deadline, try the <a href="/learn/">annotated lessons</a> and then the <a href="/chess-puzzles/">puzzle ladder</a>.</p>
    <h2>Engines and credits</h2>
    <p>Playverse uses chess.js for move rules and runs Stockfish in your browser for computer play and review. Difficulty levels are practice settings. Short searches may miss a tactic, so try the line on the board.</p>
    <p><a href="https://github.com/nmrugg/stockfish.js/tree/602fd7e1a571a2be71f242942db90483731f2a1f">Stockfish source</a> · <a href="/engine/COPYING.txt">GPL-3.0</a> · <a href="/engine/NOTICES.txt">Software credits</a></p>`,
    ],
    "/contact/": [
      "Reach the Playverse Chess maintainer for help with a game, an accessibility issue, a privacy request or a lesson correction.",
      `<p>For support, feedback or a privacy request, email the Playverse Chess maintainer at <strong>${contact}</strong>.</p>
    <h2>Something went wrong on the board?</h2>
    <p>Include the game mode, browser, device, approximate time with time zone and the last move you saw. Describe what you expected and what happened. If a puzzle seems wrong, include the position and the alternative move you found. Crop personal details out of screenshots.</p>
    <h2>Account and privacy help</h2>
    <p>Use the subject “Playverse privacy” to ask about access, correction or deletion of your information. Mention your public username and sign-in method if relevant. We may need to confirm account ownership. Never send a password, recovery code, cookie or private invitation link.</p>
    <h2>Reporting a player</h2>
    <p>Use the report control beside a chat message or at the end of a rated match so the report is linked to the game. See <a href="/fair-play/">fair play</a> for how reports work. If the control is unavailable, email the approximate match time and clock setting privately.</p>`,
    ],
    "/fair-play/": [
      "What fair play means during a live game, when to use analysis and how to report chat or a rated match.",
      `<h2>Play your own moves</h2><p>In a live online game, choose every move yourself. Keep engines, opening databases, tablebases, automation and advice from other people out of the match. Save analysis for after the result. Hints and experimentation are welcome in <a href="/chess-vs-computer/">computer practice</a>.</p>
    <h2>Respect the clock and your opponent</h2>
    <p>Use one seat per game. Do not arrange results, farm ratings or run down the clock to pressure someone into quitting. If you are finished, resign. A draw offer needs your opponent’s agreement.</p>
    <p>Use chat for the game. Avoid harassment, spam, links and personal details. You can mute a conversation, report a message or block friend requests from a player in Friends.</p>
    <h2>Report privately</h2>
    <p>A strong move alone proves little. When a rated game ends, use the report option if you suspect outside help. The game service can compare move choices and timing to flag games for review. A flag does not automatically forfeit the game. Please <a href="/contact/">contact us</a> privately about a disputed result.</p>`,
    ],
    "/privacy/": [
      "What Playverse Chess processes for accounts, games, analytics and advertising, and how to control your information.",
      `<p>This policy covers the Playverse Chess website and its linked game and account services. For questions or requests, contact ${contact}.</p>
    <h2>Local games and online play</h2>
    <p>Your browser stores preferences, local games, puzzle progress and a guest identifier where needed. Computer analysis runs on your device. Online play sends a player or guest identifier, moves, clock information and game actions to our game service to pair players, enforce rules and keep match history.</p>
    <p>Your opponent sees your playing name, moves and messages. Usernames and ratings can appear publicly in rankings. The service stores match records, friend requests, blocks, progress, recent chat and reports. A match keeps up to 20 recent messages. Reported messages may be kept separately. Rated moves and timing may be reviewed for fair play.</p>
    <h2>Sign-in and support</h2>
    <p>Email sign-in uses your email as a login name. The service stores a keyed lookup value, credential verifiers and session records. It does not verify your inbox. A separate hosted login can provide an account identifier and email through the identity service. Support requests include your email and whatever you choose to send.</p>
    <h2>Hosting and measurement</h2>
    <p>Vercel and Cloudflare deliver the public websites. Cloudflare also handles game connections and forwards game requests. Our hosted game service processes requests and stores game records. Providers may process network information including IP addresses and browser headers to deliver requests and limit abuse. We count public game page requests, API performance and online game activity in aggregate.</p>
    <p>On the main game site, choosing Allow in Analytics settings enables optional measurement of views, referral categories, practice activity, time played and return visits. It also permits Google Tag Manager to load. Google may receive device and connection details and use cookies according to the tags configured. Decline stops new optional Playverse events. See <a href="/cookies/">cookies and storage</a> for controls.</p>
    <h2>Advertising and Google</h2>
    <p>Playverse does not currently load AdSense ads. If advertising is enabled, Google and other third-party vendors may read or place cookies and use web beacons, IP addresses and device identifiers to deliver and measure ads and detect invalid traffic. Google and its partners may use advertising cookies to personalise ads based on visits to this site and other sites, subject to your choices and applicable consent requirements.</p>
    <p><a href="https://policies.google.com/technologies/partner-sites">How Google uses data on partner sites</a> · <a href="https://myadcenter.google.com/">Manage Google ad personalisation</a> · <a href="https://optout.aboutads.info/">Participating vendors’ opt-outs</a>. Allowing analytics does not grant advertising consent.</p>
    <h2>Retention and requests</h2>
    <p>Local data can remain until replaced or cleared. Account, game and moderation records can persist after sign-out. They support recovery, history, ratings and abuse review. Aggregate totals remain until removed. To ask about access, correction or deletion, use the <a href="/contact/">private contact instructions</a>. Clearing browser storage does not delete server records.</p>`,
    ],
    "/cookies/": [
      "How to manage Playverse sign-in cookies, local chess history, offline storage and optional analytics.",
      `<h2>Staying signed in</h2>
    <p>The main site uses a secure session cookie for email sign-in and a separate random marker so other tabs can detect a change of account. These cookies last up to 14 days. A guest seat cookie on the game service can last up to 30 days. The main board may keep its guest seat in local storage across sessions.</p>
    <h2>Saved games and offline play</h2>
    <p>Local storage remembers settings, puzzle history and recent local games. The main site can also cache board files and the chess engine for offline practice. Different browsers and different website addresses have separate storage. Download PGNs you want to keep before you clear site data.</p>
    <h2>Change your analytics choice</h2>
    <p>Open the <a href="${origin}/">main board</a> and scroll below the game. Choose <strong>Analytics settings</strong>, then Allow or Decline. On a first visit these choices appear directly. Your browser remembers the selection. Global Privacy Control or Do Not Track suppresses optional measurement and may hide the prompt.</p>
    <p>Decline removes the local return-day marker and stops new optional events. Reload after finishing any active game to unload previously opened tags. Your browser’s site-data settings can remove existing cookies, local storage and caches. This can sign you out and erase guest progress. Basic server counters continue independently.</p>
    <p>For information about third-party advertising cookies and ad choices, read the <a href="/privacy/">privacy policy</a>.</p>`,
    ],
    "/terms/": [
      "Using Playverse Chess, protecting an account, sharing a challenge and understanding game results.",
      `<h2>Using the board</h2>
    <p>Playverse provides free browser games, lessons and practice tools. You can play locally as a guest. Online play requires a connection and an available opponent. Rated games require signed-in players. Our <a href="/fair-play/">fair play rules</a> apply to matches, invitations, usernames and chat.</p>
    <h2>Accounts and invitations</h2>
    <p>Choose a username you can share publicly. Keep login details and the single-use recovery code private. Save a new code after resetting your password. Share an invitation only with the intended player. Never use someone else’s account or interfere with their game.</p>
    <h2>Games and content</h2>
    <p>Connections can drop and clocks can continue during a disconnection. Save your own PGN if you need a lasting copy. Ratings describe results on Playverse. Engine evaluations and training levels are estimates.</p>
    <p>You can share your game records and lesson links. Respect other players’ privacy when sharing. The <a href="/about/">software credits</a> identify the licences for included components. Please <a href="/contact/">contact us</a> about errors, rights concerns or account issues.</p>`,
    ],
  };
}
export function lessonAd(base, path) {
  const kind = path === "/learn/" ? "native" : path.startsWith("/learn/") ? "lesson" : "game";
  const unit = (name) => `<div hidden data-placement="${name}"><small>ADVERTISEMENT</small><div data-creative></div></div>`;
  return `<aside hidden lang="en" dir="ltr" data-lesson-ad="${kind}" data-origin="${base}" aria-label="Advertising">
    <div data-inventory>${kind === "native" ? unit("native") : unit("desktop") + unit("mobile") + (kind === "game" ? unit("rectangle") : "")}</div>
    <div data-choice>
    <p>Allow Adsterra ads on games, results and lessons for 90 days? Its partners may use cookies, device data and your IP address to deliver and measure ads. <a href="/privacy/#adsterra">Privacy details</a></p>

    <button type="button" data-allow>Allow ads</button>
    <button type="button" data-dismiss>Decline</button>
    <button type="button" data-settings hidden>Ad settings</button>
    <small data-notice role="status"></small></div>
  </aside><script defer src="/lesson-ad.js"></script>`;
}

export function informationPages(base, gameHost = base, lessonAds = false) {
  const content = contentFor(gameHost);
  const pages = Object.entries(content).map(([path, [description, body]]) => ({
    path,
    title: sections[path],
    description,
    body,
  }));
  for (const lesson of lessons)
    pages.push({
      path: "/learn/" + lesson.slug + "/",
      title: lesson.title,
      description: lesson.description,
      body: exercise(lesson),
    });
  return pages.map(({ path, title, description, body }) => {
    const study = path.startsWith("/learn/");
    const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} · Playverse Chess</title><meta name="description" content="${description}">
<link rel="canonical" href="${base + path}"><link rel="icon" href="/knight.svg">
<link rel="stylesheet" href="/reading.css"></head>
<body><header><a class="brand" href="/"><img alt="" width="34" height="34" src="/knight.svg">Playverse Chess</a><a href="/learn/">Learn</a><a class="play" href="/">Play chess →</a></header>
<main><small>${study ? "CHESS PRACTICE" : "PLAYVERSE CHESS"}</small><h1>${title}</h1>
${body}
${path==="/privacy/"?`<h2>Traffic and diagnostics</h2><p>Public pages count visible document loads without an identifier. The Vercel site also uses Vercel Web Analytics, separately from optional Google tracking and ads. We skip these page measurements on private invitation links and when browsers signal Do Not Track or Global Privacy Control. The game server counts operational requests and completed games. Where available, it groups matches by country and by the site that paired the players.</p><p>Optional analytics records broad browser and device categories, campaign groups, visible time, return days, puzzle attempts, game results and ad script delivery events. A first and last visit day are stored in this browser. Decline through Analytics settings to stop collection and clear these dates.</p>`:""}
${lessonAds && ["/privacy/", "/cookies/"].includes(path) ? `<h2 id="adsterra">Optional ads on game and lesson pages</h2>
<p>When you choose “Allow ads”, Playverse loads third-party scripts from bauval.org directly on the page for Adsterra banners and native ads. These scripts can access page content and browser storage. The provider and its partners receive network requests and may process your IP address, device information, cookies and identifiers for ad selection, measurement and fraud prevention. See <a href="https://adsterra.com/privacy-policy/" rel="noreferrer">Adsterra’s privacy policy</a>.</p>
<p>We save Allow or Decline in this browser for 90 days when storage is available. Allow covers visible game, result and lesson placements. Global Privacy Control and Do Not Track suppress these ads. Choose Ad settings below the board or lesson to change your choice. Decline removes visible ads and stops new requests by Playverse. Reload after your game to unload scripts already running. Third-party cookies may remain until cleared. It cannot undo earlier requests. Clearing browser data removes your choice. Optional analytics is separate.</p>` : ""}
${study && path !== "/learn/" ? '<p><a href="/learn/">← All lessons</a></p>' : ""}
${lessonAds && study ? lessonAd(base, path) : ""}
</main><footer>${siteLinks(path)}</footer></body></html>\n`;
    return { path, html };
  });
}
