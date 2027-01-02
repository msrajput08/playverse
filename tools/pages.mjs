import { execFileSync } from "node:child_process";
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  existsSync,
  copyFileSync,
  rmSync,
} from "node:fs";
import {
  entry,
  slugs,
  codes,
  pathFor,
  guide,
  origin as gameOrigin,
} from "../src/catalog.js";
import { informationPages, lessonAd } from "./information.mjs";
import { publishing } from "./publisher.mjs";
const dir = process.argv[2] || "dist/client";
const pagesBuild = process.argv.includes("--pages");
const managed = existsSync(".openai/hosting.json");
const {
  base: origin,
  meta,
  seller,
} = publishing({
  pages: pagesBuild,
  vercelBuild: process.argv[3] === "vercel",
  managed,
  guest: dir === "dist/guest",
});
// A public, non-personal release marker verifies both independent deployments.
// Cloudflare Workers Builds and Vercel can provide different CI metadata.
const target = process.argv[3] === "vercel" ? "vercel" : "cloudflare";
let commit =
  target === "vercel"
    ? process.env.VERCEL_GIT_COMMIT_SHA
    : process.env.WORKERS_CI_COMMIT_SHA || process.env.CF_PAGES_COMMIT_SHA;
if (!commit) {
  try {
    commit = execFileSync("git", ["rev-parse", "HEAD"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    // Source archives without Git metadata still build offline.
  }
}
if (!/^[0-9a-f]{40}$/.test(commit || "")) commit = null;
if (!pagesBuild && !managed && !dir.endsWith("/guest")) {
  writeFileSync(
    dir + "/release.json",
    JSON.stringify({ target, commit }) + "\n",
  );
}
const template = readFileSync(dir + "/index.html", "utf8")
  .replaceAll(gameOrigin, origin)
  .replace(
    "</head>",
    '<meta name="theme-color" content="#101513"><link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/icon-192.png"></head>',
  );
const lessonAds =
  target === "vercel" && !managed && !pagesBuild &&
  process.env.VERCEL_ENV === "production" &&
  (process.env.PLAYVERSE_ADSTERRA ?? "enabled") === "enabled";
if (lessonAds) copyFileSync("tools/lesson-ad.js", dir + "/lesson-ad.js");
else rmSync(dir + "/lesson-ad.js", {force:true});

const stats= !managed && !pagesBuild && !dir.endsWith("/guest")?'<script defer src="/public-stats.js"></script>':"";
if(stats)copyFileSync("tools/public-stats.js",dir+"/public-stats.js");
const urls = [];
const redirects = [];
const robots = readFileSync("public/robots.txt", "utf8").replace(
  /^Sitemap: .*$/m,
  "Sitemap: " + origin + "/sitemap.xml",
);
writeFileSync(dir + "/robots.txt", robots);
if (seller) writeFileSync(dir + "/ads.txt", seller);
else rmSync(dir + "/ads.txt", { force: true });

for (const lang of codes)
  for (const [i, slug] of slugs.entries()) {
    const { name, description, path } = entry(lang, i);
    if (
      pagesBuild &&
      ["play-chess-online", "chess-with-friends"].includes(slug)
    ) {
      redirects.push(path + " " + gameOrigin + path + " 302");
      continue;
    }
    const title = name + " · Playverse Chess";
    const url = origin + path;
    urls.push(url);
    const tags = codes
      .concat("x-default")
      .map(
        (c) =>
          '<link rel="alternate" hreflang="' +
          c +
          '" href="' +
          origin +
          pathFor(c === "x-default" ? "en" : c, i) +
          '">',
      )
      .join("\n");
    const social = [
      "og:title",
      "og:description",
      "og:site_name",
      "og:type",
      "og:url",
      "og:image",
      "twitter:title",
      "twitter:description",
      "twitter:card",
      "twitter:image",
    ];
    const fields = [
      title,
      description,
      "Playverse Chess",
      "website",
      url,
      origin + "/daily.webp",
      title,
      description,
      "summary_large_image",
      origin + "/daily.webp",
    ];
    const html = template
      .replace(
        /<html lang="en">/,
        '<html lang="' +
          lang +
          '" dir="' +
          (lang === "ar" ? "rtl" : "ltr") +
          '">',
      )
      .replace(
        /<title>.*?<\/title>|<meta\s+(?:name="(?:description|twitter:[^"]+)"|property="og:[^"]+")[^>]*>|<link rel="canonical"[^>]*>|<script type="application\/ld\+json">.*?<\/script>/gs,
        "",
      )
      .replace(
        "</head>",
        `${stats}<title>${title}</title>${path === "/" ? meta : ""}
 <meta name="description" content="${description}">
 <link rel="canonical" href="${url}">
 ${tags}
 ${social.map((f, j) => "<meta " + (j < 6 ? "property" : "name") + '="' + f + '" content="' + fields[j] + '">').join("\n")}
 <script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "VideoGame", name: title, description, inLanguage: lang, url, image: origin + "/daily.webp", genre: "Chess", applicationCategory: "GameApplication", operatingSystem: "Any", gamePlatform: "Web browser", isAccessibleForFree: true })}</script>
 </head>`,
      )
      .replace(
        '<div id="root"></div>',
        (lessonAds ? '<div id="game-sponsor" hidden>' + lessonAd(origin, path) + '</div>' : "") +
          '<div id="root">' + guide(lang, i) + "</div>",
      );
    mkdirSync(dir + path, { recursive: true });
    writeFileSync(dir + path + "index.html", html);
  }
const gamePaths = urls.map((url) => new URL(url).pathname);
copyFileSync("tools/reading.css", dir + "/reading.css");
for (const { path, html } of informationPages(
  origin,
  pagesBuild ? gameOrigin : origin,
  lessonAds,
)) {
  mkdirSync(dir + path, { recursive: true });
  writeFileSync(dir + path + "index.html",html.replace("</head>",stats+"</head>"));
  urls.push(origin + path);
}
if (pagesBuild) {
  // Pages serves local games. Accounts and rooms stay on their trusted hosts.
  writeFileSync(dir + "/_redirects", redirects.join("\n") + "\n");
  rmSync(dir + "/account", { recursive: true, force: true });
  writeFileSync(
    dir + "/404.html",
    '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="robots" content="noindex"><title>Page unavailable</title><h1>Page unavailable</h1><a href="/">Playverse Chess</a></html>',
  );
}
const sitemap =
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map((url) => "  <url><loc>" + url + "</loc></url>").join("\n") +
  "\n</urlset>\n";
writeFileSync(dir + "/sitemap.xml", sitemap);
console.log(
  "Generated",
  gamePaths.length,
  "game pages and",
  urls.length - gamePaths.length,
  "reading pages",
);

import { service } from "../worker/metrics.js";
if (!managed && !pagesBuild) {
  const admin = dir + "/admin/analytics";
  mkdirSync(admin, { recursive: true });
  writeFileSync(
    admin + "/index.html",
    `<!doctype html><meta name="robots" content="noindex"><meta name="referrer" content="no-referrer"><title>Playverse · Owner</title><script>location.replace("${service}/admin/analytics")</script><a href="${service}/admin/analytics">Owner dashboard</a>`,
  );
}

import { createHash } from "node:crypto";
import { readdirSync } from "node:fs";
mkdirSync(dir + "/embed", { recursive: true });
writeFileSync(
  dir + "/embed/index.html",
  template
    .replace(
      /<script>\s*window.dataLayer[\s\S]*?<\/script>/,
      "<script>function enablePlayverseAnalytics(){}</script>",
    )
    .replace(
      /<meta name="robots"[^>]+>|<link rel="canonical"[^>]+>|<link rel="manifest"[^>]+>/g,
      "",
    )
    .replace("</head>", '<meta name="robots" content="noindex"></head>'),
);
if (!managed && !pagesBuild) {
  const files = [
    "/",
    "/daily.webp",
    "/manifest.webmanifest",
    "/icon-192.png",
    "/icon-512.png",
    "/knight.svg",
    "/engine/fish.js",
    "/engine/fish.wasm",
    ...readdirSync(dir + "/assets").map((n) => "/assets/" + n),
  ];
  const pages = gamePaths;
  const worker = readFileSync("tools/sw.js", "utf8");
  const hash = createHash("sha256")
    .update(worker)
    .update(JSON.stringify([files, pages]));
  for (const f of files)
    hash.update(readFileSync(dir + (f === "/" ? "/index.html" : f)));
  writeFileSync(
    dir + "/sw.js",
    `const VERSION="${hash.digest("hex").slice(0, 16)}", FILES=${JSON.stringify(files)}, PAGES=${JSON.stringify(pages)};\n` +
      worker,
  );
}
