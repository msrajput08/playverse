import assert from "node:assert/strict";
import { test } from "node:test";
import {
  readFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { codes, slugs, pathFor, guide, origin } from "../src/catalog.js";
import { vercel } from "../src/hosts.js";
import { sections } from "../src/siteLinks.js";
import { publishing } from "../tools/publisher.mjs";
import { lessons } from "../tools/lessons.mjs";

const id = "pub-" + "1".repeat(16);
const host = "chess-example.pages.dev";
const env = { ADSENSE_PUBLISHER_ID: id, PLAYVERSE_PAGES_HOST: host };
test("publisher settings require a valid ID and a bare production Pages host", () => {
  const auto = publishing({
    pages: true,
    env: { CF_PAGES_URL: "https://abc123." + host },
  });
  assert.equal(auto.base, "https://" + host);
  for (const bad of ["ca-" + id, "pub-1234", id + '"><script>']) {
    assert.throws(
      () => publishing({ env: { ADSENSE_PUBLISHER_ID: bad } }),
      /ADSENSE_PUBLISHER_ID/,
    );
  }
  for (const bad of [
    "",
    "test.example.com",
    "preview." + host,
    host + "/",
    host + "?x",
  ]) {
    assert.throws(
      () => publishing({ pages: true, env: { PLAYVERSE_PAGES_HOST: bad } }),
      /PLAYVERSE_PAGES_HOST/,
    );
  }
  for (const settings of [{ guest: true }, { managed: true }]) {
    const result = publishing({ ...settings, env });
    assert.equal(result.meta + result.seller, "");
  }
  assert.doesNotMatch(
    guide("en", 0, pathFor, true),
    /site-links|href="\/privacy\//,
  );
});

for (const target of ["vercel", "worker", "pages"])
  test("public build, links and verification on " + target, (t) => {
    const pages = target === "pages";
    const dir = mkdtempSync(join(tmpdir(), "pv-publishing-"));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const read = (path) => readFileSync(dir + path, "utf8");
    const write = (path, data) => writeFileSync(dir + path, data);
    for (const sub of ["assets", "engine", "account"])
      mkdirSync(dir + "/" + sub);
    for (const path of [
      "daily.webp",
      "icon-192.png",
      "icon-512.png",
      "knight.svg",
      "manifest.webmanifest",
      "engine/fish.js",
      "engine/fish.wasm",
    ])
      write("/" + path, "test");
    const base = pages
      ? "https://" + host
      : target === "vercel"
        ? vercel
        : origin;
    const managed = existsSync(".openai/hosting.json");
    for (const publisher of [undefined, id, ""]) {
      const buildEnv = {
        ...process.env,
        ...env,
        VERCEL_GIT_COMMIT_SHA: "a".repeat(40),
        WORKERS_CI_COMMIT_SHA: "b".repeat(40),
      };
      if (publisher === undefined) delete buildEnv.ADSENSE_PUBLISHER_ID;
      else buildEnv.ADSENSE_PUBLISHER_ID = publisher;
      const expected =
        publisher ?? readFileSync("ads.txt", "utf8").split(", ")[1];
      write("/index.html", readFileSync("index.html", "utf8"));
      execFileSync(
        process.execPath,
        ["tools/pages.mjs", dir, pages ? "--pages" : target],
        { env: buildEnv },
      );
      if (pages || managed) assert.ok(!existsSync(dir + "/release.json"));
      else
        assert.deepEqual(JSON.parse(read("/release.json")), {
          target: target === "vercel" ? "vercel" : "cloudflare",
          commit: (target === "vercel" ? "a" : "b").repeat(40),
        });
      const enabled = Boolean(expected) && !managed;
      assert.equal(existsSync(dir + "/ads.txt"), enabled);
      if (enabled)
        assert.equal(
          read("/ads.txt"),
          "google.com, " + expected + ", DIRECT, f08c47fec0942fa0\n",
        );
      const home = read("/index.html");
      assert.equal(
        home.includes(
          '<meta name="google-adsense-account" content="ca-' + expected + '">',
        ),
        enabled,
      );
      assert.doesNotMatch(
        read("/embed/index.html"),
        /google-adsense-account|adsbygoogle/,
      );
      assert.ok(
        read("/robots.txt").includes("Sitemap: " + base + "/sitemap.xml"),
      );
      const map = read("/sitemap.xml");
      if (target === "worker")
        assert.equal(map, readFileSync("public/sitemap.xml", "utf8"));
      const games = codes.flatMap((c) => slugs.map((_, i) => pathFor(c, i)));
      const redirects = pages
        ? codes.flatMap((c) => [1, 3].map((i) => pathFor(c, i)))
        : [];
      for (const path of redirects) {
        assert.ok(
          read("/_redirects").includes(path + " " + origin + path + " 302"),
        );
        assert.ok(!map.includes(base + path));
      }
      const paths = [
        ...games.filter((path) => !redirects.includes(path)),
        ...Object.keys(sections),
        ...lessons.map((l) => "/learn/" + l.slug + "/"),
      ];
      assert.equal(map.match(/<loc>/g).length, paths.length);
      for (const path of paths) {
        const html = read(path + "index.html");
        assert.ok(map.includes("<loc>" + base + path + "</loc>"));
        assert.ok(
          html.includes('<link rel="canonical" href="' + base + path + '">'),
        );
        assert.equal(html.match(/<h1>/g)?.length, 1);
        assert.doesNotMatch(html, /adsbygoogle|noindex/);
        if (path !== "/") assert.doesNotMatch(html, /google-adsense-account/);
        if (target === "vercel") assert.ok(!html.includes(origin));
        const script='<script defer src="/public-stats.js"></script>';
        assert.equal(html.split(script).length-1, pages||managed?0:1);
        if(!games.includes(path))assert.doesNotMatch(html.replace(script,""), /<script|googletagmanager/);
        for (const target of Object.keys(sections))
          assert.ok(html.includes('href="' + target + '"'));
        for (const [, target] of html.matchAll(/href="(\/[^"]*\/)"/g))
          assert.ok(
            paths.includes(target) || redirects.includes(target),
            path + " links to " + target,
          );
      }
      if (pages) assert.equal(existsSync(dir + "/account"), false);
      if (!pages && !managed)
        assert.doesNotMatch(
          read("/sw.js").split("\n")[0],
          /privacy|ads\.txt|learn/,
        );
    }
  });
