// Production artifact, loopback only. The destination is derived from
// Miniflare and cannot be overridden by an external hostname.
import { Miniflare } from "miniflare";
import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
const clients = Number(process.argv[2] || 2000);
const parallel = Number(process.argv[3] || 64);
assert.ok(
  Number.isInteger(clients) &&
    clients > 0 &&
    clients % 2 === 0 &&
    clients <= 10000,
);
assert.ok(Number.isInteger(parallel) && parallel > 0 && parallel <= 200);
const mf = new Miniflare({
  modules: true,
  scriptPath: "dist/server/index.js",
  compatibilityDate: "2025-12-01",
  d1Databases: ["DB"],
  host: "127.0.0.1",
  port: 0,
});
const times = [],
  statuses = {};
try {
  const { origin, hostname } = await mf.ready;
  assert.equal(hostname, "127.0.0.1");
  const db = await mf.getD1Database("DB");
  for (const f of readdirSync("drizzle")
    .filter((x) => x.endsWith(".sql"))
    .sort()) {
    for (const sql of readFileSync("drizzle/" + f, "utf8").split(
      "--> statement-breakpoint",
    )) {
      if (sql.trim()) await db.prepare(sql.trim()).run();
    }
  }
  const start = performance.now();
  async function send(uid, op, params = {}) {
    const t = performance.now();
    const res = await fetch(origin + "/api/play", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin,
        "oai-authenticated-user-id": "sim" + uid,
      },
      body: JSON.stringify({ op, ...params }),
    });
    const body = await res.json();
    statuses[res.status] = (statuses[res.status] || 0) + 1;
    times.push(performance.now() - t);
    if (!res.ok) throw new Error(op + " " + res.status + " " + body.error);
    return body;
  }
  async function wave(n, fn) {
    let next = 0;
    await Promise.all(
      Array.from({ length: Math.min(n, parallel) }, async () => {
        while (next < n) await fn(next++);
      }),
    );
  }
  const pairs = new Map();
  await wave(clients, (id) => send(id, "profile"));
  await wave(clients, (id) => send(id, "join", { rated: true, mode: "rapid" }));
  await wave(clients, async (id) => {
    const p = await send(id, "poll");
    assert.ok(p.id && p.rated);
    const pair = pairs.get(p.id) || {};
    assert.equal(pair[p.color], undefined);
    pair[p.color] = id;
    pairs.set(p.id, pair);
  });
  assert.equal(pairs.size, clients / 2);
  console.log("Paired", pairs.size, "games");
  const games = [...pairs];
  const line =
    "e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7 f1e1 b7b5 a4b3 d7d6 c2c3 e8g8".split(
      " ",
    );
  for (const [version, lan] of line.entries()) {
    await wave(games.length, async (i) => {
      const [game, p] = games[i],
        id = version % 2 ? p.b : p.w,
        opponent = version % 2 ? p.w : p.b;
      const move = await send(id, "move", {
        version,
        game,
        from: lan.slice(0, 2),
        to: lan.slice(2),
      });
      assert.equal(move.moves[version], lan);
      const state = await send(opponent, "poll", { game, version });
      assert.equal(move.fen, state.fen);
      if (version % 4 === 0)
        assert.ok(
          (await send(id, "poll", { version: version + 1, game })).same,
        );
    });
    if (version % 4 === 3)
      console.log("Ply", version + 1, "requests", times.length);
  }
  await wave(games.length, async (i) => {
    const [game, p] = games[i],
      end = { version: line.length, game };
    const result = await send(p.b, "resign", end);
    assert.equal(result.delta, -16);
    assert.equal((await send(p.b, "resign", end)).delta, -16);
  });
  await wave(clients, async (i) => {
    const p = await send(i, "profile");
    assert.equal(p.active, null);
    assert.equal(p.ratings.blitz, 1200);
    assert.ok([1184, 1216].includes(p.ratings.rapid));
  });
  const result = await db
    .prepare(
      "SELECT COUNT(*) n, SUM(rapidGames) played, SUM(rapid) total FROM players",
    )
    .first();
  assert.equal(result.total, clients * 1200);
  assert.equal(result.played, clients);
  const elapsed = (performance.now() - start) / 1000;
  times.sort((a, b) => a - b);
  const pct = (v) => Math.round(times[Math.floor(v * times.length)]);
  console.log(
    JSON.stringify({
      clients,
      games: games.length,
      parallel,
      requests: times.length,
      statuses,
      duration_s: +elapsed.toFixed(1),
      rps: Math.round(times.length / elapsed),
      p50_ms: pct(0.5),
      p95_ms: pct(0.95),
      p99_ms: pct(0.99),
      max_ms: Math.round(times.at(-1)),
      ...result,
    }),
  );
} finally {
  await mf.dispose();
}
