import test from "node:test";
import assert from "node:assert/strict";
import { usage } from "../edge/usage.js";
import { report, observe } from "../worker/report.js";
import { database } from "./db.js";
test("Cloudflare analytics distinguishes configuration, permissions, ranges and real zeroes", async () => {
  const e = { CF_ANALYTICS_TOKEN: "test", CF_ACCOUNT_ID: "test" };
  assert.match((await usage({}, 0, 1000)).status, /Missing/);
  const query = (body) =>
    usage(e, 0, 1000, async (_, init) => {
      const { variables } = JSON.parse(init.body);
      assert.equal(variables.script, "playverse");
      return Response.json(body);
    });
  assert.match(
    (await query({ errors: [{ message: "permission denied" }] })).status,
    /permission/,
  );
  assert.match(
    (await query({ errors: [{ message: "date range exceeded" }] })).status,
    /range/,
  );
  assert.equal(
    (
      await query({
        data: {
          viewer: {
            accounts: [
              {
                workersInvocationsAdaptive: [
                  { sum: { requests: 0, errors: 0 } },
                ],
              },
            ],
          },
        },
      })
    ).status,
    "Connected",
  );
  assert.notEqual(
    (await query({ data: { viewer: { accounts: [] } } })).status,
    "Connected",
  );
});
test("IST boundaries preserve domain filters and do not double-count", async () => {
  const db = database(),
    t = Date.parse("2027-01-01T18:30Z");
  for (const [host, time] of [
    ["vercel", t - 1],
    ["cloudflare", t],
    ["vercel", t + 1],
  ])
    await observe(db, host, "view", "visible", 0, false, time).run();
  for (const site of ["all", "cloudflare", "vercel"]) {
    const res = await report(db, t, t + 86400000, 19800000, site);
    assert.equal(res.rows[0].total, site === "all" ? 2 : 1);
    assert.equal(res.rows[0].day, "2027-01-02");
    assert.equal(res.previous.view || 0, site === "cloudflare" ? 0 : 1);
  }
});
