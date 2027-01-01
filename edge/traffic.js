import { codes, slugs, pathFor } from "../src/catalog.js";

const pages = new Set([
  "/embed/",
  ...codes.flatMap((lang) => slugs.map((_, index) => pathFor(lang, index))),
]);
export function isPage(req, path, res) {
  const dest = req.headers.get("Sec-Fetch-Dest");
  return (
    req.method === "GET" &&
    pages.has(path) &&
    res.status === 200 &&
    /^text\/html\b/i.test(res.headers.get("Content-Type") || "") &&
    (!dest || ["document", "iframe", "frame"].includes(dest)) &&
    !req.headers.has("X-Playverse-Precache") &&
    !/prefetch|prerender/i.test(
      [req.headers.get("Purpose"), req.headers.get("Sec-Purpose")].join(" "),
    )
  );
}

function counter(env) {
  return env.TRAFFIC.get(env.TRAFFIC.idFromName("daily-public-pages"));
}
export async function increment(env) {
  // No request headers, address, URL, user identity or query leave the edge.
  await counter(env).fetch("https://internal/count", { method: "POST" });
}
export function readTotals(env, { from, to }) {
  return counter(env).fetch(
    "https://internal/totals?" + new URLSearchParams({ from, to }),
  );
}

// This object has no public route. One integer per UTC day.
export class PageTotals {
  constructor(ctx) {
    this.sql = ctx.storage.sql;
    this.sql.exec(
      "CREATE TABLE IF NOT EXISTS daily (day TEXT PRIMARY KEY, total INTEGER NOT NULL)",
    );
  }
  async fetch(req) {
    if (req.method === "POST") {
      this.sql.exec(
        "INSERT INTO daily VALUES (date('now'),1) ON CONFLICT(day) DO UPDATE SET total=total+1",
      );
      return new Response(null, { status: 204 });
    }
    const params = new URL(req.url).searchParams;
    const rows = this.sql
      .exec(
        "SELECT day,total FROM daily WHERE day BETWEEN ? AND ? ORDER BY day LIMIT 366",
        params.get("from"),
        params.get("to"),
      )
      .toArray();
    return Response.json(rows, {
      headers: { "Cache-Control": "private, no-store" },
    });
  }
}
