import { mockAds } from "./mock-ads.mjs";
import { split, dir, origin, rewrite } from "./web-host.mjs";
import { chromium } from "playwright";
import { database } from "./db.js";
import worker from "../dist/server/index.js";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { codes, entry, slugs } from "../src/catalog.js";
let dropAck = false,
  attempts = 0;
const db = database(),
  errors = [];
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--disable-webgl"],
});
const sites = "https://playverse-arcade.corkynashi128.chatgpt.site";
const sitemap = readFileSync(dir + "/sitemap.xml", "utf8");
for (const lang of codes)
  for (const [i] of slugs.entries()) {
    const { path, name } = entry(lang, i);
    const html = readFileSync(dir + path + "index.html", "utf8");
    assert.ok(sitemap.includes("<loc>" + origin + path + "</loc>"));
    assert.ok(
      html.includes('<link rel="canonical" href="' + origin + path + '">'),
    );
    assert.equal(html.match(/<link rel="alternate"/g)?.length, 9);
    assert.ok(html.includes("<h1>" + name + "</h1>"));
    assert.equal(html.match(/<title>/g)?.length, 1);
  }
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
  await p.routeWebSocket("**/*", (ws) => ws.close());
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
      const resp =
        split && url.origin === origin
          ? await rewrite(
              new Request(url, {
                method: req.method(),
                headers: await req.allHeaders(),
                body: req.postData(),
              }),
              { DB: db },
              worker,
            )
          : await worker.fetch(
              new Request(url, {
                method: req.method(),
                headers: await req.allHeaders(),
                body: req.postData(),
              }),
              { DB: db },
            );
      if (
        req.method() === "POST" &&
        req.postDataJSON()?.op === "move" &&
        resp.ok
      ) {
        attempts++;
        assert.ok(Number.isInteger(req.postDataJSON().version));
        if (dropAck) {
          dropAck = false;
          return route.abort("failed");
        }
      }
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
  if (split) await mockAds(p);
  return p;
}
const click = (p, name) => p.getByRole("button", { name, exact: true }).click();
try {
  const a = await tab(360),
    b = await tab(1320);
  for (const [i] of slugs.entries()) {
    const lang = codes[i % 8];
    const { name, path } = entry(lang, i);
    await a.goto(origin + path);
    await a.locator("[data-sq=e4]").waitFor({ state: "attached" });
    assert.equal(await a.locator("h1").innerText(), name);
    const overflow = await a.evaluate(
      () => document.body.scrollWidth - innerWidth,
    );
    console.log(path, overflow, await a.locator("h2").first().innerText());
    if (overflow > 1) errors.push(path + " overflow " + overflow);
    if ([2, 5, 7, 10].includes(i))
      await a.screenshot({ path: "/tmp/route" + i + ".jpg", fullPage: true });
  }
  await a.goto(origin + "/beat-my-chess/");
  await click(a, "Start challenge");
  await a.screenshot({ path: "/tmp/race.jpg", fullPage: true });
  async function solve(p) {
    const set = [];
    for (let i = 0; i < 5; i++) {
      await click(p, "Show hint");
      const [from, to] = (await p.locator(".notice").innerText()).match(
        /[a-h][1-8]/g,
      );
      set.push(from + to);
      for (const sq of [from, to])
        await p.locator("[data-sq=" + sq + "]").click();
      if (await p.locator(".cover").count())
        await click(
          p,
          (await p.locator(".notice").innerText())
            .split(" to ")
            .at(-1)
            .replace(/^./, (c) => c.toUpperCase()),
        );
    }
    await p.getByText("Rematch", { exact: true }).waitFor();
    return set;
  }
  const moves = await solve(a);
  const link = new URL(
    await a.locator('a[href*="wa.me"]').getAttribute("href"),
  ).searchParams
    .get("text")
    .split("\n")
    .pop();
  assert.ok(link.startsWith(origin + "/beat-my-chess/#v1-"));
  await b.goto(link);
  await click(b, "Start challenge");
  assert.deepEqual(await solve(b), moves);
  console.log("Shared round passed");
  await a.goto(origin + "/chess-with-friends/");
  await click(a, "Invite a friend");
  const invite = await a.locator(".urlBox").inputValue();
  assert.ok(invite.startsWith(origin + "/chess-with-friends/#invite="));
  await b.goto(invite);
  await click(b, "Join game");
  await a.locator(".chat summary").click();
  await a.locator(".chat input").fill("Good luck 👋");
  await click(a, "Send");
  await b.locator(".unread").waitFor();
  assert.equal(await b.locator(".unread").textContent(), "1");
  await b.locator(".chat summary").click();
  await b.locator(".unread").waitFor({ state: "hidden" });
  await b.getByText("Good luck 👋").waitFor();
  await b.locator(".chat input").fill("my draft");
  await click(b, "Nice move!");
  await a.locator(".chatlog").getByText("Nice move!").waitFor();
  assert.equal(await b.locator(".chat input").inputValue(), "my draft");
  assert.equal(
    await a.evaluate(() => document.body.scrollWidth <= innerWidth),
    true,
  );
  await a.locator(".chat").screenshot({ path: "/tmp/chatmobile.png" });
  await b.screenshot({ path: "/tmp/chat.jpg", fullPage: true });
  await click(a, "Close");
  await click(b, "Report");
  await b.getByText("Reported", { exact: true }).waitFor();
  assert.ok(!(await b.locator(".chat input").count()));
  await click(b, "Unmute");
  await b.getByText("Good luck 👋").waitFor();
  // Delay the move response. The user should see their piece immediately,
  // but a rejected request must restore the authoritative board.
  const [white, black] =
    (await a.locator("h2").textContent()) === "Your move" ? [a, b] : [b, a];
  async function move(p, lan) {
    await p.getByRole("heading", { name: "Your move", exact: true }).waitFor();
    for (const sq of [lan.slice(0, 2), lan.slice(2)])
      await p.locator("[data-sq=" + sq + "]").click();
  }
  await black.context().setOffline(true);
  await black.locator(".matchStatus").getByText("Offline").waitFor();
  await black.context().setOffline(false);
  await black
    .locator(".matchStatus")
    .getByText("Live", { exact: true })
    .waitFor();
  let release;
  const rejected = new Promise((resolve) => (release = resolve));
  const rejectOnce = async (route) => {
    if (route.request().postDataJSON()?.op !== "move") return route.fallback();
    await rejected;
    return route.fulfill({ status: 409, json: { error: "Position changed" } });
  };
  await white.route("**/api/guest", rejectOnce);
  await move(white, "f2f3");
  await white.locator('[aria-label="f3 white Pawn"]').waitFor();
  assert.equal(await white.locator(".finish").count(), 0);
  release();
  await white.locator('[aria-label="f2 white Pawn"]').waitFor();
  await white.unroute("**/api/guest", rejectOnce);
  await click(black, "Style");
  await black.getByRole("checkbox", { name: /Premove/ }).check();
  await click(black, "Done");
  const stage = async (from, to) => {
    for (const sq of [from, to])
      await black.locator("[data-sq=" + sq + "]").click();
    await black.locator(".queueBar button").waitFor();
    assert.equal(await black.locator(".queued").count(), 2);
  };
  await stage("c7", "c5");
  await black.keyboard.press("Escape");
  await black.locator(".queueBar button").waitFor({ state: "hidden" });
  await stage("e7", "e5");
  // Lose the reply after commit. The client should confirm by ply, even if
  // the opponent's premove has landed before the full state is fetched.
  dropAck = true;
  await move(white, "f2f3");
  await white.locator('[aria-label="e5 black Pawn"]').waitFor();
  await white.locator(".matchStatus").getByText("Move confirmed").waitFor();
  assert.equal(attempts, 2);
  await stage("a7", "b6");
  await move(white, "g2g4");
  await black.getByText("Premove cancelled", { exact: true }).waitFor();
  await move(black, "d8h4");
  for (const p of [white, black]) {
    await p
      .locator(".finish")
      .getByText("Checkmate", { exact: true })
      .waitFor();
    assert.match(
      await p.locator(".finish").innerText(),
      p === white ? /You lost/ : /You won/,
    );
    assert.equal(await p.locator(".chat input").count(), 0);
    await p
      .locator(".finish")
      .evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
    const frame = await p.locator(".boardFrame").boundingBox(),
      card = await p.locator(".finish").boundingBox();
    assert.ok(
      Math.abs(frame.y + frame.height / 2 - card.y - card.height / 2) < 1,
    );
    assert.ok(card.width < frame.width);
    await p.locator(".boardStage").screenshot({
      path: p === a ? "/tmp/mate-phone.png" : "/tmp/mate-large.png",
    });
  }
  await click(white, "Analyze game");
  await white.locator(".practiceStart").click({ timeout: 16000 });
  const drill = white.locator("dialog.practice");
  await drill.getByText("Find a better move").waitFor();
  for (const sq of ["e2", "e4"])
    await drill.locator("[data-sq=" + sq + "]").click();
  await drill.locator(".compareMoves").waitFor();
  await drill.getByText("Thinking…").waitFor({ state: "hidden" });
  assert.ok(!(await drill.locator(".compareMoves").innerText()).includes("—"));
  await drill.screenshot({ path: "/tmp/drill.png" });
  await drill.getByRole("button", { name: "Try again" }).click();
  await drill.getByText("Find a better move").waitFor();
  await drill.getByRole("button", { name: "Done" }).click();
  assert.equal(await white.locator('[aria-label="h4 black Queen"]').count(), 1);
  assert.equal(await white.locator(".moves button").count(), 4);
  await click(white, "Play again");
  await white.getByRole("button", { name: "Find opponent" }).waitFor();
  console.log("Move preview, rollback and both checkmate results passed");
  await a.goto(origin + "/embed/?mode=local&lang=hi");
  for (const sq of ["f2", "f3", "e7", "e5", "g2", "g4", "d8", "h4"])
    await a.locator("[data-sq=" + sq + "]").click();
  await a.locator(".finish").getByText("शह और मात", { exact: true }).waitFor();
  await a
    .locator(".finish")
    .evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
  await a.locator(".boardStage").screenshot({ path: "/tmp/hindi-mate.png" });
  await a.locator(".again").click();
  assert.equal(await a.locator(".finish").count(), 0);
  assert.equal(await a.locator('[aria-label="f2 white Pawn"]').count(), 1);
  const fromBox = await a.locator("[data-sq=e2]").boundingBox();
  const toBox = await a.locator("[data-sq=e4]").boundingBox();
  await a.mouse.move(
    fromBox.x + fromBox.width / 2,
    fromBox.y + fromBox.height / 2,
  );
  await a.mouse.down();
  await a.locator("[data-sq=e2].selected").waitFor();
  const x = toBox.x + toBox.width / 2,
    y = toBox.y + toBox.height / 2;
  await a.mouse.move(x, y, { steps: 5 });
  await a.locator("[data-sq=e4].hoverTarget").waitFor();
  const lift = await a.locator(".lift").boundingBox();
  assert.ok(
    Math.abs(lift.x + lift.width / 2 - x) < 3 &&
      Math.abs(lift.y + lift.height / 2 - y) < 8,
    JSON.stringify({ x, y, lift }),
  );
  await a.mouse.up();
  await a.locator('[aria-label="e4 white Pawn"]').waitFor();
  assert.equal(
    await a
      .locator("[data-sq=e4] span")
      .evaluate((el) => el.getAnimations().length),
    0,
  );
  // Observe actual animation creation inside the document. A real drag should
  // not replay the path, and a tap should not restart on the next selection.
  await a.evaluate(() => {
    window.travel = [];
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (...args) {
      const animation = animate.apply(this, args);
      if (this.matches("[data-sq] > span"))
        window.travel.push([
          this.parentNode.dataset.sq,
          animation.effect.getTiming().duration,
        ]);
      return animation;
    };
  });
  for (const sq of ["d7", "d5", "f1", "b5"])
    await a.locator("[data-sq=" + sq + "]").click();
  await a.locator(".check[data-sq=e8]").waitFor();
  await a.locator(".checkLabel").waitFor();
  await a.locator("[data-sq=c7]").click();
  assert.deepEqual(await a.evaluate(() => window.travel), [
    ["d5", 142],
    ["b5", 184],
  ]);
  await a.emulateMedia({ reducedMotion: "reduce" });
  await a.locator("[data-sq=c6]").click();
  await a.locator("[data-sq=c6][aria-label='c6 black Pawn']").waitFor();
  assert.equal(await a.locator(".check").count(), 0);
  assert.equal(await a.evaluate(() => window.travel.length), 2);

  assert.deepEqual(errors, []);
  console.log("Passed guest matchmaking, typed messages, mute and report");
} finally {
  await browser.close();
}
