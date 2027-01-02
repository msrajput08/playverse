import assert from "node:assert/strict";
import test from "node:test";
import { database } from "./db.js";
import worker from "../worker/index.js";
import { service, admin } from "../worker/metrics.js";
import { origin } from "../src/catalog.js";
const owner = {
  "oai-authenticated-user-id": "abc",
  "oai-authenticated-user-email": "OWNER@example.org",
};
const now = new Date().toISOString().slice(0, 10);
const range = "/api/admin/analytics?from=" + now + "&to=" + now;
const req = (path, headers = owner, body, base = service) =>
  new Request(base + path, {
    headers: {
      origin: service,
      "content-type": "application/json",
      ...headers,
    },
    method: body ? "POST" : "GET",
    body: JSON.stringify(body),
  });
const env = () => ({
  DB: database(),
  PLAYVERSE_OWNER_EMAIL: "owner@example.org",
});
test("private page and report reject guests, outsiders, direct hosts and missing secrets", async () => {
  for (const path of ["/admin/analytics", range]) {
    const e = env();
    for (const [headers, status] of [
      [{}, 401],
      [{ ...owner, "oai-authenticated-user-email": "other@site.test" }, 403],
      [owner, 200],
    ]) {
      const res = await admin(req(path, headers), e, () => "private");
      assert.equal(res.status, status);
      assert.match(res.headers.get("cache-control"), /no-store/);
    }
    assert.equal(
      (await worker.fetch(req(path, owner, undefined, origin), e)).status,
      403,
    );
    assert.equal((await worker.fetch(req(path), { DB: e.DB })).status, 403);
  }
});
test("optional counts validate consent, origin, global signals, pause, date bounds and independent operations", async () => {
  const e = env(),
    fetch = (r) => worker.fetch(r, e);
  const send = (events, headers = { origin }, consent = true) =>
    fetch(req("/api/events", headers, { events, consent }));
  const valid = [
    ["page", "direct"],
    ["start", "computer"],
    ["session", "visible", 3500],
  ];
  assert.equal((await send(valid, {}, false)).status, 400);
  assert.equal((await send(valid, { origin: "https://bad.test" })).status, 403);
  assert.equal((await send([["page", "user@site.test"]])).status, 400);
  await send(valid, { DNT: "1" });
  await send(valid, { "sec-gpc": "1" });
  await send(valid);
  assert.equal(
    (await fetch(req(range, { ...owner, origin }, { enabled: false }))).status,
    403,
  );
  await fetch(req(range, owner, { enabled: false }));
  await send(valid);
  let writes = [];
  await worker.fetch(req("/api/play", {}, { action: "profile" }), e, {
    waitUntil: (p) => writes.push(p),
  });
  await Promise.all(writes);
  const r = await (await fetch(req(range))).json();
  assert.equal(r.enabled, false);
  assert.equal(r.rows.length, 4);
  assert.ok(r.rows.every((x) => x.total === 1));
  assert.equal(r.rows.find((x) => x.metric === "session").ms, 3500);
  assert.equal(
    (await fetch(req(range.replace(now, "2020-02-30")))).status,
    400,
  );
  assert.equal(
    (await fetch(req(range.replace(now, "2020-01-01")))).status,
    400,
  );
});
test("online matches use UTC start and finish independently across midnight", async () => {
  const e = env(),
    midnight = Date.parse(now);
  const insert = e.DB.prepare(
    "INSERT INTO matches (id,white,black,mode,rated,fen,moves,positions,wc,bc,version,started,updated,result) VALUES (?, 'a','b','rapid',0,'','[]','[]',0,0,1,?,?,?)",
  );
  await insert.bind("past", midnight - 1, midnight, "draw").run();
  await insert.bind("old", null, midnight - 1, "w").run();
  await insert.bind("current", midnight, midnight, null).run();
  const r = await (await worker.fetch(req(range), e)).json();
  assert.deepEqual(
    r.rows.map((x) => [x.metric, x.segment, x.total]),
    [
      ["online_start", "rapid", 1],
      ["online_finish", "rapid", 1],
    ],
  );
});
test("snapshot is private, explicit and consistent", async () => {
  const e = env(),
    headers = { ...owner, "x-pv-export": "snapshot" };
  const fetch = (h) => worker.fetch(req(range, h, { action: "backup" }), e);
  assert.equal((await fetch({})).status, 401);
  assert.equal((await fetch({ ...headers, origin })).status, 403);
  assert.equal((await fetch(owner)).status, 400);
  await e.DB.prepare(
    "insert or replace into preferences values('optional',1)",
  ).run();
  const r = await fetch(headers);
  assert.equal(r.status, 200);
  assert.match(r.headers.get("cache-control"), /no-store/);
  const data = await r.json();
  assert.equal(data.counts.preferences, 1);
  assert.equal(Object.keys(data.records).length, 12);
  for (const [k, rows] of Object.entries(data.records))
    assert.equal(data.counts[k], rows.length);
});
