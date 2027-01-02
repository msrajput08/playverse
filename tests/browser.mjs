// Offline integration test against built client, bundled Worker and a disposable database.
import { chromium } from "playwright";
import { database } from "./db.js";
import worker from "../dist/server/index.js";
import assert from "node:assert/strict";
const db = database(),
  errors = [];
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--disable-dev-shm-usage", "--enable-unsafe-swiftshader"],
});
async function guest(width, height) {
  const page = await browser.newPage({ viewport: { width, height } });
  page.setDefaultTimeout(24000);
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/*", async (route) => {
    if (new URL(route.request().url()).pathname === "/api/view")
      return route.fulfill({ status: 204 });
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
      path: "dist/client" + (path.endsWith("/") ? path + "index.html" : path),
    });
  });
  await page.goto("https://play.test/");
  await page.waitForSelector("[data-sq=e2]");
  if (await page.locator("#analytics-decline").isVisible())
    await page.locator("#analytics-decline").click();
  await page.locator(".squares:not(.sculpt)").waitFor();
  await page.getByRole("button", { name: "2D", exact: true }).click();
  await page.locator(".squares.sculpt").waitFor();
  if (process.env.QA_SHOTS)
    await page.screenshot({
      path: "/tmp/board" + width + ".jpg",
      fullPage: true,
    });
  console.log(width, await page.locator(".squares").getAttribute("class"));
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
  if (await a.locator(".cover").count())
    await click(
      a,
      (await a.locator(".notice").innerText())
        .split(" to ")
        .at(-1)
        .replace(/^./, (c) => c.toUpperCase()),
    );
  await click(a, "Continue");
  await a.locator(".progress .retry").waitFor();
  for (const p of [a, b]) {
    await click(p, "Online");
    await click(p, "Find opponent");
  }
  await Promise.all([a, b].map((p) => p.locator(".clock").first().waitFor()));
  const [w, black] =
    (await a.locator("h2").textContent()) === "Your move" ? [a, b] : [b, a];
  await w.locator("[data-sq=e2]").dragTo(w.locator("[data-sq=e4]"));
  await black.getByRole("heading", { name: "Your move" }).waitFor();
  await move(black, "c7", "c5");
  await w.locator('[data-sq=c5][aria-label="c5 black Pawn"]').waitFor();
  await click(w, "Offer draw");
  await click(black, "Accept draw");
  await w.getByRole("heading", { name: "Draw" }).waitFor();
  await click(w, "Analyze game");
  await w.getByText("Game review", { exact: true }).first().waitFor();
  await click(w, "Back");
  await w.locator(".turning").waitFor();
  await click(w, "Play another");
  await click(w, "Invite a friend");
  const link = await w.locator(".urlBox").inputValue();
  const friend = await guest(412, 870);
  await friend.goto("about:blank");
  await friend.goto(link);
  await click(friend, "Join game");
  await Promise.all(
    [w, friend].map((p) => p.locator(".clock").first().waitFor()),
  );
  await friend.reload();
  await friend.locator(".clock").first().waitFor();
  await click(friend, "Resign");
  await friend
    .getByRole("dialog")
    .getByRole("button", { name: "Resign" })
    .click();
  await w.getByRole("heading", { name: "You won" }).waitFor();
  await click(w, "Play");
  if (await w.getByRole("button", { name: "New game" }).count())
    await click(w, "New game");
  await click(w, "Pass & play");
  await click(w, "Start game");
  for (const m of ["f2f3", "e7e5", "g2g4", "d8h4"])
    await move(w, m.slice(0, 2), m.slice(2));
  await w.getByText("Black wins by checkmate").waitFor();
  await w.locator(".finish").getByText("Checkmate", { exact: true }).waitFor();
  assert.match(await w.locator(".finish").innerText(), /Black wins/);
  assert.equal(await w.locator(".mated").getAttribute("data-sq"), "e1");
  await click(w, "View board");
  assert.equal(await w.locator(".finish").count(), 0);
  await click(w, "Analyze game");
  await w.getByText(/Turning point/).waitFor();
  await w.locator(".turning").click();
  await click(w, "What if?");
  await w.getByText("What if?", { exact: true }).waitFor();
  await click(w, "Return to original game");
  await w.getByText("Black wins by checkmate").waitFor();
  await click(w, "Guest");
  await w.locator(".recents .gameRow").first().waitFor();
  await click(w, "Close");
  await click(w, "Puzzles");
  await click(w, "Endless");
  await w.waitForFunction(() => !!localStorage["pv2-board-ladder-2"]);
  await click(w, "Mate in 2");
  for (let j = 0; j < 2; j++) {
    await click(w, "Show hint");
    const msg = await w.locator(".notice").innerText();
    const sq = msg.match(/[a-h][1-8]/g);
    await move(w, ...sq);
    if (msg.includes("Promote"))
      await click(
        w,
        msg
          .split(" to ")
          .at(-1)
          .replace(/^./, (c) => c.toUpperCase()),
      );
  }
  await click(w, "Continue");
  await w.getByText("Level 2", { exact: true }).waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "Passed mobile and desktop layout, Stockfish, persistence, variation, daily, pairing, moves, draw, private invites, reconnect, resignation, checkmate, analysis, generation and deep puzzles",
  );
} finally {
  console.log(errors);
  await browser.close();
}
