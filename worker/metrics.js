import { sign } from "./push.js";
import { origin } from "../src/catalog.js";
import { service } from "../src/hosts.js";
export { service };
const day = 86400000,
  utc = (time) => new Date(time).toISOString().slice(0, 10);
const privateHeaders = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex, nofollow",
  "Content-Security-Policy":
    "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; img-src 'self'",
};
const allowed = {
  page: ["direct", "search", "social", "games", "other", "internal"],
  distribution: [
    "web",
    "embed",
    "itch",
    "playgama",
    "crazygames",
    "poki",
    "gamepix",
    "y8",
    "gamedistribution",
  ],
  visit: ["new", "yesterday", "week", "later"],
  session: ["visible"],
  start: ["local", "computer", "daily", "deep", "ladder", "challenge"],
  finish: ["local", "computer", "daily", "deep", "ladder", "challenge"],
};
const enabled =
  "coalesce((SELECT enabled FROM preferences WHERE name='optional'),1)";
function counter(db, metric, segment, ms, optional = false) {
  return db
    .prepare(
      `INSERT INTO counters(day,metric,segment,total,ms)
 SELECT ?,?,?,1,? WHERE ${optional ? enabled : "1"}
 ON CONFLICT(day,metric,segment) DO UPDATE SET total=total+1,ms=ms+excluded.ms`,
    )
    .bind(utc(Date.now()), metric, segment, ms);
}
export async function record(db, route, status, ms) {
  const name = route === "page" ? "request" : "api";
  await counter(
    db,
    name,
    route + " " + Math.floor(status / 100) + "xx",
    ms,
  ).run();
}
async function payload(request) {
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json")
    return null;
  const reader = request.body?.getReader();
  if (!reader) return null;
  let size = 0,
    raw = "";
  const decoder = new TextDecoder();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if ((size += value.length) > 512) {
      await reader.cancel();
      return null;
    }
    raw += decoder.decode(value, { stream: true });
  }
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
export async function events(req, db) {
  const site = req.headers.get("origin");
  if (![origin, service].includes(site))
    return new Response(null, { status: 403 });
  const headers = {
    "Access-Control-Allow-Origin": site,
    Vary: "Origin",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST",
    "Cache-Control": "no-store",
  };
  const end = (status) => new Response(null, { status, headers });
  if (req.method === "OPTIONS") return end(204);
  if (req.method !== "POST") return end(405);
  if (req.headers.get("Sec-GPC") === "1" || req.headers.get("DNT") === "1")
    return end(204);
  const body = await payload(req);
  if (
    body?.consent !== true ||
    !Array.isArray(body.events) ||
    !body.events.length ||
    body.events.length > 4
  )
    return end(400);
  const ops = [],
    seen = new Set();
  for (const item of body.events) {
    if (!Array.isArray(item) || item.length > 3) return end(400);
    const [kind, segment, ms = 0] = item;
    if (
      !Object.hasOwn(allowed, kind) ||
      !allowed[kind].includes(segment) ||
      seen.has(kind) ||
      !Number.isInteger(ms) ||
      ms < 0 ||
      ms > (kind === "session" ? 86400000 : 0)
    )
      return end(400);
    seen.add(kind);
    ops.push(counter(db, kind, segment, ms, true));
  }
  await db.batch(ops);
  return end(204);
}
// Only called after the owner and UTC date range have been verified.
async function publicTotals(env, from, to) {
  if (!env.PLAYVERSE_ROOM_SIGNING_KEY) return null;
  try {
    const token = await sign(env.PLAYVERSE_ROOM_SIGNING_KEY, {
      kind: "totals",
      from,
      to,
      expires: Date.now() + 30000,
    });
    const res = await fetch(origin + "/api/page-totals", {
      headers: { Authorization: "Bearer " + token },
      redirect: "error",
      signal: AbortSignal.timeout(3500),
    });
    if (!res.ok) return null;
    const rows = await res.json();
    if (
      !Array.isArray(rows) ||
      rows.length > 366 ||
      !rows.every(
        (r) =>
          /^\d{4}-\d{2}-\d{2}$/.test(r.day) &&
          r.day >= from &&
          r.day <= to &&
          Number.isSafeInteger(r.total) &&
          r.total >= 0,
      )
    )
      return null;
    return rows.map(({ day, total }) => ({
      day,
      total,
      metric: "public_request",
      segment: "Public HTML",
      ms: 0,
    }));
  } catch {
    return null;
  }
}
async function edge(env, start, end) {
  if (!env.CF_ACCOUNT_ID || !env.CF_ANALYTICS_TOKEN)
    return { status: "Not connected" };
  try {
    const query = `query Usage($account: string, $start: string, $end: string, $script: string){
 viewer{accounts(filter:{accountTag:$account}){workersInvocationsAdaptive(limit:1,filter:{scriptName:$script,datetime_geq:$start,datetime_leq:$end}){sum{requests errors}}}}}`;
    const result = await fetch("https://api.cloudflare.com/client/v4/graphql", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + env.CF_ANALYTICS_TOKEN,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query,
        variables: {
          account: env.CF_ACCOUNT_ID,
          script: env.CF_SCRIPT_NAME || "playverse",
          start: new Date(start).toISOString(),
          end: new Date(Math.min(end - 1000, Date.now())).toISOString(),
        },
      }),
      signal: AbortSignal.timeout(4500),
    });
    const data = await result.json();
    const row =
      data.data?.viewer.accounts[0]?.workersInvocationsAdaptive[0]?.sum;
    if (result.ok && !data.errors?.length && Number.isFinite(row?.requests))
      return {
        status: "Connected",
        requests: row.requests,
        errors: row.errors,
      };
  } catch {}
  return { status: "Unavailable for this range" };
}
export async function admin(req, env, shell) {
  const url = new URL(req.url),
    html = url.pathname.startsWith("/admin/");
  const reply = (body, status = 200) =>
    new Response(html ? body : JSON.stringify(body), {
      status,
      headers: {
        ...privateHeaders,
        "content-type": html ? "text/html;charset=utf-8" : "application/json",
      },
    });
  const id = req.headers.get("oai-authenticated-user-id"),
    email = req.headers
      .get("oai-authenticated-user-email")
      ?.trim()
      .toLowerCase();
  // Only the managed gateway strips and authenticates these headers.
  if (url.origin !== service || !env.PLAYVERSE_OWNER_EMAIL?.trim())
    return reply("Access disabled", 403);
  if (!id)
    return reply(
      html
        ? '<meta name="viewport" content="width=device-width"><title>Playverse · Owner</title><body style="background:#101815;color:white;font:18px system-ui;padding:10%"><h1>Playverse Chess</h1><a style="color:#e7c185" href="/signin-with-chatgpt?return_to=%2Fadmin%2Fanalytics" target="_top">Sign in as owner →</a></body>'
        : "Sign in required",
      401,
    );
  if (email !== env.PLAYVERSE_OWNER_EMAIL.trim().toLowerCase())
    return reply("Owner access required", 403);
  const db = env.DB;
  if (req.method === "POST" && !html) {
    if (req.headers.get("origin") !== service) return reply("Forbidden", 403);
    const value = (await payload(req))?.enabled;
    if (typeof value !== "boolean") return reply("Invalid preference", 400);
    await db
      .prepare("INSERT OR REPLACE INTO preferences VALUES('optional',?)")
      .bind(+value)
      .run();
    return reply({ enabled: value });
  }
  if (req.method !== "GET") return reply("Method not allowed", 405);
  if (html) return reply(shell());
  const from = url.searchParams.get("from"),
    to = url.searchParams.get("to");
  const start = Date.parse(from),
    end = Date.parse(to) + day;
  if (
    !Number.isFinite(start + end) ||
    utc(start) !== from ||
    utc(end - day) !== to ||
    end <= start ||
    end - start > 366 * day ||
    to > utc(Date.now())
  )
    return reply("Invalid UTC range", 400);
  const began = Date.now();
  const [counts, starts, finishes, config, cloudflare, pages] =
    await Promise.all([
      db
        .prepare(
          "SELECT * FROM counters WHERE day BETWEEN ? AND ? ORDER BY day",
        )
        .bind(from, to)
        .all(),
      ...["started", "updated"].map((column, i) =>
        db
          .prepare(
            `SELECT date(${column}/1000,'unixepoch') day,mode segment,'${i ? "online_finish" : "online_start"}' metric,count(*) total,0 ms FROM matches WHERE ${column}>=? AND ${column}<? ${i ? "AND result IS NOT NULL" : ""} GROUP BY 1,2`,
          )
          .bind(start, end)
          .all(),
      ),
      db
        .prepare("SELECT " + enabled + " enabled WHERE ?=1")
        .bind(1)
        .first(),
      edge(env, start, end),
      publicTotals(env, from, to),
    ]);
  return reply({
    rows: [
      ...counts.results,
      ...starts.results,
      ...finishes.results,
      ...(pages ?? []),
    ],
    publicConnected: pages !== null,
    enabled: !!config.enabled,
    cloudflare,
    elapsed: Date.now() - began,
    from,
    to,
  });
}
