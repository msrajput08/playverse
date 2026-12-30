import assert from "node:assert/strict";
import test from "node:test";
import { handle } from "../worker/index.js";
import { database } from "./db.js";
function setup() {
  const db = database();
  let time = 1000;
  const send = async (id, op, fields = {}, status = 200) => {
    const request = new Request("https://test.example/api/play", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "https://test.example",
        ...(id ? { "oai-authenticated-user-id": id } : {}),
      },
      body: JSON.stringify({ op, ...fields }),
    });
    const res = await handle(request, db, time);
    const body = await res.json();
    assert.equal(res.status, status, JSON.stringify(body));
    return body;
  };
  async function pair() {
    for (let x of ["a", "b", "c"]) await send(x, "profile");
    await send("a", "join", { rated: true, mode: "blitz" });
    const match = await send("b", "join", { rated: true, mode: "blitz" });
    const [w, b] = match.color === "w" ? ["b", "a"] : ["a", "b"];
    return { w, b, game: match.id };
  }
  return { send, pair, tick: (ms) => (time += ms) };
}
test("mate, rating isolation, private history and stale move handling", async () => {
  const { send, pair } = setup();
  const { w, b, game } = await pair();
  await send("c", "poll", { game }, 404);
  await send(b, "move", { game, from: "g7", to: "g6", version: 0 }, 400);
  await send(w, "move", { game, from: "g2", to: "g6", version: 0 }, 400);
  let last;
  for (const [version, str] of ["f2f3", "e7e5", "g2g4", "d8h4"].entries()) {
    last = await send(version % 2 ? b : w, "move", {
      game,
      version,
      from: str.slice(0, 2),
      to: str.slice(2),
    });
  }
  assert.equal(last.result, "b");
  assert.equal(last.delta, 16);
  assert.equal((await send(w, "profile")).ratings.blitz, 1184);
  assert.equal((await send(b, "ranking", { mode: "blitz" })).rank, 1);
  assert.equal((await send(w, "profile")).ratings.rapid, 1200);
  assert.equal((await send(w, "history")).length, 1);
  assert.equal((await send(b, "poll", { game })).result, "b");
});
test("time expiry and duplicate requests cannot credit a match twice", async () => {
  const { send, tick, pair } = setup(),
    { w, b, game } = await pair();
  tick(301000);
  for (const x of [w, b, w])
    assert.equal((await send(x, "poll", { game })).result, "b");
  assert.equal((await send(b, "profile")).ratings.blitz, 1216);
});
test("draw, cancel and progress", async () => {
  const { send, pair } = setup(),
    { w, b, game } = await pair();
  await send(w, "offer", { game, version: 0 });
  await send(b, "move", { game, version: 0 }, 409);
  assert.equal((await send(b, "accept", { game, version: 1 })).result, "draw");
  await send(w, "save", { level: 17, solved: 36, wins: 2 });
  assert.equal((await send(w, "profile")).progress.level, 17);
  await send(w, "join");
  assert.equal((await send(w, "cancel")).waiting, false);
});
test("guest pairing and rated restriction", async () => {
  const db = database();
  async function guest() {
    let cookie = "";
    return async (op, fields = {}) => {
      const r = await handle(
        new Request("https://test.example/api/play", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            origin: "https://test.example",
            cookie,
          },
          body: JSON.stringify({ op, ...fields }),
        }),
        db,
      );
      cookie = r.headers.get("set-cookie")?.split(";")[0] || cookie;
      return r.json();
    };
  }
  let first = await guest(),
    second = await guest();
  await first("profile");
  await second("profile");
  assert.ok((await first("join", { rated: true })).error);
  await first("join");
  let m = await second("join");
  assert.ok(m.id);
  assert.equal((await first("poll")).id, m.id);
});
