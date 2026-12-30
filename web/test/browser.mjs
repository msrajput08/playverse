import { chromium } from "playwright";
import { games } from "../src/catalog.ts";
import assert from "node:assert/strict";
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
const url = process.env.URL || "http://localhost:8080/";
const errors = [];
async function open() {
  let p = await browser.newPage({ viewport: { width: 375, height: 840 } });
  p.setDefaultTimeout(12000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url() + " " + r.status());
  });
  return p;
}
try {
  const p = await open();
  const button = (p, name) =>
    p.getByRole("button", { name, exact: true }).click();
  await p.goto(url);
  await button(p, "View all");
  assert.equal(await p.locator("article").count(), games.length);
  for (const g of games) {
    await p.locator('article a[href="#' + g.id + '"]').click();
    if (g.engine === "duel") await button(p, "Same device");
    await p.locator(".stage :is(button,canvas,input)").first().waitFor();
    await p.getByText("Loading…", {exact:true}).waitFor({state:"hidden"});
    await p.waitForTimeout(90);
    assert.equal(await p.locator(".stage h1").first().textContent(), g.title);
    const over = await p.evaluate(() =>
      [...document.querySelectorAll(".stage button,.stage input")].some(
        (b) => b.getBoundingClientRect().right > innerWidth + 1,
      ),
    );
    if (over) errors.push("Overflow: " + g.id);
    await p.locator(".toolbar a").first().click();
  }
  console.log("Opened", games.length, "activities", errors);
  await button(p, "Sign in");
  await button(p, "New here? Create account");
  const name = "t" + Date.now(),
    pw = "temporary-test";
  async function login(register) {
    await p.locator("[name=name]").fill(name);
    await p.locator("[name=password]").fill(pw);
    await button(p.locator("form"), register ? "Create account" : "Sign in");
    await p.getByRole("button", { name, exact: true }).waitFor();
  }
  await login(true);
  await button(p, "Favorite Chess");
  await p.waitForTimeout(600);
  await button(p, name);
  await button(p, "Sign out");
  await p.locator(".overlay").waitFor({ state: "hidden" });
  await button(p, "Sign in");
  await login(false);
  await button(p, "Favorites");
  await p.locator('article a[href="#chess"]').waitFor();
  await button(p, name);
  p.once("dialog", (d) => d.accept());
  await button(p, "Delete account");
  await p.locator(".overlay").waitFor({ state: "hidden" });
  await p.getByRole("button", { name: "Sign in" }).waitFor();
  console.log("Account persistence and deletion OK");
  const q = await open();
  await p.goto(url + "#xo");
  await button(p, "Private room");
  await p.getByText("Invite a friend").waitFor();
  await q.goto(p.url());
  for (const [j, i] of [0, 3, 1, 4, 2].entries())
    await button(j % 2 ? q : p, "Cell " + i);
  await p.getByText("You win!").waitFor();
  await q.getByText("Opponent wins").waitFor();
  console.log("Room and game result OK");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
