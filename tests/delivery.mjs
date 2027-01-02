import { chromium } from "playwright";
import worker from "../dist/server/index.js";
import { service } from "../worker/metrics.js";
import { database } from "./db.js";
import { origin, split, rewrite, dir } from "./web-host.mjs";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
// Keep the Worker asset root in sync with npm run build, even if an older
// guest build happens to be present in a developer's checkout.
const release = JSON.parse(readFileSync("wrangler.jsonc", "utf8"));
assert.equal(release.assets.directory, "./dist/client");
for (const file of ["index.html", "sw.js", "engine/fish.wasm"]) {
  assert.ok(readFileSync(release.assets.directory + "/" + file).length > 0);
}
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--disable-webgl"],
});
const DB = database(),
  env = { DB, PLAYVERSE_OWNER_EMAIL: "owner@example.org" };
const errors = [],
  metrics = [];
let version = "current",
  owner = false,
  offline = false;
try {
  const context = await browser.newContext({
    viewport: { width: 390, height: 830 },
  });
  await context.route("**/*", async (r) => {
    if (new URL(r.request().url()).pathname === "/api/view")
      return r.fulfill({ status: 204 });
    if (new URL(r.request().url()).pathname.startsWith("/_vercel/"))
      return r.fulfill({
        status: 200,
        contentType: "application/javascript",
        body: "",
      });
    const req = r.request(),
      u = new URL(req.url()),
      headers = await req.allHeaders();
    if (offline) return r.abort("internetdisconnected");
    if (u.origin === origin && u.pathname === "/sw.js") {
      const script = readFileSync(dir + "/sw.js", "utf8");
      return r.fulfill({
        contentType: "application/javascript",
        body:
          version === "current"
            ? script
            : script.replace(
                /const VERSION="[^"]+"/,
                'const VERSION="next-test"',
              ),
      });
    }
    if (u.hostname === "www.googletagmanager.com")
      return r.fulfill({ contentType: "application/javascript", body: "" });
    if (u.origin === "https://example.org")
      return r.fulfill({
        contentType: "text/html",
        body: `<script>window.messages=[];onmessage=e=>messages.push(e.data)</script><iframe src="${origin}/embed/?mode=local&theme=fjord&parent=https%3A%2F%2Fexample.org" width="370" height="780"></iframe>`,
      });
    if (
      (u.origin === service && !u.pathname.endsWith(".svg")) ||
      (split && u.origin === origin && u.pathname === "/api/events")
    ) {
      if (owner && u.pathname.includes("admin"))
        Object.assign(headers, {
          "oai-authenticated-user-id": "id",
          "oai-authenticated-user-email": env.PLAYVERSE_OWNER_EMAIL,
        });
      if (u.pathname === "/api/events" && req.method() === "POST") {
        assert.equal(headers.cookie, undefined);
        assert.equal(headers.referer, undefined);
        metrics.push(req.postDataJSON());
      }
      const res =
        split && u.origin === origin
          ? await rewrite(
              new Request(u, {
                method: req.method(),
                headers,
                body: req.postData(),
              }),
              env,
              worker,
            )
          : await worker.fetch(
              new Request(u, {
                method: req.method(),
                headers,
                body: req.postData(),
              }),
              env,
              { waitUntil: (p) => p },
            );
      return r.fulfill({
        status: res.status,
        headers: Object.fromEntries(res.headers),
        body: await res.text(),
      });
    }
    const path =
      dir + u.pathname + (u.pathname.endsWith("/") ? "index.html" : "");
    try {
      readFileSync(path);
      return r.fulfill({ path });
    } catch {
      return r.abort();
    }
  });
  const p = await context.newPage();
  p.setDefaultTimeout(12000);
  p.on("pageerror", (e) => {
    console.log(e);
    errors.push(e.message);
  });
  p.on("console", (msg) => {
    if (msg.text().includes("ServiceWorker")) console.log(msg.text());
  });
  await p.goto(origin + "/");
  await p.locator("[data-sq=e2]").waitFor();
  assert.equal(metrics.length, 0);
  assert.equal(await p.locator("#playverse-gtm").count(), 0);
  for (const width of [320, 390, 1280]) {
    await p.setViewportSize({ width, height: 830 });
    const bar = await p.locator("#analytics-consent").boundingBox();
    const board = await p.locator(".squares").boundingBox();
    assert.ok(
      bar.y >= board.y + board.height &&
        bar.x >= 0 &&
        bar.x + bar.width <= width + 1,
    );
    if (process.env.QA_SHOTS)
      await p
        .locator("#analytics-consent")
        .screenshot({ path: "/tmp/consent" + width + ".png" });
  }
  await p.setViewportSize({ width: 390, height: 830 });
  await p.locator("#analytics-accept").click();
  await p.waitForFunction(() => !!document.getElementById("playverse-gtm"));
  await p.locator("[data-sq=e2]").click();
  await p.locator("[data-sq=e4]").click();
  await p.locator(".moves button").nth(1).waitFor();
  assert.ok(
    metrics
      .flatMap((m) => m.events)
      .some((r) => r[0] === "start" && r[1] === "computer"),
  );
  assert.equal(
    metrics.flatMap((m) => m.events).filter((r) => r[0] === "page").length,
    1,
  );
  const loaded = await p.evaluate(() => performance.timeOrigin);
  await p.locator("#analytics-settings").click();
  await p.locator("#analytics-decline").click();
  await p.waitForFunction(
    () =>
      !localStorage.getItem("playverse.lastVisit") &&
      !document.getElementById("playverse-gtm"),
  );
  assert.equal(loaded, await p.evaluate(() => performance.timeOrigin));
  const before = metrics.length;
  await p.reload();
  await p.locator("#analytics-settings").waitFor();
  assert.equal(await p.locator("#analytics-consent").count(), 0);
  assert.equal(await p.locator("#playverse-gtm").count(), 0);
  await p.goto(origin + "/embed/?mode=daily&theme=onyx");
  await p.locator(".skin4").waitFor();
  await p.locator(".embedCode summary").click();
  assert.ok(
    (await p.locator(".embedCode textarea").inputValue()).includes(
      "mode=daily",
    ),
  );
  await p.goto("https://example.org/");
  await p.waitForFunction(() =>
    messages.some((m) => m.type === "playverse:ready"),
  );
  const frame = p.frames().find((f) => f.url().includes("/embed/"));
  await frame.locator(".skin1").waitFor();
  await frame.evaluate(() =>
    dispatchEvent(
      new MessageEvent("message", {
        origin: "https://evil.test",
        source: parent,
        data: { type: "playverse:theme", theme: "onyx" },
      }),
    ),
  );
  assert.equal(await frame.locator(".skin1").count(), 1);
  await p.evaluate(
    (target) =>
      frames[0].postMessage(
        { type: "playverse:theme", theme: "orchid" },
        target,
      ),
    origin,
  );
  await frame.locator(".skin3").waitFor();
  const a8 = frame.locator("[data-sq=a8]");
  assert.equal(await a8.getAttribute("aria-label"), "a8 black Rook");
  assert.equal(
    await a8
      .locator(".rank")
      .evaluate((el) => getComputedStyle(el, "::after").content),
    '"8"',
  );
  await a8.press("ArrowRight");
  assert.equal(
    await frame.evaluate(() => document.activeElement.dataset.sq),
    "b8",
  );
  assert.equal(metrics.length, before);
  console.log(
    "Consent, withdrawal, generator, frame origin checks and themes passed",
  );
  assert.equal((await p.goto(service + "/admin/analytics")).status(), 401);
  owner = true;
  await p.goto(service + "/admin/analytics");
  await p.getByText("Online matches", { exact: true }).waitFor();
  for (const width of [375, 1280]) {
    await p.setViewportSize({ width, height: 920 });
    assert.ok(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
    await p.getByRole("button", { name: "Toggle color scheme" }).click();
    if (process.env.QA_SHOTS)
      await p.screenshot({ path: "/tmp/admin" + width + ".png" });
  }
  await p.getByText("Today", { exact: true }).click();
  await p.getByText("Pause optional counters").click();
  await p.getByText("Resume optional counters").click();
  await p.getByText("Pause optional counters").waitFor();
  const download = p.waitForEvent("download");
  await p.getByText("Export CSV").click();
  assert.match(readFileSync(await (await download).path(), "utf8"), /computer/);
  console.log("Owner gate, dashboard, themes, CSV and pause passed");
  await p.goto(origin + "/");
  await p.waitForFunction(
    async () => !!(await navigator.serviceWorker.getRegistration())?.active,
  );
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await p.waitForFunction(() => navigator.serviceWorker.controller !== null);
  const cached = await p.evaluate(async () => {
    const c = await caches.open(
      (await caches.keys()).find((k) => k.startsWith("playverse-")),
    );
    return (await c.keys()).map((k) => k.url);
  });
  assert.ok(cached.some((s) => s.includes("fish.wasm")));
  assert.ok(!cached.some((s) => /admin|api\/|signin|embed/.test(s)));
  await p.locator(".moves button").nth(1).waitFor();
  assert.equal(await p.locator("#analytics-consent").count(), 0);
  const currentTab = await p.evaluate(() => performance.timeOrigin);
  const position = await p.locator(".moves").innerText();
  version = "next";
  await p.evaluate(async () => {
    // Chromium bypasses Playwright request routing during update() checks.
    // Register a changed script at the same scope to exercise real activation.
    await navigator.serviceWorker.register("/sw.js?test-release=2");
  });
  await p.waitForFunction(
    async () => !!(await navigator.serviceWorker.getRegistration())?.waiting,
  );
  assert.equal(await p.locator("#pv-update").count(), 0);
  assert.equal(await p.getByText("Update & reload").count(), 0);
  assert.equal(await p.evaluate(() => performance.timeOrigin), currentTab);
  assert.equal(await p.locator(".moves").innerText(), position);
  await p.goto("https://example.org/");
  await p.goto(origin + "/");
  await p.waitForFunction(
    async () =>
      (await caches.keys()).includes("playverse-next-test") &&
      !(await navigator.serviceWorker.getRegistration())?.waiting,
  );
  await p.locator("#analytics-settings").waitFor();
  assert.equal(await p.locator("#analytics-consent").count(), 0);
  console.log("Silent update, preserved game and consent passed");
  offline = true;
  await context.setOffline(true);
  await p.goto(origin + "/chess-vs-computer/");
  await p.locator("[data-sq=e2]").click();
  await p.locator("[data-sq=e4]").click();
  await p.locator(".moves button").nth(1).waitFor();
  await p.goto(origin + "/daily-chess-puzzle/");
  await p.locator("[data-sq=e2]").waitFor();
  console.log(
    "Offline navigation, engine and puzzle passed",
    cached.length,
    "public resources",
  );
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
