import test from "node:test";
import assert from "node:assert/strict";
import { database } from "./db.js";
import worker, { handle } from "../worker/index.js";
import { playerAccess } from "../worker/accounts.js";
import { origin } from "../src/catalog.js";
import { proxy } from "../edge/accounts.js";
const sample = { email: "player@example.invalid", proof: "9".repeat(64) };
const req = (path, body, headers = {}) =>
  new Request(origin + path, {
    method: "POST",
    headers: { origin, "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
function setup() {
  const db = database(),
    env = { DB: db, PLAYER_KEY: crypto.randomUUID() };
  const call = async (
    op,
    data = {},
    cookie = "",
    path = "/api/account",
    extra = {},
  ) => {
    const marker = cookie.match(/pv-change=([^;]+)/)?.[1];
    const res = await proxy(
      req(
        path,
        { op, ...data },
        { cookie, ...(marker ? { "x-pv-change": marker } : {}), ...extra },
      ),
      env,
      async (url, options) => worker.fetch(new Request(url, options), env),
    );
    const body = await res.json();
    assert.ok(!body.issued && !body.proof && !body.email);
    assert.match(res.headers.get("cache-control"), /no-store/);
    const raw = res.headers.getSetCookie();
    const session = raw.map((s) => s.split(";")[0]).join("; ");
    return { status: res.status, body, raw, cookie: session };
  };
  const member = (cookie, op = "profile", data = {}, extra = {}) =>
    call(op, data, cookie, "/api/member", extra);
  return { call, member, db, env };
}
test("email sign-in across devices, isolated player progress and rated chess", async () => {
  const { call, member, db, env } = setup();
  const a = await call("register", sample);
  assert.equal(a.status, 200);
  assert.match(a.raw[0], /HttpOnly/);
  assert.match(a.raw[0], /Secure; SameSite=Lax/);
  assert.ok(a.body.code);
  assert.equal((await call("register", sample)).status, 409);
  assert.equal(
    (await call("login", { ...sample, proof: "b".repeat(64) })).status,
    401,
  );
  const p = await member(a.cookie);
  assert.ok(p.body.member);
  assert.equal(
    (await member(a.cookie, "save", { level: 8, solved: 2, wins: 3 })).status,
    200,
  );
  const b = await call("login", {
    ...sample,
    email: sample.email.toUpperCase(),
  });
  assert.equal(b.status, 200);
  const other = await member(b.cookie);
  assert.equal(other.body.alias, p.body.alias);
  assert.equal(other.body.progress.wins, 3);
  const second = await call("register", {
    ...sample,
    email: "other@example.invalid",
  });
  assert.notEqual((await member(second.cookie)).body.alias, p.body.alias);
  assert.equal(
    (await member(second.cookie, "join", { rated: true })).status,
    200,
  );
  const game = await member(b.cookie, "join", { rated: true });
  assert.ok(game.body.id && game.body.rated);
  assert.equal(
    (await member(a.cookie, "resign", { game: game.body.id, version: 0 }))
      .status,
    200,
  );
  assert.equal((await member(b.cookie, "history")).body.length, 1);
  const saved = JSON.stringify(
    db.prepare("SELECT * FROM player_logins").bind().all(),
  );
  assert.ok(
    !saved.includes(sample.email) &&
      !saved.includes(sample.proof) &&
      !saved.includes(a.body.code),
  );
  const managed = await handle(
    req(
      "/api/play",
      { op: "profile" },
      {
        "oai-authenticated-user-id": "legacy",
        "oai-authenticated-user-email": sample.email,
      },
    ),
    db,
  );
  assert.notEqual((await managed.json()).alias, p.body.alias);
  const owner = await worker.fetch(
    req("/api/admin/analytics", {}, { cookie: b.cookie }),
    { ...env, PLAYVERSE_OWNER_EMAIL: sample.email },
  );
  assert.ok(!owner.ok);
});
test("single-use reset revokes previous sessions and rotates the code", async () => {
  const { call, member } = setup();
  const a = await call("register", sample),
    b = await call("login", sample);
  const player = (await member(b.cookie)).body.alias;
  const reset = { ...sample, proof: "a".repeat(64), code: a.body.code };
  assert.equal((await call("reset", { ...reset, code: "bad" })).status, 401);
  const ok = await call("reset", reset);
  assert.equal(ok.status, 200);
  assert.notEqual(ok.body.code, a.body.code);
  assert.equal((await call("reset", reset)).status, 401);
  for (const { cookie } of [a, b])
    assert.equal((await member(cookie)).status, 401);
  assert.equal((await call("login", sample)).status, 401);
  assert.equal((await member(ok.cookie)).body.alias, player);
  const logged = await call("login", reset);
  assert.equal(logged.status, 200);
  const out = await call("logout", {}, logged.cookie);
  assert.match(out.raw[0], /Max-Age=0/);
  assert.equal((await member(logged.cookie)).status, 401);
});
test("reject cross-origin, stale, expired, forged and excessive requests", async () => {
  const { call, member, env } = setup();
  assert.equal(
    (
      await call("register", sample, "", "/api/account", {
        origin: "https://elsewhere.example",
      })
    ).status,
    403,
  );
  assert.equal(
    (await call("register", { ...sample, email: "broken" })).status,
    400,
  );
  assert.equal(
    (
      await member(
        "",
        "profile",
        { playerId: "m:legacy" },
        { "oai-authenticated-user-id": "legacy" },
      )
    ).status,
    401,
  );
  const a = await call("register", sample);
  assert.equal(
    (await member(a.cookie, "profile", {}, { "x-pv-change": "old" })).status,
    401,
  );
  const expired = await playerAccess(
    req(
      "/api/member",
      { op: "profile" },
      { "x-pv-session": a.cookie.split(";")[0].split("=")[1] },
    ),
    env,
    null,
    Date.now() + 15 * 86400000,
  );
  assert.equal(expired.status, 401);
  for (let i = 0; i < 9; i++)
    await call("login", { ...sample, proof: "0".repeat(64) });
  assert.equal((await call("login", sample)).status, 429);
});
test("a late rejected request cannot erase a fresh login", async () => {
  const { call, member } = setup();
  const old = await call("register", sample);
  const next = await call("login", sample, old.cookie);
  const late = await member(old.cookie);
  assert.equal(late.status, 401);
  assert.equal(late.body.expired, true);
  assert.deepEqual(late.raw, []);
  assert.equal((await member(next.cookie)).status, 200);
});
