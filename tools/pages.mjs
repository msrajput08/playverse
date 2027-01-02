import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import {
  entry,
  slugs,
  codes,
  pathFor,
  origin as cloudflare,
  guide,
} from "../src/catalog.js";
import { vercel } from "../src/hosts.js";
const origin = process.argv[3] === "vercel" ? vercel : cloudflare;
const dir = process.argv[2] || "dist/client";
if (origin === vercel) {
  const robots = dir + "/robots.txt";
  writeFileSync(
    robots,
    readFileSync(robots, "utf8").replaceAll(cloudflare, origin),
  );
}
const template = readFileSync(dir + "/index.html", "utf8")
  .replaceAll(cloudflare, origin)
  .replace(
    "</head>",
    '<meta name="theme-color" content="#101513"><link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/icon-192.png"></head>',
  );
const urls = [];
for (const lang of codes)
  for (const [i, slug] of slugs.entries()) {
    const { name, description, path } = entry(lang, i);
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
        `<title>${title}</title>
 <meta name="description" content="${description}">
 <link rel="canonical" href="${url}">
 ${tags}
 ${social.map((f, j) => "<meta " + (j < 6 ? "property" : "name") + '="' + f + '" content="' + fields[j] + '">').join("\n")}
 <script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "VideoGame", name: title, description, inLanguage: lang, url, image: origin + "/daily.webp", genre: "Chess", applicationCategory: "GameApplication", operatingSystem: "Any", gamePlatform: "Web browser", isAccessibleForFree: true })}</script>
 </head>`,
      )
      .replace(
        '<div id="root"></div>',
        '<div id="root">' + guide(lang, i) + "</div>",
      );
    mkdirSync(dir + path, { recursive: true });
    writeFileSync(dir + path + "index.html", html);
  }
const sitemap =
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map((url) => "  <url><loc>" + url + "</loc></url>").join("\n") +
  "\n</urlset>\n";
writeFileSync(dir + "/sitemap.xml", sitemap);
console.log("Generated", urls.length, "localized game pages");

import { existsSync } from "node:fs";
import { service } from "../worker/metrics.js";
if (!existsSync(".openai/hosting.json")) {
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
if (!existsSync(".openai/hosting.json")) {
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
  const pages = urls.map((u) => new URL(u).pathname);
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
