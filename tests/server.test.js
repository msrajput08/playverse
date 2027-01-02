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
  await send(w, "move", { game, version: 0, from: "e2", to: "e4" });
  await send(b, "move", { game, version: 1, from: "d7", to: "d5" });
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
  for (const op of ["friends", "rename", "addFriend", "friendAction"])
    assert.ok((await first(op, { name: "Hidden", member: true })).error);
  await first("join");
  let m = await second("join");
  assert.ok(m.id);
  assert.equal((await first("poll")).id, m.id);
});
test("private challenges are one-use, casual, isolated and require a present host", async () => {
  const { send, tick } = setup();
  for (const name of ["a", "b", "c", "d"]) await send(name, "profile");
  const invite = (await send("a", "invite", { mode: "bullet" })).invite;
  assert.ok((await send("c", "join", { mode: "bullet" })).waiting);
  await send("a", "claim", { invite }, 409);
  const match = await send("b", "claim", { invite, rated: true });
  assert.equal(match.wc, 60000);
  assert.equal(match.rated, 0);
  assert.equal((await send("a", "poll")).id, match.id);
  await send("d", "claim", { invite }, 409);
  await send("c", "poll", { game: match.id }, 404);
  tick(900);
  assert.equal(
    (await send("b", "poll", { game: match.id, version: 0 })).elapsed,
    900,
  );
  const dead = (await send("c", "invite")).invite;
  tick(46000);
  await send("d", "claim", { invite: dead }, 409);
  const gone = (await send("c", "invite")).invite;
  await send("c", "cancel");
  await send("d", "claim", { invite: gone }, 409);
});
test("no points for empty starts and repeated rating transfers", async () => {
  const { send, pair } = setup();
  const x = await pair();
  assert.equal(
    (await send(x.w, "resign", { game: x.game, version: 0 })).rated,
    0,
  );
  for (let i = 0; i < 4; i++) {
    const { w, b, game } = await pair();
    await send(w, "move", { game, version: 0, from: "e2", to: "e4" });
    await send(b, "move", { game, version: 1, from: "d7", to: "d5" });
    const r = await send(w, "resign", { game, version: 2 });
    assert.equal(r.rated, Number(i < 3));
  }
  assert.equal(
    (await send("a", "ranking", { mode: "blitz" })).list[0].games,
    3,
  );
});
test("account daily and advanced progress survive stale writes", async () => {
  const { send } = setup();
  await send("a", "profile");
  const save = (list, deep) =>
    send("a", "save", {
      level: 4,
      solved: 8,
      wins: 1,
      deep,
      daily: { day: "1970-01-01", list, missed: false },
    });
  await save([true, false], 5);
  await save([true], 3);
  const p = await send("a", "profile");
  assert.equal(p.progress.deep, 5);
  assert.deepEqual(p.progress.daily.list, [true, false]);
});
test("solved boards are private and idempotent when the same solve is retried", async () => {
  const { send } = setup();
  await send("a", "profile");
  await send("b", "profile");
  for (let i = 0; i < 2; i++)
    await send("a", "save", {
      level: 3,
      solved: 2,
      wins: 1,
      puzzle: "0123456789abcdef",
    });
  assert.deepEqual((await send("a", "seen")).keys, ["0123456789abcdef"]);
  assert.deepEqual((await send("b", "seen")).keys, []);
});
test("only participants can request a fair-play review after a rated result", async () => {
  const { pair, send } = setup();
  const { w, b, game } = await pair();
  await send(w, "report", { game }, 403);
  await send(w, "move", { game, version: 0, from: "e2", to: "e4" });
  await send(b, "move", { game, version: 1, from: "c7", to: "c5" });
  await send(b, "resign", { game, version: 2 });
  await send("c", "report", { game }, 404);
  await send(w, "report", { game });
  await send(w, "report", { game });
  assert.equal((await send(w, "profile")).ratings.blitz, 1216);
});
test("participant-only chat, poll updates, abuse controls and clock isolation", async () => {
  const { pair, tick, send } = setup();
  const { w, b, game } = await pair();
  const chat = (id, text, status) => send(id, "chat", { game, text }, status);
  await chat("c", "hello", 404);
  await chat(w, "https://spam.test", 400);
  await chat(w, "a".repeat(161), 400);
  const message = (await chat(w, "नमस्ते 👋")).chat[0];
  await chat(w, "spam", 429);
  tick(2200);
  const quick = await send(b, "chat", {
    game,
    text: "Nice move!",
    quick: true,
  });
  assert.equal(quick.chat.at(-1).quick, true);
  const state = await send(w, "poll", { game, version: 0 });
  assert.equal(state.chat.length, 2);
  assert.equal(state.elapsed, 2200);
  assert.equal(state.same, true);
  await send(w, "chat-report", { game, message: message.id }, 404);
  for (let i = 0; i < 2; i++)
    await send(b, "chat-report", { game, message: message.id });
  const moved = await send(w, "move", {
    game,
    version: 0,
    from: "e2",
    to: "e4",
  });
  assert.equal(moved.version, 1);
  assert.equal(moved.chat[0].text, message.text);
  await send(b, "resign", { game, version: 1 });
  await chat(b, "late", 409);
});
test("public guest bridge never forwards an account", async () => {
  const { publicGuest } = await import("../worker/guest.js");
  const db = database();
  const post = (origin, op, seat = "") =>
    publicGuest(
      new Request("https://game.test/api/guest", {
        method: "POST",
        headers: {
          origin,
          "x-playverse-seat": seat,
          "oai-authenticated-user-id": "private",
          "content-type": "application/json",
        },
        body: JSON.stringify({ op }),
      }),
      db,
      handle,
    );
  const base = "https://playverse.minty-12-shar.workers.dev";
  assert.equal((await post("https://other.test", "profile")).status, 403);
  const response = await post(base, "profile");
  const p = await response.json();
  assert.equal(p.member, false);
  const seat = response.headers.get("x-playverse-seat");
  assert.ok(seat);
  assert.equal(
    (await (await post(base, "profile", seat)).json()).alias,
    p.alias,
  );
  assert.equal((await post(base, "save", seat)).status, 403);
});
test("match watch delivers the opponent move and preserves seat checks", async () => {
  const { send, pair } = setup();
  const { w, b, game } = await pair();
  const poll = { game, version: 0, watch: true };
  await send("c", "poll", poll, 404);
  const own = await send(w, "poll", poll);
  assert.equal(own.watching, false);
  const waiting = send(b, "poll", poll);
  await new Promise((resolve) => setTimeout(resolve, 25));
  await send(w, "move", { game, from: "e2", to: "e4", version: 0 });
  const update = await waiting;
  assert.equal(update.version, 1);
  assert.deepEqual(update.moves, ["e2e4"]);
  assert.equal(update.color, "b");
});

test("only active game participants get short-lived stream subscriptions", async () => {
  const db = database();
  const keys = await crypto.subtle.generateKey(
    { name: "ECDSA", namedCurve: "P-256" },
    true,
    ["sign", "verify"],
  );
  const key = JSON.stringify(
    await crypto.subtle.exportKey("jwk", keys.privateKey),
  );
  async function request(id, op, data = {}) {
    const res = await handle(
      new Request("https://test.example/api/play", {
        method: "POST",
        headers: {
          origin: "https://test.example",
          "content-type": "application/json",
          "oai-authenticated-user-id": id,
        },
        body: JSON.stringify({ op, ...data }),
      }),
      db,
      Date.now(),
      { key },
    );
    return [res.status, await res.json()];
  }
  for (const id of ["a", "b", "outsider"]) await request(id, "profile");
  await request("a", "join", { mode: "rapid" });
  const [, match] = await request("b", "join", { mode: "rapid" });
  const game = match.id;
  const [status, { ticket }] = await request("b", "room", { game });
  assert.equal(status, 200);
  const [data, sig] = ticket.split(".").map((s) => Buffer.from(s, "base64url"));
  assert.ok(
    await crypto.subtle.verify(
      { name: "ECDSA", hash: "SHA-256" },
      keys.publicKey,
      sig,
      data,
    ),
  );
  const claim = JSON.parse(data.toString());
  assert.deepEqual(Object.keys(claim).sort(), [
    "color",
    "expires",
    "game",
    "kind",
  ]);
  assert.equal(claim.game, game);
  assert.equal(claim.color, match.color);
  assert.equal((await request("outsider", "room", { game }))[0], 404);
  await request("b", "resign", { game, version: 0 });
  assert.equal((await request("a", "room", { game }))[0], 409);
});
test("only the recipient can decline, clocks continue and repeated offers require a new move", async () => {
  const { send, pair, tick } = setup();
  const { w, b, game } = await pair();
  const offered = await send(w, "offer", { game, version: 0 });
  assert.equal(offered.draw, "w");
  await send(w, "decline", { game, version: 1 }, 400);
  await send("c", "decline", { game, version: 1 }, 404);
  tick(850);
  const declined = await send(b, "decline", { game, version: 1 });
  assert.equal(declined.declined, true);
  assert.equal(declined.draw, null);
  assert.equal(declined.version, 2);
  assert.equal(declined.fen, offered.fen);
  assert.equal(declined.elapsed, 850);
  await send(b, "accept", { game, version: 1 }, 409);
  await send(w, "offer", { game, version: 2 }, 400);
  tick(450);
  const move = await send(w, "move", {
    game,
    version: 2,
    from: "e2",
    to: "e4",
  });
  assert.equal(move.wc, offered.wc - 1300);
  assert.equal(move.declined, false);
  await send(b, "offer", { game, version: 3 });
  assert.equal((await send(w, "accept", { game, version: 4 })).result, "draw");
});
test("aliases are unique without case and keep progress, identity and prior friends", async () => {
  const { send } = setup();
  const a = await send("a", "profile"),
    b = await send("b", "profile");
  await send("a", "save", { wins: 5, level: 7, solved: 4 });
  await send("a", "rename", { name: "White_Knight" });
  await send("b", "rename", { name: "WHITE_knight" }, 409);
  for (const name of [
    "xx",
    "test@example.com",
    "admin",
    "Some/Name",
    "Knight-11111111",
  ])
    await send("b", "rename", { name }, 400);
  await send("a", "addFriend", { name: b.alias });
  await send("b", "rename", { name: "BlueRook" });
  const [entry] = await send("a", "friends");
  assert.equal(entry.alias, "BlueRook");
  assert.equal(entry.status, "outgoing");
  const p = await send("a", "profile");
  assert.equal(p.cacheKey, a.alias);
  assert.equal(p.progress.level, 7);
  assert.equal(p.alias, "White_Knight");
});
test("mutual consent, blocking, cooldown and private friend challenges", async () => {
  const { send, tick } = setup();
  for (const id of ["a", "b", "c"]) {
    await send(id, "profile");
    await send(id, "rename", { name: "Rook_" + id });
  }
  await send("a", "addFriend", { name: "rook_A" }, 409);
  await send("a", "addFriend", { name: "rook_b" });
  await send("b", "addFriend", { name: "Rook_A" }, 409);
  const [{ ref, status }] = await send("b", "friends");
  assert.equal(status, "incoming");
  const act = (id, action, code = 200) =>
    send(id, "friendAction", { ref, action }, code);
  await act("a", "accept", 409);
  await act("c", "accept", 409);
  await send("a", "invite", { friend: ref }, 409);
  await act("b", "accept");
  await send("c", "invite", { friend: ref }, 409);
  const { invite } = await send("a", "invite", { friend: ref });
  assert.deepEqual(await send("b", "friends"), [
    { ref, alias: "Rook_a", status: "accepted", invite },
  ]);
  assert.deepEqual(await send("c", "friends"), []);
  await send("c", "claim", { invite }, 409);
  await act("b", "block");
  await send("b", "claim", { invite }, 409);
  assert.deepEqual(await send("a", "friends"), []);
  await act("a", "unblock", 409);
  await send("a", "addFriend", { name: "Rook_b" }, 409);
  await act("b", "unblock");
  await send("a", "addFriend", { name: "Rook_b" });
  const [next] = await send("b", "friends");
  await send("b", "friendAction", { ref: next.ref, action: "accept" });
  await send("b", "claim", { invite }, 409);
  const fresh = await send("a", "invite", { friend: next.ref, mode: "blitz" });
  const game = await send("b", "claim", { invite: fresh.invite });
  assert.equal(game.mode, "blitz");
  assert.equal(game.id, (await send("a", "poll")).id);
  await send("b", "friendAction", { ref: next.ref, action: "remove" });
  await send("a", "addFriend", { name: "Rook_b" }, 409);
  tick(86401000);
  await send("b", "addFriend", { name: "Rook_a" });
  const [third] = await send("a", "friends");
  await send("a", "friendAction", { ref: third.ref, action: "decline" });
  assert.deepEqual(await send("b", "friends"), []);
});
test("rematch is private, casual, atomic, swaps seats and preserves the time control", async () => {
  const { send, pair } = setup(),
    { w, b, game } = await pair();
  const act = (id, action, status = 200) =>
    send(id, "rematch", { game, action }, status);
  await act(w, "offer", 409);
  await send(w, "resign", { game, version: 0 });
  await act("c", "offer", 404);
  await act(b, "accept", 409);
  assert.equal((await act(w, "offer")).rematch, "w");
  await act(w, "accept", 409);
  const replies = await Promise.all([act(b, "accept"), act(b, "accept")]);
  assert.equal(replies[0].rematch, replies[1].rematch);
  const first = await send(w, "poll"),
    second = await send(b, "poll");
  assert.ok(first.id && first.id !== game);
  assert.equal(first.id, second.id);
  assert.equal(first.color, "b");
  assert.equal(first.mode, "blitz");
  assert.equal(first.wc, 300000);
  assert.equal(first.rated, 0);
  assert.equal((await send(b, "poll", { game })).rematch, "next:" + first.id);
  await act(b, "accept", 409);
});
test("declines, cancellations, expiry and requeue block stale rematches", async () => {
  for (const action of ["decline", "cancel", "expire", "join"]) {
    const { send, pair, tick } = setup(),
      { w, b, game } = await pair();
    await send(w, "resign", { game, version: 0 });
    await send(w, "rematch", { game, action: "offer" });
    if (action === "expire") tick(91000);
    else if (action === "join") await send(w, "join", { mode: "bullet" });
    else await send(action === "cancel" ? w : b, "rematch", { game, action });
    await send(b, "rematch", { game, action: "accept" }, 409);
    assert.equal((await send(b, "profile")).active, null);
  }
});
