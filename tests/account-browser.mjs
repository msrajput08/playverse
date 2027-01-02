import { mockAds } from "./mock-ads.mjs";
import { split, dir, origin, rewrite } from "./web-host.mjs";
import { chromium } from "playwright";
import { database } from "./db.js";
import worker from "../dist/server/index.js";
import assert from "node:assert/strict";

import { service } from "../src/hosts.js";
import { proxy } from "../edge/accounts.js";
const env = { DB: database(), PLAYER_KEY: crypto.randomUUID() };
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--disable-webgl"],
});
const errors = [];
const password = crypto.randomUUID();
const email = "browser@example.invalid";
const button = (p, name) =>
  p.getByRole("button", { name, exact: true }).click();
const link = (p, name) => p.getByRole("link", { name, exact: true }).click();
async function tab(width, ctx) {
  const p = await (
    ctx ||
    (await browser.newContext({
      viewport: { width, height: 740 },
      serviceWorkers: "block",
    }))
  ).newPage();
  p.setDefaultTimeout(10000);
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() =>
    localStorage.setItem("playverse.analyticsConsent", "decline"),
  );
  await p.routeWebSocket("**/*", (socket) => socket.close());
  await p.route("**/*", async (r) => {
    if (new URL(r.request().url()).pathname === "/api/view")
      return r.fulfill({ status: 204 });
    if (new URL(r.request().url()).pathname.startsWith("/_vercel/"))
      return r.fulfill({
        status: 200,
        contentType: "application/javascript",
        body: "",
      });
    const req = r.request(),
      u = new URL(req.url());
    if (![origin, service].includes(u.origin)) return r.abort();
    if (!u.pathname.startsWith("/api/"))
      return r.fulfill({
        path: dir + u.pathname + (u.pathname.endsWith("/") ? "index.html" : ""),
      });
    const request = new Request(u, {
      method: req.method(),
      headers: await req.allHeaders(),
      body: req.postData(),
    });
    const res =
      split && u.origin === origin
        ? await rewrite(request, env, worker)
        : u.origin === service
          ? await worker.fetch(request, env)
          : await proxy(request, env, async (url, options) =>
              worker.fetch(new Request(url, options), env),
            );
    const headers = Object.fromEntries(res.headers);
    if (headers["set-cookie"])
      headers["set-cookie"] = res.headers.getSetCookie().join("\n");
    return r.fulfill({ status: res.status, body: await res.text(), headers });
  });
  if (split) await mockAds(p);
  return p;
}
async function fill(p, pass, confirm = false) {
  await p.locator("[name=email]").fill(email);
  await p.locator("[name=password]").fill(pass);
  if (confirm) await p.locator("[name=confirm]").fill(pass);
}
try {
  const a = await tab(360),
    b = await tab(1280);
  const other = await tab(360, a.context());
  await other.goto(origin + "/");
  await other.getByRole("button", { name: "Guest", exact: true }).waitFor();
  await a.goto(origin + "/");
  await button(a, "Guest");
  await link(a, "Create account");
  await fill(a, password, true);
  await button(a, "Create account");
  const code = await a.locator("code").innerText();
  assert.ok(code.length > 30);
  await link(a, "Continue to chess");
  await button(a, "Account");
  await a.locator(".pvRatings").getByText("1200").first().waitFor();
  assert.equal(
    await a.evaluate(() => document.cookie.includes("__Host-pv-session")),
    false,
  );
  await other.bringToFront();
  await other.getByRole("button", { name: "Account", exact: true }).waitFor();
  const invite =
    origin + "/chess-with-friends/#invite=rapid:private:" + crypto.randomUUID();
  for (const outage of [false, true]) {
    const c = await tab(360, a.context());
    if (outage)
      await c.route("**/api/member", (r) =>
        JSON.parse(r.request().postData()).op === "seen"
          ? r.fulfill({ status: 503, body: "{}" })
          : r.fallback(),
      );
    await c.goto(invite);
    if (outage) await c.locator(".warn").waitFor();
    await c.getByText("Chess invitation").first().waitFor();
    await c.getByRole("button", { name: "Account", exact: true }).waitFor();
    assert.equal(c.url(), invite);
    await c.close();
  }
  await a.bringToFront();
  await button(a, "Set username");
  await a.getByLabel("Username", { exact: true }).fill("GameRook");
  await button(a, "Save");
  await a.getByText("@GameRook", { exact: true }).waitFor();
  await a.locator(".dialog").screenshot({ path: "/tmp/overview.png" });
  await button(other, "Account");
  await other.getByText("@GameRook", { exact: true }).waitFor();
  await a.bringToFront();
  await link(a, "Sign out");
  await button(a, "Sign out");
  await button(a, "Guest");
  await other.bringToFront();
  await other.getByRole("button", { name: "Guest", exact: true }).waitFor();
  await other.close();
  await link(a, "Sign in · Email");
  await fill(a, password);
  await button(a, "Sign in");
  await button(a, "Account");
  await a.getByText("@GameRook", { exact: true }).waitFor();
  await b.goto(origin + "/play-chess-online/");
  await button(b, "Rated");
  await link(b, "Sign in · Rated");
  await button(b, "Forgot password?");
  await fill(b, password + "2", true);
  await b.locator("[name=code]").fill(code);
  await button(b, "Reset password");
  assert.notEqual(await b.locator("code").innerText(), code);
  await link(b, "Continue to chess");
  await b.getByRole("button", { name: "Account" }).waitFor();
  await b.getByRole("button", { name: "Find opponent" }).waitFor();
  await a.reload();
  await a.getByRole("button", { name: "Guest" }).waitFor();
  for (const lang of ["en", "es", "hi", "pt", "de", "fr", "id", "ar"]) {
    await a.goto(origin + "/account/?mode=register&lang=" + lang);
    await a.locator("form").waitFor();
    assert.ok(
      await a.evaluate(() => document.body.scrollWidth <= innerWidth),
      lang,
    );
  }
  const legacy = await tab(390);
  await legacy.goto(origin + "/");
  await legacy.evaluate(() =>
    localStorage.setItem("pv2-legacy", String(Date.now() + 60000)),
  );
  await legacy.goto(invite);
  await legacy.waitForURL(invite.replace(origin, service));
  await legacy.close();
  const friend = await tab(360);
  await friend.goto(origin + "/account/?mode=register");
  await fill(friend, password, true);
  await friend.locator("[name=email]").fill("other@example.invalid");
  await button(friend, "Create account");
  await link(friend, "Continue to chess");
  await button(friend, "Account");
  await button(friend, "Set username");
  await friend.getByLabel("Username", { exact: true }).fill("NightSky");
  await button(friend, "Save");
  await friend.getByText("@NightSky", { exact: true }).waitFor();
  await button(friend, "Friends");
  await friend.getByLabel("Friend’s username").fill("gamerook");
  await button(friend, "Add friend");
  await friend.getByText("Request sent").waitFor();
  await b.goto(origin + "/#dashboard");
  await b.getByRole("button", { name: /^Friends\b/ }).click();
  await button(b, "Accept");
  await b.getByRole("button", { name: "Challenge", exact: true }).waitFor();
  await b.locator(".dialog").screenshot({ path: "/tmp/playerdesktop.png" });
  await button(b, "Challenge");
  await button(b, "Challenge @NightSky");
  await b.getByText(/Waiting for @NightSky/).waitFor();
  await button(friend, "Refresh");
  await friend.getByRole("button", { name: /Join game/ }).waitFor();
  await friend.locator(".dialog").screenshot({ path: "/tmp/friend.png" });
  assert.ok(
    await friend
      .locator(".dialog")
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
  );
  await friend.getByRole("button", { name: /Join game/ }).click();
  await button(friend, "Join game");
  for (const p of [b, friend])
    await p.locator(".chat").waitFor({ state: "attached" });
  console.log(
    "Verified cross-tab auth, invite with history outage, dashboard, rename, friend request, acceptance and private game.",
  );
  assert.deepEqual(errors, []);
  console.log(
    "Guest → register → progress → logout → login → desktop reset → rated page, revoked session and 8 languages passed",
  );
} finally {
  await browser.close();
}
