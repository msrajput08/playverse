import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const b = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--disable-webgl"],
});
try {
  for (const id of process.argv[2]
    ? [process.argv[2]]
    : [
        "itch",
        "playgama",
        "poki",
        "crazygames",
        "gamepix",
        "y8",
        "gamedistribution",
      ]) {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } });
    if (id === "itch")
      await p.addInitScript(() => {
        Object.defineProperty(window, "localStorage", {
          get() {
            throw new DOMException("Storage denied", "SecurityError");
          },
        });
      });
    const issues = [];
    p.setDefaultTimeout(13000);
    p.on("pageerror", (e) => {
      console.error(e);
      issues.push(e.message);
    });
    const dir = "dist/" + id,
      source = "https://game.test/embed/folder/";
    const sdk = process.env.BRIDGE_JS;
    const scripts = {
      playgama: `window.calls=[];window.bridge={initialize:async()=>calls.push("init"),storage:{get:async k=>{calls.push("storage");return [null]},set:async()=>calls.push("save")},platform:{on:(k,v)=>window[k]=v,language:"en",sendMessage:m=>calls.push(m)},EVENT_NAME:{PAUSE_STATE_CHANGED:"pauseEvent",AUDIO_STATE_CHANGED:"audioEvent",INTERSTITIAL_STATE_CHANGED:"adEvent"},advertisement:{on:(k,v)=>window[k]=v,isInterstitialSupported:true,showInterstitial:()=>calls.push("ad")},setGameLoadingProgress:n=>calls.push(n)}`,
      poki: "window.PokiSDK={init:async()=>{},gameLoadingFinished:()=>window.done=true,gameplayStart:()=>{},gameplayStop:()=>{}}",
      crazygames:
        "window.CrazyGames={SDK:{init:async()=>{},game:{loadingStart:()=>{},loadingStop:()=>window.done=true,gameplayStart:()=>{},gameplayStop:()=>{}}}}",
      gamepix:
        "window.GamePix={events:{on:()=>{}},lifecycle:{loading:()=>{},loaded:()=>window.done=true,gameStart:()=>{}}}",
    };
    await p.route("**/*", (r) => {
      const url = r.request().url();
      if (url === "https://parent.test/")
        return r.fulfill({
          contentType: "text/html",
          body:
            '<style>body{margin:0}iframe{border:0;width:100vw;height:100vh}</style><iframe src="' +
            source +
            'index.html"></iframe>',
        });
      if (url.startsWith(source))
        return r.fulfill({ path: dir + "/" + new URL(url).pathname.slice(14) });
      if (
        url.endsWith(".js") &&
        scripts[id] &&
        readFileSync(dir + "/index.html", "utf8").includes(url)
      )
        return r.fulfill({
          contentType: "application/javascript",
          body: id === "playgama" && sdk ? readFileSync(sdk) : scripts[id],
        });
      if (
        sdk &&
        id === "playgama" &&
        url === "https://api.playgama.com/api/bridge/v1/timestamp/now"
      )
        return r.abort();
      issues.push(url);
      return r.abort();
    });
    await p.goto("https://parent.test/");
    const g = p.frames().find((f) => f.url().startsWith(source));
    await g.locator("[data-sq=e2]").waitFor();
    await g.waitForFunction(() => !!document.querySelector(".squares"));
    assert.equal(
      await g.evaluate(() => document.body.scrollWidth <= innerWidth),
      true,
    );
    await g.locator("[data-sq=e2]").click();
    await g.evaluate(() => {
      const target = document.querySelector("[data-sq=e4]");
      target.addEventListener(
        "pointerdown",
        () => {
          const start = performance.now();
          const observer = new MutationObserver(() => {
            if (!target.querySelector("span")) return;
            observer.disconnect();
            requestAnimationFrame(
              () => (window.firstMove = performance.now() - start),
            );
          });
          observer.observe(target, { childList: true });
        },
        { once: true },
      );
    });
    await g.locator("[data-sq=e4]").click();
    await g.locator(".moves button").nth(1).waitFor();
    await g.waitForFunction(() => Number.isFinite(window.firstMove));
    console.log(
      id,
      "input to first frame (ms)",
      Math.round(await g.evaluate(() => window.firstMove)),
    );
    if (id === "playgama" && !sdk) {
      await g.waitForFunction(() => calls.includes("save"));
      const calls = await g.evaluate(() => window.calls);
      assert.deepEqual(calls.slice(0, 7), [
        "init",
        0,
        "storage",
        25,
        75,
        100,
        "game_ready",
      ]);
      assert.ok(calls.includes("gameplay_started"));
      assert.equal(
        await g.evaluate(() => {
          pauseEvent(true);
          return document.getElementById("root").inert;
        }),
        true,
      );
      await g.evaluate(() => {
        pauseEvent(false);
        pvPlatform.activity("finish", "local");
      });
      assert.equal(await g.evaluate(() => calls.includes("ad")), false);
      await g.evaluate(() => {
        pvPlatform.betweenRounds();
      });
      assert.ok(
        await g.evaluate(
          () => calls.includes("ad") && calls.includes("gameplay_stopped"),
        ),
      );
    } else if (id === "playgama") {
      assert.ok(
        await g.evaluate(() => !!pvPlatform.loaded && !!pvPlatform.changed),
      );
      console.log("Official Bridge initialized");
    } else if (scripts[id]) assert.ok(await g.evaluate(() => window.done));
    assert.equal(await g.locator(".onlineAction").count(), 0);
    const nav = g.locator("nav");
    const local = nav.getByRole("button", { name: "Pass & play", exact: true });
    const botMoves = await g.locator(".moves").innerText();
    await local.click();
    await g.locator(".panel .primary").click();
    for (const square of ["d2", "d4", "d7", "d5"]) {
      await g.locator("[data-sq=" + square + "]").click();
    }
    await g.locator(".moves button").nth(1).waitFor();
    const localMoves = await g.locator(".moves").innerText();
    assert.match(localMoves, /d4[\s\S]*d5/);
    await nav.getByRole("button", { name: "Play", exact: true }).click();
    assert.equal(await g.locator(".moves").innerText(), botMoves);
    await local.click();
    assert.equal(await g.locator(".moves").innerText(), localMoves);
    console.log(id, "local multiplayer + separate resume OK");
    if (id === "itch") {
      await g.locator(".duel").click();
      await g.getByText("Start challenge", { exact: true }).click();
      await g.getByText("Show hint", { exact: true }).waitFor();
      await g.locator(".language").selectOption("hi");
      await g.getByText("चुनौती शुरू करें", { exact: true }).waitFor();
    }
    assert.deepEqual(issues, []);
    console.log(id, "nested iframe + Stockfish OK");
    await p.close();
  }
} finally {
  await b.close();
}
