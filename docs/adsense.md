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

Before activation, confirm commercial hosting rights, adult ads disabled for all units, appropriate audience filtering and any required regional consent management. Confirm with Adsterra that the sandboxed frame and no-referrer settings are supported. The per-page prompt is separate from analytics and does not replace a required CMP.

For an isolated local check, set `VERCEL_ENV=production` and `PLAYVERSE_ADSTERRA=enabled` for `npm run build:vercel`. Serve the output using a local browser test that maps the configured production origin to local files and intercepts all third-party traffic with simulated responses. Other origins are deliberately inactive. Check the native unit on `/learn/` and one banner below each game board and on each individual lesson. Available widths of 468 pixels or more use 468 × 60, 320–467 use 320 × 50, 300–319 use 300 × 250, and smaller widths hide the slot. Resizing closes a banner that no longer fits without requesting another impression. Check decline, removal, narrow screens and privacy signals. Avoid real ad impressions and clicks during testing.

To disable, set `PLAYVERSE_ADSTERRA=disabled` in Vercel Production and redeploy. To restore the default remove the override and redeploy. No refresh timer is used.
