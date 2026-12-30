// Offline integration test against built client, bundled Worker and a disposable database.
import { chromium } from "playwright";
import { database } from "./db.js";
import worker from "../dist/server/index.js";
import assert from "node:assert/strict";
const db = database(),
  errors = [];
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--disable-dev-shm-usage"],
});
async function guest(width, height) {
  const page = await browser.newPage({ viewport: { width, height } });
  page.setDefaultTimeout(9500);
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/*", async (route) => {
    const req = route.request(),
      path = new URL(req.url()).pathname;
    if (path === "/api/play") {
      const res = await worker.fetch(
        new Request(req.url(), {
          method: "POST",
          headers: await req.allHeaders(),
          body: req.postData(),
        }),
        { DB: db },
      );
      return route.fulfill({
        status: res.status,
        headers: Object.fromEntries(res.headers),
        body: await res.text(),
      });
    }
    return route.fulfill({
      path: "dist/client" + (path === "/" ? "/index.html" : path),
    });
  });
  await page.goto("https://play.test/");
  await page.waitForSelector("[data-sq=e2]");
  assert.equal(await page.locator("[data-sq]").count(), 64);
  assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
  return page;
}
const click = (p, name) => p.getByRole("button", { name, exact: true }).click();
async function move(p, from, to) {
  for (const sq of [from, to]) await p.locator("[data-sq=" + sq + "]").click();
}
try {
  const a = await guest(390, 844),
    b = await guest(1366, 768);
  await move(a, "e2", "e4");
  await a.locator(".moves button").nth(1).waitFor();
  await a.reload();
  await a.locator(".moves button").nth(1).waitFor();
  await click(a, "Back");
  await click(a, "What if?");
  await a.getByText("What if?", { exact: true }).waitFor();
  await click(a, "Puzzles");
  await click(a, "Show hint");
  const [from, to] = (await a.locator(".notice").innerText()).match(
    /[a-h][1-8]/g,
  );
  await move(a, from, to);
  if (await a.locator(".cover").count()) await click(a, "Queen");
  await click(a, "Continue");
  await a.locator(".progress .retry").waitFor();
  for (const p of [a, b]) {
    await click(p, "Online");
    await click(p, "Find opponent");
  }
  await Promise.all([a, b].map((p) => p.locator(".clock").first().waitFor()));
  const [w, black] =
    (await a.locator("h2").textContent()) === "Your move" ? [a, b] : [b, a];
  await move(w, "e2", "e4");
  await black.getByRole("heading", { name: "Your move" }).waitFor();
  await move(black, "c7", "c5");
  await w.locator("[data-sq=c5] svg").waitFor();
  await click(w, "Offer draw");
  await click(black, "Accept draw");
  await w.getByRole("heading", { name: "Draw" }).waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "Passed mobile and desktop layout, Stockfish, persistence, variation, daily, pairing, moves and draw",
  );
} finally {
  console.log(errors);
  await browser.close();
}
