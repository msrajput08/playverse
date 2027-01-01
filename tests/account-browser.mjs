import { chromium } from "playwright";
import { database } from "./db.js";
import worker from "../dist/server/index.js";
import assert from "node:assert/strict";
import { origin } from "../src/catalog.js";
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
async function tab(width) {
  const p = await browser.newPage({
    viewport: { width, height: 740 },
    serviceWorkers: "block",
  });
  p.setDefaultTimeout(10000);
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() =>
    localStorage.setItem("playverse.analyticsConsent", "decline"),
  );
  await p.route("**/*", async (r) => {
    const req = r.request(),
      u = new URL(req.url());
    if (![origin, service].includes(u.origin)) return r.abort();
    if (!u.pathname.startsWith("/api/"))
      return r.fulfill({
        path:
          "dist/client" +
          u.pathname +
          (u.pathname.endsWith("/") ? "index.html" : ""),
      });
    const request = new Request(u, {
      method: req.method(),
      headers: await req.allHeaders(),
      body: req.postData(),
    });
    const res =
      u.origin === service
        ? await worker.fetch(request, env)
        : await proxy(request, env, async (url, options) =>
            worker.fetch(new Request(url, options), env),
          );
    const headers = Object.fromEntries(res.headers);
    if (headers["set-cookie"])
      headers["set-cookie"] = res.headers.getSetCookie().join("\n");
    return r.fulfill({ status: res.status, body: await res.text(), headers });
  });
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
  await a.goto(origin + "/");
  await button(a, "Guest");
  await link(a, "Create account");
  await fill(a, password, true);
  await button(a, "Create account");
  const code = await a.locator("code").innerText();
  assert.ok(code.length > 30);
  await link(a, "Continue to chess");
  await button(a, "Account");
  await a.getByText(/Bullet 1200/).waitFor();
  assert.equal(
    await a.evaluate(() => document.cookie.includes("__Host-pv-session")),
    false,
  );
  await link(a, "Sign out");
  await button(a, "Sign out");
  await button(a, "Guest");
  await link(a, "Sign in · Email");
  await fill(a, password);
  await button(a, "Sign in");
  await button(a, "Account");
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
  assert.deepEqual(errors, []);
  console.log(
    "Guest → register → progress → logout → login → desktop reset → rated page, revoked session and 8 languages passed",
  );
} finally {
  await browser.close();
}
