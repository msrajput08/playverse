// Run inside workerd because its fetch redirect modes differ from Node's.
import { Miniflare, Response } from "miniflare";
import { build } from "esbuild";
import assert from "node:assert/strict";
import { origin } from "../../src/catalog.js";
import { service, vercel } from "../../src/hosts.js";
const code = await build({
  entryPoints: ["edge/index.js"],
  bundle: true,
  write: false,
  format: "esm",
});
let redirect = false;
const mf = new Miniflare({
  host: "127.0.0.1",
  port: 0,
  modules: true,
  script: code.outputFiles[0].text,
  compatibilityDate: "2026-07-01",
  outboundService: async (req) => {
    assert.equal(req.url, service + "/api/account");
    assert.equal(req.headers.get("cookie"), null);
    if (redirect) return Response.redirect("https://different.example", 307);
    return Response.json({ issued: "a".repeat(64) });
  },
});
try {
  const submit = () =>
    mf.dispatchFetch(origin + "/api/account", {
      method: "POST",
      headers: { origin, "Content-Type": "application/json" },
      body: JSON.stringify({ op: "login" }),
    });
  const r = await submit();
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { ok: true });
  assert.match(r.headers.get("set-cookie"), /HttpOnly/);
  const next = await mf.dispatchFetch(origin + "/api/frontend/account", {
    method: "POST",
    headers: {
      origin: vercel,
      "Content-Type": "application/json",
      "Sec-Fetch-Site": "same-origin",
    },
    body: JSON.stringify({ op: "login" }),
  });
  assert.equal(next.status, 200);
  assert.match(next.headers.get("set-cookie"), /HttpOnly/);
  redirect = true;
  assert.equal((await submit()).status, 502);
  console.log(
    "Account proxy in workerd sets secure cookies and refuses redirects",
  );
} finally {
  await mf.dispose();
}
