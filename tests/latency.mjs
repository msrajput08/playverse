// Two isolated browser seats using the bundled Worker and disposable SQLite.
// Report propagation to the next frame, excluding public routing and WAN latency.
import { chromium } from "playwright";
import { database } from "./db.js";
import worker from "../dist/server/index.js";

import assert from "node:assert/strict";
import { origin, split, rewrite, dir } from "./web-host.mjs";
const rooms = process.env.PV_ROOMS
  ? await (await import("./load/rooms.mjs")).rooms()
  : null;
let count = 0;
const db = timedDatabase(),
  errors = [];
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--disable-webgl"],
});
const sites = "https://playverse-arcade.corkynashi128.chatgpt.site";
async function tab(width) {
  const p = await browser.newPage({ viewport: { width, height: 860 } });
  p.setDefaultTimeout(6500);
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.stack?.slice(0, 300));
  });
  await p.addInitScript(() => {
    localStorage.setItem("playverse.analyticsConsent", "decline");
    localStorage["pv2-appearance"] = JSON.stringify({
      skin: 2,
      style: 0,
      layout: 0,
      three: false,
    });
  });
  let ticket;
  if (rooms)
    await p.routeWebSocket("**/api/room", async (socket) => {
      const peer = await rooms.connect(ticket, (s) => socket.send(s), origin);
      socket.onMessage((data) => peer.send(data));
      socket.onClose(() => peer.close(1000));
    });
  await p.route("**/*", async (route) => {
    if (new URL(route.request().url()).pathname === "/api/view")
      return route.fulfill({ status: 204 });
    if (new URL(route.request().url()).pathname.startsWith("/_vercel/"))
      return route.fulfill({
        status: 200,
        contentType: "application/javascript",
        body: "",
      });
    const req = route.request(),
      url = new URL(req.url());
    if (
      url.origin === sites ||
      (split && url.origin === origin && url.pathname === "/api/guest")
    ) {
      if (req.postDataJSON()?.op === "poll") count++;
      const resp = split
        ? await rewrite(
            new Request(url, {
              method: req.method(),
              headers: await req.allHeaders(),
              body: req.postData(),
            }),
            { DB: db, PLAYVERSE_ROOM_SIGNING_KEY: rooms?.secret },
            worker,
          )
        : await worker.fetch(
            new Request(url, {
              method: req.method(),
              headers: await req.allHeaders(),
              body: req.postData(),
            }),
            { DB: db, PLAYVERSE_ROOM_SIGNING_KEY: rooms?.secret },
          );
      if (rooms && req.postDataJSON()?.op === "room")
        ticket = (await resp.clone().json()).ticket;
      return route.fulfill({
        status: resp.status,
        headers: Object.fromEntries(resp.headers),
        body: await resp.text(),
      });
    }
    if (url.origin !== origin) return route.abort();
    return route.fulfill({
      path:
        dir + url.pathname + (url.pathname.endsWith("/") ? "index.html" : ""),
    });
  });
  return p;
}
const click = (p, name) => p.getByRole("button", { name, exact: true }).click();
try {
  const [a, b] = await Promise.all([tab(390), tab(1280)]);
  await Promise.all(
    [a, b].map(async (p) => {
      await p.goto(origin + "/play-chess-online/");
      await click(p, "Find opponent");
      await p.locator(".clock").first().waitFor();
    }),
  );
  const [white, black] =
    (await a.locator("h2").textContent()) === "Your move" ? [a, b] : [b, a];
  if (rooms)
    for (const p of [a, b]) await p.locator('[title="WebSocket"]').waitFor();
  count = 0;
  const times = [];
  for (const [i, lan] of [
    "e2e4",
    "e7e5",
    "g1f3",
    "b8c6",
    "f1b5",
    "a7a6",
    "b5a4",
    "g8f6",
    "e1g1",
    "f8e7",
  ].entries()) {
    const [p, q] = i % 2 ? [black, white] : [white, black];
    await p.getByRole("heading", { name: "Your move", exact: true }).waitFor();
    await p.waitForTimeout([160, 360, 460, 100, 280][i % 5]);
    await p.locator("[data-sq=" + lan.slice(0, 2) + "]").click();
    const end = q.evaluate(
      (s) =>
        new Promise((res, reject) => {
          const timer = setTimeout(
            () => reject(Error("Opponent board update timed out")),
            7500,
          );
          const el = document.querySelector("[data-sq=" + s + "]");
          const obs = new MutationObserver(() => {
            clearTimeout(timer);
            obs.disconnect();
            requestAnimationFrame(() => res(Date.now()));
          });
          obs.observe(el, {
            attributes: true,
            attributeFilter: ["aria-label"],
          });
        }),
      lan.slice(2),
    );
    const start = await p
      .locator("[data-sq=" + lan.slice(2) + "]")
      .evaluate((el) => {
        const t = Date.now();
        el.click();
        return t;
      });
    times.push((await end) - start);
    console.log(lan, times.at(-1));
  }
  assert.deepEqual(errors, []);
  const list = times.toSorted((a, b) => a - b);
  console.log("Median", (list[4] + list[5]) / 2, "polls", count);
  if (rooms) {
    assert.ok(count <= 4);
    await b.locator(".chat summary").click();
    await click(b, "Nice move!");
    await b.locator(".chat summary").click();
    await a.locator(".unread").waitFor();
    for (const [width, height] of [
      [390, 844],
      [360, 640],
      [320, 568],
      [768, 1024],
      [844, 390],
      [568, 320],
    ]) {
      await a.setViewportSize({ width, height });
      await a.locator(".openMoves").waitFor();
      const layout = await a.evaluate(() => ({
        size: [innerWidth, innerHeight],
        scroll: [
          scrollX,
          scrollY,
          document.body.scrollWidth,
          document.documentElement.scrollHeight,
        ],
        bounds: [
          ".squares",
          ".matchTools",
          ".head .avatar",
          ".matchTools .control button",
          ".unread",
          ".resignAction",
          ".chat summary",
          ".drawAction",
          ".openMoves",
        ].map((sel) => {
          const r = document.querySelector(sel).getBoundingClientRect();
          return [sel, ...[r.left, r.top, r.right, r.bottom].map(Math.round)];
        }),
      }));
      const [x, y, w, h] = layout.scroll;
      assert.ok(
        !x && !y && w <= width + 1 && h <= height + 1,
        JSON.stringify(layout),
      );
      for (const [selector, left, top, right, bottom] of layout.bounds) {
        assert.ok(
          left >= -1 &&
            top >= -1 &&
            right <= width + 1 &&
            bottom <= height + 1 &&
            right > left &&
            bottom > top,
          selector + " " + JSON.stringify(layout),
        );
      }
      console.log("One-screen match", width, height);
      if (process.env.QA_SHOTS)
        await a.screenshot({ path: "/tmp/match" + width + ".png" });
    }
    await a.setViewportSize({ width: 390, height: 844 });
    await click(a, "Moves");
    await a.locator(".matchSheet .moves").getByText("O-O").waitFor();
    await a.keyboard.press("Escape");
    await a.locator(".chat summary").click();
    await a.locator(".chatlog").getByText("Nice move!").waitFor();
    await a.locator(".unread").waitFor({ state: "hidden" });
    if (process.env.QA_SHOTS)
      await a.screenshot({ path: "/tmp/sheet.png", animations: "disabled" });
    await click(a, "Nice move!");
    await b.locator(".unread").waitFor();
    await b.context().setOffline(true);
    await b.locator(".matchStatus").getByText("Offline").waitFor();
    await a.locator('[title="WebSocket"]').waitFor({ state: "hidden" });
    await b.context().setOffline(false);
    for (const p of [a, b]) await p.locator('[title="WebSocket"]').waitFor();
    await a.locator(".chat input").fill("draft");
    await click(b, "Offer draw");
    await a.locator(".drawCard").waitFor();
    await a.locator(".matchSheet").waitFor({ state: "hidden" });
    if (process.env.QA_SHOTS)
      await a.screenshot({
        path: "/tmp/draw-mobile.png",
        animations: "disabled",
      });
    await click(a, "View board");
    await click(a, "Draw offer");
    await click(a, "Decline");
    await b
      .getByRole("button", { name: "Draw declined", exact: true })
      .waitFor();
    await a.locator(".chat summary").click();
    assert.equal(await a.locator(".chat input").inputValue(), "draft");
    await click(a, "Close");
    await white.locator("[data-sq=d2]").click();
    await white.locator("[data-sq=d3]").click();
    await click(a, "Offer draw");
    await b.locator(".drawCard").waitFor();
    if (process.env.QA_SHOTS)
      await b.screenshot({
        path: "/tmp/draw-desktop.png",
        animations: "disabled",
      });
    await click(b, "Accept draw");
    for (const p of [a, b]) await p.locator(".finish").waitFor();
    assert.deepEqual(errors, []);
    await a.locator(".finish .repeatMatch .again").click();
    await b
      .locator(".finish")
      .getByText("Accept rematch", { exact: true })
      .click();
    for (const p of [a, b]) await p.locator(".liveBoard").waitFor();
    await black.getByRole("heading", { name: "Your move" }).waitFor();
    console.log("Rematch with reversed colors passed");
    console.log("Socket move delivery, chat and draw passed");
  }
} finally {
  await browser.close();
  await rooms?.dispose();
}
// Optional fixed latency per database round trip, including one delay per
// transaction. This does not model an Internet route or Cloudflare routing.
function timedDatabase() {
  const db = database();
  const delay = Number(process.env.PV_DB_DELAY_MS || 0);
  if (!delay) return db;
  const pause = () => new Promise((resolve) => setTimeout(resolve, delay));
  console.log("Simulated DB delay (ms)", delay);
  return {
    async batch(ops) {
      await pause();
      return db.batch(ops);
    },
    prepare(sql) {
      return {
        bind(...args) {
          const stmt = db.prepare(sql).bind(...args);
          return {
            ...stmt,
            async first() {
              await pause();
              return stmt.first();
            },
            async all() {
              await pause();
              return stmt.all();
            },
          };
        },
      };
    },
  };
}
