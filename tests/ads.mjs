// Run after npm run build and VERCEL_ENV=production npm run build:vercel. All traffic intercepted.
import { chromium, firefox, webkit } from "playwright";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { creative } from "./mock-ads.mjs";
import { database } from "./db.js";
import worker from "../dist/server/index.js";
import { rewrite } from "./web-host.mjs";
const env = { DB: database() };
import { service, vercel } from "../src/hosts.js";
const dir = process.env.AD_DIST || "dist/vercel";
for (const path of [
  "privacy",
  "cookies",
  "about",
  "embed",
  "admin/analytics",
  "account",
]) {
  const file = dir + "/" + path + "/index.html";
  if (existsSync(file))
    assert.doesNotMatch(
      readFileSync(file, "utf8"),
      /lesson-ad.js|src=.*bauval\.org/,
    );
}
const key = "playverse.adsterra.v1";
const name = process.argv[2] || "chromium";
const browser = await { chromium, firefox, webkit }[name].launch({
  executablePath: name === "chromium" ? process.env.CHROME_PATH : undefined,
});
const requests = [],
  errors = [];
let mode = "ok";
async function page(width, height, choice = "allow") {
  const p = await browser.newPage({
    viewport: { width, height },
    serviceWorkers: "block",
    ...(width < 500 && name !== "firefox"
      ? { isMobile: true, hasTouch: true }
      : {}),
  });
  p.setDefaultTimeout(6500);
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(
    ([key, choice]) => {
      localStorage.setItem("playverse.analyticsConsent", "decline");
      if (choice)
        localStorage.setItem(
          key,
          JSON.stringify({ value: choice, expires: Date.now() + 90000 }),
        );
      if (choice === "dnt")
        Object.defineProperty(navigator, "doNotTrack", { value: "1" });
      if (choice === "gpc")
        Object.defineProperty(navigator, "globalPrivacyControl", {
          value: true,
        });
    },
    [key, choice],
  );
  await p.routeWebSocket("**/*", (s) => s.close());
  await p.route("**/*", async (r) => {
    const u = new URL(r.request().url());
    if (u.origin === "https://bauval.org") {
      requests.push(u.pathname);
      if (mode === "block") return r.abort("blockedbyclient");
      await new Promise((resolve) => setTimeout(resolve, 120));
      return r.fulfill({
        contentType: "text/javascript",
        body: mode === "empty" ? "" : creative,
      });
    }
    if (
      u.origin === service ||
      (u.origin === vercel && u.pathname === "/api/guest")
    ) {
      const req = r.request();
      const request = new Request(u, {
        method: req.method(),
        headers: await req.allHeaders(),
        body: req.postData(),
      });
      const response =
        u.origin === service
          ? await worker.fetch(request, env)
          : await rewrite(request, env, worker);
      return r.fulfill({
        status: response.status,
        headers: Object.fromEntries(response.headers),
        body: await response.text(),
      });
    }
    const path =
      dir + u.pathname + (u.pathname.endsWith("/") ? "index.html" : "");
    if (u.origin !== vercel || !existsSync(path)) return r.abort();
    return r.fulfill({ path });
  });
  return p;
}
const ad = (p, unit) => p.locator('[data-placement="' + unit + '"]');
async function reveal(p, unit) {
  const box = ad(p, unit);
  await box.scrollIntoViewIfNeeded();
  await box.locator("iframe,a").first().waitFor();
  const bounds = await box.boundingBox();
  assert.ok(
    bounds.x >= -1 && bounds.x + bounds.width <= p.viewportSize().width + 1,
  );
  for (const element of await p
    .locator(".boardArea,.panel,.clock,.finish,.liveBoard")
    .all()) {
    const b = await element.boundingBox();
    if (b) assert.ok(b.y + b.height <= bounds.y + 1);
  }
}
async function shot(p, file) {
  if (name === "chromium" && process.env.AD_SHOTS)
    await p.screenshot({
      path: process.env.AD_SHOTS + "/" + file + ".png",
      fullPage: true,
    });
}
try {
  const p = await page(1440, 900);
  await p.goto(vercel + "/chess-vs-computer/");
  await p.locator(".game-ad-space [data-settings]").waitFor();
  await p.waitForTimeout(250);
  assert.equal(requests.length, 0);
  await reveal(p, "desktop");
  await reveal(p, "rectangle");
  assert.equal(requests.length, 2);
  await shot(p, "desktop");
  await p.setViewportSize({ width: 1280, height: 720 });
  await p.waitForTimeout(220);
  assert.equal(requests.length, 2);
  await p.locator("[data-settings]").click();
  await p.locator("[data-dismiss]").click();
  assert.equal(await p.locator("[data-creative] iframe").count(), 0);
  await p.close();
  console.log(name, "desktop and withdrawal passed");
  const m = await page(390, 844, null);
  await m.goto(vercel + "/two-player-chess/");
  await m.locator("[data-allow]").click();
  await reveal(m, "mobile");
  await shot(m, "mobile");
  for (const sq of ["f2", "f3", "e7", "e5", "g2", "g4", "d8", "h4"])
    await m.locator("[data-sq=" + sq + "]").click();
  await m.locator("#game-sponsor[data-result]").waitFor();
  await reveal(m, "rectangle");
  assert.equal(await ad(m, "mobile").isVisible(), false);
  await shot(m, "result");
  await m.setViewportSize({ width: 844, height: 390 });
  await ad(m, "mobile").waitFor();
  await m.setViewportSize({ width: 310, height: 480 });
  await m.waitForTimeout(180);
  assert.equal(await m.locator("[data-placement]:visible").count(), 0);
  assert.equal(requests.length, 4);
  await m.close();
  console.log(name, "mobile mate and rotation passed");
  const l = await page(1100, 720);
  await l.goto(vercel + "/learn/");
  await reveal(l, "native");
  await shot(l, "learn");
  await l.goto(vercel + "/learn/back-rank/");
  await reveal(l, "desktop");
  await l.close();
  for (const choice of ["decline", "gpc", "dnt"]) {
    const d = await page(390, 844, choice);
    await d.goto(vercel + "/learn/");
    await d.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await d.waitForTimeout(250);
    assert.equal(requests.length, 6);
    await d.close();
  }
  for (mode of ["block", "empty"]) {
    const d = await page(390, 844);
    await d.goto(vercel + "/learn/");
    await ad(d, "native").scrollIntoViewIfNeeded();
    await d
      .locator(
        mode === "block" ? '[data-state="error"]' : '[data-state="empty"]',
      )
      .waitFor({ state: "attached", timeout: 19000 });
    assert.equal(await ad(d, "native").isVisible(), false);
    await d.close();
  }
  mode = "ok";
  const puzzle = await page(390, 844);
  await puzzle.goto(vercel + "/mate-in-one/");
  const click = (label) =>
    puzzle.getByRole("button", { name: label, exact: true }).click();
  await click("Show hint");
  for (const square of (await puzzle.locator(".notice").innerText()).match(
    /[a-h][1-8]/g,
  ))
    await puzzle.locator("[data-sq=" + square + "]").click();
  if (await puzzle.locator(".cover").count())
    await click(
      (await puzzle.locator(".notice").innerText())
        .split(" to ")
        .at(-1)
        .replace(/^./, (c) => c.toUpperCase()),
    );
  await puzzle.locator("#game-sponsor[data-result]").waitFor();
  await reveal(puzzle, "rectangle");
  await click("Continue");
  await puzzle
    .locator("#game-sponsor[data-result]")
    .waitFor({ state: "detached" });
  await puzzle.close();
  assert.deepEqual(errors, []);
  console.log(
    name,
    "lessons, privacy, blocker and no-fill passed",
    requests.length,
  );
} finally {
  await browser.close();
}
