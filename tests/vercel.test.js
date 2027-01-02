import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { frontendProxy } from "../edge/frontend.js";
import { origin } from "../src/catalog.js";
import { vercel, service } from "../src/hosts.js";

const config = JSON.parse(readFileSync("vercel.json", "utf8"));
function request(name, headers = {}, body = "{}") {
  return new Request(origin + "/api/frontend/" + name, {
    method: "POST",
    headers: {
      origin: vercel,
      "Content-Type": "application/json",
      "Sec-Fetch-Site": "same-origin",
      ...headers,
    },
    body,
  });
}
test("Vercel serves the complete static build and forwards only player APIs", () => {
  assert.equal(config.outputDirectory, "dist/vercel");
  assert.equal(config.buildCommand, "npm run build:vercel");
  assert.deepEqual(
    config.rewrites,
    ["account", "member", "guest", "events", "view"].map((name) => ({
      source: "/api/" + name,
      destination: origin + "/api/frontend/" + name,
    })),
  );
  assert.ok(
    JSON.parse(readFileSync("wrangler.jsonc")).assets.run_worker_first.includes(
      "/api/frontend/*",
    ),
  );
});
test("the frontend bridge rejects unknown callers, cross-site form data and unexpected paths", async () => {
  for (const r of [
    request("account", { origin: "https://unknown.vercel.app" }),
    request("guest", { "sec-fetch-site": "cross-site" }),
    request("admin"),
    request("room"),
    request("account", { "content-type": "text/plain" }),
    request("guest", { origin }),
  ]) {
    assert.equal(
      (await frontendProxy(r, {}, () => assert.fail("unexpected fetch")))
        .status,
      403,
    );
  }
  assert.equal((await frontendProxy(request("member"), {})).status, 401);
});
test("guest and consent requests strip all identity and upstream cookies", async () => {
  for (const name of ["guest", "events"]) {
    const seat = crypto.randomUUID();
    const r = await frontendProxy(
      request(name, {
        "x-playverse-seat": seat,
        cookie: "private=1",
        "oai-authenticated-user-id": "private",
        "x-pv-session": "private",
        dnt: "1",
        "sec-gpc": "1",
      }),
      {},
      async (url, o) => {
        assert.equal(url, service + "/api/" + name);
        assert.equal(o.headers.get("origin"), origin);
        for (const key of [
          "cookie",
          "oai-authenticated-user-id",
          "x-pv-session",
        ])
          assert.equal(o.headers.get(key), null);
        assert.equal(
          o.headers.get("x-playverse-seat"),
          name === "guest" ? seat : null,
        );
        if (name === "events") assert.equal(o.headers.get("sec-gpc"), "1");
        return Response.json(
          {},
          { headers: { "set-cookie": "private=1", "x-playverse-seat": seat } },
        );
      },
    );
    assert.equal(r.status, 200);
    assert.match(r.headers.get("cache-control"), /no-store/);
    assert.equal(r.headers.get("set-cookie"), null);
    assert.equal(
      r.headers.get("x-playverse-seat"),
      name === "guest" ? seat : null,
    );
  }
});
test("a transient guest profile failure reuses one seat and never retries moves", async () => {
  const seats = [];
  const send = async (url, opts) => {
    seats.push(opts.headers.get("x-playverse-seat"));
    return seats.length === 1
      ? new Response("unavailable", { status: 502 })
      : Response.json({ member: false });
  };
  const result = await frontendProxy(
    request("guest", {}, JSON.stringify({ op: "profile" })),
    {},
    send,
  );
  assert.equal(result.status, 200);
  assert.ok(seats[0]);
  assert.deepEqual(seats, [seats[0], seats[0]]);
  assert.equal(result.headers.get("x-playverse-seat"), seats[0]);
  seats.length = 0;
  const rejected = await frontendProxy(
    request("guest", {}, JSON.stringify({ op: "move" })),
    {},
    send,
  );
  assert.equal(rejected.status, 502);
  assert.equal(seats.length, 1);
});
