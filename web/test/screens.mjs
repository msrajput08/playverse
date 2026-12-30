import { chromium } from "playwright";
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
const page = await browser.newPage({ viewport: { width: 1366, height: 920 } });
page.on("pageerror", console.error);
await page.goto("http://localhost:8080");
async function snap(name) {
  await page.waitForTimeout(300);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: "/tmp/" + name + ".png" });
}
await snap("lobby");
await page.setViewportSize({ width: 390, height: 850 });
await snap("phone");
await page.locator("article a").first().click();
await page.getByText("Computer", { exact: true }).click({ timeout: 4000 });
await snap("chess");
await browser.close();
