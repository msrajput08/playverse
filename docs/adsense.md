# Playverse Chess · AdSense setup

This release prepares the website for review. No ad script or ad unit is installed. The game stays usable without consent to optional analytics. The English reading pages work without JavaScript or an account.

## Choose a production address

The configured frontend is [onlinechess-ten.vercel.app](https://onlinechess-ten.vercel.app/). Confirm the production alias in Vercel matches before submitting it. See the [Vercel deployment notes](operations.md#vercel-frontend) if it changes. The existing Cloudflare services still support online play.

Google's [site management guidance](https://support.google.com/adsense/answer/12170421?hl=en) allows sites directly below a public suffix. The [list](https://publicsuffix.org/list/public_suffix_list.dat) includes both `workers.dev` and `pages.dev`. The current game has two labels before `workers.dev`. Renaming the middle label leaves the same structure. Only submit a host that actually serves Playverse and whose root you control. Don't submit the bare Workers account name or a preview URL.

| Target | Build on Node 24 | Public directory | Behaviour |
| --- | --- | --- | --- |
| Vercel frontend | `npm run build:vercel` | `dist/vercel` | Full game with same-origin API rewrites and the existing room relay |
| Existing Cloudflare Worker | `npm run build` | `dist/client` | Full site with accounts and multiplayer through the existing services |
| Optional Cloudflare Pages project | `npm run build:pages` | `dist/pages` | Guest game, practice, puzzles and lessons. Online play and accounts open on the existing services |

Run `npm ci` before local builds. Keep the existing Worker, login service, room bindings and trusted origins unchanged. Never publish `dist/server`. Browser history and local progress are separate on each host. If AdSense rejects the Workers address, the Pages build gives you a single-label address to try. Google decides site eligibility and approval.

### Set up Pages without buying a domain

1. In [Cloudflare](https://dash.cloudflare.com/), open Workers & Pages, create a **Pages** project and [connect the Git repository](https://developers.cloudflare.com/pages/get-started/git-integration/). Leave the existing Worker in place.
2. Select the release branch containing these changes. Choose no framework preset, the repository root, build command `npm run build:pages`, output `dist/pages` and build variable `NODE_VERSION=24`. No Worker or database secrets are needed.
3. The build uses Cloudflare's `CF_PAGES_URL` to derive the production hostname. For local builds or an override set `PLAYVERSE_PAGES_HOST` to the assigned production hostname ending in `.pages.dev`, with no scheme, path or preview prefix. Confirm the canonical link and sitemap match the address Cloudflare actually assigns.
4. Open the production URL in a private window. Play a computer move, solve a puzzle, try a lesson and confirm online and sign-in links reach the intended game service. Keep the Worker running.

## Connect the site

1. Review the public contact inbox, account and retention descriptions, fair play rules and any tags enabled in Google Tag Manager. The site content lives in `tools/information.mjs` and `tools/lessons.mjs`. Check the live pages after deploying.
2. Sign in to [AdSense](https://www.google.com/adsense/). Use **Sites → New site** and enter the production host. If you are still onboarding, use the site connection step. Find the [publisher ID](https://support.google.com/adsense/answer/105516?hl=en) under Account → Settings → Account information.
3. The public builds use the [repository seller record](../ads.txt) by default. No extra build setting is needed. Verify it matches the intended AdSense account. An explicit `ADSENSE_PUBLISHER_ID` build variable overrides the record and matching HTML tag. An explicitly empty value disables both. Rebuild and deploy after any change.
4. View the homepage source. Confirm one `google-adsense-account` meta tag in the head with the matching `ca-pub-` value. Open `/ads.txt` and check that it serves a single plain-text Google DIRECT record with the same publisher ID. [Google recommends ads.txt](https://support.google.com/adsense/answer/12171612?hl=en).
5. Check `/robots.txt`, `/sitemap.xml`, `/learn/`, `/privacy/`, `/cookies/`, `/terms/`, `/about/`, `/contact/` and `/fair-play/` without signing in. Check that no challenge, redirect or login blocks the homepage or Google crawlers. The sitemap excludes private screens and Pages redirects.
6. In AdSense select [Meta tag](https://support.google.com/adsense/answer/12169212?hl=en), verify and request review. If offered Auto ads, leave them off while you plan placements. Adding a verification tag alone does not start serving ads.

## Before serving ads

- Review [Google's privacy disclosures](https://support.google.com/adsense/answer/1348695?hl=en). Update the statement about ads being off, the providers, opt-outs and storage details for the actual configuration before launch.
- The current analytics choice covers analytics only. Configure and test applicable consent, withdrawal and regional messages. For personalised ads in the EEA, UK and Switzerland, use a [Google-certified CMP with TCF](https://support.google.com/adsense/answer/13554116?hl=en). Review the Google Privacy & messaging options for other regions you serve.
- Keep manual placements on useful editorial content and away from controls. Exclude game boards, invitations, chat, accounts, owner pages, embedded games and partner builds. Review [game placement guidance](https://support.google.com/adsense/answer/2768340?hl=en). Never click your own ads or ask players to click them.
- After changes, run `npm test`, `npm run test:vercel`, `node tests/delivery.mjs`, `node tests/routes.mjs` and the Pages build if used. Set `CHROME_PATH` when using a standalone Chromium installation. The publishing tests validate both configured and empty IDs, all sitemap entries, redirect targets, policy links and the annotated chess lines.

## Optional Adsterra game and lesson placements

These are enabled by default only on the Vercel production build and remember a visitor’s advertising choice for 90 days on that origin. The four units are in `tools/lesson-ad.js`. No Adsterra script is shipped to account, embed, portal, Cloudflare, guest or ordinary Vercel preview builds. The existing Google seller record is unchanged. Only add additional seller records supplied by the network.

Game pages use a horizontal unit below the controls and, when the grid has 868 CSS pixels available on a desktop viewport, a rectangle below the information panel. Compact layouts use a single banner and can show the rectangle instead at a result with at least 300 pixels of width and 520 pixels of viewport height. A 320 banner needs 320 usable pixels after margins. The study index uses native and individual lessons use a single fitting horizontal unit. All placements follow the content. A visitor may need to scroll before ads load.

The direct provider scripts run with page privileges and can read page content and accessible storage. Keep account, recovery and administrative operations on separate pages. Opening the player modal hides placements but cannot revoke code already executed. Decline removes units and stops new requests by the loader. A page reload after the game unloads the scripts. Browser privacy signals suppress the placements. The separate 90-day choice is not a certified CMP or age check. Confirm applicable regional and younger-audience requirements with the provider before expanding. No verified consent-free tag or contracted sponsor was available. A future direct sponsor could use a self-hosted static image and clearly marked link without tracking scripts or pixels.

## Publisher controls

- Open Websites, expand onlinechess-ten.vercel.app and review all four units. Check Adult ads is off. Ask publisher support in the dashboard to confirm in writing for this site and all four keys that adult, gambling, deceptive crypto, fake antivirus and system alerts, fake download buttons, forced installs, redirects, popups and popunders are excluded. Ask which filters are enforceable worldwide including younger audiences. Do not assume every exclusion is available. Report suspicious ads with screenshot, page, unit, country, browser and timestamp without clicking.
- Use [banner guidance](https://adsterra.com/blog/how-banner-ads-make-money/) and [publisher requirements](https://adsterra.com/blog/set-up-publishers-dashboard/). Never duplicate a key in one document. Request a distinct code through Add Ad Unit for an additional same-size position. The controller serializes the original tags until script load and creative markup. On an ambiguous timeout it stops the queue. No refresh on timers, moves, rematches, tab changes or puzzles. Obtain written SPA timing and placement approval before changing this. Do not repurpose banner tags for interstitials. Ask support for a separate [Social Bar](https://adsterra.com/social-bar-ad/) configuration limited to interstitials and written confirmation of a supported trigger, capping and dismissal controls. None are enabled.
- The existing owner dashboard requires managed identity. No independent reporting backend is configured. Local playverse:ad events describe requests, visibility, script success or error and markup only. No event is sent to analytics. Use [publisher statistics](https://adsterra.com/blog/how-to-use-adsterra-publishers-api/) for impressions, clicks, revenue and rates. For a future backend, generate a token in API, store it as a server secret and send it only in X-API-Key from an owner-authorized service. Confirm numeric placement IDs and reporting timezone. Shared units cannot distinguish game and lesson revenue without provider-supported attribution.
- Disable with PLAYVERSE_ADSTERRA=disabled in Vercel Production and redeploy. To roll back the code, revert the merge with git revert -m 1 MERGE_SHA, preserving later changes. The pre-change snapshot is on rollback/pre-ads-11def26.

## Offline verification

Use Node 24, npm ci, npm run build and VERCEL_ENV=production npm run build:vercel. Run node tests/ads.mjs with chromium, firefox or webkit as the argument. AD_SHOTS can point to an existing directory for Chromium captures. The tests intercept all traffic, serve the local build, use a disposable database and simulate the provider. A simulated frame tests placement geometry. Cross-origin creative contents, internal scrolling, blank frames, provider-side behavior and billable metrics cannot be inferred from the DOM. The service worker does not cache the provider or lesson-ad.js.
