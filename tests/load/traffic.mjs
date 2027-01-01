// Exercise the actual edge Worker, SQLite Durable Object, and owner report
// with disposable storage. No requests leave the local test runtime.
import { Miniflare } from "miniflare";
import { build } from "esbuild";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { origin, codes, slugs, pathFor } from "../../src/catalog.js";
import { sign } from "../../worker/push.js";
import { admin, service } from "../../worker/metrics.js";
import { database } from "../db.js";
const keys = await crypto.subtle.generateKey(
  { name: "ECDSA", namedCurve: "P-256" },
  true,
  ["sign", "verify"],
);
const secret = JSON.stringify(
  await crypto.subtle.exportKey("jwk", keys.privateKey),
);
const code = await build({
  entryPoints: ["edge/index.js"],
  bundle: true,
  write: false,
  format: "esm",
});
const paths = JSON.parse(readFileSync("wrangler.jsonc")).assets
  .run_worker_first;
for (const lang of codes)
  for (const i of slugs.keys()) {
    const page = pathFor(lang, i);
    assert(
      paths.some((r) =>
        r.endsWith("*") ? page.startsWith(r.slice(0, -1)) : r === page,
      ),
      page,
    );
  }
const mf = new Miniflare({
  modules: true,
  script: code.outputFiles[0].text,
  compatibilityDate: "2026-07-01",
  host: "127.0.0.1",
  port: 0,
  durableObjects: { TRAFFIC: { className: "PageTotals", useSQLite: true } },
  bindings: {
    VERIFY_JWK: JSON.stringify(
      await crypto.subtle.exportKey("jwk", keys.publicKey),
    ),
  },
  serviceBindings: {
    ASSETS: async (req) =>
      new Response("asset", {
        headers: { "content-type": "text/html" },
        status: req.headers.has("test-error") ? 500 : 200,
      }),
  },
});
const day = new Date().toISOString().slice(0, 10);
const endpoint = origin + "/api/page-totals";
const saved = globalThis.fetch;
try {
  const load = async (path, headers = {}) => {
    const r = await mf.dispatchFetch(origin + path, { headers });
    await r.text();
    await r.waitUntil?.();
  };
  for (const h of [
    { "X-Playverse-Precache": "1" },
    { "Sec-Purpose": "prefetch" },
    { "test-error": "1" },
  ])
    await load("/", h);
  for (const path of [
    "/engine/fish.wasm",
    "/sw.js",
    "/admin/analytics/",
    "/api/guest",
    "/hi/not-a-page/",
  ])
    await load(path);
  await load("/?invite=private", { DNT: "1", cookie: "identity=discard" });
  await load("/hi/chess-with-friends/", { "Sec-GPC": "1" });
  await load("/embed/");
  assert.equal((await mf.dispatchFetch(endpoint)).status, 403);
  for (const [kind, expires] of [
    ["seat", Date.now() + 10000],
    ["totals", Date.now() - 1],
  ]) {
    const token = await sign(secret, {
      kind,
      game: "x",
      expires,
      from: day,
      to: day,
    });
    assert.equal(
      (
        await mf.dispatchFetch(endpoint, {
          headers: { Authorization: "Bearer " + token },
        })
      ).status,
      403,
    );
  }
  const url = service + "/api/admin/analytics?from=" + day + "&to=" + day;
  const env = {
    DB: database(),
    PLAYVERSE_OWNER_EMAIL: "owner@example.org",
    PLAYVERSE_ROOM_SIGNING_KEY: secret,
  };
  const owner = {
    "oai-authenticated-user-id": "abc",
    "oai-authenticated-user-email": env.PLAYVERSE_OWNER_EMAIL,
  };
  let reads = 0;
  globalThis.fetch = (url, init) => {
    assert.equal(url, endpoint);
    reads++;
    return mf.dispatchFetch(url, init);
  };
  assert.equal((await admin(new Request(url), env)).status, 401);
  assert.equal(reads, 0);
  const read = async () =>
    (await admin(new Request(url, { headers: owner }), env)).json();
  let data;
  for (let i = 0; i < 30; i++) {
    data = await read();
    if (data.rows[0]?.total === 3) break;
    await new Promise((r) => setTimeout(r, 20));
  }
  assert.equal(data.publicConnected, true);
  assert.deepEqual(data.rows, [
    { metric: "public_request", day, segment: "Public HTML", total: 3, ms: 0 },
  ]);
  globalThis.fetch = async () => new Response("Unavailable", { status: 503 });
  assert.equal((await read()).publicConnected, false);
  console.log(
    "Public totals, 96 routes, exclusions, owner-only access and outage status passed",
  );
} finally {
  globalThis.fetch = saved;
  await mf.dispose();
}
