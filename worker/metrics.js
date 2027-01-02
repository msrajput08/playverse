import { snapshot } from "./backup.js";
import { observe, report } from "./report.js";
import { usage } from "../edge/usage.js";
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
  device: ["Mobile", "Desktop", "Tablet"],
  browser: ["Edge", "Chrome", "Firefox", "Safari", "Other"],
  os: ["Windows", "Android", "iOS", "Mac", "Linux", "Other"],
  difficulty: ["1", "2", "3", "4", "5", "6"],
  failed: ["daily", "ladder", "deep", "challenge"],
  ad_request: ["native", "banner"],
  ad_load: ["native", "banner"],
  ad_error: ["native", "banner"],
  link: ["socket_open", "socket_lost", "sync_error"],
  cohort: ["D1", "D7", "D30"],
  active: ["week"],
  monthly: ["month"],
  page: ["google", "direct", "search", "social", "games", "other", "internal"],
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
export async function record(db, route, status, ms, host = "legacy") {
  const name = route === "page" ? "request" : "api";
  await observe(
    db,
    host,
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
  if (body?.view === true) {
    if (req.headers.get("x-pv-view") !== "1") return end(400);
    const site =
      req.headers.get("x-pv-website") === "vercel" ? "vercel" : "cloudflare";
    await observe(db, site, "view", "visible").run();
    return end(204);
  }
  if (
    body?.consent !== true ||
    !Array.isArray(body.events) ||
    !body.events.length ||
    body.events.length > 10
  )
    return end(400);
  const host =
    req.headers.get("x-pv-website") === "vercel"
      ? "vercel"
      : site === origin
        ? "cloudflare"
        : "legacy";
  const ops = [],
    seen = new Set();
  for (const item of body.events) {
    if (!Array.isArray(item) || item.length > 3) return end(400);
    const [kind, segment, ms = 0] = item;
    if (
      !(
        (Object.hasOwn(allowed, kind) && allowed[kind].includes(segment)) ||
        (kind === "campaign" &&
          typeof segment === "string" &&
          /^(launch|chess|daily|puzzles|friends|summer|winter|producthunt|poki|itch|playgama)$/.test(
            segment,
          ))
      ) ||
      seen.has(kind) ||
      !Number.isInteger(ms) ||
      ms < 0 ||
      ms > (["session", "finish"].includes(kind) ? 86400000 : 0)
    )
      return end(400);
    seen.add(kind);
    ops.push(observe(db, host, kind, segment, ms, true));
    if (
      ["page", "visit", "start"].includes(kind) &&
      host === "cloudflare" &&
      /^[A-Z]{2}$/.test(req.cf?.country)
    )
      ops.push(observe(db, host, kind + "_country", req.cf.country, 0, true));
  }
  await db.batch(ops);
  return end(204);
}
// Only called after the owner and UTC date range have been verified.
async function publicTotals(env, from, to, start, end) {
  if (!env.PLAYVERSE_ROOM_SIGNING_KEY) return null;
  try {
    const token = await sign(env.PLAYVERSE_ROOM_SIGNING_KEY, {
      kind: "totals",
      start,
      end,
      usage: true,
      from,
      to,
      expires: Date.now() + 30000,
    });
    const res = await fetch(origin + "/api/page-totals", {
      headers: { Authorization: "Bearer " + token },
      redirect: "error",
      signal: AbortSignal.timeout(6500),
    });
    if (!res.ok) return null;
    const raw = await res.json();
    const rows = Array.isArray(raw) ? raw : raw.rows;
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
    return {
      cloudflare: raw.cloudflare,
      rows: rows.map(({ day, total }) => ({
        day,
        total,
        metric: "public_request",
        segment: "Public HTML",
        ms: 0,
      })),
    };
  } catch {
    return null;
  }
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
    const input = await payload(req);
    if (
      input?.action === "backup" &&
      req.headers.get("x-pv-export") === "snapshot"
    ) {
      const response = reply(await snapshot(db));
      response.headers.set(
        "Content-Disposition",
        'attachment; filename="playverse-private.json"',
      );
      return response;
    }
    const value = input?.enabled;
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
  const site = url.searchParams.get("site") || "all",
    offset = url.searchParams.get("tz") === "IST" ? 19800000 : 0;
  if (!["all", "cloudflare", "vercel"].includes(site))
    return reply("Invalid website", 400);
  const start = Date.parse(from),
    end = Date.parse(to) + day;
  if (
    !Number.isFinite(start + end) ||
    utc(start) !== from ||
    utc(end - day) !== to ||
    end <= start ||
    end - start > 366 * day ||
    to > utc(Date.now() + offset)
  )
    return reply("Invalid UTC range", 400);
  const began = Date.now();
  const [data, pages] = await Promise.all([
    report(db, start - offset, end - offset, offset, site),
    publicTotals(env, from, to, start - offset, end - offset),
  ]);
  const cloudflare =
    pages?.cloudflare ?? (await usage(env, start - offset, end - offset));
  const publicConnected = !!pages && !offset && site !== "vercel";
  if (publicConnected) data.rows.push(...pages.rows);
  return reply({
    ...data,
    publicConnected,
    cloudflare,
    elapsed: Date.now() - began,
    from,
    to,
  });
}
