// Two isolated browser seats using the bundled Worker and disposable SQLite.
// Report propagation to the next frame, excluding public routing and WAN latency.
import { chromium } from "playwright";
import { database } from "./db.js";
import worker from "../dist/server/index.js";

import assert from "node:assert/strict";
import { origin } from "../src/catalog.js";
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
      const peer = await rooms.connect(ticket, (s) => socket.send(s));
      socket.onMessage((data) => peer.send(data));
      socket.onClose(() => peer.close(1000));
    });
  await p.route("**/*", async (route) => {
    const req = route.request(),
      url = new URL(req.url());
    if (url.origin === sites) {
      if (req.postDataJSON()?.op === "poll") count++;
      const resp = await worker.fetch(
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
        "dist/client" +
        url.pathname +
        (url.pathname.endsWith("/") ? "index.html" : ""),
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
    await a.locator(".chat summary").click();
    await click(a, "Nice move!");
    await b.locator(".unread").waitFor();
    await b.context().setOffline(true);
    await b.locator(".matchStatus").getByText("Offline").waitFor();
    await a.locator('[title="WebSocket"]').waitFor({ state: "hidden" });
    await b.context().setOffline(false);
    for (const p of [a, b]) await p.locator('[title="WebSocket"]').waitFor();
    await click(a, "Offer draw");
    await click(b, "Accept draw");
    for (const p of [a, b]) await p.locator(".finish").waitFor();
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
